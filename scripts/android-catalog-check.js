// Android app: the page sends its categories and subcategories (order + language) to the native home screen.
// Local fixtures only (serve the repo; QA_BASE, default http://127.0.0.1:5173). A fake SXMLayout plugin records the calls.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const base = process.env.QA_BASE || "http://127.0.0.1:5173";
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
    const errors = []; page.on("pageerror", (e) => errors.push(e.message));
    await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.fulfill({ body: "" }));
    await page.goto(base + "/?local=1");
    // In a plain browser the page keeps its own Capacitor: put the fake Android bridge in place, then run the
    // app bridge script again, as it runs inside the Android app.
    await page.evaluate(() => {
      window.__catalogs = [];
      const layout = new Proxy({ categoryCatalog: async (o) => { window.__catalogs.push(JSON.parse(o.json)); } },
        { get: (t, k) => t[k] || (async () => ({})) });
      window.Capacitor = { getPlatform: () => "android", isNativePlatform: () => true, isPluginAvailable: (n) => n === "SXMLayout",
        Plugins: { SXMLayout: layout }, registerPlugin: () => layout };
    });
    await page.addScriptTag({ url: "/native-ios.js" });
    await page.waitForFunction(() => window.__catalogs.length > 0, null, { timeout: 10000 });
    const first = await page.evaluate(() => window.__catalogs[window.__catalogs.length - 1]);
    // A-Z in the shown language, "More" (autres) last, Deals gone (2026-12-03).
    const sortedAZ = (cats, l) => {
      const names = cats.filter((c) => c[0] !== "autres").map((c) => c[1]);
      assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b, l)), `the website's A-Z order (${l})`);
      assert.equal(cats[cats.length - 1][0], "autres", "More stays last");
    };
    sortedAZ(first.cats, await page.evaluate(() => state.lang));
    assert.ok(!first.cats.some((c) => c[0] === "bonplan"), "Deals removed");
    assert.ok(first.subs.voit.some(([id]) => id === "auto-body-repair"), "subcategories travel with it");
    assert.ok(first.subs.scoot.some(([id]) => id === "bicycle-sale"));
    const lang = await page.evaluate(() => state.lang);
    await page.evaluate((l) => setLang(l === "fr" ? "en" : "fr"), lang);
    await page.waitForFunction((n) => window.__catalogs.length > n, (await page.evaluate(() => window.__catalogs.length)) - 1, { timeout: 5000 });
    const after = await page.evaluate(() => window.__catalogs[window.__catalogs.length - 1]);
    const voit = after.cats.find((c) => c[0] === "voit")[1];
    assert.equal(voit, lang === "fr" ? "Vehicles" : "Véhicules", "names follow a language change");
    sortedAZ(after.cats, lang === "fr" ? "en" : "fr");
    assert.deepEqual(errors, []);
    console.log("Android category list: website order, subcategories, language change passed");
  } finally { await browser.close(); }
})().catch((e) => { console.error(e); process.exitCode = 1; });
