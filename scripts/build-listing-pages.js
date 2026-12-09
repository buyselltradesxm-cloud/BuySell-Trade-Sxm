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
  { slug: "cars-for-sale", codes: ["voit"], en: "Cars for sale", fr: "Voitures à vendre", about: "used cars, trucks and vans" },
  { slug: "car-rentals", codes: ["locvoit"], en: "Car rentals", fr: "Location de voitures", about: "car rentals by the day or week" },
  { slug: "scooters-motorbikes", codes: ["scoot"], en: "Scooters & motorbikes", fr: "Scooters & motos", about: "scooters, motorbikes and quads" },
  { slug: "boats", codes: ["bat"], en: "Boats", fr: "Bateaux", about: "boats, jet skis and marine gear" },
  { slug: "property", codes: ["immo"], en: "Property for rent & sale", fr: "Immobilier : location & vente", about: "apartments, houses, rooms and land for rent or sale" },
  { slug: "furniture-home", codes: ["meub", "menag"], en: "Furniture & home appliances", fr: "Meubles & électroménager", about: "furniture, fridges, washing machines and air conditioners" },
  { slug: "electronics", codes: ["elec", "gaming"], en: "Electronics & gaming", fr: "Électronique & jeux vidéo", about: "phones, laptops, TVs and game consoles" },
  { slug: "jobs", codes: ["job"], en: "Jobs", fr: "Emplois", about: "job offers and people looking for work" },
  { slug: "services", codes: ["serv"], en: "Local services", fr: "Services locaux", about: "transport, repairs, cleaning, beauty and other local services" },
  { slug: "fashion-beauty", codes: ["mode", "beauty"], en: "Fashion & beauty", fr: "Mode & beauté", about: "clothes, shoes, bags and beauty products" },
  { slug: "restaurants-leisure", codes: ["food", "lois", "billet"], en: "Restaurants, leisure & tickets", fr: "Restaurants, loisirs & billetterie", about: "restaurants, bars, outings, activities and event tickets" },
  { slug: "other", codes: ["pets", "pro", "bonplan", "autres"], en: "Pets, pro equipment & more", fr: "Animaux, matériel pro & divers", about: "pets, professional equipment and everything else" }
];

const CATEGORY_NAV = `<nav class="guides" aria-label="Categories"><h2>Categories</h2><ul>
${CATEGORY_PAGES.map(c => `<li><a href="/c/${c.slug}.html">${esc(c.en)} / ${esc(c.fr)}</a></li>`).join("\n")}
</ul></nav>`;

function categoryPageFor(cat, listings) {
  const mine = listings.filter(l => cat.codes.includes(l.category)).sort((a, b) => Number(b.id) - Number(a.id));
  const pageUrl = `${SITE}/c/${cat.slug}.html`;
  const title = `${cat.en} in St Maarten / St Martin | Buy Sell Trade SXM`;
  const count = mine.length ? `${mine.length} listing${mine.length > 1 ? "s" : ""} right now` : "no listings right now";
  const description = `${cat.en} in Saint-Martin and Sint Maarten: ${cat.about}, from local sellers on both sides of the island. Prices in dollars or euros, ${count}.`;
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
<link rel="stylesheet" href="/listing-page.css">
<link rel="icon" type="image/png" sizes="32x32" href="/icons/favicon-32.png">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>
</head>
<body>
<header><a href="/">Buy Sell Trade SXM</a></header>
<main>
<h1>${esc(cat.en)} in St Maarten / St Martin</h1>
<p>${esc(cat.en)} on Buy Sell Trade SXM, the free local marketplace for Saint-Martin and Sint Maarten: ${esc(cat.about)}, from sellers on the French side and the Dutch side. Every listing shows its price in US dollars or euros and its area of the island; open one for photos and details, then contact the seller in the chat. There ${mine.length === 1 ? "is" : "are"} ${esc(count.replace(" right now", ""))} at the moment.</p>
<p lang="fr">${esc(cat.fr)} à Saint-Martin et Sint Maarten sur Buy Sell Trade SXM, la marketplace locale gratuite : annonces des deux côtés de l'île, prix en euros ou en dollars, quartier indiqué.</p>
${mine.length ? `<ul class="listing-directory">${mine.map(l => itemFor(l)).join("\n")}</ul>` : `<p>No listings in this category right now. <a href="/#browse">See all listings</a> or <a href="/guides/post-free-ad.html">post a free ad</a>.</p>`}
<p class="more"><a href="/#browse">Search and filter the marketplace</a> · <a href="/l/">All listings</a></p>
${CATEGORY_NAV}
${GUIDES}
</main>
</body>
</html>
`;
}

function sitemapFor(listings) {
  const entries = STATIC_URLS.concat(CATEGORY_PAGES.map(c => ({ loc: `${SITE}/c/${c.slug}.html` })), listings.map(l => ({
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
  for (const cat of CATEGORY_PAGES) fs.writeFileSync(path.join(catDir, `${cat.slug}.html`), categoryPageFor(cat, listings));
  // Git does not track an empty folder; don't leave one behind.
  for (const d of [dir, shareDir]) if (!fs.readdirSync(d).length) fs.rmdirSync(d);

  fs.writeFileSync(path.join(outRoot, "sitemap.xml"), sitemapFor(listings));
  console.log(`${listings.length} listing page(s) written (${branded} share image(s)), ${removed} removed, ${CATEGORY_PAGES.length} category pages, sitemap has ${STATIC_URLS.length + CATEGORY_PAGES.length + listings.length} URLs`);
}

module.exports = { directoryFor, pageFor, relatedFor, sitemapFor, categoryPageFor, CATEGORY_PAGES };

if (require.main === module) main().catch(err => {
  console.error(err.message || err);
  process.exit(1);
});
