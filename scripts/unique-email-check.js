// Can one Gmail inbox open a second account? Runs the SQL in a throwaway in-memory Postgres.
// Needs: npm i --no-save @electric-sql/pglite   (never touches the live database)
const assert = require("assert"), fs = require("fs"), path = require("path");
const { PGlite } = require(process.env.PGLITE || "@electric-sql/pglite");

(async () => {
  const db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated; create schema auth;
    create table auth.users (id uuid primary key default gen_random_uuid(), email text, created_at timestamptz default now(), email_confirmed_at timestamptz);
    insert into auth.users (email, email_confirmed_at) values ('old.one@gmail.com', now()), ('oldone@gmail.com', now());
  `);
  const script = fs.readFileSync(path.join(__dirname, "..", "supabase", "unique-email-per-account.sql"), "utf8");
  await db.exec(script);
  await db.exec(script); // safe to run twice

  const add = (email) => db.query("insert into auth.users (email, email_confirmed_at) values ($1, now()) returning id", [email]);
  const start = async (email) => (await db.query("insert into auth.users (email) values ($1) returning id", [email])).rows[0].id;
  const confirm = (id) => db.query("update auth.users set email_confirmed_at = now() where id = $1", [id]);
  const refused = (p) => assert.rejects(p, /duplicate key/);

  const { rows: [first] } = await add("John.Doe@Gmail.com");
  for (const copy of ["johndoe@gmail.com", "j.o.h.n.doe+2@gmail.com", "johndoe@googlemail.com", "oldone+x@gmail.com"]) await refused(add(copy));
  await add("john.doe@yahoo.com");
  await add("johndoe@yahoo.com"); // dots matter outside Gmail
  await add(null);
  await add(null);

  // Duplicates that predate the rule can still be updated (sign-in touches the row).
  await db.exec("update auth.users set email = email, created_at = now()");

  // Changing address frees the old one and cannot take someone else's.
  await refused(db.query("update auth.users set email = 'old.one+z@gmail.com' where id = $1", [first.id]));
  await db.query("update auth.users set email = 'new@gmail.com' where id = $1", [first.id]);
  const { rows: [again] } = await add("johndoe@gmail.com");

  await db.query("delete from auth.users where id = $1", [again.id]);
  await add("john.doe@gmail.com");

  // An unconfirmed signup blocks nobody, and only one spelling can ever be confirmed.
  const squatter = await start("v.ictim+x@gmail.com");
  const owner = await start("victim@gmail.com");
  await confirm(owner);
  await refused(confirm(squatter));
  console.log("unique-email-check: OK");
})().catch((e) => { console.error(e); process.exit(1); });
