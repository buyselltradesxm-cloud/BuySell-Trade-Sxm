// Offline check (fake socket, fake session): the live-message channel must join with the
// signed-in user's token. Joined without it, RLS delivers no messages and the page needs a refresh.
const assert = require("assert");
const path = require("path");
const root = path.join(__dirname, "..");
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const exp = Math.floor(Date.now() / 1000) + 3600;
const token = b64({ alg: "HS256", typ: "JWT" }) + "." + b64({ sub: "u1", role: "authenticated", exp }) + ".sig";
const store = { "sb-fake-auth-token": JSON.stringify({ access_token: token, refresh_token: "r", expires_at: exp, expires_in: 3600, token_type: "bearer", user: { id: "u1" } }) };
const sent = [];
class FakeSocket {
  constructor() { this.readyState = 0; setTimeout(() => { this.readyState = 1; this.onopen && this.onopen(); }, 20); }
  send(data) { sent.push(JSON.parse(data)); }
  close() { this.readyState = 3; }
}
globalThis.self = globalThis.window = globalThis;
const lib = require(path.join(root, "lib/supabase-2.74.0.min.js"));
window.db = (lib.createClient || window.supabase.createClient)("https://fake.supabase.co", "ANON_KEY", {
  auth: { storage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: (k) => { delete store[k]; } }, autoRefreshToken: false },
  realtime: { transport: FakeSocket },
});
require(path.join(root, "supabase-api.js"));
window.SB.subscribeInbox(() => {}); // called at startup, like the site does
setTimeout(() => {
  const join = sent.find((m) => m.event === "phx_join");
  assert(join, "the channel never joined");
  assert.strictEqual(join.payload.access_token, token, "the channel joined without the user's token");
  console.log("OK: live messages channel joins with the signed-in token");
  process.exit(0);
}, 800);
