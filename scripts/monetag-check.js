// monetag.js: nothing in the app or on a sign-in link; Monetag needs Accept + signed out; the sealed Adsterra frame waits for Accept only where the law asks.
const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const source = fs.readFileSync(require('path').join(__dirname, '..', 'monetag.js'), 'utf8');

async function run({ native, keys = {}, url = '', accepted = true, lateKeys, loc, gpc, answer } = {}) {
  let onLoad;
  const added = [];
  const data = { ...keys };
  if (answer) data.bst_extra_ads = JSON.stringify({ value: answer, at: Date.now() });
  else if (accepted) data.bst_extra_ads = JSON.stringify({ value: 'yes', at: Date.now() });
  const localStorage = {
    getItem: k => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = v; },
    key: i => Object.keys(data)[i],
    get length() { return Object.keys(data).length; }
  };
  vm.runInNewContext(source, {
    window: { __BST_NATIVE_ADS__: native, addEventListener(type, fn) { if (type === 'load') onLoad = fn; }, dispatchEvent() {} },
    localStorage, URL, Event: class {}, navigator: { globalPrivacyControl: gpc },
    fetch: async () => ({ ok: !!loc, text: async () => `h=x\nloc=${loc}\n` }),
    sessionStorage: { getItem: () => null },
    location: { search: url, hash: '' },
    setTimeout() {},
    document: {
      readyState: lateKeys ? 'loading' : 'complete',
      documentElement: { lang: 'en' },
      querySelector: () => null,
      querySelectorAll: () => added.filter(e => e.attrs['data-bst-extra'] === ''),
      getElementById: () => null,
      createElement: () => ({ dataset: {}, style: {}, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } }),
      body: { appendChild: el => added.push(el) }
    }
  });
  if (lateKeys) { Object.assign(data, lateKeys); onLoad(); }
  await new Promise(setImmediate);
  return added;
}

(async () => {
const web = await run();
assert.deepEqual(web.map(e => e.src), ['https://nap5k.com/tag.min.js', 'https://buyselltradesxm-cloud.github.io/legal/adsterra.html'], 'signed-out visitor who accepted gets both ads');
assert.notEqual(new URL(web[1].src).host, 'buyselltradesxm.com', 'the Adsterra frame must be on another address');
assert.ok(!web[1].attrs.sandbox.includes('allow-top-navigation'), 'the ad cannot redirect the page');
assert.ok(!source.includes('bauval.org'), 'Adsterra code never runs in the page itself');
assert.equal(web[0].dataset.zone, '12562793');
assert.equal((await run({ accepted: false })).length, 0, 'nothing before Accept');
assert.equal((await run({ native: true })).length, 0, 'never in the apps');
const sealedOnly = ['https://buyselltradesxm-cloud.github.io/legal/adsterra.html'];
assert.deepEqual((await run({ keys: { 'sb-abc-auth-token': '{}' } })).map(e => e.src), sealedOnly, 'signed in: never Monetag, only the sealed frame');
assert.equal((await run({ accepted: false, keys: { 'sb-abc-auth-token': '{}' } })).length, 0, 'signed in: nothing before Accept');
assert.equal((await run({ url: '?code=xyz' })).length, 0, 'never on a sign-in link');
assert.deepEqual((await run({ lateKeys: { 'sb-abc-auth-token': '{}' } })).map(e => e.src), sealedOnly, 'signing in after the page started still blocks Monetag');
assert.equal((await run({ accepted: false, keys: { bst_monetag: JSON.stringify({ value: 'yes', at: Date.now() }) } })).length, 0, 'an old Monetag-only Accept does not cover Adsterra');
const show = async o => (await run({ accepted: false, ...o })).map(e => e.src);
assert.deepEqual(await show({ loc: 'SX' }), sealedOnly, 'Sint Maarten: sealed ad without asking, no Monetag');
assert.deepEqual(await show({ loc: 'US', keys: { 'sb-abc-auth-token': '{}' } }), sealedOnly, 'signed-in people see it too');
for (const loc of ['FR', 'MF', 'GP', 'GB', 'XX', undefined]) assert.deepEqual(await show({ loc }), [], loc + ': ask first');
assert.deepEqual(await show({ loc: 'US', gpc: true }), [], 'privacy signal: ask first');
assert.deepEqual(await show({ loc: 'SX', answer: 'no' }), [], 'a no is respected');
assert.deepEqual(await show({ loc: 'SX', answer: 'sealed' }), sealedOnly, 'no to Monetag only');
assert.equal((await show({ loc: 'SX', answer: 'monetag' })).length, 2);
assert.deepEqual(await show({ loc: 'FR', answer: 'monetag' }), [], 'a Monetag-only answer does not count where we must ask');
assert.deepEqual(await show({ loc: 'SX', native: true }), [], 'never in the apps');
console.log('monetag check passed');
})().catch(e => { console.error(e); process.exitCode = 1; });
