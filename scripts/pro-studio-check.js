// Studio Pro: activity forms, multi-offer publishing, validation, escaped
// details on the listing page, editing, and the subscription gate.
// Needs the site served locally (QA_BASE, default http://127.0.0.1:5173).
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.QA_BASE||'http://127.0.0.1:5173';
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64');
const user=(extra={})=>({id:'qa-biz',name:'Owner',businessName:'Island Pro',accountType:'business',accountPlan:'pro-business',
  subscriptionStatus:'active',subscriptionCurrentPeriodEnd:'2099-01-01',provider:'local',...extra});
(async()=>{const browser=await chromium.launch();try{for(const route of ['/','/marketplace.html']){
  const page=await browser.newPage({viewport:{width:390,height:844}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+route+'?local=1');
  await page.locator('.bst-c-ok').click({timeout:4000}).catch(()=>{});
  const setUser=u=>page.evaluate(u=>{state.lang='fr';state.user=normalizeUser(u);L.splice(0,L.length);userListings.splice(0,userListings.length);},u);
  await setUser(user());

  // Posting as a subscribed business opens the Studio, not the simple form.
  await page.evaluate(()=>openPostModal());
  assert.equal(await page.locator('#proStudioModal').isVisible(),true);
  assert.equal(await page.locator('#postModal').isVisible(),false);
  assert.equal(await page.locator('.ps-tile').count(),10);

  // Car rental: one car with a photo, duplicated, published as two listings.
  await page.getByRole('button',{name:/Location de voitures/}).click();
  // Whole-business ad first: name filled in, no car details, then the public page opens.
  assert.equal(await page.inputValue('#ps-i0-title'),'Island Pro');
  await page.selectOption('#ps-s0-area','Marigot');
  await page.getByRole('button',{name:'SUV / 4x4',exact:true}).click();
  // Optional website: typed without https, refused when it is not an address, shown as a safe link.
  assert.deepEqual(await page.evaluate(()=>['my-shop.com','http://my-shop.com/a','javascript:alert(1)','hello','a b.com','https://x@evil.com',''].map(websiteUrl)),
    ['https://my-shop.com/','https://my-shop.com/a','','','','','']);
  await page.fill('#ps-s0-website','not a site');
  await page.locator('#psPhotos0').setInputFiles({name:'biz.png',mimeType:'image/png',buffer:png});
  await page.locator('.ps-photo img').first().waitFor();
  await page.locator('.ps-publish').click();
  assert.match(await page.locator('.ps-item-open .ps-err').innerText(),/site internet/);
  await page.fill('#ps-s0-website','my-shop.com');
  await page.locator('.ps-publish').click();
  await page.locator('.pp-biz').waitFor();
  assert.equal(await page.locator('.pp-actions a',{hasText:'Site internet'}).getAttribute('href'),'https://my-shop.com/');
  // One website for the business: saved on the profile, shown on every Pro listing, gone when Pro ends.
  const web=await page.evaluate(()=>{const l=L.find(x=>x.details?.tpl==='rentalbiz'),other={pro:true,ownerId:'x',sellerId:'x',sellerWebsite:'https://their-shop.com/'};
    return [state.user.businessWebsite,sellerWebsiteHTML(l),sellerWebsite(other),sellerWebsite({...other,pro:false}),sellerWebsite({...other,sellerWebsite:'javascript:alert(1)'})];});
  assert.equal(web[0],'https://my-shop.com/');assert.match(web[1],/href="https:\/\/my-shop\.com\/"[^>]*>Voir le site internet/);assert.deepEqual(web.slice(2),['https://their-shop.com/','','']);
  assert.match(await page.locator('.pp-page').innerText(),/Island Pro[\s\S]*Prix sur demande[\s\S]*SUV \/ 4x4/);
  assert.equal(await page.locator('.pp-card').count(),0,'the business ad is not listed as a car');
  // Second time: the tile opens the car form and the page is edited, never duplicated.
  await page.evaluate(()=>{closeModal('detailModal');openProStudio();});
  await page.getByRole('button',{name:/Location de voitures/}).click();
  await page.getByRole('button',{name:/Modifier ma page/}).click();
  assert.equal(await page.evaluate(()=>!!studio.editingId),true);
  await page.evaluate(()=>{closeModal('proStudioModal');L.splice(0,L.length);userListings.splice(0,userListings.length);studio=null;openProStudio();studioPickTemplate('location');});
  await page.selectOption('#ps-s0-area','Marigot');
  await page.getByRole('button',{name:'Service VIP',exact:true}).click();
  await page.fill('#ps-i0-title','Toyota Yaris 2021');
  assert.equal(await page.locator('#ps-i0-week').isVisible(),false,'extra rental fields start folded');
  await page.locator('.ps-item-open .ps-more summary').click();
  await page.getByRole('button',{name:'Automatique',exact:true}).click();
  await page.fill('#ps-i0-price','45');
  await page.fill('#ps-i0-week','280');
  await page.locator('#psPhotos0').setInputFiles({name:'car.png',mimeType:'image/png',buffer:png});
  await page.locator('.ps-photo img').first().waitFor();
  await page.getByRole('button',{name:'Dupliquer'}).first().click();
  assert.equal(await page.locator('.ps-item, .ps-item-open').count(),2);
  await page.fill('#ps-i1-title','Toyota Yaris 2021 rouge');
  await page.locator('.ps-publish').click();
  await page.locator('#proStudioModal').waitFor({state:'hidden'});
  const cars=await page.evaluate(()=>L.filter(l=>l.cat==='locvoit').map(l=>({t:l.t,sub:l.sub,amount:l[l.cur],tpl:l.details?.tpl,week:l.details?.f?.week,trans:l.vehicle?.transmission,photos:l.photos.length,area:l.area})));
  assert.equal(cars.length,2);
  assert.deepEqual(cars.map(c=>c.t).sort(),['Toyota Yaris 2021','Toyota Yaris 2021 rouge']);
  cars.forEach(c=>{assert.equal(c.sub,'rental-vip');assert.equal(c.tpl,'location');assert.equal(c.week,280);assert.equal(c.trans,'automatic');assert.equal(c.photos,1);assert.equal(c.amount,45);assert.equal(c.area,'Marigot');});

  // A rental without a price publishes and shows "price on request".
  const free=await page.evaluate(()=>{const tpl=studioTpl('location');studio={...studioDefaults(tpl),shared:{area:'Marigot',cur:'usd'}};
    const it={v:{title:'Kia Picanto'},photos:['x']};const error=studioValidate(tpl,it),l=studioBuildListing(tpl,it,null);studio=null;
    return {error,html:listingPriceHTML(l)};});
  assert.equal(free.error,'');assert.match(free.html,/Prix sur demande/);

  // Missing required fields block publishing and say what is missing.
  await page.evaluate(()=>openProStudio());
  await page.getByRole('button',{name:/Taxi & transferts/}).click();
  await page.locator('.ps-publish').click();
  assert.match(await page.locator('.ps-item-open .ps-err').innerText(),/À compléter/);
  assert.equal(await page.evaluate(()=>L.filter(l=>l.cat==='transport').length),0);

  // Taxi page: price grid stored as details and rendered escaped.
  await page.fill('#ps-i0-title','Taxi <img src=x onerror=window.__xss=1>');
  await page.getByRole('button',{name:'Transferts aéroport',exact:true}).click();
  await page.locator('.ps-lines input').nth(0).fill('Aéroport → <b>Marigot</b>');
  await page.locator('.ps-lines input').nth(1).fill('30 $');
  await page.selectOption('#ps-s0-area','Philipsburg');
  await page.locator('#proStudioBody textarea').first().fill('Chauffeur agréé');
  await page.locator('.ps-publish').click();
  await page.locator('#proStudioModal').waitFor({state:'hidden'});
  const taxi=await page.evaluate(()=>L.find(l=>l.cat==='transport'));
  assert.equal(taxi.sub,'airport-transfer');assert.equal(taxi.side,'nl');
  assert.deepEqual(taxi.details.f.routes,[['Aéroport → <b>Marigot</b>','30 $']]);
  // The stored description carries the details as text for the apps' native screens.
  assert.equal(taxi.details.own,'Chauffeur agréé');
  assert.ok(taxi.desc.startsWith('Chauffeur agréé\n\n'),taxi.desc);
  assert.ok(taxi.desc.includes('Aéroport → <b>Marigot</b> · 30 $'),taxi.desc);
  await page.evaluate(id=>openListing(id),taxi.id);
  const details=page.locator('#detailBody .pro-details');
  await details.waitFor({state:'attached'});
  assert.match(await details.textContent(),/Aéroport → <b>Marigot<\/b>/);
  const pageText=await page.locator('#detailBody').textContent();
  assert.equal(pageText.split('Aéroport →').length-1,1,'Listing page shows the routes once, not again in the description');
  assert.ok(pageText.includes('Chauffeur agréé'));
  assert.equal(await page.locator('#detailBody .pro-details b b, #detailBody img[src="x"]').count(),0);
  assert.equal(await page.evaluate(()=>window.__xss),undefined);

  // Editing a Studio listing reopens the Studio with its values and updates in place.
  await page.evaluate(id=>openEditListing(id),taxi.id);
  assert.equal(await page.locator('#proStudioModal').isVisible(),true);
  assert.equal(await page.inputValue('#ps-i0-title'),taxi.t);
  assert.equal(await page.locator('#proStudioBody textarea').first().inputValue(),'Chauffeur agréé','Editing shows only the seller\'s own words');
  await page.fill('#ps-i0-title','Taxi Jean transferts');
  await page.locator('.ps-publish').click();
  await page.locator('#proStudioModal').waitFor({state:'hidden'});
  assert.equal(await page.evaluate(id=>L.find(l=>String(l.id)===String(id)).t,taxi.id),'Taxi Jean transferts');
  assert.equal(await page.evaluate(()=>L.length),3);

  // Personal accounts keep the simple form; an expired subscription never reaches the Studio.
  await setUser({id:'qa-person',name:'Ana',accountType:'personal',accountPlan:'personal-free',provider:'local'});
  await page.evaluate(()=>openPostModal());
  assert.equal(await page.locator('#postModal').isVisible(),true);
  assert.equal(await page.locator('#proStudioModal').isVisible(),false);
  await page.evaluate(()=>closeModal('postModal'));
  await setUser(user({subscriptionStatus:'inactive'}));
  await page.evaluate(()=>openProStudio());
  assert.equal(await page.locator('#proStudioModal').isVisible(),false);

  assert.deepEqual(errors,[]);
  console.log(route+': studio forms, multi-publish, validation, escaped details, editing and gates passed');
  await page.close();}}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
