-- ============================================================
--  Buy Sell Trade Sxm — unread number on the app icon (iPhone; Android
--  launchers that show one). Owner request 2026-12-01, no app build needed:
--  - each new-message notification carries the receiver's unread count;
--  - when messages are marked read, the iPhone gets a silent update with the
--    new count (0 = the red number goes away).
--  Same live notify function otherwise. Safe to re-run.
-- ============================================================
CREATE OR REPLACE FUNCTION public.notify_push_on_message()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare
  fn_url text;
  fn_secret text;
  sender_name text;
begin
  -- No point pushing to yourself.
  if new.recipient_id is null or new.recipient_id = new.sender_id then
    return new;
  end if;

  select decrypted_secret into fn_url
    from vault.decrypted_secrets where name = 'PROJECT_URL' limit 1;
  select decrypted_secret into fn_secret
    from vault.decrypted_secrets where name = 'PUSH_FUNCTION_SECRET' limit 1;
  if fn_url is null or fn_secret is null then
    return new;  -- not configured yet — stay silent, don't break inserts
  end if;

  select coalesce(business_name, name, 'Buy Sell Trade Sxm')
    into sender_name
    from public.profiles where id = new.sender_id;

  perform net.http_post(
    url := fn_url || '/functions/v1/send-push',
    headers := jsonb_build_object(
      'content-type', 'application/json',
      'x-push-secret', fn_secret
    ),
    body := jsonb_build_object(
      'user_id', new.recipient_id,
      -- Brand title and a short line: never the message itself (it may show on a locked screen).
      'title', 'Buy Sell Trade SXM',
      'body', '💬 New message from ' || left(coalesce(sender_name, 'a member'), 60),
      'url', '/marketplace.html?src=push&conv=' || coalesce(new.listing_id::text, '0') || ':' || new.sender_id,
      'tag', 'msg:' || coalesce(new.listing_id::text, '0') || ':' || new.sender_id,
      -- Number on the app icon: this person's unread messages, this one included (AFTER INSERT).
      'badge', (select count(*)::int from public.messages m where m.recipient_id = new.recipient_id and not coalesce(m.read, false))
    )
  );
  return new;
exception when others then
  -- Never let a notification failure roll back the message insert.
  return new;
end;
$function$;

create or replace function public.push_badge_after_read()
returns trigger language plpgsql security definer set search_path = public, extensions as $$
declare
  fn_url text;
  fn_secret text;
  r record;
begin
  select decrypted_secret into fn_url from vault.decrypted_secrets where name = 'PROJECT_URL' limit 1;
  select decrypted_secret into fn_secret from vault.decrypted_secrets where name = 'PUSH_FUNCTION_SECRET' limit 1;
  if fn_url is null or fn_secret is null then return null; end if;
  -- One update per person whose messages just turned read in this statement.
  for r in
    select distinct n.recipient_id as id
      from new_rows n join old_rows o on o.id = n.id
     where n.recipient_id is not null and coalesce(n.read, false) and not coalesce(o.read, false)
     limit 50
  loop
    perform net.http_post(
      url := fn_url || '/functions/v1/send-push',
      headers := jsonb_build_object('content-type', 'application/json', 'x-push-secret', fn_secret),
      body := jsonb_build_object('user_id', r.id, 'badge_only', true,
        'badge', (select count(*)::int from public.messages m where m.recipient_id = r.id and not coalesce(m.read, false))));
  end loop;
  return null;
exception when others then
  return null;  -- the icon number must never block marking messages read
end;
$$;
revoke execute on function public.push_badge_after_read() from public, anon, authenticated;

drop trigger if exists push_badge_after_read_trigger on public.messages;
create trigger push_badge_after_read_trigger
  after update on public.messages
  referencing old table as old_rows new table as new_rows
  for each statement execute function public.push_badge_after_read();
