// Read-only: prints the App Store listing text (name, subtitle, keywords, promo text) per language.
// Used for App Store SEO work; it can only send GET requests.
const {appleClient} = require('./configure-testflight-internal');
const APP = '6809964445';

async function readListing(api) {
  const get = route => api(route, 'GET');
  const out = {appInfos: [], versions: []};
  for (const info of (await get(`/v1/apps/${APP}/appInfos`)).data) {
    const locs = await get(`/v1/appInfos/${info.id}/appInfoLocalizations?limit=50`);
    out.appInfos.push({state: info.attributes.appStoreState || info.attributes.state,
      locales: locs.data.map(l => ({locale: l.attributes.locale, name: l.attributes.name, subtitle: l.attributes.subtitle}))});
  }
  for (const v of (await get(`/v1/apps/${APP}/appStoreVersions?filter[platform]=IOS&limit=5`)).data) {
    const locs = await get(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations?limit=50`);
    out.versions.push({version: v.attributes.versionString, state: v.attributes.appStoreState,
      locales: locs.data.map(l => ({locale: l.attributes.locale, keywords: l.attributes.keywords, promotionalText: l.attributes.promotionalText}))});
  }
  return out;
}

module.exports = {readListing};
if (require.main === module) {
  const api = appleClient(process.env);
  readListing((route, method) => {
    if (method !== 'GET') throw new Error('read-only');
    return api(route, 'GET');
  }).then(r => console.log(JSON.stringify(r, null, 2))).catch(e => { console.error(e.message); process.exit(1); });
}
