// AI listing check (supabase/photo-ai-moderation.sql) in a throwaway in-memory Postgres; never the live database.
// Needs: npm i --no-save @electric-sql/pglite   (or PGLITE=<path to the package>)
const assert = require("assert"), fs = require("fs"), path = require("path");
const { PGlite } = require(process.env.PGLITE || "@electric-sql/pglite");
const read = (f) => fs.readFileSync(path.join(__dirname, "..", "supabase", f), "utf8");
const isAdmin = read("admin-fix.sql").match(/create or replace function public\.is_admin\(\)[\s\S]*?\$\$;/i)[0];
const SELLER = "11111111-1111-1111-1111-111111111111", ADMIN = "22222222-2222-2222-2222-222222222222", PRO = "33333333-3333-3333-3333-333333333333";

(async () => {
  const db = new PGlite();
  await db.exec(`
    create role authenticated; create role anon; create role service_role;
    create schema auth; create schema vault; create schema net; create schema extensions;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('app.uid', true), '')::uuid $$;
    create table vault.secrets (name text, decrypted_secret text);
    create view vault.decrypted_secrets as select * from vault.secrets;
    insert into vault.secrets values ('PROJECT_URL', 'https://p.test'), ('PUSH_FUNCTION_SECRET', 's3cret');
    create table net.calls (url text, body jsonb);
    create function net.http_post(url text, headers jsonb, body jsonb, timeout_milliseconds int default 5000) returns bigint
      language sql as $$ insert into net.calls values (url, body); select 1::bigint $$;
    create table public.profiles (id uuid primary key, role text, subscription_status text, subscription_current_period_end timestamptz);
    insert into public.profiles values ('${SELLER}', null, null, null), ('${ADMIN}', 'admin', null, null), ('${PRO}', null, 'active', now() + interval '30 days');
    create table public.listings (id bigint generated always as identity primary key, seller_id uuid, title text, description text,
      category text, photos text[], thumb_photos text[], moderation_status text default 'approved');
    create function public.compute_listing_moderation_status(text, text, text, uuid) returns text language sql as $$ select 'approved' $$;
    grant usage on schema auth, public to authenticated, anon;
    grant all on public.listings to authenticated;
    grant all on all sequences in schema public to authenticated;
  `);
  await db.exec(isAdmin);
  await db.exec(read("photo-ai-moderation.sql"));
  await db.exec(`create trigger set_listing_moderation_status_trigger before insert or update on public.listings
    for each row execute function public.set_listing_moderation_status()`);

  const as = async (uid, role, sql) => {
    await db.exec(`select set_config('app.uid', '${uid || ""}', false); set role ${role};`);
    try { return await db.query(sql); } finally { await db.exec("reset role; select set_config('app.uid', '', false);"); }
  };
  const status = async (id) => (await db.query(`select moderation_status s from public.listings where id = ${id}`)).rows[0].s;
  const calls = async (like) => (await db.query(`select count(*)::int n from net.calls where url like '%${like}'`)).rows[0].n;

  // posting asks for one AI check
  await as(SELLER, "authenticated", `insert into public.listings (seller_id, title, category, photos) values ('${SELLER}', 'Phone', 'elec', '{a.jpg}')`);
  assert.strictEqual(await calls("moderate-listing"), 1, "a new listing is sent to the AI");
  assert.strictEqual(await status(1), "approved", "it is live straight away");

  // wrong secret: nothing happens
  assert.strictEqual((await as(null, "anon", `select public.save_listing_ai_check(1, '{a.jpg}', true, 'gun', 'wrong') ok`)).rows[0].ok, false);
  assert.strictEqual(await status(1), "approved");

  // the photos changed since the AI looked: its answer is not applied
  assert.strictEqual((await as(null, "anon", `select public.save_listing_ai_check(1, '{old.jpg}', true, 'gun', 's3cret') ok`)).rows[0].ok, true);
  assert.strictEqual(await status(1), "approved", "a stale answer does not hide the listing");

  // flagged: hidden, reason kept, admins notified
  await as(null, "anon", `select public.save_listing_ai_check(1, '{a.jpg}', true, 'Photo 1 : arme', 's3cret')`);
  assert.strictEqual(await status(1), "pending", "a flagged listing is hidden");
  assert.strictEqual((await db.query("select reason from public.listing_ai_checks where listing_id = 1")).rows[0].reason, "Photo 1 : arme");
  assert.strictEqual(await calls("send-push"), 1, "the admin gets a notification");
  assert.strictEqual((await db.query("select current_setting('bst.ai_moderation', true) v")).rows[0].v || "", "", "the flag does not outlive the call");

  // the seller still cannot approve themselves
  await as(SELLER, "authenticated", `update public.listings set moderation_status = 'approved' where id = 1`);
  assert.strictEqual(await status(1), "pending", "a seller cannot undo the hiding");
  // the admin can
  await as(ADMIN, "authenticated", `update public.listings set moderation_status = 'approved' where id = 1`);
  assert.strictEqual(await status(1), "approved", "the admin approves as usual");

  // not flagged: stays live, no notification
  await as(SELLER, "authenticated", `insert into public.listings (seller_id, title, category, photos) values ('${SELLER}', 'Console', 'gaming', '{s.jpg}')`);
  await as(null, "anon", `select public.save_listing_ai_check(2, '{s.jpg}', false, '', 's3cret')`);
  assert.strictEqual(await status(2), "approved");
  assert.strictEqual(await calls("send-push"), 1);

  // a listing held by the word / category rules notifies too, and only once
  await db.exec("create or replace function public.compute_listing_moderation_status(text, text, text, uuid) returns text language sql as $$ select 'pending' $$");
  await as(SELLER, "authenticated", `insert into public.listings (seller_id, title, category, photos) values ('${SELLER}', 'Held', 'billet', '{h.jpg}')`);
  assert.strictEqual(await calls("send-push"), 2, "a held new listing notifies the admin");
  assert.match((await db.query("select body->>'body' b from net.calls where url like '%send-push' order by ctid desc limit 1")).rows[0].b, /Held — mot ou catégorie signalé/);
  await as(SELLER, "authenticated", "update public.listings set title = 'Held again' where id = 3");
  assert.strictEqual(await calls("send-push"), 2, "no second notification while it is still waiting");
  await db.exec("create or replace function public.compute_listing_moderation_status(text, text, text, uuid) returns text language sql as $$ select 'approved' $$");
  // new photos are checked again; at most 10 checks a day per listing
  for (let i = 0; i < 12; i++) await as(SELLER, "authenticated", `update public.listings set photos = '{s${i}.jpg}' where id = 2`);
  assert.strictEqual(await calls("moderate-listing"), 2 + 9, "new photos re-check, capped at 10 a day");
  assert.strictEqual(await status(2), "pending", "past the daily cap the listing waits for an admin (fail closed)");

  // owner decisions: Pro accounts and some categories are not checked
  const before = await calls("moderate-listing");
  await as(PRO, "authenticated", `insert into public.listings (seller_id, title, category, photos) values ('${PRO}', 'Pro phone', 'elec', '{p.jpg}')`);
  assert.strictEqual(await calls("moderate-listing"), before, "a Pro account is not checked");
  await as(SELLER, "authenticated", `insert into public.listings (seller_id, title, category, photos) values ('${SELLER}', 'Car', 'voit', '{c.jpg}')`);
  await as(SELLER, "authenticated", `insert into public.listings (seller_id, title, category, photos) values ('${SELLER}', 'Room', 'immo', '{r.jpg}')`);
  assert.strictEqual(await calls("moderate-listing"), before, "exempt categories are not checked for free accounts");
  await as(SELLER, "authenticated", `insert into public.listings (seller_id, title, category, photos) values ('${SELLER}', 'Laptop', 'elec', '{l.jpg}')`);
  assert.strictEqual(await calls("moderate-listing"), before + 1, "other categories are still checked for free accounts");
  console.log("AI listing check: live at once, hidden when flagged, stale answers ignored, secret required, seller cannot undo, admin notified (AI and word/category holds, once), daily cap fails closed, Pro and exempt categories skipped.");
})().catch((e) => { console.error(e); process.exit(1); });
