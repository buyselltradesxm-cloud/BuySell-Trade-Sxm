/* Full-screen sponsored popup, shown by the apps in their own window (see native-admob.js).
   Picks a random flyer from ads/popups/list.json (never the same one twice in a row),
   tells the app once the picture is ready, then counts the close button down. */
(function () {
  "use strict";
  var fr = /[?&]lang=fr\b/.test(location.search);
  var opts = (window.AdsConfig && window.AdsConfig.admob && window.AdsConfig.admob.sponsorPopup) || {};
  var seconds = Math.max(0, Math.min(15, Number(opts.countdownSeconds) || 5));

  function tellApp(what) {
    try {
      if (window.AndroidPopup) window.AndroidPopup[what]();
      else window.webkit.messageHandlers.sxmPopup.postMessage(what);
    } catch (e) {}
  }

  function show(ad) {
    var host = new URL(ad.url).hostname.replace(/^www\./, "");
    var image = document.getElementById("image");
    var visit = document.getElementById("visit");
    var close = document.getElementById("close");
    document.getElementById("tag").textContent = fr ? "Publicité" : "Sponsored";
    document.getElementById("flyer").href = ad.url;
    visit.href = ad.url;
    visit.textContent = fr ? "Visiter le site ›" : "Visit website ›";
    var small = document.createElement("small");
    small.textContent = host;
    visit.appendChild(small);
    image.alt = (fr ? "Publicité : " : "Sponsored: ") + host;
    // The app closes the popup once the sponsor's page opens in the browser.
    [visit, document.getElementById("flyer")].forEach(function (link) {
      link.addEventListener("click", function () { setTimeout(function () { tellApp("close"); }, 300); });
    });
    close.addEventListener("click", function () { tellApp("close"); });
    image.onerror = function () { tellApp("close"); };
    image.onload = function () {
      tellApp("shown");
      var left = seconds;
      (function tick() {
        if (left <= 0) {
          close.disabled = false;
          close.textContent = "✕";
          close.setAttribute("aria-label", fr ? "Fermer" : "Close");
          return;
        }
        close.textContent = String(left);
        close.setAttribute("aria-label", (fr ? "Fermer dans " : "Close in ") + left + (fr ? " secondes" : " seconds"));
        left -= 1;
        setTimeout(tick, 1000);
      })();
    };
    image.src = ad.image;
  }

  function start() {
    // A new list every 10 minutes at most, so a dropped flyer shows up without waiting for the CDN.
    fetch("/ads/popups/list.json?t=" + Math.floor(Date.now() / 600000), { cache: "no-cache" })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        var ads = (data && data.ads || []).filter(function (ad) {
          return ad && /^https:\/\//.test(ad.url) && /^\/ads\/popups\//.test(ad.image);
        });
        if (!ads.length) return tellApp("close");
        var last = "";
        try { last = localStorage.getItem("bst-popup-last") || ""; } catch (e) {}
        var choices = ads.length > 1 ? ads.filter(function (ad) { return ad.id !== last; }) : ads;
        var ad = choices[Math.floor(Math.random() * choices.length)];
        try { localStorage.setItem("bst-popup-last", ad.id); } catch (e) {}
        show(ad);
      })
      .catch(function () { tellApp("close"); });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
