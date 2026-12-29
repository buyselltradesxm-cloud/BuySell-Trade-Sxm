// French <-> English search: checks search-words.json and the website's translated search.
// Needs the site served locally (QA_BASE, default http://127.0.0.1:5173).
const fs = require('fs'), path = require('path'), assert = require('assert');
const {chromium} = require('playwright');
const base = process.env.QA_BASE || 'http://127.0.0.1:5173';

const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'search-words.json'), 'utf8'));
for(const group of data.groups){
  assert(group.length > 1, `group with one word: ${group}`);
  assert.strictEqual(new Set(group).size, group.length, `repeated word in ${group}`);
  // The apps fold accents and case themselves, but the list must already be folded to match.
  for(const w of group) assert(/^[a-z0-9]+( [a-z0-9]+)*$/.test(w), `"${w}" must be lowercase, no accents, single spaces`);
}

const cases = [
  // [query, listing, should match]
  ['fridge', {t:'Frigo Samsung', cat:'menag'}, true],
  ['fridges', {t:'Frigo Samsung', cat:'menag'}, true],
  ['frigo', {t:'Fridge for sale', cat:'menag'}, true],
  ['washing machine', {t:'Lave-linge Whirlpool', cat:'menag'}, true],
  ['washing machine samsung', {t:'Lave linge Samsung', cat:'menag'}, true],
  ['washing machine samsung', {t:'Lave linge LG', cat:'menag'}, false],
  ['bed', {t:'Lit double', cat:'meub'}, true],
  ['mattress', {t:'Lit double avec matelas', cat:'meub'}, true],
  ['sea view', {t:'Appartement vue mer', cat:'immo'}, true],
  ['air conditioner', {t:'Climatiseur 12000 BTU', cat:'menag'}, true],
  ['climatiseur', {t:'Accessoires et achat', cat:'elec'}, false],   // "ac" only as a whole word
  ['voiture', {t:'Vends canapé car je déménage', cat:'meub'}, false], // French "car" = because
  ['emploi', {t:'Laptop works great', cat:'elec'}, false],           // "work" is not a translation target
  ['chien', {t:'Puppy and dog toys', cat:'pets'}, true],
  ['stroller', {t:'Poussette Chicco', cat:'autres'}, true],
  ['lave linge', {t:'Lave-linge Whirlpool', cat:'menag'}, true],
  ['house', {t:'Matelas 140x190 et sommier', cat:'meub'}, false],    // not through the category name "Maison & meubles"
  ['room', {t:'Sweat homme, pièce unique', cat:'mode'}, false],
  ['room', {t:'Appartement 2 chambres', cat:'immo'}, true],
  ['bureau', {t:'Ground Floor Office/ Retail Space', cat:'immo'}, true],
  ['hoodie', {t:'Sweat à capuche Jack & Jones', cat:'mode'}, true],
  // Hidden keywords from the listing-keywords function (misspelled "Caouche" = couch)
  ['canapé', {t:'Caouche grise', cat:'autres'}, false],
  ['canapé', {t:'Caouche grise', kw:'couch canape sofa gris grey', cat:'autres'}, true],
  ['sofa grey', {t:'Caouche grise', kw:'couch canape sofa gris grey', cat:'autres'}, true],
  ['Réfrigérateur', {t:'fridge LG', cat:'autres'}, true],
  // A word counts from its start only, and common typos are in the word list
  ['table', {t:'Matelas confortable', cat:'autres'}, false],
  ['table', {t:'Tables de jardin', cat:'autres'}, true],
  ['ac', {t:'Black jacket', cat:'autres'}, false],
  ['ac', {t:'AC unit 12000 BTU', cat:'autres'}, true],
  ['ps', {t:'PS5 slim', cat:'autres'}, true],
  ['aparment', {t:'Studio, bel appartement', cat:'immo'}, true],
  ['iphnoe', {t:'iPhone 16', cat:'elec'}, true],
  ['i phone', {t:'Samsung Galaxy', cat:'elec'}, false],
  // A category's broad words must not name one precise item
  ['sofa', {t:'Buffet ancien', cat:'meub'}, false],
  ['phone', {t:'Security camera', cat:'elec', sub:'cameras'}, false],
  ['plumber', {t:'Babysitting', cat:'serv'}, false],
  ['truck', {t:'Suzuki Swift', cat:'voit', sub:'car-sale'}, false],
  ['maison', {t:'Buffet ancien', cat:'meub'}, false],
  ['scooter', {t:'BMX', cat:'scoot', sub:'bicycle-sale'}, false],
  ['sofa for sale', {t:'Grey sofa', cat:'meub'}, true],
];

// Cars to buy and cars to rent are never mixed. [query, in the rentals category, listings that must show]
const stock = [
  {id:'swift', t:'Suzuki Swift', cat:'voit', sub:'car-sale'},
  {id:'dealer', t:'Kia Rio', cat:'voit', sub:'dealer-inventory'},
  {id:'bumper', t:'Suzuki bumper', kw:'car parts', cat:'voit', sub:'auto-parts'},
  {id:'garage', t:'Car repair', kw:'toyota', cat:'serv', sub:'mechanic-service'},
  {id:'hire', t:'Suzuki Jimny', cat:'locvoit', sub:'rental-car'},
  {id:'jeep', t:'Jeep Wrangler', desc:'Sunny Rentals', cat:'locvoit', sub:'rental-car'},
  {id:'hilux', t:'Toyota Hilux', cat:'locvoit', sub:'rental-car'},
  {id:'tour', t:'Island tour', cat:'locvoit', sub:'rental-tour'},
  {id:'flat', t:'Apartment', cat:'immo', sub:'rent-apartment'},
  {id:'condo', t:'Apartment', cat:'immo', sub:'sale-apartment'},
  {id:'van', t:'Renault Trafic', cat:'voit', sub:'van-sale'},
  {id:'sail', t:'Lagoon 42', cat:'bat', sub:'boat-sale'},
  {id:'trailer', t:'Trailer', kw:'boat trailer', cat:'bat', sub:'marine-trailer'},
  {id:'charter', t:'Lagoon day charter', cat:'bat', sub:'boat-rental'},
  {id:'trip', t:'Sunset boat trip', cat:'tourism', sub:'boat-trips'},
  {id:'vespa', t:'Vespa 125', cat:'scoot', sub:'scooter-sale'},
  {id:'bmx', t:'BMX', cat:'scoot', sub:'bicycle-sale'},
  {id:'exhaust', t:'Exhaust', kw:'scooter parts', cat:'scoot', sub:'motorbike-parts'},
  {id:'quad', t:'Scooter per day', cat:'locvoit', sub:'rental-other'},
  {id:'waiter', t:'Waiter wanted', cat:'job', sub:'hospitality'},
  {id:'anna', t:'Experienced waiter', cat:'job', sub:'looking-work'},
  {id:'laptop', t:'Laptop, works great', cat:'elec', sub:'laptops'},
];
const separated = [
  ['car', false, 'swift dealer van'], ['the car', false, 'swift dealer van'], ['voiture à vendre', false, 'swift dealer van'],
  ['Suzuki', false, 'swift bumper'], ['car parts', false, 'bumper'],
  ['car rental', false, 'hire jeep hilux tour quad'], ['location voiture', false, 'hire jeep hilux tour quad'], ['suzuki', true, 'bumper hire'],
  ['toyota', false, 'garage'], ['jeep', false, ''], ['sunny', false, ''], ['jeep', true, 'jeep'], ['jeep rental', false, 'jeep'], ['island tour', false, 'tour trip'],
  ['apartment', false, 'flat condo'], ['apartment for rent', false, 'flat'], ['apartment for sale', false, 'condo'],
  ['boat', false, 'sail'], ['bateau à vendre', false, 'sail'], ['boat rental', false, 'charter'], ['boat trailer', false, 'trailer'], ['lagoon', false, 'sail'], ['charter', false, ''], ['boat trip', false, 'trip'],
  ['scooter', false, 'vespa'], ['bike', false, 'vespa bmx'], ['scooter parts', false, 'exhaust'], ['scooter rental', false, 'quad'],
  ['job', false, 'waiter'], ['emploi', false, 'waiter'], ['waiter job', false, 'waiter'], ['waiter', false, 'waiter anna'],
  ['looking for work', false, 'anna'], ['cherche emploi', false, 'anna'], ['cv', false, 'anna'],
];

(async()=>{
  const browser = await chromium.launch();
  try {
  for(const page of ['/', '/marketplace.html']){
    const p = await browser.newPage({serviceWorkers:'block'});
    await p.goto(base + page + '?local=1', {waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>typeof searchWordMap !== 'undefined' && searchWordMap && searchWordMap.size > 0, null, {timeout:15000});
    const got = await p.evaluate(cases=>cases.map(([q, l])=>listingMatchesQuery({desc:'', area:'Marigot', ...l}, q)), cases);
    cases.forEach(([q, l, want], i)=>assert.strictEqual(got[i], want, `${page}: "${q}" vs "${l.t}" should be ${want}`));
    const shown = await p.evaluate(([stock, qs])=>qs.map(([q, inRentals])=>refineSearch(
      stock.filter(l=>listingMatchesQuery({desc:'', area:'Marigot', ...l}, q)), q, inRentals).map(l=>l.id).join(' ')), [stock, separated]);
    separated.forEach(([q, inRentals, want], i)=>assert.strictEqual(shown[i], want, `${page}: "${q}"${inRentals ? ' in rentals' : ''}`));
    assert.strictEqual(await p.evaluate(l=>refineSearch([l], 'job').length, {t:'Might need a spray job', cat:'scoot', sub:'scooter-sale'}), 0);
    // Only a rental matches (the i10 sample listing): an empty page with a button to the rentals.
    await p.fill('#q', 'i10'); await p.press('#q', 'Enter');
    assert.strictEqual(await p.evaluate(()=>gridList.length), 0, `${page}: "i10" is only for rent`);
    await p.click('.no-results button');
    assert(await p.evaluate(()=>gridList.length > 0 && gridList.every(isRentalPost)), `${page}: the button shows the rentals`);
    // The real search box: a search, then an emptied box brings everything back without Enter.
    await p.fill('#q', 'zzzz'); await p.press('#q', 'Enter');
    assert.strictEqual(await p.evaluate(()=>state.q), 'zzzz');
    await p.fill('#q', '');
    assert.strictEqual(await p.evaluate(()=>state.q), '', `${page}: emptied box clears the search`);
    await p.close();
    console.log(`${page}: ${cases.length} French/English search cases passed`);
  }
  } finally { await browser.close(); }
})().catch(e=>{ console.error(e.message || e); process.exitCode = 1; });
