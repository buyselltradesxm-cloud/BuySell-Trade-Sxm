-- Only the team may look like the team (security check 2026-12-11, weakness A).
-- Refuses profile names that read as "admin", "moderator" or the site's own name,
-- also when written with lookalike letters: Cyrillic а, Greek ο, 4dm1n, accents, fullwidth.
-- Listing seller names are copied from the profile (set_listing_seller_name), so this covers them too.
-- Existing names are left alone: the rule runs only when a name is set or changed.

create or replace function public.is_reserved_name(n text)
returns boolean language sql immutable set search_path = '' as $$
  select v ~ '(^|[^a-z])(admin|moderat(or|eur|rice|ion))' or regexp_replace(v, '[^a-z]', '', 'g') ~ '^(admin|moderat(or|eur|rice|ion))|buyselltrade|bstsxm|^bst(team|support|staff)?$' from (select translate(regexp_replace(lower(normalize(coalesce(n, ''), NFKD)), '[\u0300-\u036f]', '', 'g'), 'аеорсухкмтвніѕјԁӏԛԝѵɡһոսпαοερχγκτβηινμδωɑıłøđ0134578@$!|', 'aeopcyxkmtbhisjdlqwvghnunaoepxyktbnivudwailodoieastbasil') as v) s
$$;
revoke all on function public.is_reserved_name(text) from public, anon, authenticated;

create or replace function public.guard_profile_names()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  -- The stored role decides, never the new one: a hostile update could send role = 'admin' along.
  if tg_op = 'UPDATE' then
    if old.role = 'admin' then return new; end if;
    if new.name is distinct from old.name and public.is_reserved_name(new.name)
       or new.business_name is distinct from old.business_name and public.is_reserved_name(new.business_name) then
      raise exception using errcode = '23514',
        message = 'This name is reserved for the Buy Sell Trade SXM team. Please choose another name.';
    end if;
    return new;
  end if;
  -- An upsert on an existing profile also fires this INSERT branch first: leave it to the UPDATE branch,
  -- or every profile save would quietly rename an existing account.
  if exists (select 1 from public.profiles p where p.id = new.id) then return new; end if;
  -- A signup never fails over its name: a reserved one is replaced and can be changed later.
  if public.is_reserved_name(new.name) then new.name := 'Member'; end if;
  if public.is_reserved_name(new.business_name) then new.business_name := null; end if;
  return new;
end
$$;
revoke all on function public.guard_profile_names() from public, anon, authenticated;

drop trigger if exists guard_profile_names_trigger on public.profiles;
create trigger guard_profile_names_trigger
  before insert or update of name, business_name on public.profiles
  for each row execute function public.guard_profile_names();

-- Self-check: fails the whole script (nothing kept) if the rule misreads a name.
do $$
begin
  assert public.is_reserved_name('Аdmin') and public.is_reserved_name('4dm1n') and public.is_reserved_name('ａｄｍｉｎ')
     and public.is_reserved_name('Buy Sell Trade SXM') and public.is_reserved_name('Modérateur'), 'reserved name not caught';
  assert not public.is_reserved_name('Badminton Shop') and not public.is_reserved_name('Admiral Rentals')
     and not public.is_reserved_name('Best Cars SXM') and not public.is_reserved_name(null), 'ordinary name refused';
end
$$;
