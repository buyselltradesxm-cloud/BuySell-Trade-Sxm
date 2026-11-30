// Profile: the Messages count comes from the real inbox and carries a live red unread number.
// Local fixtures only (serve the repo on 127.0.0.1:5173). Optional argument: folder for a screenshot.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch();
  try {
    for (const route of ["/", "/marketplace.html"]) {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
      const errors = []; page.on("pageerror", (e) => errors.push(e.message));
      await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.fulfill({ body: "" }));
      await page.goto("http://127.0.0.1:5173" + route + "?local=1");
      const r = await page.evaluate(async () => {
        state.lang = "en";
        state.user = normalizeUser({ id: "u1", name: "Seller", provider: "supabase" });
        // Signed in, Messages never opened: the inbox is read in the background.
        window.SB = { ...window.SB, enabled: () => true, fetchInbox: async () => [1, 2, 3].map((n) => ({ key: "c" + n, listingId: n, otherName: "Buyer " + n, unread: n === 1 ? 2 : 0, messages: [{ body: "Hello" }] })) };
        await refreshMessageBadge();
        openProfile();
        await new Promise((x) => setTimeout(x, 50));
        const dot = () => document.querySelector("#profileModal .pf-msg-dot");
        const before = { count: document.querySelector("#profileModal .pf-msg-count")?.textContent, dot: dot()?.textContent, hidden: dot()?.hidden };
        setUnreadMessageCount(unreadMessageCount + 1); // a message arrives while the profile is open
        const after = { dot: dot()?.textContent };
        setUnreadMessageCount(0);
        return { before, after, readHidden: dot()?.hidden };
      });
      assert.deepEqual(r.before, { count: "3", dot: "2", hidden: false }, "real inbox: 3 conversations, 2 unread");
      assert.equal(r.after.dot, "3", "the red number goes up live");
      assert.equal(r.readHidden, true, "no dot once everything is read");
      if (process.argv[2]) { await page.evaluate(() => setUnreadMessageCount(2)); await page.locator("#profileModal .pf-stats").screenshot({ path: process.argv[2] + "/profile-dot" + (route === "/" ? "" : "-m") + ".png" }); }
      assert.deepEqual(errors, []);
      console.log(route + ": profile Messages count and red unread number passed");
      await page.close();
    }
  } finally { await browser.close(); }
})().catch((e) => { console.error(e); process.exitCode = 1; });
