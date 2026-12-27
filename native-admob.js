/* ============================================================
 *  native-admob.js — real AdMob banner for the packaged app
 * ------------------------------------------------------------
 *  Google's AdSense terms don't allow AdSense inside a wrapped
 *  native app — a real ad SDK is required there instead. On the
 *  web/PWA this file no-ops immediately and ads.js keeps serving
 *  AdSense (see ads-config.js) exactly as before.
 *
 *  Loaded synchronously, BEFORE ads.js, so ads.js can see the
 *  window.__BST_NATIVE_ADS__ flag before it boots and skip every
 *  AdSense path. House promos and direct-sold campaigns are
 *  unaffected — they're your own content, not a Google network.
 *
 *  Ad-unit ids live in ads-config.js (`AdsConfig.admob`), the same
 *  file that already holds the AdSense ids — one place to edit.
 * ============================================================ */
(function () {
  "use strict";

  function isNative() {
    try {
      return !!(window.Capacitor && window.Capacitor.isNativePlatform &&
                window.Capacitor.isNativePlatform());
    } catch (e) { return false; }
  }
  if (!isNative()) return;

  window.__BST_NATIVE_ADS__ = true;
  if (window.Capacitor.getPlatform() === 'android') document.documentElement.classList.add('sxm-android');

  function ready(fn) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", fn);
    } else { fn(); }
  }

  // Start the AdMob/consent chain right away; only the DOM work waits for
  // DOMContentLoaded (which also waits on every deferred page script).
  (function () {
    ready(function () {
      // The DOM ad slot is superseded by a real native overlay below —
      // hide it and mark it handled so ads.js's scan() skips it.
      var webSlot = document.querySelector('[data-admob-placement="sticky-bottom"]');
      if (webSlot) {
        webSlot.setAttribute("data-ad-state", "filled");
        webSlot.setAttribute("data-ad-kind", "native-admob");
        webSlot.hidden = true;
      }
    });

    var platform = (window.Capacitor.getPlatform && window.Capacitor.getPlatform()) || "android";
    // The app shell is hosted remotely, so the npm plugin needs a small
    // bundled registration script (admob-plugin.js) before this file runs.
    // Keep the legacy registry fallback for already-published app shells.
    var Plugins = window.Capacitor && window.Capacitor.Plugins;
    var AdMob = window.BSTAdMob || (Plugins && Plugins.AdMob);
    if (!AdMob) return; // plugin not installed in this native build yet

    // GDPR: let users change or withdraw their ads consent later. The app's
    // "Cookie choices" link calls this instead of the web consent banner.
    window.__BST_ADMOB_PRIVACY__ = function () {
      bannerAllowed = false;
      syncNativeAds();
      syncBanner();
      return AdMob.showPrivacyOptionsForm()
        .then(function () { return AdMob.requestConsentInfo(); })
        .then(function (info) {
          bannerAllowed = !!(info && info.canRequestAds);
          syncNativeAds();
          syncBanner();
        }).catch(function () {});
    };

    var CFG = (window.AdsConfig && window.AdsConfig.admob) || {};
    var testing = CFG.testing !== false; // default true until real ids are pasted in
    var adId = (CFG.banner && CFG.banner[platform]) ||
               "ca-app-pub-3940256099942544/6300978111"; // Google TEST banner unit

    // The banner is a native overlay drawn on top of the page, so no page
    // layout can keep it off a window. While a purchase window is open it
    // would sit on the pay button: hide it there and bring it back after.
    var PURCHASE_MODALS = ["paymentModal", "boostCheckoutModal"];
    var bannerAllowed = false; // Google's consent SDK said ads may be requested
    var bannerRequested = false;
    var bannerShown = false;
    var bannerHidden = false;
    var retryTimer;
    var nativeBrowseVisible = platform === 'android' ||
      (platform === 'ios' && !!window.SXMNativeInfo?.nativeBrowse);
    var bannerHeight = 0;
    var nativePlacementAds = platform === "ios" && !!window.SXMNativeInfo?.placementAds;
    var compactListingAds = false;
    var sentPageAd;
    var layout = platform === 'android' && window.Capacitor.isPluginAvailable?.('SXMLayout')
      ? (window.Capacitor.Plugins?.SXMLayout || window.Capacitor.registerPlugin('SXMLayout')) : null;
    var iosShell = platform === 'ios' && window.SXMNativeInfo?.nativeBrowse
      ? (window.Capacitor.Plugins?.SXMNative || window.Capacitor.registerPlugin('SXMNative')) : null;
    if (layout) layout.getBrowseState().then(function (state) {
      nativeBrowseVisible = !!state.visible;
      nativePlacementAds = !!state.placementAds;
      compactListingAds = state.compactListingAds === true;
      syncBanner();
    }).catch(function () {});
    function syncNativeAds() {
      if (layout) layout.nativeAdsState({allowed: bannerAllowed}).catch(function () {});
      if (iosShell) iosShell.nativeAdsState({allowed: bannerAllowed, bannerId: (CFG.banner && CFG.banner.ios) || ""}).catch(function () {});
    }
    window.__BST_ADMOB_SET_BROWSE__ = function (visible) {
      var changed = nativeBrowseVisible !== !!visible;
      nativeBrowseVisible = !!visible;
      syncBanner();
      // Android calls this on every tab tap; the iPhone page also calls it when only a badge number changes.
      if (platform === "android" || changed) transitionAd();
    };
    // A tab change is a natural break, like closing a listing: the full-screen ad may show there
    // (owner, 2026-12-22: about every 5 min, both stores). The 2 min / 5 min / per-session rules
    // live in __BST_ADMOB_INTERSTITIAL__; never within a minute of a launch ad.
    function transitionAd() {
      if (document.hidden || Date.now() - openClosedAt < 60000 || !window.__BST_ADMOB_INTERSTITIAL__) return;
      window.__BST_ADMOB_INTERSTITIAL__();
    }
    window.addEventListener("sxmTab", transitionAd); // iPhone tab bar
    AdMob.addListener('bannerAdSizeChanged', function (size) {
      bannerHeight = Math.ceil(Number(size.height) || 0);
      syncBanner();
    });
    // showBanner resolves when the request starts, not when Google supplies an ad.
    // Listen for asynchronous failures too, otherwise a failed first request stays blank.
    AdMob.addListener('bannerAdFailedToLoad', function (error) {
      window.__BST_ADMOB_STATUS__ = { state: 'failed', code: error && error.code };
      noteAdIssue("banner failed", error);
      bannerShown = false;
      bannerHeight = 0;
      if (layout) layout.bannerSize({height:0}).catch(function () {});
      clearTimeout(retryTimer);
      retryTimer = setTimeout(function () {
        AdMob.removeBanner().catch(function () {}).then(function () {
          bannerRequested = false;
          syncBanner();
        });
      }, 60000);
    });
    // shortcut: code -1 = the app's ad add-on refused, any other = Google refused; remove with the other app open notes.
    AdMob.addListener('appOpenAdFailedToShow', function (error) { noteAdIssue("app open show failed detail", error); });
    AdMob.addListener('bannerAdLoaded', function () {
      window.__BST_ADMOB_STATUS__ = { state: 'loaded' };
      bannerShown = true;
      syncBanner();
    });
    function purchaseOpen() {
      return PURCHASE_MODALS.some(function (id) {
        var modal = document.getElementById(id);
        return !!(modal && modal.classList.contains("open"));
      });
    }
    // Paying Pro members keep the small banners and the app-open ad, but get no interstitial. The page sets the flag and fires "bst:ad-free" on account changes.
    function proMember() { return window.__BST_AD_FREE__ === true; }
    // Unset until the page has checked the account: no full-screen ad before we know it is not a Pro.
    function proStatusKnown() { return typeof window.__BST_AD_FREE__ === "boolean"; }
    // One report per distinct reason (telemetry de-duplicates); code 3 = no fill, 1 = invalid request.
    function noteAdIssue(what, error) {
      var detail = error && (error.code != null ? "code " + error.code + " " : "") + ((error && error.message) || "");
      if (window.__BST_REPORT__) window.__BST_REPORT__("AdMob " + platform + " " + what + ": " + String(detail || "no detail").slice(0, 200));
    }
    function syncBanner() {
      if (nativePlacementAds) {
        if (layout) {
          var visible = document.querySelectorAll(".modal.open");
          var modal = visible.length === 1 ? visible[0] : null;
          var placement = "";
          if (bannerAllowed && !nativeBrowseVisible && modal) {
            if (modal.id === "profileModal" && modal.querySelector("#profileBody .pf-id") && !modal.querySelector("form")) {
              placement = "profile";
            } else if (compactListingAds && modal.id === "detailModal" && modal.querySelector("#detailBody img")) {
              placement = "listing-detail";
            } else if (modal.id === "messagesModal" || modal.id === "postModal") {
              placement = modal.id === "postModal" ? "post" : "messages";
            }
            // The strip sits between the page and the tab bar; while the keyboard is up it would eat typing room.
            var typing = document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
            if (typing && (placement === "post" || placement === "messages")) placement = "";
          }
          if (placement !== sentPageAd) {
            sentPageAd = placement;
            // top: Post and Messages also get a banner above the page (next Android build; older apps ignore it).
            layout.nativePageAd({allowed: !!placement, compact: placement !== "profile", top: placement === "messages" || placement === "post"}).catch(function () {});
          }
        }
        return;
      }
      var detailOpen = document.getElementById("detailModal")?.classList.contains("open");
      var hide = detailOpen || purchaseOpen() || !bannerAllowed || nativeBrowseVisible;
      if (layout) layout.bannerSize({height: hide || !bannerShown ? 0 : bannerHeight}).catch(function () {});
      if (!hide && !bannerRequested) { showBanner(); return; }
      if (!bannerShown || hide === bannerHidden) return;
      bannerHidden = hide;
      (hide ? AdMob.hideBanner() : AdMob.resumeBanner()).catch(function () {});
    }
    window.addEventListener("bst:ad-free", function () {
      if (!bannerAllowed) return;
      prepareInterstitial();
      loadAppOpen();
      tryColdOpen();
    });
    ready(function () {
      var purchaseWatch = new MutationObserver(syncBanner);
      PURCHASE_MODALS.concat("detailModal").forEach(function (id) {
        var modal = document.getElementById(id);
        if (modal) purchaseWatch.observe(modal, { attributes: true, attributeFilter: ["class"] });
      });
      if (layout) {
        document.querySelectorAll(".modal").forEach(function (modal) {
          purchaseWatch.observe(modal, { attributes: true, attributeFilter: ["class"] });
        });
        var profile = document.getElementById("profileBody");
        if (profile) purchaseWatch.observe(profile, { childList: true, subtree: true });
        var detail = document.getElementById("detailBody");
        if (detail) purchaseWatch.observe(detail, { childList: true, subtree: true });
        document.addEventListener("focusin", syncBanner);
        document.addEventListener("focusout", function () { setTimeout(syncBanner, 80); });
      }
    });

    function showBanner() {
      bannerRequested = true;
      AdMob.showBanner({
        adId: adId,
        adSize: "ADAPTIVE_BANNER",
        position: "BOTTOM_CENTER",
        margin: 64, // clears the mobile-nav tab bar; adjust after a real-device check
        isTesting: testing
      }).catch(function () {
        // Usually "no fill" on a young app: try again instead of waiting
        // for an unrelated modal or account change to call syncBanner.
        bannerRequested = false;
        setTimeout(syncBanner, 20000);
      });
    }

    /* -------- Interstitial ad plumbing ---------------------
     * Shown at natural transition points (listing detail close,
     * after a post, etc.) — never during active scrolling.
     * All throttles are enforced here, in the native layer, so
     * UI code can call show() freely without caring about limits. */
    var interstitialAdId = (CFG.interstitial && CFG.interstitial[platform]) || "";
    var interOpts = CFG.interstitialOptions || {};
    var COOLDOWN_MS = interOpts.cooldownMs == null ? 180000 : interOpts.cooldownMs;
    var FIRST_DELAY_MS = interOpts.firstSessionDelayMs == null ? 90000 : interOpts.firstSessionDelayMs;
    var MAX_PER_SESSION = interOpts.maxPerSession == null ? 5 : interOpts.maxPerSession;
    // Count foreground time only; an app left in the background must not
    // make an interstitial immediately eligible when the user returns.
    var activeMs = 0;
    var lastTickAt = Date.now();
    function accrueActiveTime() {
      var now = Date.now();
      if (document.visibilityState !== "hidden") activeMs += Math.max(0, now - lastTickAt);
      lastTickAt = now;
    }
    document.addEventListener("visibilitychange", accrueActiveTime);
    setInterval(accrueActiveTime, 1000);
    var lastShownActiveMs = -COOLDOWN_MS;
    var shownThisSession = 0;
    /* ---- App open ad: launch and resume ----------------------------------
       Google's dedicated format for this moment. It is requested as soon as
       consent allows, shown once the app has had minLoadMs to paint, then on
       resume after a real absence. Everyone sees it, Pro included (owner, 2026-12-24). */
    var appOpenAdId = (CFG.appOpen && CFG.appOpen[platform]) || "";
    var openOpts = CFG.appOpenOptions || {};
    var OPEN_MIN_LOAD_MS = openOpts.minLoadMs == null ? 3000 : openOpts.minLoadMs;
    var OPEN_COLD_WINDOW_MS = openOpts.coldWindowMs == null ? 15000 : openOpts.coldWindowMs;
    var OPEN_RESUME_AFTER_MS = openOpts.resumeAfterMs == null ? 15000 : openOpts.resumeAfterMs;
    var OPEN_COOLDOWN_MS = openOpts.cooldownMs == null ? 120000 : openOpts.cooldownMs;
    var OPEN_MAX_PER_SESSION = openOpts.maxPerSession == null ? 3 : openOpts.maxPerSession;
    // Google: a loaded app open ad expires after 4 hours; showing an older one fails silently.
    var OPEN_MAX_AGE_MS = openOpts.maxAgeMs == null ? 4 * 3600000 - 60000 : openOpts.maxAgeMs;
    // Back in the app but the ad is still loading: wait this long for it, unless the user taps first.
    var OPEN_RESUME_WAIT_MS = openOpts.resumeWaitMs == null ? 3000 : openOpts.resumeWaitMs;
    // Android: once the backup ad is ready, Google's own ad gets this long to arrive before the backup is used.
    var OPEN_MAIN_WAIT_MS = openOpts.mainWaitMs == null ? 1500 : openOpts.mainWaitMs;
    var openShowing = false;
    var openShownCount = 0, openLastShownAt = 0, openClosedAt = 0;
    var resumeWaitUntil = 0;
    // When the app last put one of its own full-screen ads up: the page hides for it, and that
    // return must not count as the user coming back (no ad right after an ad).
    var ownAdAt = 0;
    // Counted from when the page started loading, so the user always gets the
    // full delay with the app in front of them, however fast consent resolves.
    var startedAt = (window.performance && performance.timeOrigin) || Date.now();
    var hiddenAt = 0;
    document.addEventListener("pointerdown", function () { resumeWaitUntil = 0; }, { capture: true });

    // Launch ad (same as Tchala Plus): shown as soon as it is ready, no earlier than minLoadMs after
    // launch and within coldWindowMs after ads were allowed. A tap no longer cancels it: users touch
    // the feed within seconds, so that rule hid the launch ad on almost every start (owner, 2026-12-18).
    var coldPending = false;
    var coldDeadline = 0;
    function tryColdOpen() {
      if (!coldPending) return;
      var now = Date.now();
      if (now > coldDeadline) { coldPending = false; if (!anyOpenReady() && platform === "android") coldLateWatch = true; return; }
      if (!pickAppOpen()) return;
      // Ready before the app had minLoadMs to paint: wait out the rest. Timers can fire a millisecond
      // early (Linux, so Android), which used to drop the launch ad until the window's end.
      if (now - startedAt < OPEN_MIN_LOAD_MS) { setTimeout(tryColdOpen, OPEN_MIN_LOAD_MS - (now - startedAt) + 5); return; }
      coldPending = false;
      showAppOpen();
    }
    function scheduleColdOpen() {
      coldPending = true;
      // Counted from now (ads just allowed), so page loading, privacy and tracking questions
      // never use up the time Google has to send the ad.
      coldDeadline = Date.now() + OPEN_COLD_WINDOW_MS;
      setTimeout(tryColdOpen, Math.max(0, OPEN_MIN_LOAD_MS - (Date.now() - startedAt)));
      setTimeout(tryColdOpen, Math.max(0, coldDeadline - Date.now()));
    }
    // Google first: the main unit is AdMob only, the backup unit adds Liftoff + Pangle and is used
    // only when Google has no ad (owner, 2026-12-21). The plugin keeps one ad per unit, so Android
    // asks both at once (two requests in a row missed the 8 s launch window) and an unused backup
    // ad waits for the next return. iOS asks the backup only after the main unit came back empty.
    var appOpenBackupId = (CFG.appOpenBackup && CFG.appOpenBackup[platform]) || "";
    var bothAtOnce = platform === "android" && !!appOpenBackupId;
    var openUnits = {};
    [appOpenAdId, appOpenBackupId].forEach(function (id) { if (id) openUnits[id] = { ready: false, loading: false, loadedAt: 0 }; });
    function unitReady(id) {
      var u = openUnits[id];
      if (u && u.ready && Date.now() - u.loadedAt > OPEN_MAX_AGE_MS) u.ready = false;
      return !!(u && u.ready);
    }
    function anyOpenReady() { return unitReady(appOpenAdId) || unitReady(appOpenBackupId); }
    function pickAppOpen() {
      if (unitReady(appOpenAdId)) return appOpenAdId;
      var main = openUnits[appOpenAdId];
      if (unitReady(appOpenBackupId) && (!main || !main.loading || Date.now() - openUnits[appOpenBackupId].loadedAt >= OPEN_MAIN_WAIT_MS)) return appOpenBackupId;
      return "";
    }
    var coldLateWatch = false; // Android: launch window ended before the ad arrived
    function openAdArrived() {
      tryColdOpen();
      if (Date.now() < resumeWaitUntil) showAppOpen();
    }
    function loadUnit(id) {
      var u = openUnits[id];
      // Never while an ad is up: Android answers with that same ad, which is gone once it closes.
      if (!u || openShowing || !bannerAllowed || !AdMob.loadAppOpen || unitReady(id) || u.loading) return;
      u.loading = true;
      var backup = id === appOpenBackupId;
      AdMob.loadAppOpen({ adId: id, isTesting: testing })
        .then(function () {
          u.ready = true; u.loading = false; u.loadedAt = Date.now();
          if (coldLateWatch || (platform === "android" && coldPending && Date.now() > coldDeadline)) { coldLateWatch = false; noteAdIssue("app open ready too late", { message: "after the " + OPEN_COLD_WINDOW_MS + " ms launch window" }); }
          openAdArrived();
          // Google still loading: look again once its head start is over.
          if (backup) setTimeout(openAdArrived, OPEN_MAIN_WAIT_MS);
        })
        .catch(function (error) {
          u.loading = false;
          noteAdIssue(backup ? "app open backup failed" : "app open failed", error);
          if (!backup && appOpenBackupId && !bothAtOnce) loadUnit(appOpenBackupId);
          openAdArrived(); // Google said no: a waiting backup ad can go now
          // Ask again later only while no ad waits; after each shown ad both units are asked again.
          setTimeout(function () { if (!anyOpenReady()) loadUnit(id); }, 30000);
        });
    }
    function loadAppOpen() {
      if (!appOpenAdId) return;
      loadUnit(appOpenAdId);
      if (bothAtOnce) loadUnit(appOpenBackupId);
    }
    function showAppOpen() {
      var id = pickAppOpen();
      // shortcut: the "app open ..." notes are for finding why no ad appears (2026-12-24); remove once known.
      if (!id) { noteAdIssue("app open not ready", { message: "nothing loaded yet" }); loadAppOpen(); return; }
      if (!bannerAllowed || openShowing || document.hidden) return noteAdIssue("app open skipped", { message: !bannerAllowed ? "no consent" : openShowing ? "already showing" : "page hidden" });
      if (openShownCount >= OPEN_MAX_PER_SESSION) return;
      if (Date.now() - openLastShownAt < OPEN_COOLDOWN_MS) return;
      // Never cover a form, a conversation or a purchase sheet the user opened.
      var modal = document.querySelector(".modal.open");
      if (modal || purchaseOpen()) return noteAdIssue("app open skipped", { message: "window open " + (modal && modal.id) });
      openShowing = true;
      openUnits[id].ready = false;
      resumeWaitUntil = 0;
      openShownCount += 1;
      openLastShownAt = Date.now();
      ownAdAt = Date.now();
      AdMob.showAppOpen({ adId: id })
        .then(function () { noteAdIssue("app open shown", { message: "ok" }); })
        .catch(function (error) { noteAdIssue("app open show failed", error); })
        .then(function () { openShowing = false; openClosedAt = Date.now(); setTimeout(loadAppOpen, 1000); });
    }
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "hidden") { hiddenAt = Date.now(); return; }
      // Back in the app (owner, 2026-12-20: every time, both stores), unless the page only
      // hid for one of our own full-screen ads.
      var ownAd = hiddenAt - ownAdAt < (openOpts.ownAdGapMs == null ? 5000 : openOpts.ownAdGapMs);
      if (hiddenAt && !ownAd && Date.now() - hiddenAt >= OPEN_RESUME_AFTER_MS) {
        // Not ready yet (or too old): a fresh load gets a short moment, then the ad shows.
        resumeWaitUntil = Date.now() + OPEN_RESUME_WAIT_MS;
        showAppOpen();
      }
      hiddenAt = 0;
    });

    var isPrepared = false;
    var isPreparing = false;

    function prepareInterstitial() {
      if (!interstitialAdId || isPrepared || isPreparing || proMember()) return;
      isPreparing = true;
      AdMob.prepareInterstitial({
        adId: interstitialAdId,
        isTesting: testing
      }).then(function () {
        isPrepared = true;
        isPreparing = false;
      }).catch(function (error) {
        isPreparing = false;
        noteAdIssue("interstitial failed", error);
        // Soft retry after 30s so a one-off network blip doesn't kill
        // interstitials for the rest of the session.
        setTimeout(prepareInterstitial, 30000);
      });
    }

    /* ---- Rewarded video: +5 messages for a listing -------------------------
       Only on the user's own tap. Google calls the admob-reward edge function
       (server-side verification); this only waits until the database shows the
       new reward. Resolves "granted", "skipped", "unavailable" or "failed". */
    var rewardedAdId = (CFG.rewarded && CFG.rewarded[platform]) || "";
    function rewardCount(listingId) {
      return window.db.rpc("message_ad_reward_status", { p_listing_id: Number(listingId) })
        .then(function (r) { return r && r.data && typeof r.data.rewards === "number" ? r.data.rewards : -1; });
    }
    window.__BST_REWARD_MESSAGES_READY__ = function () {
      return !!(rewardedAdId && bannerAllowed && AdMob.prepareRewardVideoAd && window.db);
    };
    window.__BST_REWARD_MESSAGES__ = function (listingId, userId) {
      if (!window.__BST_REWARD_MESSAGES_READY__() || !/^\d+$/.test(String(listingId)) || !userId) {
        return Promise.resolve("unavailable");
      }
      var before = -1, earned = false, handles = [];
      var closed = new Promise(function (resolve) {
        Promise.all([
          AdMob.addListener("onRewardedVideoAdReward", function () { earned = true; }),
          AdMob.addListener("onRewardedVideoAdDismissed", function () { resolve(); }),
          AdMob.addListener("onRewardedVideoAdFailedToShow", function () { resolve(); })
        ]).then(function (h) { handles = h; });
      });
      function cleanup() { handles.forEach(function (h) { if (h && h.remove) h.remove(); }); }
      return rewardCount(listingId).then(function (n) { before = n; })
        .then(function () {
          return AdMob.prepareRewardVideoAd({ adId: rewardedAdId, isTesting: testing,
            ssv: { userId: String(userId), customData: String(listingId) } });
        })
        // showRewardVideoAd only resolves once the reward is earned; closing early ends via the Dismissed event.
        .then(function () { ownAdAt = Date.now(); AdMob.showRewardVideoAd().then(function () { earned = true; }).catch(function () {}); return closed; })
        .then(function () {
          if (!earned) return "skipped";
          // Google's callback reaches the server within seconds; wait for it (max ~20 s).
          var tries = 0;
          return (function poll() {
            return rewardCount(listingId).then(function (n) {
              if (n > before) return "granted";
              if (++tries >= 10) return "failed";
              return new Promise(function (r) { setTimeout(r, 2000); }).then(poll);
            });
          })();
        })
        .catch(function (error) { noteAdIssue("rewarded failed", error); return "failed"; })
        .then(function (result) { cleanup(); return result; });
    };

    // Expose a single call that the web UI can fire at any transition
    // point. Returns true if the ad was shown, false if throttled.
    window.__BST_ADMOB_INTERSTITIAL__ = function () {
      if (!interstitialAdId || !isPrepared || proMember()) return false;
      if (Date.now() - popupLastAt < 60000) return false; // a sponsor popup was just on screen
      accrueActiveTime();
      if (activeMs < FIRST_DELAY_MS) return false;
      if (activeMs - lastShownActiveMs < COOLDOWN_MS) return false;
      if (shownThisSession >= MAX_PER_SESSION) return false;
      lastShownActiveMs = activeMs;
      shownThisSession += 1;
      isPrepared = false;
      ownAdAt = Date.now();
      AdMob.showInterstitial().catch(function () {});
      // Preload the next one immediately so the following transition
      // doesn't have to wait on a network round-trip.
      setTimeout(prepareInterstitial, 1500);
      return true;
    };

    // One that could not open (an iPhone filter or photo window on top) does not use up its turn.
    AdMob.addListener("interstitialAdFailedToShow", function (error) {
      noteAdIssue("interstitial show failed", error);
      lastShownActiveMs = activeMs - COOLDOWN_MS + 30000;
      shownThisSession -= 1;
      prepareInterstitial();
    });

    /* ---- Popup sponsored ads (ads/popups/, sponsor-popup.html) -----------
       At a random moment of foreground use, the app shows the popup page in its own
       full-screen window. Our own flyers: no Google consent needed, and every plan sees them,
       Pro included (owner, 2026-12-19); never over an open page, never right after a Google full-screen ad. */
    var POPUP = CFG.sponsorPopup || {};
    var popupShown = 0, popupLastAt = 0;
    function randomBetween(range, fallback) {
      var r = Array.isArray(range) && range.length === 2 ? range : fallback;
      return r[0] + Math.random() * Math.max(0, r[1] - r[0]);
    }
    var popupNextAt = randomBetween(POPUP.firstAfterMs, [60000, 180000]);
    var popupShell = layout || iosShell;
    function tryPopup() {
      accrueActiveTime();
      // Apps older than 1.0.42 have no popup screen: skip quietly (they threw a TypeError here).
      if (!POPUP.enabled || !popupShell || typeof popupShell.sponsorPopup !== "function") return;
      if (popupShown >= (POPUP.maxPerSession || 2) || activeMs < popupNextAt) return;
      if (document.visibilityState === "hidden" || openShowing) return;
      if (document.querySelector(".modal.open") || purchaseOpen()) return;
      if (Date.now() - openClosedAt < 30000) return; // 30 s after the Google launch ad is closed (owner, 2026-12-19)
      if (shownThisSession > 0 && activeMs - lastShownActiveMs < 30000) return;
      popupShown += 1;
      popupLastAt = Date.now();
      ownAdAt = popupLastAt;
      popupNextAt = activeMs + randomBetween(POPUP.gapMs, [480000, 900000]);
      var lang = document.documentElement.lang === "fr" ? "fr" : "en";
      popupShell.sponsorPopup({ lang: lang, seconds: POPUP.countdownSeconds || 5 }).catch(function () {});
    }
    setInterval(tryPopup, 2000); // checked often so the 10 s start is on time

    // A failed start (network blip, consent server error) used to leave the whole visit without
    // any ad. Retry like Tchala Plus: 5 s, 15 s, 30 s, then every 60 s (owner, 2026-12-18).
    var SETUP_RETRY_MS = [5000, 15000, 30000, 60000];
    var setupTries = 0;
    var initialized = null;
    function startAds() {
    var firstTry = setupTries === 0;
    (initialized = initialized || AdMob.initialize({
      testingDevices: CFG.testingDevices || [],
      initializeForTesting: testing
    }).catch(function (error) { initialized = null; throw error; }))
      .then(function () { return AdMob.requestConsentInfo(); })
      .then(function (consentInfo) {
        if (consentInfo && !consentInfo.canRequestAds && consentInfo.isConsentFormAvailable) {
          return AdMob.showConsentForm();
        }
        return consentInfo;
      })
      // Only request ads once Google's consent SDK says it may (EU/GDPR:
      // French Saint-Martin is in the EU). If the consent check itself
      // fails, show no ad rather than one without a valid consent state.
      .then(function (consentInfo) {
        if (!consentInfo || !consentInfo.canRequestAds) {
          noteAdIssue("consent blocks ads", { message: "status " + (consentInfo && consentInfo.status) });
        }
        if (consentInfo && consentInfo.canRequestAds) {
          // ATT is optional; ask only after Google's privacy choices. If
          // declined, consent-eligible contextual ads can still be requested.
          if (platform === "ios") {
            return AdMob.trackingAuthorizationStatus().catch(function () { return null; })
              .then(function (status) {
                if (status && status.status === "notDetermined") {
                  return AdMob.requestTrackingAuthorization().catch(function () {});
                }
              })
              .then(function () {
                bannerAllowed = true; syncNativeAds(); syncBanner(); prepareInterstitial();
                loadAppOpen();
                if (firstTry) scheduleColdOpen();
              });
          }
          bannerAllowed = true;
          syncNativeAds();
          syncBanner();
          prepareInterstitial();
          loadAppOpen();
          // Cold start: let the feed paint first, then show it if it is ready.
          if (firstTry) scheduleColdOpen();
        }
      })
      .catch(function (error) {
        noteAdIssue("setup failed", error);
        setTimeout(startAds, SETUP_RETRY_MS[Math.min(setupTries++, SETUP_RETRY_MS.length - 1)]);
      });
    }
    startAds();
  })();
})();
