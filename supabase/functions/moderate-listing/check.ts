// deno run supabase/functions/moderate-listing/check.ts — offline checks, no network, no AI call.
import { photoLinks, readVerdict } from "./index.ts";
const assert = (ok: boolean, what: string) => { if (!ok) { console.error("FAIL: " + what); Deno.exit(1); } };
const base = "https://x.supabase.co", own = base + "/storage/v1/object/public/listing-photos/u/";
assert(JSON.stringify(photoLinks([own + "a.jpg", own + "b.jpg"], [own + "a-thumb.webp", ""], base)) === JSON.stringify([own + "a-thumb.webp", own + "b.jpg"]), "thumb first, photo when the thumb is empty");
assert(photoLinks(["https://evil.example/x.jpg"], [], base).length === 0, "foreign links are never sent");
assert(photoLinks(Array(12).fill(own + "p.jpg"), [], base).length === 8, "at most 8 photos");
assert(readVerdict('{"flagged": false, "reason": ""}')?.flagged === false, "safe answer");
assert(readVerdict('```json\n{"flagged": true, "reason": "Photo 2 : arme à feu"}\n```')?.reason === "Photo 2 : arme à feu", "flag with reason");
assert(readVerdict('{"flagged": true}')?.reason === "Signalé par l'IA", "flag without reason still explains");
assert(readVerdict("I think it is fine") === null, "unreadable is undecided, not safe");
assert(readVerdict('{"flagged": "no"}') === null, "flagged must be a real yes/no");
console.log("moderate-listing: photo links and AI answers passed");
