/* monetag.js — extra third-party ads (Monetag In-Page Push, Adsterra Native Banner), website only.
 * Both need: not the iPhone/Android app and no sign-in token in the address.
 * Monetag is third-party code with full page access, so it also needs Accept and nobody signed in.
 * Adsterra is sealed in a frame on another address: everybody sees it, signed in or not (owner, 2026-12-25).
 * Only where the law wants a yes first (ASK_FIRST) does it wait for Accept. */
(function () {
  "use strict";
  var ZONE = "12562793";
  var KEY = "bst_extra_ads"; // new key: a Monetag-only Accept must not cover Adsterra
  var FRAME = "https://buyselltradesxm-cloud.github.io/legal/adsterra.html"; // must stay on another origin
  var MAX_FRAMES = 8; // more would slow phones down
  // EEA, UK, Switzerland, French territories (GP, MF...), Brazil, Canada (Quebec)
  var ASK_FIRST = " AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH GP MF MQ GF RE BL YT PM NC PF WF BR CA ";
  var free = false; // true once we know this visitor's country lets us show ads without asking
  var KEEP_MS = 180 * 24 * 60 * 60 * 1000;

  function store(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  function allowedHere() {
    var cap = window.Capacitor;
    if (window.__BST_NATIVE_ADS__ || (cap && cap.isNativePlatform && cap.isNativePlatform())) return false;
    if (/access_token|refresh_token|token_hash|type=recovery|[?&]code=/.test(location.search + location.hash)) return false;
    if (/[?&]noads\b/.test(location.search)) return false;
    try { return sessionStorage.getItem("bst_noads") !== "1"; } catch (e) { return false; }
  }
  function signedIn() {
    try {
      for (var i = 0; i < localStorage.length; i++) {
        if (/^sb-.+-auth-token/.test(localStorage.key(i))) return true;
      }
      return false;
    } catch (e) { return true; } // storage unreadable: cannot tell, so assume yes
  }
  if (!allowedHere()) return;

  function choice() {
    try {
      var saved = JSON.parse(store(KEY));
      return saved && Date.now() - saved.at < KEEP_MS ? saved.value : "";
    } catch (e) { return ""; }
  }

  // Values: "yes" / "no" to both; "monetag" / "sealed" = yes / no to Monetag alone, where Adsterra needs no question.
  function sealedOk() { return allowedHere() && (choice() === "yes" || (free && choice() !== "no")); }

  // ads.js calls this for every ad space Google left empty.
  function sealedFrame() {
    if (!sealedOk() || document.querySelectorAll("iframe[data-bst-extra]").length >= MAX_FRAMES) return null;
    var frame = document.createElement("iframe");
    // Its code cannot read this page, the password box or the stored sign-in.
    frame.setAttribute("sandbox", "allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox");
    frame.setAttribute("data-bst-extra", "");
    frame.setAttribute("loading", "lazy");
    frame.title = "Advertisement";
    frame.src = FRAME;
    frame.style.cssText = "display:block;width:100%;max-width:1000px;height:260px;border:0;margin:0 auto";
    return frame;
  }
  window.bstExtraAd = sealedFrame;
  window.addEventListener("message", function (e) {
    var h = e.origin === new URL(FRAME).origin && e.data && e.data.bstAdHeight;
    if (h > 0) document.querySelectorAll("iframe[data-bst-extra]").forEach(function (f) {
      if (f.contentWindow === e.source) f.style.height = Math.min(h, 800) + "px";
    });
  });

  var placed = false;
  function loadTag() {
    var c = choice();
    if ((c === "yes" || c === "monetag") && allowedHere() && !signedIn()) { // checked now: someone may have signed in since the page loaded
      var s = document.createElement("script");
      s.async = true;
      s.dataset.zone = ZONE;
      s.src = "https://nap5k.com/tag.min.js";
      document.body.appendChild(s);
    }
    if (placed) return;
    var frame = sealedFrame();
    if (!frame) return;
    placed = true;
    // Higher in the homepage flow, after neighborhood browsing and before featured listings.
    var spot = document.querySelector(".results > .board-head") || document.querySelector(".results-head") || document.querySelector("footer");
    if (spot) {
      var label = document.createElement("p"); // the ads look like listings
      label.textContent = fr ? "Publicité" : "Ad";
      label.style.cssText = "margin:24px 0 8px;font-size:12px;font-weight:700;color:#4a5d60";
      frame.style.marginBottom = "24px";
      spot.parentNode.insertBefore(label, spot);
      spot.parentNode.insertBefore(frame, spot);
    }
    else document.body.appendChild(frame);
    window.dispatchEvent(new Event("bst:extra-ads"));
  }

  var fr = (store("bst_lang") || document.documentElement.lang || "en").slice(0, 2) === "fr";
  var T = fr
    ? { msg: "Autoriser des publicités supplémentaires de Monetag et Adsterra ? Elles peuvent utiliser des cookies, votre adresse IP et des informations sur votre appareil.", ok: "Accepter", no: "Refuser", more: "Autoriser aussi les publicités de Monetag ? Elles peuvent utiliser des cookies, votre adresse IP et des informations sur votre appareil.", link: "Choix des pubs" }
    : { msg: "Allow extra ads from Monetag and Adsterra? They may use cookies, your IP address and device information.", ok: "Accept", no: "Decline", more: "Also allow ads from Monetag? They may use cookies, your IP address and device information.", link: "Extra ad choices" };

  function save(value) {
    var running = document.querySelector("iframe[data-bst-extra]") || /yes|monetag/.test(choice());
    var before = choice();
    try { localStorage.setItem(KEY, JSON.stringify({ value: value, at: Date.now() })); } catch (e) {}
    var box = document.getElementById("bst-monetag");
    if (box) box.remove();
    if ((value === "yes" || value === "monetag") && before !== "yes" && before !== "monetag") loadTag();
    if (value === "no" && running) location.reload(); // the only way to stop a running tag
  }

  function button(label, value) {
    var b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    b.style.cssText = "font:700 13px/1 inherit;cursor:pointer;border-radius:8px;padding:9px 14px;border:2px solid #132A2E;background:#fff;color:#132A2E";
    b.addEventListener("click", function () { save(value); });
    return b;
  }

  function ask(monetagOnly) {
    if ((!allowedHere() && !choice()) || document.getElementById("bst-monetag")) return; // anyone who accepted can always withdraw
    var box = document.createElement("div");
    box.id = "bst-monetag";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-label", "Ads");
    box.style.cssText = "position:fixed;left:12px;right:12px;bottom:calc(84px + env(safe-area-inset-bottom,0px));z-index:9999;max-width:560px;margin:0 auto;background:#fff;color:#132A2E;border:2px solid #132A2E;border-radius:12px;padding:13px 15px;box-shadow:0 12px 34px rgba(19,42,46,.24);font-size:13px;line-height:1.4;display:flex;flex-wrap:wrap;align-items:center;gap:10px";
    var p = document.createElement("p");
    p.textContent = monetagOnly ? T.more : T.msg;
    p.style.cssText = "margin:0;flex:1 1 220px";
    box.appendChild(p);
    box.appendChild(button(T.no, monetagOnly ? "sealed" : "no")); // same size and look: declining is as easy as accepting
    box.appendChild(button(T.ok, monetagOnly ? "monetag" : "yes"));
    document.body.appendChild(box);
  }

  function start() {
    var cookieLink = document.querySelector('[data-click="openCookieConsentPreventDefault"]');
    if (cookieLink) {
      var link = document.createElement("a");
      link.href = "#";
      link.textContent = T.link;
      link.addEventListener("click", function (e) { e.preventDefault(); ask(); });
      cookieLink.parentNode.insertBefore(link, cookieLink.nextSibling);
    }
    if (choice() === "no") return;
    if (choice() === "yes") return loadTag();
    fetch("/cdn-cgi/trace").then(function (r) { return r.ok ? r.text() : ""; }).catch(function () { return ""; }).then(function (t) {
      var at = (/^loc=([A-Z]{2})$/m.exec(t) || [])[1];
      // Unknown country or a browser that says "do not share my data": ask first.
      free = !!at && at !== "XX" && ASK_FIRST.indexOf(" " + at + " ") < 0 && !navigator.globalPrivacyControl;
      if (free) loadTag();
      if (free && (choice() || signedIn())) return; // Monetag answered, or not for signed-in people
      // One box at a time: wait until the cookie notice has been answered or closed.
      (function wait() {
        setTimeout(function () {
          if (document.getElementById("bst-consent")) wait(); else ask(free);
        }, 5000);
      })();
    });
  }

  if (document.readyState === "complete") start();
  else window.addEventListener("load", start);
})();
