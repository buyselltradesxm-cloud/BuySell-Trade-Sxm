-- ============================================================
--  Buy Sell Trade Sxm — "Wanted" ads (2026-12-01)
--  A listing can be an offer (default) or a request: "I'm looking for…".
--  Safe to re-run.
-- ============================================================
alter table public.listings add column if not exists is_wanted boolean not null default false;
notify pgrst, 'reload schema';
