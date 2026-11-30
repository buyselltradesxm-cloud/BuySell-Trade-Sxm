// App icon unread number (supabase/message-app-badge.sql) in a throwaway in-memory Postgres; never the live database.
// Needs: npm i --no-save @electric-sql/pglite   (or PGLITE=<path to the package>)
const assert = require("assert"), fs = require("fs"), path = require("path");
const { PGlite } = require(process.env.PGLITE || "@electric-sql/pglite");
const A = "11111111-1111-1111-1111-111111111111", B = "22222222-2222-2222-2222-222222222222";
(async () => {
  const db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create schema vault; create schema net; create schema extensions;
    create table vault.secrets (name text, decrypted_secret text); create view vault.decrypted_secrets as select * from vault.secrets;
    insert into vault.secrets values ('PROJECT_URL', 'https://p.test'), ('PUSH_FUNCTION_SECRET', 's');
    create table net.calls (url text, body jsonb);
    create function net.http_post(url text, headers jsonb, body jsonb, timeout_milliseconds int default 5000) returns bigint
      language sql as $$ insert into net.calls values (url, body); select 1::bigint $$;
    create table public.profiles (id uuid primary key, name text, business_name text);
    insert into public.profiles values ('${A}', 'Ann', null), ('${B}', 'Bob', null);
    create table public.messages (id bigint generated always as identity primary key, listing_id bigint, sender_id uuid, recipient_id uuid, body text, read boolean default false);`);
  await db.exec(fs.readFileSync(path.join(__dirname, "..", "supabase", "message-app-badge.sql"), "utf8"));
  await db.exec(`create trigger trg_notify_push_on_message after insert on public.messages for each row execute function public.notify_push_on_message()`);
  const last = async () => (await db.query("select body from net.calls order by ctid desc limit 1")).rows[0].body;
  await db.query(`insert into public.messages (listing_id, sender_id, recipient_id, body) values (1, '${A}', '${B}', 'hi')`);
  assert.strictEqual((await last()).badge, 1, "first unread message: 1 on the icon");
  await db.query(`insert into public.messages (listing_id, sender_id, recipient_id, body) values (1, '${A}', '${B}', 'there?')`);
  assert.strictEqual((await last()).badge, 2, "second: 2");
  const before = (await db.query("select count(*)::int n from net.calls")).rows[0].n;
  await db.query(`update public.messages set read = true where recipient_id = '${B}'`);
  const calls = (await db.query("select body from net.calls order by ctid")).rows.slice(before).map((r) => r.body);
  assert.strictEqual(calls.length, 1, "one silent update for the whole read action");
  assert.deepStrictEqual({ u: calls[0].user_id, only: calls[0].badge_only, n: calls[0].badge }, { u: B, only: true, n: 0 }, "everything read: 0");
  await db.query(`update public.messages set body = body where recipient_id = '${B}'`);
  assert.strictEqual((await db.query("select count(*)::int n from net.calls")).rows[0].n, before + 1, "other edits send nothing");
  console.log("app icon number: counted with each message, silent 0 when read, nothing on other edits");
})().catch((e) => { console.error(e); process.exit(1); });
