// Home strip "Featured on the island": paid boosts first, the rest in a random order that changes in place.
const {chromium}=require('playwright');const assert=require('node:assert/strict');
const base=process.env.QA_BASE||'http://127.0.0.1:5173';
(async()=>{const b=await chromium.launch();try{await Promise.all(['/','/marketplace.html'].map(async route=>{const p=await b.newPage({viewport:{width:390,height:844}});const errors=[];p.on('pageerror',e=>errors.push(e.message));
  // only the test moves the strip
  await p.addInitScript(()=>{const real=window.setInterval;window.setInterval=(f,ms,...a)=>ms===8000?0:real(f,ms,...a);});
  await p.goto(base+route+'?local=1');await p.waitForFunction(()=>typeof boardShuffle==='function');
  const got=await p.evaluate(()=>{const base=L[0];const make=(id,x)=>({...base,id,t:'T'+id,te:'T'+id,pro:false,boosted:false,feat:true,...x});
    const ids=()=>[...document.querySelectorAll('#board .card')].map(c=>c.textContent.match(/T(\d+)/)[1]);
    const row=[...Array(10)].map((_,i)=>make(910+i));
    L.splice(0,L.length,...row,make(903,{boosted:true}),make(904,{feat:false}),make(905,{boosted:true,boost:{auto:true}}));
    const visits=[...Array(12)].map(()=>{boardRank=new Map();render();return ids();});
    const first=ids();render();const redrawn=ids();
    const mixes=[...Array(12)].map(()=>{const before=ids();boardShuffle();return [before,ids()];});
    const board=document.getElementById('board');const still=board.scrollLeft;
    board.style.scrollBehavior='auto';board.scrollTo({left:300,behavior:'instant'});const kept=ids();boardShuffle();
    return {visits,first,redrawn,mixes,still,scrolled:board.scrollLeft,kept,after:ids()};});
  for(const v of got.visits){assert.equal(v[0],'903','a paid boost stays in front');assert.equal(v.length,12);assert.ok(!v.includes('904'));}
  assert.ok(new Set(got.visits.map(v=>v[1])).size>2,'another post comes first on another visit');
  assert.ok(got.visits.some(v=>v[1]!=='905'),'a boost included in a plan is mixed with the others');
  assert.deepEqual(got.redrawn,got.first,'a redraw keeps the order');
  for(const [x,y] of got.mixes){assert.notDeepEqual(y,x);assert.notEqual(y[1],x[1],'the next mix shows another post');assert.deepEqual([...y].sort(),[...x].sort());}
  assert.equal(got.still,0,'the row does not slide by itself');
  assert.ok(got.scrolled>4);assert.deepEqual(got.after,got.kept,'a row the visitor scrolled is left alone');
  assert.deepEqual(errors,[]);console.log(route+': random featured strip passed');
}));}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
