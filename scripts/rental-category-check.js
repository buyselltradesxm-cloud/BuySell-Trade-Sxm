const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch();try{
  for(const route of ['/','/marketplace.html']){
    const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
    await page.goto('http://127.0.0.1:5173'+route+'?local=1');
    for(const lang of ['en','fr']){
      const result=await page.evaluate(lang=>{
        state.lang=lang;buildPostForm();
        const items=cat=>SUBCATS[cat].groups.flatMap(g=>g.items);
        document.getElementById('newCat').value='locvoit';buildPostSubcats();applyPostFieldProfile();
        const weekly=document.getElementById('newExtra-week');
        weekly.value='280.50';
        const details=collectPostExtraDetails('locvoit','rental-car','Rental description',null);
        weekly.value='';fillPostExtraFields({details});
        const tpl=studioTpl('location');
        return {van:items('voit').find(s=>s.id==='van-sale')[lang],body:items('voit').find(s=>s.id==='auto-body-repair')[lang],
          rentals:items('locvoit').length,week:details.f.week,restored:weekly.value,
          label:document.querySelector('label[for="newExtra-week"]').textContent,
          studioSub:tpl.sub({rentalType:'rental-car'}),
          nativeTypes:items('locvoit').every(s=>document.getElementById('newSubcat').querySelector(`option[value="${s.id}"]`))};
      },lang);
      assert.equal(result.van,lang==='en'?'Vans':'Fourgons et fourgonnettes');
      assert.equal(result.body,lang==='en'?'Auto body repair':'Carrosserie');
      assert.equal(result.rentals,5);assert.equal(result.week,280.5);assert.equal(result.restored,'280.5');
      assert.match(result.label,/7.*\((optional|facultatif)\)/);assert.equal(result.studioSub,'rental-car');assert.equal(result.nativeTypes,true);
      console.log('PASS',route,lang,'vehicle/service categories, rental types, weekly rate save and edit');
    }
    // Concierge services and island tours: no car questions, their own price label and unit.
    const service=await page.evaluate(()=>{state.lang='en';const cat=document.getElementById('newCat'),sub=document.getElementById('newSubcat');
      return ['rental-car','rental-concierge','rental-tour'].map(id=>{cat.value='locvoit';sub.value=id;applyPostFieldProfile();
        const v={rentalType:id},shown=studioTpl('location').item.filter(f=>studioVisible(f,v,{})).map(f=>f.k);
        return [id,sub.value===id,document.getElementById('vehicleFields').hidden,document.getElementById('postExtraFields').hidden,postPriceLabel('locvoit',id),
          listingPriceHTML({cat:'locvoit',sub:id,cur:'usd',usd:50,eur:46}).replace(/<[^>]+>/g,''),shown.join()];});});
    assert.deepEqual(service[0].slice(1,5),[true,false,false,'Daily rate']);assert.match(service[0][5],/\/ day$/);assert.match(service[0][6],/seats/);
    assert.deepEqual(service[1].slice(1,5),[true,true,true,'Rate (from)']);assert.doesNotMatch(service[1][5],/\//);assert.equal(service[1][6],'rentalType,title,price,desc');
    assert.deepEqual(service[2].slice(1,5),[true,true,true,'Price per person']);assert.match(service[2][5],/\/ person$/);assert.equal(service[2][6],'rentalType,title,price,desc');
    await page.close();
  }
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
