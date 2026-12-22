-- When the free 45-day Pro trial ends without a payment, the account becomes a
-- free personal account (5 new listings a month) instead of being blocked.
-- Paid, lapsed-paid and admin-granted accounts are never touched. The trial
-- claim stays, so a second free trial is impossible; paying later turns the
-- account back into a business (the payment webhooks set account_type).
-- Idempotent. Run after pro-launch-trial.sql and granted-plans.sql.
begin;

create or replace function public.expire_pro_trials()
returns integer
language plpgsql security definer set search_path = public, pg_temp as $$
declare ended integer;
begin
  update public.profiles
     set account_type = 'personal',
         account_plan = 'personal-free',
         subscription_status = 'inactive',
         subscription_cancel_at_period_end = false
   where pro_trial_started_at is not null
     and account_type = 'business'
     and (coalesce(subscription_status, '') <> 'active' or subscription_current_period_end <= now())
     and plan_granted_until is null
     and subscription_provider is null
     and stripe_subscription_id is null
     and paypal_subscription_id is null
     and paypal_checkout_started_at is null
     and apple_transaction_id is null
     and google_play_purchase_token is null;
  get diagnostics ended = row_count;
  return ended;
end;
$$;
revoke all on function public.expire_pro_trials() from public, anon, authenticated;
grant execute on function public.expire_pro_trials() to service_role;

-- Self-check: the inner block always raises, so its test rows are undone. Any
-- other error aborts the whole file and nothing is applied.
do $check$
declare
  ended uuid := gen_random_uuid(); running uuid := gen_random_uuid(); paid uuid := gen_random_uuid();
  p public.profiles;
begin
  begin
    insert into auth.users(id, email, email_confirmed_at, raw_user_meta_data)
      select x, 'trial-' || x || '@example.invalid', now(), '{"name":"Trial QA"}'::jsonb
        from unnest(array[ended, running, paid]) x;
    insert into public.profiles(id, account_type)
      select x, 'business' from unnest(array[ended, running, paid]) x
      on conflict (id) do update set account_type = excluded.account_type;
    update public.profiles set subscription_current_period_end = now() - interval '1 second' where id in (ended, paid);
    update public.profiles set account_plan = 'pro-starter', subscription_provider = 'stripe' where id = paid;
    if public.can_publish_listing(ended) then raise exception 'setup: ended trial can already publish'; end if;

    perform public.expire_pro_trials();

    select * into p from public.profiles where id = ended;
    if p.account_type <> 'personal' or p.account_plan <> 'personal-free' or p.pro_trial_started_at is null
      or not public.can_publish_listing(ended) then raise exception 'ended trial not moved to personal'; end if;
    select * into p from public.profiles where id = running;
    if p.account_plan <> 'pro-trial' or p.subscription_status <> 'active' then raise exception 'running trial changed'; end if;
    select * into p from public.profiles where id = paid;
    if p.account_type <> 'business' or p.account_plan <> 'pro-starter' then raise exception 'paid account changed'; end if;
    -- Going back to business must not start a second trial.
    update public.profiles set account_type = 'business' where id = ended returning * into p;
    if p.account_plan = 'pro-trial' then raise exception 'second trial started'; end if;
    raise exception 'self-check-passed';
  exception when others then
    if sqlerrm <> 'self-check-passed' then raise; end if;
  end;
end;
$check$;

select cron.schedule('expire-pro-trials', '*/15 * * * *', 'select public.expire_pro_trials()');
commit;
