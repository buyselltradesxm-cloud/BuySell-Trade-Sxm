// A queued email's result is saved (supabase/fix-email-queue-id.sql), in a throwaway in-memory Postgres.
// Needs: npm i --no-save @electric-sql/pglite   (or PGLITE=<path to the package>)
const assert = require("assert"), fs = require("fs"), path = require("path");
const { PGlite } = require(process.env.PGLITE || "@electric-sql/pglite");
(async () => {
  const db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create role service_role;
    create table public.email_queue (id bigint generated always as identity primary key, status text, attempts int, locked_at timestamptz,
      provider text, provider_message_id text, last_error text, sent_at timestamptz);
    insert into public.email_queue (status, attempts) values ('processing', 1), ('processing', 5);`);
  await db.exec(fs.readFileSync(path.join(__dirname, "..", "supabase", "fix-email-queue-id.sql"), "utf8"));
  await db.query("select public.mark_email_failed(1, 'boom')");
  await db.query("select public.mark_email_failed(2, 'boom')");
  const r = (await db.query("select status from public.email_queue order by id")).rows.map((x) => x.status);
  assert.deepStrictEqual(r, ["failed", "dead"], "a failure is recorded; five tries stop the retries");
  await db.query("select public.mark_email_sent(1, 'resend', 'abc')");
  const one = (await db.query("select status, provider_message_id p, sent_at from public.email_queue where id = 1")).rows[0];
  assert.ok(one.status === "sent" && one.p === "abc" && one.sent_at, "a success is recorded");
  for (const role of ["anon", "authenticated"]) {
    await db.exec(`set role ${role}`);
    await assert.rejects(db.query("select public.mark_email_sent(1, 'x', 'y')"), /permission denied/, role + " cannot call it");
    await db.exec("reset role");
  }
  console.log("email queue: results saved with the numeric id, retries stop, public callers refused");
})().catch((e) => { console.error(e); process.exit(1); });
