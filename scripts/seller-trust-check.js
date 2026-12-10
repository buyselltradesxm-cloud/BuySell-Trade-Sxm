// Seller stars / Trusted: database rules in a throwaway in-memory Postgres, then the screens
// with local fixtures. No network, never the live database.
// Needs @electric-sql/pglite (or PGLITE=<path>) and playwright.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const {PGlite}=require(process.env.PGLITE||'@electric-sql/pglite');
const root=path.resolve(__dirname,'..');
const seller='b2000000-0000-4000-8000-000000000002',admin='a1000000-0000-4000-8000-000000000001';
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2'};

async function databaseRules(){
  const db=new PGlite();
  await db.exec(`create role anon; create role authenticated; create schema auth; grant usage on schema public, auth to anon, authenticated;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('app.uid', true), '')::uuid $$;
    create function public.is_admin() returns boolean language sql as $$ select auth.uid() = '${admin}'::uuid $$;
    insert into auth.users values ('${seller}'), ('${admin}');`);
  const sql=fs.readFileSync(path.join(root,'supabase','seller-trust.sql'),'utf8');
  await db.exec(sql);await db.exec(sql);
  const as=async(uid,q,args=[],role='authenticated')=>{
    await db.exec(`set app.uid = '${uid}'; set role ${role};`);
    try{return (await db.query(q,args)).rows;}finally{await db.exec('reset role');}
  };
  const save=async(who,n,trusted)=>(await as(who,'select admin_save_seller_mark($1,$2,$3,true,true,false,false) ok',[seller,n,trusted]))[0].ok;
  const seen=()=>as('','select * from seller_trust($1)',[[seller]],'anon');
  assert.equal(await save(seller,5,true),false,'A seller cannot rate themselves');
  assert.deepEqual(await seen(),[]);
  assert.equal(await save(admin,6,true),false,'1 to 5 stars');
  assert.equal(await save(admin,4,true),true);
  assert.deepEqual(await seen(),[{seller_id:seller,stars:4,trusted:true}],'Visitors see stars and badge, not the checks');
  assert.equal(await save(admin,null,false),true,'Can be taken back');
  assert.deepEqual(await seen(),[{seller_id:seller,stars:null,trusted:false}]);
  assert.equal((await as(seller,'select * from admin_seller_mark($1)',[seller])).length,0,'Checks are private');
  assert.equal((await as(admin,'select * from admin_seller_mark($1)',[seller]))[0].phone_checked,true);
  await assert.rejects(as(seller,'update seller_marks set trusted=true'),/permission denied/);
  await assert.rejects(as('','select admin_save_seller_mark($1,5,true,true,true,true,true)',[seller],'anon'),/permission denied/);
}

async function screens(){
  const browser=await chromium.launch(),shots=process.env.SHOTS;
  try{
    for(const file of ['index.html','marketplace.html']){
      const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});const errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      await page.route('**/*',route=>{
        const url=new URL(route.request().url()),local=path.resolve(root,'.'+url.pathname);
        if(url.hostname==='127.0.0.1'&&local.startsWith(root+path.sep)&&fs.existsSync(local)&&fs.statSync(local).isFile())return route.fulfill({body:fs.readFileSync(local),contentType:types[path.extname(local)]||'application/octet-stream'});
        return route.fulfill({body:''});
      });
      await page.goto('http://127.0.0.1/'+file+'?local=1');
      await page.addStyleTag({content:'#bst-consent{display:none!important}'});
      await page.evaluate(seller=>{
        setLang('en');state.user=null;
        L.unshift({...L[0],id:9901,sellerId:seller,ownerId:seller,sellerName:'Jean <b>x</b>'});
        window.calls=[];window.answers={seller_trust:[{stars:4,trusted:true}]};
        SB.enabled=()=>true;window.db={auth:{getUser:async()=>({data:{user:null},error:null}),getSession:async()=>({data:{session:null},error:null})}};
        db.from=()=>{const q=new Proxy({},{get:(_,k)=>k==='then'?(ok,bad)=>Promise.resolve({data:[],error:null}).then(ok,bad):()=>q});return q;};
        db.rpc=async(name,args)=>{calls.push([name,args]);return name in answers?{data:answers[name],error:null}:{data:null,error:{message:'missing'}};};
        openListing(9901,false);
      },seller);
      const line=page.locator('#detailBody .seller-trust-line');
      await page.waitForFunction(()=>document.querySelector('#detailBody .trust-badge'));
      assert.match(await line.innerText(),/★★★★[\s\S]*Trusted seller[\s\S]*Rated by Buy Sell Trade SXM/);
      assert.equal(await page.locator('#detailBody .trust-edit').count(),0,'Visitors have no admin button');
      if(shots&&file==='index.html'){await line.evaluate(el=>el.closest('.ld-seller').scrollIntoView({block:'center'}));await page.screenshot({path:path.join(shots,'1-listing.png')});}
      // Not judged yet, or database not ready: nothing at all.
      for(const answer of [[],null]){
        await page.evaluate(a=>{if(a) answers.seller_trust=a;else delete answers.seller_trust;openListing(9901,false);},answer);
        await page.waitForTimeout(100);
        assert.equal((await line.innerText()).trim(),'');
      }
      // Admin rates.
      await page.evaluate(()=>{window.isAdminUser=()=>true;answers.seller_trust=[];answers.admin_seller_mark=[{knows_seller:true,stars:3,trusted:false}];answers.admin_save_seller_mark=true;openListing(9901,false);});
      await page.locator('#detailBody .trust-edit').click();
      const modal=page.locator('#sellerTrustModal.open');
      await modal.locator('form').waitFor();
      assert.equal(await modal.locator('h2').innerText(),'Jean <b>x</b>','Seller name escaped');
      assert.equal(await modal.locator('[name=knows_seller]').isChecked(),true,'Saved checks come back');
      assert.equal(await modal.locator('select').inputValue(),'3');
      await modal.locator('[name=phone_checked]').check();
      await modal.locator('select').selectOption('5');
      await modal.locator('[name=trusted]').check();
      if(shots&&file==='index.html') await page.screenshot({path:path.join(shots,'2-admin.png')});
      await modal.locator('button[type=submit]').click();
      await page.waitForFunction(()=>!document.querySelector('#sellerTrustModal.open'));
      assert.deepEqual(await page.evaluate(()=>calls.find(c=>c[0]==='admin_save_seller_mark')[1]),
        {p_seller:seller,p_stars:5,p_trusted:true,p_knows:true,p_phone:true,p_no_complaints:false,p_history:false});
      // Same window from the admin user list, on top of the admin screen.
      await page.evaluate(seller=>{window.canUseSupabaseAdmin=()=>true;closeModal('detailModal');openModal('adminModal');
        const box=document.querySelector('#adminModal .dialog-body')||document.querySelector('#adminModal');
        box.innerHTML=adminUserRows([{id:seller,name:'Jean',email:'j@test.local',listings:1}]);},seller);
      await page.locator('#adminModal [data-click=openSellerTrust]').click();
      await modal.locator('form').waitFor();
      await modal.locator('[name=trusted]').check();
      await modal.locator('button[type=submit]').click();
      await page.waitForFunction(()=>!document.querySelector('#sellerTrustModal.open'));
      assert.deepEqual(errors,[],file+' page errors');
      await page.close();
    }
  }finally{await browser.close();}
}

(async()=>{await databaseRules();await screens();console.log('Seller trust check passed.');})()
  .catch(error=>{console.error(error);process.exitCode=1;});
