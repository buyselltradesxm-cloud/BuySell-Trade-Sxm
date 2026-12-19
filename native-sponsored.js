(function () {
  "use strict";
  var params = new URLSearchParams(location.search);
  var root = document.documentElement;
  root.lang = params.get("lang") === "fr" ? "fr" : "en";
  root.dataset.adVisible = "false";
  var slot = document.getElementById("sponsored");
  var placement = params.get("placement");
  function reportHeight() {
    var bridge = window.webkit?.messageHandlers?.sponsoredHeight;
    var height = Math.ceil(slot.getBoundingClientRect().height);
    if (bridge) bridge.postMessage(height);
    else window.AndroidSponsored?.setHeight(height);
  }
  // "backup": Google had no banner, so the app shows one of our own sponsors (ads/popups/) as a small card.
  if (placement === "backup") {
    var fr = root.lang === "fr";
    fetch("/ads/popups/list.json?t=" + Math.floor(Date.now() / 600000), { cache: "no-cache" })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        var ads = (data && data.ads || []).filter(function (ad) {
          return ad && /^https:\/\//.test(ad.url) && /^\/ads\/popups\//.test(ad.image);
        });
        if (!ads.length) return;
        var ad = ads[Math.floor(Math.random() * ads.length)];
        var host = new URL(ad.url).hostname.replace(/^www\./, "");
        var card = document.createElement("a");
        card.className = "backup-card";
        card.href = ad.url;
        card.target = "_blank";
        card.rel = "noopener";
        var image = document.createElement("img");
        image.src = ad.image;
        image.alt = "";
        var words = document.createElement("span");
        words.className = "backup-words";
        var tag = document.createElement("small");
        tag.textContent = (fr ? "Sponsorisé · " : "Sponsored · ") + host;
        var title = document.createElement("strong");
        title.textContent = ad.title || host;
        var text = document.createElement("span");
        text.textContent = ad.text || (fr ? "Touchez pour en savoir plus" : "Tap to learn more");
        words.append(tag, title, text);
        var open = document.createElement("span");
        open.className = "backup-open";
        open.textContent = fr ? "Ouvrir ›" : "Open ›";
        card.append(image, words, open);
        card.setAttribute("aria-label", (fr ? "Publicité : " : "Sponsored: ") + (ad.title || host));
        slot.appendChild(card);
        reportHeight();
      })
      .catch(function () {});
    window.setSponsoredVisibility = function () {};
    return;
  }
  if (!["content-1", "feed", "restaurant"].includes(placement)) return;
  slot.className = placement === "feed" ? "feed-ad" : "content-ad";
  slot.setAttribute("data-ad-placement", placement);

  window.setSponsoredVisibility = function (visible) {
    window.__BST_AD_VISIBLE__ = visible === true;
    root.dataset.adVisible = String(window.__BST_AD_VISIBLE__);
    window.dispatchEvent(new Event("bst:native-ad-visibility"));
  };

  new ResizeObserver(reportHeight).observe(slot);
}());
