/* ============================================================
 *  ADS CONFIGURATION  —  Buy Sell Trade Sxm
 * ------------------------------------------------------------
 *  This is the ONLY file you edit to control advertising.
 *  It is safe to commit: it holds no secrets (an AdSense
 *  publisher id and slot ids are public by design).
 *
 *  Priority per ad slot, decided at render time by ads.js:
 *    1. A live DIRECT-SOLD campaign  (see `campaigns` below)
 *    2. Google AdSense               (if `adsense.client` is set)
 *    3. A HOUSE promo                (your own Boost / Pro / Post CTA)
 *    4. Nothing — the slot collapses
 *
 *  Slot keys used across the site:
 *    "desktop-leaderboard"  big banner, top of page, desktop only
 *    "content-1"            band between the featured board and the grid (all sizes)
 *    "content-2"            box after the 2nd listing in the results grid (all sizes)
 *    "content-3"            band under the grid, before the mobile nav (all sizes)
 *    "home-top"             mobile banner in the home flow
 *    "feed"                 in-grid card, repeats down the results grid (all sizes)
 *    "listing-detail"       inside the listing detail view (highest dwell time)
 *    "inbox"                in the messages modal, shown only when no thread is selected
 *    "sticky-bottom"        dismissible mobile banner above the tab bar
 * ============================================================ */
window.AdsConfig = {

  /* ---- master switch ---------------------------------------
   * false = no network ads and no house promos anywhere.
   * You can also disable per visit with ?noads=1 in the URL. */
  enabled: true,

  /* ---- Google AdSense ------------------------------------- */
  adsense: {
    /* ads.js enforces non-personalized requests for every Google unit.
     * Before activation, configure Google's consent/privacy messaging.
     * Non-personalized does not mean cookie-free. */
    /* Your publisher id. Setting this loads the AdSense script
     * site-wide. It is set now so Google's reviewer can crawl the
     * live tag; individual slots still show a house promo until you
     * paste their ad-unit ids below (nothing serves before approval). */
    client: "ca-pub-7816106453580174",

    /* One ad-unit id per slot (the 10-digit number from the
     * AdSense unit you create). Leave "" to fall back to a
     * house promo for that slot even when `client` is set. */
    slots: {
      "desktop-leaderboard": "5151891881",   // top band, desktop
      "content-1": "9916686290",             // between featured board and the grid (desktop + mobile)
      "content-2": "6536666291",             // after the 2nd listing in the grid (desktop + mobile)
      "content-3": "6189315386",             // under the grid, before the mobile nav (BST content-3)
      "home-top": "8398011482",              // mobile banner in the home flow
      "feed": "3399826517",                  // repeats inside the results grid (desktop + mobile)
      "listing-detail": "6995456596",        // inside the listing detail view (high dwell)
      "inbox": "2250070370",                 // messages modal empty state (BST inbox)
      "sticky-bottom": "2086744840"          // dismissible mobile banner above the tab bar
    },

    /* Auto ads. true = also let Google auto-place extra units and a
     * between-pages vignette, on top of the fixed slots above. The real
     * on/off + per-format control lives in the AdSense dashboard
     * (Ads > By site > Auto ads) — turn the vignette down there if it
     * feels heavy once ads are serving. */
    pageLevel: true
  },

  /* ---- AdMob (native app only) -----------------------------
   * Only used inside the packaged Android/iOS app (native-admob.js).
   * The web/PWA never reads this — it keeps using `adsense` above.
   * AdMob requires one ad unit per platform, and the App ID also has
   * to be pasted into the native project (a JS value here can't
   * change it — it's read before the page loads):
   *   Android → android/app/src/main/res/values/strings.xml  (admob_app_id)
   *   iOS     → ios/App/App/Info.plist  (GADApplicationIdentifier)
   *
   * Production App IDs and Banner units are configured in the native projects and below.
   * Keep testing disabled in production; use Google sample units only in a dedicated
   * test build. Sync and rebuild native targets after changes. */
  admob: {
    // Both native apps have production App IDs and banner units in AdMob.
    testing: false,
    banner: {
      android: "ca-app-pub-7816106453580174/5881780931", // "SXM Android Banner"
      // iOS app 1.0.20+ reads this id for its native banners, so a stuck unit can be swapped without a build.
      // 9133808428 ("SXM iOS Banner") got "No ad to show" for days; 5624573094 is "SXM iOS Banner 2" (2026-11-27).
      ios: "ca-app-pub-7816106453580174/5624573094"       // SXM iOS Banner 2
    },

    /* Interstitial (full-screen video / image) ad unit.
     * Shown at NATURAL TRANSITION POINTS only — never during active
     * browsing. See native-admob.js for the triggers (closing a listing
     * detail, after posting, etc.) and the 3-minute cooldown.
     *
     * Production interstitial units are configured in AdMob for both platforms. */
    interstitial: {
      android: "ca-app-pub-7816106453580174/8561114276", // SXM Android Interstitial
      ios: "ca-app-pub-7816106453580174/9429125770" // SXM iOS Interstitial
    },

    /* App open ad: Google's own format for the launch / resume moment, the only
     * one allowed to cover the app at that point (an interstitial there breaks
     * AdMob policy). Shown on a cold start after appOpenMinLoadMs, and when the
     * app comes back to the foreground after appOpenResumeAfterMs in background.
     * Never for Pro members. */
    /* Rewarded video: "watch a video, send 3 more messages" once the 5 free
     * messages for a listing are used. Empty = feature off. Each unit needs the
     * admob-reward edge function as its server-side verification callback. */
    rewarded: {
      android: "ca-app-pub-7816106453580174/6956614871", // SXM Android Rewarded Messages (3 messages, SSV -> admob-reward)
      ios: "ca-app-pub-7816106453580174/5148709180"      // SXM iOS Rewarded Messages (3 messages, SSV -> admob-reward)
    },
    appOpen: {
      android: "ca-app-pub-7816106453580174/8292769938", // SXM Android App Open
      ios: "ca-app-pub-7816106453580174/6796030440"      // SXM iOS App Open
    },
    // Asked only when the main unit above (AdMob only) has no ad; its mediation group
    // adds Liftoff + Pangle (owner, 2026-12-20: Google first, the others as backup).
    appOpenBackup: {
      android: "ca-app-pub-7816106453580174/3338968296", // SXM Android App Open Backup
      ios: "ca-app-pub-7816106453580174/4021494572"      // SXM iOS App Open Backup
    },
    appOpenOptions: {
      minLoadMs: 3000,        // launch ad: never before the app had 3 s to paint
      coldWindowMs: 8000,     // launch ad: shown when ready up to 8 s after launch, if the user has not tapped yet (later felt abrupt)
      // Every time the user comes back into the app, both stores (owner, 2026-12-20). The 2 s only
      // ignores system flickers; returns from our own full-screen ads never count (native-admob.js).
      resumeAfterMs: 2000,
      cooldownMs: 0,
      maxPerSession: 1000
    },

    /* Interstitial eligibility is checked only at natural transitions
     * (closing a listing, changing tab, finishing a post), never by a background
     * timer (owner chose this, 2026-12-28: AdMob forbids surprise pop-ups).
     * Foreground time must reach firstSessionDelayMs before the first ad
     * and cooldownMs between each later ad. */
    interstitialOptions: {
      cooldownMs: 480000,          // then every 8 minutes of foreground use (owner, 2026-12-28)
      firstSessionDelayMs: 180000, // first ad after 3 minutes of foreground use (owner, 2026-12-28)
      maxPerSession: 5             // hard cap per session
    },

    /* Popup sponsored ads (apps only): full-screen flyer from ads/popups/, picked at random
     * among flyers not yet seen this cycle (see sponsor-popup.js), so repeats only happen
     * once every flyer in the list has been shown. Close button counts down from
     * countdownSeconds, "Visit website" opens the sponsor's link. Times count foreground use
     * only. Every plan sees them, Pro included (owner, 2026-12-19); never over Post, Messages,
     * a listing or a payment, never within 30 s after a Google full-screen ad. enabled: false
     * turns them off everywhere without an app update. */
    sponsorPopup: {
      enabled: true,
      countdownSeconds: 7,            // stays 7 s before it can be closed (owner, 2026-12-22)
      firstAfterMs: [420000, 420000], // first flyer at 7 minutes: minute 3 belongs to the paying ad (owner, 2026-12-28)
      gapMs: [480000, 480000],        // then every 8 minutes, between two paying ads
      maxPerSession: 2
    }
    // testingDevices: ["YOUR_DEVICE_ID"], // needed to see real-looking test ads on a physical device
  },

  /* ---- Direct-sold local campaigns -----------------------
   * You sell these yourself to SXM businesses. Add an object
   * per campaign. Dates are inclusive, ISO "YYYY-MM-DD", in
   * the visitor's local time. `image` can be a repo path
   * (e.g. "/ads/acme-1200x300.jpg") or any https URL.
   *
   * Example (delete or edit):
   * {
   *   id: "acme-sept",
   *   placements: ["desktop-leaderboard", "home-top"],
   *   weight: 1,
   *   start: "2026-09-01",
   *   end:   "2026-09-30",
   *   sponsor: "ACME Rentals",
   *   url: "https://acme-sxm.example",
   *   image: "/ads/acme-1200x300.jpg",
   *   alt: { fr: "ACME Rentals — voitures dès 30€/jour",
   *          en: "ACME Rentals — cars from $32/day" },
   *   headline: { fr: "Louez une voiture à Sint Maarten",
   *               en: "Rent a car in Sint Maarten" },
   *   text: { fr: "Retrait à l'aéroport, assurance incluse.",
   *           en: "Airport pickup, insurance included." },
   *   cta: { fr: "Voir les offres", en: "See deals" }
   * }
   *
   * The entry below is a READY TEMPLATE. It is switched OFF (weight: 0).
   * To sell a slot to a business: copy it, set weight to 1, edit every
   * field, drop the creative image in /ads/ (see /ads/README.md), and
   * set start/end. Delete it when you don't need the example.
   */
  campaigns: [
    {
      id: "triple-r",
      placements: ["restaurant"],
      weight: 1,
      sponsor: "Triple R Bar & Restaurant",
      url: "https://triplerbarrestaurant.com/",
      image: "/ads/triple-r-default.jpg",
      alt: { en: "Triple R Bar & Restaurant menu poster", fr: "Affiche du menu Triple R Bar & Restaurant" },
      headline: { en: "Caribbean flavours. Sandy Ground vibes.", fr: "Saveurs caribéennes, ambiance Sandy Ground." },
      text: {
        en: "Discover Triple R Bar & Restaurant: Caribbean food, craft cocktails and DJ sessions in Sandy Ground, Saint Martin.",
        fr: "Découvrez Triple R Bar & Restaurant : cuisine caribéenne, cocktails et sessions DJ à Sandy Ground, Saint-Martin."
      },
      cta: { en: "Explore the menu & book a table →", fr: "Voir le menu et réserver une table →" }
    },
    {
      id: "bst-advertise",
      placements: ["feed"],
      feedSlot: "feed-after-10",  // only the 3rd feed box (Majesty keeps the 1st)
      weight: 1,
      sponsor: "Buy Sell Trade SXM",
      url: "mailto:buyselltradesxm@gmail.com?subject=" + encodeURIComponent("Advertise my business on Buy Sell Trade SXM"),
      image: "/ads/bst-advertise-video-poster.webp",   // the video plays instead (campaignReels below)
      alt: { en: "Advertise your business on Buy Sell Trade SXM: first month free, from $25/month",
             fr: "Faites la pub de votre commerce sur Buy Sell Trade SXM : 1er mois offert, dès 25 $/mois" },
      headline: { en: "Advertise your business here", fr: "Votre commerce ici" },
      text: { en: "First month free. From $25/month, Pro members save 20%.",
              fr: "1er mois offert. Dès 25 $/mois, -20 % pour les membres Pro." },
      cta: { en: "Email us: buyselltradesxm@gmail.com", fr: "Écrivez-nous : buyselltradesxm@gmail.com" }
    },
    {
      id: "example-disabled",
      weight: 0,                                   // <-- set to 1 to go live
      placements: ["desktop-leaderboard", "content-1", "home-top"],
      start: "2026-01-01",
      end: "2026-12-31",
      sponsor: "Your advertiser name",
      url: "https://example.com",
      website: "",                                 // the sponsor's website when url is WhatsApp: adds a "Visit website" button
      image: "/ads/example-1200x300.jpg",          // optional; remove line for text-only
      alt: { fr: "Texte alternatif de l’image", en: "Image alt text" },
      headline: { fr: "Titre de la publicité", en: "Ad headline" },
      text: { fr: "Une ligne de description.", en: "One line of description." },
      cta: { fr: "En savoir plus", en: "Learn more" }
    }
  ],

  /* ---- Desktop side columns (wide screens only) -----------
   * Both sides take turns through this list (left = one ad, right = the
   * next one) and change every rotateSeconds. To add an ad: put a tall
   * picture made for this box (258 wide x 620 high, e.g. 560 x 1346) in /ads/ and copy one block below. To remove an
   * ad, delete its block. An empty list brings back the placeholder cards. */
  rails: {
    rotateSeconds: 8,
    ads: [
    // 2026-12-03 (owner): the Majesty video and the arrival flyer, one per side, in a random
    // order on each visit, swapping sides every time the longest one has played (ads.js fillRails).
    {
      id: "majesty-car-rental",
      sponsor: "Majesty Car Rental",
      url: "https://wa.me/17215503417",
      website: "https://majestycarrental.com/",
      video: "/ads/majesty-experience.mp4?v=small",   // the Majesty Experience (Tahoe), plays muted
      image: "/ads/majesty-video-poster.webp",          // shown until the video starts
      seconds: 25,                                       // stays longer than the photos (8 s)
      imagePosition: "80% 50%",                          // shows more of the right side (handle, letter board)
      alt: { en: "Majesty Car Rental: the Majesty Experience, black Chevy Tahoe, 7 seats, airport transfers and VIP rides",
             fr: "Majesty Car Rental : la Majesty Experience, Chevy Tahoe noir, 7 places, transferts aéroport et VIP" },
      headline: { en: "The Majesty Experience", fr: "La Majesty Experience" },
      text: { en: "Black Chevy Tahoe, 7 seats. Get a quote on WhatsApp.", fr: "Chevy Tahoe noir, 7 places. Devis sur WhatsApp." }
    },
    {
      id: "majesty-arrival",
      sponsor: "Majesty Car Rental",
      url: "https://wa.me/17215503417",
      website: "https://majestycarrental.com/",
      image: "/ads/majesty-arrival-rail.webp",           // 724 x 2172 flyer
      fit: "contain",                                    // flyer with text: show it whole, never cut the edges
      aspect: "724 / 2172",                              // box takes the flyer's shape: no black bars
      // no headline/text: the flyer carries its own words
      alt: { en: "Majesty Car Rental: that feeling when you land in Sint Maarten and your car is already waiting. Airport pick-up, VIP transfers, affordable rates",
             fr: "Majesty Car Rental : votre voiture vous attend dès l'atterrissage à Sint Maarten. Accueil aéroport, transferts VIP, prix abordables" }
    }
    // Advertise flyer and Triple R removed from the side columns 2026-12-02 (user); rail pictures kept in /ads/.
    // Tchala Plus left out: its pictures are wide, the box is tall (only the middle would show).
    // Add it back with a tall picture.
    ]
  },

  /* Paired flyers for campaigns managed in the admin panel. */
  campaignFlyers: {
    "tchala-plus": {
      fr: "/ads/tchala-plus-fr.webp",
      en: "/ads/tchala-plus-en.webp"
    }
  },

  campaignDownloadNotes: {
    "tchala-plus": {
      url: "https://tchalaplus.com/en.html",
      link: { en: "Download Tchala Plus", fr: "Téléchargez Tchala Plus" },
      text: {
        en: " for the latest U.S. lottery results and international and Caribbean news updates.",
        fr: " pour consulter les derniers résultats des loteries américaines et les actualités internationales et caribéennes."
      }
    }
  },

  campaignReels: {
    "bst-advertise": {
      videoOnly: true,   // no flyer slides: only the video, played again and again
      aspect: "9/16",    // vertical video: tall frame so it fills the box
      video: "/ads/bst-advertise-video.mp4",          // 480 px, 3.3 MB
      videoPoster: "/ads/bst-advertise-video-poster.webp"
    },
    "tchala-plus": {
      placement: "content-1",
      cover: "/ads/tchala-plus-all-in-one.webp",
      byLanguage: { fr: "/ads/tchala-plus-fr.webp", en: "/ads/tchala-plus-en.webp" },
      video: "/ads/tchala-plus-ad.mp4",
      videoPosition: 2,
      firstMs: 5000,     // the first flyer stays 5 seconds; other photos 3
      videoPoster: "/ads/tchala-plus-video-poster.webp"
    },
    "majesty-car-rental": {
      onceInFeed: true,
      // 2026-12-07 (owner): arrival flyer replaces the Tahoe flyer (file kept in /ads/)
      flyers: ["/ads/majesty-arrival-square.webp", "/ads/majesty-rental-flyer.webp"],
      video: "/ads/majesty-experience.mp4?v=small",  // 360 px, 3.6 MB (was 10 MB)
      videoPosition: 3,  // where the video sits among the slides
      firstMs: 5000,     // the price flyer (first slide) stays 5 seconds; other photos 3
      videoPoster: "/ads/majesty-video-poster.webp" // still from the video, shown before it starts
    }
  },

  /* ---- House promos (fallback fill) ---------------------- */
  house: {
    enabled: true,
    /* Which promos may appear, cycled per slot. Remove any you
     * don't want. `action` maps to a function already in the app. */
    promos: [
      {
        id: "boost",
        action: "openBoostInfo",
        headline: { fr: "Mettez votre annonce en avant",
                    en: "Put your listing on top" },
        text: { fr: "Plus de vues, plus de contacts. Boost dès aujourd'hui.",
                en: "More views, more buyers. Boost it today." },
        cta: { fr: "Booster", en: "Boost now" }
      },
      {
        id: "pro",
        action: "openPricingInfo",
        headline: { fr: "Passez en compte Pro",
                    en: "Go Pro for your business" },
        text: { fr: "Page boutique, badge Pro, plus d'annonces et de visibilité.",
                en: "Shop page, Pro badge, more listings and reach." },
        cta: { fr: "Voir les offres Pro", en: "See Pro plans" }
      },
      {
        id: "post",
        action: "openPostModal",
        headline: { fr: "Un objet ou toute une boutique : vendez ici",
                    en: "One item or a whole shop: sell it here" },
        text: { fr: "Neuf ou d'occasion, touchez des acheteurs sur toute l'île dès aujourd'hui.",
                en: "New or used, reach buyers across the island today." },
        cta: { fr: "Publier une annonce", en: "Post an ad" }
      }
    ]
  },

  /* ---- Labelling & behaviour ---------------------------- */
  label: { fr: "Publicité", en: "Sponsored" },
  houseLabel: { fr: "Buy Sell Trade Sxm", en: "Buy Sell Trade Sxm" },

  /* Lazy-load distance in px before a slot scrolls into view. */
  lazyMargin: 320,

  /* Website traffic and store-link clicks, only after analytics consent. */
  analytics: { ga4: "G-SLB7ZS2GCR" }
};
