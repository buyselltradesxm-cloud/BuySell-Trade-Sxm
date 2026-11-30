-- ============================================================
--  Buy Sell Trade Sxm — photo edits no longer send a listing back to review
--  Owner decision 2026-11-30: a post whose photos were added or changed after
--  it was saved was hidden ("pending") until an admin approved it, which hid
--  real posts. The banned-word / category checks are unchanged.
--  Same function as live, minus that one block. Safe to re-run.
-- ============================================================
CREATE OR REPLACE FUNCTION public.protect_listing_seller_columns()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
begin
  if current_user <> 'authenticated' or public.is_admin() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.created_at := now();
    new.expires_at := now() + interval '30 days';
    new.expired_at := null;
    new.renewal_requested_at := null;
    new.renewal_response_at := null;
    if coalesce(new.status, 'active') not in ('active', 'sold', 'reserved') then
      new.status := 'active';
    end if;
    return new;
  end if;

  new.id := old.id;
  new.created_at := old.created_at;
  new.expires_at := old.expires_at;
  new.expired_at := old.expired_at;
  new.renewal_requested_at := old.renewal_requested_at;
  new.renewal_response_at := old.renewal_response_at;

  -- Sellers may switch between active / sold / reserved. Leaving
  -- 'expired' goes through confirm_listing_available only.
  if new.status is distinct from old.status
     and (coalesce(old.status, 'active') = 'expired'
          or coalesce(new.status, 'active') not in ('active', 'sold', 'reserved')) then
    new.status := old.status;
  end if;

  -- Photos may be added or changed without sending the listing back to the
  -- review queue (owner decision 2026-11-30). Title, description and category
  -- edits are still re-checked by set_listing_moderation_status().

  return new;
end;
$function$;
