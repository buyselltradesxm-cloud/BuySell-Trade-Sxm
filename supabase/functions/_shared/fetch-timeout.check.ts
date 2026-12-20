// Run: npx -y deno run --allow-net supabase/functions/_shared/fetch-timeout.check.ts
import { withTimeout } from "./fetch-timeout.ts";

const server = Deno.serve({ hostname: "127.0.0.1", port: 0, onListen() {} }, async (req) => {
  if (new URL(req.url).pathname === "/slow") await new Promise((r) => setTimeout(r, 3000));
  return new Response(req.method === "POST" ? await req.text() : "ok");
});
const base = `http://127.0.0.1:${server.addr.port}`;
const limited = withTimeout(fetch, 300);
const fails = async (p: Promise<Response>) => { try { await (await p).text(); return false; } catch { return true; } };

// A normal call still works and keeps its options.
if (await (await limited(`${base}/fast`, { method: "POST", body: "x" })).text() !== "x") throw new Error("FAIL options lost");
// No signal: the limit applies.
let t = Date.now();
if (!await fails(limited(`${base}/slow`))) throw new Error("FAIL slow call not cut");
if (Date.now() - t > 2000) throw new Error("FAIL limit too late");
// A caller's own (longer) signal wins over the limit.
t = Date.now();
if (await fails(limited(`${base}/slow`, { signal: AbortSignal.timeout(10000) }))) throw new Error("FAIL own signal overridden");
if (Date.now() - t < 2500) throw new Error("FAIL own signal ignored");

console.log("fetch-timeout check passed");
await server.shutdown();
