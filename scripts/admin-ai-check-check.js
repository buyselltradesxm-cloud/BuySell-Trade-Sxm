// Admin review queue shows why the automatic AI check hid a listing; the old Amazon scan button is gone.
// Local fixtures only (serve the repo on 127.0.0.1:5173).
const { chromium } = require("playwright"); const assert = require("assert");
(async()=>{const b=await chromium.launch();try{for(const r of ["/","/marketplace.html"]){const p=await b.newPage({serviceWorkers:"block"});
await p.route(/^https?:\/\/(?!127\.0\.0\.1)/,x=>x.fulfill({body:""}));await p.goto("http://127.0.0.1:5173"+r+"?local=1");
const t=await p.evaluate(async()=>{state.lang="fr";isAdminUser=()=>true;const l={...L[0],id:"q1",moderationStatus:"pending"};adminListingRecords=[l];
window.SB=window.SB||{};SB.fetchAiChecks=async ids=>ids.map(id=>({listing_id:id,checked_at:"2026-11-30",flagged:true,reason:"Photo 2 : arme à feu"}));
const host=document.createElement("div");document.body.appendChild(host);host.innerHTML=adminModerationHTML();await new Promise(r=>setTimeout(r,50));
return {text:document.getElementById("aiScan-q1")?.textContent, oldButton:host.innerHTML.includes("scanListingPhotosAdmin")};});
assert.strictEqual(t.text,"⚠ IA : Photo 2 : arme à feu");assert.strictEqual(t.oldButton,false);console.log(r,"admin queue shows the AI reason");await p.close();}}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
