/* monetag.js — extra third-party ads (Monetag In-Page Push, Adsterra Native Banner), website only.
 * Each tag is third-party code with full page access, so it loads only when ALL
 * of these hold: not the iPhone/Android app, nobody signed in, the address
 * carries no sign-in token, and the visitor pressed Accept in this box. */
(function () {
  "use strict";
  var ZONE = "12562793";
  // Off 2026-12-24: its code runs inside the page and could read the password. Turning it on
  // again also needs https: back in script-src and connect-src of index.html and marketplace.html.
  var MONETAG_ON = false;
  var KEY = "bst_extra_ads"; // new key: a Monetag-only Accept must not cover Adsterra
  var KEEP_MS = 180 * 24 * 60 * 60 * 1000;

  function store(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  function allowedHere() {
    var cap = window.Capacitor;
    if (window.__BST_NATIVE_ADS__ || (cap && cap.isNativePlatform && cap.isNativePlatform())) return false;
    if (/access_token|refresh_token|token_hash|type=recovery|[?&]code=/.test(location.search + location.hash)) return false;
    if (/[?&]noads\b/.test(location.search)) return false;
    try {
      if (sessionStorage.getItem("bst_noads") === "1") return false;
      for (var i = 0; i < localStorage.length; i++) {
        if (/^sb-.+-auth-token/.test(localStorage.key(i))) return false;
      }
    } catch (e) { return false; } // storage unreadable: cannot tell who is signed in
    return true;
  }
  if (!allowedHere()) return;

  function choice() {
    try {
      var saved = JSON.parse(store(KEY));
      return saved && Date.now() - saved.at < KEEP_MS ? saved.value : "";
    } catch (e) { return ""; }
  }

  function loadTag() {
    if (!allowedHere()) return; // someone may have signed in since the page loaded
    if (MONETAG_ON) {
      var s = document.createElement("script");
      s.async = true;
      s.dataset.zone = ZONE;
      s.src = "https://nap5k.com/tag.min.js";
      document.body.appendChild(s);
    }

    // Adsterra runs in a frame served from a different address, so its code cannot
    // read this page, the password box or the stored sign-in.
    var frame = document.createElement("iframe");
    frame.setAttribute("sandbox", "allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox");
    frame.title = "Advertisement";
    frame.src = "https://buyselltradesxm-cloud.github.io/legal/adsterra.html"; // must stay on another origin
    frame.style.cssText = "display:block;width:100%;max-width:1000px;height:260px;border:0;margin:24px auto";
    window.addEventListener("message", function (e) {
      var h = e.source === frame.contentWindow && e.origin === "https://buyselltradesxm-cloud.github.io" && e.data && e.data.bstAdHeight;
      if (h > 0) frame.style.height = Math.min(h, 800) + "px";
    });
    var footer = document.querySelector("footer");
    if (footer) footer.parentNode.insertBefore(frame, footer);
    else document.body.appendChild(frame);
  }

  var fr = (store("bst_lang") || document.documentElement.lang || "en").slice(0, 2) === "fr";
  var T = fr
    ? { msg: "Autoriser des publicités supplémentaires d'Adsterra ? Elles peuvent utiliser des cookies, votre adresse IP et des informations sur votre appareil.", ok: "Accepter", no: "Refuser", link: "Choix des pubs" }
    : { msg: "Allow extra ads from Adsterra? They may use cookies, your IP address and device information.", ok: "Accept", no: "Decline", link: "Extra ad choices" };

  function save(value) {
    var before = choice();
    try { localStorage.setItem(KEY, JSON.stringify({ value: value, at: Date.now() })); } catch (e) {}
    var box = document.getElementById("bst-monetag");
    if (box) box.remove();
    if (value === "yes" && before !== "yes") loadTag();
    if (value === "no" && before === "yes") location.reload(); // the only way to stop a running tag
  }

  function button(label, value) {
    var b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    b.style.cssText = "font:700 13px/1 inherit;cursor:pointer;border-radius:8px;padding:9px 14px;border:2px solid #132A2E;background:#fff;color:#132A2E";
    b.addEventListener("click", function () { save(value); });
    return b;
  }

  function ask() {
    if ((!allowedHere() && choice() !== "yes") || document.getElementById("bst-monetag")) return; // anyone who accepted can always withdraw
    var box = document.createElement("div");
    box.id = "bst-monetag";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-label", "Ads");
    box.style.cssText = "position:fixed;left:12px;right:12px;bottom:calc(84px + env(safe-area-inset-bottom,0px));z-index:9999;max-width:560px;margin:0 auto;background:#fff;color:#132A2E;border:2px solid #132A2E;border-radius:12px;padding:13px 15px;box-shadow:0 12px 34px rgba(19,42,46,.24);font-size:13px;line-height:1.4;display:flex;flex-wrap:wrap;align-items:center;gap:10px";
    var p = document.createElement("p");
    p.textContent = T.msg;
    p.style.cssText = "margin:0;flex:1 1 220px";
    box.appendChild(p);
    box.appendChild(button(T.no, "no")); // same size and look: declining is as easy as accepting
    box.appendChild(button(T.ok, "yes"));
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
    if (choice() === "yes") return loadTag();
    if (choice() === "no") return;
    // One box at a time: wait until the cookie notice has been answered or closed.
    (function wait() {
      setTimeout(function () {
        if (document.getElementById("bst-consent")) wait(); else ask();
      }, 5000);
    })();
  }

  if (document.readyState === "complete") start();
  else window.addEventListener("load", start);
})();
