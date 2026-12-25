/* Builds one static page per real listing (l/<id>.html) and the sitemap,
   plus a share page (s/<id>.html + s/<id>.jpg) whose link preview shows the
   listing photo with the Buy Sell Trade SXM logo on it.

   The marketplace is a single page that loads its listings with JavaScript,
   so a search engine sees no listing at all. This writes a small plain-HTML
   page for every active listing that has a seller, and lists them in
   sitemap.xml. Example listings (no seller) are never published.

   Needs the "sharp" image package (the workflow installs it).
   Run by .github/workflows/listing-pages.yml. Locally:
     node scripts/build-listing-pages.js                 writes into the repo
     node scripts/build-listing-pages.js --out tmp --samples   preview with the examples
*/
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const args = process.argv.slice(2);
const outArg = args.indexOf("--out");
const outRoot = outArg >= 0 ? path.resolve(args[outArg + 1]) : root;
const includeSamples = args.includes("--samples");

const SITE = "https://buyselltradesxm.com";
const PAGE_SIZE = 1000;
const STATIC_URLS = [
  { loc: `${SITE}/` },
  { loc: `${SITE}/l/` },
  { loc: `${SITE}/app.html` },
  { loc: `${SITE}/app-fr.html` },
  { loc: `${SITE}/get-app.html` },
  { loc: `${SITE}/privacy.html` },
  { loc: `${SITE}/terms.html` },
  { loc: `${SITE}/about.html` },
  { loc: `${SITE}/press.html` },
  { loc: `${SITE}/contact.html` },
  { loc: `${SITE}/guides/buy-sell-safely.html` },
  { loc: `${SITE}/guides/price-used-car.html` },
  { loc: `${SITE}/guides/avoid-scams.html` },
  { loc: `${SITE}/guides/where-to-buy-sell-sxm.html` },
  { loc: `${SITE}/guides/post-free-ad.html` },
  { loc: `${SITE}/guides/sell-before-moving.html` },
  { loc: `${SITE}/guides/facebook-groups-vs-marketplace.html` },
  { loc: `${SITE}/guides/business-for-sale.html` }
];
const CATEGORIES = {
  voit: "Véhicules", immo: "Immobilier", elec: "Électronique", meub: "Maison & meubles",
  mode: "Mode", job: "Emploi", serv: "Services", pets: "Animaux", bat: "Bateaux",
  gaming: "Gaming", beauty: "Beauté", scoot: "Motos & scooters", locvoit: "Locations de voitures",
  menag: "Électroménager", food: "Alimentation & Boissons", lois: "Loisirs",
  billet: "Billetterie", pro: "Matériel pro", bonplan: "Bons plans", autres: "Divers"
};

const config = fs.readFileSync(path.join(root, "supabase-config.js"), "utf8");
const url = /window\.SUPABASE_URL\s*=\s*"([^"]+)"/.exec(config)?.[1];
const anonKey = /window\.SUPABASE_ANON_KEY\s*=\s*"([^"]+)"/.exec(config)?.[1];
if (!url || !anonKey) {
  console.error("supabase-config.js has no SUPABASE_URL / SUPABASE_ANON_KEY");
  process.exit(1);
}

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, c =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// The public key only returns what any visitor can read: approved listings
// that are not expired.
async function fetchListings() {
  const rows = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const query = new URLSearchParams({
      select: "id,title,description,category,area,side,currency,price_eur,price_usd,photos,created_at,status,seller_id",
      or: "(status.is.null,status.in.(active,reserved))",
      order: "id.asc"
    });
    if (!includeSamples) query.set("seller_id", "not.is.null");
    const res = await fetch(`${url}/rest/v1/listings?${query}`, {
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
        Range: `${from}-${from + PAGE_SIZE - 1}`
      }
    });
    if (!res.ok) throw new Error(`listings request failed: ${res.status} ${await res.text()}`);
    const page = await res.json();
    rows.push(...page);
    if (page.length < PAGE_SIZE) return rows;
  }
}

function priceOf(l) {
  // Food & Drinks listings are menus: the app shows no price for them, so neither do these pages.
  if (l.category === "food") return null;
  const usd = l.currency === "usd";
  const amount = Number(usd ? l.price_usd : l.price_eur) || 0;
  if (amount <= 0) return null;
  const text = amount.toLocaleString("fr-FR");
  return { amount, currency: usd ? "USD" : "EUR", label: usd ? `$${text}` : `${text} €` };
}

function firstPhoto(l) {
  const photo = (Array.isArray(l.photos) ? l.photos : []).find(p => typeof p === "string" && p.startsWith("https://"));
  return photo || null;
}

// 1200x630 preview: the whole photo over a blurred copy of itself, logo badge bottom-right
// of the centre square, so it survives apps that crop the preview to a square.
async function shareImage(photoUrl) {
  const sharp = require("sharp");
  // Listing rows are seller-written: only fetch from our own photo storage, bounded in time and size.
  if (!photoUrl.startsWith(`${url}/storage/v1/object/public/`)) throw new Error("photo not in project storage");
  const res = await fetch(photoUrl, { redirect: "error", signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`photo ${res.status}`);
  if (Number(res.headers.get("content-length")) > 15e6) throw new Error("photo too large");
  const photo = Buffer.from(await res.arrayBuffer());
  if (photo.length > 15e6) throw new Error("photo too large");
  const W = 1200, H = 630, LOGO = 170, PAD = 24;
  const bg = await sharp(photo).rotate().resize(W, H, { fit: "cover" }).blur(30).modulate({ brightness: 0.7 }).toBuffer();
  const fg = await sharp(photo).rotate().resize(W, H, { fit: "inside" }).toBuffer();
  const circle = Buffer.from(`<svg width="${LOGO}" height="${LOGO}"><circle cx="${LOGO / 2}" cy="${LOGO / 2}" r="${LOGO / 2 - 4}"/></svg>`);
  const logo = await sharp(path.join(root, "icons", "icon-512.png")).resize(LOGO, LOGO)
    .composite([{ input: circle, blend: "dest-in" }]).png().toBuffer();
  return sharp(bg).composite([
    { input: fg, gravity: "center" },
    { input: logo, left: (W + H) / 2 - LOGO - PAD, top: H - LOGO - PAD }
  ]).jpeg({ quality: 82 }).toBuffer();
}

// Read by WhatsApp/Facebook/etc. for the preview; people are sent straight on to the listing.
function sharePageFor(l, image) {
  const appUrl = `/?listing=${encodeURIComponent(l.id)}`;
  const price = priceOf(l);
  const title = `${l.title}${price ? ` – ${price.label}` : ""} | Buy Sell Trade SXM`;
  const place = [l.area, l.side === "nl" ? "Sint Maarten" : "Saint-Martin"].filter(Boolean).join(", ");
  const summary = [price?.label, place, String(l.description || "").trim().replace(/\s+/g, " ")].filter(Boolean).join(" · ").slice(0, 160);
  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; base-uri 'none'; form-action 'none'">
<meta http-equiv="refresh" content="0;url=${esc(appUrl)}">
<meta name="robots" content="noindex">
<title>${esc(title)}</title>
<link rel="canonical" href="${esc(`${SITE}/l/${l.id}.html`)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(summary)}">
<meta property="og:type" content="product">
<meta property="og:url" content="${esc(`${SITE}/s/${l.id}.html`)}">
<meta property="og:site_name" content="Buy Sell Trade SXM">
<meta property="og:image" content="${esc(image)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
</head>
<body><p><a href="${esc(appUrl)}">${esc(l.title)}</a></p></body>
</html>
`;
}

function placeOf(l) {
  return [l.area, l.side === "nl" ? "Sint Maarten" : "Saint-Martin"].filter(Boolean).join(", ");
}

function itemFor(l, heading = "h2") {
  const price = priceOf(l);
  return `<li><${heading}><a href="/l/${esc(l.id)}.html">${esc(l.title)}</a></${heading}><p class="meta"><span class="listing-location notranslate" translate="no">${esc(placeOf(l))}</span>${price ? " · " + esc(price.label + (l.category === "locvoit" ? " / day" : "")) : ""}</p></li>`;
}

// Up to 6 other listings, same category first, newest first: gives every page links in and out.
function relatedFor(l, listings) {
  return listings.filter(o => o.id !== l.id)
    .sort((a, b) => (b.category === l.category) - (a.category === l.category) || Number(b.id) - Number(a.id))
    .slice(0, 6);
}

const GUIDES = `<nav class="guides" aria-label="Guides"><h2>Guides</h2><ul>
<li><a href="/guides/buy-sell-safely.html">Acheter et vendre en sécurité / Buy and sell safely</a></li>
<li><a href="/guides/avoid-scams.html">Éviter les arnaques / Avoid scams</a></li>
<li><a href="/guides/price-used-car.html">Estimer une voiture d'occasion / Price a used car</a></li>
<li><a href="/guides/where-to-buy-sell-sxm.html">Où acheter et vendre à SXM / Where to buy and sell in SXM</a></li>
<li><a href="/guides/post-free-ad.html">Publier une annonce gratuite / Post a free ad</a></li>
<li><a href="/guides/facebook-groups-vs-marketplace.html">Groupes Facebook ou marketplace / Facebook groups or a marketplace</a></li>
<li><a href="/guides/sell-before-moving.html">Vendre avant de quitter l'île / Sell before you move</a></li>
<li><a href="/guides/business-for-sale.html">Commerce à vendre / Business for sale in SXM</a></li>
</ul></nav>`;

// Google cuts titles near 70 characters: drop the brand, then the area, then shorten the seller's words.
function searchTitle(name, price, area, side) {
  const island = side === "nl" ? "St Maarten" : "St Martin";
  const cost = price ? ` – ${price.label}` : "";
  const full = `${name}${cost} – ${[area, island].filter(Boolean).join(", ")}`;
  const short = `${cost} – ${island}`;
  const fits = [`${full} | Buy Sell Trade SXM`, full, name + short].find(t => t.length <= 70);
  if (fits) return fits;
  const cut = name.slice(0, 69 - short.length);
  return `${cut.slice(0, cut.lastIndexOf(" ") > 20 ? cut.lastIndexOf(" ") : cut.length).replace(/[\s,;:|–-]+$/, "").toWellFormed()}…${short}`;
}

function pageFor(l, shareImg, related = []) {
  const pageUrl = `${SITE}/l/${l.id}.html`;
  const appUrl = `/?listing=${encodeURIComponent(l.id)}`;
  const price = priceOf(l);
  const photo = firstPhoto(l);
  const category = CATEGORIES[l.category] || "";
  const place = placeOf(l);
  const description = String(l.description || "").trim();
  const summary = [price?.label, place, description.replace(/\s+/g, " ")].filter(Boolean).join(" · ").slice(0, 160);
  const title = searchTitle(l.title, price, l.area, l.side);
  const image = shareImg || photo || `${SITE}/og-image.jpg`;

  const ld = price ? {
    "@context": "https://schema.org",
    "@type": "Product",
    name: l.title,
    description: description || undefined,
    image: photo || undefined,
    category: category || undefined,
    offers: {
      "@type": "Offer",
      url: pageUrl,
      price: price.amount,
      priceCurrency: price.currency,
      availability: "https://schema.org/InStock"
    }
  } : null;
  // "<" is escaped so listing text can never close the script element.
  const ldJson = ld ? JSON.stringify(ld).replace(/</g, "\\u003c") : "";

  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'self'; img-src 'self' https:; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>
<link rel="canonical" href="${esc(pageUrl)}">
<meta name="description" content="${esc(summary)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(summary)}">
<meta property="og:type" content="product">
<meta property="og:url" content="${esc(pageUrl)}">
<meta property="og:site_name" content="Buy Sell Trade SXM">
<meta property="og:image" content="${esc(image)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" sizes="32x32" href="/icons/favicon-32.png">
<link rel="stylesheet" href="/listing-page.css">
${ldJson ? `<script type="application/ld+json">${ldJson}</script>\n` : ""}</head>
<body>
<header><a href="/">Buy Sell Trade SXM</a> · <a href="/l/">Toutes les annonces / All listings</a></header>
<main>
${photo ? `<img class="photo" src="${esc(photo)}" alt="${esc(l.title)}">\n` : ""}<h1>${esc(l.title)}</h1>
${price ? `<p class="price">${esc(price.label)}</p>\n` : ""}<p class="meta">${category ? esc(category) + " · " : ""}<span class="listing-location notranslate" translate="no">${esc(place)}</span></p>
${description ? `<p class="description">${esc(description)}</p>\n` : ""}<p><a class="cta" href="${esc(appUrl)}">Voir l'annonce et contacter le vendeur<br><span lang="en">View the listing and contact the seller</span></a></p>
${related.length ? `<section class="related"><h2>Autres annonces / More listings</h2><ul class="listing-directory">${related.map(o => itemFor(o, "h3")).join("\n")}</ul></section>\n` : ""}<p class="more"><a href="/l/">Toutes les petites annonces de Saint-Martin et Sint Maarten</a></p>
${GUIDES}
</main>
</body>
</html>
`;
}

// Permanent category pages (c/<slug>.html): what people ask search engines and AI tools
// ("used cars for sale in St Maarten"). Built every deploy; a page stays even when empty.
const CATEGORY_PAGES = [
  { tips: {"h": "Before you buy a used car", "hfr": "Avant d'acheter une voiture d'occasion", "items": ["Ask on which side of the island the car is registered and check that the name on the registration papers matches the seller.", "Ask for the latest technical inspection and the service history; salt air is hard on cars here, so look under the car and around the wheel arches for rust.", "Test drive it in daylight, including a hill, and check that the air conditioning blows cold.", "Compare the price with similar cars in this category and read our guide to pricing a used car before you make an offer."], "fr": "Vérifiez la carte grise, le contrôle technique et la rouille (l'air salin abîme les voitures), et faites un essai de jour."}, slug: "cars-for-sale", codes: ["voit"], en: "Cars for sale", fr: "Voitures à vendre", about: "used cars, trucks and vans" },
  { tips: {"h": "Before you rent a car", "hfr": "Avant de louer une voiture", "items": ["Ask what the price includes: insurance, deductible, extra driver and taxes, and whether the rate is per day or per week.", "Check whether you may drive on both the French side and the Dutch side with this car.", "Take photos of the car with the renter before you leave, including existing scratches and the fuel level.", "Agree on how the deposit is taken and returned, and get the terms in writing in the chat."], "fr": "Demandez ce qui est compris (assurance, franchise), si vous pouvez rouler des deux côtés, et photographiez la voiture au départ."}, slug: "car-rentals", codes: ["locvoit"], en: "Car rentals", fr: "Location de voitures", about: "car rentals by the day or week" },
  { tips: {"h": "Before you buy a scooter or motorbike", "hfr": "Avant d'acheter un scooter ou une moto", "items": ["Check the registration papers and that the frame number matches the documents.", "Start the engine cold: a scooter that only starts warm may need work.", "Look at the tyres, the brakes and the chain or belt, and ask when it was last serviced.", "Make sure a helmet is included or budget for one; riding without one is unsafe on island roads."], "fr": "Vérifiez les papiers et le numéro de cadre, démarrez le moteur à froid et contrôlez pneus et freins."}, slug: "scooters-motorbikes", codes: ["scoot"], en: "Scooters & motorbikes", fr: "Scooters & motos", about: "scooters, motorbikes and quads" },
  { tips: {"h": "Before you buy a boat or marine gear", "hfr": "Avant d'acheter un bateau ou du matériel marin", "items": ["Ask for the registration and ownership papers, and on which side of the island the boat is registered.", "For an engine, ask for the hours of use and the last service, and hear it running in the water if possible.", "Check the hull, the trailer and the electrics for salt-water damage.", "For a larger boat, a survey by an independent marine professional is worth the cost."], "fr": "Demandez les papiers, les heures moteur et le dernier entretien, et vérifiez la coque et la remorque (corrosion)."}, slug: "boats", codes: ["bat"], en: "Boats", fr: "Bateaux", about: "boats, jet skis and marine gear" },
  { tips: {"h": "Before you rent or buy property", "hfr": "Avant de louer ou d'acheter un logement", "items": ["Visit in person before paying anything, and never send a deposit for a place you have not seen.", "Ask what the rent includes: water, electricity, internet and furniture often differ from one place to another.", "Check the area at night and in heavy rain if you can, and ask about hurricane shutters.", "Get the lease terms, the deposit amount and the notice period in writing."], "fr": "Visitez avant de payer, demandez ce qui est compris (eau, électricité, internet) et obtenez le bail par écrit."}, slug: "property", codes: ["immo"], en: "Property for rent & sale", fr: "Immobilier : location & vente", about: "apartments, houses, rooms and land for rent or sale" },
  { tips: {"h": "Before you buy furniture or appliances", "hfr": "Avant d'acheter des meubles ou de l'électroménager", "items": ["Ask the exact size and measure your doorways; a sofa or fridge that does not fit is hard to resell.", "Ask to see appliances working: fridges cold, washing machines through a full cycle, air conditioners blowing cold.", "Plan the transport: ask the seller if they can help or look for a transport service in the Services category.", "Check for humidity damage and pests in wooden furniture."], "fr": "Mesurez avant d'acheter, demandez à voir l'appareil fonctionner et prévoyez le transport."}, slug: "furniture-home", codes: ["meub", "menag"], en: "Furniture & home appliances", fr: "Meubles & électroménager", about: "furniture, fridges, washing machines and air conditioners" },
  { tips: {"h": "Before you buy electronics", "hfr": "Avant d'acheter de l'électronique", "items": ["Test the device in person: screen, buttons, camera, charging port and battery level.", "For a phone, check that it is not locked to a carrier or an account (iCloud or Google) before paying.", "Ask for the original box or receipt; it helps show the device is not stolen.", "Meet in a busy public place and pay only after testing."], "fr": "Testez l'appareil, vérifiez qu'il n'est pas bloqué (iCloud, Google, opérateur) et demandez la facture."}, slug: "electronics", codes: ["elec", "gaming"], en: "Electronics & gaming", fr: "Électronique & jeux vidéo", about: "phones, laptops, TVs and game consoles" },
  { tips: {"h": "Before you apply or hire", "hfr": "Avant de postuler ou d'embaucher", "items": ["A real employer never asks you to pay to get a job or a work permit through a listing.", "Ask for the company name, the address and the working hours, and check that the job and the pay are clearly described.", "Check the work permit rules of the side of the island where the job is.", "Meet for an interview in a public or business place."], "fr": "Un vrai employeur ne demande jamais d'argent. Demandez le nom de l'entreprise, l'adresse et les horaires."}, slug: "jobs", codes: ["job"], en: "Jobs", fr: "Emplois", about: "job offers and people looking for work" },
  { tips: {"h": "Before you book a local service", "hfr": "Avant de réserver un service local", "items": ["Ask for a clear price or a written quote before the work starts.", "Ask for photos of past work or references from other customers.", "Agree on the date, the time and what is included, and keep it in the chat.", "Avoid paying the full amount in advance for large jobs; a deposit is more usual."], "fr": "Demandez un prix ou un devis écrit avant le début du travail et évitez de tout payer d'avance."}, slug: "services", codes: ["serv"], en: "Local services", fr: "Services locaux", about: "transport, repairs, cleaning, beauty and other local services" },
  { tips: {"h": "Before you buy fashion or beauty products", "hfr": "Avant d'acheter mode ou beauté", "items": ["Ask for the exact size and measurements, as sizes differ between US and European brands.", "Ask for clear photos in daylight to see the real colour and any wear.", "For beauty products, check the expiry date and that the item is sealed.", "For designer items, ask for the receipt or proof of purchase."], "fr": "Demandez la taille exacte, des photos à la lumière du jour et vérifiez la date de péremption des produits."}, slug: "fashion-beauty", codes: ["mode", "beauty"], en: "Fashion & beauty", fr: "Mode & beauté", about: "clothes, shoes, bags and beauty products" },
  { tips: {"h": "Before you book an outing or buy tickets", "hfr": "Avant de réserver une sortie ou d'acheter des billets", "items": ["Check the date, the time and the meeting place, and what the price includes.", "For event tickets, ask how the ticket will be transferred and buy close to the event only from someone you can meet.", "For boat trips and activities, ask what happens if the weather is bad.", "Contact the restaurant or organiser in the chat to confirm opening hours before you go."], "fr": "Vérifiez la date, l'heure et ce qui est compris, et ce qui se passe en cas de mauvais temps."}, slug: "restaurants-leisure", codes: ["food", "lois", "billet"], en: "Restaurants, leisure & tickets", fr: "Restaurants, loisirs & billetterie", about: "restaurants, bars, outings, activities and event tickets" },
  { tips: {"h": "Before you buy", "hfr": "Avant d'acheter", "items": ["For pets, ask to see the animal with its mother if possible and ask for vaccination records.", "For professional equipment, ask to see it working and ask about its age and maintenance.", "Meet in a public place in daylight and check the item before paying.", "Read our guide to avoiding scams if anything feels wrong."], "fr": "Pour un animal, demandez le carnet de vaccination ; pour du matériel, voyez-le fonctionner avant de payer."}, slug: "other", codes: ["pets", "pro", "bonplan", "autres"], en: "Pets, pro equipment & more", fr: "Animaux, matériel pro & divers", about: "pets, professional equipment and everything else" }
];

// French versions of the category pages (c/<slug>-fr.html), for French-side searches.
const CATEGORY_FR = {
  "cars-for-sale": { about: "voitures d'occasion, pick-up et utilitaires", items: ["Demandez de quel côté de l'île la voiture est immatriculée et vérifiez que le nom sur la carte grise est bien celui du vendeur.", "Demandez le dernier contrôle technique et le carnet d'entretien ; l'air salin est dur pour les voitures, cherchez la rouille sous la caisse et autour des passages de roue.", "Essayez la voiture de jour, avec une montée, et vérifiez que la climatisation souffle froid.", "Comparez le prix avec les voitures semblables de cette catégorie avant de faire une offre."] },
  "car-rentals": { about: "locations de voitures à la journée ou à la semaine", items: ["Demandez ce que le prix comprend : assurance, franchise, conducteur supplémentaire et taxes, et si le tarif est par jour ou par semaine.", "Vérifiez que vous pouvez rouler avec cette voiture côté français et côté hollandais.", "Photographiez la voiture avec le loueur avant de partir, y compris les rayures existantes et le niveau de carburant.", "Convenez du versement et de la restitution de la caution, et gardez les conditions par écrit dans la messagerie."] },
  "scooters-motorbikes": { about: "scooters, motos et quads", items: ["Vérifiez les papiers et que le numéro de cadre correspond aux documents.", "Démarrez le moteur à froid : un scooter qui ne démarre qu'à chaud peut avoir besoin de réparations.", "Contrôlez les pneus, les freins et la chaîne ou la courroie, et demandez la date du dernier entretien.", "Vérifiez qu'un casque est inclus ou prévoyez-en un."] },
  "boats": { about: "bateaux, jet-skis et matériel marin", items: ["Demandez les papiers d'immatriculation et de propriété, et de quel côté de l'île le bateau est immatriculé.", "Pour un moteur, demandez les heures d'utilisation et le dernier entretien, et écoutez-le tourner dans l'eau si possible.", "Vérifiez la coque, la remorque et l'électricité (dégâts de l'eau salée).", "Pour un grand bateau, une expertise par un professionnel indépendant vaut son prix."] },
  "property": { about: "appartements, maisons, chambres et terrains à louer ou à vendre", items: ["Visitez en personne avant de payer, et n'envoyez jamais de caution pour un logement que vous n'avez pas vu.", "Demandez ce que le loyer comprend : l'eau, l'électricité, internet et les meubles changent d'un logement à l'autre.", "Regardez le quartier le soir et par forte pluie si possible, et demandez s'il y a des volets anticycloniques.", "Obtenez par écrit le bail, le montant de la caution et le préavis."] },
  "furniture-home": { about: "meubles, réfrigérateurs, lave-linge et climatiseurs", items: ["Demandez les dimensions exactes et mesurez vos portes.", "Demandez à voir l'appareil fonctionner : frigo froid, lave-linge sur un cycle complet, climatiseur qui souffle froid.", "Prévoyez le transport : demandez au vendeur ou cherchez un transporteur dans la catégorie Services.", "Vérifiez l'humidité et les insectes sur les meubles en bois."] },
  "electronics": { about: "téléphones, ordinateurs, télévisions et consoles de jeux", items: ["Testez l'appareil sur place : écran, boutons, caméra, prise de charge et batterie.", "Pour un téléphone, vérifiez avant de payer qu'il n'est pas bloqué par un opérateur ou un compte (iCloud ou Google).", "Demandez la boîte ou la facture d'origine.", "Rencontrez-vous dans un lieu public fréquenté et payez seulement après le test."] },
  "jobs": { about: "offres d'emploi et demandes d'emploi", items: ["Un vrai employeur ne vous demande jamais d'argent pour obtenir un emploi ou un permis de travail.", "Demandez le nom de l'entreprise, l'adresse et les horaires, et vérifiez que le poste et le salaire sont clairement décrits.", "Vérifiez les règles de permis de travail du côté de l'île où se trouve l'emploi.", "Passez l'entretien dans un lieu public ou professionnel."] },
  "services": { about: "transport, réparations, ménage, beauté et autres services locaux", items: ["Demandez un prix clair ou un devis écrit avant le début du travail.", "Demandez des photos de travaux précédents ou des références.", "Convenez de la date, de l'heure et de ce qui est compris, et gardez-le dans la messagerie.", "Pour un gros travail, évitez de tout payer d'avance ; un acompte est plus courant."] },
  "fashion-beauty": { about: "vêtements, chaussures, sacs et produits de beauté", items: ["Demandez la taille exacte et les mesures, car les tailles américaines et européennes diffèrent.", "Demandez des photos nettes à la lumière du jour pour voir la vraie couleur et l'usure.", "Pour un produit de beauté, vérifiez la date de péremption et qu'il est scellé.", "Pour un article de marque, demandez la facture ou une preuve d'achat."] },
  "restaurants-leisure": { about: "restaurants, bars, sorties, activités et billets", items: ["Vérifiez la date, l'heure, le lieu de rendez-vous et ce que le prix comprend.", "Pour un billet, demandez comment il sera transféré et n'achetez près de la date qu'à quelqu'un que vous pouvez rencontrer.", "Pour une sortie en bateau ou une activité, demandez ce qui se passe en cas de mauvais temps.", "Confirmez les horaires avec le restaurant ou l'organisateur avant de vous déplacer."] },
  "other": { about: "animaux, matériel professionnel et le reste", items: ["Pour un animal, demandez à le voir avec sa mère si possible et demandez le carnet de vaccination.", "Pour du matériel professionnel, demandez à le voir fonctionner, avec son âge et son entretien.", "Rencontrez-vous de jour dans un lieu public et vérifiez avant de payer.", "Au moindre doute, lisez notre guide pour éviter les arnaques."] }
};

const CATEGORY_NAV = `<nav class="guides" aria-label="Categories"><h2>Categories</h2><ul>
${CATEGORY_PAGES.map(c => `<li><a href="/c/${c.slug}.html">${esc(c.en)}</a> / <a href="/c/${c.slug}-fr.html" lang="fr">${esc(c.fr)}</a></li>`).join("\n")}
</ul></nav>`;

const alternates = cat => [["en", ""], ["fr", "-fr"], ["x-default", ""]]
  .map(([lang, suffix]) => `<link rel="alternate" hreflang="${lang}" href="${SITE}/c/${cat.slug}${suffix}.html">`).join("\n");

function categoryPageFr(cat, listings) {
  const mine = listings.filter(l => cat.codes.includes(l.category)).sort((a, b) => Number(b.id) - Number(a.id));
  const latest = mine.length < 3
    ? listings.filter(l => !cat.codes.includes(l.category)).sort((a, b) => Number(b.id) - Number(a.id)).slice(0, 6)
    : [];
  const fr = CATEGORY_FR[cat.slug];
  const pageUrl = `${SITE}/c/${cat.slug}-fr.html`;
  const name = `${cat.fr} à Saint-Martin / Sint Maarten`;
  const description = `${cat.fr} à Saint-Martin et Sint Maarten : ${fr.about}, par des vendeurs des deux côtés de l'île. Prix en euros ou en dollars, annonce gratuite.`;
  const item = (l, heading) => itemFor(l, heading).replace(" / day</p>", " / jour</p>");
  const count = mine.length ? `${mine.length} annonce${mine.length > 1 ? "s" : ""}` : "aucune annonce";
  const ld = {
    "@context": "https://schema.org", "@type": "CollectionPage", name, url: pageUrl, inLanguage: "fr",
    isPartOf: { "@id": `${SITE}/#website` },
    mainEntity: { "@type": "ItemList", numberOfItems: mine.length,
      itemListElement: mine.slice(0, 100).map((l, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE}/l/${l.id}.html`, name: l.title })) }
  };
  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(cat.fr)} à Saint-Martin | Buy Sell Trade SXM</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(pageUrl)}">
${alternates(cat)}
<meta property="og:title" content="${esc(name)}">
<meta property="og:url" content="${esc(pageUrl)}">
<meta property="og:image" content="${SITE}/og-image.jpg">
<link rel="stylesheet" href="/listing-page.css">
<link rel="icon" type="image/png" sizes="32x32" href="/icons/favicon-32.png">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>
</head>
<body>
<header><a href="/">Buy Sell Trade SXM</a> · <a href="/c/${cat.slug}.html" lang="en">English</a></header>
<main>
<h1>${esc(name)}</h1>
<p>${esc(cat.fr)} sur Buy Sell Trade SXM, la place de marché locale et gratuite de Saint-Martin et Sint Maarten : ${esc(fr.about)}, par des vendeurs du côté français et du côté hollandais. Chaque annonce indique son prix en euros ou en dollars et son quartier ; ouvrez-la pour voir les photos, puis contactez le vendeur par la messagerie. En ce moment : ${count}.</p>
${mine.length ? `<ul class="listing-directory">${mine.map(l => item(l)).join("\n")}</ul>` : `<p>Aucune annonce dans cette catégorie pour le moment. <a href="/#browse">Voir toutes les annonces</a> ou <a href="/guides/post-free-ad.html">publier une annonce gratuite</a>.</p>`}
${latest.length ? `<h2>Dernières annonces à Saint-Martin / Sint Maarten</h2>
<ul class="listing-directory">${latest.map(l => item(l, "h3")).join("\n")}</ul>
` : ""}<h2>${esc(cat.tips.hfr)}</h2>
<ul>${fr.items.map(t => `<li>${esc(t)}</li>`).join("")}</ul>
<p>Plus de conseils : <a href="/guides/buy-sell-safely.html">acheter et vendre en sécurité</a> · <a href="/guides/avoid-scams.html">éviter les arnaques</a>.</p>
<p class="more"><a href="/#browse">Chercher dans le marché</a> · <a href="/l/">Toutes les annonces</a></p>
${CATEGORY_NAV}
${GUIDES}
</main>
</body>
</html>
`;
}

function categoryPageFor(cat, listings) {
  const mine = listings.filter(l => cat.codes.includes(l.category)).sort((a, b) => Number(b.id) - Number(a.id));
  const pageUrl = `${SITE}/c/${cat.slug}.html`;
  const title = `${cat.en} in St Maarten / St Martin | Buy Sell Trade SXM`;
  const count = mine.length ? `${mine.length} listing${mine.length > 1 ? "s" : ""} right now` : "no listings right now";
  // No live count in the snippet: "no listings right now" gave searchers no reason to click.
  const description = `${cat.en} in Saint-Martin and Sint Maarten: ${cat.about}, from local sellers on both sides of the island. Prices in dollars or euros, free to post.`;
  // Under 3 listings the page would be nearly empty for search engines: also show the newest
  // listings of the whole island so it always has real, fresh content (owner: keep these pages indexed).
  const latest = mine.length < 3
    ? listings.filter(l => !cat.codes.includes(l.category)).sort((a, b) => Number(b.id) - Number(a.id)).slice(0, 6)
    : [];
  const ld = {
    "@context": "https://schema.org", "@type": "CollectionPage", name: `${cat.en} in St Maarten / St Martin`, url: pageUrl,
    isPartOf: { "@id": `${SITE}/#website` },
    mainEntity: { "@type": "ItemList", numberOfItems: mine.length,
      itemListElement: mine.slice(0, 100).map((l, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE}/l/${l.id}.html`, name: l.title })) }
  };
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(pageUrl)}">
${alternates(cat)}
<meta property="og:title" content="${esc(title)}">
<meta property="og:url" content="${esc(pageUrl)}">
<meta property="og:image" content="${SITE}/og-image.jpg">
<link rel="stylesheet" href="/listing-page.css">
<link rel="icon" type="image/png" sizes="32x32" href="/icons/favicon-32.png">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>
</head>
<body>
<header><a href="/">Buy Sell Trade SXM</a> · <a href="/c/${cat.slug}-fr.html" lang="fr">Français</a></header>
<main>
<h1>${esc(cat.en)} in St Maarten / St Martin</h1>
<p>${esc(cat.en)} on Buy Sell Trade SXM, the free local marketplace for Saint-Martin and Sint Maarten: ${esc(cat.about)}, from sellers on the French side and the Dutch side. Every listing shows its price in US dollars or euros and its area of the island; open one for photos and details, then contact the seller in the chat. There ${mine.length === 1 ? "is" : "are"} ${esc(count.replace(" right now", ""))} at the moment.</p>
<p lang="fr">${esc(cat.fr)} à Saint-Martin et Sint Maarten sur Buy Sell Trade SXM, la marketplace locale gratuite : annonces des deux côtés de l'île, prix en euros ou en dollars, quartier indiqué.</p>
${mine.length ? `<ul class="listing-directory">${mine.map(l => itemFor(l)).join("\n")}</ul>` : `<p>No listings in this category right now. <a href="/#browse">See all listings</a> or <a href="/guides/post-free-ad.html">post a free ad</a>.</p>`}
${latest.length ? `<h2>Latest listings in St Maarten / St Martin</h2>
<ul class="listing-directory">${latest.map(l => itemFor(l, "h3")).join("\n")}</ul>
` : ""}${cat.tips ? `<h2>${esc(cat.tips.h)}</h2>
<ul>${cat.tips.items.map(t => `<li>${esc(t)}</li>`).join("")}</ul>
<p lang="fr"><strong>${esc(cat.tips.hfr)} :</strong> ${esc(cat.tips.fr)}</p>
<p>More advice: <a href="/guides/buy-sell-safely.html">buy and sell safely</a> · <a href="/guides/avoid-scams.html">avoid scams</a>.</p>
` : ""}<p class="more"><a href="/#browse">Search and filter the marketplace</a> · <a href="/l/">All listings</a></p>
${CATEGORY_NAV}
${GUIDES}
</main>
</body>
</html>
`;
}

function sitemapFor(listings) {
  const entries = STATIC_URLS.concat(CATEGORY_PAGES.flatMap(c => [{ loc: `${SITE}/c/${c.slug}.html` }, { loc: `${SITE}/c/${c.slug}-fr.html` }]), listings.map(l => ({
    loc: `${SITE}/l/${l.id}.html`,
    lastmod: l.created_at ? String(l.created_at).slice(0, 10) : undefined
  })));
  const body = entries.map(e =>
    `  <url>\n    <loc>${esc(e.loc)}</loc>\n${e.lastmod ? `    <lastmod>${e.lastmod}</lastmod>\n` : ""}  </url>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}

function directoryFor(listings) {
  const items = listings.map(l => itemFor(l)).join("\n");
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>St Maarten &amp; St Martin Classifieds: All Listings | Buy Sell Trade SXM</title>
<meta name="description" content="All classifieds in St Maarten and St Martin (Sint Maarten / Saint-Martin): cars, rentals, jobs, furniture, services and businesses for sale. Contact sellers on Buy Sell Trade SXM.">
<link rel="canonical" href="${SITE}/l/">
<link rel="stylesheet" href="/listing-page.css">
<link rel="icon" type="image/png" sizes="32x32" href="/icons/favicon-32.png">
</head>
<body>
<header><a href="/">Buy Sell Trade SXM</a></header>
<main>
<h1>Marketplace listings in Saint-Martin &amp; Sint Maarten</h1>
<p>Browse listings from local sellers on both sides of the island. Open a listing for photos and details, then contact the seller through the marketplace.</p>
<p lang="fr">Petites annonces de Saint-Martin et Sint Maarten : consultez les photos et les détails, puis contactez le vendeur sur la marketplace.</p>
${items ? `<ul class="listing-directory">${items}</ul>` : "<p>No listings available at the moment. Please check back soon.</p>"}
<p class="more"><a href="/#browse">Search and filter the marketplace</a></p>
${CATEGORY_NAV}
${GUIDES}
</main>
</body>
</html>
`;
}

async function main() {
  const listings = (await fetchListings()).filter(l => /^[\w-]+$/.test(String(l.id)) && l.title);
  const dir = path.join(outRoot, "l");
  fs.mkdirSync(dir, { recursive: true });

  const wanted = new Set(["index.html", ...listings.map(l => `${l.id}.html`)]);
  let removed = 0;
  for (const file of fs.readdirSync(dir)) {
    if (file.endsWith(".html") && !wanted.has(file)) {
      fs.unlinkSync(path.join(dir, file));
      removed++;
    }
  }
  const shareDir = path.join(outRoot, "s");
  fs.mkdirSync(shareDir, { recursive: true });
  const wantedShare = new Set(listings.flatMap(l => [`${l.id}.html`, `${l.id}.jpg`]));
  for (const file of fs.readdirSync(shareDir)) {
    if (!wantedShare.has(file)) fs.unlinkSync(path.join(shareDir, file));
  }

  let branded = 0;
  for (const l of listings) {
    let shareImg = null;
    const photo = firstPhoto(l);
    if (photo) {
      try {
        fs.writeFileSync(path.join(shareDir, `${l.id}.jpg`), await shareImage(photo));
        shareImg = `${SITE}/s/${l.id}.jpg`;
        branded++;
      } catch (err) {
        // A broken photo must not stop the other pages; this one falls back to the plain image.
        console.warn(`listing ${l.id}: no share image (${err.message})`);
        fs.rmSync(path.join(shareDir, `${l.id}.jpg`), { force: true });
      }
    }
    fs.writeFileSync(path.join(dir, `${l.id}.html`), pageFor(l, shareImg, relatedFor(l, listings)));
    fs.writeFileSync(path.join(shareDir, `${l.id}.html`), sharePageFor(l, shareImg || photo || `${SITE}/og-image.jpg`));
  }
  fs.writeFileSync(path.join(dir, "index.html"), directoryFor(listings));
  const catDir = path.join(outRoot, "c");
  fs.mkdirSync(catDir, { recursive: true });
  for (const cat of CATEGORY_PAGES) {
    fs.writeFileSync(path.join(catDir, `${cat.slug}.html`), categoryPageFor(cat, listings));
    fs.writeFileSync(path.join(catDir, `${cat.slug}-fr.html`), categoryPageFr(cat, listings));
  }
  // Git does not track an empty folder; don't leave one behind.
  for (const d of [dir, shareDir]) if (!fs.readdirSync(d).length) fs.rmdirSync(d);

  fs.writeFileSync(path.join(outRoot, "sitemap.xml"), sitemapFor(listings));
  console.log(`${listings.length} listing page(s) written (${branded} share image(s)), ${removed} removed, ${CATEGORY_PAGES.length * 2} category pages, sitemap has ${STATIC_URLS.length + CATEGORY_PAGES.length * 2 + listings.length} URLs`);
}

module.exports = { directoryFor, pageFor, relatedFor, sitemapFor, categoryPageFor, categoryPageFr, CATEGORY_PAGES };

if (require.main === module) main().catch(err => {
  console.error(err.message || err);
  process.exit(1);
});
