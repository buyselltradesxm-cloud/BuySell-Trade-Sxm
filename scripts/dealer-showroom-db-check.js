// Dealer showroom rule: only an active Pro account can file a listing in "dealer-inventory".
// Runs supabase/dealer-showroom.sql in a throwaway in-memory Postgres (never the live database).
// Needs: npm i --no-save @electric-sql/pglite   (or PGLITE=<path to the package>)
const assert = require("assert"), fs = require("fs"), path = require("path");
const { PGlite } = require(process.env.PGLITE || "@electric-sql/pglite");
const read = (file) => fs.readFileSync(path.join(__dirname, "..", "supabase", file), "utf8");
const isAdmin = read("admin-fix.sql").match(/create or replace function public\.is_admin\(\)[\s\S]*?\$\$;/i)[0];

const PRO = "11111111-1111-1111-1111-111111111111", PERSONAL = "22222222-2222-2222-2222-222222222222",
  LAPSED = "33333333-3333-3333-3333-333333333333", ADMIN = "44444444-4444-4444-4444-444444444444";

(async () => {
  const db = new PGlite();
  await db.exec(`
    create role authenticated; create role anon;
    create schema auth;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('app.uid', true), '')::uuid $$;
    create table public.profiles (id uuid primary key, role text, account_type text, subscription_status text, subscription_current_period_end timestamptz);
    create table public.listings (id bigint generated always as identity primary key, seller_id uuid, category text, subcategory text);
    grant usage on schema auth, public to authenticated;
    grant all on all tables in schema public to authenticated;
    grant all on all sequences in schema public to authenticated;
    insert into public.profiles values
      ('${PRO}', null, 'business', 'active', now() + interval '10 days'),
      ('${PERSONAL}', null, 'personal', null, null),
      ('${LAPSED}', null, 'business', 'active', now() - interval '1 day'),
      ('${ADMIN}', 'admin', 'personal', null, null);
  `);
  await db.exec(isAdmin);
  await db.exec(read("dealer-showroom.sql"));

  const as = async (uid, statement) => {
    await db.exec(`select set_config('app.uid', '${uid}', false); set role authenticated;`);
    try { await db.exec(statement); return "ok"; }
    catch (e) { return /dealer_showroom_requires_pro/.test(e.message) ? "refused" : e.message; }
    finally { await db.exec("reset role; select set_config('app.uid', '', false);"); }
  };
  const insert = (uid, sub) => as(uid, `insert into public.listings (seller_id, category, subcategory) values ('${uid}', 'voit', '${sub}')`);

  assert.strictEqual(await insert(PRO, "dealer-inventory"), "ok", "a Pro dealer can publish in the showroom");
  assert.strictEqual(await insert(PERSONAL, "dealer-inventory"), "refused", "a personal account cannot");
  assert.strictEqual(await insert(LAPSED, "dealer-inventory"), "refused", "an ended Pro plan cannot");
  assert.strictEqual(await insert(PERSONAL, "car-sale"), "ok", "other subcategories stay open to everyone");
  assert.strictEqual(await insert(ADMIN, "dealer-inventory"), "ok", "admins are not limited");

  // moving an existing car into the showroom is checked like a new one
  const own = (uid) => db.query(`select id from public.listings where seller_id = '${uid}' and subcategory = 'car-sale' limit 1`).then((r) => r.rows[0].id);
  assert.strictEqual(await as(PERSONAL, `update public.listings set subcategory = 'dealer-inventory' where id = ${await own(PERSONAL)}`), "refused", "no moving in without Pro");
  // a dealer whose plan ended keeps editing the cars already in the showroom
  const shown = (await db.query(`select id from public.listings where seller_id = '${PRO}'`)).rows[0].id;
  await db.exec(`update public.profiles set subscription_current_period_end = now() - interval '1 day' where id = '${PRO}'`);
  assert.strictEqual(await as(PRO, `update public.listings set category = 'voit' where id = ${shown}`), "ok", "existing showroom cars stay editable");
  // server jobs (no signed-in user) are not limited
  await db.exec(`insert into public.listings (seller_id, category, subcategory) values ('${PERSONAL}', 'voit', 'dealer-inventory')`);
  console.log("Dealer showroom rule: Pro only, lapsed and personal refused, moves checked, existing cars kept, admins and server jobs allowed.");
})().catch((e) => { console.error(e); process.exit(1); });
