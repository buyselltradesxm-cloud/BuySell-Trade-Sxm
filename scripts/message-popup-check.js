// A message that arrives while the user is elsewhere must pop up with its text, and a tap must open it.
// Needs the site served on 127.0.0.1:5173. Local fixtures only. Optional argument: screenshot path.
const assert = require("assert");
const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch();
  for (const route of ["/", "/marketplace.html"]) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.goto(`http://127.0.0.1:5173${route}?local=1`, { waitUntil: "load" });
    await page.evaluate(async () => {
      state.user = normalizeUser({ id: "me", name: "QA", email: "qa@example.com", accountType: "personal", accountPlan: "personal-free" });
      state.user.provider = "supabase";
      const message = { id: "m1", listing_id: null, sender_id: "them", recipient_id: "me", sender_name: "Marie",
        body: "Hi, is this still available?", read: false, created_at: new Date().toISOString() };
      window.SB = { enabled: () => true, markConversationRead: async () => 0,
        fetchInbox: async () => [{ key: "0:them", listingId: null, otherId: "them", otherName: "Marie", lastBody: message.body, lastAt: message.created_at, unread: 1, messages: [message] }] };
      await handleIncomingMessage(message);
    });
    const popup = page.locator("#toast.show button");
    await popup.waitFor({ timeout: 2000 });
    assert.match(await popup.innerText(), /Marie[\s\S]*still available/);
    if (process.argv[2] && route === "/") await page.screenshot({ path: process.argv[2] });
    await popup.click();
    await page.locator("#messagesModal.open #msgrThread:not([hidden])").waitFor({ timeout: 2000 });
    assert.match(await page.locator("#msgrLog").innerText(), /still available/);
    console.log(`${route}: popup shows the message and opens the conversation`);

    // Situations that have broken before.
    await page.evaluate(() => {
      document.getElementById("bst-consent")?.remove();
      window.marked = [];
      SB.markMessageRead = async (id) => (marked.push(id), true);
      window.msg = (id, extra) => ({ id, listing_id: null, sender_id: "them", recipient_id: "me", sender_name: "Marie", body: "Hello " + id, read: false, created_at: new Date().toISOString(), ...extra });
      window.reset = () => { document.querySelectorAll(".modal.open").forEach((m) => closeModal(m.id)); document.getElementById("toast").classList.remove("show"); };
    });
    // above the "turn on notifications" card
    await page.evaluate(async () => {
      reset();
      const card = document.createElement("div"); card.className = "push-invite"; card.id = "pi";
      card.innerHTML = "<span></span><div style='height:70px'>invite</div>"; document.body.append(card);
      await handleIncomingMessage(msg("a"));
    });
    await page.locator("#toast button").click({ timeout: 2000 }); // fails if something covers it
    // over a window that comes later in the page than Messages
    await page.evaluate(async () => { reset(); document.getElementById("pi").remove(); openModal("profileModal"); await handleIncomingMessage(msg("b")); });
    await page.locator("#toast button").click({ timeout: 2000 });
    await page.waitForTimeout(300);
    assert.strictEqual(await page.evaluate(() => document.elementFromPoint(innerWidth / 2, innerHeight / 2).closest(".modal")?.id), "messagesModal");
    // reading the chat inside the listing: no popup, marked read
    assert.deepStrictEqual(await page.evaluate(async () => {
      reset(); const l = L[0]; l.sellerId = "them"; openListing(l.id, false); threadFor(l.id).real = true;
      await new Promise((r) => setTimeout(r, 300));
      document.getElementById("chatLog-" + l.id).scrollIntoView({ block: "center" });
      await handleIncomingMessage(msg("c", { listing_id: l.id }));
      return [document.getElementById("toast").classList.contains("show"), marked.includes("c")];
    }), [false, true], "listing chat");
    // background tab: not marked read
    assert.strictEqual(await page.evaluate(async () => {
      reset(); await openMessages(); await openInboxThread("0:them");
      Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
      await handleIncomingMessage(msg("d"));
      delete document.hidden;
      return marked.includes("d");
    }), false, "background tab");
    // newest conversation on top; iPhone app never opens the hidden web chat
    assert.deepStrictEqual(await page.evaluate(async () => {
      reset(); activeConvKey = null;
      inboxConvs = [{ key: "0:old", who: "Old", title: "x", messages: [], unread: 0, real: true }];
      window.SXM = { shell: () => ({ nativeWorkflows: true }), plugin: () => ({}), openWorkflow: () => true, refreshPrices() {}, isStore: () => false };
      await handleIncomingMessage(msg("e"));
      const first = inboxConvs[0].key;
      document.querySelector("#toast button").click();
      await new Promise((r) => setTimeout(r, 300));
      return [first, activeConvKey];
    }), ["0:them", null], "order and iPhone tap");
    // one live channel per account: none for visitors, no duplicate on token refresh, closed on sign-out
    assert.deepStrictEqual(await page.evaluate(() => {
      const calls = [];
      SB.subscribeInbox = () => { calls.push("open"); return () => calls.push("close"); };
      [null, "me", "me", "other", null].forEach(watchInbox);
      return calls;
    }), ["open", "close", "open", "close"], "live channel per account");
    console.log(`${route}: overlay, listing chat, background tab, order and iPhone cases pass`);
    await page.close();
  }
  await browser.close();
})().catch((error) => { console.error(error.message); process.exit(1); });
