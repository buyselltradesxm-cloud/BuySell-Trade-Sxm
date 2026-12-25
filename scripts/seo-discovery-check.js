const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { directoryFor, pageFor, relatedFor, sitemapFor, categoryPageFor, categoryPageFr, CATEGORY_PAGES } = require("./build-listing-pages");

const listings = [
  { id: 57, title: 'Car & trailer <sale>', area: 'Marigot', side: 'fr', category: 'voit', price_eur: 1250, currency: 'eur' },
  { id: 'rental-test', title: 'Rental', area: 'Simpson Bay', side: 'nl', category: 'locvoit', price_usd: 45, currency: 'usd' },
  { id: 59, title: '</script><script>alert(1)</script>', category: 'food' }
];
const directory = directoryFor(listings);
for (const listing of listings) {
  assert(directory.includes(`href="/l/${listing.id}.html"`), 'Every listing has a crawlable link');
  assert(pageFor(listing).includes('href="/l/"'), 'Listing pages link back to the directory');
}
assert(directory.includes('Car &amp; trailer &lt;sale&gt;'));
assert(!directory.includes('<script>'), 'Seller titles cannot inject markup');
assert(directory.includes('$45 / day'), 'Rental price states its daily unit');
assert(directory.includes('€'), 'Euro prices retain the currency symbol');
assert(directory.includes('Sint Maarten') && directory.includes('Saint-Martin'));
assert(directoryFor([]).includes('No listings available'), 'Empty catalog still has a useful page');
assert(directory.includes('<link rel="canonical" href="https://buyselltradesxm.com/l/">'));
const related = relatedFor({ id: 99, category: 'locvoit' }, listings.concat({ id: 99, category: 'locvoit' }));
assert.equal(related[0].id, 'rental-test', 'Related listings put the same category first');
assert(!related.some(o => o.id === 99), 'A listing is never related to itself');
const withRelated = pageFor(listings[0], null, related);
assert(withRelated.includes('href="/l/rental-test.html"') && withRelated.includes('href="/guides/avoid-scams.html"'), 'Listing pages link to other listings and the guides');
assert(!withRelated.includes('<script>alert'), 'Related titles are escaped too');
const sitemap = sitemapFor(listings);
assert(sitemap.includes('<loc>https://buyselltradesxm.com/l/</loc>'));
assert(!sitemap.includes('2026-09-29'), 'Do not publish the obsolete fixed homepage modification date');
assert(!sitemap.includes('/s/'), 'Redirecting social preview pages stay out of the sitemap');
const root = path.join(__dirname, '..');
for (const file of ['index.html', 'marketplace.html']) {
  assert(fs.readFileSync(path.join(root, file), 'utf8').includes('href="/l/"'), `${file} exposes the directory without JavaScript`);
}
for (const guide of ['where-to-buy-sell-sxm', 'post-free-ad', 'sell-before-moving', 'facebook-groups-vs-marketplace', 'business-for-sale']) {
  assert(sitemap.includes(`<loc>https://buyselltradesxm.com/guides/${guide}.html</loc>`), `${guide} is in the sitemap`);
  assert(fs.existsSync(path.join(root, 'guides', guide + '.html')), `${guide} page exists`);
}
// category pages: every category code has a page, pages list their own listings, escape titles, survive empty
const codes = new Set(CATEGORY_PAGES.flatMap(c => c.codes));
for (const code of ['voit', 'immo', 'elec', 'meub', 'mode', 'job', 'serv', 'pets', 'bat', 'gaming', 'beauty', 'scoot', 'locvoit', 'menag', 'food', 'lois', 'billet', 'pro', 'bonplan', 'autres']) assert(codes.has(code), `category ${code} has a page`);
const cars = categoryPageFor(CATEGORY_PAGES.find(c => c.slug === 'cars-for-sale'), listings);
const carsOwn = cars.split('Latest listings in St Maarten')[0]; // the island-wide block comes after the category's own list
assert(carsOwn.includes('href="/l/57.html"') && !carsOwn.includes('href="/l/rental-test.html"'), 'Car page lists cars only in its own list');
assert(cars.includes('Car &amp; trailer &lt;sale&gt;') && !cars.includes('<sale>'), 'Category pages escape titles');
assert(cars.includes('<link rel="canonical" href="https://buyselltradesxm.com/c/cars-for-sale.html">'));
assert(categoryPageFor(CATEGORY_PAGES[0], []).includes('No listings in this category right now'), 'Empty category still renders');
const emptyJobs = categoryPageFor(CATEGORY_PAGES.find(c => c.slug === 'jobs'), listings);
assert(!/right now\./.test(emptyJobs.match(/<meta name="description" content="([^"]*)"/)[1]), 'No live count in the search snippet');
assert(!emptyJobs.includes('noindex'), 'Thin category pages stay indexable');
assert(emptyJobs.includes('Latest listings in St Maarten / St Martin') && /href="\/l\/\d+\.html"/.test(emptyJobs), 'Thin category page shows the newest island listings');
assert(!cars.includes('Latest listings in St Maarten') || listings.filter(l => l.category === 'voit').length < 3, 'Full category pages do not add the extra block');
assert(sitemap.includes('<loc>https://buyselltradesxm.com/c/property.html</loc>') && directory.includes('href="/c/jobs.html"'), 'Category pages are in the sitemap and linked from the directory');
JSON.parse(/ld\+json">([\s\S]*?)<\/script>/.exec(cars)[1]);
const { urlsFrom } = require('./indexnow-ping');
assert.deepEqual(urlsFrom('<loc>https://buyselltradesxm.com/a</loc><loc> https://evil.test/b </loc>'), ['https://buyselltradesxm.com/a'], 'IndexNow only sends our own URLs');
const key = /const KEY = "([0-9a-f]{32})"/.exec(fs.readFileSync(path.join(__dirname, 'indexnow-ping.js'), 'utf8'))[1];
assert.equal(fs.readFileSync(path.join(root, key + '.txt'), 'utf8').trim(), key, 'IndexNow key file is served with the key');
console.log('SEO discovery checks passed: homepage → directory → listings; escaping, currencies, rental units, empty state and sitemap.');

// long seller titles are shortened for search results, short ones keep the brand
const titleOf = l => pageFor(l).match(/<title>(.*?)<\/title>/)[1];
const long = titleOf({ id: 1, title: 'Very long seller headline '.repeat(6), area: 'Simpson Bay', side: 'nl', currency: 'usd', price_usd: 1200 });
assert(long.length <= 70 && long.includes('…') && long.endsWith('St Maarten'), 'Long titles are clipped and keep the island');
assert(titleOf({ id: 2, title: 'Sofa', side: 'fr' }) === 'Sofa – St Martin | Buy Sell Trade SXM', 'Short titles keep the brand');

for (const cat of CATEGORY_PAGES) {
  const fr = categoryPageFr(cat, listings);
  const url = `https://buyselltradesxm.com/c/${cat.slug}-fr.html`;
  assert(fr.includes('<html lang="fr">') && fr.includes(`<link rel="canonical" href="${url}">`), 'French category page: ' + cat.slug);
  assert(fr.includes('hreflang="en"') && categoryPageFor(cat, []).includes(`hreflang="fr" href="${url}"`) && sitemap.includes(`<loc>${url}</loc>`), 'French page is linked both ways and in the sitemap: ' + cat.slug);
}
console.log('French category pages OK');
