-- ============================================================
--  Buy Sell Trade Sxm — security fixes 2026-12-07
--  Run in: Supabase Dashboard > SQL Editor > New query > paste all > Run
--  Idempotent — safe to re-run. All or nothing (one transaction).
-- ============================================================
begin;

-- 1. The server, not the sender, dates a message (supabase/message-server-fields.sql,
--    never applied live). A back-dated message skipped the 10/minute and 200/day
--    anti-spam limit; read = true hid a new message as already seen.
create or replace function public.set_message_server_fields()
returns trigger language plpgsql set search_path = public as $$
begin
  if auth.uid() is null then  -- service role and maintenance writes
    return new;
  end if;
  new.created_at := now();
  new.read := false;
  return new;
end;
$$;
drop trigger if exists set_message_server_fields_trigger on public.messages;
create trigger set_message_server_fields_trigger
  before insert on public.messages
  for each row execute function public.set_message_server_fields();

-- 2. Listing photos must be files in our own storage. Links to other websites
--    were never shown to the AI moderation (it only reads our files), so any
--    picture could be published that way. A photo must also sit in the seller's
--    folder or the writer's own folder (an admin posting for a seller): pointing
--    at another member's files would let a later delete remove THEIR photos.
--    Only NEW or CHANGED photo values are checked, so the example listings'
--    existing Unsplash photos keep working.
create or replace function public.enforce_listing_photo_origin()
returns trigger language plpgsql set search_path = public as $$
declare
  prefix constant text := 'https://szhaxlmronirhnntlwyb.supabase.co/storage/v1/object/public/listing-photos/';
  u text;
begin
  if auth.uid() is null then  -- service role and maintenance writes
    return new;
  end if;
  foreach u in array coalesce(new.photos, '{}') || coalesce(new.thumb_photos, '{}') loop
    if u is null or u = '' then
      continue;
    end if;
    if position('..' in u) = 0 and position('%' in u) = 0
       and (left(u, length(prefix) + 37) = prefix || new.seller_id::text || '/'
            or left(u, length(prefix) + 37) = prefix || auth.uid()::text || '/') then
      continue;
    end if;
    if tg_op = 'UPDATE' and u = any(coalesce(old.photos, '{}') || coalesce(old.thumb_photos, '{}')) then
      continue;
    end if;
    raise exception 'listing photos must be uploaded to Buy Sell Trade SXM' using errcode = '22023';
  end loop;
  return new;
end;
$$;
drop trigger if exists enforce_listing_photo_origin_trigger on public.listings;
create trigger enforce_listing_photo_origin_trigger
  before insert or update of photos, thumb_photos on public.listings
  for each row execute function public.enforce_listing_photo_origin();

-- 3. Push subscriptions may only point at real push services or app device
--    tokens; send-push POSTs to whatever is stored here. All 35 live rows match.
alter table public.push_subscriptions drop constraint if exists push_subscriptions_endpoint_check;
alter table public.push_subscriptions add constraint push_subscriptions_endpoint_check check (
  length(endpoint) <= 4096 and endpoint ~ '^(apns:[0-9A-Fa-f]{32,200}|fcm2?:[A-Za-z0-9_:.-]{20,}|https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9.-]+\.notify\.windows\.com)/[^\s]*)$'
);

commit;

-- Check (expected: 2 triggers, 1 constraint)
select 'trigger' as kind, tgname as name from pg_trigger
 where tgname in ('set_message_server_fields_trigger', 'enforce_listing_photo_origin_trigger')
union all
select 'constraint', conname from pg_constraint where conname = 'push_subscriptions_endpoint_check';
