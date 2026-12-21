/* A sponsor's website is optional: with one, every ad type gets a "Visit website" button beside
   its main link; without one (or with a bad address) the ad has no button at all. */
const assert = require("node:assert/strict"), path = require("node:path");
const { chromium } = require("playwright");
const cases = [["https://majestycarrental.com/", 1], [undefined, 0], [null, 0], ["", 0], ["javascript:alert(1)", 0], ["https://wa.me/1", 0]]; // last: same as the main link
(async () => {
  const b = await chromium.launch();
  try {
    for (const [website, expected] of cases) for (const width of [390, 1280]) {
      const p = await b.newPage({ viewport: { width, height: 900 } });
      await p.route("**/*", (r) => r.fulfill({ body: "", contentType: "text/html" }));
      await p.goto("http://127.0.0.1/fixture");
      await p.setContent('<html lang="en"><body><aside class="ad-rail left"></aside><section data-ad-placement="home-top"></section><aside data-ad-placement="rail-feed" data-rail-index="0" class="rail-feed"></aside></body></html>');
      await p.addScriptTag({ path: path.resolve("ads-config.js") });
      await p.evaluate((website) => {
        const ad = { id: "shop", url: "https://wa.me/1", website, sponsor: "Shop", image: "/ads/x.jpg", headline: { en: "Shop" } };
        AdsConfig.adsense.pageLevel = false; AdsConfig.analytics = {};
        AdsConfig.campaigns = [{ ...ad, placements: ["home-top"], weight: 1 }];
        AdsConfig.rails.ads = [ad];
      }, website);
      await p.addScriptTag({ path: path.resolve("ads.js") });
      await p.locator("[data-ad-placement=home-top] .ad-campaign").waitFor();
      for (const box of ["[data-ad-placement=home-top]", ".rail-feed", ".ad-rail.left"]) {
        if (!(await p.locator(box + " a").count())) continue; // side columns: wide screens; cards: phones
        assert.equal(await p.locator(box + " .ad-site").count(), expected, `${box} website=${website} ${width}px`);
        if (expected) assert.equal(await p.locator(box + " .ad-site").getAttribute("href"), website);
      }
      assert.equal(await p.locator("a a").count(), 0);
      await p.close();
    }
    console.log("sponsor website: shown when given, absent when not");
  } finally { await b.close(); }
})().catch((e) => { console.error(e); process.exitCode = 1; });
