import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {createCloudEngine,CloudError} from 'health-codec/cloud';
import {createNodeCloudStore} from 'health-codec/cloud/node';
import {createGarminPersonalProvider,createGarminPersonalClient,exchangeGarminPersonalKey,garminPersonalMetrics,garminPersonalReadScope,garminPersonalRoutes} from 'health-codec/cloud/garmin/personal';
const NOW=Date.UTC(2026,9,21,12),scope=garminPersonalReadScope,origin='https://personal.connectapi.garmin.com';
const jwt=(extra={})=>Buffer.from('{}').toString('base64url')+'.'+Buffer.from(JSON.stringify({exp:NOW/1000+86400,sub:'untrusted-claim',...extra})).toString('base64url')+'.c2ln';
const target=(id='garmin-account')=>({id,providerId:'garmin-personal',ownerId:'owner',targetUserId:'self',environment:'production'});
const credential=()=>({kind:'api-key',accessToken:'synthetic-private-key',scopes:[scope]});
const options=extra=>({historyStartDate:'2026-10-21',rate:{app:[{limit:10000,windowMs:60000}]},...extra});
const defaultFixture=call=>{
  if(call.path.includes('personal-api-key/token'))return jwt();
  if(call.path.endsWith('/userprofile/settings'))return {displayName:'synthetic-display',timeZone:'America/Los_Angeles',future:{zero:0}};
  if(call.path.endsWith('/usersummary/daily'))return {userProfileId:'9007199254740997',calendarDate:call.query.get('calendarDate'),raw:{status:0,quality:null},heartRateValues:[[NOW,60],[NOW+1000,null]],futureField:{exact:'9007199254740997'}};
  if(call.path.endsWith('/search/activities'))return [{activityId:'9007199254740998',activityName:'synthetic',rawCount:0,device:{unit:'native',quality:0}}];
  return {futureField:{exact:'9007199254740997'},status:0,nullable:null,originalUnit:'unchanged',sourceTime:'2026-10-21T01:30:00'};
};
async function setup(t,extra={},route,engineExtra={}){
  const store=await createNodeCloudStore({path:':memory:',encryptionKey:randomBytes(32)}),provider=createGarminPersonalProvider(options(extra)),calls=[],clock={now:NOW};
  const engine=createCloudEngine({providers:[provider],store,clock:()=>clock.now,random:()=>0,authorize({principalId,target}){if(target.ownerId!=='owner'||principalId!==undefined&&principalId!=='owner')throw Error('denied');},fetch:async(url,init)=>{
    const u=new URL(url);assert.equal(u.origin,origin);const call={path:u.pathname,query:u.searchParams,method:init.method,headers:new Headers(init.headers),init};calls.push(call);
    const data=route?await route(call,()=>defaultFixture(call),clock):defaultFixture(call);if(data instanceof Response)return data;
    return typeof data==='string'?new Response(data,{headers:{'content-type':'text/plain'}}):new Response(JSON.stringify(data).replaceAll('"9007199254740997"','9007199254740997').replaceAll('"9007199254740998"','9007199254740998'),{headers:{'content-type':'application/json'}});
  },...engineExtra});
  t.after(async()=>{await engine.stop();await store.close();});
  const auth={principalId:'owner',accountId:'garmin-account'};
  return {store,provider,engine,calls,clock,link:()=>engine.link({principalId:'owner',target:target(),credential:credential()}),sync:async(metric)=>{await engine.enqueue({...auth,metric});return engine.runDue();},read:async(metric)=>(await engine.read({...auth,metric})).records};
}
test('plain-text token exchange, bearer-only reads and exact upstream numeric account binding',async t=>{
  const s=await setup(t);const account=await s.link();assert.equal(account.providerUserId,'9007199254740997');assert.deepEqual(account.scopes,[scope]);
  assert.deepEqual(s.calls.map(c=>c.method),['POST','GET','GET']);assert.equal(s.calls[0].headers.get('authorization'),'ApiKey synthetic-private-key');
  assert.ok(s.calls.slice(1).every(c=>c.headers.get('authorization')==='Bearer '+jwt()));assert.ok(s.calls.every(c=>c.init.redirect==='error'&&c.init.credentials==='omit'&&c.init.cache==='no-store'));
  assert.equal(s.calls[2].query.get('calendarDate'),'2026-10-21');assert.deepEqual(s.provider.authKinds,['api-key']);assert.equal(s.provider.oauth,undefined);
});
test('all 23 pollable metrics retain fields, units, sparse samples, zeros and exact IDs',async t=>{
  const s=await setup(t);await s.link();assert.equal(garminPersonalMetrics.length,23);
  for(const metric of garminPersonalMetrics){const result=await s.sync(metric);assert.ok(result.every(r=>r.code==='ok'),metric+JSON.stringify(result));assert.equal((await s.read(metric)).length,1,metric);}
  const d=(await s.read('daily-summary'))[0];assert.deepEqual(d.data.response.heartRateValues,[[NOW,60],[NOW+1000,null]]);assert.equal(d.data.response.futureField.exact,'9007199254740997');assert.equal(d.source.targetUserId,'self');
  assert.equal((await s.read('activities'))[0].id,'9007199254740998');assert.equal(s.calls.filter(c=>c.method==='POST').length,1);
});
test('JWT expiry only limits token caching and does not supply account identity',async()=>{
  const token=await exchangeGarminPersonalKey({apiKey:'synthetic',nowMs:NOW,request:async call=>{assert.equal(call.responseFormat,'text');return {data:jwt({exp:NOW/1000+172800,sub:'wrong'}),headers:{}};}});
  assert.equal(token.expiresAtMs,NOW+86400000);
  for(const data of [jwt({exp:NOW/1000+30}),'bad','a.@@.b',jwt({exp:Infinity}),jwt({exp:9007199254740991})])await assert.rejects(exchangeGarminPersonalKey({apiKey:'synthetic',nowMs:NOW,request:async()=>({data,headers:{}})}));
});
test('expired cached bearer is renewed from API key without a refresh-token grant',async t=>{
  const s=await setup(t,{},(call,next,clock)=>call.method==='POST'?jwt({exp:clock.now/1000+7200}):next());await s.link();s.clock.now+=7200000;
  assert.ok((await s.sync('settings')).every(r=>r.code==='ok'));assert.equal(s.calls.filter(c=>c.method==='POST').length,2);assert.equal(s.calls.at(-1).method,'GET');
});
test('wrong expected account or missing stable numeric identity fails before linking',async t=>{
  const s=await setup(t);await assert.rejects(s.engine.link({principalId:'owner',target:{...target(),providerUserId:'99'},credential:credential()}),{code:'forbidden'});
  const noid=await setup(t,{},(call,next)=>call.path.endsWith('/usersummary/daily')?{displayName:'not-an-id'}:next());await assert.rejects(noid.link());
});
test('authorization and required local capability reject before any network request',async t=>{
  const s=await setup(t);await assert.rejects(s.engine.link({principalId:'intruder',target:target(),credential:credential()}),{code:'forbidden'});
  await assert.rejects(s.engine.link({principalId:'owner',target:target(),credential:{...credential(),scopes:[]}}),{code:'forbidden'});assert.equal(s.calls.length,0);
});
test('upstream account mismatch inside a history response is not stored',async t=>{
  const s=await setup(t,{},(call,next)=>call.path.includes('dailyHeartRate')?{userProfilePK:'99'}:next());await s.link();const r=await s.sync('heart-rate');assert.ok(r.some(r=>r.code==='forbidden'));assert.equal((await s.read('heart-rate')).length,0);
});
test('daily local calendar uses configured/provider timezone across UTC boundary',async t=>{
  const s=await setup(t,{historyStartDate:'2026-10-20'});s.clock.now=Date.UTC(2026,9,21,1);await s.link();assert.equal(s.calls.at(-1).query.get('calendarDate'),'2026-10-20');
  assert.ok((await s.sync('heart-rate')).every(r=>r.code==='ok'));assert.equal(s.calls.at(-1).query.get('date'),'2026-10-20');
});
test('inclusive windows stay within protocol caps, advance without gaps and reconcile recent corrections',async t=>{
  const s=await setup(t,{historyStartDate:'2026-10-01',windowDays:7,reconcileDays:3});await s.link();
  for(let i=0;i<3;i++)assert.ok((await s.sync('hydration')).every(r=>r.code==='ok'));
  const paths=s.calls.filter(c=>c.path.includes('/stats/hydration/')).map(c=>c.path.split('/').slice(-2));assert.deepEqual(paths,[['2026-10-01','2026-10-07'],['2026-10-08','2026-10-14'],['2026-10-15','2026-10-21']]);
  s.clock.now+=900001;await s.sync('hydration');assert.deepEqual(s.calls.at(-1).path.split('/').slice(-2),['2026-10-19','2026-10-21']);
});
test('activities paginate exactly, preserve large IDs and detect repeated upstream pages',async t=>{
  const s=await setup(t,{activityPageSize:1},(call,next)=>call.path.endsWith('/search/activities')?(call.query.get('start')==='0'?[{activityId:'9007199254740998'}]:[]):next());await s.link();
  await s.sync('activities');await s.sync('activities');assert.equal((await s.read('activities')).length,1);assert.deepEqual(s.calls.filter(c=>c.path.includes('/search/')).map(c=>c.query.get('start')),['0','1']);
  const repeat=await setup(t,{activityPageSize:1});await repeat.link();const first=await repeat.sync('activities'),second=await repeat.sync('activities');assert.ok([...first,...second].some(r=>r.code==='protocol'),JSON.stringify({first,second}));
});
test('pagination safety limit fails visibly rather than silently skipping an activity window',async t=>{
  const s=await setup(t,{activityPageSize:1,maxActivityPagesPerWindow:1});await s.link();assert.ok((await s.sync('activities')).some(r=>r.code==='capacity'));
});
test('client covers every declared JSON route and has fixed origin and repeated array parameters',async()=>{
  const calls=[],client=createGarminPersonalClient({accessToken:'synthetic',request:async c=>{calls.push(c);return {data:{raw:true},headers:{}};}});
  for(const [op,path] of Object.entries(garminPersonalRoutes))if(op!=='activity-file'){
    const params=Object.fromEntries([...path.matchAll(/\{([^}]+)\}/g)].map(m=>[m[1],m[1]==='activityId'?'9007199254740998':'2026-10-21']));
    const query=['sleep-summaries','daily-summaries','body-battery'].includes(op)?{startDate:'2026-10-21',endDate:'2026-10-21'}:{};
    await client.read(op,params,query);
  }
  assert.equal(calls.length,25);assert.ok(calls.every(c=>new URL(c.url).origin===origin&&c.numericMode==='lossless-integers'));
  await client.read('activities',{}, {requiredField:['power','heartRate'],excludedActivitySubType:['a','b'],minElevation:-100,startDate:'2026-10-01'});
  assert.deepEqual(new URL(calls.at(-1).url).searchParams.getAll('requiredField'),['power','heartRate']);
});
test('client rejects unknown routes/path fields/query injection and invalid dates before requests',async()=>{
  let calls=0;const client=createGarminPersonalClient({accessToken:'synthetic',request:async()=>{calls++;return {data:null,headers:{}};}});
  for(const args of [['unknown'],['activity',{activityId:'../user'}],['sleep',{unexpected:'2026-10-01'}],['sleep',{}, {url:'https://other.example'}],['hrv',{calendarDate:'2026-02-30'}],['steps',{startDate:'2026-01-01',endDate:'2026-01-29'}],['sleep',{}, {date:['2026-10-21']}],['settings',{}, {generateDefaults:true}]])await assert.rejects(async()=>client.read(...args));
  assert.equal(calls,0);
});
test('explicit binary download requires controlled host bridge and owns Buffer bytes',async()=>{
  let request;const raw=Buffer.from([1,2,3]);const client=createGarminPersonalClient({accessToken:'synthetic',request:async()=>assert.fail(),requestBytes:async c=>{request=c;return {bytes:raw,contentType:'application/zip'};}});
  const result=await client.downloadActivity('9007199254740998');raw.fill(0);assert.deepEqual([...result.bytes],[1,2,3]);assert.ok(request.url.endsWith('/9007199254740998'));assert.equal(request.maxResponseBytes,8388608);
  await assert.rejects(createGarminPersonalClient({accessToken:'synthetic',request:async()=>assert.fail()}).downloadActivity(1));
  await assert.rejects(createGarminPersonalClient({accessToken:'synthetic',request:async()=>assert.fail(),maxExportBytes:1,requestBytes:async()=>({bytes:new Uint8Array(2),contentType:'application/octet-stream'})}).downloadActivity(1),{code:'capacity'});
});
test('HTTP 429 respects Retry-After; transient errors and 404 do not fabricate deletion',async t=>{
  let status=429;const s=await setup(t,{},(call,next)=>call.path.endsWith('/dailyHeartRate')?new Response('',{status,headers:{'retry-after':'60'}}):next());await s.link();
  assert.ok((await s.sync('heart-rate')).some(r=>r.code==='rate-limited'));assert.equal((await s.read('heart-rate')).length,0);s.clock.now+=61000;status=404;
  assert.ok((await s.engine.runDue()).some(r=>r.code==='provider-error'));assert.equal((await s.read('heart-rate')).length,0);
});
test('401 invalidates bearer cache and requires explicit reauthorization; no password fallback',async t=>{
  const s=await setup(t,{},(call,next)=>call.path.endsWith('/dailyHeartRate')?new Response('',{status:401}):next());await s.link();assert.ok((await s.sync('heart-rate')).some(r=>r.code==='reauthorization-required'));assert.equal(s.calls.filter(c=>c.method==='POST').length,1);
});
test('separate accounts do not share the token cache and bounded eviction rechecks identity',async t=>{
  const s=await setup(t,{maxTokenCacheEntries:1});await s.link();await s.engine.link({principalId:'owner',target:target('other'),credential:credential()});
  await s.sync('settings');assert.equal(s.calls.filter(c=>c.method==='POST').length,3);
});
test('provider rejects altered cursors, cross-subject cursors, unknown metrics and notifications',async()=>{
  const p=createGarminPersonalProvider(options());let calls=0;const ctx={target:{...target(),providerUserId:'42'},credential:credential(),nowMs:NOW,signal:new AbortController().signal,deferRequestsUntil:async()=>{},request:async c=>{calls++;return {data:c.method==='POST'?jwt():c.url.includes('/settings')?{timeZone:'UTC'}:{userProfileId:42},headers:{}};}};
  await p.verify(ctx);
  await assert.rejects(p.fetchPage({...ctx,metric:'daily-summary',cursor:{v:1,tag:'forged',subject:'42',start:'2026-10-21',until:'2026-10-21',done:false,offset:0}}),{code:'protocol'});
  await assert.rejects(p.fetchPage({...ctx,metric:'unknown',cursor:null}),{code:'invalid-input'});await assert.rejects(p.fetchPage({...ctx,metric:'settings',cursor:null,notification:{objectId:'42'}}),{code:'invalid-input'});assert.equal(calls,3);
});
test('documented plain-text transport is opt-in; JSON token endpoints remain strict and byte bounded',async t=>{
  const s=await setup(t,{},call=>call.method==='POST'?new Response(new Uint8Array(2048).fill(65)):defaultFixture(call),{maxResponseBytes:1024});await assert.rejects(s.link(),{code:'protocol'});
});
test('invalid provider configuration, non-finite parameters and absent timezone fail explicitly',async t=>{
  for(const extra of [{windowDays:0},{activityPageSize:100},{reconcileDays:0},{maxTokenCacheEntries:0},{calendarTimeZone:'invalid/zone'},{historyStartDate:'2026-02-30'}])assert.throws(()=>createGarminPersonalProvider(options(extra)));
  const s=await setup(t,{},(call,next)=>call.path.endsWith('/settings')?{}:next());await assert.rejects(s.link(),{code:'protocol'});
});
test('explicit recurring schedule obeys minimum intervals and stores only raw data/source records',async t=>{
  const s=await setup(t);await s.link();await s.engine.schedule({principalId:'owner',accountId:'garmin-account',metric:'sleep',everyMs:900000});
  assert.ok((await s.engine.runDue()).every(r=>r.code==='ok'));const count=s.calls.length;assert.equal((await s.engine.runDue()).length,0);assert.equal(s.calls.length,count);
  s.clock.now+=900001;const result=await s.engine.runDue();assert.ok(result.some(r=>r.metric==='sleep'&&r.code==='ok'),JSON.stringify({result,status:await s.engine.status({principalId:'owner',accountId:'garmin-account'})}));
  const status=JSON.stringify(await s.engine.status({principalId:'owner',accountId:'garmin-account'}));assert.ok(!status.includes('synthetic-private-key'));assert.ok(!status.includes(jwt()));
});
test('reauthorization key change cannot reuse an old token or old numeric subject',async t=>{
  const s=await setup(t);await s.link();
  await assert.rejects(s.engine.link({principalId:'owner',target:{...target('new'),providerUserId:'99'},credential:{...credential(),accessToken:'new-synthetic-key'}}),{code:'forbidden'});
  assert.equal(s.calls.filter(c=>c.method==='POST').length,2);
});
test('API schema JSON byte strings are parsed strictly without changing other providers',async()=>{
  await assert.rejects(exchangeGarminPersonalKey({apiKey:'synthetic',nowMs:NOW,request:async()=>({data:{access_token:'wrong-response-contract'},headers:{}})}),{code:'protocol'});
  let calls=0;const client=createGarminPersonalClient({accessToken:'synthetic',request:async request=>{calls++;assert.equal(request.responseFormat,undefined);return {data:null,headers:{}};}});await client.read('settings');assert.equal(calls,1);
});
