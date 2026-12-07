// Self-check for supabase/functions/_shared/purgeUser.ts with a simulated Supabase.
// Run: npx -y deno run scripts/purge-user-check.ts
import { callerIsAdmin, purgeUserContent } from "../supabase/functions/_shared/purgeUser.ts";
const U = "11111111-2222-3333-4444-555555555555", OTHER = "99999999-2222-3333-4444-555555555555";
const files: Record<string, string[]> = {
  "listing-photos": [`${U}/a.jpg`, `${U}/thumbs/a.webp`, `${OTHER}/b.jpg`],
  "avatars": [`${U}/me.jpg`],
};
const deletedListingsFor: string[] = [];
let adminAnswer = false;
const ok = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s });
globalThis.fetch = async (input: RequestInfo | URL, init: RequestInit = {}) => {
  const url = String(input), body = init.body ? JSON.parse(String(init.body)) : {};
  if (url.includes("/rest/v1/listings?seller_id=eq.")) { deletedListingsFor.push(url.split("eq.")[1]); return new Response(null, { status: 204 }); }
  let m = url.match(/\/storage\/v1\/object\/list\/(.+)$/);
  if (m) {
    const seen = new Set<string>(), out: { name: string; id: string | null }[] = [];
    for (const p of files[m[1]].filter(p => p.startsWith(body.prefix))) {
      const rest = p.slice(body.prefix.length), head = rest.split("/")[0];
      if (rest.includes("/")) { if (!seen.has(head)) { seen.add(head); out.push({ name: head, id: null }); } }
      else out.push({ name: rest, id: "x" });
    }
    return ok(out);
  }
  m = url.match(/\/storage\/v1\/object\/([^/]+)$/);
  if (m && init.method === "DELETE") { files[m[1]] = files[m[1]].filter(p => !body.prefixes.includes(p)); return ok([]); }
  if (url.endsWith("/auth/v1/user")) return (init.headers as Record<string, string>).Authorization === "Bearer good" ? ok({ id: U }) : ok({}, 401);
  if (url.endsWith("/rpc/is_admin")) return ok(adminAnswer);
  throw new Error("unexpected " + url);
};
const check = (c: unknown, msg: string) => { if (!c) { console.error("FAIL", msg); Deno.exit(1); } console.log("ok  ", msg); };
await purgeUserContent("https://sb.test", "svc", U);
check(deletedListingsFor.join() === U, "listings of that user deleted");
check(files["listing-photos"].join() === `${OTHER}/b.jpg`, "user's photos incl. subfolder removed, other user's kept");
check(files["avatars"].length === 0, "avatar removed");
let threw = false; try { await purgeUserContent("https://sb.test", "svc", "../x"); } catch { threw = true; }
check(threw, "non-uuid id refused");
check(!(await callerIsAdmin("https://sb.test", "svc", "good")).ok, "admin role without phone code (is_admin false) = not admin");
adminAnswer = true;
check((await callerIsAdmin("https://sb.test", "svc", "good")).ok, "is_admin true = admin");
check(!(await callerIsAdmin("https://sb.test", "svc", "bad")).ok, "invalid token = not admin");
console.log("ALL PASS");
