// deno run --allow-env supabase/functions/send-push/check.ts — offline: the iPhone notification body, no network.
import { apnsPayload } from "./index.ts";
const assert = (ok: boolean, what: string) => { if (!ok) { console.error("FAIL: " + what); Deno.exit(1); } };
const alert = apnsPayload({ title: "Buy Sell Trade SXM", body: "New message", url: "/x", tag: "msg:1", badge: 3 }) as { aps: Record<string, unknown> };
assert(alert.aps.badge === 3 && !!alert.aps.alert && alert.aps.sound === "default", "a message shows the unread number on the icon");
const quiet = apnsPayload({ title: "", body: "", url: "", badgeOnly: true, badge: 0 }) as { aps: Record<string, unknown> };
assert(JSON.stringify(quiet) === JSON.stringify({ aps: { badge: 0 } }), "a read update only sets the number, silently");
const old = apnsPayload({ title: "t", body: "b", url: "/u" }) as { aps: Record<string, unknown> };
assert(!("badge" in old.aps), "other notifications leave the number alone");
console.log("send-push: icon number on messages, silent badge-only update passed");
