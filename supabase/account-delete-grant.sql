-- 2026-12-10: account deletion (admin-delete-user and delete-my-account) first
-- erases the user's listings as service_role (_shared/purgeUser.ts). Since the
-- 2026-12-07 security fixes that step failed with "permission denied for table
-- listings": service_role only had SELECT. No deletion succeeded after that.
grant delete on public.listings to service_role;
