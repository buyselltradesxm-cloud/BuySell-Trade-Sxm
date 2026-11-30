-- ============================================================
--  Buy Sell Trade Sxm — email results can be saved again
--  email_queue.id is a bigint on the live database, but mark_email_sent /
--  mark_email_failed took a uuid: no result was ever recorded, so a queued
--  email was retried every 15 minutes for ever. Safe to re-run.
-- ============================================================
begin;
drop function if exists public.mark_email_sent(uuid, text, text);
drop function if exists public.mark_email_failed(uuid, text);

create or replace function public.mark_email_sent(
  email_id bigint,
  provider_name text,
  provider_id text
)
returns public.email_queue
language plpgsql
security definer
set search_path = public
as $$
declare
  row public.email_queue;
begin
  update public.email_queue
     set status = 'sent',
         provider = provider_name,
         provider_message_id = provider_id,
         sent_at = now(),
         locked_at = null,
         last_error = null
   where id = email_id
   returning * into row;

  return row;
end;
$$;

revoke execute on function public.mark_email_sent(bigint, text, text) from public;
grant execute on function public.mark_email_sent(bigint, text, text) to service_role;

create or replace function public.mark_email_failed(
  email_id bigint,
  error_message text
)
returns public.email_queue
language plpgsql
security definer
set search_path = public
as $$
declare
  row public.email_queue;
begin
  update public.email_queue
     set status = case when attempts >= 5 then 'dead' else 'failed' end,
         locked_at = null,
         last_error = left(coalesce(error_message, 'unknown error'), 1000)
   where id = email_id
   returning * into row;

  return row;
end;
$$;

revoke execute on function public.mark_email_failed(bigint, text) from public;
grant execute on function public.mark_email_failed(bigint, text) to service_role;
revoke execute on function public.mark_email_sent(bigint, text, text) from anon, authenticated;
revoke execute on function public.mark_email_failed(bigint, text) from anon, authenticated;
commit;
