-- "Visit website" button on every listing of a business with a running Pro plan (owner, 2026-12-21).
-- Shares the website only; nothing else from the profile. Separate from seller_brands because the
-- iPhone and Android apps read that one. The website is https-only (sanitize trigger, input-limits-2026-12-20.sql).
create or replace function public.seller_websites(p_ids uuid[])
returns table (id uuid, website text)
language sql stable security definer set search_path = public as $$
  select p.id, p.business_website
    from public.profiles p
   where p.id = any(p_ids[1:200])
     and p.account_type = 'business'
     and coalesce(p.subscription_status, '') = 'active'
     and (p.subscription_current_period_end is null or p.subscription_current_period_end > now())
     and p.business_website ~* '^https://[^[:space:]]+$';
$$;
revoke all on function public.seller_websites(uuid[]) from public;
grant execute on function public.seller_websites(uuid[]) to anon, authenticated;
