// After publishing: the Android app goes back to its Discover feed (no listing pop-up); the website still opens the new listing.
// Local fixtures only (serve the repo on 127.0.0.1:5173). No real upload or listing write.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch();
  try {
    for (const [route, android] of [["/", true], ["/marketplace.html", true], ["/", false]]) {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.fulfill({ body: "" }));
      await page.goto("http://127.0.0.1:5173" + route + "?local=1");
      const result = await page.evaluate(async (android) => {
        const calls = { feed: 0, opened: 0 };
        if (android) window.Capacitor = { getPlatform: () => "android", isNativePlatform: () => true,
          Plugins: { SXMLayout: { showFeed: async () => { calls.feed++; } } }, registerPlugin: () => ({}) };
        const realOpen = openListing;
        openListing = (id) => { calls.opened++; return realOpen(id); };
        state.lang = "en";
        state.user = normalizeUser({ id: "qa-poster", name: "Poster", provider: "supabase" });
        window.SB = { enabled: () => true, currentUser: async () => ({ id: "qa-poster" }),
          uploadPhotos: async (files) => ({ full: files.map((_, i) => "https://example.com/p" + i + ".jpg"), thumbs: files.map(() => "") }),
          insertListing: async (l) => ({ ...l, id: "qa-new" }) };
        window.ImgUtils = { compressMany: async (files) => files.map((f) => ({ file: f, thumbFile: null, dataUrl: "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==" })) };
        openPostModal();
        document.getElementById("newCat").value = "elec"; buildPostSubcats();
        document.getElementById("newSubcat").value = "phones"; handlePostSubcatChange();
        document.getElementById("newTitle").value = "iPhone 13 128 Go";
        document.getElementById("newDesc").value = "Very good condition, sold with its case and charger.";
        document.getElementById("newArea").value = "Marigot";
        document.getElementById("newPrice").value = "300";
        const cond = document.getElementById("newCond"); if (cond) cond.value = cond.options[1]?.value || cond.value;
        await handlePhotoUpload({ target: { files: [new File(["x"], "a.jpg", { type: "image/jpeg" })] } });
        await createListing({ preventDefault() {}, target: document.getElementById("postForm") });
        await new Promise((r) => setTimeout(r, 500));
        return { ...calls, published: L.some((l) => String(l.id) === "qa-new"),
          detailOpen: document.getElementById("detailModal")?.classList.contains("open") || false,
          postOpen: document.getElementById("postModal")?.classList.contains("open") || false };
      }, android);
      assert.equal(result.published, true, "the listing is published: " + JSON.stringify(result));
      assert.equal(result.postOpen, false, "the post form closes");
      if (android) {
        assert.equal(result.feed, 1, "Android: back to the Discover feed");
        assert.equal(result.opened, 0, "Android: no listing pop-up");
        assert.equal(result.detailOpen, false, "Android: no listing pop-up");
      } else {
        assert.equal(result.feed, 0);
        assert.equal(result.opened, 1, "website: the new listing opens as before");
      }
      assert.deepEqual(errors, []);
      console.log(`${route} ${android ? "Android app" : "website"}: after-post screen passed`);
      await page.close();
    }
  } finally { await browser.close(); }
})().catch((e) => { console.error(e); process.exitCode = 1; });
