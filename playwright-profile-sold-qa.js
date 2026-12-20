const assert = require("node:assert/strict");
const { chromium } = require("playwright");

// Profile "My listings" owner buttons: Sold hides the listing from the feed at once (seller included),
// Relist brings it back, Reserved toggles. Backend writes are stubs; nothing touches production.
// Run: serve the repo on a port (e.g. python -m http.server 5199), then BASE=http://localhost:5199 node playwright-profile-sold-qa.js
const BASE = process.env.BASE || "http://localhost:5199";
(async () => {
  const browser = await chromium.launch();
  const errors = [];
  try {
    for (const route of ["/", "/marketplace.html"]) {
      const page = await (await browser.newContext({ serviceWorkers: "block", viewport: { width: 390, height: 844 } })).newPage();
      page.on("pageerror", e => errors.push(`${route}: ${e.message}`));
      await page.goto(`${BASE}${route}?local=1`, { waitUntil: "domcontentloaded" });
      await page.waitForFunction(() => typeof openProfile === "function" && typeof L !== "undefined");
      await page.evaluate(() => {
        state.lang = "en";
        state.user = normalizeUser({ id: "qa-owner", name: "QA Seller", email: "qa@example.com", provider: "supabase" });
        L.length = 0; userListings = [];
        const listing = { id: "qa-sold-1", ownerId: "qa-owner", sellerId: "qa-owner", t: "QA bike", cat: "elec", area: "Marigot",
          side: "fr", cond: "tbe", cur: "usd", usd: 50, eur: 45, ph: 1, status: "active", sold: false, reserved: false,
          createdAt: new Date().toISOString(), expiresAt: new Date(Date.now() + 20 * 86400000).toISOString() };
        L.push(listing); userListings.push({ ...listing });
        window.SB = { enabled: () => true, updateListing: async o => ({ ...o }), deleteListing: async () => true };
        window.__inFeed = () => L.filter(passesFilters).some(l => l.id === "qa-sold-1");
        openProfile();
      });
      const row = page.locator("#profileBody .mini-row").first();
      const labels = await row.locator(".mini-manage .mini-btn").allTextContents();
      assert.deepEqual(labels, ["Sold", "Reserved", "Edit", "Delete"], `${route}: buttons in profile row`);
      assert.equal(await page.evaluate(() => __inFeed()), true, `${route}: active listing in feed`);
      if (route === "/") await page.screenshot({ path: process.env.SHOT || "profile-sold-before.png" });

      await row.locator(".mini-btn", { hasText: "Sold" }).click();
      await page.waitForFunction(() => L[0].status === "sold");
      assert.equal(await page.evaluate(() => __inFeed()), false, `${route}: sold listing gone from feed (seller too)`);
      assert.deepEqual(await page.locator("#profileBody .mini-row .mini-btn").allTextContents(), ["Relist", "Delete"], `${route}: row redrawn`);
      assert.equal(await page.evaluate(() => isOwnListing(L[0]) && !L[0].reserved), true, `${route}: still owned, not reserved`);
      if (route === "/") await page.screenshot({ path: (process.env.SHOT || "profile-sold-before.png").replace("before", "after") });

      await page.locator("#profileBody .mini-btn", { hasText: "Relist" }).click();
      await page.waitForFunction(() => L[0].status === "active");
      assert.equal(await page.evaluate(() => __inFeed()), true, `${route}: relisted back in feed`);
      await page.locator("#profileBody .mini-btn", { hasText: "Reserved" }).click();
      await page.waitForFunction(() => L[0].status === "reserved");
      assert.ok((await page.locator("#profileBody .mini-manage").textContent()).includes("Available"), `${route}: reserved toggles to Available`);
    }
    assert.deepEqual(errors, [], "no page errors");
    console.log("profile sold QA passed");
  } finally { await browser.close(); }
})().catch(e => { console.error(e.message); process.exit(1); });
