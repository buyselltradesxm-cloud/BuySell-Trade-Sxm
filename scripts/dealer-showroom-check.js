// Showrooms on the website: dealer entry banner and page, dealer filter, Pro-only posting; Car rentals showroom.
// Needs the site served locally (QA_BASE, default http://127.0.0.1:5173). Optional argument: folder for screenshots.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const base = process.env.QA_BASE || "http://127.0.0.1:5173";
const shots = process.argv[2];

const car = (id, seller, name, extra = {}) => ({ id, t: `${name} 2021`, te: `${name} 2021`, cat: "voit", sub: "dealer-inventory", side: "nl",
  area: "Cole Bay", cond: "tbe", cur: "usd", usd: 18900, eur: 17500, ph: 2, sellerId: seller, ownerId: seller, sellerName: seller === "d1" ? "Island Auto" : "Kia SXM",
  pro: true, photos: [], vehicle: { year: "2021", km: "35000", fuel: "gas", transmission: "automatic" },
  details: { tpl: "vehicles", v: 1, f: { perks: ["financing", "registration", "insurance"], warranty: "6 mois" } }, ...extra });

(async () => {
  const browser = await chromium.launch();
  try {
    for (const [route, width] of [["/", 390], ["/marketplace.html", 1280], ["/", 320]]) {
      const page = await browser.newPage({ viewport: { width, height: 900 }, serviceWorkers: "block" });
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(base + route + "?local=1");
      await page.waitForFunction(() => typeof showroomHTML === "function" && typeof render === "function");
      await page.evaluate(([a, b, c]) => { state.lang = "en"; L.unshift(a, b, c); filterByCategory("voit"); }, [car(9001, "d1", "Toyota RAV4"), car(9002, "d2", "Kia Sportage"), car(9003, "d1", "Honda CR-V")]);

      // Vehicles: the banner leads to the showroom
      assert.match(await page.locator(".showroom-entry").innerText(), /Dealer showroom/i);
      await page.locator(".showroom-entry").click();
      await page.waitForSelector(".showroom-hero");
      const view = await page.evaluate(() => ({
        sub: state.subcat, cards: document.querySelectorAll(".showroom-card").length,
        dealers: document.querySelectorAll(".showroom-dealers button").length,
        badge: document.querySelector(".showroom-badge")?.textContent, perks: document.querySelector(".showroom-perks")?.textContent,
        specs: document.querySelector(".showroom-specs")?.textContent, action: document.querySelector(".showroom-action")?.textContent,
        overflow: document.documentElement.scrollWidth - window.innerWidth }));
      assert.equal(view.sub, "dealer-inventory");
      assert.ok(view.cards >= 3, "every dealer car is shown: " + view.cards);
      assert.ok(view.dealers >= 2, "one button per dealer");
      assert.match(view.badge, /Pro dealer/);
      assert.match(view.perks, /Warranty 6 mois.*Financing.*Registration handled.*Insurance assistance/);
      assert.match(view.specs, /2021.*35,000 km.*Auto.*Gas/);
      assert.match(view.action, /Go Pro/, "a visitor without Pro is invited to go Pro");
      assert.ok(view.overflow <= 0, `no sideways scroll at ${width}px (${view.overflow})`);
      if (shots) await page.screenshot({ path: `${shots}/showroom-${width}.png`, fullPage: false });

      // dealer filter
      await page.locator(".showroom-dealers button", { hasText: "Kia SXM" }).click();
      assert.equal(await page.locator(".showroom-card").count(), 1);
      await page.locator(".showroom-dealers button", { hasText: "Kia SXM" }).click();
      assert.ok(await page.locator(".showroom-card").count() >= 3, "a second tap shows all dealers again");

      // the card opens the listing, from the mouse and from the keyboard
      await page.locator(".showroom-card").first().focus();
      await page.keyboard.press("Enter");
      await page.waitForFunction(() => document.getElementById("detailModal")?.classList.contains("open") || !!document.querySelector("#detailModal[open], .modal.open"));
      await page.evaluate(() => { try { closeModal("detailModal"); } catch (e) {} });

      // posting: locked without Pro, open with Pro
      const option = await page.evaluate(() => {
        const read = () => { buildPostForm(); document.getElementById("newCat").value = "voit"; buildPostSubcats();
          const o = document.querySelector('#newSubcat option[value="dealer-inventory"]'); return { disabled: o.disabled, text: o.textContent }; };
        state.user = { id: "u1", name: "Visitor", provider: "local", accountType: "personal" };
        const personal = read();
        state.user = { id: "u2", name: "Dealer", provider: "local", accountType: "business", subscriptionStatus: "active", subscriptionCurrentPeriodEnd: new Date(Date.now() + 864e5).toISOString() };
        const pro = read();
        render();
        return { personal, pro, action: document.querySelector(".showroom-action")?.textContent };
      });
      assert.equal(option.personal.disabled, true, "personal accounts cannot pick the showroom");
      assert.match(option.personal.text, /Pro/);
      assert.equal(option.pro.disabled, false, "Pro accounts can");
      assert.match(option.action, /Add my cars/, "a Pro dealer is invited to add cars");
      // Car rentals: same showroom, Pro agencies first with their badge, open to everyone
      const rental = await page.evaluate(() => {
        state.user = null;
        const r = (id, seller, pro, sub) => ({ id, t: "Car " + id, cat: "locvoit", sub, side: "fr", area: "Marigot", cur: "usd", usd: 45, eur: 42, ph: 1,
          sellerId: seller, ownerId: seller, sellerName: seller, pro, photos: [], details: { tpl: "location", v: 1, f: { seats: 5, week: 280, handover: ["airport-sxm"], equipment: ["ac"], transmission: "automatic" } } });
        L.unshift(r(9101, "Budget Island", false, "rental-car"), r(9102, "Majesty", true, "rental-car"));
        filterByCategory("locvoit");
        const cards = [...document.querySelectorAll(".showroom-card")];
        return { hero: document.querySelector(".showroom-kicker")?.textContent, first: cards[0]?.querySelector(".showroom-dealer")?.textContent,
          badge: cards[0]?.querySelector(".showroom-badge")?.textContent || "", plain: !cards.find(c => /Budget/.test(c.textContent))?.querySelector(".showroom-badge"),
          specs: cards[0]?.querySelector(".showroom-specs")?.textContent, perks: cards[0]?.querySelector(".showroom-perks")?.textContent,
          price: cards[0]?.querySelector(".showroom-price")?.textContent, action: document.querySelector(".showroom-action")?.textContent,
          overflow: document.documentElement.scrollWidth - window.innerWidth };
      });
      assert.match(rental.hero, /Car rentals/);
      assert.equal(rental.first, "Majesty", "Pro agencies come first");
      assert.match(rental.badge, /Pro agency/);
      assert.ok(rental.plain, "a private renter gets no Pro badge");
      assert.match(rental.specs, /Car rental.*5 seats.*Auto/);
      assert.match(rental.perks, /Juliana Airport.*Air conditioning/);
      assert.match(rental.price, /day.*week/);
      assert.match(rental.action, /List your fleet/);
      assert.ok(rental.overflow <= 0, "no sideways scroll on Car rentals");
      if (shots) await page.screenshot({ path: `${shots}/rental-${width}.png` });
      assert.deepEqual(errors, []);
      console.log(`${route} ${width}px: entry banner, showroom, dealer filter, keyboard, Pro-only posting, Car rentals passed`);
      await page.close();
    }
  } finally { await browser.close(); }
})().catch((e) => { console.error(e); process.exitCode = 1; });
