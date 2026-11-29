// Cancel the App Review submission that is still WAITING_FOR_REVIEW (the owner asked for it).
// A submission already IN_REVIEW is never touched. The version stays as a draft, nothing is deleted.
const {appleClient} = require('./configure-testflight-internal');
const APP = '6809964445';

async function cancelWaiting(api) {
  const subs = await api(`/v1/reviewSubmissions?filter[app]=${APP}&filter[platform]=IOS&limit=20`);
  if (subs.data.some(s => s.attributes.state === 'IN_REVIEW')) throw new Error('Apple is already reviewing it — not cancelled');
  const waiting = subs.data.filter(s => s.attributes.state === 'WAITING_FOR_REVIEW');
  if (!waiting.length) return {cancelled: [], note: 'nothing waiting'};
  for (const s of waiting) await api(`/v1/reviewSubmissions/${s.id}`, 'PATCH', {data: {type: 'reviewSubmissions', id: s.id, attributes: {canceled: true}}});
  const after = await api(`/v1/reviewSubmissions?filter[app]=${APP}&filter[platform]=IOS&limit=20`);
  return {cancelled: waiting.map(s => s.id), now: after.data.filter(s => waiting.some(w => w.id === s.id)).map(s => ({id: s.id, state: s.attributes.state}))};
}

module.exports = {cancelWaiting};
if (require.main === module) {
  cancelWaiting(appleClient(process.env)).then(r => console.log(JSON.stringify(r, null, 2))).catch(e => { console.error(e.message); process.exit(1); });
}
