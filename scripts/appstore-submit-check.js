// Offline checks for submit-appstore-review.js with a fake App Store Connect API.
const assert = require('node:assert/strict');
const {submit, whatsNewFor, readNotes, readListing} = require('./submit-appstore-review');
function fake({subState, versions, versionsAfterCancel}) {
  let cancelled = false;
  const calls = [];
  const api = async (route, method = 'GET', body) => {
    calls.push([method, route.split('?')[0], body]);
    if (route.startsWith('/v1/builds?')) return {data: [{id: 'b1', attributes: {version: '1', processingState: 'VALID'}}]};
    if (route.startsWith('/v1/reviewSubmissions?')) return {data: subState ? [{id: 's0', attributes: {state: subState}}] : []};
    if (route.startsWith('/v1/reviewSubmissions/s0') && method === 'PATCH') { cancelled = true; return {}; }
    if (route.endsWith('/appInfos')) return {data: [{id: 'iLive', attributes: {state: 'READY_FOR_DISTRIBUTION'}}, {id: 'iNext', attributes: {state: 'PREPARE_FOR_SUBMISSION'}}]};
    if (route.startsWith('/v1/appInfos/')) return {data: [{id: 'a1', attributes: {locale: 'fr-FR'}}, {id: 'a2', attributes: {locale: 'en-US'}}]};
    if (route.startsWith('/v1/apps/')) return {data: cancelled && versionsAfterCancel ? versionsAfterCancel : versions};
    if (route === '/v1/appStoreVersions' && method === 'POST') return {data: {id: 'vNew', attributes: {versionString: '1.0.16'}}};
    if (route.includes('/appStoreVersionLocalizations?')) return {data: [{id: 'l1', attributes: {locale: 'fr-FR'}}, {id: 'l2', attributes: {locale: 'en-US'}}]};
    if (route === '/v1/reviewSubmissions' && method === 'POST') return {data: {id: 's1', attributes: {state: 'READY_FOR_REVIEW'}}};
    if (route.endsWith('/items?limit=50')) return {data: []};
    if (route.startsWith('/v1/reviewSubmissions/') && method === 'GET') return {data: {attributes: {state: 'WAITING_FOR_REVIEW'}}};
    return {};
  };
  return {api, calls, writes: () => calls.filter(c => c[0] !== 'GET')};
}
const notes = {fr: 'Nouveautés', en: 'New'};
const live = [{id: 'v9', attributes: {versionString: '1.0.9', appStoreState: 'READY_FOR_SALE'}}];
(async () => {
  assert.equal(whatsNewFor('fr-FR', notes), 'Nouveautés');
  assert.equal(whatsNewFor('en-US', notes), 'New');
  assert.ok(readNotes('1.0.16').fr.includes('vendeurs'));
  let f = fake({versions: live});
  const plan = await submit(f.api, '1.0.16', notes, true);
  assert.equal(f.writes().length, 0, 'Dry run never writes');
  assert.match(plan.steps[0], /create version 1.0.16/);
  f = fake({subState: 'WAITING_FOR_REVIEW', versions: live});
  await assert.rejects(submit(f.api, '1.0.16', notes, false), /already WAITING_FOR_REVIEW/);
  assert.equal(f.writes().length, 0, 'A waiting submission is never touched');
  f = fake({versions: [...live, {id: 'v16', attributes: {versionString: '1.0.16', appStoreState: 'WAITING_FOR_REVIEW'}}]});
  await assert.rejects(submit(f.api, '1.0.16', notes, false), /not editable/);
  f = fake({versions: [...live, {id: 'v15', attributes: {versionString: '1.0.15', appStoreState: 'PREPARE_FOR_SUBMISSION'}}]});
  const done = await submit(f.api, '1.0.16', notes, false);
  assert.ok(f.calls.some(c => c[0] === 'PATCH' && c[1] === '/v1/appStoreVersions/v15' && c[2].data.attributes.versionString === '1.0.16'), 'Renames the editable version');
  assert.ok(f.calls.some(c => c[1] === '/v1/appStoreVersions/v15/relationships/build' && c[2].data.id === 'b1'), 'Attaches the tested build');
  assert.equal(f.calls.filter(c => c[1].startsWith('/v1/appStoreVersionLocalizations/')).length, 2, 'What\'s New on every language');
  assert.equal(done.submission.state, 'WAITING_FOR_REVIEW');
  assert.ok(!f.calls.some(c => c[1].includes('appInfo')), 'No listing given: name/subtitle untouched');
  // App Store SEO text: keywords per language; name/subtitle only on the app info being prepared.
  const listing = readListing();
  assert.equal(listing.en.name, 'Buy Sell Trade SXM St Maarten');
  f = fake({versions: [...live, {id: 'v15', attributes: {versionString: '1.0.15', appStoreState: 'PREPARE_FOR_SUBMISSION'}}]});
  const dryListing = await submit(f.api, '1.0.16', notes, true, {listing});
  assert.equal(f.writes().length, 0, 'Dry run with listing never writes');
  assert.ok(dryListing.steps.some(s => /subtitle/.test(s)));
  await submit(f.api, '1.0.16', notes, false, {listing});
  const patch = id => f.calls.find(c => c[0] === 'PATCH' && c[1] === id)[2].data.attributes;
  assert.equal(patch('/v1/appStoreVersionLocalizations/l1').keywords, listing.fr.keywords);
  assert.equal(patch('/v1/appStoreVersionLocalizations/l2').keywords, listing.en.keywords);
  assert.equal(patch('/v1/appInfoLocalizations/a1').subtitle, 'Petites annonces Saint-Martin');
  assert.equal(patch('/v1/appInfoLocalizations/a2').name, 'Buy Sell Trade SXM St Maarten');
  assert.ok(!f.calls.some(c => c[1].startsWith('/v1/appInfos/iLive')), 'The live app info is never edited');
  const subPatch = f.calls.findIndex(c => c[0] === 'PATCH' && c[1].startsWith('/v1/reviewSubmissions/'));
  assert.ok(f.calls.findIndex(c => c[1] === '/v1/appInfoLocalizations/a2') < subPatch, 'Listing set before submitting');
  const bad = require('node:path').join(require('node:os').tmpdir(), 'bad-listing.json');
  require('node:fs').writeFileSync(bad, JSON.stringify({en: {name: 'x'.repeat(31)}}));
  assert.throws(() => readListing(bad), /limits/, 'Over-long text is refused');
  // Replacing a waiting submission: only on request, only WAITING_FOR_REVIEW, never IN_REVIEW.
  const v18 = state => ({id: 'v18', attributes: {versionString: '1.0.18', appStoreState: state}});
  f = fake({subState: 'IN_REVIEW', versions: [...live, v18('IN_REVIEW')]});
  await assert.rejects(submit(f.api, '1.0.19', notes, false, {replaceWaiting: true, pause: async () => {}}), /already IN_REVIEW/);
  assert.equal(f.writes().length, 0, 'A submission Apple is reviewing is never cancelled');
  f = fake({subState: 'WAITING_FOR_REVIEW', versions: [...live, v18('WAITING_FOR_REVIEW')]});
  const dry = await submit(f.api, '1.0.19', notes, true, {replaceWaiting: true});
  assert.equal(f.writes().length, 0, 'Dry run never cancels'); assert.match(dry.steps[0], /cancel waiting submission s0/);
  f = fake({subState: 'WAITING_FOR_REVIEW', versions: [...live, v18('WAITING_FOR_REVIEW')], versionsAfterCancel: [...live, v18('DEVELOPER_REJECTED')]});
  const replaced = await submit(f.api, '1.0.19', notes, false, {replaceWaiting: true, pause: async () => {}});
  assert.ok(f.calls.some(c => c[0] === 'PATCH' && c[1] === '/v1/reviewSubmissions/s0' && c[2].data.attributes.canceled === true), 'Cancels the waiting submission');
  assert.ok(f.calls.some(c => c[0] === 'PATCH' && c[1] === '/v1/appStoreVersions/v18' && c[2].data.attributes.versionString === '1.0.19'), 'Reuses the released version as 1.0.19');
  assert.equal(replaced.submission.state, 'WAITING_FOR_REVIEW');
  console.log('App Store submit helper checks passed');
})().catch(e => { console.error(e); process.exit(1); });
