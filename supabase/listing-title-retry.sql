-- Hourly: ask again for active listings whose French/English titles never arrived
-- (AI key refused, timeout, rate limit). Undo: select cron.unschedule('retry-listing-titles');
-- shortcut: a listing the AI always declines is retried forever, add an attempt cap if that shows up in the AI bill
select cron.schedule('retry-listing-titles', '37 * * * *', $job$
  select public.queue_listing_keywords(id) from (
    select id from public.listings
    where (title_fr is null or title_en is null) and status = 'active' and seller_id is not null
    order by random() limit 10) missing;
$job$);
