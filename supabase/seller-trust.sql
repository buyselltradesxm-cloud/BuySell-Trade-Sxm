-- ============================================================
--  Buy Sell Trade Sxm — seller stars and "Trusted seller" (2026-12-10)
--  The admin alone decides. Visitors see only the stars and the badge;
--  the checklist behind them stays private. Safe to re-run.
-- ============================================================
begin;

create table if not exists public.seller_marks (
  seller_id      uuid primary key references auth.users(id) on delete cascade,
  stars          smallint check (stars between 1 and 5),
  trusted        boolean not null default false,
  knows_seller   boolean not null default false,
  phone_checked  boolean not null default false,
  no_complaints  boolean not null default false,
  real_history   boolean not null default false,
  updated_at     timestamptz not null default now()
);
alter table public.seller_marks enable row level security;
revoke all on public.seller_marks from anon, authenticated;

create or replace function public.seller_trust(p_ids uuid[])
returns table (seller_id uuid, stars smallint, trusted boolean)
language sql stable security definer set search_path = public as $$
  select m.seller_id, m.stars, m.trusted from public.seller_marks m
   where m.seller_id = any(p_ids[1:100]);
$$;

-- is_admin() requires the admin's second factor.
create or replace function public.admin_seller_mark(p_seller uuid)
returns setof public.seller_marks
language sql stable security definer set search_path = public as $$
  select * from public.seller_marks where seller_id = p_seller and public.is_admin();
$$;

create or replace function public.admin_save_seller_mark(
  p_seller uuid, p_stars int, p_trusted boolean,
  p_knows boolean, p_phone boolean, p_no_complaints boolean, p_history boolean)
returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() or (p_stars is not null and p_stars not between 1 and 5) then return false; end if;
  insert into public.seller_marks as m
    (seller_id, stars, trusted, knows_seller, phone_checked, no_complaints, real_history, updated_at)
  values (p_seller, p_stars, coalesce(p_trusted, false), coalesce(p_knows, false), coalesce(p_phone, false),
          coalesce(p_no_complaints, false), coalesce(p_history, false), now())
  on conflict (seller_id) do update set stars = excluded.stars, trusted = excluded.trusted,
    knows_seller = excluded.knows_seller, phone_checked = excluded.phone_checked,
    no_complaints = excluded.no_complaints, real_history = excluded.real_history, updated_at = now();
  return true;
end;
$$;

revoke all on function public.seller_trust(uuid[]), public.admin_seller_mark(uuid),
  public.admin_save_seller_mark(uuid, int, boolean, boolean, boolean, boolean, boolean) from public, anon;
grant execute on function public.seller_trust(uuid[]) to anon, authenticated;
grant execute on function public.admin_seller_mark(uuid),
  public.admin_save_seller_mark(uuid, int, boolean, boolean, boolean, boolean, boolean) to authenticated;

commit;
