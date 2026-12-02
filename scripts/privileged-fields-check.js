// Can a signed-in user give themselves something by sending an extra field?
// Runs the repo's own guard triggers in a throwaway in-memory Postgres and attacks them.
// Needs: npm i --no-save @electric-sql/pglite   (local only, never touches the live database)
const assert = require("assert"), fs = require("fs"), path = require("path");
const { PGlite } = require(process.env.PGLITE || "@electric-sql/pglite");
const sql = (file) => fs.readFileSync(path.join(__dirname, "..", "supabase", file), "utf8");
const pick = (file, re) => { const m = sql(file).match(re); assert(m, `${re} not found in ${file}`); return m[0]; };
const fn = (file, name) => pick(file, new RegExp(`create or replace function (public\\.)?${name}\\s*\\([\\s\\S]*?\\$\\$;`, "i"));
const trigger = (file, name) => pick(file, new RegExp(`create trigger ${name}\\b[\\s\\S]*?;`, "i"));
const guard = async (db, file, func, trig) => { await db.exec(fn(file, func)); await db.exec(trigger(file, trig)); };

const USER = "11111111-1111-1111-1111-111111111111", SELLER = "22222222-2222-2222-2222-222222222222";

(async () => {
  const db = new PGlite();
  await db.exec(`
    create role authenticated;
    create schema auth;
    create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('app.uid', true), '')::uuid $$;
    create function auth.role() returns text language sql stable as $$ select case when auth.uid() is null then 'service_role' else 'authenticated' end $$;
    create table public.profiles (id uuid primary key, name text, email text, role text, account_type text default 'personal', account_plan text,
      subscription_status text, subscription_started timestamptz, subscription_current_period_end timestamptz, subscription_cancel_at_period_end boolean,
      stripe_customer_id text, stripe_subscription_id text, paypal_subscription_id text, paypal_payer_id text, subscription_provider text,
      paypal_checkout_started_at timestamptz, apple_transaction_id text, google_play_purchase_token text, google_play_product_id text, plan_granted_until timestamptz);
    create table public.listings (id bigint generated always as identity primary key, seller_id uuid, title text, status text, created_at timestamptz,
      expires_at timestamptz, expired_at timestamptz, renewal_requested_at timestamptz, renewal_response_at timestamptz, moderation_status text,
      photos text[], thumb_photos text[], is_pro boolean, is_boosted boolean, boost_days int, boost_price_eur numeric, boost_price_usd numeric,
      boost_started_at timestamptz, boost_source text, boost_month text, boost_plan text);
    create table public.messages (id bigint generated always as identity primary key, listing_id bigint, sender_id uuid, recipient_id uuid,
      body text not null, read boolean default false, created_at timestamptz default now());
    create table public.message_ad_rewards (user_id uuid, listing_id bigint);
    create table public.banned_users (user_id uuid);
    grant usage on schema auth, public to authenticated;
    grant all on all tables in schema public to authenticated;
    grant all on all sequences in schema public to authenticated;
  `);
  await db.exec(fn("admin-fix.sql", "is_admin"));
  await db.exec(fn("security-hardening-v2.sql", "handle_new_user"));
  await db.exec("create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user()");
  await guard(db, "admin-fix.sql", "protect_profile_role", "protect_profile_role_trigger");
  await guard(db, "paypal-billing.sql", "protect_profile_billing", "protect_profile_billing_trigger");
  await guard(db, "apple-purchases.sql", "protect_apple_billing_column", "protect_apple_billing_column");
  await guard(db, "google-play-purchases.sql", "protect_google_play_billing_column", "protect_google_play_billing_column");
  await guard(db, "granted-plans.sql", "protect_plan_grant_column", "protect_plan_grant_column_trigger");
  await guard(db, "protect-paid-columns.sql", "protect_listing_boost_flags", "protect_listing_boost_flags_trigger");
  await guard(db, "protect-listing-seller-columns.sql", "protect_listing_seller_columns", "zz_protect_listing_seller_columns_trigger");
  await db.exec(fn("security-hardening-v3.sql", "message_rate_ok"));
  await guard(db, "rewarded-messages.sql", "enforce_message_rate_limit", "enforce_message_rate_limit_trigger");

  // like the Data API: a signed-in request runs as the "authenticated" database role ("" = server side)
  const as = async (uid) => {
    await db.exec("reset role");
    await db.query("select set_config('app.uid', $1, false)", [uid || ""]);
    if (uid) await db.exec("set role authenticated");
  };
  const one = async (q, p) => (await db.query(q, p)).rows[0];

  // 1. Sign up claiming to be an admin.
  await db.query("insert into auth.users values ($1, 'x@example.com', $2)", [USER, { name: "X", role: "admin", account_plan: "business-unlimited" }]);
  assert.strictEqual((await one("select role from profiles where id = $1", [USER])).role, "user", "signup made an admin");
  console.log("OK  sign-up with role=admin gives a normal user");

  // 2. Signed in, send every privileged profile field.
  await as(USER);
  await db.query(`update profiles set role='admin', account_plan='business-unlimited', subscription_status='active', subscription_current_period_end='2099-01-01',
    stripe_customer_id='cus_x', stripe_subscription_id='sub_x', paypal_subscription_id='I-x', subscription_provider='paypal',
    apple_transaction_id='1', google_play_purchase_token='t', google_play_product_id='p', plan_granted_until='2099-01-01' where id=$1`, [USER]);
  const p = await one("select * from profiles where id = $1", [USER]);
  assert.strictEqual(p.role, "user");
  for (const k of ["subscription_status", "subscription_current_period_end", "stripe_customer_id", "stripe_subscription_id", "paypal_subscription_id",
    "subscription_provider", "apple_transaction_id", "google_play_purchase_token", "google_play_product_id", "plan_granted_until"]) assert(p[k] == null, `${k} was accepted: ${p[k]}`);
  assert(p.account_plan !== "business-unlimited", "plan was accepted");
  console.log("OK  role, plan and payment fields sent by the user are ignored");

  // 3. Post a listing with paid flags and a far-future expiry.
  const l = await one(`insert into listings (seller_id, title, is_pro, is_boosted, boost_days, expires_at, status) values ($1,'t',true,true,999,'2099-01-01','active') returning *`, [USER]);
  assert(!l.is_pro && !l.is_boosted && l.boost_days == null, "paid listing flags were accepted");
  assert(new Date(l.expires_at) < new Date("2090-01-01"), "expiry was accepted");
  console.log("OK  Pro badge, boost and expiry sent by the user are ignored");

  // 4. Messages: a back-dated message used to slip past the anti-spam limit.
  await as("");
  await db.query("insert into profiles (id, role, account_type, subscription_status) values ($1, 'user', 'personal', null) on conflict do nothing", [SELLER]);
  await db.query("update profiles set account_type='business', subscription_status='active' where id=$1", [USER]); // paid: no 5-per-listing cap
  await as(USER);
  const send = () => db.query("insert into messages (sender_id, recipient_id, body, created_at, read) values ($1,$2,'hi','2000-01-01',true)", [USER, SELLER]);
  const flood = async (n) => { let sent = 0; for (let i = 0; i < n; i++) { try { await send(); sent++; } catch (e) { assert.match(e.message, /rate limit/); break; } } return sent; };

  assert.strictEqual(await flood(30), 30, "expected the hole to exist without the fix");
  console.log("HOLE  without the fix: 30 back-dated messages all accepted (limit is 10 a minute)");

  await as(""); await db.query("delete from messages");
  await db.exec(sql("message-server-fields.sql"));
  await as(USER);
  assert.strictEqual(await flood(30), 10, "the limit must hold with the fix");
  const m = await one("select bool_and(not read) unread, min(created_at) first from messages");
  assert(m.unread && new Date(m.first).getFullYear() > 2000, "date or read flag still chosen by the sender");
  console.log("OK  with the fix: stopped at 10, server date, unread");
})().catch((error) => { console.error("FAIL", error.message); process.exit(1); });
