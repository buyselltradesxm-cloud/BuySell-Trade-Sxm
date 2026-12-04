-- One account per real inbox. Gmail ignores dots and "+anything", so
-- j.doe+2@gmail.com and jdoe@gmail.com are the same person.
-- The login email stays exactly as typed; only this comparison key is cleaned.

create or replace function public.email_key(email text)
returns text language sql immutable set search_path = '' as $$
  select case
    when split_part(lower(trim(email)), '@', 2) in ('gmail.com', 'googlemail.com')
      then replace(split_part(split_part(lower(trim(email)), '@', 1), '+', 1), '.', '') || '@gmail.com'
    else lower(trim(email))
  end
$$;

create table if not exists public.account_email_keys (
  key text primary key,
  user_id uuid not null references auth.users(id) on delete cascade
);
alter table public.account_email_keys enable row level security;
revoke all on public.account_email_keys from anon, authenticated;

-- The primary key does the refusing, so two signups at the same instant cannot both pass.
create or replace function public.claim_email_key()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    if new.email is not distinct from old.email
       and (new.email_confirmed_at is null) = (old.email_confirmed_at is null) then return new; end if;
    delete from public.account_email_keys where user_id = new.id;
  end if;
  -- Only a proven inbox holds a key, so an abandoned or hostile signup cannot block its owner.
  if new.email_confirmed_at is not null and coalesce(new.email, '') <> '' then
    insert into public.account_email_keys (key, user_id) values (public.email_key(new.email), new.id);
  end if;
  return new;
end
$$;
revoke all on function public.claim_email_key() from public, anon, authenticated;

drop trigger if exists claim_email_key_trigger on auth.users;
create trigger claim_email_key_trigger
  after insert or update of email, email_confirmed_at on auth.users
  for each row execute function public.claim_email_key();

-- Release keys held by accounts that never confirmed (first version of this script).
delete from public.account_email_keys k using auth.users u where u.id = k.user_id and u.email_confirmed_at is null;

-- Existing accounts. Where two already share an inbox, both keep working; the oldest holds the key.
insert into public.account_email_keys (key, user_id)
select public.email_key(email), id from auth.users
where coalesce(email, '') <> '' and email_confirmed_at is not null
order by created_at
on conflict (key) do nothing;
