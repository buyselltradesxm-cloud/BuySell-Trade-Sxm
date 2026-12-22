// Home feed: a Pro business with 3+ listings gets one card that takes turns through its listings, and a "See all" button; categories and search show everything.
const {chromium}=require('playwright');const assert=require('node:assert/strict');
const base=process.env.QA_BASE||'http://127.0.0.1:5173';
(async()=>{const b=await chromium.launch();try{await Promise.all(['/','/marketplace.html'].map(async route=>{const p=await b.newPage({viewport:{width:390,height:844}});const errors=[];p.on('pageerror',e=>errors.push(e.message));
  // the page's own 8 s timer would add a turn in the middle of the test
  await p.addInitScript(()=>{const real=window.setInterval;window.setInterval=(f,ms,...a)=>ms===8000?0:real(f,ms,...a);});
  await p.goto(base+route+'?local=1');await p.locator('.bst-c-ok').click({timeout:4000}).catch(()=>{});
  await p.mouse.move(0,0); // a mouse on the card pauses it
  const got=await p.evaluate(async()=>{const mk=(id,seller,x)=>({id,t:'T'+id,cat:'locvoit',sub:'rental-car',side:'nl',area:'Maho',cur:'usd',usd:50,eur:46,photos:['/BuySellTradeSxm.Logo.png'],sellerId:seller,sellerName:seller,pro:true,feat:true,boosted:false,createdAt:`2026-12-${10+id%10}T00:00:00Z`,...x});
    const reset=(list)=>{L.splice(0,L.length,...list);state.lang='en';state.favs=new Set();state.cat='all';state.q='';render();};
    const shown=()=>gridList.map(l=>l.id).sort();const out={};
    const big=[mk(1,'big'),mk(2,'big'),mk(3,'big')],small=[mk(4,'small'),mk(5,'small')],user=[6,7,8].map(i=>mk(i,'user',{pro:false}));
    reset([...big,...small,...user]);out.home=shown();out.button=[...document.querySelectorAll('#grid .card-more')].map(x=>x.innerText);
    out.strip=document.querySelectorAll('#board .card').length;out.count=document.body.innerText.includes('8 listings');
    state.cat='locvoit';render();out.category=shown().length;out.categoryButtons=document.querySelectorAll('#grid .card-more').length;
    state.cat='all';state.q='T2';render();out.search=shown();
    state.q='';const big1=()=>shown().filter(id=>id<4);
    big[0].boosted=true;big[0].boost={auto:true};render();out.planBoost=big1().length; // the plan's free boost takes turns too
    big[0].boost={auto:false,paid:true};render();out.paidBoost=[big1().includes(1),big1().length];
    big[0].boosted=false;big[0].boost=null;state.favs=new Set(['1']);render();out.saved=[big1().includes(1),big1().length];
    state.favs=new Set();state.sort='pxup';render();out.sorted=shown().length;state.sort='recent';homeBusinesses=new Map();render(); // a fresh turn
    // redraws keep the card; the timer moves it: every listing once before any repeat, strip and grid together
    const now=()=>['board','grid'].map(x=>document.querySelector('#'+x+' [data-home-seller]').innerText.match(/T(\d)/)[1]);
    const first=now();render();out.stable=now()[1]===first[1];
    const turn=async()=>{const was=now()[1];homeNextTurn();for(let i=0;i<40&&now()[1]===was;i++)await new Promise(r=>setTimeout(r,50));return now();};
    const seen=[now()];for(let i=0;i<8;i++)seen.push(await turn());
    out.together=seen.every(x=>x[0]===x[1]);const g=seen.map(x=>x[1]);
    out.cycles=[g.slice(0,3),g.slice(3,6),g.slice(6,9)].map(x=>new Set(x).size);out.noRepeat=g.every((x,i)=>!i||x!==g[i-1]);
    out.gridList=String(gridList.find(l=>l.id<4).id)===g[8];
    // a new listing joins without restarting the turn
    const turnNow=homeBusinesses.get('big'),was=turnNow.order.slice();L.push(mk(9,'big'));render();const after=homeBusinesses.get('big');out.joined=after.order.join()===[...was,'9'].join()&&after.at===turnNow.at;L.pop();render();
    // the whole-business ad never takes a turn, and shows normally while there are too few cars
    L.push(mk(9,'big',{boosted:true,boost:{auto:true},details:{tpl:'rentalbiz',f:{}}}));render();const page=homeBusinesses.get('big');out.pageAd=[page.order.includes('9'),page.count,gridList.some(l=>l.id===9),gridList.some(l=>l.sellerId==='big')]; // home order is random (owner 2026-12-22)
    L.splice(L.findIndex(l=>l.id===3),1);render();out.pageAdFew=shown().filter(id=>id<4||id===9);L.pop();L.push(big[2]);render();
    homeCardTouchedAt=Date.now();const heldAt=now()[1];out.held=(await turn())[1]===heldAt;homeCardTouchedAt=0;
    const starts=new Set();for(let i=0;i<40;i++){homeBusinesses=new Map();render();starts.add(now()[1]);}out.starts=starts.size;
    const firsts=new Set();for(let i=0;i<20;i++){feedRank.clear();render();firsts.add(gridList[0].sellerId);}out.mixed=firsts.size>1; // Fresh finds: no fixed top post
    return out;});
  assert.equal(got.home.length,6);assert.deepEqual(got.home.slice(1),[4,5,6,7,8]);assert.equal(got.button.length,1);assert.match(got.button[0],/big[\s\S]*See all 3 cars/);
  assert.equal(got.strip,6);assert.equal(got.count,true);assert.equal(got.category,8);assert.equal(got.categoryButtons,0);assert.deepEqual(got.search,[2]);
  assert.equal(got.planBoost,1);assert.deepEqual(got.paidBoost,[true,2]);assert.deepEqual(got.saved,[true,2]);assert.equal(got.sorted,8);
  assert.equal(got.stable,true);assert.equal(got.together,true);assert.deepEqual(got.cycles,[3,3,3]);assert.equal(got.noRepeat,true);assert.equal(got.gridList,true);assert.equal(got.joined,true);assert.equal(got.held,true);assert.deepEqual(got.pageAd,[false,3,false,true]);assert.deepEqual(got.pageAdFew,[1,2,9]);assert.equal(got.starts,3);assert.equal(got.mixed,true);
  await p.mouse.move(0,0);await p.locator('#grid .card-more').click();await p.locator('.pp-page').waitFor();
  assert.equal(await p.locator('.pp-page h2').innerText(),'big');assert.match(p.url(),/business=big/);
  await p.goBack();assert.equal(await p.locator('.pp-page').isVisible(),false);
  assert.deepEqual(errors,[]);console.log(route+': one card per business, full category, search and page');
}));}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
