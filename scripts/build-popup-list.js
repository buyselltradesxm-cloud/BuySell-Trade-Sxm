/* Popup sponsored ads: turns the files dropped in ads/popups/ into ads/popups/list.json.

   Drop a flyer (png, jpg, jpeg or webp) in ads/popups/. Its link is:
     - the text inside a .txt file with the same name (e.g. majesty.png + majesty.txt
       containing https://wa.me/17215503417), or
     - the file name itself when it is a website (korekdigitalmarketing.com.png
       -> https://korekdigitalmarketing.com).
   A flyer with neither is skipped (an ad people cannot click is no use to the sponsor).
   Optional lines 2 and 3 of the .txt: the sponsor's name and one short line, shown on the
   small sponsor card the apps put where Google had no banner (line 1 may stay empty).

   At deploy the "sharp" image package is installed: each flyer is also saved as a
   light .webp copy (max 1080 px wide) and the list points to that copy.
   Run: node scripts/build-popup-list.js   (add --check to run the self-test only) */
"use strict";
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const folder = path.join(root, "ads", "popups");
const IMAGE = /\.(png|jpe?g|webp)$/i;
const DOMAIN = /^([a-z0-9-]+\.)+[a-z]{2,}$/i;

/** The ad's link, or "" when it has none. Only https links are kept. */
function linkFor(baseName, sidecarText) {
  const fromFile = String(sidecarText || "").split(/\r?\n/)[0].trim().split(/\s+/)[0] || "";
  if (fromFile) {
    try {
      const url = new URL(fromFile);
      return url.protocol === "https:" ? url.href : "";
    } catch (_) { return ""; }
  }
  return DOMAIN.test(baseName) ? "https://" + baseName.toLowerCase() + "/" : "";
}

async function build() {
  if (!fs.existsSync(folder)) return [];
  let sharp = null;
  try { sharp = require("sharp"); } catch (_) {} // only installed in the deploy workflow
  const builtDir = path.join(folder, "built");
  if (sharp) fs.mkdirSync(builtDir, { recursive: true });
  const ads = [];
  for (const file of fs.readdirSync(folder).sort()) {
    if (!IMAGE.test(file)) continue;
    const base = file.replace(IMAGE, "");
    const sidecar = path.join(folder, base + ".txt");
    const sidecarText = fs.existsSync(sidecar) ? fs.readFileSync(sidecar, "utf8") : "";
    const url = linkFor(base, sidecarText);
    const lines = sidecarText.split(/\r?\n/).map((line) => line.trim().slice(0, 80));
    if (!url) { console.warn("popup ads: no link for " + file + ", skipped"); continue; }
    let image = "/ads/popups/" + encodeURIComponent(file);
    if (sharp) {
      const out = base.replace(/[^a-z0-9.-]+/gi, "-") + ".webp";
      await sharp(path.join(folder, file)).rotate().resize({ width: 1080, withoutEnlargement: true })
        .webp({ quality: 82 }).toFile(path.join(builtDir, out));
      image = "/ads/popups/built/" + encodeURIComponent(out);
    }
    // line 4: the sponsor's website when line 1 is something else (WhatsApp)
    ads.push({ id: base, image, url, title: lines[1] || "", text: lines[2] || "", website: lines[3] ? linkFor("", lines[3]) : "" });
  }
  fs.writeFileSync(path.join(folder, "list.json"), JSON.stringify({ ads }, null, 1) + "\n");
  return ads;
}

function selfTest() {
  const assert = require("assert");
  assert.strictEqual(linkFor("korekdigitalmarketing.com", ""), "https://korekdigitalmarketing.com/");
  assert.strictEqual(linkFor("Majesty Flyer", ""), "");
  assert.strictEqual(linkFor("majesty", "https://wa.me/17215503417\n"), "https://wa.me/17215503417");
  assert.strictEqual(linkFor("majesty", "javascript:alert(1)"), "");
  assert.strictEqual(linkFor("majesty", "http://example.com"), "");
  assert.strictEqual(linkFor("", "https://majestycarrental.com"), "https://majestycarrental.com/");
  assert.strictEqual(linkFor("korekdigitalmarketing.com", "\nKorek Digital Marketing\nWebsites"), "https://korekdigitalmarketing.com/");
  console.log("build-popup-list self-test OK");
}

if (process.argv.includes("--check")) selfTest();
else build().then((ads) => console.log("popup ads: " + ads.length + " in ads/popups/list.json"))
  .catch((error) => { console.error(error); process.exit(1); });
