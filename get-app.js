(function () {
  "use strict";
  var agent = navigator.userAgent;
  var platform = navigator.userAgentData?.platform || navigator.platform;
  var isAndroid = /Android/i.test(agent) || platform === "Android";
  // iPad Safari can identify itself as a Mac when requesting desktop sites.
  var isAppleMobile = /iPhone|iPad|iPod/i.test(agent) ||
    (/Mac/i.test(platform) && navigator.maxTouchPoints > 1);
  if (isAndroid || isAppleMobile) {
    document.querySelectorAll(isAndroid ? ".google-play" : ".app-store")
      .forEach(function (store) { store.classList.add("store-suggested"); });
  }
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.getElementById("promo").play().catch(function () {});
}());
