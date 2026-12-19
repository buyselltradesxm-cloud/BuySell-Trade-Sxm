// Agency pages (?business=<seller id>, pro-page.js): real estate agency, car dealer and rental agency pages,
// their search / chips / second filter / sort, Reserved and New badges, privacy of drafts and other sellers,
// the owner's view, and the Studio Pro gate. Needs the site served locally (QA_BASE, default http://127.0.0.1:5173).
// Optional argument: folder for screenshots.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.QA_BASE||'http://127.0.0.1:5173';
const shots=process.argv[2];
const day=86400000, ago=d=>new Date(Date.now()-d*day).toISOString();

const home=(id,t,f,extra={})=>({id,t,te:t,cat:'immo',sub:'sale-house',area:'Simpson Bay',cur:'usd',usd:450000,eur:415000,price:450000,status:'active',
  sellerId:'agency',ownerId:'agency',sellerName:'Island Realty',sellerPhone:'0690 11 10 04',pro:true,photos:['https://example.com/h.jpg','https://example.com/h2.jpg'],pics:2,
  createdAt:ago(30),details:{tpl:'immo',v:1,f}, ...extra});
const car=(id,t,year,km,usd,extra={})=>({id,t,te:t,cat:'voit',sub:'dealer-inventory',area:'Cole Bay',cur:'usd',usd,eur:usd,price:usd,status:'active',
  sellerId:'dealer',ownerId:'dealer',sellerName:'Island Auto',pro:true,photos:['https://example.com/c.jpg'],createdAt:ago(20),
  vehicle:{year:String(year),km:String(km),fuel:'gas',transmission:'automatic'},details:{tpl:'vehicles',v:1,f:{kind:'car'}}, ...extra});

(async()=>{const browser=await chromium.launch();try{for(const [route,width] of [['/',390],['/marketplace.html',1280]]){
  const page=await browser.newPage({viewport:{width,height:900},serviceWorkers:'block'});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+route+'?local=1');await page.waitForFunction(()=>typeof openBusinessPage==='function'&&typeof ppRenderResults==='function');
  await page.evaluate(([homes,cars])=>{state.lang='en';state.user=null;L.splice(0,L.length,...homes,...cars,
    {...homes[0],id:'draft',t:'Private draft',status:'draft'},{...homes[0],id:'other',sellerId:'other',ownerId:'other',t:'Other agency villa'});},
    [[home('h1','Sea view villa Pelican',{deal:'sale',ptype:'villa',bedrooms:4,bathrooms:3,surface:220,ref:'IR-204',hours:['9-17','9-17','9-17','9-17','9-17','9-12','']}),
      home('h2','Studio Maho long term',{deal:'rent',ptype:'studio',bedrooms:1,surface:35},{sub:'rent-apartment',usd:1200,price:1200,createdAt:ago(2),status:'reserved',reserved:true}),
      home('h3','Beach apartment Orient Bay',{deal:'seasonal',ptype:'apartment',bedrooms:2,surface:70},{sub:'short-term-apartment',usd:180,price:180})],
     [car('c1','Toyota RAV4',2021,35000,24900),car('c2','Kia Picanto',2019,60000,8900),car('c3','toyota Hilux',2023,9000,39000)]]);

  // Real estate agency
  await page.evaluate(()=>openBusinessPage('agency'));await page.locator('.pp-page').waitFor();
  const estate=await page.evaluate(()=>({kicker:document.querySelector('.pp-hero .showroom-kicker').textContent,name:document.querySelector('.pp-hero h2').textContent,
    cards:[...document.querySelectorAll('#ppList .pp-card h3')].map(h=>h.textContent),chips:[...document.querySelectorAll('#ppChips button')].map(b=>b.textContent.replace(/\s+/g,' ').trim()),
    wa:document.querySelector('.pp-wa')?.getAttribute('href')||'',hours:!!document.querySelector('.pp-hours'),url:location.href,
    badges:[...document.querySelectorAll('.pp-badges span')].map(s=>s.textContent),specs:document.querySelector('#ppList .showroom-specs')?.textContent||'',
    overflow:document.documentElement.scrollWidth-window.innerWidth}));
  assert.match(estate.kicker,/Real estate agency/);assert.equal(estate.name,'Island Realty');
  assert.equal(estate.cards.length,3,'drafts and other sellers stay out: '+estate.cards);
  assert.deepEqual(estate.chips,['All 3','For sale 1','For rent 1','Vacation rental 1']);
  assert.match(estate.wa,/^https:\/\/wa\.me\/590690111004\?text=/,'local French-side number becomes +590');
  assert.ok(estate.hours,'opening hours from the Studio listing');assert.match(estate.url,/business=agency/);
  assert.ok(estate.badges.includes('Reserved')&&estate.badges.includes('New'),'Reserved and New badges: '+estate.badges);
  assert.match(estate.cards[0],/Studio Maho/,'newest first');
  assert.ok(estate.overflow<=0,`no sideways scroll at ${width}px`);
  if(shots) await page.screenshot({path:`${shots}/agency-estate-${width}.png`});
  await page.locator('#ppChips button',{hasText:'For rent'}).click();
  assert.deepEqual(await page.locator('#ppList .pp-card h3').allInnerTexts(),['Studio Maho long term']);
  await page.locator('#ppChips button',{hasText:'All'}).click();
  await page.locator('.pp-select select').first().selectOption('3');
  assert.deepEqual(await page.locator('#ppList .pp-card h3').allInnerTexts(),['Sea view villa Pelican'],'3+ bedrooms');
  await page.locator('.pp-select select').first().selectOption('');
  await page.locator('.pp-search').fill('ir-204');
  assert.deepEqual(await page.locator('#ppList .pp-card h3').allInnerTexts(),['Sea view villa Pelican'],'search finds the reference');
  await page.locator('.pp-search').fill('nothing like this');
  assert.match(await page.locator('#ppList').innerText(),/No results/);
  await page.getByRole('button',{name:'Show everything'}).click();
  assert.equal(await page.locator('#ppList .pp-card').count(),3);
  await page.locator('#ppList .pp-card').first().click();
  assert.match(await page.locator('#detailTitle').innerText(),/Studio Maho/,'a card opens the listing');

  // Car dealer: make filter (case folded), sorts
  await page.evaluate(()=>openBusinessPage('dealer'));
  assert.match(await page.locator('.pp-hero .showroom-kicker').innerText(),/Car dealer/i);
  const makes=await page.locator('.pp-select select').first().locator('option').allInnerTexts();
  assert.deepEqual(makes,['All makes','Kia (1)','Toyota (2)']);
  await page.locator('.pp-select select').first().selectOption('Toyota');
  assert.equal(await page.locator('#ppList .pp-card').count(),2);
  await page.locator('.pp-select select').first().selectOption('');
  const sortBy=async v=>{await page.locator('.pp-select select').last().selectOption(v);return page.locator('#ppList .pp-card h3').allInnerTexts();};
  assert.deepEqual(await sortBy('price-asc'),['Kia Picanto','Toyota RAV4','toyota Hilux']);
  assert.deepEqual(await sortBy('km'),['toyota Hilux','Toyota RAV4','Kia Picanto']);
  assert.deepEqual(await sortBy('year'),['toyota Hilux','Toyota RAV4','Kia Picanto']);
  if(shots) await page.screenshot({path:`${shots}/agency-dealer-${width}.png`});

  // Owner view: Studio button and tip, no WhatsApp to oneself; Reserved toggle in the owner bar
  await page.evaluate(()=>{closeModal('detailModal');state.lang='fr';state.user=normalizeUser({id:'agency',name:'Owner',businessName:'Island Realty',accountType:'business',accountPlan:'pro-starter',subscriptionStatus:'active',subscriptionCurrentPeriodEnd:'2099-01-01',provider:'local'});renderProfile();openModal('profileModal');});
  assert.equal(await page.getByRole('button',{name:'Ouvrir le Studio Pro',exact:true}).count(),1);
  await page.getByRole('button',{name:'Voir ma vitrine publique',exact:true}).click();await page.locator('.pp-page').waitFor();
  assert.equal(await page.locator('.pp-wa').count(),0);assert.equal(await page.locator('.pp-own-tip').count(),1);
  assert.equal(await page.getByRole('button',{name:'Ajouter des annonces',exact:true}).count(),1);
  assert.match(await page.evaluate(()=>ownerActionBarHTML(L.find(l=>l.id==='h1'))),/Marquer réservé/);
  assert.match(await page.evaluate(()=>ownerActionBarHTML(L.find(l=>l.id==='h2'))),/Remettre disponible/);

  // Photos: 20 with an active Pro plan (post form, Studio, gallery), 8 otherwise
  const photoLimits=await page.evaluate(()=>{const pro=postPhotoLimit(),many=Array.from({length:25},(_,i)=>`https://example.com/p${i}.jpg`);
    const gallery=listingGallery({...L.find(l=>l.id==='h1'),photos:many,pics:25}).length;
    const saved=state.user;state.user={...saved,subscriptionStatus:'inactive'};const personal=postPhotoLimit();state.user=saved;
    return {pro,personal,studio:STUDIO_MAX_PHOTOS,gallery};});
  assert.deepEqual(photoLimits,{pro:20,personal:8,studio:20,gallery:20});

  // Studio Pro opens from the profile, new form fields exist, and closes without Pro
  await page.evaluate(()=>{closeModal('detailModal');renderProfile();openModal('profileModal');});await page.getByRole('button',{name:'Ouvrir le Studio Pro',exact:true}).click();
  assert.equal(await page.locator('#proStudioModal').isVisible(),true);assert.equal(await page.locator('#profileModal').isVisible(),false);
  const fields=await page.evaluate(()=>Object.fromEntries(['immo','vehicles','location'].map(id=>{const t=studioTpl(id);return [id,[...t.shared,...t.item].map(f=>f.k)];})));
  for(const k of ['fees','services','hours','land','parking','built','ref']) assert.ok(fields.immo.includes(k),'immo field '+k);
  for(const k of ['condition','origin','body','drive','engine','seats','features','ref','hours']) assert.ok(fields.vehicles.includes(k),'vehicle field '+k);
  for(const k of ['included','fuelPolicy','hours','month']) assert.ok(fields.location.includes(k),'rental field '+k);
  await page.getByRole('button',{name:/Restaurant & bar/}).click();assert.equal(await page.locator('#ps-i0-price').count(),0);
  await page.evaluate(()=>{closeModal('proStudioModal');state.user.subscriptionStatus='inactive';openProStudio();});assert.equal(await page.locator('#proStudioModal').isVisible(),false);
  assert.deepEqual(errors,[]);console.log(route+` (${width}px): estate, dealer and owner agency pages, filters, sorts, badges and Studio fields passed`);await page.close();}}
  finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
