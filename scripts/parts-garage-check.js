// Studio Pro "Parts & garage": parts and garage questions, categories, optional price, editing and the public page.
// Usage: node scripts/parts-garage-check.js [screenshot folder]
const assert=require('node:assert/strict');const {chromium}=require('playwright');const base=process.env.QA_BASE||'http://127.0.0.1:5173',shots=process.argv[2];
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64');
(async()=>{const browser=await chromium.launch();try{await Promise.all([['/index.html','en',390],['/marketplace.html','en',1280]].map(async([route,lang,width])=>{
  const page=await browser.newPage({viewport:{width,height:844}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>/127\.0\.0\.1|localhost/.test(r.request().url())||r.request().url().startsWith('data:')||r.request().url().startsWith('blob:')?r.continue():r.abort());
  await page.goto(base+route+'?local=1',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>typeof openProStudio==='function'&&typeof ppTrade==='function');
  await page.evaluate(lang=>{state.lang=lang;state.user=normalizeUser({id:'qa-parts',name:'Owner',businessName:'Island Parts',businessWhatsapp:'+1 721 555 0000',accountType:'business',accountPlan:'pro-business',subscriptionStatus:'active',provider:'local'});
    L.splice(0,L.length);userListings.splice(0,userListings.length);openProStudio();},lang);
  await page.locator('#bst-consent button').first().click(); // Decline
  const chip=n=>page.locator('#proStudioModal').getByRole('button',{name:n,exact:true});
  const shot=async n=>{if(shots){await page.locator('#proStudioBody').screenshot({path:`${shots}/parts-${n}-${width}.png`});}};
  const photo=async i=>{await page.locator('#psPhotos'+i).setInputFiles({name:'a.png',mimeType:'image/png',buffer:png});await page.locator('.ps-photo img').first().waitFor();};
  await shot('home');
  await page.getByRole('button',{name:/^Parts & garage/}).click();
  assert.equal(await chip('Car parts').count(),0,'departments wait for the first choice');
  await chip('Parts & accessories').click();await chip('Motorbike & scooter parts').click();
  assert.equal(await page.locator('#ps-i0-size').count(),0);
  await page.selectOption('#ps-s0-area','Marigot');await page.fill('#ps-i0-title','Front brake pads');await page.fill('#ps-i0-fits','Yamaha TMAX 2017-2021');await chip('New').click();
  await page.fill('#ps-i0-price','45');await shot('part');
  await page.locator('.ps-publish').click();assert.match(await page.locator('.ps-item-open .ps-err').innerText(),/photo/);
  await photo(0);await page.locator('.ps-publish').click();await page.waitForFunction(()=>L.length===1);
  // Garage: other questions, price list, no price needed.
  await page.evaluate(()=>{studio=null;openProStudio();studioPickTemplate('parts');});
  await chip('Garage services').click();await chip('Car repair').click();
  assert.equal(await page.locator('#ps-i0-fits,#psBulkPhotos').count(),0,'no part questions for a garage');
  await page.selectOption('#ps-s0-area','Cole Bay');await page.fill('#ps-i0-title','Island Garage');await page.fill('#ps-i0-makes','All makes');
  const cells=page.locator('.ps-item-open .ps-field',{hasText:'Price list'}).locator('input');await cells.nth(0).fill('Oil change');await cells.nth(1).fill('$60');
  await page.locator('.ps-more summary').first().click();await chip('Free quote').click();await shot('garage');
  await page.locator('.ps-publish').click();await page.waitForFunction(()=>L.length===2);
  const got=await page.evaluate(()=>L.map(l=>({t:l.t,cat:l.cat,sub:l.sub,cond:l.cond,price:l.price,noPrice:l.noPrice,vehicle:l.vehicle,f:l.details.f,desc:l.desc})).sort((a,b)=>a.sub<b.sub?1:-1));
  const [part,garage]=got;
  assert.deepEqual([part.cat,part.sub,part.cond,part.price,part.f.fits],['scoot','motorbike-parts','neuf',45,'Yamaha TMAX 2017-2021']);
  assert.deepEqual([garage.cat,garage.sub,garage.cond,garage.noPrice,garage.f.prestations],['voit','mechanic','',true,[['Oil change','$60']]]);
  assert.equal(garage.f.kind,undefined);assert.match(garage.desc,/Oil change/);
  // Editing restores the choices; the public page is a parts page, not a car dealer.
  await page.evaluate(()=>openEditListing(L.find(l=>l.sub==='mechanic').id));
  assert.equal(await chip('Car repair').getAttribute('aria-pressed'),'true');assert.equal(await page.inputValue('#ps-i0-title'),'Island Garage');
  await page.evaluate(()=>{closeModal('proStudioModal');studio=null;openBusinessPage('qa-parts');});
  assert.match(await page.locator('.pp-hero .showroom-kicker').innerText(),/Parts & garage/i);assert.equal(await page.locator('.pp-card').count(),2);
  await page.fill('#detailBody input[type=search]','tmax');await page.waitForFunction(()=>document.querySelectorAll('.pp-card').length===1);
  assert.equal(await page.evaluate(()=>ppTrade([{cat:'voit',sub:'car-sale'},{cat:'voit',sub:'car-sale'},{cat:'voit',sub:'auto-parts'}],true)),'dealer');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no sideways scrolling');
  // Parts shop and garage in one: tick both and several services; the ad shows in every category ticked, and only there.
  await page.evaluate(()=>{closeModal('detailModal');studio=null;openProStudio();studioPickTemplate('parts');});
  for(const n of ['Parts & accessories','Garage services','Car parts','Tyres, rims & accessories','Car repair','Body & paint']) await chip(n).click();
  assert.equal(await page.locator('#ps-i0-fits,#ps-i0-ref').count(),0,'no single-part questions for the whole business');
  await page.selectOption('#ps-s0-area','Cole Bay');await page.fill('#ps-i0-title','Harbour Parts and Garage');await shot('both');
  await page.locator('.ps-publish').click();await page.waitForFunction(()=>L.length===3);
  const where=await page.evaluate(()=>{const l=L.find(x=>x.t==='Harbour Parts and Garage'),out={f:l.details.f,main:l.sub};
    for(const sub of ['auto-parts','car-accessories','mechanic','auto-body-repair','truck-parts','car-wash','car-sale']) out[sub]=listedIn(l,'voit',sub);
    out.other=listedIn(l,'scoot','');out.free=listedIn({...l,pro:false},'voit','auto-parts');
    setCat('voit');state.subcat='auto-body-repair';render();out.shown=document.querySelector('#grid').textContent.includes('Harbour Parts');state.cat='all';state.subcat='';render();return out;});
  assert.deepEqual(where.f.service,['mechanic','auto-body-repair']);assert.equal(where.main,'mechanic');
  assert.deepEqual([where['auto-parts'],where['car-accessories'],where.mechanic,where['auto-body-repair']],[true,true,true,true]);
  assert.deepEqual([where['truck-parts'],where['car-wash'],where['car-sale'],where.other,where.free],[false,false,false,false,false]);assert.equal(where.shown,true);
  // Salon, taxi and restaurant too; an ad or draft saved with a single choice still opens.
  assert.deepEqual(await page.evaluate(()=>{const p=(tpl,f)=>studioPlaces({details:{tpl,f}}).map(x=>x.cat+'/'+x.sub);
    return [p('services',{activity:['hairdresser','nails']}),p('taxi',{service:['taxi-driver','airport-transfer']}),p('restaurant',{type:['restaurants','bars']}),p('services',{activity:'barber'}),p('location',{})];}),
    [['beauty/hairdresser','beauty/nails'],['transport/taxi-driver','transport/airport-transfer'],['dining/restaurants','dining/bars'],['beauty/barber'],[]]);
  // Every choice points at a category that exists.
  assert.deepEqual(await page.evaluate(()=>studioTpl('parts').shared.flatMap(f=>f.o||[]).filter(o=>o[3]).filter(o=>!SUBCATS[o[3].cat]?.groups.some(g=>g.items.some(i=>i.id===o[3].sub))).map(o=>o[0])),[]);
  assert.deepEqual(errors,[]);console.log(route+': parts, garage, categories, editing and public page passed');}));}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
