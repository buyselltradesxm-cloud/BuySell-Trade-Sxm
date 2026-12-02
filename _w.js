const { webkit } = require("playwright");
const base = process.argv[2] || "https://buyselltradesxm.com";
(async () => { const b = await webkit.launch();
  for (const pl of ["content-1", "feed"]) {
    const p = await b.newPage({ viewport: { width: 390, height: 1 } });
    await p.route("**/*", (r) => /googlesyndication|doubleclick|google-analytics|googletagmanager|adtrafficquality|fundingchoices/.test(r.request().url()) ? r.abort() : r.continue());
    await p.addInitScript(() => { window.webkit = { messageHandlers: { sponsoredHeight: { postMessage(h) { window.h = h; } } } }; });
    await p.goto(`${base}/native-sponsored.html?placement=${pl}&lang=en`, { waitUntil: "load", timeout: 60000 });
    await p.evaluate(() => setSponsoredVisibility(true));   // didFinish, like the app
    await p.waitForFunction(() => window.h > 100, null, { timeout: 30000 });
    await p.setViewportSize({ width: 390, height: await p.evaluate(() => window.h) }); // app grows the view
    const seen = [], t0 = Date.now();
    while (Date.now() - t0 < 8000) { const n = await p.evaluate(() => { const c = document.querySelector(".ad-reel-current"); return c.querySelector("video") ? "video" : c.querySelector(".ad-slide-media").getAttribute("src").split("/").pop(); }); if (seen.at(-1) !== n) seen.push(n); await p.waitForTimeout(250); }
    console.log(pl, seen); await p.close(); }
  await b.close(); })().catch((e) => { console.error(e.message); process.exit(1); });
