-- Optional website for every sponsored ad, next to its main link (owner, 2026-12-21).
alter table public.ad_campaigns add column if not exists website text;
alter table public.ad_campaigns drop constraint if exists ad_campaigns_website_https;
alter table public.ad_campaigns add constraint ad_campaigns_website_https
  check (website is null or (website ~* '^https://[^[:space:]]+$' and length(website) <= 300));
update public.ad_campaigns set website = 'https://majestycarrental.com/' where id = 'majesty-car-rental';
