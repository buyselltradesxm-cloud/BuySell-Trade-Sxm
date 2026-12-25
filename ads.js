/* ============================================================
 *  ads.js — advertising manager for Buy Sell Trade Sxm
 * ------------------------------------------------------------
 *  Reads window.AdsConfig (ads-config.js) and fills every ad
 *  slot on the page. Per slot, in order:
 *     1. a live direct-sold campaign
 *     2. Google AdSense (if a publisher id + unit id are set)
 *     3. a house promo (Boost / Pro / Post)
 *     4. nothing — the slot is hidden
 *
 *  No external dependencies. Safe to load with `defer`.
 *  Disable per visit with ?noads=1  (persists for the tab).
 * ============================================================ */
(function () {
  "use strict";

  var CFG = window.AdsConfig || null;

  // Set by native-admob.js (loaded first, synchronously) when this page is
  // running inside the packaged Android/iOS app. Google's AdSense terms
  // don't allow serving AdSense inside a wrapped native app — that shell
  // shows a real AdMob banner instead — so every AdSense path is skipped
  // here and house promos / direct-sold campaigns keep filling the rest.
  var NATIVE_ADS = !!window.__BST_NATIVE_ADS__;
  var DIRECT_ONLY = document.documentElement.hasAttribute("data-native-sponsored");

  // ---- kill switches -----------------------------------------------------
  var OFF = false;
  try {
    var qs = new URLSearchParams(location.search || "");
    if (qs.has("noads")) { sessionStorage.setItem("bst_noads", "1"); }
    if (qs.has("ads")) { sessionStorage.removeItem("bst_noads"); }
    if (sessionStorage.getItem("bst_noads") === "1") OFF = true;
  } catch (e) {}
  if (!CFG || CFG.enabled === false) OFF = true;

  // ---- helpers ---------------------------------------------------------
  function lang() {
    if (DIRECT_ONLY) return document.documentElement.lang === "fr" ? "fr" : "en";
    try {
      return (localStorage.getItem("bst_lang") ||
              document.documentElement.lang || "en").slice(0, 2).toLowerCase();
    } catch (e) { return document.documentElement.lang === "fr" ? "fr" : "en"; }
  }
  function L(obj) {
    if (!obj) return "";
    if (typeof obj === "string") return obj;
    return obj[lang()] || obj.en || obj.fr || "";
  }
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + "-" +
      String(d.getMonth() + 1).padStart(2, "0") + "-" +
      String(d.getDate()).padStart(2, "0");
  }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function normKey(node) {
    var k = node.getAttribute("data-ad-placement") ||
            node.getAttribute("data-admob-placement") || "";
    if (k.indexOf("feed") === 0) return "feed";
    return k;
  }

  // ---- lightweight event tracking ------------------------------------
  function track(name, params) {
    try {
      if (typeof window.gtag === "function") window.gtag("event", name, params || {});
    } catch (e) {}
    try {
      window.dispatchEvent(new CustomEvent("bst:ad", { detail: Object.assign({ name: name }, params || {}) }));
    } catch (e) {}
  }

  // ---- GA4 (optional, traffic measurement only) ---------------------
  // Only loads after the visitor has granted consent (consent.js).
  function ensureGA() {
    if (window.BstAnalytics) window.BstAnalytics.start();
  }

  // ---- AdSense loader ------------------------------------------------
  var adsenseState = "idle"; // idle | loading | ready | failed
  function ensureAdsense(cb) {
    var client = CFG && CFG.adsense && CFG.adsense.client;
    if (!client) { if (cb) cb(false); return; }
    // Request personalized ads once consent is granted (higher CPM); otherwise
    // request contextual, non-personalized ads. BstConsent is set by consent.js.
    var consented = !!(window.BstConsent && window.BstConsent.granted && window.BstConsent.granted());
    (window.adsbygoogle = window.adsbygoogle || []).requestNonPersonalizedAds = consented ? 0 : 1;
    if (adsenseState === "ready") { if (cb) cb(true); return; }
    if (adsenseState === "failed") { if (cb) cb(false); return; }
    if (adsenseState === "loading") {
      document.addEventListener("bst:adsense", function h() {
        document.removeEventListener("bst:adsense", h);
        if (cb) cb(adsenseState === "ready");
      });
      return;
    }
    adsenseState = "loading";
    var s = document.createElement("script");
    s.async = true;
    s.crossOrigin = "anonymous";
    s.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" +
            encodeURIComponent(client);
    s.onload = function () {
      adsenseState = "ready";
      // No push here for Auto ads: loading the script with ?client= is what
      // turns them on (per-format control is in the AdSense dashboard). An
      // empty push({}) means "fill the next slot", so one here took a slot
      // away from its own request and the last request threw "no_div".
      document.dispatchEvent(new Event("bst:adsense"));
      if (cb) cb(true);
    };
    s.onerror = function () {
      adsenseState = "failed";
      document.dispatchEvent(new Event("bst:adsense"));
      if (cb) cb(false);
    };
    document.head.appendChild(s);
  }

  // Only http(s) links/images are ever rendered — blocks javascript:/data:
  // and similar schemes from a campaign row (admin-authored, but a
  // compromised admin session should still not be able to run script in a
  // visitor's browser via an ad link).
  function safeHttpUrl(u) {
    return typeof u === "string" && /^https?:\/\//i.test(u) ? u : "";
  }
  // Ad links may also be an email address (mailto:), never javascript: or other schemes.
  function safeAdLink(u) {
    return safeHttpUrl(u) || (typeof u === "string" && /^mailto:[^\s"<>]+@[^\s"<>]+$/i.test(u) ? u : "");
  }
  // Images may also be a same-origin repo path (e.g. "/ads/foo.jpg", per
  // ADS_SETUP.md) — allow a single leading slash, but not "//host/..."
  // (protocol-relative, i.e. an off-site URL in disguise).
  function safeImageSrc(u) {
    if (safeHttpUrl(u)) return u;
    return typeof u === "string" && /^\/(?!\/)/.test(u) ? u : "";
  }

  // ---- pickers -----------------------------------------------------
  function pickCampaign(key, container) {
    var list = (CFG.campaigns || []).filter(function (c) {
      if (!c || !safeAdLink(c.url)) return false;
      if (!(c.placements || []).some(function (p) { return p === key; })) return false;
      var reel = CFG.campaignReels && CFG.campaignReels[c.id];
      if (key === "feed" && reel && reel.onceInFeed &&
          container !== document.querySelector('[data-ad-placement="feed"]')) return false;
      // feedSlot pins a campaign to one feed box (e.g. "feed-after-9") so it shows once, not in every box
      if (c.feedSlot && (!container || container.getAttribute("data-ad-feed-slot") !== c.feedSlot)) return false;
      var t = todayStr();
      if (c.start && c.start > t) return false;
      if (c.end && c.end < t) return false;
      return (c.weight == null ? 1 : c.weight) > 0;
    });
    if (!list.length) return null;
    var total = list.reduce(function (s, c) { return s + (c.weight == null ? 1 : c.weight); }, 0);
    var r = Math.random() * total;
    for (var i = 0; i < list.length; i++) {
      r -= (list[i].weight == null ? 1 : list[i].weight);
      if (r <= 0) return list[i];
    }
    return list[0];
  }

  var slotOrdinal = 0;
  function pickHouse() {
    var promos = (CFG.house && CFG.house.enabled && CFG.house.promos) || [];
    if (!promos.length) return null;
    var seed = Math.floor(Date.now() / 1800000); // rotates every 30 min
    return promos[(seed + slotOrdinal++) % promos.length];
  }

  // ---- renderers -------------------------------------------------
  // Every sponsor can have a website next to its main link (often WhatsApp). null: none, or the same address.
  function siteLink(c, slot) {
    var site = safeHttpUrl(c.website);
    if (!site || site === c.url) return null;
    var a = el("a", "ad-site", lang() === "fr" ? "Visiter le site ›" : "Visit website ›");
    a.href = site;
    a.target = "_blank";
    a.rel = "sponsored noopener nofollow";
    a.setAttribute("aria-label", a.textContent.replace(" ›", "") + (c.sponsor ? ": " + c.sponsor : ""));
    a.addEventListener("click", function () { track("ad_click", { slot: slot, type: "website", id: c.id }); });
    return a;
  }
  function flag(text, cls) {
    var f = el("span", "ad-flag" + (cls ? " " + cls : ""), text);
    return f;
  }

  // Sponsor carousel (campaignReels). Every slide fills the same 4:3 frame: the sharp picture on a blurred
  // copy of itself, so nothing is cut. Slides move left to right, photos stay 3 s, the video plays to its end.
  function renderReel(images, source, videoSlide, poster, firstMs) {
    var fr = lang() === "fr";
    var stage = el("span", "ad-reel");
    var video = el("video", "ad-slide-media");
    video.muted = true;
    video.playsInline = true;
    video.preload = "none";
    video.poster = poster || images[0];
    video.setAttribute("aria-hidden", "true");
    function addSlide(backdrop, media) {
      var box = el("span", "ad-slide");
      var back = el("img", "ad-slide-bg");
      back.src = backdrop;
      back.alt = "";
      box.appendChild(back);
      box.appendChild(media);
      return box;
    }
    images.forEach(function (src) {
      var image = el("img", "ad-slide-media");
      image.src = src;
      image.alt = "";
      stage.appendChild(addSlide(src, image));
    });
    stage.insertBefore(addSlide(poster || images[0], video), stage.children[videoSlide] || null);

    var slide = 0;
    var paused = false; // the visitor's hold: tap the dot of the slide on screen to stop or restart
    var current = stage.firstElementChild;
    current.classList.add("ad-reel-current");
    function noop() {}
    // Dots and sound sit in a strip under the picture, outside the link: a tap on them must not open WhatsApp.
    var nav = el("div", "ad-reel-nav");
    var buttons = Array.prototype.map.call(stage.children, function (child, i) {
      var button = el("button", i === videoSlide ? "ad-video-dot" : "");
      button.type = "button";
      button.addEventListener("click", function () {
        if (i !== slide) return choose(i);
        paused = !paused;
        showSlide();
        if (i !== videoSlide) wait();
        else if (paused) video.pause();
        else play().catch(noop);
      });
      nav.appendChild(button);
      return button;
    });
    var tap = el("button", "ad-reel-play", "▶");
    tap.type = "button";
    tap.hidden = true;
    tap.setAttribute("aria-label", fr ? "Lire la vidéo" : "Play the video");
    tap.addEventListener("click", function () { paused = false; tap.hidden = true; play().catch(function () { tap.hidden = false; }); });
    var sound = el("button", "ad-reel-sound");
    sound.type = "button";
    sound.addEventListener("click", function () {
      video.muted = !video.muted; // sound only ever starts from a tap: browsers block it otherwise
      if (!video.muted && video.paused) { paused = false; showSlide(); play().catch(noop); }
    });
    function paintSound() {
      sound.hidden = slide !== videoSlide;
      sound.textContent = video.muted ? "🔇" : "🔊";
      sound.setAttribute("aria-label", video.muted ? (fr ? "Activer le son" : "Turn sound on") : (fr ? "Couper le son" : "Turn sound off"));
    }
    video.addEventListener("volumechange", paintSound);
    function showSlide() {
      var incoming = stage.children[slide];
      if (incoming !== current) {
        // the one on screen leaves to the right while the next comes in from the left
        Array.prototype.forEach.call(stage.children, function (other) { other.classList.remove("ad-reel-leaving"); });
        current.classList.remove("ad-reel-current");
        current.classList.add("ad-reel-leaving");
        current = incoming;
        current.classList.add("ad-reel-current");
      }
      buttons.forEach(function (button, i) {
        var held = paused && i === slide;
        var name = i === videoSlide ? (fr ? "Vidéo" : "Video") : "Photo " + (i + 1);
        button.setAttribute("aria-pressed", String(i === slide));
        button.setAttribute("aria-label", name + (held ? (fr ? ", en pause" : ", paused") : ""));
        button.classList.toggle("ad-held", held);
      });
      paintSound();
    }
    showSlide();
    var timer;
    var playback = 0;
    var visible = false;
    var motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    function play() {
      if (!video.src) video.src = source;
      return video.play();
    }
    // A photo stays 3 seconds (the first one firstMs if set); the video plays to its end and its "ended" event moves on.
    function wait() {
      clearTimeout(timer);
      if (slide !== videoSlide && !paused && visible) timer = setTimeout(next, slide === 0 && firstMs || 3000);
    }
    function choose(i) {
      tap.hidden = true;
      ++playback;
      video.pause();
      video.muted = true;
      slide = i;
      paused = false;
      showSlide();
      if (i === videoSlide) play().catch(noop);
      wait();
    }
    function next() {
      if (paused || !visible || !stage.isConnected) return;
      slide = (slide + 1) % stage.children.length;
      schedule();
    }
    function schedule() {
      var attempt = ++playback;
      clearTimeout(timer);
      video.pause();
      // In the apps, only the page's own state counts: the iOS app's "visible" flag can stay false
      // (its scene-phase check does not work in a UIKit-hosted screen), which froze the carousel.
      if (!visible || document.hidden) { video.muted = true; return; }
      // Reduce Motion still advances (the owner wants it automatic); only the slide animation is dropped in CSS.
      if (slide !== videoSlide) {
        showSlide();
        wait();
        return;
      }
      if (paused) return;
      // Show the video slide at once (its still is on it); some phones never settle play() while loading.
      showSlide();
      timer = setTimeout(function () {
        // not started within 8 s: move on rather than freeze the carousel
        if (attempt === playback && video.currentTime < 0.1) next();
      }, 8000);
      play().catch(function () {
        // The phone refused to start it (Low Power Mode, data saver): stay on the video with a play button.
        // and move on after 5 s, so the carousel never freezes
        if (attempt === playback && stage.isConnected) { clearTimeout(timer); tap.hidden = false; timer = setTimeout(function () { if (attempt === playback) next(); }, 5000); }
      });
    }
    video.addEventListener("ended", function () { video.muted = true; video.currentTime = 0; if (slide === videoSlide) next(); });
    // Tapping anything else (a listing, a window opening over the ad) or leaving the page silences it.
    document.addEventListener("click", function (event) {
      if (!video.muted && event.target !== sound && !stage.contains(event.target) && !nav.contains(event.target)) video.muted = true;
    }, true);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) { video.muted = true; video.pause(); }
      else schedule();
    });
    video.addEventListener("error", function () { if (slide === videoSlide) next(); });
    if (DIRECT_ONLY) window.addEventListener("bst:native-ad-visibility", schedule);
    if (window.IntersectionObserver) {
      var observer = new IntersectionObserver(function (entries) {
        if (!stage.isConnected) { observer.disconnect(); clearTimeout(timer); video.pause(); return; }
        visible = entries[0].intersectionRatio >= 0.5;
        schedule();
      }, { threshold: 0.5 });
      observer.observe(stage);
    }
    video.addEventListener("playing", function () { tap.hidden = true; });
    return { stage: stage, nav: nav, sound: sound, tap: tap };
  }

  // A compact card: the picture with nothing on top of it, a strip with the label and controls, short text.
  function renderReelCard(container, key, c, href, cover, reel) {
    // byLanguage: the visitor's language flyer first, the other one last
    var own = reel.byLanguage && reel.byLanguage[lang() === "fr" ? "fr" : "en"], other = reel.byLanguage && reel.byLanguage[lang() === "fr" ? "en" : "fr"];
    // cover: a fixed first slide; the language flyers then follow it
    var images = reel.videoOnly ? [] : [reel.cover || own || cover].concat(reel.flyers || [], reel.cover && own ? [own] : [], other ? [other] : []).map(safeImageSrc).filter(Boolean);
    var place = Math.min(images.length, Math.max(0, (reel.videoPosition || images.length + 1) - 1));
    var show = renderReel(images, reel.video, place, safeImageSrc(reel.videoPoster) || cover, reel.firstMs);
    if (/^\d+\/\d+$/.test(reel.aspect || "")) show.stage.style.aspectRatio = reel.aspect;
    function link(cls) {
      var a = el("a", cls);
      a.href = href;
      if (!/^mailto:/i.test(href)) a.target = "_blank";   // email opens the mail app, no empty tab
      a.rel = "sponsored noopener nofollow";
      a.addEventListener("click", function () { track("ad_click", { slot: key, type: "campaign", id: c.id }); });
      return a;
    }
    var card = el("div", "ad-reel-card");
    if (/^\d+\/\d+$/.test(reel.aspect || "")) card.classList.add("ad-reel-tall");
    card.setAttribute("data-ad-id", c.id || "");
    var picture = link("ad-reel-link");
    picture.tabIndex = -1; // the text link below is the one for keyboards and screen readers
    picture.setAttribute("aria-hidden", "true");
    picture.appendChild(show.stage);
    var bar = el("div", "ad-reel-bar");
    [flag(L(CFG.label) || "Sponsored"), show.nav, show.sound].forEach(function (part) { bar.appendChild(part); });
    var text = link("ad-reel-text");
    if (L(c.headline)) text.appendChild(el("strong", "", L(c.headline)));
    var note = CFG.campaignDownloadNotes && CFG.campaignDownloadNotes[c.id];
    text.appendChild(el("span", "", [c.sponsor, note ? L(note.link) + L(note.text) : L(c.text)].filter(Boolean).join(" · ")));
    if (L(c.cta)) text.appendChild(el("b", "", L(c.cta) + " ›"));
    var frame = el("div", "ad-reel-frame");
    frame.appendChild(picture);
    frame.appendChild(show.tap);
    [frame, bar, text, siteLink(c, key)].forEach(function (part) { if (part) card.appendChild(part); });
    mount(container, card, "campaign", c.id);
    track("ad_impression", { slot: key, type: "campaign", id: c.id });
  }

  function renderCampaign(container, key, c) {
    var href = safeAdLink(c.url);
    var note = key === "content-1" && CFG.campaignDownloadNotes && CFG.campaignDownloadNotes[c.id];
    var downloadUrl = note && safeHttpUrl(note.url);
    if (downloadUrl) href = downloadUrl;
    if (!href) { collapse(container); return; }   // pickCampaign already filters this, belt-and-suspenders
    var imgSrc = safeImageSrc(c.image);
    var reel = CFG.campaignReels && CFG.campaignReels[c.id];
    if (reel && safeImageSrc(reel.video) && (reel.placement || "feed") === key && (imgSrc || reel.byLanguage)) { renderReelCard(container, key, c, href, imgSrc, reel); return; }
    var a = el("a", "ad-unit ad-campaign");
    if (c.id === "triple-r") a.classList.add("ad-restaurant");
    a.href = href;
    a.target = "_blank";
    a.rel = "sponsored noopener nofollow";
    a.setAttribute("data-ad-id", c.id || "");
    a.appendChild(flag(L(CFG.label) || "Sponsored"));
    var stack;
    var flyers = CFG.campaignFlyers && CFG.campaignFlyers[c.id];
    var frenchFlyer = flyers && safeImageSrc(flyers.fr);
    var englishFlyer = flyers && safeImageSrc(flyers.en);
    if (frenchFlyer && englishFlyer) {
      a.classList.add("ad-flyer-campaign");
      a.setAttribute("aria-label", [L(CFG.label), c.sponsor, note ? L(note.link) + L(note.text) : L(c.text), L(c.cta)].filter(Boolean).join(". "));
      stack = el("span", "ad-flyers");
      var orderedFlyers = lang() === "fr" ? [frenchFlyer, englishFlyer] : [englishFlyer, frenchFlyer];
      orderedFlyers.forEach(function (src) {
        var flyer = el("img");
        flyer.src = src;
        flyer.alt = "";
        flyer.width = 1536;
        flyer.height = 1024;
        stack.appendChild(flyer);
      });
      a.appendChild(stack);
    }
    if (!stack && imgSrc) {
      var img = el("img", "ad-media");
      img.src = imgSrc;
      img.alt = L(c.alt) || c.sponsor || "";
      img.loading = "lazy";
      img.addEventListener("load", function () {
        if (img.naturalHeight > img.naturalWidth * 1.1) a.classList.add("ad-portrait");
      });
      a.appendChild(img);
    }
    if (!stack && (L(c.headline) || L(c.text))) {
      var body = el("span", "ad-body");
      if (L(c.headline)) body.appendChild(el("strong", "ad-head", L(c.headline)));
      if (L(c.text)) body.appendChild(el("span", "ad-text", L(c.text)));
      if (L(c.cta)) body.appendChild(el("span", "ad-cta", L(c.cta)));
      a.appendChild(body);
    }
    if (!stack && c.sponsor) a.appendChild(el("span", "ad-sponsor", c.sponsor));
    if (c.id === "triple-r") {
      var website = el("span", "ad-website", href);
      website.setAttribute("translate", "no");
      a.appendChild(website);
    }
    a.addEventListener("click", function () {
      track("ad_click", { slot: key, type: "campaign", id: c.id });
    });
    if (downloadUrl) {
      var caption = el("span", "ad-download-note");
      caption.appendChild(el("strong", "ad-download-link", L(note.link)));
      caption.appendChild(document.createTextNode(L(note.text)));
      a.appendChild(caption);
    }
    var site = siteLink(c, key), unit = a;
    if (site) { unit = el("div", "ad-with-site"); unit.appendChild(a); unit.appendChild(site); }
    mount(container, unit, "campaign", c.id);
    track("ad_impression", { slot: key, type: "campaign", id: c.id });
  }

  function renderHouse(container, key, promo) {
    if (!promo) { collapse(container); return; }
    var b = el("button", "ad-unit ad-house");
    if (promo.id === "pro") {
      b.classList.add("ad-house-pro");
      var effects = el("span", "ad-pro-effects");
      effects.setAttribute("aria-hidden", "true");
      for (var i = 0; i < 3; i++) effects.appendChild(el("span", "ad-pro-spark", "✦"));
      b.appendChild(effects);
    }
    b.type = "button";
    b.appendChild(flag(L(CFG.houseLabel) || "Buy Sell Trade Sxm", "ad-flag-house"));
    var body = el("span", "ad-body");
    body.appendChild(el("strong", "ad-head", L(promo.headline)));
    body.appendChild(el("span", "ad-text", L(promo.text)));
    var cta = el("span", "ad-cta", L(promo.cta) + (promo.id === "pro" ? " " : " ›"));
    if (promo.id === "pro") {
      var arrow = el("span", "ad-pro-arrow", "→");
      arrow.setAttribute("aria-hidden", "true");
      cta.appendChild(arrow);
    }
    body.appendChild(cta);
    b.appendChild(body);
    b.addEventListener("click", function () {
      track("ad_click", { slot: key, type: "house", id: promo.id });
      var fn = window[promo.action];
      if (typeof fn === "function") { try { fn(); } catch (e) {} }
    });
    mount(container, b, "house", promo.id);
    track("ad_impression", { slot: key, type: "house", id: promo.id });
  }

  function renderAdsense(container, key, unit) {
    var client = CFG.adsense.client;
    var wrap = el("span", "ad-unit ad-network");
    wrap.appendChild(flag(L(CFG.label) || "Sponsored"));
    var ins = document.createElement("ins");
    ins.className = "adsbygoogle";
    ins.style.display = "block";
    ins.setAttribute("data-ad-client", client);
    ins.setAttribute("data-ad-slot", unit);
    ins.setAttribute("data-ad-format", "auto");
    ins.setAttribute("data-full-width-responsive", "true");
    wrap.appendChild(ins);
    mount(container, wrap, "network", unit);
    ensureAdsense(function (ok) {
      // The grid or the listing modal may have been redrawn while the AdSense
      // script was loading. Asking AdSense to fill a slot that is no longer
      // in the page makes its script throw "no_div".
      if (!ins.isConnected) return;
      if (!ok) { renderHouse(container, key, pickHouse()); return; }
      try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) {}
      // Google may say "unfilled" late, and leave an empty frame inside: close the box whenever it does
      if (window.MutationObserver) new MutationObserver(function (m, obs) {
        if (ins.getAttribute("data-ad-status") === "unfilled") { obs.disconnect(); if (ins.isConnected) extraOrCollapse(container, key); }
      }).observe(ins, { attributes: true, attributeFilter: ["data-ad-status"] });
      // no ad from AdSense (e.g. site not approved yet): remove the box, never leave an empty "Sponsored" frame.
      // The unit keeps a ~90px height even when empty, so test the status and the ad iframe, not the size.
      setTimeout(function () {
        if (!ins.isConnected) return;
        var status = ins.getAttribute("data-ad-status");
        if (status === "unfilled" || (status !== "filled" && !ins.querySelector("iframe"))) {
          extraOrCollapse(container, key);
        } else {
          wrap.classList.add("ad-on");
          track("ad_impression", { slot: key, type: "network" });
        }
      }, 4000);
    });
  }

  // Google left this space empty: use a sealed Adsterra ad (monetag.js) when the visitor may see one.
  function extraOrCollapse(container, key) {
    // the sticky bar is too small for it: it would cover the page
    var frame = key !== "sticky-bottom" && window.bstExtraAd && window.bstExtraAd();
    if (!frame) {
      collapse(container);
      container.setAttribute("data-ad-spare", key); // filled later if the visitor is allowed after this moment
      return;
    }
    container.removeAttribute("data-ad-spare");
    var wrap = el("div", "ad-unit ad-network ad-on ad-extra");
    wrap.appendChild(flag(L(CFG.label) || "Sponsored"));
    wrap.appendChild(frame);
    mount(container, wrap, "extra");
    track("ad_impression", { slot: key, type: "extra" });
  }
  window.addEventListener("bst:extra-ads", function () {
    document.querySelectorAll("[data-ad-spare]").forEach(function (n) { extraOrCollapse(n, n.getAttribute("data-ad-spare")); });
  });

  // ---- container plumbing --------------------------------------
  function stickyDismissed() {
    try { return sessionStorage.getItem("bst_sticky_x") === "1"; } catch (e) { return false; }
  }

  function mount(container, node, type, id) {
    container.innerHTML = "";
    container.appendChild(node);
    container.classList.add("ad-managed");
    container.setAttribute("data-ad-state", "filled");
    container.setAttribute("data-ad-kind", type);
    if (id) container.setAttribute("data-ad-fill", id);
    container.hidden = false;
    if (normKey(container) === "sticky-bottom") {
      var x = el("button", "ad-x");
      x.type = "button";
      x.setAttribute("aria-label", "Close");
      x.textContent = "×";
      x.addEventListener("click", function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        if (container.__stickyTimer) clearTimeout(container.__stickyTimer);
        try { sessionStorage.setItem("bst_sticky_x", "1"); } catch (e) {}
        collapse(container);
      });
      container.appendChild(x);
      // never leave the sticky banner up forever: auto-hide it after 15s.
      // this does not mark it dismissed for the session, so it may reappear
      // on a later view scan — but each appearance is capped at 15s.
      if (container.__stickyTimer) clearTimeout(container.__stickyTimer);
      container.__stickyTimer = setTimeout(function () {
        collapse(container);
      }, 15000);
    }
  }
  function collapse(container) {
    container.innerHTML = "";
    container.setAttribute("data-ad-state", "empty");
    container.hidden = true;
  }

  function fill(container) {
    if (container.getAttribute("data-ad-state") === "filled") return;
    var key = normKey(container);
    if (!key || (NATIVE_ADS && key === "listing-detail")) { collapse(container); return; }
    if (key === "sticky-bottom") {
      if (stickyDismissed()) { collapse(container); return; }
      // don't stack the sticky banner under the consent notice; give the
      // consent script a moment to put its banner up on first pass
      if (document.getElementById("bst-consent")) {
        container.setAttribute("data-ad-state", "pending");
        return;
      }
      if (!container.__stickyWaited) {
        container.__stickyWaited = true;
        container.setAttribute("data-ad-state", "pending");
        setTimeout(function () { container.removeAttribute("data-ad-state"); fill(container); }, 3000);
        return;
      }
    }

    if (key === "rail-feed") { fillRailCard(container); return; }
    var c = pickCampaign(key, container);
    if (c) { renderCampaign(container, key, c); return; }
    if (DIRECT_ONLY) { collapse(container); return; }

    var unit = !NATIVE_ADS && CFG.adsense && CFG.adsense.client &&
               CFG.adsense.slots && CFG.adsense.slots[key];
    if (unit) { renderAdsense(container, key, unit); return; }

    if (CFG.house && CFG.house.enabled) { renderHouse(container, key, pickHouse()); return; }

    collapse(container);
  }

  // ---- discovery + lazy load ---------------------------------
  var io = null;
  function observer() {
    if (io) return io;
    var margin = (CFG && CFG.lazyMargin) || 320;
    io = ("IntersectionObserver" in window)
      ? new IntersectionObserver(function (entries) {
          entries.forEach(function (en) {
            if (en.isIntersecting) { io.unobserve(en.target); fill(en.target); }
          });
        }, { rootMargin: margin + "px 0px" })
      : { observe: fill, unobserve: function () {} };
    return io;
  }

  function nearViewport(node) {
    var r = node.getBoundingClientRect();
    var m = ((CFG && CFG.lazyMargin) || 320);
    var vh = window.innerHeight || document.documentElement.clientHeight;
    if (r.width === 0 && r.height === 0 && node.offsetParent === null) return false; // display:none
    return r.top < vh + m && r.bottom > -m;
  }

  function scan(root, eager) {
    (root || document).querySelectorAll(
      "[data-ad-placement], [data-admob-placement]"
    ).forEach(function (node) {
      if (node.getAttribute("data-ad-state")) return;
      node.setAttribute("data-ad-state", "pending");
      node.innerHTML = "";          // drop any static placeholder markup;
                                    // an empty slot collapses to ~0px until filled,
                                    // but keeps a box so IntersectionObserver can see it
      // Fill straight away if requested (modal content) or already on/near
      // screen; otherwise lazy-load when it scrolls close.
      if (eager || nearViewport(node)) { fill(node); return; }
      observer().observe(node);
    });
  }

  // Re-scan app-managed containers when their contents re-render
  // (the results grid on every filter change, the listing modal on open).
  function watchContainers() {
    if (!("MutationObserver" in window)) return;
    ["grid", "detailBody"].forEach(function (id) {
      var host = document.getElementById(id);
      if (!host) return;
      var timer = null;
      var eager = id === "detailBody"; // modal content: fill on open, don't wait for a scroll
      new MutationObserver(function () {
        clearTimeout(timer);
        timer = setTimeout(function () { scan(host, eager); }, 200);
      }).observe(host, { childList: true, subtree: eager });
    });
  }

  // Language toggle → re-render campaign/house copy (not network units).
  function watchLang() {
    document.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest(".lang button");
      if (!b) return;
      setTimeout(function () {
        slotOrdinal = 0;
        fillRails();
        document.querySelectorAll('[data-ad-kind="house"], [data-ad-kind="campaign"]').forEach(function (n) {
          n.removeAttribute("data-ad-state");
          n.removeAttribute("data-ad-kind");
          fill(n);
        });
      }, 60);
    }, true);
  }

  // Direct-sold campaigns managed from the admin panel (Supabase
  // ad_campaigns table) — merged on top of anything in ads-config.js.
  // Fetched async so it never delays the first paint of an ad slot;
  // once loaded, house-filled slots are re-evaluated in case a
  // campaign now outranks them.
  function loadDbCampaigns() {
    if (!(window.SB && SB.enabled() && SB.fetchAdCampaigns)) return Promise.resolve();
    return SB.fetchAdCampaigns().then(function (rows) {
      if (!Array.isArray(rows) || !rows.length) return;
      var mapped = rows.filter(function (r) { return r.active !== false; }).map(function (r) {
        return {
          id: r.id, placements: r.placements || [], weight: r.weight == null ? 1 : r.weight,
          start: r.start_date, end: r.end_date, sponsor: r.sponsor, url: r.url, website: r.website, image: r.image,
          alt: { fr: r.alt_fr, en: r.alt_en },
          headline: { fr: r.headline_fr, en: r.headline_en },
          text: { fr: r.text_fr, en: r.text_en },
          cta: { fr: r.cta_fr, en: r.cta_en }
        };
      });
      if (!mapped.length) return;
      CFG.campaigns = mapped.concat(CFG.campaigns || []);
      if (DIRECT_ONLY) return;
      document.querySelectorAll('[data-ad-kind="house"], [data-ad-kind="network"]').forEach(function (n) {
        if (n.getAttribute("data-ad-kind") === "network" && !pickCampaign(normKey(n), n)) return;
        n.removeAttribute("data-ad-state");
        n.removeAttribute("data-ad-kind");
      });
      slotOrdinal = 0;
      scan(document);
    }).catch(function () {});
  }

  // Desktop side columns (.ad-rail left/right, shown from 900px wide).
  // Both sides take turns through AdsConfig.rails.ads: left shows ad N, right ad N+1,
  // so the two sides never show the same ad. No ads -> the page's placeholder cards stay.
  // random start: each visit picks which ad shows first (and on which side)
  var railStep = Math.floor(Math.random() * 1000), railCardBase = railStep, railTimer = null;
  function railAds() {
    return ((CFG.rails && CFG.rails.ads) || []).filter(function (c) {
      return c && safeHttpUrl(c.url) && safeImageSrc(L(c.image));
    });
  }
  // Phones (no side columns): the same side ads as a card in the listings, one ad per card.
  function fillRailCard(box) {
    var ads = railAds();
    if (!ads.length || getComputedStyle(box).display === "none") { collapse(box); return; }
    // railCardBase, not railStep: the side-column timer keeps moving railStep, which made both cards pick the same ad
    var c = ads[(railCardBase + (+box.getAttribute("data-rail-index") || 0)) % ads.length];
    var ratio = String(c.aspect || "258 / 620").split("/");
    var h = Math.min(520, Math.round(window.innerHeight * 0.7));
    var a = railLink(c, "feed");
    a.style.height = h + "px";
    a.style.width = Math.min(box.clientWidth || 320, Math.round(h * ratio[0] / ratio[1])) + "px";
    box.replaceChildren(a);
    var site = siteLink(c, "rail-feed");
    if (site) box.appendChild(site);
    box.setAttribute("data-ad-state", "filled");
    track("ad_impression", { slot: "rail-feed", type: "campaign", id: c.id });
  }
  function fillRails() {
    var ads = railAds();
    if (!ads.length) return;
    var base = (CFG.rails && CFG.rails.rotateSeconds) || 8, wait = base;
    ["left", "right"].forEach(function (side, i) {
      var box = document.querySelector(".ad-rail." + side);
      // hidden on phones/narrow screens: don't download side-ad pictures or videos there
      if (!box || i >= ads.length || getComputedStyle(box).display === "none") return;
      var c = ads[(railStep + i) % ads.length];
      wait = Math.max(wait, c.seconds || base);
      var ad = railLink(c, side), site = siteLink(c, "rail-" + side);
      box.replaceChildren(ad);
      if (site) box.appendChild(site);
      // aspect: the ad takes the picture's shape (still capped by the screen height in CSS)
      ad.style.aspectRatio = c.aspect || "";
      box.style.height = c.aspect ? "auto" : "";
      box.style.minHeight = c.aspect ? "0" : "";
      box.classList.add("ad-rail-filled");
    });
    if (ads.length > 1) {   // two ads: they swap sides
      clearTimeout(railTimer);
      railTimer = setTimeout(function next() {
        // wait while the tab is hidden or the visitor is pointing at a side ad
        if (document.hidden || document.querySelector(".ad-rail:hover")) { railTimer = setTimeout(next, 2000); return; }
        railStep++;
        fillRails();
      }, wait * 1000);
    }
  }
  function railLink(c, side) {
      var a = el("a", "ad-rail-link");
      var href = safeHttpUrl(c.url), src = safeImageSrc(L(c.image));
      a.href = href;
      a.target = "_blank";
      a.rel = "sponsored noopener nofollow";
      a.appendChild(el("span", "ad-rail-label", lang() === "fr" ? "Pub" : "Ad"));
      var video = safeImageSrc(c.video);
      var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
      var img = el(video ? "video" : "img");
      if (video) {
        // muted autoplay is the only kind browsers allow; image = poster shown until it plays
        img.muted = true;
        img.loop = true;
        img.playsInline = true;
        img.autoplay = !reduce;
        img.poster = src;
        img.src = video;
        img.setAttribute("aria-label", L(c.alt) || c.sponsor || "");
      } else {
        img.src = src;
        img.alt = L(c.alt) || c.sponsor || "";
      }
      // same look as the page's placeholder card: picture fills the box, title + one line at the bottom
      var frame = el("span", "ad-rail-media");
      if (c.imagePosition) img.style.objectPosition = c.imagePosition;
      // fit "contain": whole flyer shown, black bars blend with dark flyers
      if (c.fit === "contain") { img.style.objectFit = "contain"; frame.style.background = "#0b0b0b"; }
      frame.appendChild(img);
      a.appendChild(frame);
      var words = el("span", "ad-rail-words");
      if (L(c.headline)) words.appendChild(el("b", "", L(c.headline)));
      if (L(c.text)) words.appendChild(el("span", "", L(c.text)));
      if (words.firstChild) a.appendChild(words);
      else a.classList.add("ad-rail-plain");   // picture carries its own text: no dark fade over it
      a.addEventListener("click", function () { track("ad_click", { slot: "rail-" + side, type: "campaign", id: c.id }); });
      return a;
  }

  // ---- boot ---------------------------------------------------
  function boot() {
    if (OFF) {
      document.querySelectorAll("[data-ad-placement], [data-admob-placement]").forEach(collapse);
      return;
    }
    if (DIRECT_ONLY) {
      injectCSS();
      fillRails();
      loadDbCampaigns().then(function () { scan(document, true); });
      return;
    }
    ensureGA();
    window.addEventListener("bst:consent", function (e) {
      // load analytics once consent is granted
      if (e.detail && e.detail.state === "granted") ensureGA();
      // the consent notice is gone now — let the sticky banner fill
      var sticky = document.querySelector('[data-admob-placement="sticky-bottom"]');
      if (sticky && sticky.getAttribute("data-ad-state") !== "filled") {
        sticky.removeAttribute("data-ad-state");
        scan(document);
      }
      // Flip the NPA flag on consent change so future ad requests use the
      // personalized path. adsbygoogle.push accepts a per-request override.
      if (window.adsbygoogle) {
        window.adsbygoogle.requestNonPersonalizedAds = (e.detail && e.detail.state === "granted") ? 0 : 1;
      }
    });
    if (!NATIVE_ADS && CFG.adsense && CFG.adsense.client && CFG.adsense.pageLevel) ensureAdsense();
    injectCSS();
    fillRails();
    scan(document);
    loadDbCampaigns();
    watchContainers();
    watchLang();
    watchStickyOverlap();
  }

  // The fixed sticky-bottom banner and the in-flow content-1 band are both
  // ~412px wide at the same left offset on mobile, so whenever content-1's
  // natural scroll position happens to land in the bottom safe zone the
  // sticky banner is anchored to, the two visually stack on top of each
  // other. Rather than guess a fixed height/scroll offset that would only
  // hold for today's content, yield the fixed banner out of the way for as
  // long as content-1 is actually on screen.
  function watchStickyOverlap() {
    if (!("IntersectionObserver" in window)) return;
    var sticky = document.querySelector('[data-admob-placement="sticky-bottom"]');
    var content1 = document.querySelector('[data-ad-placement="content-1"]');
    if (!sticky || !content1) return;
    new IntersectionObserver(function (entries) {
      sticky.classList.toggle("ad-yield", !!(entries[0] && entries[0].isIntersecting));
    }, { threshold: 0.01 }).observe(content1);
  }

  window.Ads = {
    refresh: function () { slotOrdinal = 0; scan(document); },
    config: function () { return CFG; },
    track: track
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

  // ---- styling (kept with the logic to minimise HTML churn) --
  function injectCSS() {
    if (document.getElementById("ads-css")) return;
    var s = document.createElement("style");
    s.id = "ads-css";
    s.textContent = [
      ".ad-managed{border:0!important;background:none!important;padding:0!important;}",
      /* side columns: as tall as the screen below the sticky header (top:118px) */
      /* side columns: same tall box as the page's placeholder cards, the ad fills it edge to edge */
      ".ad-rail.ad-rail-filled{width:100%;max-width:280px;height:min(620px,calc(100vh - 136px));min-height:420px;max-height:calc(100vh - 136px);background:#132a2e;}",
      ".ad-site{display:flex;align-items:center;justify-content:center;flex:none;min-height:44px;padding:8px 12px;border-radius:999px;background:var(--sea-deep,#0a5a66);color:#fff;font-size:14px;font-weight:800;line-height:1.2;text-align:center;text-decoration:none;}",
      ".ad-site:focus-visible{outline:3px solid #F2B705;outline-offset:-3px;}",
      /* phones: on the same line as the main link, so the card stays compact */
      ".ad-reel-card{position:relative;}",
      ".ad-reel-card .ad-site{position:absolute;right:10px;bottom:5px;min-height:34px;padding:6px 14px;font-size:13px;}",
      ".ad-reel-text:has(+.ad-site) b{margin-top:8px;}",
      "@media(max-width:374px){.ad-reel-card .ad-site{position:static;margin:0 12px 10px;}.ad-reel-text:has(+.ad-site) b{margin-top:0;}}",
      ".ad-with-site>.ad-site{margin-top:8px;}",
      ".ad-rail .ad-site{border-radius:0;background:#F2B705;color:#0A1F3B;}",
      ".rail-feed .ad-site{align-self:stretch;}",
      ".ad-rail.ad-rail-filled{display:flex;flex-direction:column;}",
      "@media(max-width:899px){.ad-rail.ad-rail-filled{display:none;}}",
      ".ad-rail-link{position:relative;display:block;flex:1 1 auto;min-height:0;color:#fff;text-decoration:none;animation:ad-rail-in .5s ease;}",
      "@keyframes ad-rail-in{from{opacity:0}to{opacity:1}}",
      "@media(prefers-reduced-motion:reduce){.ad-rail-link{animation:none;}}",
      ".ad-rail-media{position:absolute;inset:0;overflow:hidden;}",
      /* picture or video covers the whole box (sides of a flyer may be cut; set imagePosition to choose what stays) */
      ".ad-rail-media>img,.ad-rail-media>video{width:100%;height:100%;object-fit:cover;display:block;}",
      ".ad-rail-media::after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(19,42,46,.1) 55%,rgba(19,42,46,.88));}",
      ".ad-rail-plain .ad-rail-media::after{display:none;}",
      
      ".ad-rail-plain .ad-rail-label{top:6px;left:6px;}",
      ".ad-rail-label{position:absolute;top:16px;left:16px;z-index:1;background:rgba(255,255,255,.92);color:#132a2e;border:1.5px solid rgba(19,42,46,.15);border-radius:6px;padding:3px 6px;font-size:10px;font-weight:900;}",
      ".ad-rail-words{position:absolute;left:clamp(10px,6cqw,16px);right:clamp(10px,6cqw,16px);bottom:16px;z-index:1;display:flex;flex-direction:column;gap:4px;}",
      ".ad-rail.ad-rail-filled{container-type:inline-size;}",
      ".ad-rail-words b{overflow-wrap:anywhere;font-family:'Space Grotesk',sans-serif;font-size:clamp(14px,9cqw,22px);line-height:1.05;text-wrap:balance;}",
      "@container(max-width:110px){.ad-rail-words b{font-size:12px;}}",
      ".ad-rail-words span{font-size:clamp(11px,6cqw,13px);line-height:1.35;font-weight:700;}",
      '.ad-managed[data-ad-state="filled"]{margin-block:10px;}',
      /* pending: keep a (0px) box so lazy-load can observe it, but show nothing */
      '[data-ad-state="pending"]{border:0!important;background:none!important;padding:0!important;min-height:0!important;}',
      '[data-ad-state="pending"] *{display:none!important;}',
      '[data-ad-state="empty"]{display:none!important;}',
      ".ad-unit{position:relative;display:flex;flex-direction:column;gap:6px;",
      "  width:100%;text-align:left;border:1.5px solid rgba(19,42,46,.18);border-radius:14px;",
      "  background:var(--white,#fff);padding:14px 16px;color:var(--ink,#132a2e);",
      "  font:inherit;cursor:pointer;overflow:hidden;text-decoration:none;}",
      ".ad-unit:hover{border-color:var(--sea,#0a7d8c);}",
      ".ad-flag{align-self:flex-start;font-size:9px;font-weight:900;letter-spacing:.08em;",
      "  text-transform:uppercase;color:var(--mute,#5b6b6e);border:1px solid rgba(19,42,46,.2);",
      "  border-radius:5px;padding:2px 5px;background:rgba(19,42,46,.03);}",
      ".ad-flag-house{color:var(--sea,#0a7d8c);border-color:var(--sea,#0a7d8c);}",
      /* house promos (Boost/Pro/Post): warmer, brighter card so they stand
         out from the plain white network/campaign ad units around them. */
      ".ad-house{background:linear-gradient(135deg,#FFF8E1 0%,#FFFFFF 60%);",
      "  border-color:rgba(242,183,5,.55);",
      "  box-shadow:0 0 0 1px rgba(242,183,5,.12),0 6px 20px rgba(242,183,5,.18);}",
      ".ad-house:hover{border-color:var(--sun,#F2B705);",
      "  box-shadow:0 0 0 1px rgba(242,183,5,.25),0 8px 26px rgba(242,183,5,.3);}",
      ".ad-house .ad-cta{color:#B8860B;}",
      /* A short welcome moment, then rest: no continuous motion while reading. */
      ".ad-house-pro{isolation:isolate;border-color:#dbbc65;background:linear-gradient(115deg,#fff2cd,#fffdf8 58%,#e7f4ef);box-shadow:0 0 0 1px #f2b70520,0 8px 28px #b48a1926;}",
      ".ad-house-pro::before{content:'';position:absolute;inset:-40% -15%;pointer-events:none;z-index:-1;background:linear-gradient(110deg,transparent 35%,#ffe49a66 44%,#ffffffed 50%,#fff3c566 56%,transparent 65%);transform:translateX(-120%);animation:ad-pro-light 1.7s .2s 2 ease-out both;}",
      ".ad-house-pro::after{content:'';position:absolute;right:-35px;top:-60px;width:200px;height:200px;pointer-events:none;z-index:-2;border-radius:50%;background:radial-gradient(circle,#e7c66f66,transparent 68%);animation:ad-pro-halo 1.2s .2s 3 ease-in-out;}",
      ".ad-house-pro .ad-body{padding-right:32px;}.ad-house-pro .ad-flag{margin-right:32px;}",
      ".ad-pro-effects{position:absolute;inset:0;pointer-events:none;overflow:hidden;border-radius:inherit;}",
      ".ad-pro-spark{position:absolute;right:18px;top:20%;font-size:20px;line-height:1;color:#b58829;opacity:.65;animation:ad-pro-spark 1.1s .2s 3 ease-in-out both;}",
      ".ad-pro-spark:nth-child(2){right:42px;top:58%;font-size:11px;animation-delay:.45s;color:var(--sea,#0a7d8c);}",
      ".ad-pro-spark:nth-child(3){right:12px;top:78%;font-size:9px;animation-delay:.65s;}",
      ".ad-house-pro .ad-head,.ad-house-pro .ad-text,.ad-house-pro .ad-cta{animation:ad-pro-arrive .65s ease-out both;}",
      ".ad-house-pro .ad-text{animation-delay:.12s;}.ad-house-pro .ad-cta{animation-delay:.24s;}",
      ".ad-house-pro .ad-flag{animation:ad-pro-glow 1.2s .3s 3 ease-in-out;}",
      ".ad-pro-arrow{display:inline-block;margin-left:4px;animation:ad-pro-arrow .9s .8s 3 ease-in-out;transition:transform .2s;}",
      ".ad-house-pro:hover .ad-pro-arrow{transform:translateX(4px);}",
      ".ad-house-pro:focus-visible{outline:3px solid var(--sea,#0a7d8c);outline-offset:3px;}",
      "@keyframes ad-pro-light{to{transform:translateX(120%);}}",
      "@keyframes ad-pro-halo{50%{transform:scale(1.25);opacity:.55;}}",
      "@keyframes ad-pro-spark{0%,100%{transform:translateY(0) scale(.8);opacity:.45;}50%{transform:translateY(-5px) scale(1.15);opacity:1;}}",
      "@keyframes ad-pro-arrive{from{opacity:0;transform:translateY(7px);}to{opacity:1;transform:translateY(0);}}",
      "@keyframes ad-pro-glow{50%{box-shadow:0 0 0 5px rgba(10,125,140,.1);}}",
      "@keyframes ad-pro-arrow{50%{transform:translateX(4px);}}",
      "@media(prefers-reduced-motion:reduce){.ad-house-pro::before,.ad-house-pro::after,.ad-house-pro .ad-head,.ad-house-pro .ad-text,.ad-house-pro .ad-cta,.ad-house-pro .ad-flag,.ad-house-pro .ad-pro-arrow,.ad-house-pro .ad-pro-spark{animation:none;transition:none;}.ad-house-pro:hover .ad-pro-arrow{transform:none;}}",
      ".ad-media{width:100%;max-height:140px;object-fit:cover;border-radius:9px;display:block;}",
      ".ad-campaign.ad-portrait .ad-media{max-height:360px;object-fit:contain;}",
      ".feed-ad .ad-campaign .ad-media,.mobile-top-ad .ad-campaign .ad-media{height:auto;max-height:none;object-fit:contain;}",
      ".ad-body{display:flex;flex-direction:column;gap:3px;}",
      ".ad-head{font-family:'Space Grotesk',sans-serif;font-size:16px;line-height:1.15;}",
      ".ad-text{font-size:12.5px;line-height:1.35;color:var(--mute,#5b6b6e);font-weight:600;}",
      ".ad-cta{margin-top:4px;font-size:12.5px;font-weight:900;color:var(--sea-deep,#0a5a66);}",
      ".ad-sponsor{font-size:10.5px;font-weight:700;color:var(--mute,#5b6b6e);}",
      ".ad-website{font-size:13px;font-weight:700;line-height:1.4;color:var(--sea-deep,#0a5a66);text-decoration:underline;text-underline-offset:2px;overflow-wrap:anywhere;}",
      ".ad-download-note{max-width:720px;margin:10px auto 0;font-size:13px;line-height:1.5;color:var(--ink,#102a2f);text-align:left;}",
      ".ad-download-link{color:var(--sea-deep,#0a5a66);font-weight:700;text-decoration:underline;text-underline-offset:2px;}",
      ".ad-network{padding:8px;}",
      ".ad-network .adsbygoogle{min-height:90px;}",
      ".ad-managed .ad-unit.ad-extra{display:block;min-height:0;padding:8px;}.ad-extra .ad-flag{position:static!important;display:inline-block;margin-bottom:6px;}",
      /* no frame or "Sponsored" label until Google actually sends an ad (the unit itself stays in place) */
      ".ad-network:not(.ad-on){border-color:transparent!important;background:none!important;box-shadow:none!important;}",
      ".ad-network:not(.ad-on)>.ad-flag{visibility:hidden;}",
      /* the sticky phone bar floats over the page: keep it invisible until Google's ad actually arrives */
      ".mobile-sticky-ad:has(.ad-network:not(.ad-on)){visibility:hidden;pointer-events:none;}",
      /* in-grid card: span the full row of the results grid */
      ".feed-ad{grid-column:1/-1;}",
      ".rail-feed[data-ad-state=filled]{display:flex;flex-direction:column;align-items:center;gap:12px;padding:12px;border-radius:14px;background:#0A1F3B;}",
      ".rail-feed .ad-rail-link{border-radius:10px;overflow:hidden;container-type:inline-size;max-width:100%;}",
      "@media(min-width:900px){.rail-feed{display:none!important;}}",
      /* dismissible sticky bottom banner */
      ".ad-x{position:absolute;top:-9px;right:-9px;width:22px;height:22px;border-radius:50%;",
      "  background:#132a2e;color:#fff;border:2px solid #fff;font-size:13px;line-height:1;",
      "  display:flex;align-items:center;justify-content:center;cursor:pointer;z-index:2;padding:0;}",
      ".mobile-sticky-ad{transition:transform .2s ease,opacity .2s ease;}",
      ".mobile-sticky-ad.ad-yield{transform:translateY(160%);opacity:0;pointer-events:none;}",
      ".mobile-sticky-ad .ad-unit{flex-direction:row;align-items:center;gap:12px;padding:10px 12px;}",
      ".mobile-sticky-ad .ad-flag{position:absolute;left:10px;top:-8px;background:#fff;}",
      ".mobile-sticky-ad .ad-media{width:56px;height:56px;max-height:none;flex:none;}",
      ".mobile-sticky-ad .ad-cta{margin-top:0;}",
      /* mid-content band (home): constrain width, add breathing room */
      '.content-ad[data-ad-state="filled"]{box-sizing:border-box;width:100%;max-width:1320px;margin:18px auto;padding:0 24px;}',
      /* listing-detail slot inside the modal */
      '.listing-detail-ad[data-ad-state="filled"]{margin-top:16px;}',
      /* desktop leaderboard + content band: horizontal layout */
      "@media(min-width:901px){",
      "  .desktop-leaderboard-ad .ad-unit,.content-ad .ad-unit{flex-direction:row;align-items:center;gap:18px;min-height:120px;padding:16px 20px;}",
      "  .desktop-leaderboard-ad .ad-media,.content-ad .ad-media{width:220px;height:104px;max-height:none;flex:none;}",
      "  .desktop-leaderboard-ad .ad-flag,.content-ad .ad-flag{position:absolute;right:12px;top:12px;}",
      "  .desktop-leaderboard-ad .ad-head,.content-ad .ad-head{font-size:20px;}",
      "  .desktop-leaderboard-ad .ad-body,.content-ad .ad-body{flex:1;}",
      "}",
      ".content-ad .ad-unit.ad-flyer-campaign{flex-direction:column;align-items:center;gap:8px;animation:ad-flyer-arrive .55s ease-out both;}",
      ".content-ad .ad-flyer-campaign .ad-flag{position:static;align-self:flex-start;}",
      ".ad-flyers{display:grid;width:100%;max-width:600px;}",
      ".ad-reel-card{max-width:360px;margin-inline:auto;overflow:hidden;border:1.5px solid rgba(19,42,46,.18);border-radius:14px;background:var(--white,#fff);}",
      ".ad-reel-link{display:block;}",
      ".ad-reel-frame{position:relative;}",
      ".ad-reel-play{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:64px;height:64px;padding:0 0 0 5px;border:0;border-radius:50%;background:rgba(19,42,46,.8);color:#fff;font-size:26px;cursor:pointer;}",
      ".ad-reel-play[hidden]{display:none;}",
      ".ad-reel{display:block;position:relative;width:100%;aspect-ratio:4/3;overflow:hidden;background:#132a2e;}",
      ".ad-slide{position:absolute;inset:0;overflow:hidden;transform:translateX(-100%);visibility:hidden;}",
      ".ad-slide>*{position:absolute;inset:0;width:100%;height:100%;}",
      ".ad-slide-bg{object-fit:cover;filter:blur(16px) brightness(.7);transform:scale(1.15);}",
      ".ad-slide-media{object-fit:contain;}",
      ".ad-slide.ad-reel-current{transform:none;visibility:visible;transition:transform .5s ease;}",
      ".ad-slide.ad-reel-leaving{transform:translateX(100%);visibility:visible;transition:transform .5s ease;}",
      "@media(prefers-reduced-motion:reduce){.ad-slide{transition:none!important;}}",
      ".ad-reel-bar{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;min-height:36px;padding:3px 10px 0;}",
      ".ad-reel-bar .ad-flag{justify-self:start;position:static;}", /* not the corner pin of the desktop content band */
      ".ad-reel-nav{grid-column:2;display:flex;}",
      ".ad-reel-nav button{display:grid;place-items:center;width:28px;height:30px;padding:0;border:0;background:none;color:var(--ink,#132a2e);cursor:pointer;}",
      ".ad-reel-nav button::before{content:'';width:8px;height:8px;border-radius:50%;background:rgba(19,42,46,.25);}",
      ".ad-reel-nav button.ad-video-dot::before{width:0;height:0;border-radius:0;background:none;border-left:9px solid rgba(19,42,46,.35);border-block:5px solid transparent;}",
      ".ad-reel-nav button[aria-pressed=true]::before{background:var(--ink,#132a2e);transform:scale(1.25);}",
      ".ad-reel-nav button.ad-video-dot[aria-pressed=true]::before{background:none;border-left-color:var(--ink,#132a2e);}",
      ".ad-reel-nav button.ad-held::before{content:'❚❚';width:auto;height:auto;border:0;background:none;font-size:9px;transform:none;}",
      ".ad-reel-sound{grid-column:3;justify-self:end;display:grid;place-items:center;width:32px;height:32px;padding:0;border:1px solid rgba(19,42,46,.2);border-radius:50%;background:var(--white,#fff);font-size:15px;cursor:pointer;}",
      ".ad-reel-sound[hidden]{display:none;}",
      ".ad-reel-text{display:flex;flex-direction:column;gap:2px;padding:4px 12px 11px;color:var(--ink,#132a2e);text-decoration:none;}",
      ".ad-reel-text strong{font-size:15px;line-height:1.25;}",
      ".ad-reel-text span{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;font-size:12px;line-height:1.35;color:var(--mute,#5b6b6e);}",
      ".ad-reel-text b{font-size:13px;color:var(--sea-deep,#0a5a66);}",
      /* wide screens: a full-width sponsor banner, slideshow left, text + button right (tall videos keep a narrow frame) */
      "@media(min-width:900px){",
      "  .ad-reel-card{max-width:900px;display:grid;grid-template-columns:minmax(0,480px) 1fr;grid-template-rows:auto 1fr auto;}",
      "  .ad-reel-card .ad-site{position:static;grid-column:2;justify-self:start;margin:0 26px 26px;min-height:44px;padding:8px 18px;font-size:15px;background:transparent;color:var(--sea-deep,#0a5a66);border:2px solid currentColor;}",
      "  .ad-reel-text:has(+.ad-site){padding-bottom:10px;}",
      "  .ad-reel-card.ad-reel-tall{max-width:640px;grid-template-columns:260px 1fr;}",
      "  .ad-reel-frame{grid-row:1/4;}",
      "  .ad-reel-bar{grid-column:2;align-self:start;padding:16px 18px 0;}",
      "  .ad-reel-text{grid-column:2;justify-content:center;gap:8px;padding:8px 26px 26px;}",
      "  .ad-reel-text strong{font-size:24px;}",
      "  .ad-reel-text span{-webkit-line-clamp:4;font-size:15px;}",
      "  .ad-reel-text b{align-self:start;margin-top:8px;padding:11px 18px;border-radius:999px;background:var(--sea-deep,#0a5a66);color:#fff;font-size:15px;}",
      "}",
      ".ad-flyers img{grid-area:1/1;display:block;width:100%;height:auto;border-radius:9px;}",
      ".ad-flyers img+img{opacity:0;animation:ad-flyer-switch 10s ease-in-out infinite;}",
      ".ad-flyer-campaign:focus-visible .ad-flyers img+img{animation-play-state:paused;}",
      "@media(hover:hover){.ad-flyer-campaign:hover .ad-flyers img+img{animation-play-state:paused;}}",
      "@media(prefers-reduced-motion:reduce){.content-ad .ad-unit.ad-flyer-campaign,.ad-flyers img+img{animation:none;}}",
      "@keyframes ad-flyer-arrive{from{opacity:0;transform:translateY(8px);}to{opacity:1;transform:translateY(0);}}",
      "@keyframes ad-flyer-switch{0%,47%,100%{opacity:0;}50%,97%{opacity:1;}}",
      /* Sponsor layout for ANY image or video shape: media keeps its proportions and never exceeds 440px,
         text gets a readable column (below the media; beside it for tall images on desktop). See ads/README.md. */
      ".ad-managed:not(.mobile-sticky-ad):not(.desktop-leaderboard-ad) .ad-unit.ad-campaign{display:flex;flex-direction:column;align-items:stretch;gap:10px;width:100%;max-width:720px;margin-inline:auto;}",
      ".ad-managed:not(.mobile-sticky-ad):not(.desktop-leaderboard-ad) .ad-unit.ad-campaign .ad-flag{position:static;align-self:flex-start;}",
      ".ad-managed:not(.mobile-sticky-ad):not(.desktop-leaderboard-ad) .ad-unit.ad-campaign .ad-media{width:auto;height:auto;max-width:100%;max-height:440px;align-self:center;object-fit:contain;}",
      ".ad-managed:not(.mobile-sticky-ad):not(.desktop-leaderboard-ad) .ad-unit.ad-campaign .ad-body{flex:none;}",
      ".ad-managed:not(.mobile-sticky-ad):not(.desktop-leaderboard-ad) .ad-unit.ad-campaign .ad-head{font-size:20px;line-height:1.25;}",
      ".ad-managed:not(.mobile-sticky-ad):not(.desktop-leaderboard-ad) .ad-unit.ad-campaign .ad-text{font-size:13px;line-height:1.5;}",
      "@media(min-width:901px){.ad-managed:not(.mobile-sticky-ad):not(.desktop-leaderboard-ad) .ad-unit.ad-campaign.ad-portrait{display:grid;grid-template-columns:minmax(0,300px) minmax(0,1fr);grid-template-rows:auto 1fr auto auto auto 1fr;column-gap:24px;row-gap:8px;}",
      ".ad-managed:not(.mobile-sticky-ad):not(.desktop-leaderboard-ad) .ad-unit.ad-campaign.ad-portrait .ad-flag{grid-column:1/-1;grid-row:1;justify-self:start;}",
      ".ad-managed:not(.mobile-sticky-ad):not(.desktop-leaderboard-ad) .ad-unit.ad-campaign.ad-portrait .ad-media{grid-column:1;grid-row:2/-1;justify-self:center;}",
      ".ad-managed:not(.mobile-sticky-ad):not(.desktop-leaderboard-ad) .ad-unit.ad-campaign.ad-portrait .ad-body{grid-column:2;grid-row:3;}",
      ".ad-managed:not(.mobile-sticky-ad):not(.desktop-leaderboard-ad) .ad-unit.ad-campaign.ad-portrait .ad-sponsor{grid-column:2;grid-row:4;}",
      ".ad-managed:not(.mobile-sticky-ad):not(.desktop-leaderboard-ad) .ad-unit.ad-campaign.ad-portrait .ad-website{grid-column:2;grid-row:5;}}"
    ].join("");
    document.head.appendChild(s);
  }
})();
