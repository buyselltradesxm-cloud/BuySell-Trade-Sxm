// Post form: category suggestion from the title, the new pet / boat / job details, no duplicated subcategories.
// Local fixtures only (serve the repo on 127.0.0.1:5173). Optional argument: folder for a screenshot.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const cases = [
  ["TJ Imports * installations * Auto Accessories", "voit", /car-installations|car-accessories/],
  ["Interested in importing/exporting vehicles hit me up", "voit", /vehicle-import/],
  ["VTT 26 pouces freins à disque", "scoot", /bicycle-sale/],
  ["iPhone 13 128 Go comme neuf", "elec", /phones/],
  ["Chiots berger allemand vaccinés", "pets", /dogs/],
  ["Carrosserie et peinture après accident", "voit", /auto-body-repair/],
  ["Dépanneuse 24/7, remorquage toutes marques", "voit", /towing/],
  ["Tow truck service, roadside assistance", "voit", /towing/],
  ["Chevrolet Tahoe VIP avec chauffeur, transfert aéroport", "locvoit", /rental-vip/],
  ["Service de conciergerie pour villas", "locvoit", /rental-concierge/],
  ["Tour de l'île en taxi, 3 heures", "transport", /island-tour/],
  ["Canapé d'angle gris", "meub", /sofas-armchairs/],
  ["Frigo Samsung 300 litres", "menag", /fridges-freezers/],
];
(async () => {
  const browser = await chromium.launch();
  try {
    for (const route of ["/", "/marketplace.html"]) {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
      const errors = []; page.on("pageerror", (e) => errors.push(e.message));
      await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.fulfill({ body: "" }));
      await page.goto((process.env.QA_BASE || "http://127.0.0.1:5173") + route + "?local=1");
      const got = await page.evaluate((cases) => cases.map(([t]) => suggestPostCategory(t, "")), cases);
      cases.forEach(([title, cat, sub], i) => {
        assert.ok(got[i], "a suggestion for: " + title);
        assert.equal(got[i].cat, cat, title + " -> " + JSON.stringify(got[i]));
        assert.match(got[i].sub, sub, title + " -> " + JSON.stringify(got[i]));
      });
      assert.equal(await page.evaluate(() => suggestPostCategory("Bonjour", "")), null, "no guess on an empty title");

      // the form shows it and one tap fills category + subcategory
      await page.evaluate(() => { setLang("en"); state.user = normalizeUser({ id: "u1", name: "Seller", provider: "local" }); openPostModal(); });
      await page.fill("#newTitle", "TJ Imports * installations * Auto Accessories");
      await page.waitForSelector("#postCatSuggest:not([hidden])");
      const shown = await page.locator("#postCatSuggest").innerText();
      assert.match(shown, /Suggested category: Vehicles ›/);
      await page.locator("#postCatSuggest button").click();
      assert.equal(await page.inputValue("#newCat"), "voit");
      assert.match(await page.inputValue("#newSubcat"), /car-installations|car-accessories/);
      assert.equal(await page.locator("#postCatSuggest").isHidden(), true, "the suggestion goes away once used");
      if (process.argv[2]) {
        await page.selectOption("#newCat", "");
        await page.evaluate(() => { buildPostSubcats(); renderPostCategorySuggestion(); });
        await page.locator("#postCatSuggest").scrollIntoViewIfNeeded();
        await page.locator("#postCatSuggest").screenshot({ path: process.argv[2] + "/suggest" + (route === "/" ? "" : "-m") + ".png" });
      }

      // new details
      const details = await page.evaluate(() => {
        const read = (cat, sub) => { document.getElementById("newCat").value = cat; buildPostSubcats(); document.getElementById("newSubcat").value = sub; handlePostSubcatChange();
          return [...document.querySelectorAll("#postExtraFields [data-extra]")].map((e) => e.dataset.extra).join(","); };
        return { dog: read("pets", "dogs"), boat: read("bat", "boat-sale"), job: read("job", "hospitality"), seeker: read("job", "looking-work"),
          sector: typeof studioTpl === "function" && !!studioTpl("emploi").item.find((f) => f.k === "sector"),
          hiddenInStudio: !STUDIO_TEMPLATES.filter((t) => !t.hidden).some((t) => t.id === "animaux") };
      });
      assert.equal(details.dog, "breed,age,sex,vaccinated");
      assert.equal(details.boat, "length,engineHours");
      assert.equal(details.job, "contract,period");
      assert.equal(details.seeker, "", "a job seeker is not asked for a contract type");
      assert.equal(details.sector, true, "Studio Pro jobs choose a sector");
      assert.equal(details.hiddenInStudio, true, "the pets form is not a Studio activity");
      assert.deepEqual(errors, []);
      console.log(route + ": category suggestion, one-tap use, pet / boat / job details passed");
      await page.close();
    }
  } finally { await browser.close(); }
})().catch((e) => { console.error(e); process.exitCode = 1; });
