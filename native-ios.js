/* Native store bridge: StoreKit on iOS, Google Play Billing on Android. */
(function () {
  "use strict";
  const prefix = "com.korekdigitalmarketing.buyselltradesxm.";
  const ids = {
    "pro-starter": prefix + "pro_starter_monthly",
    "pro-business": prefix + "pro_business_monthly",
    "pro-premium": prefix + "pro_premium_monthly",
    "pro-elite": prefix + "pro_elite_monthly",
    "pro-unlimited": prefix + "pro_unlimited_monthly",
    "boost-3": prefix + "boost_3_days",
    "boost-7": prefix + "boost_7_days",
    "boost-14": prefix + "boost_14_days"
  };
  // Play limits product IDs to 40 characters. Keep its catalog IDs short while
  // preserving the existing App Store IDs and the same plan keys in the UI.
  const playIds = {
    "pro-starter": "pro_starter_monthly",
    "pro-business": "pro_business_monthly",
    "pro-premium": "pro_premium_monthly",
    "pro-elite": "pro_elite_monthly",
    "pro-unlimited": "pro_unlimited_monthly"
  };
  const productId = key => isAndroid() ? playIds[key] : ids[key];
  let bridge, catalog, catalogRequest, buying = false, syncing = false, listening = false;
  const fr = () => document.documentElement.lang === "fr";
  const isIOS = () => !!(window.Capacitor && Capacitor.getPlatform() === "ios");
  const isAndroid = () => !!(window.Capacitor && Capacitor.getPlatform() === "android");
  const isStore = () => isIOS() || isAndroid();
  function playPlugin() {
    if (!isAndroid()) throw new Error("Android is required");
    const native = Capacitor.Plugins?.PlayBilling || (Capacitor.registerPlugin && Capacitor.registerPlugin("PlayBilling"));
    if (!native) throw new Error(fr() ? "Mettez l'application à jour pour continuer." : "Please update the app to continue.");
    return native;
  }
  function plugin() {
    if (!isIOS()) throw new Error("iOS is required");
    if (!bridge) bridge = Capacitor.Plugins?.SXMNative || (Capacitor.registerPlugin && Capacitor.registerPlugin("SXMNative"));
    if (!bridge) throw new Error(fr() ? "Mettez l’application à jour pour continuer." : "Please update the app to continue.");
    return bridge;
  }
  function message(error) {
    if (error?.code === "CANCELLED") return;
    const value = error?.message || (fr() ? "Service indisponible. Réessayez." : "Service unavailable. Please try again.");
    if (typeof showToast === "function") showToast(value);
  }
  async function storeApi(endpoint, body, fallback) {
    const session = await window.db?.auth.getSession();
    const token = session?.data?.session?.access_token;
    if (!token) throw new Error(fr() ? "Connectez-vous avant de continuer." : "Please sign in first.");
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);
    try {
      const response = await fetch(window.SUPABASE_URL + "/functions/v1/" + endpoint, {
        method: "POST", headers: { "Content-Type": "application/json", apikey: window.SUPABASE_ANON_KEY, Authorization: "Bearer " + token },
        body: JSON.stringify(body), signal: controller.signal
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || fallback);
      return result;
    } catch (error) {
      if (controller.signal.aborted) throw new Error(fr()
        ? "La vérification des achats a expiré. Utilisez Restaurer les achats pour réessayer."
        : "Purchase verification timed out. Use Restore Purchases to retry.");
      throw error;
    } finally { clearTimeout(timeout); }
  }
  function api(body) {
    return storeApi("apple-purchases", body, "Purchase verification is temporarily unavailable. Use Restore Purchases to retry.");
  }
  function playApi(body) {
    return storeApi("google-play-purchases", body, "Google Play purchase verification is temporarily unavailable.");
  }
  async function products() {
    if (catalog && Object.keys(catalog).length > 0) return catalog;
    if (!catalogRequest) catalogRequest = (isAndroid() ? playPlugin() : plugin()).products().then(result => {
      catalog = Object.fromEntries(result.products.map(product => [product.id, product]));
      return catalog;
    }).finally(() => { catalogRequest = null; });
    return catalogRequest;
  }
  function price(key) {
    const product = catalog?.[productId(key)];
    return product ? product.price + (key.startsWith("pro-") ? (fr() ? " / mois" : " / month") : "")
      : (fr() ? (isAndroid() ? "Indisponible dans Google Play" : "Indisponible sur l'App Store") : (isAndroid() ? "Unavailable in Google Play" : "Unavailable in the App Store"));
  }
  async function refreshPrices() {
    if (!isStore()) return;
    const store = isAndroid() ? "Google Play" : "Apple";
    const loading = fr() ? `Chargement du prix ${store}…` : `Loading ${store} price…`;
    const update = () => {
      document.querySelectorAll('[data-click="chooseProPlan"]').forEach(button => {
        let key; try { key = JSON.parse(button.dataset.clickArgs)[0]; } catch (_) { return; }
        const card = button.closest(".pricing-card");
        if (card) { const label = card.querySelector(".pricing-price"); if (label) label.textContent = catalog ? price(key) : loading; }
      });
      [3, 7, 14].forEach(days => document.querySelectorAll('[data-i18n="boost' + days + 'Price"]').forEach(el => { el.textContent = catalog ? price("boost-" + days) : loading; }));
      const plan = typeof pendingSelectedProPlan !== "undefined" ? pendingSelectedProPlan : null;
      const amount = document.getElementById("paymentPlanPrice");
      if (amount && plan) amount.textContent = catalog ? price(plan) : loading;
      const renewalTerms = document.getElementById("paymentRenewalTerms");
      if (renewalTerms && plan && typeof renewalDisclosure === "function") {
        renewalTerms.textContent = catalog ? renewalDisclosure(plan, price(plan)) : loading;
      }
      const boostAmount = document.getElementById("boostCheckoutAmount");
      if (boostAmount) boostAmount.textContent = catalog ? price("boost-" + (typeof pendingBoostDays !== "undefined" ? pendingBoostDays : 7)) : loading;
      document.querySelectorAll('[data-i18n="paymentDemoTitle"]').forEach(el => { el.textContent = fr() ? `Paiement ${store}` : `${store} payment`; });
      document.querySelectorAll('[data-i18n="paymentDemoText"]').forEach(el => { el.textContent = fr() ? `Abonnement mensuel avec renouvellement automatique. Paiement via votre compte ${store}. Annulez dans les réglages ${store} avant le renouvellement.` : `Monthly auto-renewing subscription. Payment is charged to your ${store} account. Cancel in ${store} subscription settings before renewal.`; });
      document.querySelectorAll('[data-i18n="paymentDemoText"]').forEach(el => { el.textContent = fr() ? `Abonnement mensuel avec renouvellement automatique. Paiement via votre compte ${store}. Annulez dans les réglages ${store} avant le renouvellement.` : `Monthly auto-renewing subscription. Payment is charged to your ${store} account. Cancel in ${store} subscription settings before renewal.`; });
      document.querySelectorAll('[data-i18n="paymentDemoText"]').forEach(el => {
        el.textContent = fr() ? "Abonnement mensuel à renouvellement automatique. Paiement via votre compte Apple. Annulez dans les réglages Apple avant le renouvellement." : "Monthly auto-renewing subscription. Payment is charged to your Apple account. Cancel in Apple settings before renewal.";
      });
      document.querySelectorAll('[data-i18n="paymentConfirm"]').forEach(el => { el.textContent = fr() ? `S'abonner avec ${store}` : `Subscribe with ${store}`; });
      document.querySelectorAll('[data-i18n="paymentDemoText"]').forEach(el => { el.textContent = fr() ? `Abonnement mensuel, renouvelé automatiquement. Paiement via votre compte ${store}. Annulez dans les réglages ${store} avant le renouvellement.` : `Monthly subscription, renewed automatically. Payment is charged to your ${store} account. Cancel in ${store} subscription settings before renewal.`; });
      document.querySelectorAll("[data-apple-restore]").forEach(el => { el.textContent = fr() ? "Restaurer les achats" : "Restore purchases"; });
      document.querySelectorAll("[data-apple-manage]").forEach(el => { el.textContent = fr() ? `Gérer les abonnements ${store}` : `Manage ${store} subscriptions`; });
      document.querySelectorAll("[data-apple-only]").forEach(el => { el.hidden = false; });
    };
    update();
    try { await products(); } catch (error) { catalog = {}; message(error); }
    update();
  }
  async function deliver(signedTransaction) {
    const result = await api({ action: "verify", signedTransaction });
    await plugin().finish({ transactionId: result.transactionId });
    return result;
  }
  async function refreshAccount() {
    const session = await window.db?.auth.getSession();
    const user = session?.data?.session?.user;
    if (user && typeof applySupabaseUser === "function") await applySupabaseUser(user);
    if (window.SB) await SB.hydrate();
    if (typeof render === "function") render();
    if (document.getElementById("profileModal")?.classList.contains("open")) renderProfile();
  }
  async function buy(key, listingId) {
    if (buying) return false;
    buying = true;
    try {
      if (!productId(key)) throw new Error("Unknown product");
      const available = await products();
      if (!available[productId(key)]) throw new Error(fr() ? `Produit indisponible dans ${isAndroid() ? "Google Play" : "l'App Store"}.` : `Product unavailable in ${isAndroid() ? "Google Play" : "the App Store"}.`);
      if (isAndroid()) {
        const session = await window.db?.auth.getSession();
        const userId = session?.data?.session?.user?.id;
        if (!userId) throw new Error(fr() ? "Connectez-vous avant de continuer." : "Please sign in first.");
        await playApi({ action: "ready" });
        const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(userId));
        const obfuscatedAccountId = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
        const purchase = await playPlugin().purchase({ productId: productId(key), obfuscatedAccountId });
        if (purchase.cancelled) return false;
        if (purchase.pending) { message({ message: fr() ? "Achat en attente de validation Google Play." : "Purchase is awaiting Google Play approval." }); return false; }
        await playApi({ action: "verify", productId: productId(key), purchaseToken: purchase.purchaseToken });
        await refreshAccount();
        return true;
      }
      const intent = await api({ action: "prepare", productId: productId(key), listingId: listingId == null ? null : String(listingId) });
      const result = await plugin().purchase({ productId: productId(key), appAccountToken: intent.appAccountToken });
      if (result.cancelled) return false;
      if (result.pending) { message({ message: fr() ? "Achat en attente d’approbation Apple." : "Purchase is awaiting Apple approval." }); return false; }
      await deliver(result.signedTransaction);
      await refreshAccount();
      return true;
    } catch (error) { message(error); return false; }
    finally { buying = false; }
  }
  async function sync(restore = false) {
    if (!isStore()) return;
    if (syncing) {
      if (restore) message({ message: fr()
        ? "Une vérification des achats est en cours. Réessayez dans un instant."
        : "A purchase check is in progress. Try again in a moment." });
      return;
    }
    syncing = true;
    try {
      const session = await window.db?.auth.getSession();
      if (!session?.data?.session) {
        if (restore) message({ message: fr()
          ? "Connectez-vous pour restaurer vos achats."
          : "Sign in to restore your purchases." });
        return;
      }
      if (isAndroid()) {
        await playApi({ action: "sync" });
        const result = await playPlugin().ownedPurchases();
        let failed = false;
        for (const purchase of result.purchases || []) for (const productId of purchase.products || []) {
          try { await playApi({ action: "verify", productId, purchaseToken: purchase.purchaseToken }); }
          catch (error) { failed = true; if (restore) message(error); }
        }
        if (result.purchases?.length) await refreshAccount();
        if (restore && !failed) message({ message: result.purchases?.length ? (fr() ? "Achats restaurés." : "Purchases restored.") : (fr() ? "Aucun achat à restaurer pour ce compte Google." : "No purchases to restore for this Google account.") });
        return;
      }
      if (!listening) {
        await plugin().addListener("transaction", async result => {
          try { await deliver(result.signedTransaction); await refreshAccount(); } catch (error) { message(error); }
        });
        listening = true;
      }
      const result = await (restore ? plugin().restore() : plugin().pending());
      let failed = false;
      for (const signed of result.transactions) {
        try { await deliver(signed); } catch (error) { failed = true; if (restore) message(error); }
      }
      if (result.transactions.length) await refreshAccount();
      if (restore && !failed) message({ message: result.transactions.length
        ? (fr() ? "Achats restaurés." : "Purchases restored.")
        : (fr() ? "Aucun achat à restaurer pour ce compte Apple." : "No purchases to restore for this Apple account.") });
    } catch (error) { if (restore) message(error); }
    finally { syncing = false; }
  }
  /* ---- Native shell: tab bar, pull to refresh (SXMRootViewController.swift) ----
     Builds that have it announce themselves through window.SXMNativeInfo
     before any script runs; older builds and browsers never set it. */
  const shell = () => (isIOS() && window.SXMNativeInfo) || {};
  const tabModals = { postModal: "post", proStudioModal: "post", messagesModal: "messages", profileModal: "profile" };
  let wantedTab = "browse", sentTabs = "", workflowTab = null;
  function currentTab() {
    for (const modal of document.querySelectorAll(".modal.open")) if (tabModals[modal.id]) return tabModals[modal.id];
    const panel = document.getElementById("notifPanel");
    if (panel && !panel.hidden) return "alerts";
    // The login screen opened from a tab keeps that tab lit.
    if (document.querySelector("#accountModal.open")) return wantedTab;
    if (workflowTab) return workflowTab;
    if (wantedTab === "saved") return "saved";
    wantedTab = "browse";
    return "browse";
  }
  function unread(id) {
    const el = document.getElementById(id);
    return el && !el.hidden ? parseInt(el.textContent, 10) || 0 : 0;
  }
  // The bar shows the page's own words, so a wording change on the site
  // reaches the app without a new build.
  function tabTitles() {
    if (typeof t !== "function") return {};
    const words = t();
    return { browse: words.browseLabel, post: words.postShort, messages: words.messages, alerts: words.notifLabel, profile: words.profileLabel };
  }
  function syncTabs() {
    const selected = currentTab();
    // Builds with a native Browse screen hide it while the page shows anything over its home.
    const detail = (selected === "browse" || selected === "saved") && !!document.querySelector(".modal.open");
    window.__BST_ADMOB_SET_BROWSE__?.((selected === "browse" || selected === "saved") && !detail);
    const profileAd = selected === "profile" &&
      !!document.querySelector("#profileModal.open #profileBody .pf-id") &&
      !document.querySelector(".modal.open:not(#profileModal), #profileModal.open form");
    const tabs = { selected, detail, profileAd, lang: document.documentElement.lang || "en",
      badges: { messages: unread("msgCount"), alerts: unread("notifCount") }, titles: tabTitles() };
    const key = JSON.stringify(tabs);
    if (key === sentTabs) return;
    sentTabs = key;
    try { plugin().setTabs(tabs).catch(() => {}); } catch (_) {}
  }
  function showTab(tab) {
    workflowTab = null;
    document.querySelectorAll(".modal.open").forEach(modal => closeModal(modal.id));
    const panel = document.getElementById("notifPanel");
    if (panel && !panel.hidden) toggleNotifPanel();
    toggleFilters(false);
    wantedTab = tab;
    // Post and Messages delegate to the native SwiftUI workflow themselves
    // (openPostModal/openMessages call SXM.openWorkflow before any web modal).
    if (tab === "post") openPostModal();
    else if (tab === "messages") openMessages();
    else if (tab === "alerts") toggleNotifPanel();
    else if (tab === "profile") openProfile();
    else window.scrollTo({ top: 0, behavior: "smooth" });
    syncTabs();
  }
  function openWorkflow(tab, listingId) {
    if (!shell().nativeWorkflows || !state.user) return false;
    document.querySelectorAll(".modal.open").forEach(modal => closeModal(modal.id));
    wantedTab = workflowTab = tab;
    plugin().openWorkflow({tab, ...(listingId == null ? {} : {listingId:String(listingId)})}).catch(error => {
      workflowTab = null; wantedTab = "browse"; syncTabs(); message(error);
    });
    syncTabs();
    return true;
  }
  async function refreshFromPull() {
    try {
      if (document.querySelector("#messagesModal.open") && typeof loadInbox === "function") await loadInbox();
      else if (window.SB) await SB.hydrate();
      if (typeof refreshMessageBadge === "function") refreshMessageBadge();
    } catch (_) {}
    try { plugin().refreshDone().catch(() => {}); } catch (_) {}
  }
  function startShell() {
    if (!shell().tabs) return;
    document.documentElement.classList.add("sxm-native-tabs");
    window.addEventListener("sxmTab", event => { if (event.tab) showTab(event.tab); });
    window.addEventListener("sxmRefresh", refreshFromPull);
    window.addEventListener("sxmContact", event => {
      if (event.id == null) return;
      if (state.user) openWorkflow("messages", event.id);
      else { wantedTab = "messages"; requireAccount("native-contact:" + String(event.id)); syncTabs(); }
    });
    // "Contact the seller" on the native Browse screen.
    window.addEventListener("sxmListing", event => {
      if (event.id == null) return;
      const loaded = typeof L !== "undefined" && L.some(l => String(l.id) === String(event.id));
      if (loaded && typeof openListing === "function") openListing(event.id);
      else location.href = "/?listing=" + encodeURIComponent(event.id);
    });
    const watch = new MutationObserver(syncTabs);
    document.querySelectorAll(".modal").forEach(modal => watch.observe(modal, { attributes: true, attributeFilter: ["class"] }));
    ["notifPanel", "msgCount", "notifCount"].forEach(id => {
      const el = document.getElementById(id);
      if (el) watch.observe(el, { attributes: true, attributeFilter: ["hidden"], childList: true, characterData: true, subtree: true });
    });
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    syncTabs();
    // A tab chosen before the page was ready (home screen shortcut).
    try {
      plugin().ready().then(result => {
        if (result?.listingId) {
          const event = new Event("sxmContact"); event.id = result.listingId; window.dispatchEvent(event);
        } else if (result?.tab) setTimeout(() => showTab(result.tab), 600);
      }).catch(() => {});
    } catch (_) {}
  }
  /* ---- Push notifications in builds that can register with Apple (APNs) ----
     Same contract as push-notifications.js, which serves browsers: the rest
     of the app only knows window.Push. The device token is stored like a
     browser subscription, as "apns:<token>", and send-push delivers to it. */
  function nativePush() {
    const endpoint = token => "apns:" + token;
    const save = token => SB.savePushSubscription({ endpoint: endpoint(token), p256dh: "-", auth: "-", user_agent: "ios-app" });
    const state = () => plugin().pushStatus();
    return {
      supported: () => true,
      status: () => state().then(r => r.status === "denied" ? "denied" : r.status !== "granted" ? "default" : r.on ? "on" : "ready").catch(() => "default"),
      enable: () => plugin().pushEnable().then(async r => {
        if (!r.token) return { ok: false, status: r.status === "denied" ? "denied" : "error" };
        if (!(window.SB && SB.savePushSubscription)) return { ok: false, status: "ready", reason: "no-backend" };
        if (await save(r.token)) return { ok: true, status: "on" };
        // Without the saved token nothing can be delivered: stay off.
        await plugin().pushDisable().catch(() => {});
        return { ok: false, status: "ready", reason: "save-failed" };
      }).catch(error => ({ ok: false, status: "error", reason: String(error && error.message || error) })),
      disable: () => plugin().pushDisable().then(r => r.token && window.SB && SB.deletePushSubscription ? SB.deletePushSubscription(endpoint(r.token)) : true)
        .then(saved => ({ ok: saved !== false })).catch(() => ({ ok: false })),
      // Apple can change the token: refresh the stored one when notifications are on.
      syncEndpoint: () => state().then(r => r.on ? plugin().pushEnable().then(x => x.token && window.SB && SB.savePushSubscription ? save(x.token) : null) : null).catch(() => {})
    };
  }
  /* ---- Push notifications in Android builds with Firebase (@capacitor/push-notifications) ----
     Same window.Push contract. The FCM token is stored as "fcm:<token>" and send-push
     delivers it through Firebase. Builds without the plugin keep window.Push unsupported. */
  function androidPush() {
    const P = window.Capacitor.Plugins.PushNotifications;
    const KEY = "sxm.push.android";
    // Builds with SXMLayout.pushStyle draw notifications with the logo: they register as "fcm2:" (data-only).
    let logo = null;
    const logoStyle = () => logo || (logo = Promise.resolve()
      .then(() => window.Capacitor.Plugins.SXMLayout.pushStyle())
      .then(r => !!(r && r.logo)).catch(() => false));
    let prefix = "fcm:";
    const endpoint = token => prefix + token;
    const save = async token => {
      prefix = (await logoStyle()) ? "fcm2:" : "fcm:";
      const saved = await SB.savePushSubscription({ endpoint: endpoint(token), p256dh: "-", auth: "-", user_agent: "android-app" });
      // The same phone registered before as "fcm:": remove that row so it is not notified twice.
      if (saved !== false && prefix === "fcm2:" && SB.deletePushSubscription) await SB.deletePushSubscription("fcm:" + token).catch(() => {});
      return saved;
    };
    const isOn = () => { try { return localStorage.getItem(KEY) === "on"; } catch (_) { return false; } };
    const setOn = on => { try { on ? localStorage.setItem(KEY, "on") : localStorage.removeItem(KEY); } catch (_) {} };
    let lastToken = null;
    // register() answers through the "registration" event; wait for it (or fail after 15 s).
    const register = () => new Promise((resolve, reject) => {
      let done = false;
      const handles = [];
      const finish = (fn, value) => {
        if (done) return;
        done = true;
        handles.forEach(h => Promise.resolve(h).then(x => x && x.remove()).catch(() => {}));
        fn(value);
      };
      handles.push(P.addListener("registration", t => finish(resolve, t.value)));
      handles.push(P.addListener("registrationError", e => finish(reject, new Error((e && e.error) || "registration failed"))));
      P.register().catch(e => finish(reject, e));
      setTimeout(() => finish(reject, new Error("registration timeout")), 15000);
    });
    const permission = () => P.checkPermissions().then(r => r.receive);
    // Tapping a notification opens the page it points to (a conversation or listing).
    P.addListener("pushNotificationActionPerformed", action => {
      const url = action && action.notification && action.notification.data && action.notification.data.url;
      if (typeof url === "string" && url.startsWith("/")) location.href = url;
    });
    return {
      supported: () => true,
      status: () => permission().then(p => p === "denied" ? "denied" : p !== "granted" ? "default" : isOn() ? "on" : "ready").catch(() => "default"),
      enable: async () => {
        try {
          let p = await permission();
          if (p !== "granted") p = (await P.requestPermissions()).receive;
          if (p !== "granted") return { ok: false, status: p === "denied" ? "denied" : "default" };
          lastToken = await register();
          if (!(window.SB && SB.savePushSubscription)) return { ok: false, status: "ready", reason: "no-backend" };
          if (await save(lastToken)) { setOn(true); return { ok: true, status: "on" }; }
          return { ok: false, status: "ready", reason: "save-failed" };
        } catch (error) {
          return { ok: false, status: "error", reason: String(error && error.message || error) };
        }
      },
      disable: async () => {
        setOn(false);
        try {
          const token = lastToken || await register();
          if (window.SB && SB.deletePushSubscription) {
            await SB.deletePushSubscription("fcm:" + token).catch(() => {});
            await SB.deletePushSubscription("fcm2:" + token).catch(() => {});
          }
          await P.unregister().catch(() => {});
          return { ok: true };
        } catch (_) { return { ok: false }; }
      },
      // Firebase can rotate the token: store the current one again while notifications are on.
      syncEndpoint: () => isOn()
        ? register().then(token => { lastToken = token; return window.SB && SB.savePushSubscription ? save(token) : null; }).catch(() => {})
        : Promise.resolve()
    };
  }
  // Android tab bar: red unread number on Messages (older builds have no messageCount: ignored).
  function startAndroidBadge() {
    if (!isAndroid() || !(window.Capacitor.isPluginAvailable && Capacitor.isPluginAvailable("SXMLayout"))) return;
    const layout = Capacitor.Plugins.SXMLayout;
    const el = document.getElementById("msgCount");
    if (!el || !layout.messageCount) return;
    let sent = -1;
    const send = () => {
      const count = el.hidden ? 0 : (parseInt(el.textContent, 10) || 0);
      if (count === sent) return;
      sent = count;
      layout.messageCount({ count }).catch(() => {});
    };
    new MutationObserver(send).observe(el, { attributes: true, attributeFilter: ["hidden"], childList: true, characterData: true, subtree: true });
    send();
  }
  // Android home screen: the site's categories and subcategories (its order and language) for the filter chips.
  // Builds without categoryCatalog ignore it.
  function startAndroidCatalog() {
    if (!isAndroid() || !(window.Capacitor.isPluginAvailable && Capacitor.isPluginAvailable("SXMLayout"))) return;
    const layout = Capacitor.Plugins.SXMLayout;
    let last = "";
    const send = () => {
      if (typeof CATS === "undefined" || typeof SUBCATS === "undefined" || typeof state === "undefined") return setTimeout(send, 500);
      const lang = state.lang === "fr" ? "fr" : "en";
      const hidden = typeof adminCategoryStatus === "object" && adminCategoryStatus ? adminCategoryStatus : {};
      const cats = CATS.filter(c => c.id !== "all" && !hidden[c.id]?.hidden);
      const subs = {};
      cats.forEach(c => { subs[c.id] = (SUBCATS[c.id]?.groups || []).flatMap(g => g.items).map(i => [i.id, i[lang]]); });
      const json = JSON.stringify({ cats: cats.map(c => [c.id, c[lang]]), subs });
      if (json === last) return;
      last = json;
      Promise.resolve().then(() => layout.categoryCatalog({ json })).catch(() => {});
    };
    send();
    new MutationObserver(send).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  }
  function startPush() {
    if (shell().push) window.Push = nativePush();
    else if (isAndroid() && window.Capacitor.isPluginAvailable && Capacitor.isPluginAvailable("PushNotifications")) window.Push = androidPush();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => { startShell(); startPush(); startAndroidBadge(); startAndroidCatalog(); });
  else { startShell(); startPush(); startAndroidBadge(); startAndroidCatalog(); }

  window.SXM = { isIOS, isAndroid, isStore, shell, plugin, ids, buy, refreshPrices, sync, message, openWorkflow,
    restore: () => sync(true),
    manage: () => (isAndroid() ? playPlugin().manageSubscriptions() : plugin().manageSubscriptions()).catch(message)
  };
  document.addEventListener("click", event => {
    if (event.target.closest("[data-apple-restore]")) SXM.restore();
    if (event.target.closest("[data-apple-manage]")) SXM.manage();
  });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) sync(); });
})();
