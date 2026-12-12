-- Messages carry the sender's display name, so chats show "Maria" instead of "SXM member".
-- The apps and the website already read messages.sender_name, but the column never existed
-- live: every send fell back to an insert without it. The server fills it from the profile
-- (business name first, as in the new-message notification), whatever the client sends,
-- so nobody can write a message under someone else's name.

alter table public.messages add column if not exists sender_name text;

create or replace function public.set_message_sender_name()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  select left(coalesce(nullif(btrim(p.business_name), ''), nullif(btrim(p.name), '')), 80)
    into new.sender_name
    from public.profiles p
   where p.id = new.sender_id;
  return new;
end;
$$;

revoke all on function public.set_message_sender_name() from public, anon, authenticated;

drop trigger if exists set_message_sender_name_trigger on public.messages;
create trigger set_message_sender_name_trigger
  before insert on public.messages
  for each row execute function public.set_message_sender_name();

-- Existing messages: take today's profile names. Changes no read flag, so no badge push.
update public.messages m
   set sender_name = left(coalesce(nullif(btrim(p.business_name), ''), nullif(btrim(p.name), '')), 80)
  from public.profiles p
 where p.id = m.sender_id
   and m.sender_name is null;

-- Self-check: the trigger is on, and a name typed by the client is replaced by the profile's.
do $$
declare
  s uuid; r uuid; got text; want text;
begin
  if not exists (select 1 from pg_trigger where tgname = 'set_message_sender_name_trigger'
                 and tgrelid = 'public.messages'::regclass) then
    raise exception 'sender-name trigger missing';
  end if;
  select p.id, left(coalesce(nullif(btrim(p.business_name), ''), nullif(btrim(p.name), '')), 80)
    into s, want from public.profiles p
   where coalesce(nullif(btrim(p.business_name), ''), nullif(btrim(p.name), '')) is not null limit 1;
  select p.id into r from public.profiles p where p.id <> s limit 1;
  if s is null or r is null then return; end if;
  -- The test row and the notification it queues are undone by the inner block's rollback.
  begin
    insert into public.messages (sender_id, recipient_id, body, sender_name)
    values (s, r, 'sender-name self-check', 'Admin') returning sender_name into got;
    raise exception using errcode = 'P0001', message = 'SELFCHECK:' || coalesce(got, '<null>');
  exception when sqlstate 'P0001' then
    if sqlerrm is distinct from 'SELFCHECK:' || coalesce(want, '<null>') then
      raise exception 'sender-name self-check failed: % (want %)', sqlerrm, want;
    end if;
  end;
end $$;
