// Categories A-Z (2026-12-03): Deals, ATVs & buggies, Bike equipment and Bars & pubs removed,
// "Restaurants / Bars", categories sorted in the shown language, "Price on request" in the post form.
// Serve the repo (QA_BASE, default http://127.0.0.1:5173) and run: node scripts/categories-az-check.js
const assert = require("assert");
const { chromium } = require("playwright");
const base = process.env.QA_BASE || "http://127.0.0.1:5173";

(async () => {
  const browser = await chromium.launch();
  try {
    for (const route of ["/", "/marketplace.html"]) {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, (r) => r.fulfill({ body: "" }));
      await page.goto(base + route + "?local=1&admin=1");
      await page.waitForFunction(() => typeof CATS !== "undefined" && typeof setLang === "function");

      for (const lang of ["en", "fr"]) {
        await page.evaluate((l) => setLang(l), lang);
        const data = await page.evaluate(() => ({
          ids: CATS.map((c) => c.id),
          names: CATS.filter((c) => !["all", "autres"].includes(c.id)).map((c) => c[state.lang]),
          rail: [...document.querySelectorAll("#catrail .cat")].map((b) => b.getAttribute("aria-label")),
          subs: Object.values(SUBCATS).flatMap((c) => c.groups.flatMap((g) => g.items)),
        }));
        assert.equal(data.ids[0], "all", `${route} ${lang}: All first`);
        assert.equal(data.ids[data.ids.length - 1], "autres", `${route} ${lang}: More last`);
        assert.deepEqual(data.names, [...data.names].sort((a, b) => a.localeCompare(b, lang)), `${route} ${lang}: A-Z`);
        assert.ok(!data.ids.includes("bonplan"), `${route}: Deals removed`);
        assert.deepEqual(data.rail.slice(1, -1), data.names, `${route} ${lang}: category bar follows the A-Z order`);
        const subIds = data.subs.map((s) => s.id);
        for (const gone of ["atv-sale", "bike-equipment", "bars"]) assert.ok(!subIds.includes(gone), `${route}: ${gone} removed`);
        assert.equal(data.subs.find((s) => s.id === "restaurants")[lang], "Restaurants / Bars", `${route}: Restaurants / Bars`);
      }

      // Post form: "Price on request" only where the price is optional; ticking it empties and locks the price.
      // admin=1 (local test login) opens the admin panel, sometimes late; let it open, then close it
      // so the post form is on top.
      await page.waitForTimeout(1500);
      await page.evaluate(() => { setLang("en"); if (document.getElementById("adminModal")?.classList.contains("open")) closeModal("adminModal"); openPostModal(); });
      await page.locator("#postModal.open").waitFor();
      await page.selectOption("#newCat", "beauty");
      await page.selectOption("#newSubcat", "barber");
      const option = page.locator("#postPriceRequestOption");
      assert.ok(await option.isVisible(), `${route}: Price on request shown for a barber`);
      assert.equal((await option.textContent()).trim(), "Price on request");
      await page.fill("#newPrice", "25");
      await page.check("#newPriceRequest");
      assert.equal(await page.inputValue("#newPrice"), "", `${route}: ticking empties the price`);
      assert.ok(await page.isDisabled("#newPrice"), `${route}: and locks it`);
      await page.uncheck("#newPriceRequest");
      assert.ok(!(await page.isDisabled("#newPrice")), `${route}: unticking unlocks the price`);
      await page.check("#newPriceRequest");
      await page.selectOption("#newCat", "elec");
      assert.ok(!(await option.isVisible()), `${route}: hidden when a price is required`);
      assert.ok(!(await page.isDisabled("#newPrice")), `${route}: price usable again for goods`);
      assert.ok(!(await page.isChecked("#newPriceRequest")), `${route}: and the box is cleared`);

      assert.deepEqual(errors, [], `${route}: no page errors`);
      await page.close();
    }
    console.log("Categories A-Z, removed items, Restaurants / Bars, Price on request passed");
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
