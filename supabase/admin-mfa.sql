-- ============================================================
--  Buy Sell Trade Sxm — admin powers require the authenticator-app code
--  Run in: Supabase Dashboard > SQL Editor > New query > paste all > Run
--  Idempotent. RUN ONLY AFTER every admin has set up the code: open the
--  admin panel on the site, scan the QR code, enter the 6-digit code.
--
--  is_admin() is the single check behind 24 RLS policies, the admin RPCs,
--  the protection triggers and the admin edge functions. A session that only
--  used a password is "aal1"; after the 6-digit code it becomes "aal2".
--  A stolen password alone therefore no longer opens any admin power.
--
--  Undo (if an admin is locked out): run the same function without the
--  last "and ... 'aal2'" line.
-- ============================================================
create or replace function public.is_admin()
returns boolean
language sql
stable security definer
set search_path to 'public'
as $function$
  select exists (
    select 1
      from public.profiles
     where id = auth.uid()
       and role = 'admin'
  )
  and coalesce(auth.jwt() ->> 'aal', '') = 'aal2';
$function$;

-- Check: every admin should show at least one verified factor before this runs.
select u.id, (select count(*) from auth.mfa_factors f where f.user_id = u.id and f.status = 'verified') as verified_codes
  from public.profiles p join auth.users u on u.id = p.id
 where p.role = 'admin';
