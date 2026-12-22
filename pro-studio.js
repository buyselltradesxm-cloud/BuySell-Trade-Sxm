/* Buy Sell Trade Sxm -- Studio Pro: the posting space for subscribed businesses.
 *
 * Shared by index.html and marketplace.html, loaded after app-index.js /
 * app-marketplace.js: it uses their globals (state, L, userListings, SB, esc,
 * dataArgs, showToast, openModal, closeModal, ...). Handlers are top-level
 * functions so the delegated data-click/data-input dispatcher finds them.
 *
 * Each activity is a template: shared fields (filled once for the whole batch)
 * and item fields (one card per offer). Extra fields are stored in the
 * listing's `details` JSON column and rendered escaped by proDetailsHTML(). */

const STUDIO_DRAFT_KEY = "proStudioDraft";
const STUDIO_MAX_ITEMS = 20;
const STUDIO_MAX_LINES = 40;
const STUDIO_MAX_PHOTOS = 20; // Studio Pro is for Pro plans only, which get 20 photos per listing
// Keys stored on the listing itself rather than in details.f.
// website belongs to the business profile: the form only edits it (studioSaveWebsite).
const STUDIO_LISTING_KEYS = new Set(["title", "price", "desc", "area", "phone", "cur", "website"]);
const STUDIO_VEHICLE_KEYS = new Set(["year", "km", "color", "fuel", "transmission"]);

function tr(pair){ return Array.isArray(pair) ? pair[state.lang === "fr" ? 0 : 1] : (pair || ""); }

/* ---------------- field and option catalogue ---------------- */
const SF = {
  text:(k, l, o={})=>({k, t:"text", l, ...o}),
  num:(k, l, o={})=>({k, t:"num", l, ...o}),
  money:(k, l, o={})=>({k, t:"money", l, ...o}),
  date:(k, l, o={})=>({k, t:"date", l, ...o}),
  url:(k, l, o={})=>({k, t:"url", l, ...o}),
  chips:(k, l, opts, o={})=>({k, t:"chips", l, o:opts, ...o}),
  choice:(k, l, opts, o={})=>({k, t:"choice", l, o:opts, ...o}),
  // Services of one business: tick one or more, the ad is listed under each (studioPlaces); the first ticked is its main one.
  several:(k, l, opts, o={})=>({k, t:"chips", l, o:opts, req:true, many:true, ...o}),
  days:(k, l)=>({k, t:"days", l, o:STUDIO_DAYS}),
  hours:(k, l)=>({k, t:"hours", l}),
  lines:(k, l, cols, o={})=>({k, t:"lines", l, cols, ...o}),
  title:(l, ph)=>({k:"title", t:"text", l, ph, req:true, max:140}),
  desc:()=>({k:"desc", t:"textarea", l:["Description (facultatif)", "Description (optional)"]}),
  area:(l=["Zone", "Area"])=>({k:"area", t:"area", l, req:true}),
  phone:(l=["Téléphone / WhatsApp", "Phone / WhatsApp"])=>({k:"phone", t:"tel", l}),
  cur:()=>({k:"cur", t:"choice", l:["Devise", "Currency"], o:[["usd", "USD $", "USD $"], ["eur", "EUR €", "EUR €"]]})
};
const STUDIO_DAYS = [["mon","Lun","Mon"],["tue","Mar","Tue"],["wed","Mer","Wed"],["thu","Jeu","Thu"],["fri","Ven","Fri"],["sat","Sam","Sat"],["sun","Dim","Sun"]];
const STUDIO_LANGS = [["fr","Français","French"],["en","Anglais","English"],["nl","Néerlandais","Dutch"],["es","Espagnol","Spanish"],["kreyol","Créole","Creole"]];
const STUDIO_FUEL = [["gas","Essence","Gasoline"],["diesel","Diesel","Diesel"],["hybrid","Hybride","Hybrid"],["electric","Électrique","Electric"]];
const STUDIO_TRANS = [["automatic","Automatique","Automatic"],["manual","Manuelle","Manual"]];
const STUDIO_AC = ["ac","Climatisation","Air conditioning"];
const STUDIO_ROAD = ["car","van","truck"]; // vehicle kinds with car-style specs

// Concierge and island tours in Car rentals: no car details.
const isRentalService = (v)=>RENTAL_SERVICE_SUBS.has(v?.rentalType);
const carOnly = (f)=>({...f, when:(v)=>!isRentalService(v)});

// Parts & garage: a shop can tick both. Then it is one ad for the business, without the questions about a single part.
const hasParts = (shared)=>!!shared?.offer?.includes("part");
const hasGarage = (shared)=>!!shared?.offer?.includes("garage");
const isPart = (shared)=>hasParts(shared) && !hasGarage(shared);
const fitsVehicle = (shared)=>[].concat(shared.kind || []).some(k=>k !== "helmets-gear");

const STUDIO_TEMPLATES = [
  // Short form (owner, 2026-12-21): the car first, price optional; "more" fields are folded under "More details".
  {id:"location", icon:"car", cat:"locvoit", multi:true, vehicle:true, itemsFirst:true,
    l:["Location de voitures","Car rentals"], s:["Votre flotte de location","Your rental fleet"],
    sub:(v)=>v.rentalType || "rental-car",
    one:["offre","offer"], many:["offres","offers"], add:["Ajouter une offre","Add another"], unit:(v)=>v.rentalType === "rental-tour" ? ["/ pers.","/ person"] : isRentalService(v) ? null : ["/ jour","/ day"],
    shared:[SF.area(["Lieu de retrait","Pick-up area"]),
      SF.phone(["WhatsApp de réservation","Booking WhatsApp"]),
      SF.cur(),
      SF.chips("handover",["Remise du véhicule","Vehicle hand-over"],[["airport-sxm","Aéroport Juliana","Juliana Airport"],["airport-gce","Aéroport Grand Case","Grand Case Airport"],["port","Port","Port"],["hotel","À l'hôtel","At your hotel"]], {more:true}),
      SF.text("deposit",["Caution","Deposit"],{half:true, ph:["Ex. 500 $","E.g. $500"], more:true}),
      SF.text("minAge",["Âge minimum","Minimum age"],{half:true, ph:["Ex. 21 ans","E.g. 21"], more:true}),
      SF.chips("included",["Inclus dans le prix","Included in the price"],[["insurance","Assurance de base","Basic insurance"],["unlimited","Kilométrage illimité","Unlimited mileage"],["assistance","Assistance 24/7","24/7 roadside assistance"],["second-driver","2e conducteur gratuit","Free second driver"],["free-cancel","Annulation gratuite","Free cancellation"]], {more:true}),
      SF.choice("fuelPolicy",["Carburant","Fuel policy"],[["same","Rendu au même niveau","Return at same level"],["full","Plein à plein","Full to full"]], {more:true}),
      {...SF.hours("hours",["Horaires de l'agence","Opening hours"]), more:true}],
    item:[SF.choice("rentalType",["Type de location","Rental type"],SUBCATS.locvoit.groups[0].items.map(s=>[s.id,s.fr,s.en])),
      {...SF.title(["Marque et modèle","Make and model"],["Ex. Toyota Yaris 2022","E.g. Toyota Yaris 2022"]), when:(v)=>!isRentalService(v)},
      {...SF.title(["Titre","Title"],["Ex. Tour de l'île en minibus","E.g. Island tour by minibus"]), when:isRentalService},
      SF.money("price",["Prix (facultatif)","Price (optional)"],{half:true, ph:["Sur demande","On request"], when:isRentalService}),
      carOnly(SF.money("price",["Prix / jour (facultatif)","Price / day (optional)"],{half:true, ph:["Sur demande","On request"]})),
      carOnly(SF.num("seats",["Places","Seats"],{half:true})),
      carOnly(SF.choice("transmission",["Boîte de vitesses","Transmission"],STUDIO_TRANS)),
      SF.desc(),
      carOnly(SF.money("week",["Tarif par semaine (7 jours)","Weekly rate (7 days)"],{half:true, more:true, opt:true})),
      carOnly(SF.money("month",["Tarif par mois","Monthly rate"],{half:true, more:true, opt:true})),
      carOnly(SF.num("year",["Année","Year"],{half:true, more:true})), carOnly(SF.num("doors",["Portes","Doors"],{half:true, more:true})),
      carOnly(SF.choice("fuel",["Carburant","Fuel"],STUDIO_FUEL, {more:true})),
      carOnly(SF.chips("equipment",["Équipements","Equipment"],[STUDIO_AC,["4x4","4x4","4x4"],["convertible","Cabriolet","Convertible"],["child-seat","Siège enfant","Child seat"],["carplay","CarPlay / Android Auto","CarPlay / Android Auto"]], {more:true})),
      carOnly(SF.text("km",["Kilométrage inclus","Included mileage"],{ph:["Ex. Illimité","E.g. Unlimited"], more:true}))]},

  // One ad for the whole rental business, no car details (owner, 2026-12-21). It fills the public page (pro-page.js).
  // Opened from the "Car rentals" tile, so it has no tile of its own.
  {id:"rentalbiz", icon:"car", cat:"locvoit", hidden:true, biz:"location",
    modes:[["Une seule annonce pour toute la flotte.","One ad for your whole fleet."],["Ajouter une par une","Add one by one"],["Voitures, conciergerie, tours de l'île.","Cars, concierge, island tours."]],
    l:["Entreprise de location","Car rental business"], s:["",""], sub:()=>"rental-car",
    one:["ma page","my page"], many:["pages","pages"], add:["",""], unit:["/ jour","/ day"],
    shared:[SF.area(["Zone principale","Main area"]), SF.phone(["WhatsApp de réservation","Booking WhatsApp"]), SF.cur(),
      {...SF.hours("hours",["Horaires","Opening hours"]), more:true}],
    item:[SF.title(["Nom de l'entreprise","Business name"],["Ex. Island Car Rental","E.g. Island Car Rental"]),
      SF.chips("fleet",["Véhicules (facultatif)","Vehicles (optional)"],[["economy","Économiques","Economy"],["suv","SUV / 4x4","SUV / 4x4"],["seven","7 places et plus","7+ seats"],["luxury","Luxe","Luxury"],["convertible","Cabriolets","Convertibles"],["pickup","Pick-up","Pickups"],["van","Minibus","Vans"],["scooter","Scooters / quads","Scooters / ATVs"],["driver","VIP avec chauffeur","VIP with driver"]]),
      SF.chips("handover",["Livraison (facultatif)","Delivery (optional)"],[["airport-sxm","Aéroport Juliana","Juliana Airport"],["airport-gce","Aéroport Grand Case","Grand Case Airport"],["port","Port","Port"],["hotel","À l'hôtel","At your hotel"]]),
      SF.money("price",["Prix à partir de, par jour (facultatif)","Price from, per day (optional)"],{ph:["Vide = prix sur demande","Empty = price on request"]}),
      SF.desc(),
      SF.chips("included",["Inclus","Included"],[["insurance","Assurance de base","Basic insurance"],["unlimited","Kilométrage illimité","Unlimited mileage"],["assistance","Assistance 24/7","24/7 roadside assistance"],["second-driver","2e conducteur gratuit","Free second driver"],["child-seat","Siège enfant","Child seat"],["free-cancel","Annulation gratuite","Free cancellation"]],{more:true}),
      SF.text("deposit",["Caution","Deposit"],{half:true, ph:["Ex. 500 $","E.g. $500"], more:true}),
      SF.text("minAge",["Âge minimum","Minimum age"],{half:true, ph:["Ex. 21 ans","E.g. 21"], more:true})]},

  {id:"vehicles", icon:"tag", cat:"voit", multi:true, vehicle:true,
    l:["Véhicules à vendre","Vehicles for sale"], s:["Voitures, motos, bateaux","Cars, motorbikes, boats"],
    one:["véhicule","vehicle"], many:["véhicules","vehicles"], add:["Ajouter un véhicule","Add a vehicle"],
    shared:[SF.area(),
      SF.text("warranty",["Garantie","Warranty"],{ph:["Ex. 6 mois","E.g. 6 months"]}),
      SF.chips("perks",["Nos services (facultatif)","Our services (optional)"],[["financing","Financement disponible","Financing available"],["registration","Immatriculation prise en charge","Registration handled for you"],["insurance","Accompagnement assurance","Insurance assistance"],["trade-in","Reprise de votre véhicule","Trade-ins welcome"],["delivery","Livraison partout sur l'île","Island-wide delivery"]]),
      SF.hours("hours",["Horaires du garage","Opening hours"]),
      SF.cur(), SF.phone()],
    item:[SF.choice("kind",["Type","Type"],[["car","Voiture","Car",{cat:"voit",sub:"car-sale"}],["van","Fourgon / fourgonnette","Van",{cat:"voit",sub:"van-sale"}],["truck","Camion","Truck",{cat:"voit",sub:"truck-sale"}],["moto","Moto","Motorbike",{cat:"scoot",sub:"motorbike-sale"}],["scooter","Scooter","Scooter",{cat:"scoot",sub:"scooter-sale"}],["boat","Bateau","Boat",{cat:"bat",sub:"boat-sale"}],["jetski","Jet-ski","Jet ski",{cat:"bat",sub:"jet-ski-sale"}]],{req:true}),
      SF.choice("showroom",["Où publier","Where to publish"],[["yes","Showroom concessionnaires","Dealer showroom",{sub:"dealer-inventory"}],["no","Annonce classique","Regular listing"]],{req:true,when:(v)=>["car","van","truck"].includes(v.kind)}),
      SF.title(["Marque et modèle","Make and model"],["Ex. Kia Picanto","E.g. Kia Picanto"]),
      SF.num("year",["Année","Year"],{half:true}), SF.num("km",["Kilométrage (km)","Mileage (km)"],{half:true}),
      SF.choice("transmission",["Boîte de vitesses","Transmission"],STUDIO_TRANS),
      SF.choice("fuel",["Carburant","Fuel"],STUDIO_FUEL),
      SF.text("color",["Couleur","Colour"],{half:true}), SF.num("owners",["Propriétaires","Previous owners"],{half:true}),
      SF.choice("condition",["État","Condition"],[["new","Neuf","New"],["used","Occasion","Used"]],{when:(v)=>!["boat","jetski"].includes(v.kind)}),
      SF.choice("origin",["Origine","Origin"],[["island","Véhicule de l'île","Island car"],["us","Import USA","US import"],["japan","Import Japon","Japan import"],["europe","Import Europe","Europe import"]],{when:(v)=>STUDIO_ROAD.includes(v.kind)}),
      SF.choice("body",["Carrosserie","Body type"],[["suv","SUV / 4x4","SUV"],["sedan","Berline","Sedan"],["hatchback","Citadine / compacte","Hatchback"],["pickup","Pick-up","Pickup"],["minivan","Monospace","Minivan"],["coupe","Coupé","Coupe"],["convertible","Cabriolet","Convertible"],["wagon","Break","Wagon"]],{when:(v)=>v.kind === "car"}),
      SF.choice("drive",["Motricité","Drive"],[["2wd","2 roues motrices","2WD"],["4wd","4x4 / intégrale","4x4 / AWD"]],{when:(v)=>STUDIO_ROAD.includes(v.kind)}),
      SF.text("engine",["Moteur","Engine"],{half:true, ph:["Ex. 2.0 L","E.g. 2.0 L"], when:(v)=>v.kind !== "jetski"}),
      SF.num("seats",["Places","Seats"],{half:true, when:(v)=>STUDIO_ROAD.includes(v.kind)}),
      SF.chips("features",["Équipements","Features"],[STUDIO_AC,["camera","Caméra de recul","Backup camera"],["sensors","Radars de recul","Parking sensors"],["carplay","CarPlay / Android Auto","CarPlay / Android Auto"],["bluetooth","Bluetooth","Bluetooth"],["navigation","GPS","Navigation"],["leather","Sièges cuir","Leather seats"],["sunroof","Toit ouvrant","Sunroof"],["cruise","Régulateur de vitesse","Cruise control"],["keyless","Démarrage sans clé","Keyless start"],["alloys","Jantes alliage","Alloy wheels"],["third-row","3e rang de sièges","Third-row seats"]],{when:(v)=>STUDIO_ROAD.includes(v.kind)}),
      SF.text("ref",["Référence stock (facultatif)","Stock number (optional)"],{half:true}),
      SF.num("length",["Longueur (pieds)","Length (feet)"],{half:true, when:(v)=>["boat","jetski"].includes(v.kind)}),
      SF.num("engineHours",["Heures moteur","Engine hours"],{half:true, when:(v)=>["boat","jetski"].includes(v.kind)}),
      SF.money("price",["Prix","Price"],{req:true}), SF.desc()]},

  // Parts shops and garages (owner, 2026-12-21). The first choice decides which questions show.
  {id:"parts", icon:"wrench", cat:"voit", multi:true, bulkPhotos:true,
    l:["Pièces & garage","Parts & garage"], s:["Pièces auto et moto, réparations","Car and motorbike parts, repairs"],
    one:["article","item"], many:["articles","items"], add:["Ajouter un article","Add another"],
    shared:[SF.several("offer",["Type","Type"],[["part","Pièces & accessoires","Parts & accessories"],["garage","Services de garage","Garage services"]],{}),
      SF.several("kind",["Rayon","Department"],[["auto-parts","Pièces auto","Car parts",{cat:"voit",sub:"auto-parts"}],["car-accessories","Pneus, jantes & accessoires","Tyres, rims & accessories",{cat:"voit",sub:"car-accessories"}],["motorbike-parts","Pièces moto & scooter","Motorbike & scooter parts",{cat:"scoot",sub:"motorbike-parts"}],["helmets-gear","Casques & équipement","Helmets & riding gear",{cat:"scoot",sub:"helmets-gear"}],["truck-parts","Pièces utilitaires","Truck parts",{cat:"voit",sub:"truck-parts"}],["marine-parts","Pièces bateau & jet-ski","Boat & jet ski parts",{cat:"bat",sub:"marine-parts"}]],{when:hasParts}),
      SF.several("service",["Spécialité","Speciality"],[["mechanic","Mécanique auto","Car repair",{cat:"voit",sub:"mechanic"}],["scooter-mechanic","Réparation moto & scooter","Motorbike & scooter repair",{cat:"scoot",sub:"scooter-mechanic"}],["auto-body-repair","Carrosserie & peinture","Body & paint",{cat:"voit",sub:"auto-body-repair"}],["car-installations","Audio, éclairage & accessoires","Audio, lights & accessories",{cat:"voit",sub:"car-installations"}],["car-wash","Lavage & detailing","Car wash & detailing",{cat:"voit",sub:"car-wash"}],["towing","Dépannage & remorquage","Towing & roadside assistance",{cat:"voit",sub:"towing"}],["marine-service","Mécanique bateau & jet-ski","Boat & jet ski repair",{cat:"bat",sub:"marine-service"}]],{when:hasGarage}),
      SF.area(), SF.cur(), SF.phone(),
      SF.chips("partsPerks",["Services pièces","Parts services"],[["fitting","Montage possible","Fitting available"],["delivery","Livraison partout sur l'île","Island-wide delivery"],["order","Commande sur demande","Special orders welcome"],["trade","Tarifs garages & pros","Trade prices for garages"]],{when:hasParts, more:true}),
      SF.chips("garagePerks",["Services du garage","Garage extras"],[["quote","Devis gratuit","Free quote"],["diagnostic","Diagnostic électronique","Computer diagnostics"],["mobile","Déplacement à domicile","Mobile mechanic"],["towing","Dépannage & remorquage","Breakdown & towing"],["same-day","Intervention le jour même","Same-day service"]],{when:hasGarage, more:true}),
      SF.text("warranty",["Garantie","Warranty"],{half:true, ph:["Ex. 6 mois","E.g. 6 months"], more:true}),
      SF.text("address",["Adresse","Address"],{half:true, more:true}),
      {...SF.hours("hours",["Horaires","Opening hours"]), more:true}],
    item:[{...SF.title(["Nom de la pièce ou de l'article","Part or product name"],["Ex. Plaquettes de frein avant","E.g. Front brake pads"]), when:(v, shared)=>!hasGarage(shared)},
      {...SF.title(["Nom de l'entreprise ou du service","Business or service name"],["Ex. Garage du Port","E.g. Harbour Garage"]), when:(v, shared)=>hasGarage(shared)},
      SF.money("price",["Prix (facultatif)","Price (optional)"],{half:true, ph:["Sur demande","On request"], when:(v, shared)=>!hasGarage(shared)}),
      SF.money("price",["Prix à partir de (facultatif)","Price from (optional)"],{half:true, ph:["Sur demande","On request"], when:(v, shared)=>hasGarage(shared)}),
      SF.text("fits",["Compatible avec","Fits"],{ph:["Ex. Toyota Hilux 2015–2022","E.g. Toyota Hilux 2015–2022"], when:(v, shared)=>isPart(shared) && fitsVehicle(shared)}),
      SF.text("size",["Taille","Size"],{half:true, ph:["Ex. 205/55 R16 ou L","E.g. 205/55 R16 or L"], when:(v, shared)=>isPart(shared) && ["car-accessories","helmets-gear"].some(k=>shared.kind?.includes(k))}),
      SF.choice("cond",["État","Condition"],[["neuf","Neuf","New"],["tbe","Occasion, très bon état","Used, very good"],["bon","Occasion, bon état","Used, good"]],{when:(v, shared)=>isPart(shared)}),
      SF.lines("prestations",["Vos tarifs","Price list"],[["Service","Service"],["Prix","Price"]],{when:(v, shared)=>hasGarage(shared)}),
      SF.text("makes",["Marques prises en charge","Makes covered"],{ph:["Ex. Toutes marques","E.g. All makes"], when:(v, shared)=>hasGarage(shared)}),
      SF.desc(),
      SF.choice("quality",["Qualité","Quality"],[["original","Pièce d'origine","Original part"],["aftermarket","Qualité équivalente","Aftermarket"]],{when:(v, shared)=>isPart(shared) && fitsVehicle(shared), more:true}),
      SF.text("brand",["Marque","Brand"],{half:true, when:(v, shared)=>isPart(shared), more:true}),
      SF.text("ref",["Référence de la pièce","Part number"],{half:true, when:(v, shared)=>isPart(shared), more:true}),
      SF.num("stock",["Stock","Stock"],{half:true, when:(v, shared)=>isPart(shared), more:true})]},

  // The same for real estate: one ad for the whole agency, opened from the "Real estate" tile (owner, 2026-12-21).
  {id:"realbiz", icon:"home", cat:"immo", hidden:true, biz:"immo",
    modes:[["Une page pour toute votre agence.","One page for your whole agency."],["Ajouter des biens","Add properties one by one"],["Une annonce par bien.","One ad for each property."]],
    l:["Agence immobilière","Real estate agency"], s:["",""], sub:()=>"immo-other",
    one:["ma page","my page"], many:["pages","pages"], add:["",""], unit:()=>null,
    shared:[SF.area(["Bureau ou zone principale","Office or main area"]), SF.phone(["WhatsApp de l'agence","Agency WhatsApp"]), SF.cur(),
      {...SF.hours("hours",["Horaires","Opening hours"]), more:true}],
    item:[SF.title(["Nom de l'agence","Agency name"],["Ex. Island Homes","E.g. Island Homes"]),
      SF.chips("offers",["Vos services (facultatif)","Your services (optional)"],[["sale","Vente","Sales"],["rent","Location à l'année","Long-term rentals"],["seasonal","Location saisonnière","Vacation rentals"],["management","Gestion locative","Property management"],["valuation","Estimation gratuite","Free valuation"],["newbuild","Programmes neufs","New developments"],["business","Commerces et bureaux","Shops and offices"]]),
      SF.chips("ptypes",["Types de biens (facultatif)","Property types (optional)"],[["apartment","Appartements","Apartments"],["villa","Villas","Villas"],["house","Maisons","Houses"],["studio","Studios","Studios"],["land","Terrains","Land"],["commercial","Locaux commerciaux","Commercial"]]),
      SF.chips("zones",["Secteurs couverts (facultatif)","Areas covered (optional)"],[["fr","Côté français","French side"],["nl","Côté hollandais","Dutch side"],["anguilla","Anguilla","Anguilla"],["barths","Saint-Barthélemy","St. Barts"]]),
      SF.money("saleFrom",["Ventes à partir de (facultatif)","Sales from (optional)"],{half:true}),
      SF.money("rentFrom",["Loyers dès, par mois (facultatif)","Rentals from, per month (optional)"],{half:true}),
      SF.money("nightFrom",["Saisonnier dès, par nuit (facultatif)","Vacation from, per night (optional)"],{half:true}),
      SF.desc(),
      SF.chips("languages",["Langues parlées","Languages spoken"],[["en","Anglais","English"],["fr","Français","French"],["nl","Néerlandais","Dutch"],["es","Espagnol","Spanish"],["ht","Créole haïtien","Haitian Creole"],["it","Italien","Italian"]],{more:true}),
      SF.chips("extras",["Accompagnement","Support"],[["video","Visite vidéo","Video viewings"],["notary","Accompagnement notaire","Notary support"],["finance","Aide au financement","Financing help"],["abroad","Acheteurs à l'étranger","Overseas buyers"],["concierge","Conciergerie","Concierge"],["maintenance","Entretien et réparations","Maintenance and repairs"]],{more:true}),
      SF.text("fees",["Honoraires d'agence","Agency fees"],{half:true, ph:["Ex. 5 %","E.g. 5%"], more:true}),
      SF.text("licence",["N° carte professionnelle","Licence number"],{half:true, more:true})]},

  {id:"immo", icon:"home", cat:"immo", multi:true,
    l:["Immobilier","Real estate"], s:["Vente, location, saisonnier","Sale, rental, vacation"],
    one:["bien","property"], many:["biens","properties"], add:["Ajouter un bien","Add a property"],
    unit:(v)=>v.deal === "rent" ? ["/ mois","/ month"] : v.deal === "seasonal" ? ["/ nuit","/ night"] : null,
    sub:(v)=>{
      const p = v.ptype;
      if(p === "commercial") return "commercial";
      if(v.deal === "sale") return p === "land" ? "sale-land" : (p === "apartment" || p === "studio") ? "sale-apartment" : p ? "sale-house" : "sale";
      if(v.deal === "seasonal") return ({villa:"short-term-villa", house:"short-term-house", studio:"short-term-studio", apartment:"short-term-apartment"})[p] || "vacation-rental";
      return (p === "apartment" || p === "studio") ? "rent-apartment" : (p === "house" || p === "villa") ? "rent-house" : "rent";
    },
    shared:[SF.text("fees",["Honoraires d'agence","Agency fees"],{half:true, ph:["Ex. Inclus / 5 %","E.g. Included / 5%"]}),
      SF.text("licence",["N° carte professionnelle (facultatif)","Licence number (optional)"],{half:true}),
      SF.chips("services",["Services de l'agence","Agency services"],[["visits","Visites sur rendez-vous","Viewings by appointment"],["video","Visite vidéo possible","Video viewings"],["management","Gestion locative","Property management"],["valuation","Estimation gratuite","Free valuation"],["notary","Accompagnement notaire","Notary support"]]),
      SF.hours("hours",["Horaires de l'agence","Opening hours"]),
      SF.cur(), SF.phone()],
    item:[SF.choice("deal",["Transaction","Transaction"],[["sale","Vente","Sale"],["rent","Location à l'année","Long-term rental"],["seasonal","Saisonnier","Vacation rental"]],{req:true}),
      SF.choice("ptype",["Type de bien","Property type"],[["apartment","Appartement","Apartment"],["villa","Villa","Villa"],["house","Maison","House"],["studio","Studio","Studio"],["land","Terrain","Land"],["commercial","Local commercial","Commercial"]]),
      SF.title(["Titre","Title"],["Ex. T2 vue mer à Simpson Bay","E.g. 1-bed sea-view flat in Simpson Bay"]),
      SF.area(["Quartier","Neighbourhood"]),
      SF.num("bedrooms",["Chambres","Bedrooms"],{half:true}), SF.num("bathrooms",["Salles de bain","Bathrooms"],{half:true}),
      SF.num("surface",["Surface (m²)","Floor area (m²)"],{half:true}), SF.text("floor",["Étage","Floor"],{half:true}),
      SF.num("land",["Terrain (m²)","Land (m²)"],{half:true, when:(v)=>["villa","house","land","commercial"].includes(v.ptype)}),
      SF.num("parking",["Places de parking","Parking spaces"],{half:true, when:(v)=>v.ptype !== "land"}),
      SF.num("built",["Année de construction","Year built"],{half:true, when:(v)=>v.ptype !== "land"}),
      SF.num("guests",["Voyageurs max.","Max. guests"],{half:true, when:(v)=>v.deal === "seasonal"}),
      SF.chips("features",["Atouts","Features"],[["seaview","Vue mer","Sea view"],["pool","Piscine","Pool"],["furnished","Meublé","Furnished"],["parking","Parking","Parking"],STUDIO_AC,["secure","Résidence sécurisée","Gated residence"],["beach","Accès plage","Beach access"],
        ["garden","Jardin","Garden"],["terrace","Terrasse / balcon","Terrace / balcony"],["cistern","Citerne","Water cistern"],["generator","Groupe électrogène","Generator"],["shutters","Volets anticycloniques","Hurricane shutters"],["solar","Panneaux solaires","Solar panels"],["elevator","Ascenseur","Elevator"],["pets","Animaux acceptés","Pets allowed"],["wifi","Wi-Fi","Wi-Fi"]]),
      SF.text("ref",["Référence (facultatif)","Reference (optional)"],{half:true}),
      SF.money("price",["Prix ou loyer","Price or rent"],{half:true}), SF.text("charges",["Charges","Service charges"],{half:true}),
      SF.text("available",["Disponible","Available from"],{ph:["Ex. Immédiatement","E.g. Now"]}),
      SF.url("tour",["Lien visite virtuelle (facultatif)","Virtual tour link (optional)"]), SF.desc()]},

  {id:"restaurant", icon:"food", cat:"dining", multi:false,
    l:["Restaurant & bar","Restaurant & bar"], s:["Carte, horaires, réservation","Menu, hours, bookings"],
    one:["fiche","page"], many:["fiches","pages"],
    shared:[SF.area(), SF.phone(["Téléphone / WhatsApp pour réserver","Phone / WhatsApp for bookings"])],
    item:[SF.title(["Nom de l'établissement","Venue name"]),
      SF.several("type",["Type","Type"],[["restaurants","Restaurant","Restaurant",{sub:"restaurants"}],["bars","Bar","Bar",{sub:"bars"}],["beach-clubs","Beach club","Beach club",{sub:"beach-clubs"}],["cafes","Café","Café",{sub:"cafes"}],["snack-food-trucks","Snack / food truck","Snack / food truck",{sub:"snack-food-trucks"}],["nightclubs","Club","Club",{sub:"nightclubs"}]]),
      SF.chips("cuisine",["Cuisine","Cuisine"],[["creole","Créole","Creole"],["french","Française","French"],["seafood","Fruits de mer","Seafood"],["italian","Italienne","Italian"],["grill","Grillades","Grill"],["asian","Asiatique","Asian"],["vegetarian","Végétarien","Vegetarian"],["international","Internationale","International"]]),
      SF.choice("range",["Gamme de prix","Price range"],[["1","$","$"],["2","$$","$$"],["3","$$$","$$$"],["4","$$$$","$$$$"]]),
      SF.hours("hours",["Horaires","Opening hours"]),
      SF.chips("services",["Services","Services"],[["terrace","Terrasse","Terrace"],["seaview","Vue mer","Sea view"],["delivery","Livraison","Delivery"],["takeaway","À emporter","Takeaway"],["parking","Parking","Parking"],["live-music","Musique live","Live music"],["wheelchair","Accès fauteuil","Wheelchair access"],["booking","Réservation conseillée","Booking advised"]]),
      SF.lines("menu",["La carte","Menu"],[["Plat","Dish"],["Prix","Price"]]), SF.desc()]},

  {id:"excursion", icon:"compass", cat:"tourism", multi:true,
    l:["Excursions & activités","Tours & activities"], s:["Durée, départs, tarifs","Duration, departures, rates"],
    one:["activité","activity"], many:["activités","activities"], add:["Ajouter une activité","Add an activity"], unit:["/ adulte","/ adult"],
    shared:[SF.area(),
      SF.text("meeting",["Point de départ","Meeting point"],{ph:["Ex. Marina Fort Louis","E.g. Fort Louis Marina"]}),
      SF.chips("langs",["Langues parlées","Languages spoken"],STUDIO_LANGS),
      SF.text("cancel",["Annulation","Cancellation"],{ph:["Ex. Gratuite jusqu'à 24 h avant","E.g. Free up to 24 h before"]}),
      SF.cur(), SF.phone()],
    item:[SF.title(["Nom de l'activité","Activity name"]),
      SF.choice("type",["Type","Type"],[["boat-trips","Sortie bateau","Boat trip",{sub:"boat-trips"}],["diving-snorkeling","Plongée & snorkeling","Diving & snorkelling",{sub:"diving-snorkeling"}],["watersports","Jet-ski & nautique","Jet ski & water sports",{sub:"watersports"}],["guided-tours","Visite guidée","Guided tour",{sub:"guided-tours"}],["outdoor-adventures","Randonnée & aventure","Hiking & adventure",{sub:"outdoor-adventures"}],["wellness-spa","Spa & bien-être","Spa & wellness",{sub:"wellness-spa"}]],{req:true}),
      SF.choice("duration",["Durée","Duration"],[["short","1–3 h","1–3 h"],["half","½ journée","Half day"],["full","Journée","Full day"]]),
      SF.days("days",["Jours de départ","Departure days"]),
      SF.text("time",["Heure de départ","Departure time"],{half:true, ph:["Ex. 09:00","E.g. 9:00"]}),
      SF.num("group",["Groupe max","Max group"],{half:true}),
      SF.money("price",["Prix adulte","Adult price"],{half:true}), SF.money("child",["Prix enfant","Child price"],{half:true}),
      SF.text("private",["Privatisation","Private hire"],{ph:["Ex. Sur demande","E.g. On request"]}),
      SF.chips("included",["Inclus","Included"],[["lunch","Déjeuner","Lunch"],["drinks","Boissons","Drinks"],["gear","Matériel","Equipment"],["transfer","Transfert hôtel","Hotel transfer"],["photos","Photos","Photos"],["guide","Guide","Guide"]]), SF.desc()]},

  {id:"taxi", icon:"taxi", cat:"transport", multi:false,
    l:["Taxi & transferts","Taxis & transfers"], s:["Votre grille de trajets","Your route price list"],
    one:["fiche","page"], many:["fiches","pages"],
    shared:[SF.area(["Zone de départ habituelle","Usual base"]), SF.phone()],
    item:[SF.title(["Nom du service","Service name"],["Ex. Taxi Jean – transferts aéroport","E.g. Jean's Taxi – airport transfers"]),
      SF.several("service",["Service","Service"],[["taxi-driver","Taxi / chauffeur privé","Taxi / private driver",{sub:"taxi-driver"}],["airport-transfer","Transferts aéroport","Airport transfers",{sub:"airport-transfer"}],["port-transfer","Transferts port & croisières","Port & cruise transfers",{sub:"port-transfer"}],["group-shuttle","Navettes & groupes","Shuttles & groups",{sub:"group-shuttle"}]]),
      SF.choice("vehicleType",["Véhicule","Vehicle"],[["sedan","Berline","Sedan"],["suv","SUV","SUV"],["minibus","Minibus","Minibus"],["van-wheelchair","Van accessible fauteuil","Wheelchair van"]]),
      SF.num("passengers",["Passagers","Passengers"],{half:true}), SF.num("bags",["Valises","Suitcases"],{half:true}),
      SF.chips("options",["Options","Options"],[STUDIO_AC,["child-seat","Siège enfant","Child seat"],["24h","24 h / 24","24/7"],["sign","Accueil avec pancarte","Meet & greet sign"]]),
      SF.lines("routes",["Grille de tarifs","Route prices"],[["Trajet","Route"],["Prix","Price"]]),
      SF.text("night",["Supplément nuit","Night surcharge"],{half:true}), SF.text("extra",["Par passager en plus","Per extra passenger"],{half:true}),
      SF.chips("payment",["Paiement accepté","Payment accepted"],[["cash","Espèces","Cash"],["card","Carte","Card"],["transfer","Virement","Bank transfer"]]),
      SF.text("license",["Numéro de licence (facultatif)","Licence number (optional)"]), SF.desc()]},

  {id:"services", icon:"scissors", cat:"serv", multi:false,
    l:["Beauté & services","Beauty & services"], s:["Votre carte de prestations","Your service menu"],
    one:["fiche","page"], many:["fiches","pages"],
    shared:[SF.area(), SF.phone()],
    item:[SF.title(["Nom de votre activité","Business name"]),
      SF.several("activity",["Activité","Activity"],[["hairdresser","Coiffure","Hairdresser",{cat:"beauty",sub:"hairdresser"}],["barber","Barbier","Barber",{cat:"beauty",sub:"barber"}],["nails","Ongles","Nails",{cat:"beauty",sub:"nails"}],["makeup","Maquillage & soins","Make-up & skincare",{cat:"beauty",sub:"makeup"}],["cleaning","Ménage","Cleaning",{cat:"serv",sub:"cleaning"}],["plumber","Plomberie","Plumbing",{cat:"serv",sub:"plumber"}],["electrician","Électricité","Electrical",{cat:"serv",sub:"electrician"}],["gardening","Jardinage","Gardening",{cat:"serv",sub:"gardening"}],["construction-service","Travaux","Building work",{cat:"serv",sub:"construction-service"}],["mechanic-service","Mécanique","Mechanic",{cat:"serv",sub:"mechanic-service"}],["auto-body-repair","Carrosserie","Auto body repair",{cat:"voit",sub:"auto-body-repair"}],["moving-service","Déménagement","Moving",{cat:"serv",sub:"moving-service"}],["photographer","Photographe","Photographer",{cat:"serv",sub:"photographer"}],["web-it","Informatique & web","IT & web",{cat:"serv",sub:"web-it"}]]),
      SF.choice("where",["Où","Where"],[["salon","En salon / atelier","At the salon / shop"],["home","À domicile","At the client's home"],["both","Les deux","Both"]]),
      SF.text("zone",["Zone d'intervention","Service area"],{ph:["Ex. Toute l'île","E.g. Whole island"]}),
      SF.hours("hours",["Horaires","Opening hours"]),
      SF.lines("prestations",["Vos prestations","Your services"],[["Prestation","Service"],["Durée","Duration"],["Prix","Price"]]),
      SF.chips("perks",["Bon à savoir","Good to know"],[["free-quote","Devis gratuit","Free quote"],["same-day","Intervention le jour même","Same-day service"],["weekend","Disponible le week-end","Weekends"],["insured","Assuré","Insured"]]), SF.desc()]},

  {id:"boutique", icon:"bag", cat:"autres", multi:true, bulkPhotos:true,
    l:["Boutique & produits","Shop & products"], s:["Catalogue, stock, livraison","Catalogue, stock, delivery"],
    one:["produit","product"], many:["produits","products"], add:["Ajouter un produit","Add a product"],
    unit:(v, shared)=>shared.rayon === "food" ? ({kg:["/ kg","/ kg"], litre:["/ litre","/ litre"], portion:["/ portion","/ portion"]})[v.per] || null : null,
    shared:[SF.choice("rayon",["Rayon","Department"],[["elec","Électronique","Electronics",{cat:"elec"}],["mode","Mode","Fashion",{cat:"mode"}],["meub","Maison & meubles","Home & furniture",{cat:"meub"}],["menag","Électroménager","Appliances",{cat:"menag"}],["gaming","Gaming","Gaming",{cat:"gaming"}],["food","Alimentation & boissons","Food & drinks",{cat:"food"}],["pets","Animaux (accessoires)","Pet supplies",{cat:"pets",sub:"pet-supplies"}],["lois","Loisirs","Leisure",{cat:"lois"}],["pro","Matériel pro","Business gear",{cat:"pro"}],["autres","Autre","Other",{cat:"autres"}]],{req:true}),
      SF.chips("handover",["Remise au client","Hand-over"],[["pickup","Retrait en boutique","In-store pick-up"],["delivery","Livraison sur l'île","Island delivery"]]),
      SF.money("deliveryPrice",["Prix livraison","Delivery price"],{half:true}),
      SF.text("warranty",["Garantie","Warranty"],{half:true}),
      SF.text("address",["Adresse de la boutique","Shop address"]),
      SF.area(), SF.cur(), SF.phone()],
    item:[SF.title(["Nom du produit","Product name"]),
      SF.money("price",["Prix","Price"],{half:true, req:true}), SF.num("stock",["Stock","Stock"],{half:true}),
      SF.choice("cond",["État","Condition"],[["neuf","Neuf","New"],["tbe","Très bon état","Very good"],["bon","Bon état","Good"],["corr","État correct","Fair"]],{when:(v, shared)=>shared.rayon !== "food"}),
      SF.choice("per",["Prix par","Price per"],[["piece","Pièce","Item"],["kg","Kilo","Kilo"],["litre","Litre","Litre"],["portion","Portion","Portion"]],{when:(v, shared)=>shared.rayon === "food"}),
      SF.text("brand",["Marque (facultatif)","Brand (optional)"]), SF.desc()]},

  {id:"emploi", icon:"briefcase", cat:"job", multi:true,
    l:["Emploi","Jobs"], s:["Vos postes à pourvoir","Your open positions"],
    one:["poste","job"], many:["postes","jobs"], add:["Ajouter un poste","Add a job"],
    unit:(v)=>({hour:["/ heure","/ hour"], month:["/ mois","/ month"], year:["/ an","/ year"]})[v.period] || null,
    shared:[SF.area(), SF.text("apply",["Comment postuler","How to apply"],{ph:["Ex. Message, email ou sur place","E.g. Message, email or in person"]}), SF.cur(), SF.phone()],
    item:[SF.title(["Intitulé du poste","Job title"],["Ex. Serveur / serveuse","E.g. Waiter / waitress"]),
      SF.choice("sector",["Secteur","Industry"],SUBCATS.job.groups[0].items.map(s=>[s.id,s.fr,s.en,{sub:s.id}]),{req:true}),
      SF.choice("contract",["Type de poste","Job type"],[["full-time","Temps plein","Full time"],["part-time","Temps partiel","Part time"],["seasonal","Saisonnier","Seasonal"],["freelance","Mission / freelance","Freelance"],["internship","Stage","Internship"]],{req:true}),
      SF.money("price",["Salaire (facultatif)","Pay (optional)"],{half:true}),
      SF.choice("period",["Par","Per"],[["hour","Heure","Hour"],["month","Mois","Month"],["year","An","Year"]],{half:true}),
      SF.text("schedule",["Horaires","Working hours"],{ph:["Ex. Du soir, 5 j / 7","E.g. Evenings, 5 days a week"]}),
      SF.chips("langs",["Langues demandées","Languages required"],STUDIO_LANGS),
      SF.choice("experience",["Expérience","Experience"],[["none","Débutant accepté","No experience needed"],["1y","1 an","1 year"],["3y","3 ans et +","3+ years"]]), SF.desc()]},

  // Not offered as a Studio activity (hidden): the details the classic form asks for pets.
  {id:"animaux", hidden:true, icon:"paw", cat:"pets", multi:false,
    l:["Détails de l'animal","Animal details"], s:["",""], one:["animal","animal"], many:["animaux","animals"], add:["",""],
    shared:[], item:[SF.text("breed",["Race","Breed"],{half:true}), SF.text("age",["Âge","Age"],{half:true, ph:["Ex. 3 mois","E.g. 3 months"]}),
      SF.choice("sex",["Sexe","Sex"],[["male","Mâle","Male"],["female","Femelle","Female"]]),
      SF.choice("vaccinated",["Vacciné","Vaccinated"],[["yes","Oui","Yes"],["no","Non","No"],["partly","En partie","Partly"]])]},

  {id:"events", icon:"ticket", cat:"billet", multi:true,
    l:["Événements & billets","Events & tickets"], s:["Dates, tarifs par billet","Dates, ticket prices"],
    one:["événement","event"], many:["événements","events"], add:["Ajouter un événement","Add an event"],
    shared:[SF.area(), SF.text("venue",["Lieu","Venue"]),
      SF.text("minAge",["Âge minimum","Minimum age"],{half:true}), SF.text("dress",["Dress code","Dress code"],{half:true}),
      SF.cur(), SF.phone()],
    item:[SF.title(["Nom de l'événement","Event name"]),
      SF.date("date",["Date","Date"],{half:true}), SF.text("time",["Ouverture","Doors open"],{half:true, ph:["Ex. 22:00","E.g. 10 pm"]}),
      SF.lines("tickets",["Billets","Tickets"],[["Catégorie","Category"],["Prix","Price"]]),
      SF.money("price",["Prix à partir de","Price from"]), SF.desc()]}
];

const STUDIO_ICONS = {
  wrench:'<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z"/>',
  car:'<path d="M3 13l2-6h14l2 6v4H3z"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>',
  tag:'<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/>',
  home:'<path d="M3 11l9-7 9 7v9H3z"/><path d="M9 20v-6h6v6"/>',
  food:'<path d="M7 3v18M4 3v6a3 3 0 0 0 6 0V3M17 21V3c-2 2-3 5-3 8h3"/>',
  compass:'<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  taxi:'<path d="M3 14l2-6h14l2 6v4H3z"/><path d="M10 8V5h4v3"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
  scissors:'<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.5 8.5L20 20M8.5 15.5L20 4"/>',
  bag:'<path d="M5 8h14l-1 13H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  briefcase:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5h6v2M3 13h18"/>',
  ticket:'<path d="M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4z"/><path d="M14 7v10"/>',
  copy:'<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
  trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  camera:'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  back:'<path d="M15 18l-6-6 6-6"/>'
};
// Every activity can show the business website.
STUDIO_TEMPLATES.forEach(t=>t.shared.push(SF.url("website",["Site internet (facultatif)","Website (optional)"],{ph:["Ex. mon-entreprise.com","E.g. my-business.com"]})));
function studioIcon(name, size=22){
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${STUDIO_ICONS[name] || ""}</svg>`;
}

/* ---------------- state ---------------- */
// studio: {userId, tpl, shared:{}, items:[{v:{}, photos:[]}], open, editingId, busy}
// A photo is {dataUrl, file, thumbFile} before upload, {url, thumb} once stored.
let studio = null;
let studioHasDraft = false;

function studioTpl(id = studio?.tpl){ return STUDIO_TEMPLATES.find(t=>t.id === id) || null; }
function studioScope(scope, idx){ return scope === "s" ? studio.shared : studio.items[idx]?.v; }
function studioVisible(f, values, shared){ return !f.when || f.when(values || {}, shared || {}); }
function studioEmpty(v){
  if(Array.isArray(v)) return !v.some(x=>Array.isArray(x) ? x.some(c=>String(c || "").trim()) : String(x || "").trim());
  return v === undefined || v === null || String(v).trim() === "";
}
function studioOption(f, id){ return (f.o || []).find(o=>o[0] === id) || null; }
function studioNum(v){ const n = parseFloat(String(v ?? "").replace(",", ".")); return Number.isFinite(n) && n >= 0 ? n : 0; }
function studioMainActivity(){ try { return localStorage.getItem("bst-studio-main") || ""; } catch(e){ return ""; } }

// Local previews are our own compressed data:image URLs; stored photos go through safeUrl.
function studioImgSrc(p){
  return typeof p?.dataUrl === "string" && p.dataUrl.startsWith("data:image/") ? p.dataUrl : safeUrl(p?.thumb || p?.url);
}
function studioNewItem(){ return {v:{}, photos:[]}; }
function studioBizName(){ return String(state.user?.businessName || state.user?.name || "").trim(); }
// The whole-business template of an activity ("location" -> rentalbiz), or that template itself.
function studioBizTpl(id){ return STUDIO_TEMPLATES.find(t=>t.biz && (t.biz === id || t.id === id)) || null; }
// The seller's own business ad, if already published: one per activity, so it is edited, not duplicated.
function studioBizAd(id){ return L.find(l=>l.details?.tpl === id && isOwnListing(l)) || null; }
function studioBizOpen(id){
  const mine = studioBizAd(id);
  if(mine) openEditListing(mine.id); else studioPickTemplate(id);
}
function studioDefaults(tpl){
  const shared = {cur: state.cur === "eur" ? "eur" : "usd",
    phone: state.user?.businessWhatsapp || state.user?.businessPhone || "", website: state.user?.businessWebsite || ""};
  const first = studioNewItem();
  if(tpl.biz) first.v.title = studioBizName();
  return {userId: state.user?.id, tpl: tpl.id, shared, items:[first], open:0, editingId:null, busy:false};
}
function studioRemaining(){
  const limit = listingLimitFor(state.user);
  return Number.isFinite(limit) ? Math.max(0, limit - publicationUsageCountFor(state.user)) : Infinity;
}
function studioCanUse(){
  return state.user?.accountType === "business" && hasActiveProSubscription(state.user);
}

/* ---------------- opening / navigation ---------------- */
function openProStudio(){
  if(!state.user){ requireAccount("post"); return; }
  if(!studioCanUse()){ openPostModal(); return; } // Keeps the existing subscription gate and messages.
  if(studioRemaining() <= 0){
    showToast(publicationLimitMessage(listingLimitFor(state.user)));
    openPricingInfo();
    return;
  }
  closeModal("profileModal");
  if(!studio || studio.userId !== state.user.id || studio.editingId) studio = null;
  renderStudio();
  openModal("proStudioModal");
  if(window.Drafts){
    Drafts.peek(STUDIO_DRAFT_KEY).then(meta=>{ studioHasDraft = !!meta; if(!studio) renderStudio(); });
  }
}
function studioPickTemplate(id){
  const tpl = studioTpl(id);
  if(!tpl) return;
  try { localStorage.setItem("bst-studio-main", tpl.biz || id); } catch(e){}
  studio = studioDefaults(tpl);
  renderStudio();
}
function studioHome(){
  if(studio?.busy) return;
  // Leaving a batch keeps it as a draft instead of asking for a confirmation.
  if(studio && !studio.editingId && studioHasContent()) studioSaveDraft(true);
  studio = null;
  renderStudio();
}
function studioHasContent(){
  return !!studio && (studio.items.some(it=>it.photos.length || Object.entries(it.v).some(([k, v])=>!studioEmpty(v) && !(k === "title" && v === studioBizName()))));
}
function studioClassicForm(){
  closeModal("proStudioModal");
  editingListingId = null;
  buildPostForm();
  openModal("postModal");
  maybeOfferDraftRestore();
}
// Called by openEditListing: listings made in the Studio are edited in the Studio.
function openStudioEdit(listing){
  const tpl = studioTpl(listing?.details?.tpl);
  if(!tpl || !isOwnListing(listing) || !studioCanUse()) return false;
  const f = listing.details.f && typeof listing.details.f === "object" ? listing.details.f : {};
  const shared = {cur: listing.cur === "eur" ? "eur" : "usd", phone: listing.sellerPhone || "", area: listing.area || "", website: state.user.businessWebsite || ""};
  const own = listing.details.own;
  const v = {title: listing.t || "", desc: typeof own === "string" ? own : listing.details.autoDesc ? "" : (listing.desc || ""), area: listing.area || ""};
  if(tpl.id === "location") v.rentalType = listing.sub || f.rentalType || "";
  const price = Number(listing.cur === "eur" ? listing.eur : listing.usd) || 0;
  if(price) v.price = String(price);
  tpl.shared.forEach(fd=>{ if(!STUDIO_LISTING_KEYS.has(fd.k) && f[fd.k] !== undefined) shared[fd.k] = f[fd.k]; });
  tpl.item.forEach(fd=>{ if(!STUDIO_LISTING_KEYS.has(fd.k) && f[fd.k] !== undefined) v[fd.k] = f[fd.k]; });
  const photos = (listing.photos || []).map((url, i)=>({url, thumb:(listing.thumbPhotos || [])[i] || url}));
  studio = {userId: state.user.id, tpl: tpl.id, shared, items:[{v, photos}], open:0, editingId: listing.id, busy:false};
  closeModal("detailModal");
  closeModal("profileModal");
  renderStudio();
  openModal("proStudioModal");
  return true;
}

/* ---------------- rendering ---------------- */
function renderStudio(){
  const body = document.getElementById("proStudioBody");
  if(!body) return;
  const title = document.getElementById("proStudioTitle");
  const tpl = studioTpl();
  if(title) title.textContent = tpl ? tr(tpl.l) : "Studio Pro";
  body.innerHTML = tpl ? studioEditorHTML(tpl) : studioHomeHTML();
}

function studioHomeHTML(){
  const fr = state.lang === "fr";
  const u = state.user || {};
  const name = u.businessName || u.name || "";
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map(w=>w[0]).join("").toUpperCase() || "PRO";
  const limit = listingLimitFor(u);
  const used = publicationUsageCountFor(u);
  const boosts = includedBoostLimitFor(u);
  const usedBoosts = autoBoostUsedCountFor(u);
  const pct = (a, b)=>Number.isFinite(b) && b > 0 ? Math.min(100, Math.round(a / b * 100)) : 0;
  const main = studioMainActivity();
  const tpls = STUDIO_TEMPLATES.filter(t=>!t.hidden).sort((a, b)=>(b.id === main) - (a.id === main));
  return `<div class="ps-home">
    <header class="ps-head">
      <div class="ps-biz"><span class="ps-logo" aria-hidden="true">${esc(initials)}</span>
        <div><strong>${esc(name)}</strong><span>${esc(planLabel(u.accountPlan))}</span></div>
        <span class="ps-badge">PRO</span></div>
      <div class="ps-meter"><div><span>${fr ? "Offres actives" : "Active offers"}</span><b>${used} <small>/ ${Number.isFinite(limit) ? limit : "∞"}</small></b></div>
        <div class="ps-bar" aria-hidden="true"><span style="width:${pct(used, limit)}%"></span></div></div>
      ${boosts ? `<div class="ps-meter"><div><span>${fr ? "Boosts inclus ce mois" : "Included boosts this month"}</span><b>${usedBoosts} <small>/ ${boosts}</small></b></div>
        <div class="ps-bar sun" aria-hidden="true"><span style="width:${pct(usedBoosts, boosts)}%"></span></div></div>` : ""}
      <button type="button" class="ps-link light" data-click="openBusinessPage" data-click-args='${dataArgs([u.id])}'>${fr ? "Voir ma vitrine publique" : "View my public showcase"}</button>
    </header>
    ${studioHasDraft ? `<div class="ps-card ps-draft"><div><strong>${fr ? "Brouillon en cours" : "Draft in progress"}</strong><span>${fr ? "Reprenez là où vous étiez." : "Pick up where you left off."}</span></div>
      <button type="button" class="ps-btn2" data-click="studioRestoreDraft">${fr ? "Reprendre" : "Resume"}</button></div>` : ""}
    <section class="ps-any-category" aria-labelledby="psAnyCategoryTitle">
      <div class="ps-any-heading"><span class="ps-ico" aria-hidden="true">${studioIcon("plus")}</span>
        <h3 class="ps-h" id="psAnyCategoryTitle">${fr ? "Toutes les catégories, à votre disposition" : "Every category is open to you"}</h3></div>
      <p class="ps-muted">${fr ? "Vos annonces ne se limitent pas aux activités ci-dessous. Utilisez le formulaire simple pour choisir parmi toutes les catégories du marketplace." : "You can post more than the activities below. Use the simple form to choose from all marketplace categories."}</p>
      <button type="button" class="primary-btn ps-any-action" data-click="studioClassicForm">${fr ? "Publier dans n’importe quelle catégorie" : "Post in any category"}<span aria-hidden="true">→</span></button>
    </section>
    <div><h3 class="ps-h">${fr ? "Raccourcis par activité" : "Activity shortcuts"}</h3>
      <p class="ps-muted">${fr ? "Gagnez du temps avec un formulaire adapté à votre activité." : "Save time with a form tailored to your activity."}${main ? (fr ? " Votre activité principale est en premier." : " Your main activity comes first.") : ""}</p></div>
    <div class="ps-tiles">${tpls.map(t=>`<button type="button" class="ps-tile${t.id === main ? " main" : ""}" data-click="studioPickTemplate" data-click-args='${dataArgs([studioTileTarget(t.id)])}'>
      <span class="ps-ico">${studioIcon(t.icon)}</span><span class="ps-tn">${esc(tr(t.l))}</span><span class="ps-ts">${esc(tr(t.s))}</span></button>`).join("")}</div>
  </div>`;
}

// A business without its page yet starts with the page.
function studioTileTarget(id){ const biz = studioBizTpl(id); return biz && !studioBizAd(biz.id) ? biz.id : id; }
function studioEditorHTML(tpl){
  const fr = state.lang === "fr";
  const n = studio.items.length;
  const editing = !!studio.editingId;
  const remaining = studioRemaining();
  const sharedFields = tpl.shared;
  const sharedCard = `<section class="ps-card"><div><h3 class="ps-h">${tpl.multi ? (fr ? "Infos communes" : "Shared details") : (fr ? "Zone et contact" : "Area and contact")}</h3>
      ${tpl.multi ? `<p class="ps-muted">${fr ? "Remplies une fois, appliquées à toutes les offres de ce lot." : "Filled in once, applied to every offer in this batch."}</p>` : ""}</div>
      ${studioFieldsHTML(sharedFields, "s", 0, studio.shared)}</section>`;
  const items = studio.items.map((it, i)=>i === studio.open ? studioItemOpenHTML(tpl, it, i) : studioItemClosedHTML(tpl, it, i)).join("");
  const canAdd = tpl.multi && !editing && n < Math.min(STUDIO_MAX_ITEMS, remaining);
  const label = editing ? (fr ? "Enregistrer les modifications" : "Save changes")
    : tpl.biz ? (fr ? "Publier ma page" : "Publish my page")
    : `${fr ? "Publier" : "Publish"} ${n} ${tr(n > 1 ? tpl.many : tpl.one)}`;
  const after = Number.isFinite(remaining) && !editing
    ? `<span class="ps-muted center">${fr ? `Après publication : ${Math.max(0, remaining - n)} offre(s) disponible(s)` : `After publishing: ${Math.max(0, remaining - n)} offer(s) left`}</span>` : "";
  return `<div class="ps-editor">
    <button type="button" class="ps-link back" data-click="studioHome">${studioIcon("back", 18)}${fr ? "Toutes les activités" : "All activities"}</button>
    ${!editing && studioBizTpl(tpl.id) ? studioBizSwitchHTML(tpl.id) : ""}
    ${tpl.multi && !tpl.itemsFirst ? sharedCard : ""}
    ${tpl.multi ? `<h3 class="ps-h">${fr ? `Vos ${tr(tpl.many)}` : `Your ${tr(tpl.many)}`} (${n})</h3>` : ""}
    ${items}
    ${canAdd ? `<button type="button" class="ps-add" data-click="studioAddItem">${studioIcon("plus", 20)}${esc(tr(tpl.add))}</button>` : ""}
    ${canAdd && tpl.bulkPhotos && !hasGarage(studio.shared) ? `<label class="ps-add ghost" for="psBulkPhotos">${studioIcon("camera", 20)}${fr ? "Une photo = une fiche produit" : "One photo = one product"}</label>
      <input id="psBulkPhotos" type="file" accept="image/jpeg,image/png,image/webp" multiple hidden data-change="studioBulkPhotos" data-change-args='${dataArgs(["__EVENT__"])}'>` : ""}
    ${tpl.multi && !editing ? `<p class="ps-note">${fr ? "Astuce : dupliquez une offre, puis changez seulement ce qui diffère." : "Tip: duplicate an offer, then change only what differs."}</p>` : ""}
    ${tpl.multi && !tpl.itemsFirst ? "" : sharedCard}
    <p class="ps-note">${fr ? "Les clients vous contactent directement : l'app ne prend ni réservation ni paiement." : "Customers contact you directly: the app takes no bookings or payments."}</p>
    <footer class="ps-foot">
      <button type="button" class="primary-btn ps-publish" data-click="studioPublish" ${studio.busy ? "disabled" : ""}>${studio.busy ? (fr ? "Publication…" : "Publishing…") : esc(label)}</button>
      ${editing ? "" : `<button type="button" class="ps-btn2" data-click="studioSaveDraft">${fr ? "Enregistrer le brouillon" : "Save draft"}</button>`}
      ${after}
    </footer>
  </div>`;
}

// One ad for the whole business, or the cars / properties one by one.
function studioBizSwitchHTML(id){
  const fr = state.lang === "fr", biz = studioBizTpl(id), mine = studioBizAd(biz.id);
  const card = (on, fn, args, title, text)=>`<button type="button" class="ps-mode${on ? " on" : ""}" aria-pressed="${on}" data-click="${fn}"${args}><b>${title}</b><span>${text}</span></button>`;
  return `<div class="ps-modes">
    ${card(id === biz.id, "studioBizOpen", ` data-click-args='${dataArgs([biz.id])}'`, mine ? (fr ? "Modifier ma page" : "Edit my page") : (fr ? "Annoncer mon entreprise" : "Advertise my business"), mine ? (fr ? "Votre page est en ligne." : "Your page is live.") : tr(biz.modes[0]))}
    ${card(id === biz.biz, "studioPickTemplate", ` data-click-args='${dataArgs([biz.biz])}'`, tr(biz.modes[1]), tr(biz.modes[2]))}
  </div>`;
}

function studioItemClosedHTML(tpl, it, i){
  const fr = state.lang === "fr";
  const v = it.v;
  const photo = it.photos[0];
  const tags = [v.year, ...tpl.item.filter(f=>f.t === "choice" && studioVisible(f, v, studio.shared))
    .map(f=>tr((studioOption(f, v[f.k]) || []).slice(1, 3)))].filter(x=>!studioEmpty(x)).slice(0, 3);
  const price = studioNum(v.price);
  return `<article class="ps-card ps-item${it.error ? " err" : ""}">
    <div class="ps-thumb">${photo ? `<img src="${esc(studioImgSrc(photo))}" alt="">` : studioIcon("camera", 24)}</div>
    <div class="ps-item-main">
      <strong>${esc(v.title || (fr ? "Sans titre" : "Untitled"))}</strong>
      ${tags.length || it.photos.length ? `<div class="ps-tags">${tags.map(x=>`<span>${esc(x)}</span>`).join("")}${it.photos.length ? `<span>${it.photos.length} photo${it.photos.length > 1 ? "s" : ""}</span>` : ""}</div>` : ""}
      ${price ? `<b class="ps-price">${listingMoney(price, studio.shared.cur)}${studioUnitLabel(tpl, v)}</b>` : ""}
      ${it.error ? `<span class="ps-err">${esc(it.error)}</span>` : ""}
      <div class="ps-actions">
        <button type="button" class="ps-act" data-click="studioOpenItem" data-click-args='${dataArgs([i])}'>${fr ? "Modifier" : "Edit"}</button>
        ${studio.editingId ? "" : `<button type="button" class="ps-act" data-click="studioDuplicate" data-click-args='${dataArgs([i])}'>${studioIcon("copy", 18)}${fr ? "Dupliquer" : "Duplicate"}</button>`}
      </div>
    </div></article>`;
}

function studioItemOpenHTML(tpl, it, i){
  const fr = state.lang === "fr";
  const multi = tpl.multi && studio.items.length > 1;
  const pid = `psPhotos${i}`;
  return `<article class="ps-card ps-item-open${it.error ? " err" : ""}">
    ${tpl.multi ? `<div class="ps-row"><h3 class="ps-h small">${esc(tr(tpl.one)).replace(/^./, c=>c.toUpperCase())} ${i + 1}${studio.editingId ? "" : (fr ? " · en cours" : " · editing")}</h3>
      ${multi ? `<button type="button" class="ps-act" data-click="studioRemoveItem" data-click-args='${dataArgs([i])}' aria-label="${fr ? "Retirer cette offre" : "Remove this offer"}">${studioIcon("trash", 18)}</button>` : ""}</div>` : ""}
    ${it.error ? `<p class="ps-err">${esc(it.error)}</p>` : ""}
    <div class="ps-photos" aria-label="Photos">
      ${it.photos.map((p, pi)=>`<div class="ps-photo"><img src="${esc(studioImgSrc(p))}" alt="Photo ${pi + 1}">
        <button type="button" data-click="studioRemovePhoto" data-click-args='${dataArgs([i, pi])}' aria-label="${fr ? `Retirer la photo ${pi + 1}` : `Remove photo ${pi + 1}`}">×</button></div>`).join("")}
      ${it.pending ? `<div class="ps-photo add" role="status">${fr ? "Optimisation…" : "Optimising…"}</div>` : ""}
      ${it.photos.length < STUDIO_MAX_PHOTOS && !it.pending ? `<label class="ps-photo add" for="${pid}" aria-label="${fr ? "Ajouter des photos" : "Add photos"}">${studioIcon("plus")}</label>
        <input id="${pid}" type="file" accept="image/jpeg,image/png,image/webp" multiple hidden data-change="studioAddPhotos" data-change-args='${dataArgs([i, "__EVENT__"])}'>` : ""}
    </div>
    ${studioFieldsHTML(tpl.item, "i", i, it.v)}
    ${tpl.multi && !studio.editingId ? `<div class="ps-actions"><button type="button" class="ps-act" data-click="studioDuplicate" data-click-args='${dataArgs([i])}'>${studioIcon("copy", 18)}${fr ? "Dupliquer" : "Duplicate"}</button></div>` : ""}
  </article>`;
}

// Main fields, then the "more" ones folded; already open when one of them is filled in (edit, duplicate, draft).
function studioFieldsHTML(fields, scope, idx, values){
  const shown = fields.filter(f=>studioVisible(f, values, studio.shared));
  const grid = list=>`<div class="ps-grid">${list.map(f=>studioFieldHTML(f, scope, idx, values)).join("")}</div>`;
  const more = shown.filter(f=>f.more);
  return grid(shown.filter(f=>!f.more)) + (more.length
    ? `<details class="ps-more"${more.some(f=>!studioEmpty(values[f.k])) ? " open" : ""}><summary>${state.lang === "fr" ? "Plus de détails (facultatif)" : "More details (optional)"}</summary>${grid(more)}</details>` : "");
}

// Form label only: f.l is also shown to buyers on the listing page.
function studioOptional(f){ return f.many ? (state.lang === "fr" ? " (un ou plusieurs)" : " (one or more)") : f.opt ? (state.lang === "fr" ? " (facultatif)" : " (optional)") : ""; }
function studioFieldHTML(f, scope, idx, values){
  const id = `ps-${scope}${idx}-${f.k}`;
  const v = values[f.k];
  const label = tr(f.l) + studioOptional(f) + (f.t === "money" ? (studio?.shared.cur === "eur" ? " (€)" : " ($)") : "") + (f.req ? " *" : "");
  const wide = ["chips", "choice", "days", "hours", "lines", "textarea"].includes(f.t) && !f.half;
  const cls = `ps-field${f.half ? " half" : ""}${wide ? " wide" : ""}`;
  const input = (type, extra="")=>`<input class="ps-input" id="${id}" type="${type}" value="${esc(v ?? "")}" ${f.ph ? `placeholder="${esc(tr(f.ph))}"` : ""} ${extra}
    data-input="studioSet" data-input-args='${dataArgs([scope, idx, f.k, "__VALUE__"])}'>`;
  const labelled = inner=>`<div class="${cls}"><label class="ps-label" for="${id}">${esc(label)}</label>${inner}</div>`;
  const grouped = inner=>`<div class="${cls}" role="group" aria-labelledby="${id}-l"><span class="ps-label" id="${id}-l">${esc(label)}</span>${inner}</div>`;
  switch(f.t){
    case "text": return labelled(input("text", `maxlength="${f.max || 120}"`));
    case "tel": return labelled(input("tel", `maxlength="32" autocomplete="tel"`));
    case "url": return labelled(input("url", `maxlength="300" inputmode="url"`));
    case "date": return labelled(input("date"));
    case "num": return labelled(input("number", `min="0" step="1" inputmode="numeric"`));
    case "money": return labelled(input("number", `min="0" step="0.01" inputmode="decimal"`));
    case "textarea": return `<div class="${cls}"><label class="ps-label" for="${id}">${esc(label)}</label>
      <textarea class="ps-input" id="${id}" maxlength="2000" data-input="studioSet" data-input-args='${dataArgs([scope, idx, f.k, "__VALUE__"])}'>${esc(v ?? "")}</textarea></div>`;
    case "area": return labelled(`<select class="ps-input" id="${id}" data-change="studioSet" data-change-args='${dataArgs([scope, idx, f.k, "__VALUE__"])}'>
      <option value="">${state.lang === "fr" ? "Choisir…" : "Choose…"}</option>
      ${[["fr", state.lang === "fr" ? "Partie française" : "French side"], ["nl", state.lang === "fr" ? "Partie hollandaise" : "Dutch side"]].map(([side, name])=>
        `<optgroup label="${esc(name)}">${AREAS[side].map(a=>`<option value="${esc(a)}"${a === v ? " selected" : ""}>${esc(a)}</option>`).join("")}</optgroup>`).join("")}</select>`);
    case "chips":
    case "choice":
    case "days": {
      const multiple = f.t !== "choice";
      const sel = multiple ? [].concat(v || []) : v; // a string: saved when this was a single choice
      const cls2 = f.t === "days" ? "ps-days" : "ps-chips";
      return grouped(`<div class="${cls2}">${f.o.map(o=>{
        const on = multiple ? sel.includes(o[0]) : sel === o[0];
        return `<button type="button" class="ps-chip${on ? " on" : ""}" aria-pressed="${on}" data-click="studioToggle" data-click-args='${dataArgs([scope, idx, f.k, o[0], "__THIS__"])}'>${esc(tr(o.slice(1, 3)))}</button>`;
      }).join("")}</div>`);
    }
    case "hours": {
      const rows = Array.isArray(v) ? v : [];
      return grouped(`<div class="ps-hours">${STUDIO_DAYS.map((d, di)=>`<label class="ps-day" for="${id}-${di}">${esc(tr(d.slice(1, 3)))}</label>
        <input class="ps-input" id="${id}-${di}" maxlength="60" value="${esc(rows[di] || "")}" placeholder="${state.lang === "fr" ? "Fermé" : "Closed"}"
          data-input="studioSetCell" data-input-args='${dataArgs([scope, idx, f.k, di, -1, "__VALUE__"])}'>`).join("")}</div>
        <button type="button" class="ps-link" data-click="studioCopyHours" data-click-args='${dataArgs([scope, idx, f.k])}'>${state.lang === "fr" ? "Copier le lundi sur tous les jours" : "Copy Monday to every day"}</button>`);
    }
    case "lines": {
      const rows = Array.isArray(v) && v.length ? v : [[]];
      return grouped(`<div class="ps-lines c${f.cols.length}">${rows.map((row, ri)=>`<div class="ps-line">${f.cols.map((c, ci)=>
        `<input class="ps-input" maxlength="80" aria-label="${esc(tr(c))} ${ri + 1}" placeholder="${esc(tr(c))}" value="${esc((row || [])[ci] || "")}"
          data-input="studioSetCell" data-input-args='${dataArgs([scope, idx, f.k, ri, ci, "__VALUE__"])}'>`).join("")}
        <button type="button" class="ps-x" data-click="studioRemoveLine" data-click-args='${dataArgs([scope, idx, f.k, ri])}' aria-label="${state.lang === "fr" ? `Retirer la ligne ${ri + 1}` : `Remove row ${ri + 1}`}">×</button></div>`).join("")}</div>
        ${rows.length < STUDIO_MAX_LINES ? `<button type="button" class="ps-add small" data-click="studioAddLine" data-click-args='${dataArgs([scope, idx, f.k])}'>${studioIcon("plus", 18)}${state.lang === "fr" ? "Ajouter une ligne" : "Add a row"}</button>` : ""}`);
    }
  }
  return "";
}

function studioUnitLabel(tpl, v){
  const unit = typeof tpl.unit === "function" ? tpl.unit(v || {}, studio?.shared || {}) : tpl.unit;
  return unit ? ` <small>${esc(tr(unit))}</small>` : "";
}

/* ---------------- editing handlers ---------------- */
function studioSet(scope, idx, key, value){
  const target = studio && studioScope(scope, idx);
  if(!target) return;
  target[key] = value;
  if(scope === "i") studio.items[idx].error = "";
}
function studioToggle(scope, idx, key, optionId, el){
  const target = studio && studioScope(scope, idx);
  const tpl = studioTpl();
  if(!target || !tpl) return;
  const f = (scope === "s" ? tpl.shared : tpl.item).find(x=>x.k === key);
  if(!f) return;
  if(f.t === "choice"){
    target[key] = target[key] === optionId && !f.req ? "" : optionId;
    // The currency changes price labels and a choice can reveal fields (food department): redraw then.
    if(key === "cur" || [...tpl.shared, ...tpl.item].some(x=>x.when)) { renderStudioKeepScroll(); return; }
    el.parentElement.querySelectorAll(".ps-chip").forEach(b=>{
      const on = b === el && target[key] === optionId;
      b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on));
    });
  } else {
    const list = [].concat(target[key] || []);
    target[key] = list.includes(optionId) ? list.filter(x=>x !== optionId) : [...list, optionId];
    if(f.many && [...tpl.shared, ...tpl.item].some(x=>x.when)) { renderStudioKeepScroll(); return; }
    const on = target[key].includes(optionId);
    el.classList.toggle("on", on); el.setAttribute("aria-pressed", String(on));
  }
}
function studioSetCell(scope, idx, key, row, col, value){
  const target = studio && studioScope(scope, idx);
  if(!target) return;
  const rows = Array.isArray(target[key]) ? target[key].map(r=>Array.isArray(r) ? [...r] : r) : [];
  if(col < 0) rows[row] = value;
  else { rows[row] = Array.isArray(rows[row]) ? rows[row] : []; rows[row][col] = value; }
  target[key] = rows;
}
function studioCopyHours(scope, idx, key){
  const target = studio && studioScope(scope, idx);
  if(!target) return;
  const first = (Array.isArray(target[key]) ? target[key][0] : "") || "";
  target[key] = STUDIO_DAYS.map(()=>first);
  renderStudioKeepScroll();
}
function studioAddLine(scope, idx, key){
  const target = studio && studioScope(scope, idx);
  if(!target) return;
  const rows = Array.isArray(target[key]) && target[key].length ? target[key] : [[]];
  if(rows.length >= STUDIO_MAX_LINES) return;
  target[key] = [...rows, []];
  renderStudioKeepScroll();
}
function studioRemoveLine(scope, idx, key, row){
  const target = studio && studioScope(scope, idx);
  if(!target || !Array.isArray(target[key])) return;
  target[key] = target[key].filter((_, i)=>i !== row);
  renderStudioKeepScroll();
}
function renderStudioKeepScroll(){
  // Folded "More details" the seller opened stay open.
  const folded = ()=>[...document.querySelectorAll("#proStudioModal .ps-more")];
  const open = folded().map(d=>d.open);
  const scroller = document.querySelector("#proStudioModal .dialog-body");
  const top = scroller ? scroller.scrollTop : 0;
  renderStudio();
  folded().forEach((d, i)=>{ if(open[i]) d.open = true; });
  if(scroller) scroller.scrollTop = top;
}
function studioOpenItem(i){
  if(!studio?.items[i]) return;
  studio.open = i;
  renderStudioKeepScroll();
}
function studioAddItem(){
  const tpl = studioTpl();
  if(!tpl?.multi || studio.items.length >= Math.min(STUDIO_MAX_ITEMS, studioRemaining())) return;
  studio.items.push(studioNewItem());
  studio.open = studio.items.length - 1;
  renderStudioKeepScroll();
}
function studioDuplicate(i){
  const tpl = studioTpl();
  const src = studio?.items[i];
  if(!tpl?.multi || !src || studio.items.length >= Math.min(STUDIO_MAX_ITEMS, studioRemaining())){
    if(src) showToast(state.lang === "fr" ? "Limite d'offres atteinte pour ce lot." : "Offer limit reached for this batch.");
    return;
  }
  // Photos are shared by reference: the same compressed file is uploaded once per offer.
  studio.items.splice(i + 1, 0, {v: JSON.parse(JSON.stringify(src.v)), photos: src.photos.slice()});
  studio.open = i + 1;
  renderStudioKeepScroll();
}
function studioRemoveItem(i){
  if(!studio || studio.items.length < 2) return;
  studio.items.splice(i, 1);
  studio.open = Math.min(studio.open, studio.items.length - 1);
  renderStudioKeepScroll();
}
function studioRemovePhoto(i, pi){
  const it = studio?.items[i];
  if(!it) return;
  it.photos = it.photos.filter((_, k)=>k !== pi);
  renderStudioKeepScroll();
}

async function studioCompress(files){
  const allowed = new Set(["image/jpeg", "image/png", "image/webp"]);
  const valid = [...files].filter(f=>allowed.has(f.type) && f.size > 0 && f.size <= 5 * 1024 * 1024);
  if(valid.length !== files.length) showToast(state.lang === "fr" ? "Seules les images JPG, PNG ou WebP de 5 Mo maximum sont acceptées." : "Only JPG, PNG, or WebP images up to 5 MB are accepted.");
  if(!valid.length) return [];
  try {
    if(window.ImgUtils) return (await ImgUtils.compressMany(valid, {maxEdge:1600, quality:0.82})).map(r=>({dataUrl:r.dataUrl, file:r.file, thumbFile:r.thumbFile}));
  } catch(e){ console.warn("[studio] compression failed, using originals:", e); }
  return Promise.all(valid.map(file=>new Promise(resolve=>{
    const reader = new FileReader();
    reader.onload = ()=>resolve({dataUrl:reader.result, file, thumbFile:file});
    reader.onerror = reader.onabort = ()=>resolve(null);
    reader.readAsDataURL(file);
  }))).then(list=>list.filter(Boolean));
}
async function studioAddPhotos(i, e){
  const it = studio?.items[i];
  const files = [...(e?.target?.files || [])];
  if(e?.target) e.target.value = "";
  if(!it || !files.length) return;
  const room = STUDIO_MAX_PHOTOS - it.photos.length;
  if(files.length > room) showToast(t().tooManyPhotos);
  const session = studio;
  it.pending = true;
  renderStudioKeepScroll();
  const photos = await studioCompress(files.slice(0, room));
  it.pending = false;
  if(studio !== session) return;
  it.photos.push(...photos);
  it.error = "";
  renderStudioKeepScroll();
}
async function studioBulkPhotos(e){
  const files = [...(e?.target?.files || [])];
  if(e?.target) e.target.value = "";
  if(!studio || !files.length) return;
  const session = studio;
  const room = Math.min(STUDIO_MAX_ITEMS, studioRemaining()) - studio.items.filter(it=>it.photos.length || !studioEmpty(it.v.title)).length;
  if(files.length > room) showToast(state.lang === "fr" ? `Ce lot accepte encore ${Math.max(0, room)} produit(s).` : `This batch can take ${Math.max(0, room)} more product(s).`);
  const photos = await studioCompress(files.slice(0, Math.max(0, room)));
  if(studio !== session || !photos.length) return;
  // Reuse empty cards first, then add one card per photo.
  studio.items = studio.items.filter(it=>it.photos.length || Object.values(it.v).some(x=>!studioEmpty(x)));
  photos.forEach(p=>studio.items.push({v:{}, photos:[p]}));
  studio.open = studio.items.length - photos.length;
  renderStudioKeepScroll();
}

/* ---------------- drafts ---------------- */
async function studioSaveDraft(silent){
  if(!studio || studio.editingId || !window.Drafts) return;
  const data = {tpl: studio.tpl, shared: studio.shared,
    items: studio.items.map(it=>({v: it.v, photos: it.photos.map(p=>p.dataUrl).filter(Boolean)}))};
  const ok = await Drafts.save({userId: studio.userId, studio: data}, STUDIO_DRAFT_KEY);
  studioHasDraft = studioHasDraft || ok;
  if(silent !== true) showToast(ok ? (state.lang === "fr" ? "Brouillon enregistré sur cet appareil." : "Draft saved on this device.")
    : (state.lang === "fr" ? "Brouillon non enregistré." : "Draft could not be saved."));
}
async function studioRestoreDraft(){
  if(!window.Drafts || !state.user) return;
  const d = await Drafts.load(STUDIO_DRAFT_KEY);
  const tpl = studioTpl(d?.studio?.tpl);
  if(!d || d.userId !== state.user.id || !tpl){ studioHasDraft = false; renderStudio(); return; }
  const items = await Promise.all((d.studio.items || []).slice(0, STUDIO_MAX_ITEMS).map(async it=>{
    const files = (await Promise.all((it.photos || []).slice(0, STUDIO_MAX_PHOTOS).map((u, k)=>Drafts.dataUrlToFile(u, `photo-${k + 1}.jpg`)))).filter(Boolean);
    return {v: it.v && typeof it.v === "object" ? it.v : {}, photos: await studioCompress(files)};
  }));
  studio = {...studioDefaults(tpl), shared: {...(d.studio.shared || {})}, items: items.length ? items : [studioNewItem()]};
  renderStudio();
}

/* ---------------- publishing ---------------- */
function studioCatSub(tpl, shared, v){
  let cat = tpl.cat, sub = "";
  [...tpl.shared.map(f=>[f, shared]), ...tpl.item.map(f=>[f, v])].forEach(([f, vals])=>{
    const to = ["choice", "chips"].includes(f.t) && studioVisible(f, vals, shared) && studioOption(f, [].concat(vals[f.k])[0])?.[3];
    if(to){ if(to.cat) cat = to.cat; if(to.sub) sub = to.sub; }
  });
  if(typeof tpl.sub === "function") sub = tpl.sub(v);
  return {cat, sub};
}
// Every category a published ad belongs to when its business ticked several services.
function studioPlaces(l){
  const tpl = studioTpl(l.details?.tpl), f = l.details?.f || {};
  return !tpl ? [] : [...tpl.shared, ...tpl.item].filter(x=>x.many).flatMap(x=>[].concat(f[x.k] || [])
    .map(id=>studioOption(x, id)?.[3]).filter(Boolean).map(to=>({cat:to.cat || tpl.cat, sub:to.sub})));
}
function studioValidate(tpl, it){
  const fr = state.lang === "fr";
  const all = [...tpl.shared.map(f=>[f, studio.shared]), ...tpl.item.map(f=>[f, it.v])];
  const missing = all.filter(([f, vals])=>f.req && studioVisible(f, vals, studio.shared) && studioEmpty(vals[f.k])).map(([f])=>tr(f.l));
  if(!studioEmpty(it.v.title) && String(it.v.title).trim().length < 4) missing.push(fr ? "titre de 4 caractères minimum" : "title of 4+ characters");
  const {cat, sub} = studioCatSub(tpl, studio.shared, it.v);
  if(postFieldProfile(cat, sub).photosRequired && !it.photos.length) missing.push(fr ? "au moins une photo" : "at least one photo");
  const url = it.v.tour;
  if(url && !safeUrl(url)) missing.push(fr ? "lien valide (https://…)" : "valid link (https://…)");
  if(!studioEmpty(studio.shared.website) && !websiteUrl(studio.shared.website)) missing.push(fr ? "site internet valide (ex. mon-entreprise.com)" : "valid website (e.g. my-business.com)");
  return missing.length ? `${fr ? "À compléter" : "Missing"} : ${missing.join(", ")}` : "";
}
function studioBuildListing(tpl, it, editing){
  const shared = studio.shared, v = it.v;
  const {cat, sub} = studioCatSub(tpl, shared, v);
  const area = v.area || shared.area || "";
  const cur = shared.cur === "eur" ? "eur" : "usd";
  const price = studioNum(v.price);
  const f = {};
  [...tpl.shared.map(x=>[x, shared]), ...tpl.item.map(x=>[x, v])].forEach(([x, vals])=>{
    if(STUDIO_LISTING_KEYS.has(x.k) || !studioVisible(x, vals, shared) || studioEmpty(vals[x.k])) return;
    let val = vals[x.k];
    if(x.t === "lines") val = val.map(r=>(Array.isArray(r) ? r : []).slice(0, x.cols.length).map(c=>String(c || "").trim().slice(0, 80)))
      .filter(r=>r.some(Boolean)).slice(0, STUDIO_MAX_LINES);
    else if(x.t === "hours") val = STUDIO_DAYS.map((_, i)=>String(val[i] || "").trim().slice(0, 60));
    else if(Array.isArray(val)) val = val.filter(id=>studioOption(x, id));
    else if(x.t === "num" || x.t === "money") val = studioNum(val);
    else val = String(val).trim().slice(0, x.t === "url" ? 300 : 120);
    f[x.k] = val;
  });
  const userDesc = String(v.desc || "").trim().slice(0, 2000);
  const vehicle = RENTAL_SERVICE_SUBS.has(sub) ? null : tpl.vehicle ? {year:String(v.year || ""), km:String(v.km || ""), color:String(v.color || ""),
    fuel:v.fuel || "", transmission:v.transmission || "", body:"", mechanical:"", docs:""} : (editing?.vehicle || null);
  const listing = {
    ...(editing || {}),
    id: editing ? editing.id : Date.now() + Math.floor(Math.random() * 1000),
    createdAt: editing?.createdAt || new Date().toISOString(),
    ownerId: editing?.ownerId || state.user.id,
    sellerId: editing?.sellerId || (state.user.provider === "supabase" ? state.user.id : undefined),
    sellerName: editing?.sellerName || state.user.name,
    sellerPhone: String(shared.phone || "").trim().slice(0, 32),
    t: String(v.title || "").trim().slice(0, 140),
    cat, sub, area, side: AREAS.nl.includes(area) ? "nl" : "fr",
    cond: f.cond || "",
    cur, price,
    eur: cur === "eur" ? price : Math.round(price * .92),
    usd: cur === "usd" ? price : Math.round(price * 1.08),
    delivery:null, meetup:null, negotiable:false, safeMeet:false,
    noPrice: !(price > 0),
    salary: cat === "job" && !(price > 0),
    vehicle,
    // own = the seller's words; desc below adds the details as text for the apps.
    details: {tpl: tpl.id, v: 1, autoDesc: !userDesc, own: userDesc, f},
    pro: true, urgent:false, feat: editing?.feat ?? true
  };
  listing.desc = [userDesc, proDetailsText(listing)].filter(Boolean).join("\n\n").slice(0, 10000);
  return listing;
}
async function studioSaveOne(listing, photos, editing, userId){
  if(state.user?.provider !== "supabase"){
    listing.photos = photos.map(p=>p.url || p.dataUrl);
    listing.thumbPhotos = photos.map(p=>p.thumb || p.dataUrl || p.url);
    return listing;
  }
  if(!(window.SB && SB.enabled())) return null;
  const fresh = photos.map((p, i)=>p.file ? i : -1).filter(i=>i >= 0);
  const up = fresh.length ? await SB.uploadPhotos(fresh.map(i=>photos[i].file), fresh.map(i=>photos[i].thumbFile), userId) : {full:[], thumbs:[]};
  if(up.full.length !== fresh.length) return null;
  listing.photos = photos.map(p=>p.url || null);
  listing.thumbPhotos = photos.map(p=>p.thumb || p.url || null);
  fresh.forEach((pi, k)=>{ listing.photos[pi] = up.full[k]; listing.thumbPhotos[pi] = up.thumbs[k] || up.full[k]; });
  return editing ? SB.updateListing(listing) : SB.insertListing(listing, userId);
}
// One website per business: changing it in any form changes it on every listing.
async function studioSaveWebsite(text){
  const website = websiteUrl(text), userId = state.user.id;
  if(text === undefined || website === websiteUrl(state.user.businessWebsite)) return true; // undefined: draft saved before this field
  if(state.user.provider === "supabase"){
    const row = await SB.upsertProfile({business_website: website || null}).catch(()=>null);
    if(!row || state.user?.id !== userId) return false;
  }
  state.user.businessWebsite = website;
  return true;
}
async function studioPublish(){
  const tpl = studioTpl();
  if(!studio || !tpl || studio.busy) return;
  const fr = state.lang === "fr";
  if(!studioCanUse() || studio.userId !== state.user?.id){ closeModal("proStudioModal"); openPostModal(); return; }
  let firstBad = -1;
  studio.items.forEach((it, i)=>{ it.error = studioValidate(tpl, it); if(it.error && firstBad < 0) firstBad = i; });
  if(firstBad >= 0){
    studio.open = firstBad;
    renderStudioKeepScroll();
    document.querySelector("#proStudioModal .ps-item-open")?.scrollIntoView({block:"start", behavior:"smooth"});
    showToast(studio.items[firstBad].error);
    return;
  }
  const editing = studio.editingId ? L.find(l=>idKey(l.id) === idKey(studio.editingId)) : null;
  if(studio.editingId && !editing){ showToast(fr ? "Modification impossible." : "Could not edit this listing."); return; }
  const remaining = studioRemaining();
  if(!editing && studio.items.length > remaining){
    showToast(publicationLimitMessage(listingLimitFor(state.user), true));
    return;
  }
  const session = studio, userId = state.user.id;
  studio.busy = true;
  renderStudioKeepScroll();
  const published = [];
  for(const it of [...studio.items]){
    if(studio !== session || state.user?.id !== userId) break;
    let saved = null;
    try { saved = await studioSaveOne(studioBuildListing(tpl, it, editing), it.photos, editing, userId); }
    catch(e){ console.warn("[studio] save failed:", e); }
    if(!saved){ it.error = fr ? "Enregistrement non confirmé. Réessayez." : "Save not confirmed. Please retry."; continue; }
    published.push(saved);
    session.items = session.items.filter(x=>x !== it);
  }
  const websiteSaved = !published.length || await studioSaveWebsite(session.shared.website);
  session.busy = false;
  if(state.user?.id !== userId) return;
  published.forEach(l=>{
    if(editing){
      [L, userListings].forEach(list=>{ const k = list.findIndex(x=>idKey(x.id) === idKey(l.id)); if(k >= 0) list[k] = l; });
    } else { userListings.unshift(l); L.unshift(l); }
  });
  if(published.length) persistState();
  const failed = session.items.length;
  if(!failed){
    if(!editing && window.Drafts) Drafts.clear(STUDIO_DRAFT_KEY);
    studioHasDraft = false;
    studio = null;
    closeModal("proStudioModal");
  } else {
    session.open = 0;
    // A saved draft must not bring back the offers that are now live.
    if(studio === session && studioHasDraft && !editing) studioSaveDraft(true);
    if(studio === session) renderStudioKeepScroll();
  }
  if(published.length){
    await applyAutomaticIncludedBoosts({silent:true});
    render();
    // The finished business page, with its Share button.
    if(tpl.biz && typeof openBusinessPage === "function") openBusinessPage(userId);
  }
  showToast(editing ? (failed ? (fr ? "Modification non enregistrée. Réessayez." : "Changes not saved. Please retry.") : (fr ? "Annonce modifiée" : "Listing updated"))
    : failed ? (fr ? `${published.length} publiée(s), ${failed} à réessayer.` : `${published.length} published, ${failed} to retry.`)
    : (fr ? `${published.length} offre(s) publiée(s)` : `${published.length} offer(s) published`));
  if(!websiteSaved) showToast(fr ? "Annonce enregistrée, mais pas le site internet. Ajoutez-le dans Mon profil." : "Listing saved, but not the website. Add it in My profile.");
}

/* ---------------- public listing page ---------------- */
// Extra details of a Studio listing as plain values: {title, specs:[{label, value, href}],
// tables:[{label, head, rows}]}. Everything comes from the listing row (public data
// typed by the seller), so every caller must escape it. withVehicle keeps the vehicle
// fields, which the listing page shows in its own vehicle block.
function proDetailsParts(l, withVehicle){
  const d = l?.details;
  const tpl = d && typeof d === "object" ? studioTpl(d.tpl) : null;
  const f = tpl && d.f && typeof d.f === "object" && !Array.isArray(d.f) ? d.f : null;
  if(!f) return null;
  const cur = l.cur === "eur" ? "eur" : "usd";
  const specs = [], tables = [];
  const optLabels = (x, ids)=>(Array.isArray(ids) ? ids : [ids]).map(id=>studioOption(x, id)).filter(Boolean).map(o=>tr(o.slice(1, 3)));
  [...tpl.item, ...tpl.shared].forEach(x=>{
    if(STUDIO_LISTING_KEYS.has(x.k) || (tpl.vehicle && !withVehicle && STUDIO_VEHICLE_KEYS.has(x.k)) || !Object.prototype.hasOwnProperty.call(f, x.k)) return;
    const val = f[x.k];
    const label = tr(x.l).replace(/ \((facultatif|optional)\)$/, "");
    if(x.t === "hours" && Array.isArray(val)){
      if(!val.some(h=>String(h || "").trim())) return;
      tables.push({label, rows: STUDIO_DAYS.map((day, i)=>[tr(day.slice(1, 3)), String(val[i] || "").trim() || (state.lang === "fr" ? "Fermé" : "Closed")])});
    } else if(x.t === "lines" && Array.isArray(val)){
      const rows = val.filter(r=>Array.isArray(r) && r.some(c=>String(c || "").trim())).map(r=>x.cols.map((_, ci)=>String(r[ci] || "")));
      if(rows.length) tables.push({label, head: x.cols.map(c=>tr(c)), rows});
    } else if(["chips", "days", "choice"].includes(x.t)){
      const labels = optLabels(x, val);
      if(labels.length) specs.push({label, value: labels.join(", ")});
    } else if(x.t === "money"){
      if(studioNum(val) > 0) specs.push({label, value: listingMoney(studioNum(val), cur)});
    } else if(x.t === "url"){
      const href = safeUrl(String(val || ""));
      if(href) specs.push({label, value: href, href});
    } else if(!studioEmpty(val) && typeof val !== "object"){
      specs.push({label, value: String(val)});
    }
  });
  return specs.length || tables.length ? {title: tr(tpl.l), specs, tables} : null;
}
// The details on the listing page, escaped here.
function proDetailsHTML(l){
  const p = proDetailsParts(l);
  if(!p) return "";
  const open = state.lang === "fr" ? "Ouvrir" : "Open";
  const cell = (c, i, t)=>!t.head && i === 0 ? `<th scope="row">${esc(c)}</th>` : `<td>${esc(c)}</td>`;
  return `<section class="vehicle-detail pro-details">
    <h3>${esc(p.title)}</h3>
    ${p.specs.length ? `<div class="vehicle-spec-grid">${p.specs.map(s=>`<div class="vehicle-spec"><span>${esc(s.label)}</span><b>${s.href
      ? `<a href="${esc(s.href)}" target="_blank" rel="noopener noreferrer">${open}</a>` : esc(s.value)}</b></div>`).join("")}</div>` : ""}
    ${p.tables.map(t=>`<div class="vehicle-section"><b>${esc(t.label)}</b><table class="pro-table">${t.head
      ? `<thead><tr>${t.head.map(c=>`<th scope="col">${esc(c)}</th>`).join("")}</tr></thead>` : ""}
      <tbody>${t.rows.map(r=>`<tr>${r.map((c, i)=>cell(c, i, t)).join("")}</tr>`).join("")}</tbody></table></div>`).join("")}
  </section>`;
}
// The same details as text. It is stored in the description because the native
// Browse screens of the iOS and Android apps show the description, not this page.
function proDetailsText(l){
  const p = proDetailsParts(l, true);
  if(!p) return "";
  const sep = state.lang === "fr" ? " : " : ": ";
  return [p.specs.map(s=>s.label + sep + s.value).join("\n"),
    ...p.tables.map(t=>[t.label, ...t.rows.map(r=>t.head ? r.filter(Boolean).join(" · ") : r.join(sep))].join("\n"))]
    .filter(Boolean).join("\n\n");
}
// The listing page shows the details as a table, so above it only the seller's own words.
function proDescriptionFor(l){
  const d = l?.details;
  if(!proDetailsHTML(l)) return descriptionFor(l);
  return typeof d.own === "string" ? d.own : d.autoDesc ? "" : descriptionFor(l);
}
