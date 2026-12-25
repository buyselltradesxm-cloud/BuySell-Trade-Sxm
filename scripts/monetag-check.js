// monetag.js: no extra ad in the app, on a sign-in link or before Accept; signed-in people only get the sealed Adsterra frame.
const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const source = fs.readFileSync(require('path').join(__dirname, '..', 'monetag.js'), 'utf8');

function run({ native, keys = {}, url = '', accepted = true, lateKeys } = {}) {
  let onLoad;
  const added = [];
  const data = { ...keys };
  if (accepted) data.bst_extra_ads = JSON.stringify({ value: 'yes', at: Date.now() });
  const localStorage = {
    getItem: k => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = v; },
    key: i => Object.keys(data)[i],
    get length() { return Object.keys(data).length; }
  };
  vm.runInNewContext(source, {
    window: { __BST_NATIVE_ADS__: native, addEventListener(type, fn) { if (type === 'load') onLoad = fn; } },
    localStorage,
    sessionStorage: { getItem: () => null },
    location: { search: url, hash: '' },
    setTimeout() {},
    document: {
      readyState: lateKeys ? 'loading' : 'complete',
      documentElement: { lang: 'en' },
      querySelector: () => null,
      getElementById: () => null,
      createElement: () => ({ dataset: {}, style: {}, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } }),
      body: { appendChild: el => added.push(el) }
    }
  });
  if (lateKeys) { Object.assign(data, lateKeys); onLoad(); }
  return added;
}

const web = run();
assert.deepEqual(web.map(e => e.src), ['https://nap5k.com/tag.min.js', 'https://buyselltradesxm-cloud.github.io/legal/adsterra.html'], 'signed-out visitor who accepted gets both ads');
assert.notEqual(new URL(web[1].src).host, 'buyselltradesxm.com', 'the Adsterra frame must be on another address');
assert.ok(!web[1].attrs.sandbox.includes('allow-top-navigation'), 'the ad cannot redirect the page');
assert.ok(!source.includes('bauval.org'), 'Adsterra code never runs in the page itself');
assert.equal(web[0].dataset.zone, '12562793');
assert.equal(run({ accepted: false }).length, 0, 'nothing before Accept');
assert.equal(run({ native: true }).length, 0, 'never in the apps');
const sealedOnly = ['https://buyselltradesxm-cloud.github.io/legal/adsterra.html'];
assert.deepEqual(run({ keys: { 'sb-abc-auth-token': '{}' } }).map(e => e.src), sealedOnly, 'signed in: never Monetag, only the sealed frame');
assert.equal(run({ accepted: false, keys: { 'sb-abc-auth-token': '{}' } }).length, 0, 'signed in: nothing before Accept');
assert.equal(run({ url: '?code=xyz' }).length, 0, 'never on a sign-in link');
assert.deepEqual(run({ lateKeys: { 'sb-abc-auth-token': '{}' } }).map(e => e.src), sealedOnly, 'signing in after the page started still blocks Monetag');
assert.equal(run({ accepted: false, keys: { bst_monetag: JSON.stringify({ value: 'yes', at: Date.now() }) } }).length, 0, 'an old Monetag-only Accept does not cover Adsterra');
console.log('monetag check passed');
