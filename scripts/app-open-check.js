// Checks the launch ("app open") timing in native-admob.js with a fake AdMob plugin:
// shown once when ready inside [minLoadMs, coldWindowMs], even after a tap, never after the window.
// Run: node scripts/app-open-check.js
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const source = fs.readFileSync(path.join(__dirname, '..', 'native-admob.js'), 'utf8');
const wait = ms => new Promise(r => setTimeout(r, ms));
let lastRun = null;

async function launch({ loadMs, tapAtMs, consentMs = 0, opts = {}, steps = [], runMs = 900, proAt = null, pro = false, consentFails = 0 }) {
  const ticks = [];
  let onScreen = '', shown = 0, loads = 0, consentCalls = 0, inter = 0;
  const ids = [], reports = [], shownIds = [], perUnit = {};
  const listeners = {};
  const doc = {
    readyState: 'complete', visibilityState: 'visible', hidden: false,
    documentElement: { classList: { add() {} } },
    addEventListener(type, fn) { (listeners[type] = listeners[type] || []).push(fn); },
    querySelector: () => null, querySelectorAll: () => [], getElementById: () => null,
  };
  const AdMob = {
    addListener() {}, initialize: async () => {}, requestConsentInfo: () => wait(consentMs).then(() => { if (++consentCalls <= consentFails) throw new Error('Request consent info failed'); return { canRequestAds: true }; }),
    showBanner: async () => {}, hideBanner: async () => {}, resumeBanner: async () => {}, removeBanner: async () => {},
    prepareInterstitial: async () => {}, showInterstitial: async () => { inter += 1; }, trackingAuthorizationStatus: async () => ({ status: 'authorized' }), showAppOpen: async ({ adId } = {}) => { onScreen = adId; setTimeout(() => { onScreen = ''; }, opts.showMs || 0); if (opts.showMs) wait(0).then(() => {}); shown += 1; shownIds.push(adId); lastRun.log.push('show ' + adId + ' at ' + (Date.now() - win.performance.timeOrigin)); if (opts.showMs) await wait(opts.showMs); },
    loadAppOpen: ({ adId }) => {
      if (adId === onScreen) lastRun.reloadedOnScreen = true; loads += 1; ids.push(adId); if (lastRun) lastRun.log.push('load ' + adId + ' at ' + (Date.now() - win.performance.timeOrigin));
      const first = (perUnit[adId] = (perUnit[adId] || 0) + 1) === 1;
      if ((opts.mainFails && adId === 'o') || (opts.backupFails && adId === 'ob')) return Promise.reject(new Error('No fill.'));
      const unitMs = adId === 'o' ? opts.mainMs : opts.backupMs; // per-unit first load time (Android asks both at once)
      return wait(first ? (unitMs != null ? unitMs : loadMs) : (opts.reloadMs || loadMs));
    },
  };
  const win = {
    Capacitor: { isNativePlatform: () => true, getPlatform: () => opts.platform || 'android', isPluginAvailable: () => false, Plugins: {} },
    BSTAdMob: AdMob,
    AdsConfig: { admob: { testing: true, banner: { android: 'b' }, interstitial: opts.inter ? { android: 'i', ios: 'i' } : undefined,
      interstitialOptions: opts.inter, appOpen: { android: 'o', ios: 'o' }, appOpenBackup: { android: 'ob', ios: 'ob' },
      appOpenOptions: Object.assign({ minLoadMs: 150, coldWindowMs: 600, resumeAfterMs: 30000, cooldownMs: 60000, maxPerSession: 6 }, opts) } },
    performance: { timeOrigin: Date.now() },
    __BST_REPORT__: m => reports.push(m),
    __BST_AD_FREE__: proAt == null ? false : undefined,
    addEventListener(type, fn) { (listeners['w:' + type] = listeners['w:' + type] || []).push(fn); },
  };
  const context = Object.assign(win, {
    window: win, document: doc, clearTimeout,
    setTimeout: (fn, ms, ...rest) => { if (lastRun && ms < 5000) lastRun.log.push('timer ' + ms + ' at ' + (Date.now() - win.performance.timeOrigin)); return setTimeout(() => { if (lastRun && ms < 5000) lastRun.log.push('fire ' + ms + ' at ' + (Date.now() - win.performance.timeOrigin)); fn(...rest); }, opts.earlyTimers ? Math.max(0, (ms || 0) - 40) : ms); }, setInterval: fn => { ticks.push(fn); return 0; }, Date, Math, Promise, Number, String,
    MutationObserver: class { observe() {} },
  });
  const t0 = Date.now(); lastRun = { reports, ids, log: [] }; // printed if a check fails
  vm.runInNewContext(source, context);
  if (tapAtMs != null) setTimeout(() => (listeners.pointerdown || []).forEach(fn => fn()), tapAtMs);
  const fire = type => (listeners[type] || []).forEach(fn => fn());
  const visible = v => { doc.visibilityState = v ? 'visible' : 'hidden'; doc.hidden = !v; fire('visibilitychange'); };
  if (proAt != null) setTimeout(() => { win.__BST_AD_FREE__ = pro; fire('w:bst:ad-free'); }, proAt);
  const act = { tap: () => fire('pointerdown'), tab: () => fire('w:sxmTab'), browse: () => win.__BST_ADMOB_SET_BROWSE__(true),
    away: () => win.__BST_ADMOB_SET_BROWSE__(false), tick: () => ticks.forEach(fn => fn()) };
  for (const [at, what] of steps) setTimeout(() => act[what] ? act[what]() : visible(what === 'show'), at);
  await wait(runMs);
  lastRun.log.push('end ' + (Date.now() - t0) + ' ms, shown ' + shown);
  return opts.inter ? inter : opts.reports ? { reports, shown } : opts.ids ? { ids, shown, shownIds } : opts.countLoads ? loads : shown;
}

(async () => {
  assert.equal(await launch({ loadMs: 20 }), 1, 'fast ad: shown once after minLoadMs');
  assert.equal(await launch({ loadMs: 350 }), 1, 'ad ready after minLoadMs but inside the window: shown');
  assert.equal(await launch({ loadMs: 800 }), 0, 'ad ready after the window: not shown');
  assert.equal(await launch({ loadMs: 350, tapAtMs: 200 }), 1, 'user tapped before the ad was ready: still shown (like Tchala Plus)');
  assert.equal(await launch({ loadMs: 500, consentMs: 300, runMs: 1100 }), 1, 'window counts from consent, not page start');
  // Fix 3: a slow privacy/tracking step must not use up the launch window.
  assert.equal(await launch({ loadMs: 20, consentMs: 700, runMs: 1000 }), 1, 'slow consent: launch ad still shown');
  // Fix 1: back in the app while the ad is still loading: shown once it arrives.
  const resume = { cooldownMs: 0, resumeAfterMs: 100, resumeWaitMs: 300, coldWindowMs: 1 }; // no launch ad in resume checks
  assert.equal(await launch({ loadMs: 300, tapAtMs: 10, opts: resume,
    steps: [[50, 'hide'], [200, 'show']], runMs: 700 }), 1, 'resume before reload finished: shown when ready');
  assert.equal(await launch({ loadMs: 300, tapAtMs: 10, opts: resume,
    steps: [[50, 'hide'], [200, 'show'], [250, 'tap']], runMs: 700 }), 0, 'resume, user tapped before ready: not shown');
  assert.equal(await launch({ loadMs: 800, tapAtMs: 10, opts: resume,
    steps: [[50, 'hide'], [200, 'show']], runMs: 1000 }), 0, 'resume, ad later than the wait: not shown');
  // Fix 2: an ad older than maxAgeMs is reloaded instead of shown stale.
  assert.equal(await launch({ loadMs: 20, tapAtMs: 10, opts: Object.assign({ maxAgeMs: 100, reloadMs: 50 }, resume),
    steps: [[50, 'hide'], [300, 'show']], runMs: 700 }), 1, 'expired ad: reloaded, then shown');
  // Every return shows the ad (owner, 2026-12-20, both stores), but not a return from our own ad.
  const every = { cooldownMs: 0, resumeAfterMs: 100, coldWindowMs: 1, maxPerSession: 1000, ownAdGapMs: 300 };
  assert.equal(await launch({ loadMs: 20, opts: every,
    steps: [[50, 'hide'], [200, 'show'], [700, 'hide'], [1500, 'show'], [2000, 'hide'], [2200, 'show']], runMs: 3500 }), 3, 'every return: ad each time');
  assert.equal(await launch({ loadMs: 20, opts: every,
    steps: [[50, 'hide'], [200, 'show'], [250, 'hide'], [1500, 'show']], runMs: 2500 }), 1, 'page hid for our own ad: no second ad on its return');
  for (const platform of ['android', 'ios']) {
    assert.equal(await launch({ loadMs: 20, opts: Object.assign({ platform }, every),
      steps: [[50, 'hide'], [200, 'show'], [700, 'hide'], [1500, 'show']], runMs: 2500 }), 2, platform + ': every return');
  }
  // Everyone sees the app-open ad, whatever the account check says or when it lands.
  assert.equal(await launch({ loadMs: 20, proAt: 400, pro: true }), 1, 'Pro members see the app-open ad too');
  assert.equal(await launch({ loadMs: 20, proAt: 400, pro: false }), 1, 'late account check says not Pro: shown then');
  assert.equal(await launch({ loadMs: 20, proAt: 800, pro: false }), 1, 'account check still pending: shown anyway');
  // Start-up retry: a failed privacy check no longer leaves the whole visit without ads.
  assert.equal(await launch({ loadMs: 20, consentFails: 1, opts: { countLoads: true }, runMs: 5400 }), 2, 'failed start: both units requested again after 5 s');
  // iOS: Google first, the backup unit (with Liftoff + Pangle) only after the main one has no ad.
  assert.deepEqual(await launch({ loadMs: 20, opts: { coldWindowMs: 3000, ids: true, platform: 'ios' } }), { ids: ['o'], shown: 1, shownIds: ['o'] }, 'iOS main unit has an ad: backup never asked');
  assert.deepEqual(await launch({ loadMs: 20, opts: { coldWindowMs: 3000, ids: true, platform: 'ios', mainFails: true } }), { ids: ['o', 'ob'], shown: 1, shownIds: ['ob'] }, 'iOS main unit empty: backup asked and shown');
  // Android: Google (main unit) first; both units asked at once, the backup shown only when Google has none.
  assert.deepEqual(await launch({ loadMs: 20, opts: { coldWindowMs: 3000, ids: true } }), { ids: ['o', 'ob'], shown: 1, shownIds: ['o'] }, 'Android both have an ad: Google shown');
  assert.deepEqual(await launch({ loadMs: 20, opts: { coldWindowMs: 3000, ids: true, mainFails: true } }), { ids: ['o', 'ob'], shown: 1, shownIds: ['ob'] }, 'Android Google empty: backup shown');
  assert.deepEqual(await launch({ loadMs: 20, opts: { coldWindowMs: 3000, ids: true, backupFails: true } }), { ids: ['o', 'ob'], shown: 1, shownIds: ['o'] }, 'Android backup empty: Google shown');
  assert.deepEqual((await launch({ loadMs: 20, opts: { coldWindowMs: 3000, ids: true, mainMs: 250, backupMs: 20, mainWaitMs: 400 } })).shownIds, ['o'], 'Android Google a bit slower than backup: Google still shown');
  assert.deepEqual((await launch({ loadMs: 20, opts: { coldWindowMs: 3000, ids: true, mainMs: 2000, backupMs: 20, mainWaitMs: 100 } })).shownIds, ['ob'], 'Android Google too slow: backup shown inside the launch window');
  // An unused backup ad is kept for the next return.
  assert.deepEqual((await launch({ loadMs: 20, opts: Object.assign({ ids: true }, every),
    steps: [[50, 'hide'], [200, 'show']], runMs: 700 })).shownIds, ['o'], 'resume: Google first when ready');
  assert.deepEqual((await launch({ loadMs: 20, opts: Object.assign({ ids: true, mainFails: true }, every),
    steps: [[50, 'hide'], [200, 'show']], runMs: 700 })).shownIds, ['ob'], 'resume: Google empty, waiting backup ad shown');
  // Android only: an ad that arrives after the launch window is reported, never shown.
  const late = await launch({ loadMs: 1200, runMs: 2000, opts: { reports: true } });
  assert.equal(late.shown, 0, 'late ad not shown');
  assert.ok(late.reports.some(m => m.includes('android app open ready too late')), 'late ad reported');
  // Full-screen ad at tab changes (owner, 2026-12-22): iPhone 'sxmTab' event, Android __BST_ADMOB_SET_BROWSE__.
  const inter = { firstSessionDelayMs: 0, cooldownMs: 400, maxPerSession: 5 };
  const noLaunch = { coldWindowMs: 1 };
  assert.equal(await launch({ loadMs: 20, opts: Object.assign({ inter, platform: 'ios' }, noLaunch), steps: [[100, 'tab']], runMs: 300 }), 1, 'iPhone tab change: full-screen ad');
  assert.equal(await launch({ loadMs: 20, opts: Object.assign({ inter }, noLaunch), steps: [[100, 'browse']], runMs: 300 }), 1, 'Android tab change: full-screen ad');
  assert.equal(await launch({ loadMs: 20, opts: Object.assign({ inter }, noLaunch), steps: [[100, 'tab'], [200, 'tab'], [1800, 'tab']], runMs: 2000 }), 2, 'tab changes: never inside the gap between ads');
  assert.equal(await launch({ loadMs: 20, opts: Object.assign({ inter: Object.assign({}, inter, { firstSessionDelayMs: 60000 }) }, noLaunch), steps: [[100, 'tab']], runMs: 300 }), 0, 'tab change before the first-ad delay: no ad');
  assert.equal(await launch({ loadMs: 20, opts: { inter }, steps: [[400, 'tab']], runMs: 700 }), 0, 'tab change within a minute of the launch ad: no ad');
  // Never by a timer (owner, 2026-12-28), and an iPhone badge update is not a screen change.
  for (const platform of ['android', 'ios']) {
    assert.equal(await launch({ loadMs: 20, opts: Object.assign({ inter, platform }, noLaunch), steps: [[100, 'tick']], runMs: 300 }), 0, platform + ': no ad without a tap');
  }
  assert.equal(await launch({ loadMs: 20, opts: Object.assign({ inter, platform: 'ios' }, noLaunch), steps: [[100, 'away']], runMs: 300 }), 0, 'iPhone same screen reported again: no ad');
  // Linux/Android timers can fire a few ms early: an ad ready before minLoadMs must still show at launch.
  assert.equal(await launch({ loadMs: 20, opts: { earlyTimers: true, coldWindowMs: 3000 } }), 1, 'early timers: launch ad still shown');
  assert.equal(await launch({ loadMs: 20, opts: { earlyTimers: true, coldWindowMs: 3000, platform: 'ios' } }), 1, 'early timers (iOS path): launch ad still shown');
  // Android hands back the ad on screen if it is asked for again, so nothing may reload it until it closes.
await launch({ loadMs: 50, proAt: 250, opts: { showMs: 300 }, runMs: 700 });
assert.ok(lastRun.log.some(l => l.startsWith('show o')), 'the launch ad showed');
assert.ok(!lastRun.reloadedOnScreen, 'the ad on screen is not loaded again');

console.log('app-open-check: 39 checks passed');
})().catch(e => { console.error(e.message); console.error('last run:', JSON.stringify(lastRun)); process.exit(1); });
