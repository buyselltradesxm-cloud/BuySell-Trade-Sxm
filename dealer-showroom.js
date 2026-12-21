/* Buy Sell Trade Sxm -- Showrooms: Vehicles > Dealer inventory, and Car rentals.
 *
 * Loaded after app-index.js / app-marketplace.js and pro-studio.js; uses their
 * globals (state, L, esc, idKey, dataArgs, titleFor, cardMediaFor,
 * listingPriceHTML, vehicleDataFor, hasActiveProSubscription, SUBCATS, ...).
 * Dealer inventory is for Pro accounts only: the post form disables the choice
 * and the database refuses it (supabase/dealer-showroom.sql). Car rentals stay
 * open to everyone; Pro agencies are shown first with their badge.
 * The iPhone and Android apps draw the same showrooms natively. */

const SHOWROOM_SUB = "dealer-inventory";
let showroomSeller = ""; // seller picked in the dealer / agency row, "" = all

function showroomFr(){ return state.lang === "fr"; }
function showroomMode(){
  if(state.cat === "voit" && state.subcat === SHOWROOM_SUB) return "dealer";
  if(state.cat === "locvoit") return "rental";
  return "";
}
function showroomActive(){ return !!showroomMode(); }

// Vehicles home: a banner that opens the dealer showroom.
function showroomEntryHTML(){
  const fr = showroomFr();
  const cars = L.filter(l => l.sub === SHOWROOM_SUB && passesFilters(l)).length;
  return `<button type="button" class="showroom-entry" data-click="openDealerShowroom">
    <span class="showroom-entry-kicker">${fr ? "Showroom concessionnaires" : "Dealer showroom"}</span>
    <strong>${fr ? "Les voitures des concessionnaires Pro de l'île" : "Cars from the island's Pro dealers"}</strong>
    <span class="showroom-entry-cta">${cars ? (fr ? `Voir les ${cars} voitures` : `See ${cars} car${cars === 1 ? "" : "s"}`) : (fr ? "Découvrir le showroom" : "Visit the showroom")} &rsaquo;</span>
  </button>`;
}

function openDealerShowroom(){
  state.cat = "voit";
  state.subcat = SHOWROOM_SUB;
  showroomSeller = "";
  buildCats();
  buildFilters();
  render();
  requestAnimationFrame(() => document.querySelector(".showroom-hero")?.scrollIntoView({behavior:"smooth", block:"start"}));
}

function pickShowroomSeller(id){
  showroomSeller = showroomSeller === id ? "" : id;
  render();
}

// Pro dealers add cars in Studio Pro; everyone else is shown the Pro plans (dealers) or the post form (rentals).
function showroomAction(mode){
  if(hasActiveProSubscription(state.user) && typeof openProStudio === "function") return openProStudio();
  return mode === "dealer" ? openPricingInfo() : openPostModal();
}

const SHOWROOM_TEXT = {
  inspection:["Contrôle OK", "Inspected"], financing:["Financement", "Financing"], "trade-in":["Reprise", "Trade-in"],
  delivery:["Livraison", "Delivery"], "test-drive":["Essai", "Test drive"], registration:["Immatriculation prise en charge", "Registration handled"], insurance:["Aide à l'assurance", "Insurance assistance"], ac:["Climatisation", "Air conditioning"], "4x4":["4x4", "4x4"],
  convertible:["Cabriolet", "Convertible"], "child-seat":["Siège enfant", "Child seat"], carplay:["CarPlay", "CarPlay"],
  "airport-sxm":["Aéroport Juliana", "Juliana Airport"], "airport-gce":["Aéroport Grand Case", "Grand Case Airport"],
  port:["Port", "Port"], hotel:["À l'hôtel", "At your hotel"]
};
const showroomWord = (key) => SHOWROOM_TEXT[key]?.[showroomFr() ? 0 : 1];

// Selling points from the Studio Pro forms (details.f).
function showroomPerks(l, mode){
  const fr = showroomFr();
  const f = l.details?.f || {};
  const list = (key) => (Array.isArray(f[key]) ? f[key] : []).map(showroomWord).filter(Boolean);
  const text = (value) => typeof value === "string" ? value.trim().slice(0, 24) : "";
  const perks = mode === "rental" ? [...list("handover"), ...list("equipment")] : list("perks");
  if(mode === "rental" && text(f.km)) perks.unshift(`${fr ? "Km" : "Mileage"} ${text(f.km)}`);
  if(mode === "dealer" && text(f.warranty)) perks.unshift(`${fr ? "Garantie" : "Warranty"} ${text(f.warranty)}`);
  return perks.slice(0, 4);
}

function showroomSpecs(l, mode){
  const fr = showroomFr();
  const v = vehicleDataFor(l);
  const f = l.details?.f || {};
  const fuels = {gas:["Essence", "Gas"], diesel:["Diesel", "Diesel"], hybrid:["Hybride", "Hybrid"], electric:["Électrique", "Electric"]};
  const gears = {automatic:["Auto", "Auto"], manual:["Manuelle", "Manual"]};
  const year = v.year || f.year, gear = v.transmission || f.transmission, fuel = v.fuel || f.fuel;
  if(mode === "rental"){
    const type = (SUBCATS.locvoit?.groups || []).flatMap(g => g.items).find(s => s.id === l.sub);
    const seats = Number(f.seats);
    return [type?.[fr ? "fr" : "en"], seats > 0 ? `${seats} ${fr ? "places" : "seats"}` : "", gears[gear]?.[fr ? 0 : 1], fuels[fuel]?.[fr ? 0 : 1]].filter(Boolean);
  }
  const km = Number(String(v.km || "").replace(/\s/g, ""));
  return [year, km > 0 ? `${km.toLocaleString(fr ? "fr-FR" : "en-US")} km` : "", gears[gear]?.[fr ? 0 : 1], fuels[fuel]?.[fr ? 0 : 1]].filter(Boolean);
}

function showroomSellerName(l, mode){
  const fr = showroomFr();
  return l.sellerName || (mode === "rental" ? (fr ? "Loueur" : "Rental") : (fr ? "Concessionnaire" : "Dealer"));
}
const showroomSellerKey = (l, mode) => l.sellerId || showroomSellerName(l, mode);

function showroomCardHTML(l, mode){
  const fr = showroomFr();
  const id = idKey(l.id);
  const media = cardMediaFor(l);
  const specs = showroomSpecs(l, mode);
  const perks = showroomPerks(l, mode);
  const isFav = state.favs.has(id);
  const badge = mode === "dealer" ? (fr ? "Concessionnaire Pro" : "Pro dealer") : l.pro ? (fr ? "Agence Pro" : "Pro agency") : "";
  return `<article class="showroom-card${badge ? " is-pro" : ""}" data-click="openListing" data-click-args='${dataArgs([id])}' tabindex="0" data-keydown="showroomCardKey" data-keydown-args='${dataArgs(["__EVENT__", id])}'>
    <div class="showroom-photo">
      <img src="${esc(media.img)}" alt="${esc(media.alt)}" loading="lazy">
      ${badge ? `<span class="showroom-badge">&#10003; ${badge}</span>` : ""}
      <button type="button" class="fav" aria-pressed="${isFav}" data-favorite-id="${esc(id)}"
        aria-label="${isFav ? (fr ? "Retirer des favoris" : "Remove from favourites") : (fr ? "Ajouter aux favoris" : "Add to favourites")}"
        data-click="toggleFav" data-click-args='${dataArgs([id, "__THIS__", "__EVENT__"])}'>${isFav ? "&#9829;" : "&#9825;"}</button>
    </div>
    <div class="showroom-body">
      <span class="showroom-dealer">${esc(showroomSellerName(l, mode))}</span>
      <h3>${esc(titleFor(l))}</h3>
      ${specs.length ? `<p class="showroom-specs">${specs.map(s => `<span>${esc(s)}</span>`).join("")}</p>` : ""}
      ${perks.length ? `<p class="showroom-perks">${perks.map(p => `<span>&#10003; ${esc(p)}</span>`).join("")}</p>` : ""}
      <div class="showroom-foot">
        <span class="showroom-price">${listingPriceHTML(l)}</span>
        <span class="showroom-cta">${mode === "rental" ? (fr ? "Réserver" : "Book") : (fr ? "Voir la voiture" : "View car")} &rsaquo;</span>
      </div>
      <span class="showroom-area">${listingLocationHTML(l.area)}</span>
    </div>
  </article>`;
}

function showroomCardKey(e, id){
  if(!e.target.matches(".showroom-card")) return; // the heart button handles its own keys
  if(e.key === "Enter" || e.key === " "){ e.preventDefault(); openListing(id); }
}

const SHOWROOM_COPY = {
  dealer:{kicker:["Showroom concessionnaires", "Dealer showroom"],
    title:["Les voitures des concessionnaires Pro de Saint-Martin", "Cars from Pro dealers across St. Martin"],
    text:["Des professionnels vérifiés : garantie, financement et reprise selon le garage.", "Verified businesses: warranty, financing and trade-in, depending on the dealer."],
    sellers:[["concessionnaire", "concessionnaires"], ["dealer", "dealers"]],
    pro:["Ajouter mes voitures", "Add my cars"], join:["Concessionnaire ? Passez Pro", "A dealer? Go Pro"],
    empty:[["Le showroom ouvre bientôt", "Les premiers concessionnaires Pro y présenteront leurs voitures."], ["The showroom opens soon", "The first Pro dealers will show their cars here."]]},
  rental:{kicker:["Location de voitures", "Car rentals"],
    title:["Louez votre voiture à Saint-Martin", "Rent your car in St. Martin"],
    text:["Agences de l'île, prix par jour et par semaine, remise à l'aéroport selon l'agence.", "Island agencies, daily and weekly rates, airport hand-over depending on the agency."],
    sellers:[["agence", "agences"], ["agency", "agencies"]],
    pro:["Ajouter ma flotte", "Add my fleet"], join:["Loueur ? Publiez votre flotte", "A rental agency? List your fleet"],
    empty:[["Aucune voiture à louer pour ces critères", "Essayez un autre type de véhicule ou une autre zone."], ["No rental cars for these filters", "Try another vehicle type or area."]]}
};

// The whole grid when a showroom is open.
function showroomHTML(list){
  const mode = showroomMode() || "dealer";
  const fr = showroomFr(), i = fr ? 0 : 1, copy = SHOWROOM_COPY[mode];
  // Rentals: Pro agencies first, otherwise the chosen sort order is kept.
  const all = mode === "rental" ? [...list.filter(l => l.pro), ...list.filter(l => !l.pro)] : list;
  const sellers = new Map();
  all.forEach(l => {
    const key = showroomSellerKey(l, mode);
    const s = sellers.get(key) || {name:showroomSellerName(l, mode), count:0, pro:false};
    s.count++;
    s.pro = s.pro || !!l.pro;
    sellers.set(key, s);
  });
  if(showroomSeller && !sellers.has(showroomSeller)) showroomSeller = "";
  const cars = showroomSeller ? all.filter(l => showroomSellerKey(l, mode) === showroomSeller) : all;
  const count = (n, words) => `<b>${n}</b> ${words[n > 1 ? 1 : 0]}`;
  const action = hasActiveProSubscription(state.user) ? copy.pro[i] : copy.join[i];
  const hero = `<section class="showroom-hero">
    <span class="showroom-kicker">${copy.kicker[i]}</span>
    <h2>${copy.title[i]}</h2>
    <p>${copy.text[i]}</p>
    <div class="showroom-stats">
      <span>${count(all.length, fr ? ["voiture", "voitures"] : ["car", "cars"])}</span>
      <span>${count(sellers.size, copy.sellers[i])}</span>
    </div>
    <button type="button" class="showroom-action" data-click="showroomAction" data-click-args='${dataArgs([mode])}'>${action}</button>
  </section>`;
  const row = sellers.size > 1 ? `<div class="showroom-dealers" role="group" aria-label="${esc(copy.sellers[i][1])}">
    ${[...sellers].map(([key, s]) => `<button type="button" aria-pressed="${showroomSeller === key}" data-click="pickShowroomSeller" data-click-args='${dataArgs([key])}'>
      <span class="showroom-initial${s.pro ? " is-pro" : ""}" aria-hidden="true">${esc(s.name.trim().charAt(0).toUpperCase() || "?")}</span>${esc(s.name)} <small>${s.count}</small></button>`).join("")}
  </div>` : "";
  const body = cars.length
    ? `<div class="showroom-list">${cars.map(l => showroomCardHTML(l, mode)).join("")}</div>`
    : `<div class="showroom-empty"><b>${copy.empty[i][0]}</b>${copy.empty[i][1]}</div>`;
  return hero + row + body;
}
