-- ============================================================
--  Photos per listing: 8, or 20 with an active Pro plan (2026-12-19)
--
--  The table now allows up to 20 photos. The trigger below keeps
--  everyone else at 8 whenever photos are added or changed.
--
--  Why not a single check on is_pro: clear_lapsed_pro_flags() turns
--  is_pro off when a plan ends, and that one UPDATE would then fail on
--  any listing with more than 8 photos, so no lapsed Pro badge would be
--  cleared at all. Here a listing keeps the photos it already has when
--  the plan ends; only a later photo change has to fit in 8.
--
--  The browser (postPhotoLimit / STUDIO_MAX_PHOTOS) uses the same rule.
--  Run once in the Supabase SQL editor; safe to run again.
-- ============================================================

alter table public.listings drop constraint if exists listings_photos_count;
alter table public.listings add constraint listings_photos_count check (cardinality(photos) <= 20);

create or replace function public.enforce_listing_photo_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if cardinality(coalesce(new.photos, '{}')) <= 8 then return new; end if;
  if tg_op = 'UPDATE' and new.photos is not distinct from old.photos then return new; end if;
  -- service role (no user) and admins are not limited beyond the table's 20
  if auth.uid() is null or public.is_admin() then return new; end if;
  if exists (
    select 1 from public.profiles p
     where p.id = new.seller_id
       and p.account_type = 'business'
       and coalesce(p.subscription_status, '') = 'active'
       and (p.subscription_current_period_end is null or p.subscription_current_period_end > now())
  ) then
    return new;
  end if;
  raise exception 'photo limit: 8 photos per listing, 20 with a Pro plan' using errcode = 'check_violation';
end;
$$;

revoke execute on function public.enforce_listing_photo_limit() from public, anon, authenticated;

drop trigger if exists enforce_listing_photo_limit_trigger on public.listings;
create trigger enforce_listing_photo_limit_trigger
  before insert or update of photos on public.listings
  for each row execute function public.enforce_listing_photo_limit();

-- Check after running (expected: one row each)
-- select conname, pg_get_constraintdef(oid) from pg_constraint where conname = 'listings_photos_count';
-- select tgname from pg_trigger where tgname = 'enforce_listing_photo_limit_trigger';
