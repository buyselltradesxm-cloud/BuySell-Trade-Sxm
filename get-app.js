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
  var video = document.getElementById("promo");
  var button = document.getElementById("sound");
  // Browsers refuse sound before the visitor touches the page: then play muted until the first tap.
  function withSound(event) {
    if (event.type === "keydown" && event.key === "Tab") return;
    document.removeEventListener("click", withSound);
    document.removeEventListener("keydown", withSound);
    button.hidden = true;
    video.muted = false;
    video.currentTime = 0;
    if (event.target === video) event.preventDefault(); // or the same tap pauses it
    video.play().catch(function () {});
  }
  video.muted = false;
  video.play().catch(function () {
    video.muted = true;
    button.hidden = false;
    document.addEventListener("click", withSound);
    document.addEventListener("keydown", withSound);
    video.play().catch(function () {});
  });
}());
