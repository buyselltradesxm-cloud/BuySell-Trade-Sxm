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
      if (!type || !fs.existsSync(file)) return route.fulfill({ body: "<!doctype html>", contentType: "text/html" });
      const body = fs.readFileSync(file), range = /bytes=(\d+)-(\d*)/.exec(route.request().headers().range || "");
      if (!range) return route.fulfill({ body, contentType: type, headers: { "accept-ranges": "bytes" } });
      // like the real host: answer byte ranges, so the test can jump to the end of the video
      const from = +range[1], to = range[2] ? +range[2] : body.length - 1;
      return route.fulfill({ status: 206, body: body.subarray(from, to + 1), contentType: type, headers: { "accept-ranges": "bytes", "content-range": `bytes ${from}-${to}/${body.length}` } });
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
    assert.strictEqual(await buttons.count(), 4, "3 photos and the video");
    assert.deepStrictEqual((await buttons.allInnerTexts()).map((x) => x.replace(/^▶ /, "")), ["1", "2", lang === "fr" ? "Vidéo" : "Video", "4"]);
    assert.strictEqual(await page.locator("a .ad-reel-nav").count(), 0, "buttons must not be inside the WhatsApp link");
    const current = () => page.evaluate(() => { const c = document.querySelector(".ad-reel-current"); return c.tagName === "VIDEO" ? "video" : c.getAttribute("src").split("/").pop(); });
    assert.strictEqual(await current(), "majesty-rental-wide.webp");
    const shows = (name) => page.waitForFunction((name) => { const c = document.querySelector(".ad-reel-current"); return (c.tagName === "VIDEO" ? "video" : c.getAttribute("src").split("/").pop()) === name; }, name, { timeout: 6000 });
    if (reducedMotion === "no-preference" && !appWithoutVisibility) {
      // the carousel: 3 s per photo, the whole video, then the next photo
      const started = Date.now();
      await shows("majesty-tahoe-flyer.webp");
      assert(Date.now() - started < 5000, "a photo should switch after about 3 seconds");
      await shows("video");
      await page.waitForTimeout(4000);
      assert.strictEqual(await current(), "video", "the video is not cut short");
      await page.evaluate(() => { const v = document.querySelector(".ad-reel video"); v.currentTime = v.duration - 0.6; });
      await shows("majesty-rental-flyer.webp");
      await shows("majesty-rental-wide.webp");
    }
    const expected = ["majesty-rental-wide.webp", "majesty-tahoe-flyer.webp", "video", "majesty-rental-flyer.webp"];
    for (const i of [1, 2, 3, 0]) {
      await buttons.nth(i).click();
      assert.strictEqual(await current(), expected[i]);
      assert.strictEqual(await buttons.nth(i).getAttribute("aria-pressed"), "true");
    }
    await buttons.nth(2).click();
    await page.waitForFunction(() => document.querySelector(".ad-reel video").currentTime > 0.5, null, { timeout: 8000 });
    // sound: on after tapping Video, off on a second tap, on another tap elsewhere and on a photo
    const muted = () => page.evaluate(() => document.querySelector(".ad-reel video").muted);
    const label = () => buttons.nth(2).innerText();
    assert.strictEqual(await muted(), false, "tapping Video turns the sound on");
    // the file really carries a soundtrack
    await page.waitForFunction(() => document.querySelector(".ad-reel video").webkitAudioDecodedByteCount > 0, null, { timeout: 8000 });
    assert.match(await label(), /🔊/);
    await buttons.nth(2).click();
    await page.waitForFunction(() => document.querySelectorAll(".ad-reel-nav button")[2].textContent.startsWith("🔇"));
    assert.strictEqual(await muted(), true, "second tap mutes");
    await buttons.nth(2).click();
    assert.strictEqual(await muted(), false);
    await page.mouse.click(5, 890); // anywhere else on the page
    assert.strictEqual(await muted(), true, "tapping elsewhere mutes");
    await buttons.nth(2).click();
    await page.evaluate(() => { Object.defineProperty(document, "hidden", { configurable: true, get: () => true }); document.dispatchEvent(new Event("visibilitychange")); delete document.hidden; });
    assert.strictEqual(await muted(), true, "leaving the page mutes");
    await buttons.nth(2).click();
    await buttons.nth(1).click();
    assert.strictEqual(await muted(), true, "a photo is silent");
    if (reducedMotion === "no-preference" && !appWithoutVisibility) {
      await shows("video"); // a tapped photo carries on to the next slide
      await buttons.nth(3).click();
      await buttons.nth(3).click(); // tap the shown number again: hold
      assert.match(await buttons.nth(3).innerText(), /⏸/);
      await page.waitForTimeout(4000);
      assert.strictEqual(await current(), "majesty-rental-flyer.webp", "a held photo stays put");
      await buttons.nth(3).click(); // and again: resume
      await shows("majesty-rental-wide.webp");
    } else {
      await page.waitForTimeout(3800);
      assert.strictEqual(await current(), "majesty-tahoe-flyer.webp", "nothing moves on its own");
    }
    assert.strictEqual(page.context().pages().length, 1, "a button tap must not open the link");
    assert.strictEqual(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    if (process.argv[2] && !appWithoutVisibility) {
      await buttons.nth(2).click(); await page.waitForTimeout(400);
      await page.screenshot({ path: path.join(process.argv[2], `reel-${lang}-${width}.png`), fullPage: true });
    }
    console.log(`${lang} ${width}px motion=${reducedMotion}${appWithoutVisibility ? " app-without-visibility" : ""}: passed`);
    await page.close();
  }
  await browser.close();
})().catch((error) => { console.error(error.message); process.exit(1); });
