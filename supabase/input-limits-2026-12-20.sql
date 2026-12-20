-- Server-side input limits (2026-12-20 checklist, owner): users write through PostgREST directly,
-- so the browser's checks don't count. Existing data already fits (checked live before applying).

-- 1. Profiles: trim, strip control characters, cap lengths; links are https-only.
create or replace function public.sanitize_profile_input()
returns trigger language plpgsql set search_path = public, pg_temp as $$
  declare
    clean text;
  begin
    new.name := left(btrim(regexp_replace(new.name, '[[:cntrl:]]', '', 'g')), 120);
    new.business_name := left(btrim(regexp_replace(new.business_name, '[[:cntrl:]]', '', 'g')), 120);
    new.phone := left(btrim(regexp_replace(new.phone, '[[:cntrl:]]', '', 'g')), 40);
    new.business_phone := left(btrim(regexp_replace(new.business_phone, '[[:cntrl:]]', '', 'g')), 40);
    new.business_whatsapp := left(btrim(regexp_replace(new.business_whatsapp, '[[:cntrl:]]', '', 'g')), 40);
    -- "example.com" becomes "https://example.com", http:// is upgraded, any other scheme (javascript:) is dropped.
    clean := btrim(regexp_replace(new.business_website, '[[:cntrl:][:space:]]', '', 'g'));
    if clean ~* '^http://' then clean := 'https://' || substr(clean, 8); end if;
    if clean !~* '^https://' and clean ~ '^[A-Za-z0-9.-]+\.[A-Za-z]{2,}(/.*)?$' then clean := 'https://' || clean; end if;
    new.business_website := case when clean ~* '^https://[^[:space:]]+$' and length(clean) <= 300 then clean
                                 when clean = '' then '' end;
    new.business_logo := case when new.business_logo is null or new.business_logo = '' then new.business_logo
                              when new.business_logo ~* '^https://' and length(new.business_logo) <= 500 then new.business_logo end;
    new.avatar_url := case when new.avatar_url is null or new.avatar_url = '' then new.avatar_url
                           when new.avatar_url ~* '^https://' and length(new.avatar_url) <= 500 then new.avatar_url end;
    return new;
  end;
$$;
revoke all on function public.sanitize_profile_input() from public, anon, authenticated;
-- "aa_" so it runs before guard_profile_names_trigger (triggers fire in name order).
drop trigger if exists aa_sanitize_profile_input on public.profiles;
create trigger aa_sanitize_profile_input before insert or update on public.profiles
for each row execute function public.sanitize_profile_input();

-- 2. Listings with a seller: photos must be stored on our own server (no outside tracking
--    pixels, nothing that skips moderation). Seller-less example rows keep their stock photos.
create or replace function public.guard_listing_photo_hosts()
returns trigger language plpgsql set search_path = public, pg_temp as $$
  begin
    if new.seller_id is null then return new; end if;
    if tg_op = 'UPDATE' and new.photos is not distinct from old.photos
       and new.thumb_photos is not distinct from old.thumb_photos then return new; end if;
    if exists (select 1 from unnest(coalesce(new.photos, '{}') || coalesce(new.thumb_photos, '{}')) p
               where p not like 'https://szhaxlmronirhnntlwyb.supabase.co/storage/v1/object/public/listing-photos/%'
                  or p like '%..%') then
      raise exception 'photos must be uploaded to Buy Sell Trade SXM' using errcode = 'check_violation';
    end if;
    return new;
  end;
$$;
revoke all on function public.guard_listing_photo_hosts() from public, anon, authenticated;
drop trigger if exists guard_listing_photo_hosts on public.listings;
create trigger guard_listing_photo_hosts before insert or update on public.listings
for each row execute function public.guard_listing_photo_hosts();

-- 3. Reports: cap the free text (only admins read it).
alter table public.reports drop constraint if exists reports_text_length;
alter table public.reports add constraint reports_text_length
  check (char_length(coalesce(reason, '')) <= 200 and char_length(coalesce(notes, '')) <= 2000);
