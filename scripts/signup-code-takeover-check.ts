// Simulated Supabase Auth admin API + Resend, then the real signup-code handler.
// Run: npx -y deno run --allow-env --allow-read <this file> <path to index.ts>
Deno.env.set("SUPABASE_URL", "https://sb.test");
Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", "svc");
Deno.env.set("RESEND_API_KEY", "re");
Deno.env.set("TURNSTILE_SECRET_KEY", "ts");

type U = { id: string; email: string; password: string; email_confirmed_at: string | null; user_metadata: Record<string, unknown> };
const users = new Map<string, U>();
const mails: Record<string, string> = {};
let n = 0;
const ok = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s });

globalThis.fetch = async (input: RequestInfo | URL, init: RequestInit = {}) => {
  const url = String(input);
  const body = init.body ? JSON.parse(String(init.body)) : {};
  if (url.includes("turnstile")) return ok({ success: true });
  if (url.includes("consume_security_rate_limit")) return ok(true);
  if (url.includes("api.resend.com")) { mails[body.to[0]] = body.text.match(/is (\d{6})/)?.[1] ?? "EXISTS-NOTICE"; return ok({}); }
  const m = url.match(/\/auth\/v1\/admin\/users(?:\/([^?]+))?(\?.*)?$/);
  if (!m) throw new Error("unexpected fetch " + url);
  const id = m[1] && decodeURIComponent(m[1]);
  if (!id && init.method === "POST") {
    if ([...users.values()].some(u => u.email === body.email)) return ok({ code: "email_exists" }, 422);
    const u: U = { id: `00000000-0000-0000-0000-00000000000${++n}`, email: body.email, password: body.password, email_confirmed_at: null, user_metadata: body.user_metadata };
    users.set(u.id, u); return ok(u);
  }
  if (!id) return ok({ users: [...users.values()] });
  const u = users.get(id);
  if (!u) return ok({ code: "user_not_found" }, 404); // what the real Auth admin API answers
  if (init.method === "PUT") {
    if (body.user_metadata) u.user_metadata = body.user_metadata;
    if (body.password) u.password = body.password;
    if (body.email_confirm === true) u.email_confirmed_at = "now";
  }
  return ok(u);
};

let handler!: (r: Request) => Promise<Response>;
// deno-lint-ignore no-explicit-any
(Deno as any).serve = (h: typeof handler) => { handler = h; };
await import("file:///" + Deno.args[0].replace(/\\/g, "/"));

const call = async (b: Record<string, unknown>) => {
  const r = await handler(new Request("https://fn.test", { method: "POST", headers: { origin: "https://buyselltradesxm.com", "content-type": "application/json" }, body: JSON.stringify(b) }));
  return { status: r.status, body: await r.json() };
};
const assert = (c: unknown, msg: string) => { if (!c) { console.error("FAIL", msg); Deno.exit(1); } console.log("ok  ", msg); };
const victim = "owner@shop.test";

// 1. attacker pre-registers the victim's address with their own password and details
const a = await call({ action: "start", email: victim, password: "attacker-pass", name: "Attacker", phone: "+1 555 0000", captcha_token: "t" });
assert(a.status === 200, "attacker start accepted");
// 2. the real owner signs up later: the pending account is reused
const v = await call({ action: "start", email: victim, password: "owner-pass-123", name: "Owner", captcha_token: "t" });
assert(v.status === 200 && v.body.resent === true, "owner start reuses the pending account");
const id = v.body.user_id;
assert(users.get(id)!.user_metadata.name === "Owner" && !users.get(id)!.user_metadata.phone, "attacker's name and phone are gone");
// 3. a verify without password on a reused signup is refused
const noPw = await call({ action: "verify", email: victim, user_id: id, code: mails[victim] });
assert(noPw.status === 400 && noPw.body.code === "password_required", "reused signup needs the password at verify");
// 4. owner confirms with the code from the inbox: their password wins
const ok1 = await call({ action: "verify", email: victim, user_id: id, code: mails[victim], password: "owner-pass-123" });
assert(ok1.status === 200 && ok1.body.confirmed === true, "owner confirms");
assert(users.get(id)!.password === "owner-pass-123", "account password is the owner's");
// 5. a retry with the same code is still idempotent
const again = await call({ action: "verify", email: victim, user_id: id, code: mails[victim] });
assert(again.status === 200 && again.body.already_confirmed === true, "retry with the right code still says confirmed");
// 6. email/account oracle closed: wrong code on a confirmed account looks like any wrong code
const probe = await call({ action: "verify", email: victim, user_id: id, code: "000000" });
assert(probe.status === 400 && probe.body.code === "invalid_or_expired_code", "confirmed account + wrong code = generic error");
const resend = await call({ action: "resend", email: victim, user_id: id, captcha_token: "t" });
assert(resend.status === 200 && resend.body.accepted === true, "resend on confirmed account looks like any resend");
// 6b. a new signup on a confirmed address answers like a brand-new signup; the owner gets a notice, not a code
const passwordBefore = users.get(id)!.password;
const dup = await call({ action: "start", email: victim, password: "someone-else-1", captcha_token: "t" });
assert(dup.status === 200 && dup.body.accepted === true && /^[0-9a-f-]{36}$/.test(dup.body.user_id) && dup.body.user_id !== id, "existing account: same answer as a new signup, no real id");
assert(mails[victim] === "EXISTS-NOTICE" && users.get(id)!.password === passwordBefore, "owner gets the 'you already have an account' email; password untouched");
const fakeVerify = await call({ action: "verify", email: victim, user_id: dup.body.user_id, code: "123456", password: "someone-else-1" });
assert(fakeVerify.status === 400 && fakeVerify.body.code === "invalid_or_expired_code", "the fake id can never confirm anything");
const fakeResend = await call({ action: "resend", email: victim, user_id: dup.body.user_id, captcha_token: "t" });
assert(fakeResend.status === 200 && fakeResend.body.accepted === true, "resend on the fake id looks real too");
// 7. a verify without password is refused even for a first, non-reused signup (no race window)
const p = await call({ action: "start", email: "solo@x.test", password: "solo-pass-123", captcha_token: "t" });
const p2 = await call({ action: "verify", email: "solo@x.test", user_id: p.body.user_id, code: mails["solo@x.test"] });
assert(p2.status === 400 && p2.body.code === "password_required", "verify always needs the password");
// 8. normal first-time signup still works
const s = await call({ action: "start", email: "new@x.test", password: "new-pass-123", captcha_token: "t" });
const s2 = await call({ action: "verify", email: "new@x.test", user_id: s.body.user_id, code: mails["new@x.test"], password: "new-pass-123" });
assert(s2.status === 200 && users.get(s.body.user_id)!.email_confirmed_at, "plain signup confirms");
console.log("ALL PASS");
