// Self-check for SB.totpAt / SB.totpDrift in supabase-api.js against RFC 6238 test vectors.
// Run: node scripts/totp-check.js
const fs = require("fs"), vm = require("vm"), path = require("path");
const src = fs.readFileSync(path.join(__dirname, "..", "supabase-api.js"), "utf8");
const grab = name => src.slice(src.indexOf("    " + name + ": async function"), src.indexOf("\n    },", src.indexOf("    " + name + ": async function")) + 6);
const SB = {};
vm.runInNewContext("SB.totpAt = " + grab("totpAt").replace(/^\s*totpAt: /, "").replace(/,\s*$/, "") + ";\nSB.totpDrift = " + grab("totpDrift").replace(/^\s*totpDrift: /, "").replace(/,\s*$/, "") + ";", { SB, crypto: globalThis.crypto, Uint8Array, Math, Date });
const secret = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ"; // "12345678901234567890"
(async () => {
  const check = (c, m) => { if (!c) { console.error("FAIL", m); process.exit(1); } console.log("ok  ", m); };
  check(await SB.totpAt(secret, Math.floor(59 / 30)) === "287082", "RFC vector T=59");
  check(await SB.totpAt(secret, Math.floor(1111111109 / 30)) === "081804", "RFC vector T=1111111109");
  check(await SB.totpAt(secret, Math.floor(1234567890 / 30)) === "005924", "RFC vector T=1234567890");
  const now = 1234567890000, code = await SB.totpAt(secret, Math.floor(now / 30000));
  check(await SB.totpDrift(secret, code, now) === 0, "same clock = drift 0");
  check(await SB.totpDrift(secret, code, now + 5 * 60000) === -300, "phone 5 min behind detected");
  check(await SB.totpDrift(secret, "000000", now) === null, "unrelated code = null");
  console.log("ALL PASS");
})();
