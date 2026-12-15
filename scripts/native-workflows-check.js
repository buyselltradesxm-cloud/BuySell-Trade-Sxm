// Isolated adapter checks: no real accounts, uploads, messages or purchases.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const owner = '11111111-1111-4111-8111-111111111111';
const peer = '22222222-2222-4222-8222-222222222222';
const source = fs.readFileSync(require('node:path').join(__dirname, '..', 'native-workflows.js'), 'utf8');
function fixture() {
  const calls = [], user = {id:owner, name:'Owner', accountType:'personal'};
  const result = {data:[], error:null};
  const query = new Proxy({}, {get:(_, name)=> name === 'then' ? ((resolve)=>resolve(result)) : (...args)=>{
    calls.push([name,...args]); return query;
  }});
  const c = { console, File, Uint8Array, atob, setTimeout, clearTimeout,
    state:{user,lang:'en'}, authProjectionRevision:1, authIdentityRevision:1,
    CATS:[{id:'all',en:'All'},{id:'elec',en:'Electronics'},{id:'serv',en:'Services'}],
    SUBCATS:{elec:{groups:[{items:[{id:'phones',en:'Phones'}]}]}}, adminCategoryStatus:{},
    AREAS:{fr:['Marigot'],nl:['Marigot','Maho']}, CONDS:[{id:'bon',en:'Good'}],
    postFieldProfile:cat=>({photosRequired:cat!=='serv',price:true,priceRequired:cat!=='serv',condition:cat!=='serv',vehicle:false,urgent:false}),
    listingLimitFor:()=>5, publicationUsageCountFor:()=>0, hasActiveProSubscription:()=>false,
    L:[],userListings:[],render:()=>{}, db:{from:()=>query},
    SB:{enabled:()=>true,currentUser:async()=>user,
      uploadPhotos:async(files,thumbs,id)=>{calls.push(['upload',files.length,id]);return {full:files.map((_,i)=>'https://example.com/'+i),thumbs:[]};},
      insertListing:async(value,id)=>{calls.push(['insert',value,id]);return {...value,id:'42'};},
      fetchBlocks:async()=>[], fetchInbox:async()=>[], markMessageRead:async()=>true,
      sendMessage:async args=>{calls.push(['send',args]); return {id:'5',body:args.body,sender_id:owner,created_at:'2026-11-05T12:00:00Z',read:false};},
      blockUser:async()=>true,createReport:async()=>true}
  };
  c.window=c;
  let onTab;c.addEventListener=(type,fn)=>{if(type==='sxmTab') onTab=fn;};
  vm.createContext(c);vm.runInContext(source,c);
  return {c,tab:name=>onTab({tab:name}),calls,result,request:(action,payload={})=>c.SXMNativeWorkflows.request(action,{userId:owner,...payload})};
}
const draft=()=>({title:'Good phone',description:'A real phone in good condition, sold with its charger.',category:'elec',subcategory:'phones',area:'Marigot',amount:'12.50',currency:'usd',condition:'bon',photos:[{data:'/9j/2Q=='}]});
(async()=>{
  let f=fixture();
  let r=await f.request('session');assert.equal(r.data.userId,owner);assert.equal(r.data.schema.areas.length,2);
  f.c.SB.currentUser=async()=>null;assert.equal((await f.request('publish',{draft:draft()})).code,'AUTH_REQUIRED');
  f=fixture();assert.equal((await f.request('publish',{userId:peer,draft:draft()})).code,'AUTH_REQUIRED');
  for(const mutation of [d=>d.title='x',d=>d.description='Too short',d=>d.description='Phone',d=>d.subcategory='',d=>d.category='unknown',d=>d.subcategory='fake',d=>d.amount=undefined,d=>d.amount='NaN',d=>d.amount='0x20',d=>d.amount='-1',d=>d.area='elsewhere',d=>d.currency='btc',d=>d.photos=[],d=>d.photos=[{data:'invalid'}]]) {
    f=fixture();const d=draft();mutation(d);assert.equal((await f.request('publish',{draft:d})).ok,false);assert.equal(f.calls.length,0);
  }
  f=fixture();f.c.state.user.accountType='business';assert.equal((await f.request('publish',{draft:draft()})).ok,false);assert.equal(f.calls.length,0);
  f=fixture();f.c.publicationUsageCountFor=()=>5;assert.equal((await f.request('publish',{draft:draft()})).ok,false);assert.equal(f.calls.length,0);
  // App posts get the same small card picture as website posts; a failed thumbnail never blocks the post.
  f=fixture();let sentThumbs;f.c.ImgUtils={compressMany:async files=>files.map(()=>({thumbFile:'THUMB'}))};
  f.c.SB.uploadPhotos=async(files,thumbs)=>{sentThumbs=thumbs;return {full:files.map((_,i)=>'https://example.com/'+i),thumbs:['https://example.com/t']};};
  assert.equal((await f.request('publish',{draft:draft()})).ok,true);assert.deepEqual(sentThumbs,['THUMB']);
  f=fixture();f.c.ImgUtils={compressMany:async()=>{throw new Error('no canvas');}};
  f.c.SB.uploadPhotos=async(files,thumbs)=>{sentThumbs=thumbs;return {full:files.map((_,i)=>'https://example.com/'+i),thumbs:[]};};
  assert.equal((await f.request('publish',{draft:draft()})).ok,true);assert.equal(sentThumbs,null);
  f=fixture();f.c.SB.uploadPhotos=async()=>({full:[],thumbs:[]});assert.equal((await f.request('publish',{draft:draft()})).ok,false);assert.equal(f.c.L.length,0);
  f=fixture();f.c.SB.insertListing=async()=>null;assert.equal((await f.request('publish',{draft:draft()})).code,'UNCERTAIN_WRITE');assert.equal(f.c.L.length,0);
  f=fixture();f.c.SB.insertListing=async()=>{throw new Error('Connection lost');};assert.equal((await f.request('publish',{draft:draft()})).code,'UNCERTAIN_WRITE');
  f=fixture();r=await f.request('publish',{draft:draft()});assert.equal(r.ok,true);assert.equal(f.calls.find(c=>c[0]==='upload')[2],owner);assert.equal(f.calls.find(c=>c[0]==='insert')[2],owner);assert.equal(f.c.L.length,1);
  for(const weekly of ['280.50','-2','NaN','0']) {
    f=fixture();f.c.CATS.push({id:'locvoit',en:'Car rentals'});
    r=await f.request('publish',{draft:{...draft(),category:'locvoit',subcategory:'',weeklyRate:weekly}});
    assert.equal(r.ok,weekly==='280.50');
    if(r.ok) assert.equal(f.calls.find(c=>c[0]==='insert')[1].details.f.week,280.50);
    else assert.equal(f.calls.length,0,'Invalid weekly rates must fail before uploads');
  }
  f=fixture();const d={...draft(),category:'serv',subcategory:'',photos:[],amount:''};assert.equal((await f.request('publish',{draft:d})).ok,true);
  f=fixture();r=await f.request('publish',{draft:{...draft(),subcategory:'',description:'Short'}});
  assert.match(r.error,/subcategory.*description/,'Every missing item is named');assert.equal(f.calls.length,0);
  f=fixture();let release;f.c.SB.uploadPhotos=()=>new Promise(resolve=>{release=resolve;});
  const pending=f.request('publish',{draft:draft()});await new Promise(resolve=>setImmediate(resolve));
  assert.equal((await f.request('publish',{draft:draft()})).ok,false);
  f.c.authProjectionRevision++;release({full:['https://example.com/a.jpg'],thumbs:[]});
  assert.equal((await pending).code,'AUTH_REQUIRED');assert.ok(!f.calls.some(c=>c[0]==='insert'));
  f=fixture();f.result.data={id:42,seller_id:peer,title:'Seller phone',seller_name:'Seller'};
  r=await f.request('contact',{listingId:'42'});
  assert.equal(r.ok,true);assert.equal(r.data.listingId,'42');assert.equal(r.data.otherId,peer);
  assert.equal(r.data.otherName,'Seller');assert.equal(r.data.title,'Seller phone');
  assert.ok(!f.calls.some(c=>['insert','update','delete'].includes(c[0])),'Opening contact must not send a message');
  f.result.data.seller_id=owner;
  assert.match((await f.request('contact',{listingId:'42'})).error,/your listing/);
  f.result.data.seller_id=null;
  assert.match((await f.request('contact',{listingId:'42'})).error,/no longer accessible/);
  f.result.data=null;
  assert.equal((await f.request('contact',{listingId:'42'})).ok,false);
  assert.equal((await f.request('contact',{listingId:'invalid'})).ok,false);
  f=fixture();f.result.error={message:'Network unavailable'};
  assert.equal((await f.request('contact',{listingId:'42'})).ok,false);
  for(const accountChanged of [false,true]) {
    f=fixture();let finishLookup;
    const query={select:()=>query,eq:()=>query,maybeSingle:()=>new Promise(resolve=>{finishLookup=resolve;})};
    f.c.db.from=()=>query;
    const contacting=f.request('contact',{listingId:'42'});
    await new Promise(resolve=>setImmediate(resolve));
    f.c.authProjectionRevision++;
    if(accountChanged) f.c.authIdentityRevision++;
    finishLookup({data:{id:42,seller_id:peer,title:'Seller phone'},error:null});
    assert.equal((await contacting).ok,!accountChanged,'Same-account profile refresh must preserve contact; account exit must cancel it');
  }
  for(const action of ['inbox','thread']) {
    for(const accountChanged of [false,true]) {
      f=fixture();let finishBlocks;
      f.c.SB.fetchBlocks=()=>new Promise(resolve=>{finishBlocks=resolve;});
      const loading=f.request(action,{otherId:peer,listingId:'42'});
      await new Promise(resolve=>setImmediate(resolve));
      f.c.authProjectionRevision++;
      if(accountChanged) f.c.authIdentityRevision++;
      finishBlocks([]);
      assert.equal((await loading).ok,!accountChanged,action+' must survive profile refresh and reject account exit');
    }
  }
  f=fixture();let finishIdentity;
  f.c.SB.currentUser=()=>new Promise(resolve=>{finishIdentity=resolve;});
  const oldContact=f.request('contact',{listingId:'42'});
  f.c.authIdentityRevision++;
  finishIdentity({id:owner});
  assert.equal((await oldContact).code,'AUTH_REQUIRED','Reject a previous session even when the same account signs back in');
  assert.equal(f.calls.length,0,'Stale identity must fail before listing lookup');
  f=fixture();r=await f.request('send',{otherId:peer,listingId:null,body:'Hello'});assert.equal(r.ok,true);assert.equal(f.calls[0][1].expectedUserId,owner);
  f.c.SB.sendMessage=async()=>null;assert.equal((await f.request('send',{otherId:peer,body:'Hello'})).code,'UNCERTAIN_WRITE');
  f.c.SB.sendMessage=async()=>{throw new Error('Connection lost');};assert.equal((await f.request('send',{otherId:peer,body:'Hello'})).code,'UNCERTAIN_WRITE');
  f.c.SB.sendMessage=async()=>({error_code:'free_listing_message_limit_reached'});assert.equal((await f.request('send',{otherId:peer,body:'Hello'})).ok,false);
  assert.equal((await f.request('send',{otherId:peer,body:'x'.repeat(4001)})).ok,false);
  assert.equal((await f.request('thread',{otherId:'1),id.gt.0'})).ok,false);
  f=fixture();f.c.SB.fetchBlocks=async()=>[{id:peer}];assert.equal((await f.request('thread',{otherId:peer})).ok,false);
  f=fixture();f.c.SB.fetchInbox=async()=>null;assert.equal((await f.request('inbox')).ok,false);
  // Inbox names: the sender's name, else the listing's seller, else the generic label.
  f=fixture();f.c.L.push({id:42,sellerId:peer,sellerName:'Maria'},{id:43,sellerId:owner,sellerName:'Owner'});
  f.c.SB.fetchInbox=async()=>[{key:'42:'+peer,listingId:42,otherId:peer,otherName:'',unread:0},
    {key:'43:'+peer,listingId:43,otherId:peer,otherName:'',unread:0},{key:'44:'+peer,listingId:44,otherId:peer,otherName:'Kim',unread:0}];
  r=await f.request('inbox');assert.equal(r.ok,true);
  assert.deepEqual(r.data.map(t=>t.otherName),['Maria','SXM member','Kim']);
  f=fixture();f.result.data=[{id:'5',body:'Hello',sender_id:peer,recipient_id:owner,created_at:'2026-11-05T12:00:00Z',read:false}];
  r=await f.request('thread',{otherId:peer,listingId:'42',before:{at:'2026-11-05T12:01:00Z',id:'6'}});
  assert.equal(r.ok,true);assert.equal(r.data.messages[0].senderId,peer);assert.ok(f.calls.some(c=>c[0]==='limit'&&c[1]===50));
  assert.equal((await f.request('block',{otherId:owner})).ok,false);
  f.c.SB.createReport=async()=>null;assert.equal((await f.request('report',{listingId:'42'})).ok,false);
  // Messages show without waiting for "mark as read".
  f=fixture();f.result.data=[{id:'5',body:'Hello',sender_id:peer,recipient_id:owner,created_at:'2026-11-05T12:00:00Z',read:false}];
  f.c.SB.markMessageRead=()=>new Promise(()=>{});
  assert.equal((await Promise.race([f.request('thread',{otherId:peer,listingId:'42'}),new Promise(r=>setTimeout(()=>r({ok:'waited'}),200))])).ok,true);
  // iPhone list that skipped its first load is woken once; not when it did load, nor on another tab.
  for(const [tab,loads,expected] of [['messages',false,1],['messages',true,0],['browse',false,0]]) {
    f=fixture();let woken=0;
    f.c.SXM={shell:()=>({nativeWorkflows:true}),plugin:()=>({messageArrived:async()=>{woken++;}})};
    f.tab(tab);await f.request('session');if(loads) await f.request('inbox');
    await new Promise(r=>setTimeout(r,160));assert.equal(woken,expected,'wake '+tab+' '+loads);
  }
  // currentUser: same token answers at once even when the 60 s re-check is slow; a new token is checked first.
  {
    let token='a',checks=0,slow=false,now=1000;
    const userContext={console,window:null,Date:{now:()=>now}};userContext.window=userContext;
    userContext.db={auth:{getSession:async()=>({data:{session:token?{access_token:token}:null}}),
      getUser:()=>{checks++;return slow?new Promise(()=>{}):Promise.resolve({data:{user:{id:'user-'+token}}});}}};
    vm.createContext(userContext);
    vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'..','supabase-api.js'),'utf8'),userContext);
    const who=async()=>(await userContext.SB.currentUser())?.id;
    assert.equal(await who(),'user-a');now+=61000;slow=true;
    assert.equal(await who(),'user-a');assert.equal(checks,2);
    slow=false;token='b';assert.equal(await who(),'user-b');token=null;assert.equal(await who(),undefined);
  }
  // Exercise the real shared API guards as well as the workflow fixture.
  const apiContext={console,window:null};apiContext.window=apiContext;
  apiContext.db={from:()=>{throw new Error('Mismatched account reached a write');},storage:{from:()=>{throw new Error('Mismatched account reached storage');}}};
  vm.createContext(apiContext);
  vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'..','supabase-api.js'),'utf8'),apiContext);
  apiContext.SB.currentUser=async()=>({id:peer});
  assert.equal((await apiContext.SB.uploadPhotos([{}],null,owner)).full.length,0);
  assert.equal(await apiContext.SB.insertListing({},owner),null);
  assert.equal(await apiContext.SB.createReport('42','Spam','',owner),null);
  assert.equal(await apiContext.SB.sendMessage({expectedUserId:owner,recipientId:peer,body:'Hello'}),null);
  assert.equal(await apiContext.SB.blockUser(peer,'Peer',owner),false);
  console.log('Native workflows: session isolation, schema, validation, quotas, uploads, duplicate submits, uncertain writes, message limits, blocking and pagination passed.');
})().catch(error=>{console.error(error);process.exitCode=1;});
