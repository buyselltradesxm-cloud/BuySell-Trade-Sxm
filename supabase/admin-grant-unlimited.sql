-- Admin "Grant a Pro plan" (owner, 2026-12-20), replaces admin_grant_plan from granted-plans.sql:
--  * months = 999 means no end date (runs to 2099-12-31); 1-12 months as before.
--  * Only a subscription someone actually pays for (Stripe, PayPal, Apple, Google) blocks a grant.
--    The free 45-day trial and other unpaid plans can now be replaced by a granted plan.
create or replace function public.admin_grant_plan(target uuid, plan text, months integer)
returns public.profiles
language plpgsql security definer set search_path = public as $$
declare
  p public.profiles;
  ends_at timestamptz;
begin
  if not public.is_admin() then
    raise exception 'admin only';
  end if;
  if plan is null or plan not in ('pro-starter', 'pro-business', 'pro-premium', 'pro-elite', 'pro-unlimited') then
    raise exception 'invalid plan';
  end if;
  if months is null or not (months between 1 and 12 or months = 999) then
    raise exception 'invalid duration';
  end if;

  select * into p from public.profiles where id = target for update;
  if not found then
    raise exception 'profile not found';
  end if;

  -- Never overwrite a subscription someone is paying for.
  if coalesce(p.subscription_status, '') = 'active'
     and (p.subscription_current_period_end is null or p.subscription_current_period_end > now())
     and (p.plan_granted_until is null
          or p.subscription_current_period_end is distinct from p.plan_granted_until)
     and (p.subscription_provider is not null or p.stripe_subscription_id is not null
          or p.paypal_subscription_id is not null or p.apple_transaction_id is not null
          or p.google_play_purchase_token is not null) then
    raise exception 'paid subscription active';
  end if;

  ends_at := case when months = 999 then timestamptz '2099-12-31 23:59:59+00'
                  else now() + make_interval(months => months) end;
  update public.profiles
     set account_type = 'business',
         account_plan = plan,
         subscription_status = 'active',
         subscription_started = now(),
         subscription_current_period_end = ends_at,
         subscription_cancel_at_period_end = false,
         plan_granted_until = ends_at
   where id = target
  returning * into p;

  insert into public.admin_events (admin_id, action, target_type, target_id, metadata)
  values (auth.uid(), 'grant_plan', 'user', target::text,
          jsonb_build_object('plan', plan, 'months', months, 'until', ends_at));
  return p;
end;
$$;

revoke all on function public.admin_grant_plan(uuid, text, integer) from public, anon;
grant execute on function public.admin_grant_plan(uuid, text, integer) to authenticated;
