-- ============================================================
--  Buy Sell Trade Sxm — Dealer showroom: Pro accounts only
--  The "Dealer inventory" subcategory (Vehicles) is the dealer
--  showroom. Only an account with an active Pro plan (paid, granted
--  by an admin, or the launch trial) may file a listing there.
--  The website and the apps hide the choice for everyone else; this
--  trigger is the rule they cannot get around.
--  Checked when a listing is created in the showroom or moved into
--  it; a dealer whose plan ends keeps the cars already published.
--  Admins and the service role (server jobs) are not limited.
--  Safe to re-run.
-- ============================================================

create or replace function public.enforce_dealer_showroom_pro()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  seller public.profiles;
begin
  if new.subcategory is distinct from 'dealer-inventory' then return new; end if;
  if tg_op = 'UPDATE' and old.subcategory is not distinct from new.subcategory then return new; end if;
  if auth.uid() is null or public.is_admin() then return new; end if;
  select * into seller from public.profiles where id = new.seller_id;
  if seller.id is not null
     and seller.account_type = 'business'
     and coalesce(seller.subscription_status, '') = 'active'
     and (seller.subscription_current_period_end is null or seller.subscription_current_period_end > now()) then
    return new;
  end if;
  raise exception 'dealer_showroom_requires_pro' using errcode = 'P0001',
    hint = 'Only Pro accounts can publish in the dealer showroom.';
end;
$$;
revoke all on function public.enforce_dealer_showroom_pro() from public, anon, authenticated;

drop trigger if exists enforce_dealer_showroom_pro_trigger on public.listings;
create trigger enforce_dealer_showroom_pro_trigger
  before insert or update of subcategory on public.listings
  for each row execute function public.enforce_dealer_showroom_pro();
