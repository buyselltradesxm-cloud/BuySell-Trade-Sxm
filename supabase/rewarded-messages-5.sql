-- ============================================================
--  Buy Sell Trade Sxm — rewarded video gives +5 messages (was +3)
--  Owner request 2026-11-30. Same live functions otherwise: still at most 3
--  videos per listing and 10 per day per account; Pro stays unlimited.
--  Safe to re-run.
-- ============================================================
CREATE OR REPLACE FUNCTION public.enforce_message_rate_limit()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  free_messages integer;
  reward_count integer;
  paid_active boolean;
begin
  -- Service-role / cron writes (auth.uid() is null) and admins are exempt.
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;

  -- Serialize sends by sender and listing so concurrent free-user requests
  -- cannot race past the per-listing limit.
  perform pg_advisory_xact_lock(
    hashtext(new.sender_id::text),
    hashtext(coalesce(new.listing_id::text, 'no-listing'))
  );

  -- Every active paid business tier is unlimited: Starter, Business,
  -- Premium, Elite, and Unlimited. Expired or pending subscriptions are free.
  select (p.account_type = 'business'
      and coalesce(p.subscription_status, '') = 'active'
      and (p.subscription_current_period_end is null
           or p.subscription_current_period_end > now()))
    into paid_active
    from public.profiles p
   where p.id = new.sender_id;

  if not coalesce(paid_active, false) then
    select count(*)::integer
      into free_messages
      from public.messages m
     where m.sender_id = new.sender_id
       and m.listing_id is not distinct from new.listing_id;

    -- Five free messages, plus three for each rewarded video watched.
    select count(*)::integer
      into reward_count
      from public.message_ad_rewards r
     where r.user_id = new.sender_id
       and r.listing_id is not distinct from new.listing_id;

    if free_messages >= 5 + 5 * coalesce(reward_count, 0) then
      raise exception 'free_listing_message_limit_reached'
        using errcode = 'P0001';
    end if;
  end if;

  -- Retain the short-term abuse throttle for all plans.
  if not public.message_rate_ok(new.sender_id) then
    raise exception 'message rate limit reached' using errcode = 'P0001';
  end if;
  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION public.message_ad_reward_status(p_listing_id bigint)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select jsonb_build_object(
    'sent', (select count(*) from public.messages m
              where m.sender_id = auth.uid() and m.listing_id = p_listing_id),
    'rewards', (select count(*) from public.message_ad_rewards r
                 where r.user_id = auth.uid() and r.listing_id = p_listing_id),
    'rewards_today', (select count(*) from public.message_ad_rewards r
                       where r.user_id = auth.uid() and r.created_at > now() - interval '1 day'),
    'per_reward', 5, 'max_per_listing', 3, 'max_per_day', 10
  )
  where auth.uid() is not null;
$function$;
