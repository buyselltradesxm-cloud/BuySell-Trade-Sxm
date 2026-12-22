/* Buy Sell Trade Sxm -- Agency pages: the public page of a seller (?business=<seller id>).
 *
 * Loaded after app-index.js / app-marketplace.js, pro-studio.js and dealer-showroom.js;
 * uses their globals (state, esc, idKey, dataArgs, titleFor, mediaFor, safeUrl,
 * listingPriceHTML, businessListings, sellerName, whatsappNumber, showroomSpecs,
 * vehicleDataFor, STUDIO_DAYS, androidShareBridge, copyText, ...).
 * The page fits the trade it finds in the seller's listings: real estate agency,
 * car dealer, car rental agency, or any other business. Everything shown comes
 * from public listing rows typed by the seller, so every value is escaped.
 * The iPhone and Android apps open this same web page. */

let proPage = null; // {sellerId, trade, name, list, q, facet, pick, sort}

const PP_DAY = 86400000;
const ppT = (fr, en) => state.lang === "fr" ? fr : en;
const ppPair = (pair) => pair[state.lang === "fr" ? 0 : 1];
const ppFold = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

const PP_COPY = {
  estate:{kicker:["Agence immobilière", "Real estate agency"], items:[["bien", "biens"], ["property", "properties"]],
    intro:["Ventes, locations à l'année et locations saisonnières à Saint-Martin / Sint Maarten.", "Homes for sale, long-term rentals and vacation rentals in St. Martin / Sint Maarten."],
    search:["Rechercher un bien, un quartier, une référence…", "Search a property, a neighbourhood, a reference…"]},
  dealer:{kicker:["Concessionnaire automobile", "Car dealer"], items:[["véhicule", "véhicules"], ["vehicle", "vehicles"]],
    intro:["Tout notre stock, mis à jour par le garage. Essai et visite sur rendez-vous.", "Our full stock, kept up to date by the dealer. Test drives and visits by appointment."],
    search:["Rechercher une marque, un modèle…", "Search a make, a model…"]},
  rental:{kicker:["Location de voitures", "Car rental agency"], items:[["voiture", "voitures"], ["car", "cars"]],
    intro:["Notre flotte avec les prix par jour et par semaine. Réservez directement avec l'agence.", "Our fleet with daily and weekly rates. Book directly with the agency."],
    search:["Rechercher un modèle…", "Search a model…"]},
  parts:{kicker:["Pièces & garage", "Parts & garage"], items:[["offre", "offres"], ["offer", "offers"]],
    intro:["Pièces, accessoires et réparations. Contactez-nous directement.", "Parts, accessories and repairs. Contact us directly."],
    search:["Rechercher une pièce, une marque, un modèle…", "Search a part, a make, a model…"]},
  shop:{kicker:["Entreprise locale", "Local business"], items:[["offre", "offres"], ["offer", "offers"]],
    intro:["Toutes nos offres en ligne. Contactez-nous directement.", "All our offers online. Contact us directly."],
    search:["Rechercher…", "Search…"]},
  seller:{kicker:["Vendeur", "Seller"], items:[["annonce", "annonces"], ["listing", "listings"]],
    intro:["Toutes les annonces en ligne de ce vendeur.", "All of this seller's listings online."],
    search:["Rechercher…", "Search…"]}
};

const PP_DEALS = {sale:["À vendre", "For sale"], rent:["À louer", "For rent"], seasonal:["Saisonnier", "Vacation rental"], commercial:["Local commercial", "Commercial"]};
const PP_PTYPES = {apartment:["Appartement", "Apartment"], villa:["Villa", "Villa"], house:["Maison", "House"], studio:["Studio", "Studio"], land:["Terrain", "Land"], commercial:["Local commercial", "Commercial"]};

const PP_PARTS = new Set(["auto-parts", "car-accessories", "truck-parts", "motorbike-parts", "helmets-gear", "marine-parts",
  "mechanic", "scooter-mechanic", "auto-body-repair", "car-installations", "car-wash", "marine-service", "towing"]);

// The trade most of the seller's listings belong to; a mix is a plain shop.
function ppTrade(list, isBusiness){
  if(!isBusiness) return "seller";
  const n = {estate:0, rental:0, dealer:0, parts:0};
  list.forEach(l => {
    if(l.cat === "immo") n.estate++;
    else if(l.cat === "locvoit") n.rental++;
    else if(PP_PARTS.has(l.sub)) n.parts++;
    else if(["voit", "scoot", "bat"].includes(l.cat)) n.dealer++;
  });
  const [trade, count] = Object.entries(n).sort((a, b) => b[1] - a[1])[0];
  return count && count * 2 >= list.length ? trade : "shop";
}

function ppSubName(cat, sub){
  const item = (SUBCATS[cat]?.groups || []).flatMap(g => g.items).find(s => s.id === sub);
  if(item) return item[state.lang];
  const c = CATS.find(x => x.id === cat);
  return c ? c[state.lang] : "";
}

function ppDeal(l){
  const deal = l.details?.f?.deal;
  if(PP_DEALS[deal]) return deal;
  const sub = String(l.sub || "");
  if(sub === "commercial") return "commercial";
  if(sub.startsWith("sale")) return "sale";
  if(sub.startsWith("short-term") || sub === "vacation-rental") return "seasonal";
  if(sub.startsWith("rent")) return "rent";
  return "";
}

// The chip a listing falls under: the deal for real estate, the subcategory otherwise.
function ppFacet(l, trade){
  if(trade === "estate"){
    const deal = ppDeal(l);
    if(deal) return [deal, ppPair(PP_DEALS[deal])];
  }
  const key = l.sub || l.cat;
  return [key, ppSubName(l.cat, l.sub) || key];
}

function ppNum(v){ const n = Number(String(v ?? "").replace(/\s/g, "").replace(",", ".")); return Number.isFinite(n) && n > 0 ? n : 0; }
function ppPrice(l){ return hasNoStatedPrice(l) ? 0 : ppNum(l.usd) || ppNum(l.eur); }
function ppMake(l){ const w = String(l.t || "").trim().split(/\s+/)[0] || ""; return w ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : ""; }
function ppGear(l){ return vehicleDataFor(l).transmission || l.details?.f?.transmission || ""; }

// Second filter, by trade: make for dealers, gearbox for rentals, bedrooms for real estate.
function ppPickOptions(trade, list){
  if(trade === "dealer"){
    const makes = new Map();
    list.forEach(l => { const m = ppMake(l); if(m) makes.set(m, (makes.get(m) || 0) + 1); });
    if(makes.size < 2) return null;
    return {label:ppT("Marque", "Make"), any:ppT("Toutes les marques", "All makes"),
      options:[...makes].sort((a, b) => a[0].localeCompare(b[0])).map(([m, n]) => [m, `${m} (${n})`])};
  }
  if(trade === "rental"){
    const gears = new Set(list.map(ppGear).filter(Boolean));
    if(gears.size < 2) return null;
    return {label:ppT("Boîte", "Gearbox"), any:ppT("Toutes les boîtes", "Any gearbox"),
      options:[["automatic", ppT("Automatique", "Automatic")], ["manual", ppT("Manuelle", "Manual")]]};
  }
  if(trade === "estate"){
    if(!list.some(l => ppNum(l.details?.f?.bedrooms))) return null;
    return {label:ppT("Chambres", "Bedrooms"), any:ppT("Toutes les tailles", "Any size"),
      options:[1, 2, 3, 4].map(n => [String(n), ppT(`${n} chambre${n > 1 ? "s" : ""} ou plus`, `${n}+ bedroom${n > 1 ? "s" : ""}`)])};
  }
  return null;
}
function ppPickMatch(l, trade, pick){
  if(!pick) return true;
  if(trade === "dealer") return ppMake(l) === pick;
  if(trade === "rental") return ppGear(l) === pick;
  if(trade === "estate") return ppNum(l.details?.f?.bedrooms) >= Number(pick);
  return true;
}

function ppSortOptions(trade){
  const base = [["new", ppT("Plus récents", "Newest")], ["price-asc", ppT("Prix croissant", "Price: low to high")], ["price-desc", ppT("Prix décroissant", "Price: high to low")]];
  if(trade === "dealer") base.push(["year", ppT("Année : plus récente", "Year: newest")], ["km", ppT("Kilométrage le plus bas", "Lowest mileage")]);
  if(trade === "estate") base.push(["size", ppT("Surface : la plus grande", "Size: largest")]);
  return base;
}
function ppSorted(list, sort){
  const time = (l) => Date.parse(l.createdAt || "") || 0;
  const by = {
    "new": (a, b) => time(b) - time(a),
    "price-asc": (a, b) => (ppPrice(a) || Infinity) - (ppPrice(b) || Infinity),
    "price-desc": (a, b) => ppPrice(b) - ppPrice(a),
    "year": (a, b) => ppNum(vehicleDataFor(b).year) - ppNum(vehicleDataFor(a).year),
    "km": (a, b) => (ppNum(vehicleDataFor(a).km) || Infinity) - (ppNum(vehicleDataFor(b).km) || Infinity),
    "size": (a, b) => ppNum(b.details?.f?.surface) - ppNum(a.details?.f?.surface)
  }[sort] || (() => 0);
  return [...list].sort(by);
}

function ppSpecs(l, trade){
  if((trade === "dealer" || trade === "rental") && typeof showroomSpecs === "function") return showroomSpecs(l, trade);
  if(trade !== "estate") return [];
  const f = l.details?.f || {};
  const beds = ppNum(f.bedrooms), baths = ppNum(f.bathrooms), size = ppNum(f.surface);
  return [PP_PTYPES[f.ptype] ? ppPair(PP_PTYPES[f.ptype]) : "",
    beds ? ppT(`${beds} ch.`, `${beds} bd`) : "", baths ? ppT(`${baths} sdb`, `${baths} ba`) : "",
    size ? `${size} m²` : ""].filter(Boolean);
}

function ppCardHTML(l, trade){
  const id = idKey(l.id), media = mediaFor(l), f = l.details?.f || {};
  const fresh = Date.now() - (Date.parse(l.createdAt || "") || 0) < 7 * PP_DAY;
  const badges = [l.reserved ? [t().reserved, "is-reserved"] : null, fresh ? [ppT("Nouveau", "New"), "is-new"] : null,
    trade === "estate" && ppDeal(l) ? [ppPair(PP_DEALS[ppDeal(l)]), "is-deal"] : null].filter(Boolean);
  const specs = ppSpecs(l, trade);
  const pics = Number(l.pics) || l.photos?.length || 0;
  const ref = typeof f.ref === "string" && f.ref.trim() ? ` · ${ppT("Réf.", "Ref.")} ${esc(f.ref.trim().slice(0, 24))}` : "";
  return `<article class="showroom-card pp-card${l.reserved ? " is-reserved" : ""}" data-click="openListing" data-click-args='${dataArgs([id])}' tabindex="0" data-keydown="showroomCardKey" data-keydown-args='${dataArgs(["__EVENT__", id])}'>
    <div class="showroom-photo">
      <img src="${esc(safeUrl(media.img))}" alt="${esc(media.alt)}" loading="lazy">
      ${badges.length ? `<span class="pp-badges">${badges.map(([b, c]) => `<span class="${c}">${esc(b)}</span>`).join("")}</span>` : ""}
      ${pics > 1 ? `<span class="pp-pics">${pics} photos</span>` : ""}
    </div>
    <div class="showroom-body">
      <h3>${esc(titleFor(l))}</h3>
      ${specs.length ? `<p class="showroom-specs">${specs.map(s => `<span>${esc(s)}</span>`).join("")}</p>` : ""}
      <div class="showroom-foot">
        <span class="showroom-price">${listingPriceHTML(l)}</span>
        <span class="showroom-cta">${trade === "rental" ? ppT("Réserver", "Book") : ppT("Voir", "View")} &rsaquo;</span>
      </div>
      <span class="showroom-area">${listingLocationHTML(l.area)}${ref}</span>
    </div>
  </article>`;
}

function ppUrl(sellerId){
  const url = new URL(location.origin + location.pathname);
  url.searchParams.set("business", sellerId);
  return url.href;
}

// Opening hours from the seller's most recent Studio listing that has them.
function ppHoursHTML(list){
  const hours = list.map(l => l.details?.f?.hours).find(h => Array.isArray(h) && h.some(x => String(x || "").trim()));
  if(!hours || typeof STUDIO_DAYS === "undefined") return "";
  const today = (new Date().getDay() + 6) % 7; // Monday first, like STUDIO_DAYS
  return `<details class="pp-hours"><summary>${ppT("Horaires", "Opening hours")} · ${esc(String(hours[today] || "").trim() || ppT("Fermé aujourd'hui", "Closed today"))}</summary>
    <table>${STUDIO_DAYS.map((d, i) => `<tr${i === today ? ' class="is-today"' : ""}><th scope="row">${esc(d[state.lang === "fr" ? 1 : 2])}</th><td>${esc(String(hours[i] || "").trim().slice(0, 60) || ppT("Fermé", "Closed"))}</td></tr>`).join("")}</table></details>`;
}

// What each whole-business ad shows on the page: chip rows, "from" prices and small facts.
const PP_BIZ = {
  rentalbiz:{trade:"rental", intro:["Location de voitures à Saint-Martin / Sint Maarten. Réservez directement avec l'agence.", "Car rental in St. Martin / Sint Maarten. Book directly with the agency."],
    rows:{fleet:["Véhicules", "Vehicles"], handover:["Livraison", "Delivery"], included:["Inclus", "Included"]},
    facts:{deposit:["Caution", "Deposit"], minAge:["Âge minimum", "Minimum age"]}},
  realbiz:{trade:"estate", intro:["Agence immobilière à Saint-Martin / Sint Maarten. Contactez-nous directement.", "Real estate agency in St. Martin / Sint Maarten. Contact us directly."],
    rows:{offers:["Nos services", "Our services"], ptypes:["Types de biens", "Property types"], zones:["Secteurs", "Areas covered"], extras:["Accompagnement", "Support"], languages:["Langues parlées", "Languages spoken"]},
    from:{saleFrom:["Ventes", "Sales", "", ""], rentFrom:["Location à l'année", "Long-term rentals", " / mois", " / month"], nightFrom:["Location saisonnière", "Vacation rentals", " / nuit", " / night"]},
    facts:{fees:["Honoraires", "Agency fees"], licence:["Carte professionnelle", "Licence"]}}
};
const ppIsBiz = (l) => !!l.pro && Object.hasOwn(PP_BIZ, l.details?.tpl || "");

// The whole-business ad: photos, services and prices shown on the page itself.
function ppBizHTML(biz, own){
  const tpl = studioTpl(biz.details.tpl), f = biz.details.f || {}, show = PP_BIZ[tpl.id];
  const chips = Object.keys(show.rows).map(k => {
    const field = tpl.item.find(x => x.k === k);
    const names = (Array.isArray(f[k]) ? f[k] : []).map(id => studioOption(field, id)).filter(Boolean).map(o => tr(o.slice(1, 3)));
    return names.length ? `<div class="pp-biz-row"><b>${esc(ppPair(show.rows[k]))}</b><p>${names.map(n => `<span>${esc(n)}</span>`).join("")}</p></div>` : "";
  }).join("");
  const facts = Object.keys(show.facts).map(k => [ppPair(show.facts[k]), f[k]]).filter(x => typeof x[1] === "string" && x[1].trim());
  const fr = state.lang === "fr";
  const from = Object.entries(show.from || {}).filter(([k]) => ppNum(f[k])).map(([k, w]) =>
    `<div><small>${esc(fr ? w[0] : w[1])}</small><b>${ppT("Dès", "From")} ${esc(listingMoney(ppNum(f[k]), biz.cur === "eur" ? "eur" : "usd"))}${esc(fr ? w[2] : w[3])}</b></div>`).join("");
  // Owners are how an agency finds its next property: one tap, message already written.
  const wa = whatsappNumber(biz.sellerPhone);
  const owners = tpl.id === "realbiz" && wa && !own ? `<div class="pp-biz-owners"><div><b>${ppT("Vous avez un bien à vendre ou à louer ?", "Do you own a property to sell or rent out?")}</b>
      <span>${ppT("Parlez-en directement avec l'agence.", "Talk to the agency directly.")}</span></div>
    <a class="pp-btn pp-main" href="https://wa.me/${wa}?text=${encodeURIComponent(ppT("Bonjour, j'ai un bien à vendre ou à louer. J'ai trouvé votre agence sur Buy Sell Trade SXM.", "Hi, I have a property to sell or rent out. I found your agency on Buy Sell Trade SXM."))}" target="_blank" rel="noopener">${ppT("Confier mon bien", "List my property")}</a></div>` : "";
  const photos = (biz.photos || []).map((u, i) => [safeUrl(u), safeUrl(biz.thumbPhotos?.[i] || u)]).filter(x => x[0]);
  return `<section class="pp-biz">
    ${photos.length ? `<div class="pp-biz-photos" tabindex="0" aria-label="Photos">${photos.map(([, small], i) => `<img src="${esc(i ? small : photos[0][0])}" alt="${esc(biz.t || "")}${i ? ` ${i + 1}` : ""}"${i ? ' loading="lazy"' : ""} data-click="openListing" data-click-args='${dataArgs([idKey(biz.id)])}'>`).join("")}</div>` : ""}
    ${show.from ? (from ? `<div class="pp-biz-from">${from}</div>` : "") : `<div class="pp-biz-price">${listingPriceHTML(biz)}</div>`}
    ${chips}
    ${facts.length ? `<div class="pp-biz-facts">${facts.map(([k, v]) => `<span>${esc(k)}: <b>${esc(v)}</b></span>`).join("")}</div>` : ""}
    ${owners}
  </section>`;
}

function ppHeroHTML(p, own){
  const copy = PP_COPY[p.trade], i = state.lang === "fr" ? 0 : 1;
  const all = p.biz ? [p.biz, ...p.list] : p.list;
  const latest = all[0];
  const logo = latest?.sellerLogo;
  const count = p.list.length;
  const own2 = String(p.biz?.details.own || "").trim();
  const areas = [...new Set(all.map(l => l.area).filter(Boolean))];
  const updated = Math.max(0, ...all.map(l => Date.parse(l.createdAt || "") || 0));
  const phone = String(all.find(l => String(l.sellerPhone || "").trim())?.sellerPhone || "").trim();
  const dial = phone.replace(/[^\d+]/g, ""), wa = whatsappNumber(phone);
  const hello = ppT(`Bonjour, je vous contacte depuis votre page sur Buy Sell Trade SXM : ${ppUrl(p.sellerId)}`,
    `Hi, I'm contacting you from your page on Buy Sell Trade SXM: ${ppUrl(p.sellerId)}`);
  const pro = all.some(l => l.pro);
  const site = all.map(sellerWebsite).find(Boolean) || "";
  return `<header class="pp-hero">
    <div class="pp-id">
      ${logo ? `<img class="pp-logo" src="${esc(logo)}" alt="">` : `<span class="pp-logo pp-initial" aria-hidden="true">${esc(p.name.trim().charAt(0).toUpperCase() || "?")}</span>`}
      <div>
        <span class="showroom-kicker">${copy.kicker[i]}${pro ? ` · <span class="pp-pro">&#10003; Pro</span>` : ""}</span>
        <h2>${esc(p.name)}</h2>
      </div>
    </div>
    <p class="pp-intro">${own2 ? esc(own2) : p.biz && !count ? PP_BIZ[p.biz.details.tpl].intro[i] : copy.intro[i]}</p>
    <div class="showroom-stats">
      ${count || !p.biz ? `<span><b>${count}</b> ${copy.items[i][count > 1 ? 1 : 0]}</span>` : ""}
      ${areas.length ? `<span>${esc(areas.slice(0, 3).join(" · "))}${areas.length > 3 ? " …" : ""}</span>` : ""}
      ${updated ? `<span>${ppT("Mis à jour le", "Updated")} ${esc(new Date(updated).toLocaleDateString(state.lang === "fr" ? "fr-FR" : "en-US", {day:"numeric", month:"short"}))}</span>` : ""}
    </div>
    <div class="pp-actions">
      ${wa && !own ? `<a class="pp-btn pp-wa" href="https://wa.me/${wa}?text=${encodeURIComponent(hello)}" target="_blank" rel="noopener">WhatsApp</a>` : ""}
      ${dial && !own ? `<a class="pp-btn" href="tel:${esc(dial)}">${ppT("Appeler", "Call")}</a>` : ""}
      ${site ? `<a class="pp-btn" href="${esc(site)}" target="_blank" rel="noopener nofollow ugc">${ppT("Site internet", "Website")}</a>` : ""}
      <button type="button" class="pp-btn" data-click="shareProPage">${ppT("Partager la page", "Share this page")}</button>
      ${own && p.biz ? `<button type="button" class="pp-btn pp-main" data-click="openEditListing" data-click-args='${dataArgs([idKey(p.biz.id)])}'>${ppT("Modifier ma page", "Edit my page")}</button>` : ""}
      ${own && typeof openProStudio === "function" ? `<button type="button" class="pp-btn pp-main" data-click="openProStudio">${ppT("Ajouter des annonces", "Add listings")}</button>` : ""}
      ${latest && !own ? window.SellerFollows?.buttonHTML(latest) || "" : ""}
    </div>
    ${latest ? window.SellerTrust?.cardHTML(latest) || "" : ""}
    ${ppHoursHTML(all)}
    ${own ? `<p class="pp-own-tip">${ppT("Votre page publique. Partagez son lien sur Facebook, Instagram et WhatsApp : vos clients voient tout votre stock au même endroit.", "Your public page. Share its link on Facebook, Instagram and WhatsApp: customers see all your stock in one place.")}</p>` : ""}
  </header>`;
}

function ppToolbarHTML(p){
  const copy = PP_COPY[p.trade], i = state.lang === "fr" ? 0 : 1;
  const pick = ppPickOptions(p.trade, p.list);
  const select = (fn, label, any, options, value) => `<label class="pp-select"><span>${esc(label)}</span>
    <select data-change="${fn}" data-change-args='${dataArgs(["__VALUE__"])}'>${any ? `<option value="">${esc(any)}</option>` : ""}
      ${options.map(([v, text]) => `<option value="${esc(v)}"${v === value ? " selected" : ""}>${esc(text)}</option>`).join("")}</select></label>`;
  return `<div class="pp-tools">
    <input type="search" class="pp-search" placeholder="${esc(copy.search[i])}" aria-label="${esc(copy.search[i])}" value="${esc(p.q)}" data-input="ppSearch" data-input-args='${dataArgs(["__VALUE__"])}'>
    <div class="pp-chips" id="ppChips"></div>
    <div class="pp-selects">
      ${pick ? select("ppPick", pick.label, pick.any, pick.options, p.pick) : ""}
      ${select("ppSort", ppT("Trier", "Sort"), "", ppSortOptions(p.trade), p.sort)}
    </div>
  </div>
  <p class="pp-count" id="ppCount" aria-live="polite"></p>
  <div class="showroom-list" id="ppList"></div>`;
}

function ppRenderResults(){
  const p = proPage, list = document.getElementById("ppList");
  if(!p || !list) return;
  const q = ppFold(p.q).trim();
  const words = q ? q.split(/\s+/) : [];
  const matches = p.list.filter(l => {
    if(!ppPickMatch(l, p.trade, p.pick)) return false;
    if(!words.length) return true;
    const text = ppFold([l.t, l.tf, l.te, l.area, l.desc, l.details?.f?.ref].join(" "));
    return words.every(w => text.includes(w));
  });
  // Chips count what the search and the second filter leave, so a chip never leads to an empty page.
  const facets = new Map();
  matches.forEach(l => { const [key, label] = ppFacet(l, p.trade); const f = facets.get(key) || {label, n:0}; f.n++; facets.set(key, f); });
  if(p.facet && !facets.has(p.facet)) p.facet = "";
  const shown = ppSorted(p.facet ? matches.filter(l => ppFacet(l, p.trade)[0] === p.facet) : matches, p.sort);
  const chips = document.getElementById("ppChips");
  // Real estate in a fixed order (sale, rent, vacation); other trades biggest group first.
  const dealOrder = Object.keys(PP_DEALS), rank = (key) => dealOrder.includes(key) ? dealOrder.indexOf(key) : dealOrder.length;
  const ordered = [...facets].sort((a, b) => p.trade === "estate" ? rank(a[0]) - rank(b[0]) : b[1].n - a[1].n);
  if(chips) chips.innerHTML = facets.size > 1 ? [["", {label:ppT("Tout", "All"), n:matches.length}], ...ordered].map(([key, f]) =>
    `<button type="button" aria-pressed="${p.facet === key}" data-click="ppFacetPick" data-click-args='${dataArgs([key])}'>${esc(f.label)} <small>${f.n}</small></button>`).join("") : "";
  const words2 = PP_COPY[p.trade].items[state.lang === "fr" ? 0 : 1];
  const count = document.getElementById("ppCount");
  if(count) count.textContent = `${shown.length} ${words2[shown.length > 1 ? 1 : 0]}`;
  list.innerHTML = shown.length ? shown.map(l => ppCardHTML(l, p.trade)).join("")
    : `<div class="showroom-empty"><b>${ppT("Aucun résultat", "No results")}</b>${ppT("Essayez une autre recherche ou un autre filtre.", "Try another search or filter.")}
       <button type="button" class="pp-btn" data-click="ppReset">${ppT("Tout afficher", "Show everything")}</button></div>`;
}

function ppSearch(value){ if(proPage){ proPage.q = String(value || "").slice(0, 80); ppRenderResults(); } }
function ppPick(value){ if(proPage){ proPage.pick = value || ""; ppRenderResults(); } }
function ppSort(value){ if(proPage){ proPage.sort = value || "new"; ppRenderResults(); } }
function ppFacetPick(key){ if(proPage){ proPage.facet = proPage.facet === key ? "" : key; ppRenderResults(); } }
function ppReset(){
  if(!proPage) return;
  Object.assign(proPage, {q:"", facet:"", pick:""});
  openBusinessPage(proPage.sellerId, false);
}

async function shareProPage(){
  if(!proPage) return;
  const url = ppUrl(proPage.sellerId);
  const native = androidShareBridge();
  if(native){
    try{ await native.share({url}); return; }
    catch(_){ /* fall through to the copy below */ }
  }
  if(navigator.share){
    try{ await navigator.share({title:`${proPage.name} | Buy Sell Trade Sxm`, url}); return; }
    catch(err){ if(err?.name === "AbortError") return; }
  }
  const copied = await copyText(url);
  showToast(copied ? t().linkCopied : ppT("Impossible de copier le lien. Réessayez.", "Could not copy the link. Please retry."));
}

function openBusinessPage(sellerId, syncUrl = true){
  let list = businessListings(sellerId);
  const own = idKey(state.user?.id) === idKey(sellerId) && state.user?.accountType === "business";
  if(!list.length && !own){ showToast(ppT("Aucune annonce publique pour ce vendeur.", "No public listings for this seller.")); return; }
  list.sort((a, b) => (Date.parse(b.createdAt || "") || 0) - (Date.parse(a.createdAt || "") || 0));
  const isBusiness = own || list.some(l => l.pro);
  const keep = proPage && idKey(proPage.sellerId) === idKey(sellerId) && !syncUrl ? proPage : null;
  const trade = ppTrade(list, isBusiness);
  // Whole-business ads are shown on top, not in the stock; the page's own trade comes first.
  const bizAds = list.filter(ppIsBiz).sort((a, b) => (PP_BIZ[b.details.tpl].trade === trade) - (PP_BIZ[a.details.tpl].trade === trade));
  const biz = bizAds[0] || null;
  list = list.filter(l => !ppIsBiz(l));
  // From the profile, never the ad title: only profile names are checked against fake staff names.
  const named = biz || list[0];
  const name = (own && state.user.businessName) || (named && (named.businessName || sellerName(named))) || state.user?.businessName || state.user?.name || "";
  proPage = {sellerId, trade, name, list, biz,
    q:keep?.q || "", facet:keep?.facet || "", pick:keep?.pick || "", sort:keep?.sort || "new"};
  if(syncUrl){ ensureOverlayHistoryEntry(); history.replaceState({bstOverlay:true}, "", ppUrl(sellerId)); }
  closeModal("profileModal");
  document.getElementById("detailTitle").textContent = name;
  document.getElementById("detailBody").innerHTML = `<section class="pp-page pp-${proPage.trade}">
    ${ppHeroHTML(proPage, own)}
    ${bizAds.map(b => ppBizHTML(b, own)).join("")}
    ${list.length ? ppToolbarHTML(proPage) : biz ? "" : `<div class="showroom-empty"><b>${ppT("Votre page est prête", "Your page is ready")}</b>${ppT("Elle s'affiche dès votre première annonce publiée.", "It goes live with your first published listing.")}</div>`}
  </section>`;
  ppRenderResults();
  openModal("detailModal");
}

/* ---- Agency directories (?agencies=estate | rental) --------------------------------
 * Every Pro business whose listings are mostly real estate (or car rentals), with its logo,
 * how many listings it has, and a tap to its own page. Built from the public listings only. */
const PP_DIRECTORY = {
  estate:{title:["Agences immobilières", "Real estate agencies"],
    intro:["Les agences de Saint-Martin / Sint Maarten et tous leurs biens : ventes, locations, saisonnier.", "St. Martin / Sint Maarten agencies and all their properties: sales, rentals and vacation rentals."],
    empty:["Aucune agence pour le moment.", "No agency yet."]},
  rental:{title:["Agences de location de voitures", "Car rental agencies"],
    intro:["Les loueurs de l'île avec leur flotte et leurs prix par jour et par semaine.", "The island's car rental companies with their fleet and daily and weekly rates."],
    empty:["Aucun loueur pour le moment.", "No car rental agency yet."]}
};

function ppAgencies(trade){
  const sellers = new Map();
  L.forEach(l => {
    const id = idKey(l.sellerId || l.ownerId);
    if(id && !sellers.has(id)) sellers.set(id, l.sellerId || l.ownerId);
  });
  const found = [];
  sellers.forEach(sellerId => {
    const list = businessListings(sellerId);
    if(!list.length || !list.some(l => l.pro) || ppTrade(list, true) !== trade) return;
    list.sort((a, b) => (Date.parse(b.createdAt || "") || 0) - (Date.parse(a.createdAt || "") || 0));
    const logo = (list.find(l => l.sellerLogo) || {}).sellerLogo || "";
    const bizAds = list.filter(ppIsBiz), biz = bizAds.find(l => PP_BIZ[l.details.tpl].trade === trade);
    found.push({sellerId, name:list[0].businessName || sellerName(list[0]) || "", logo, count:list.length - bizAds.length, cover:mediaFor(biz || list[0])});
  });
  return found.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

function openAgencyDirectory(trade, syncUrl = true){
  const copy = PP_DIRECTORY[trade];
  if(!copy) return;
  const agencies = ppAgencies(trade);
  const words = PP_COPY[trade].items[state.lang === "fr" ? 0 : 1];
  const cards = agencies.map(a => `<article class="pp-agency" data-click="openBusinessPage" data-click-args='${dataArgs([a.sellerId])}' tabindex="0" role="link">
      ${a.logo ? `<img class="pp-logo" src="${esc(a.logo)}" alt="">` : `<span class="pp-logo pp-initial" aria-hidden="true">${esc(a.name.trim().charAt(0).toUpperCase() || "?")}</span>`}
      <span class="pp-agency-words"><b>${esc(a.name)}</b><small>${a.count ? `${a.count} ${esc(a.count === 1 ? words[0] : words[1])}` : ppT("Voir la page", "View page")}</small></span>
      ${a.cover?.img ? `<img class="pp-agency-cover" src="${esc(a.cover.img)}" alt="" loading="lazy">` : ""}
      <span class="pp-agency-go" aria-hidden="true">›</span>
    </article>`).join("");
  if(syncUrl){
    ensureOverlayHistoryEntry();
    const url = new URL(location.origin + location.pathname);
    url.searchParams.set("agencies", trade);
    history.replaceState({bstOverlay:true}, "", url.href);
  }
  closeModal("profileModal");
  document.getElementById("detailTitle").textContent = ppPair(copy.title);
  document.getElementById("detailBody").innerHTML = `<section class="pp-page pp-${trade}">
    <div class="pp-hero"><span class="showroom-kicker">Buy Sell Trade SXM</span><h2>${esc(ppPair(copy.title))}</h2><p>${esc(ppPair(copy.intro))}</p></div>
    <div class="pp-agencies">${cards || `<div class="showroom-empty"><b>${esc(ppPair(copy.empty))}</b></div>`}</div>
    <div class="pp-agency-join"><b>${ppT("Vous êtes une agence ?", "Are you an agency?")}</b>
      <span>${ppT("Avec un compte Pro, votre agence a sa propre page ici, avec votre logo et toutes vos annonces.", "With a Pro account your agency gets its own page here, with your logo and all your listings.")}</span>
      <button type="button" class="pp-btn pp-main" data-click="openPricingInfo">${ppT("Voir les offres Pro", "See Pro plans")}</button></div>
  </section>`;
  openModal("detailModal");
}

// Button at the top of Property and Car rentals (same look as the dealer showroom entry).
function agencyEntryHTML(cat){
  const trade = cat === "immo" ? "estate" : cat === "locvoit" ? "rental" : "";
  if(!trade || state.subcat) return "";
  const n = ppAgencies(trade).length;
  const title = ppPair(PP_DIRECTORY[trade].title);
  return `<button type="button" class="showroom-entry" data-click="openAgencyDirectory" data-click-args='${dataArgs([trade])}'>
    <span class="showroom-entry-kicker">${esc(title)}</span>
    <strong>${trade === "estate" ? ppT("Toutes les agences de l'île et leurs biens", "Every agency on the island and its properties") : ppT("Tous les loueurs de l'île et leur flotte", "Every rental company on the island and its fleet")}</strong>
    <span class="showroom-entry-cta">${n ? ppT(`Voir les ${n} agence${n === 1 ? "" : "s"}`, `See ${n} agenc${n === 1 ? "y" : "ies"}`) : ppT("Découvrir", "Discover")} &rsaquo;</span>
  </button>`;
}
