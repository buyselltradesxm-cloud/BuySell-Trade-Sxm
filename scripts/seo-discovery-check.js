const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { directoryFor, pageFor, relatedFor, sitemapFor } = require("./build-listing-pages");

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
for (const guide of ['where-to-buy-sell-sxm', 'post-free-ad', 'sell-before-moving', 'facebook-groups-vs-marketplace']) {
  assert(sitemap.includes(`<loc>https://buyselltradesxm.com/guides/${guide}.html</loc>`), `${guide} is in the sitemap`);
  assert(fs.existsSync(path.join(root, 'guides', guide + '.html')), `${guide} page exists`);
}
const { urlsFrom } = require('./indexnow-ping');
assert.deepEqual(urlsFrom('<loc>https://buyselltradesxm.com/a</loc><loc> https://evil.test/b </loc>'), ['https://buyselltradesxm.com/a'], 'IndexNow only sends our own URLs');
const key = /const KEY = "([0-9a-f]{32})"/.exec(fs.readFileSync(path.join(__dirname, 'indexnow-ping.js'), 'utf8'))[1];
assert.equal(fs.readFileSync(path.join(root, key + '.txt'), 'utf8').trim(), key, 'IndexNow key file is served with the key');
console.log('SEO discovery checks passed: homepage → directory → listings; escaping, currencies, rental units, empty state and sitemap.');
