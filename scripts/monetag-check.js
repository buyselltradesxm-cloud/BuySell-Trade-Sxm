// monetag.js must never load its third-party tag for the app, a signed-in person or a sign-in link.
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
assert.deepEqual(web.map(e => e.src), ['https://buyselltradesxm-cloud.github.io/legal/adsterra.html'], 'only the sealed Adsterra frame; Monetag is off');
assert.ok(!web[0].attrs.sandbox.includes('allow-top-navigation'), 'the ad cannot redirect the page');
for (const page of ['index.html', 'marketplace.html']) {
  const csp = fs.readFileSync(require('path').join(__dirname, '..', page), 'utf8');
  assert.ok(!/(script|connect)-src 'self' https: /.test(csp), page + ': scripts stay limited to known addresses');
}
assert.ok(!source.includes('bauval.org'), 'Adsterra code never runs in the page itself');
assert.equal(run({ accepted: false }).length, 0, 'nothing before Accept');
assert.equal(run({ native: true }).length, 0, 'never in the apps');
assert.equal(run({ keys: { 'sb-abc-auth-token': '{}' } }).length, 0, 'never when signed in');
assert.equal(run({ url: '?code=xyz' }).length, 0, 'never on a sign-in link');
assert.equal(run({ lateKeys: { 'sb-abc-auth-token': '{}' } }).length, 0, 'signing in after the page started still blocks the tag');
assert.equal(run({ accepted: false, keys: { bst_monetag: JSON.stringify({ value: 'yes', at: Date.now() }) } }).length, 0, 'an old Monetag-only Accept does not cover Adsterra');
console.log('monetag check passed');
