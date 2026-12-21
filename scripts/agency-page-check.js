// The whole-agency page for real estate businesses: form, public page, owner contact, no duplicates.
// Needs the site served locally (QA_BASE, default http://127.0.0.1:5173). Pass a folder to save screenshots.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),path=require('node:path');
const base=process.env.QA_BASE||'http://127.0.0.1:5173',shots=process.argv[2];
(async()=>{const browser=await chromium.launch();try{await Promise.all([['/',390],['/marketplace.html',1280]].map(async([route,width])=>{
  const page=await browser.newPage({viewport:{width,height:844}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+route+'?local=1');await page.locator('.bst-c-ok').click({timeout:4000}).catch(()=>{});
  await page.evaluate(()=>{state.lang='en';state.user=normalizeUser({id:'qa-agency',name:'Owner',businessName:'Island Homes',businessWhatsapp:'+1 721 555 0000',accountType:'business',accountPlan:'pro-business',subscriptionStatus:'active',subscriptionCurrentPeriodEnd:'2099-01-01',provider:'local'});L.splice(0,L.length);userListings.splice(0,userListings.length);openPostModal();});
  await page.getByRole('button',{name:/^Real estate/}).click();
  assert.equal(await page.inputValue('#ps-i0-title'),'Island Homes');
  await page.selectOption('#ps-s0-area','Marigot');
  for(const name of ['Sales','Long-term rentals','Free valuation','Villas','French side'])await page.getByRole('button',{name,exact:true}).click();
  await page.fill('#ps-i0-saleFrom','250000');await page.fill('#ps-i0-rentFrom','1200');
  await page.fill('#ps-i0-desc','Family agency <img src=x onerror=alert(1)> since 2005.');
  if(shots)await page.locator('#proStudioModal .ps-editor').screenshot({path:path.join(shots,`agency-form-${width}.png`)});
  await page.locator('.ps-publish').click();
  assert.match(await page.locator('.ps-item-open .ps-err').innerText(),/photo/);
  await page.locator('#psPhotos0').setInputFiles(path.resolve('BuySellTradeSxm.Logo.png'));
  await page.locator('.ps-photo img').first().waitFor();await page.locator('.ps-publish').click();
  await page.locator('.pp-estate .pp-biz').waitFor();
  const text=await page.locator('.pp-page').innerText();
  assert.match(text,/Real estate agency[\s\S]*Island Homes[\s\S]*<img src=x[\s\S]*From [€$]250,000[\s\S]*From [€$]1,200 \/ month[\s\S]*Free valuation/i);
  assert.doesNotMatch(text,/Price on Request|Do you own a property/);
  // Feed card: says what it is, never "Price on Request".
  assert.equal(await page.evaluate(()=>listingPriceHTML(L[0]).replace(/<[^>]+>/g,'')),'Real estate agency');
  // Agency directory, then a visitor's view with one property under the agency.
  const seen=await page.evaluate(()=>{L[0].businessName='Island Homes';const a=ppAgencies('estate');const biz=L[0];biz.t='Buy Sell Trade Support';
    L.push({...biz,id:991,t:'Sea view villa',sub:'sale-house',usd:450000,eur:414000,noPrice:false,photos:[],details:{tpl:'immo',v:1,f:{deal:'sale',ptype:'villa',bedrooms:3}}});
    const id=state.user.id;state.user=null;openBusinessPage(id);return a.map(x=>[x.name,x.count]);});
  assert.deepEqual(seen,[['Island Homes',0]]);
  // The page name comes from the checked profile name, and only Pro ads make a business page.
  assert.equal(await page.locator('.pp-page h2').innerText(),'Island Homes');
  assert.equal(await page.evaluate(()=>ppIsBiz({details:{tpl:'realbiz'}})),false);
  assert.equal(await page.locator('.pp-card').count(),1);
  assert.match(await page.locator('.pp-biz-owners a').getAttribute('href'),/^https:\/\/wa\.me\/17215550000\?text=/);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  if(shots)await page.locator('.pp-page').screenshot({path:path.join(shots,`agency-page-${width}.png`)});
  // The tile opens the property form once the page exists, and the page is edited, never duplicated.
  await page.evaluate(()=>{state.user=normalizeUser({id:'qa-agency',name:'Owner',businessName:'Island Homes',accountType:'business',accountPlan:'pro-business',subscriptionStatus:'active',subscriptionCurrentPeriodEnd:'2099-01-01',provider:'local'});closeModal('detailModal');openProStudio();});
  await page.getByRole('button',{name:/^Real estate/}).click();
  assert.equal(await page.evaluate(()=>studio.tpl),'immo');
  await page.getByRole('button',{name:/Edit my page/}).click();
  assert.equal(await page.evaluate(()=>studio.tpl==='realbiz'&&!!studio.editingId),true);
  assert.equal(await page.inputValue('#ps-i0-saleFrom'),'250000');
  assert.deepEqual(errors,[]);console.log(route+': agency form, page, owner contact, directory and editing passed');
}));}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
