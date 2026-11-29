// Sponsor slideshow: every photo and the video must be one tap away, also when auto-play is off or blocked.
// Self-contained (local files, no network). Optional argument: folder for screenshots.
const assert = require("assert"), fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const root = path.join(__dirname, "..");
const types = { ".js": "text/javascript; charset=utf-8", ".webp": "image/webp", ".jpeg": "image/jpeg", ".mp4": "video/mp4" };
const campaign = { id: "majesty-car-rental", active: true, placements: ["feed"], weight: 1, sponsor: "Majesty Car Rental", url: "https://wa.me/17215503417", image: "/ads/majesty-rental-wide.webp",
  headline_fr: "Louez votre voiture à SXM", headline_en: "Rent your car in SXM", text_fr: "Véhicules 5 ou 7 places selon le modèle.", text_en: "5- or 7-seat vehicles, depending on the model.",
  cta_fr: "Demander un devis sur WhatsApp", cta_en: "Get a quote on WhatsApp" };
(async () => {
  const browser = await chromium.launch();
  const cases = [["en", 390, "no-preference", false], ["fr", 390, "reduce", false], ["en", 1280, "reduce", false], ["fr", 1280, "no-preference", false], ["en", 390, "no-preference", true]];
  for (const [lang, width, reducedMotion, appWithoutVisibility] of cases) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion });
    await page.route("**/*", (route) => {
      const file = path.join(root, new URL(route.request().url()).pathname);
      const type = types[path.extname(file)];
      route.fulfill(type && fs.existsSync(file) ? { body: fs.readFileSync(file), contentType: type } : { body: "<!doctype html>", contentType: "text/html" });
    });
    await page.goto("http://ads.test/fixture");
    // appWithoutVisibility: the store apps' ad view when the app never reports it as visible
    await page.setContent(`<html lang="${lang}" ${appWithoutVisibility ? "data-native-sponsored" : ""}><style>*{box-sizing:border-box}body{font-family:Arial;background:#fbf7ef;margin:0;padding:12px}</style><body><section class="feed-ad" data-ad-placement="feed"></section></body></html>`);
    await page.addScriptTag({ url: "/ads-config.js" });
    await page.evaluate((row) => { AdsConfig.adsense.pageLevel = false; AdsConfig.analytics = {}; window.SB = { enabled: () => true, fetchAdCampaigns: async () => [row] }; }, campaign);
    await page.addScriptTag({ url: "/ads.js" });
    if (!appWithoutVisibility) await page.evaluate(() => Ads.refresh());
    const buttons = page.locator(".ad-reel-nav button");
    await buttons.first().waitFor();
    assert.strictEqual(await buttons.count(), 5, "4 photos and the video");
    assert.strictEqual(await page.locator("a .ad-reel-nav").count(), 0, "buttons must not be inside the WhatsApp link");
    const current = () => page.evaluate(() => { const c = document.querySelector(".ad-reel-current"); return c.tagName === "VIDEO" ? "video" : c.getAttribute("src").split("/").pop(); });
    assert.strictEqual(await current(), "majesty-rental-wide.webp");
    if (reducedMotion === "no-preference" && !appWithoutVisibility) {
      // still advances by itself
      await page.waitForFunction(() => document.querySelector(".ad-reel-current").getAttribute("src")?.endsWith("majesty-rental-flyer.webp"), null, { timeout: 10000 });
    }
    const expected = ["majesty-rental-wide.webp", "majesty-rental-flyer.webp", "majesty-tahoe-flyer.webp", "majesty-business.jpeg", "video"];
    for (let i = 0; i < 5; i++) {
      await buttons.nth(i).click();
      assert.strictEqual(await current(), expected[i]);
      assert.strictEqual(await buttons.nth(i).getAttribute("aria-pressed"), "true");
    }
    await page.waitForFunction(() => document.querySelector(".ad-reel video").currentTime > 0.5, null, { timeout: 8000 });
    // sound: on after tapping Video, off on a second tap, on another tap elsewhere and on a photo
    const muted = () => page.evaluate(() => document.querySelector(".ad-reel video").muted);
    const label = () => buttons.nth(4).innerText();
    assert.strictEqual(await muted(), false, "tapping Video turns the sound on");
    // the file really carries a soundtrack
    await page.waitForFunction(() => document.querySelector(".ad-reel video").webkitAudioDecodedByteCount > 0, null, { timeout: 8000 });
    assert.match(await label(), /🔊/);
    await buttons.nth(4).click();
    await page.waitForFunction(() => document.querySelector(".ad-reel-nav button:last-child").textContent.startsWith("🔇"));
    assert.strictEqual(await muted(), true, "second tap mutes");
    await buttons.nth(4).click();
    assert.strictEqual(await muted(), false);
    await page.mouse.click(5, 890); // anywhere else on the page
    assert.strictEqual(await muted(), true, "tapping elsewhere mutes");
    await buttons.nth(4).click();
    await page.evaluate(() => { Object.defineProperty(document, "hidden", { configurable: true, get: () => true }); document.dispatchEvent(new Event("visibilitychange")); delete document.hidden; });
    assert.strictEqual(await muted(), true, "leaving the page mutes");
    await buttons.nth(4).click();
    await buttons.nth(1).click();
    assert.strictEqual(await muted(), true, "a photo is silent");
    await page.waitForTimeout(5800);
    assert.strictEqual(await current(), "majesty-rental-flyer.webp", "a chosen photo stays put");
    assert.strictEqual(page.context().pages().length, 1, "a button tap must not open the link");
    assert.strictEqual(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    if (process.argv[2] && !appWithoutVisibility) {
      await buttons.nth(3).click(); await page.waitForTimeout(400);
      await page.screenshot({ path: path.join(process.argv[2], `reel-${lang}-${width}.png`), fullPage: true });
    }
    console.log(`${lang} ${width}px motion=${reducedMotion}${appWithoutVisibility ? " app-without-visibility" : ""}: passed`);
    await page.close();
  }
  await browser.close();
})().catch((error) => { console.error(error.message); process.exit(1); });
