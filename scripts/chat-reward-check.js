// Chat: "+5 messages" video button beside the free-account line (store apps only), in the listing chat and in Messages.
// Local fixtures only (serve the repo on 127.0.0.1:5173). Optional argument: folder for screenshots.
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
        L[0].sellerId = "seller-1"; // a real seller: example listings have no chat
        const id = L[0].id;
        const pro = { id: "p1", name: "Pro", provider: "supabase", accountType: "business", subscriptionStatus: "active", subscriptionCurrentPeriodEnd: new Date(Date.now() + 864e5).toISOString() };
        state.user = normalizeUser({ id: "u1", name: "Buyer", provider: "supabase" });
        const web = chatHTML(id);                              // a browser: no video possible
        window.__BST_REWARD_MESSAGES_READY__ = () => true;     // the store app with an ad ready
        let asked = null;
        window.__BST_REWARD_MESSAGES__ = async (listingId, userId) => { asked = [String(listingId), userId]; return "granted"; };
        const host = document.createElement("div"); host.innerHTML = chatHTML(id); document.body.appendChild(host);
        const button = host.querySelector(".chat-reward");
        const text = button?.textContent.trim();
        await watchVideoForMessages(id, button);
        const toast = document.querySelector(".toast, #toast")?.textContent || "";
        renderMessengerLimit({ listingId: id });
        const messenger = !document.getElementById("msgrLimit").hidden && !!document.querySelector("#msgrLimit .chat-reward");
        state.user = normalizeUser(pro);
        const proChat = chatHTML(id);
        renderMessengerLimit({ listingId: id });
        return { webButton: web.includes("chat-reward"), webNote: web.includes("chat-limit-note"), text, asked, toast,
          messenger, proLimit: proChat.includes("chat-limit"), proMessenger: document.getElementById("msgrLimit").hidden, id: String(id) };
      });
      assert.equal(r.webButton, false, "no video button in a browser");
      assert.equal(r.webNote, true, "the free-account line stays in a browser");
      assert.match(r.text, /\+5 messages/);
      assert.deepEqual(r.asked, [r.id, "u1"], "the video is asked for this listing and this account");
      assert.match(r.toast, /\+5 messages added/);
      assert.equal(r.messenger, true, "Messages shows the same button");
      assert.equal(r.proLimit, false, "Pro accounts have no limit line");
      assert.equal(r.proMessenger, true, "nor in Messages");
      if (process.argv[2]) {
        await page.evaluate(() => {
          state.user = normalizeUser({ id: "u1", name: "Buyer", provider: "supabase" });
          const box = document.createElement("div"); box.id = "shotChat"; box.style.cssText = "position:fixed;inset:0;z-index:99999;background:#fff;padding:12px;overflow:auto";
          const me = { who: "buyer", en: "Hi, is this still available?", time: "09:41" }, them = { who: "them", en: "Yes it is", time: "09:49" };
          box.innerHTML = `<div class="chat-box"><div class="chat-log">${bubbleRowHTML(me, "Seller")}${bubbleRowHTML(them, "Seller")}${bubbleRowHTML({ ...them, en: "Ok thanks" }, "Seller")}</div>${chatLimitHTML(L[0].id)}</div>`;
          document.body.appendChild(box);
        });
        await page.locator("#shotChat").screenshot({ path: process.argv[2] + "/chat" + (route === "/" ? "" : "-m") + ".png" });
      }
      assert.deepEqual(errors, []);
      console.log(route + ": chat video button (+5), Messages bar, browser and Pro cases passed");
      await page.close();
    }
  } finally { await browser.close(); }
})().catch((e) => { console.error(e); process.exitCode = 1; });
