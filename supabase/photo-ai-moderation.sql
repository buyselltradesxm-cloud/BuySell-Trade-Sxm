-- ============================================================
--  Buy Sell Trade Sxm — AI check of every new listing (photos + text)
--  Owner decision 2026-11-30 ("check after", Claude Haiku): a listing goes
--  live at once; a few seconds later the moderate-listing Edge Function shows
--  its photos and text to Claude. If Claude sees weapons, drugs, nudity or a
--  scam, the listing goes back to "pending" (hidden). The admin approves or
--  rejects it as usual.
--  Every listing that starts waiting for approval, for any reason (AI, banned
--  word, held category), sends a phone notification to every admin.
--  Nothing is ever deleted by the AI.
--
--  Prereqs (already there for search keywords): vault secrets PROJECT_URL and
--  PUSH_FUNCTION_SECRET, pg_net, the ANTHROPIC_API_KEY function secret.
--  Then: supabase functions deploy moderate-listing --no-verify-jwt
--  Safe to re-run.
-- ============================================================

create table if not exists public.listing_ai_checks (
  listing_id   bigint primary key references public.listings(id) on delete cascade,
  checked_at   timestamptz,
  flagged      boolean,
  reason       text,
  requests     integer not null default 0,
  requests_day date
);
alter table public.listing_ai_checks enable row level security;
revoke all on public.listing_ai_checks from public, anon, authenticated;
grant select on public.listing_ai_checks to authenticated;
drop policy if exists "admins read ai checks" on public.listing_ai_checks;
create policy "admins read ai checks" on public.listing_ai_checks
  for select to authenticated using (public.is_admin());

-- Ask the Edge Function to check one listing (at most 10 times per listing per day).
create or replace function public.queue_listing_ai_check(p_listing_id bigint)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare
  fn_url text;
  fn_secret text;
  used integer;
begin
  insert into public.listing_ai_checks as c (listing_id, requests, requests_day)
    values (p_listing_id, 1, current_date)
  on conflict (listing_id) do update
    set requests = case when c.requests_day = current_date then c.requests + 1 else 1 end,
        requests_day = current_date
  returning requests into used;
  -- Past 10 checks a day the listing is not checked again: fail closed, an admin reviews it instead.
  if used > 10 then
    perform set_config('bst.ai_moderation', 'on', true);
    update public.listings set moderation_status = 'pending'
     where id = p_listing_id and moderation_status = 'approved';
    perform set_config('bst.ai_moderation', 'off', true);
    return;
  end if;

  select decrypted_secret into fn_url from vault.decrypted_secrets where name = 'PROJECT_URL' limit 1;
  select decrypted_secret into fn_secret from vault.decrypted_secrets where name = 'PUSH_FUNCTION_SECRET' limit 1;
  if fn_url is null or fn_secret is null then return; end if;
  perform net.http_post(
    url := fn_url || '/functions/v1/moderate-listing',
    headers := jsonb_build_object('content-type', 'application/json', 'x-push-secret', fn_secret),
    body := jsonb_build_object('listing_id', p_listing_id),
    timeout_milliseconds := 30000  -- a few photos take Claude several seconds
  );
end;
$$;

-- Owner decision 2026-11-30: Pro accounts (paid or offered, still running) are not AI-checked.
create or replace function public.seller_is_pro(p_seller uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles p
     where p.id = p_seller
       and coalesce(p.subscription_status, '') = 'active'
       and (p.subscription_current_period_end is null or p.subscription_current_period_end > now()));
$$;
revoke all on function public.seller_is_pro(uuid) from public, anon, authenticated;

-- New listing, new photos, or new title/description: check again. Listings
-- already waiting for review are left alone (an admin will look anyway).
create or replace function public.request_listing_ai_check()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  -- Owner decision 2026-11-30: these categories are not AI-checked for free accounts either.
  if new.category in ('voit', 'job', 'serv', 'immo', 'locvoit', 'food', 'dining', 'tourism', 'transport',
                      'meub', 'menag', 'mode', 'beauty') then
    return new;
  end if;
  if new.seller_id is not null and not public.seller_is_pro(new.seller_id) and coalesce(new.moderation_status, 'approved') = 'approved' and (tg_op = 'INSERT'
      or new.photos is distinct from old.photos or new.thumb_photos is distinct from old.thumb_photos
      or new.title is distinct from old.title or new.description is distinct from old.description) then
    perform public.queue_listing_ai_check(new.id);
  end if;
  return new;
exception when others then
  return new;  -- the AI check must never block a seller from posting
end;
$$;

drop trigger if exists request_listing_ai_check_trigger on public.listings;
create trigger request_listing_ai_check_trigger
  after insert or update of photos, thumb_photos, title, description on public.listings
  for each row execute function public.request_listing_ai_check();

-- Same as live, plus one check: the AI-check save below may set 'pending'.
-- The flag is a transaction-local setting that only save_listing_ai_check
-- sets (clients cannot call set_config through the API), and it can only
-- ever HIDE a listing ('pending'), never approve one.
create or replace function public.set_listing_moderation_status()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.moderation_status := compute_listing_moderation_status(new.category, new.title, new.description, new.seller_id);
  elsif tg_op = 'UPDATE' and not is_admin() then
    if current_setting('bst.ai_moderation', true) = 'on' and new.moderation_status = 'pending' then
      return new;
    end if;
    if new.title is distinct from old.title
       or new.description is distinct from old.description
       or new.category is distinct from old.category then
      if old.moderation_status = 'rejected' then
        new.moderation_status := 'pending';
      else
        new.moderation_status := compute_listing_moderation_status(new.category, new.title, new.description, new.seller_id);
      end if;
    else
      new.moderation_status := old.moderation_status;
    end if;
  end if;
  return new;
end;
$$;

-- Called by the Edge Function with the shared secret (its key cannot write listings).
-- p_photos is the photo list Claude looked at: if the seller changed the photos
-- meanwhile, a newer check is on its way and this answer is not applied.
create or replace function public.save_listing_ai_check(
  p_id bigint, p_photos text[], p_flagged boolean, p_reason text, p_secret text
) returns boolean language plpgsql security definer set search_path = public, extensions as $$
declare
  expected text;
begin
  select decrypted_secret into expected from vault.decrypted_secrets where name = 'PUSH_FUNCTION_SECRET' limit 1;
  if expected is null or p_secret is null or p_secret <> expected then return false; end if;

  update public.listing_ai_checks
     set checked_at = now(), flagged = p_flagged, reason = left(coalesce(p_reason, ''), 300)
   where listing_id = p_id;
  if not p_flagged then return true; end if;

  perform set_config('bst.ai_moderation', 'on', true);
  update public.listings
     set moderation_status = 'pending'
   where id = p_id and moderation_status = 'approved'
     and coalesce(photos, '{}'::text[]) = coalesce(p_photos, '{}'::text[]);
  perform set_config('bst.ai_moderation', 'off', true);

  return true;
end;
$$;
revoke all on function public.save_listing_ai_check(bigint, text[], boolean, text, text) from public;
grant execute on function public.save_listing_ai_check(bigint, text[], boolean, text, text) to anon, authenticated, service_role;
revoke execute on function public.queue_listing_ai_check(bigint) from public, anon, authenticated;
revoke execute on function public.request_listing_ai_check() from public, anon, authenticated;

-- Phone notification to every admin when a listing starts waiting for approval,
-- whatever the reason (AI check, banned word, held category, a rejected listing edited).
create or replace function public.notify_admins_listing_pending()
returns trigger language plpgsql security definer set search_path = public, extensions as $$
declare
  fn_url text;
  fn_secret text;
  why text;
  a record;
begin
  if new.moderation_status is distinct from 'pending' or new.seller_id is null then return new; end if;
  if tg_op = 'UPDATE' and old.moderation_status is not distinct from 'pending' then return new; end if;
  select decrypted_secret into fn_url from vault.decrypted_secrets where name = 'PROJECT_URL' limit 1;
  select decrypted_secret into fn_secret from vault.decrypted_secrets where name = 'PUSH_FUNCTION_SECRET' limit 1;
  if fn_url is null or fn_secret is null then return new; end if;
  select reason into why from public.listing_ai_checks where listing_id = new.id and flagged;
  why := coalesce(nullif(why, ''), 'mot ou catégorie signalé');
  for a in select id from public.profiles where role = 'admin' limit 20 loop
    perform net.http_post(
      url := fn_url || '/functions/v1/send-push',
      headers := jsonb_build_object('content-type', 'application/json', 'x-push-secret', fn_secret),
      body := jsonb_build_object(
        'user_id', a.id,
        'title', 'Annonce à valider',
        'body', left(coalesce(new.title, '') || ' — ' || why, 160),
        'url', '/marketplace.html?src=push&listing=' || new.id,
        'tag', 'pending:' || new.id));
  end loop;
  return new;
exception when others then
  return new;  -- a failed notification never blocks or undoes a listing change
end;
$$;
revoke execute on function public.notify_admins_listing_pending() from public, anon, authenticated;

drop trigger if exists notify_admins_listing_pending_trigger on public.listings;
create trigger notify_admins_listing_pending_trigger
  after insert or update of moderation_status on public.listings
  for each row execute function public.notify_admins_listing_pending();
