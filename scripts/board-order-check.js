// Home strip: boosted listings first, then the newest ones, never only the boosted.
const {chromium}=require('playwright');const assert=require('node:assert/strict');
const base=process.env.QA_BASE||'http://127.0.0.1:5173';
(async()=>{const b=await chromium.launch();try{await Promise.all(['/','/marketplace.html'].map(async route=>{const p=await b.newPage({viewport:{width:390,height:844}});
  await p.goto(base+route+'?local=1');
  const got=await p.evaluate(()=>{const base=L[0];const make=(id,x)=>({...base,id,t:'T'+id,boosted:false,feat:true,...x});
    const show=(list)=>{L.splice(0,L.length,...list);render();return [...document.querySelectorAll('#board .card')].map(c=>c.textContent.match(/T(\d+)/)[1]);};
    return [show([make(901),make(902),make(903,{boosted:true}),make(904,{feat:false})]),show([make(901),make(902)])];});
  assert.deepEqual(got,[['903','901','902'],['901','902']]);console.log(route+': boosted first, newest after');
}));}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
