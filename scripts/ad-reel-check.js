// Sponsor carousel: compact, filled, slides left to right, price flyer 5 s, other photos 3 s, the whole video, then on.
// Self-contained (local files, no network). Optional argument: folder for screenshots.
const assert = require("assert"), fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const root = path.join(__dirname, "..");
const types = { ".js": "text/javascript; charset=utf-8", ".webp": "image/webp", ".jpeg": "image/jpeg", ".mp4": "video/mp4" };
const campaign = { id: "majesty-car-rental", active: true, placements: ["feed", "content-1"], weight: 1, sponsor: "Majesty Car Rental", url: "https://wa.me/17215503417", website: "https://majestycarrental.com/", image: "/ads/majesty-rental-wide.webp",
  headline_fr: "Louez votre voiture à SXM", headline_en: "Rent your car in SXM", text_fr: "Véhicules 5 ou 7 places selon le modèle. Demandez tarifs et disponibilités sur WhatsApp.",
  text_en: "5- or 7-seat vehicles, depending on the model. Ask for rates and availability on WhatsApp.", cta_fr: "Demander un devis sur WhatsApp", cta_en: "Get a quote on WhatsApp" };
const order = ["majesty-rental-wide.webp", "majesty-arrival-square.webp", "video", "majesty-rental-flyer.webp"];

function serve(route) {
  const file = path.join(root, new URL(route.request().url()).pathname);
  const type = types[path.extname(file)];
  if (!type || !fs.existsSync(file)) return route.fulfill({ body: "<!doctype html>", contentType: "text/html; charset=utf-8" });
  const body = fs.readFileSync(file), range = /bytes=(\d+)-(\d*)/.exec(route.request().headers().range || "");
  if (!range) return route.fulfill({ body, contentType: type, headers: { "accept-ranges": "bytes" } });
  // like the real host: answer byte ranges, so the test can jump to the end of the video
  const from = +range[1], to = range[2] ? +range[2] : body.length - 1;
  return route.fulfill({ status: 206, body: body.subarray(from, to + 1), contentType: type, headers: { "accept-ranges": "bytes", "content-range": `bytes ${from}-${to}/${body.length}` } });
}

(async () => {
  const browser = await chromium.launch();
  const cases = [["en", 390, "no-preference", false], ["fr", 320, "reduce", false], ["en", 1280, "no-preference", false], ["en", 390, "no-preference", true]];
  for (const [lang, width, reducedMotion, appWithoutVisibility] of cases) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion });
    await page.route("**/*", serve);
    await page.goto("http://ads.test/fixture");
    // wide screens: the content band the home page uses there
    // appWithoutVisibility: the store apps' ad view when the app never reports it as visible
    await page.setContent(`<html lang="${lang}" ${appWithoutVisibility ? "data-native-sponsored" : ""}><meta charset="utf-8"><style>*{box-sizing:border-box}body{font-family:Arial;background:#fbf7ef;margin:0;padding:12px}</style><body>${width >= 900 ? `<aside class="content-ad" data-ad-placement="content-1"></aside>` : `<section class="feed-ad" data-ad-placement="feed"></section>`}</body></html>`);
    await page.addScriptTag({ url: "/ads-config.js" });
    await page.evaluate((row) => { AdsConfig.adsense.pageLevel = false; AdsConfig.analytics = {}; if (innerWidth >= 900) AdsConfig.campaignReels["majesty-car-rental"].placement = "content-1"; window.SB = { enabled: () => true, fetchAdCampaigns: async () => [row] }; }, campaign);
    await page.addScriptTag({ url: "/ads.js" });
    if (!appWithoutVisibility) await page.evaluate(() => Ads.refresh());
    const dots = page.locator(".ad-reel-nav button");
    await dots.first().waitFor();
    const sound = page.locator(".ad-reel-sound");
    const current = () => page.evaluate(() => { const c = document.querySelector(".ad-reel-current"); return c.querySelector("video") ? "video" : c.querySelector(".ad-slide-media").getAttribute("src").split("/").pop(); });
    const shows = (name) => page.waitForFunction((name) => { const c = document.querySelector(".ad-reel-current"); return (c.querySelector("video") ? "video" : c.querySelector(".ad-slide-media").getAttribute("src").split("/").pop()) === name; }, name, { timeout: 6000 });
    const muted = () => page.evaluate(() => document.querySelector(".ad-reel video").muted);
    assert.deepStrictEqual(await dots.evaluateAll((all) => all.map((b) => b.getAttribute("aria-label"))), ["Photo 1", "Photo 2", lang === "fr" ? "Vidéo" : "Video", "Photo 4"]);
    assert.strictEqual(await page.locator("a button").count(), 0, "controls must not be inside the WhatsApp link");

    // compact, and every slide fills the frame
    const size = await page.evaluate(() => {
      const box = (s) => document.querySelector(s).getBoundingClientRect();
      const stage = box(".ad-reel"), back = box(".ad-reel-current .ad-slide-bg");
      return { card: Math.round(box(".ad-reel-card").height), width: Math.round(box(".ad-reel-card").width), ratio: stage.width / stage.height,
        filled: back.left <= stage.left && back.right >= stage.right && back.top <= stage.top && back.bottom >= stage.bottom,
        overflow: document.documentElement.scrollWidth > innerWidth,
        flagInside: (() => { const c = box(".ad-reel-card"), l = box(".ad-reel-card .ad-flag"); return l.top >= c.top && l.bottom <= c.bottom && l.left >= c.left && l.right <= c.right; })() };
    });
    // phones: a compact card; wide screens (>= 900px): a banner, slideshow left, text right
    if (width >= 900) assert(size.width <= 900 && size.card <= 400, "banner too big: " + JSON.stringify(size));
    else assert(size.width <= 360 && size.card <= 400, "section too big: " + JSON.stringify(size));
    assert(Math.abs(size.ratio - 4 / 3) < 0.02 && size.filled && !size.overflow && size.flagInside, JSON.stringify(size));
    assert.strictEqual(await current(), order[0]);
    assert.strictEqual(await sound.isVisible(), false, "no sound button on a photo");

    {
      // the app case must move too, even if the app never says the ad is visible
      const started = Date.now();
      await page.waitForTimeout(4000);
      assert.strictEqual(await current(), order[0], "the price flyer stays 5 seconds");
      await shows(order[1]);
      assert(Date.now() - started < 7000, "the price flyer should switch after about 5 seconds");
      // left to right: the incoming slide comes from the left, the outgoing one leaves to the right
      await page.waitForTimeout(150);
      const motion = await page.evaluate(() => { const x = (s) => document.querySelector(s).getBoundingClientRect().left - document.querySelector(".ad-reel").getBoundingClientRect().left; return [x(".ad-reel-current"), x(".ad-reel-leaving")]; });
      if (reducedMotion === "no-preference") assert(motion[0] < 0 && motion[1] > 0, "slides must move left to right: " + motion);
      await shows("video");
      await page.waitForTimeout(4500);
      assert.strictEqual(await current(), "video", "the video is not cut short");
      await page.evaluate(() => { const v = document.querySelector(".ad-reel video"); v.currentTime = v.duration - 0.6; });
      await shows(order[3]);
      await shows(order[0]);
    }

    for (const i of [1, 3, 2]) {
      await dots.nth(i).click();
      assert.strictEqual(await current(), order[i]);
      assert.strictEqual(await dots.nth(i).getAttribute("aria-pressed"), "true");
    }
    await page.waitForFunction(() => document.querySelector(".ad-reel video").currentTime > 0.5, null, { timeout: 8000 });
    // sound: only from its button; off again on a second tap, a tap elsewhere, leaving the page, or a photo
    assert.strictEqual(await muted(), true, "silent until asked");
    await sound.click();
    assert.strictEqual(await muted(), false);
    await page.waitForFunction(() => document.querySelector(".ad-reel video").webkitAudioDecodedByteCount > 0, null, { timeout: 8000 });
    await page.waitForFunction(() => document.querySelector(".ad-reel-sound").textContent === "🔊");
    await sound.click();
    assert.strictEqual(await muted(), true, "second tap mutes");
    await sound.click();
    await page.mouse.click(5, 890);
    assert.strictEqual(await muted(), true, "tapping elsewhere mutes");
    await sound.click();
    await page.evaluate(() => { Object.defineProperty(document, "hidden", { configurable: true, get: () => true }); document.dispatchEvent(new Event("visibilitychange")); delete document.hidden; });
    assert.strictEqual(await muted(), true, "leaving the page mutes");
    await dots.nth(1).click();
    assert.strictEqual(await sound.isVisible(), false);

    // tapping the dot of the slide on screen holds it, tapping again resumes
    await dots.nth(3).click();
    await dots.nth(3).click();
    assert.match(await dots.nth(3).getAttribute("aria-label"), /paus/);
    await page.waitForTimeout(3800);
    assert.strictEqual(await current(), order[3], "a held photo stays put");
    await dots.nth(3).click();
    await shows(order[0]);
    assert.strictEqual(page.context().pages().length, 1, "a control tap must not open the link");
    assert.strictEqual(await page.locator(".ad-reel-text").getAttribute("href"), campaign.url);
    assert.strictEqual(await page.locator(".ad-reel-card > .ad-site").getAttribute("href"), campaign.website);
    if (process.argv[2] && !appWithoutVisibility) {
      for (const i of [0, 1, 2]) {
        await dots.nth(i).click();
        await page.waitForTimeout(i === 2 ? 2500 : 900);
        await page.locator(".ad-reel-card").screenshot({ path: path.join(process.argv[2], `carousel-${lang}-${width}-${i + 1}.png`) });
      }
    }
    console.log(`${lang} ${width}px motion=${reducedMotion}${appWithoutVisibility ? " app-without-visibility" : ""}: passed, card ${size.width}x${size.card}`);
    await page.close();
  }
  await browser.close();
})().catch((error) => { console.error(error.message); process.exit(1); });
