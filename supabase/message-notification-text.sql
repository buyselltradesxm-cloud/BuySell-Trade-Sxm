-- ============================================================
--  Buy Sell Trade Sxm — new-message notifications: brand title + short line
--  Owner request 2026-11-30: the notification shows "Buy Sell Trade SXM" and
--  "💬 New message from <name>" (iPhone, Android, browsers). The message text
--  itself is read in the app. Same function as live otherwise. Safe to re-run.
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
      'tag', 'msg:' || coalesce(new.listing_id::text, '0') || ':' || new.sender_id
    )
  );
  return new;
exception when others then
  -- Never let a notification failure roll back the message insert.
  return new;
end;
$function$;
