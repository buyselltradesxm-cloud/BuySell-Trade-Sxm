-- A listing's seller name always comes from the profile, whose names are checked by is_reserved_name().
-- Before: a blank business name ('') kept whatever name the client sent (security review, 2026-12-21).
create or replace function public.set_listing_seller_name()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.seller_id is not null then
    new.seller_name := coalesce(
      (select coalesce(nullif(btrim(business_name), ''), nullif(btrim(name), ''))
         from public.profiles where id = new.seller_id), 'Member');
  end if;
  return new;
end;
$$;
