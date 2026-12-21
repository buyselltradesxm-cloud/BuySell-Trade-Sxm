-- Pro status on listings follows the seller's plan at once (owner, 2026-12-21). Before, the hourly
-- clear_lapsed_pro_flags job removed the Pro badge and Pro-included boosts up to an hour after a plan ended.
-- Now any change of plan (admin removal, expiry job, payment webhook, grant) updates the seller's listings
-- in the same transaction. The hourly job stays as a safety net for plans that simply run out.
create or replace function public.sync_listing_pro_flags()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare
  is_active boolean := new.account_type = 'business'
    and coalesce(new.subscription_status, '') = 'active'
    and (new.subscription_current_period_end is null or new.subscription_current_period_end > now());
begin
  update public.listings set is_pro = is_active
   where seller_id = new.id and is_pro is distinct from is_active;
  if not is_active then
    update public.listings set is_boosted = false
     where seller_id = new.id and boost_source = 'included_auto' and is_boosted;
  end if;
  return null;
end;
$$;
revoke all on function public.sync_listing_pro_flags() from public, anon, authenticated;

drop trigger if exists sync_listing_pro_flags on public.profiles;
create trigger sync_listing_pro_flags
after update of account_type, account_plan, subscription_status, subscription_current_period_end on public.profiles
for each row
when (old.account_type is distinct from new.account_type
   or old.account_plan is distinct from new.account_plan
   or old.subscription_status is distinct from new.subscription_status
   or old.subscription_current_period_end is distinct from new.subscription_current_period_end)
execute function public.sync_listing_pro_flags();

-- Removing a granted plan must end Pro. Before, a seller who never had the free trial was handed a fresh
-- 45-day trial by zzzz_business_launch_trial the moment the grant ended (owner: "all Pro advantages removed
-- right away"). Recording the trial as used first stops that; everything else is unchanged.
create or replace function public.admin_revoke_granted_plan(target uuid)
returns public.profiles
language plpgsql security definer set search_path = public as $$
declare
  p public.profiles;
  still_granted boolean;
begin
  if not public.is_admin() then
    raise exception 'admin only';
  end if;

  select * into p from public.profiles where id = target for update;
  if not found then
    raise exception 'profile not found';
  end if;
  if p.plan_granted_until is null then
    raise exception 'no granted plan';
  end if;

  still_granted := p.subscription_current_period_end is not distinct from p.plan_granted_until;
  if still_granted then
    insert into public.pro_trial_claims (user_id) values (target) on conflict (user_id) do nothing;
    update public.profiles
       set subscription_status = 'inactive',
           account_plan = 'personal-free',
           subscription_current_period_end = now(),
           plan_granted_until = null
     where id = target
    returning * into p;
  else
    update public.profiles set plan_granted_until = null where id = target returning * into p;
  end if;

  insert into public.admin_events (admin_id, action, target_type, target_id, metadata)
  values (auth.uid(), 'revoke_granted_plan', 'user', target::text,
          jsonb_build_object('plan_ended', still_granted));
  return p;
end;
$$;
revoke all on function public.admin_revoke_granted_plan(uuid) from public, anon;
grant execute on function public.admin_revoke_granted_plan(uuid) to authenticated;
