-- ============================================================
--  Buy Sell Trade Sxm — Pro logos on listing cards (2026-12-01)
--  profiles stay closed to the public; this function shares only the
--  business name and logo of sellers whose Pro plan is running.
--  Safe to re-run.
-- ============================================================
create or replace function public.seller_brands(p_ids uuid[])
returns table (id uuid, business_name text, business_logo text)
language sql stable security definer set search_path = public as $$
  select p.id, p.business_name, p.business_logo
    from public.profiles p
   where p.id = any(p_ids[1:200])
     and coalesce(p.subscription_status, '') = 'active'
     and (p.subscription_current_period_end is null or p.subscription_current_period_end > now())
     -- Only images stored in this project's own storage: an outside link would let a seller track who views the cards.
     and p.business_logo like 'https://szhaxlmronirhnntlwyb.supabase.co/storage/v1/object/public/%';
$$;
revoke all on function public.seller_brands(uuid[]) from public;
grant execute on function public.seller_brands(uuid[]) to anon, authenticated;
