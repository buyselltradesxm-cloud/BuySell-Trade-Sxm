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
    await page.close();
  }
  await browser.close();
})().catch((error) => { console.error(error.message); process.exit(1); });
