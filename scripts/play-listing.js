// Google Play store listing text (title, short description, one SEO line in the full description).
// Dry run by default: opens an edit, prints current vs planned text, deletes the edit.
// PLAY_LISTING_APPLY=true commits the change (Google then reviews it). Only listing text is touched.
const crypto = require('node:crypto');
const PKG = 'com.korekdigitalmarketing.buyselltradesxm';
const API = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PKG}`;

const PLAN = {
  'en-US': {
    title: 'Buy Sell Trade SXM St Maarten',
    shortDescription: 'Saint Martin & Sint Maarten classifieds: cars, rentals, jobs, homes and more',
    seoLine: 'Classifieds for St Maarten, Sint Maarten and Saint Martin, from Philipsburg to Marigot: used cars, rentals, jobs, homes and more.',
  },
  'fr-FR': {
    title: 'Buy Sell Trade SXM St-Martin',
    shortDescription: 'Petites annonces Saint-Martin et SXM : voitures, locations, emploi, immobilier',
    seoLine: "Petites annonces à Saint-Martin et Sint Maarten, de Marigot à Philipsburg : voitures d'occasion, locations, emploi, immobilier et plus.",
  },
};

// Adds the SEO line as its own paragraph after the first one; unchanged if already there.
function withSeoLine(full, line) {
  if (full.includes(line)) return full;
  const parts = full.split('\n\n');
  parts.splice(1, 0, line);
  return parts.join('\n\n');
}

function planFor(language, current) {
  const p = PLAN[language];
  if (!p) return null;
  const next = {title: p.title, shortDescription: p.shortDescription, fullDescription: withSeoLine(current.fullDescription || '', p.seoLine)};
  if (next.title.length > 30 || next.shortDescription.length > 80 || next.fullDescription.length > 4000) throw new Error(`${language}: over Google Play limits`);
  return next;
}

async function token(sa) {
  const enc = v => Buffer.from(JSON.stringify(v)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const head = enc({alg: 'RS256', typ: 'JWT'});
  const body = enc({iss: sa.client_email, scope: 'https://www.googleapis.com/auth/androidpublisher', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 1800});
  const sig = crypto.createSign('RSA-SHA256').update(`${head}.${body}`).sign(sa.private_key, 'base64url');
  const r = await fetch('https://oauth2.googleapis.com/token', {method: 'POST', headers: {'content-type': 'application/x-www-form-urlencoded'},
    body: new URLSearchParams({grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${head}.${body}.${sig}`})});
  if (!r.ok) throw new Error('Google sign-in failed: ' + r.status);
  return (await r.json()).access_token;
}

async function run(apply) {
  const auth = {authorization: 'Bearer ' + await token(JSON.parse(process.env.PLAY_SERVICE_ACCOUNT_JSON || '{}'))};
  const call = async (path, method = 'GET', body) => {
    const r = await fetch(API + path, {method, headers: {...auth, 'content-type': 'application/json'}, body: body && JSON.stringify(body)});
    if (!r.ok) throw new Error(`${method} ${path.split('?')[0]} -> ${r.status} ${(await r.text()).slice(0, 300)}`);
    return r.status === 204 ? {} : r.json();
  };
  const edit = await call('/edits', 'POST', {});
  const report = [];
  try {
    for (const cur of (await call(`/edits/${edit.id}/listings`)).listings || []) {
      const next = planFor(cur.language, cur);
      report.push({language: cur.language, before: {title: cur.title, shortDescription: cur.shortDescription, fullStart: (cur.fullDescription || '').slice(0, 300)},
        after: next && {title: next.title, shortDescription: next.shortDescription, fullStart: next.fullDescription.slice(0, 420)}});
      if (next && apply) await call(`/edits/${edit.id}/listings/${cur.language}`, 'PATCH', next);
    }
    if (apply) { await call(`/edits/${edit.id}:commit`, 'POST'); return {applied: true, report}; }
  } finally {
    if (!apply) await call(`/edits/${edit.id}`, 'DELETE').catch(() => {});
  }
  return {applied: false, report};
}

module.exports = {withSeoLine, planFor, PLAN};
if (require.main === module) {
  run(process.env.PLAY_LISTING_APPLY === 'true').then(r => console.log(JSON.stringify(r, null, 2))).catch(e => { console.error(e.message); process.exit(1); });
}
