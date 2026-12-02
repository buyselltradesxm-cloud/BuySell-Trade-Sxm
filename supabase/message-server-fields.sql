-- ============================================================
--  Buy Sell Trade Sxm — the server, not the sender, dates a message
--  Run in: Supabase Dashboard > SQL Editor > New query > paste all > Run
--  Idempotent — safe to re-run.
--
--  WHY: the Data API saves any column a signed-in user sends, and nothing
--  pinned messages.created_at or messages.read. A back-dated message is
--  never counted by message_rate_ok (10 a minute, 200 a day), so the
--  anti-spam limit could be skipped; a future date pinned a conversation to
--  the top of the inbox; read = true hid a new message as already seen.
-- ============================================================

create or replace function public.set_message_server_fields()
returns trigger language plpgsql set search_path = public as $$
begin
  if auth.uid() is null then  -- service role and maintenance writes
    return new;
  end if;
  new.created_at := now();
  new.read := false;
  return new;
end;
$$;

drop trigger if exists set_message_server_fields_trigger on public.messages;
create trigger set_message_server_fields_trigger
  before insert on public.messages
  for each row execute function public.set_message_server_fields();

-- Check: the guards installed on the live tables. Expected among them:
--   protect_profile_role_trigger, protect_profile_billing_trigger, protect_apple_billing_column,
--   protect_google_play_billing_column, protect_plan_grant_column_trigger,
--   protect_listing_boost_flags_trigger, zz_protect_listing_seller_columns_trigger,
--   enforce_message_rate_limit_trigger, set_message_server_fields_trigger
select c.relname as table_name, t.tgname as guard
  from pg_trigger t
  join pg_class c on c.oid = t.tgrelid
 where c.relnamespace = 'public'::regnamespace
   and c.relname in ('profiles', 'listings', 'messages')
   and not t.tgisinternal
 order by 1, 2;
