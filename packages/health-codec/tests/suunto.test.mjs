import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes,createHmac} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {createCloudEngine,CloudError} from '../dist/cloud/index.js';
import {createNodeCloudStore} from '../dist/cloud/node.js';
import {createSuuntoProvider,createSuuntoDataClient,createSuuntoFileClient,deauthorizeSuuntoAccess,suuntoWorkoutExtensions,assembleSuuntoSampleWindows} from '../dist/cloud/suunto.js';
import {createSuuntoWebhookVerifier} from '../dist/cloud/suunto-webhooks.js';
const NOW=Date.UTC(2026,9,21,12),USER='synthetic-suunto-user',KEY='a'.repeat(24),OTHER='b'.repeat(24),day=86400000,auth={principalId:'owner',accountId:'account'};
const is=code=>e=>e instanceof CloudError&&e.code===code;
const jwt=(user=USER,now=NOW)=>[Buffer.from('{"alg":"RS256","typ":"JWT"}').toString('base64url'),Buffer.from(JSON.stringify({user,exp:Math.floor(now/1000)+86400})).toString('base64url'),'synthetic-signature'].join('.');
const envelope=payload=>({error:null,payload,metadata:{ts:String(NOW),future:null}});
const workout=(key=KEY,extra={})=>({workoutKey:key,key,username:USER,accessible:true,startTime:NOW,stopTime:NOW+60000,timeOffsetInMinutes:-420,isEdited:false,energyConsumption:0,avgSpeed:0,hrdata:{workoutAvgHR:0},extensions:[{type:'IBIStreamExtension',values:[0.8,0.8,null],future:{quality:null}},{type:'ZappChannelsExtension',channels:[{name:'Synthetic developer channel',samples:[0,null,1]}]}],...extra});
const sample=()=>({timestamp:'2026-10-21T05:00:00.123-07:00',entryData:{HR:0,HRV:0,SpO2:0.98,EnergyConsumption:0,StepCount:0,HRExt:{Min:0,Max:null},future:{quality:null}}});
const target=()=>({id:'account',providerId:'suunto',environment:'production',ownerId:'owner',targetUserId:'participant'});
const options=(extra={})=>({clientId:'synthetic-client',clientSecret:'synthetic-secret',subscriptionKey:'synthetic-subscription',redirectUri:'https://host.invalid/callback',sampleHistoryStartMs:NOW-600000,rate:{app:[{limit:10000,windowMs:60000}]},...extra});
function direct(handler,extra={}){const calls=[];const request=async input=>{calls.push(input);return {data:await handler(input),headers:{}};};return {calls,request,api:createSuuntoDataClient({request,accessToken:'synthetic-access',subscriptionKey:'synthetic-subscription',providerUserId:USER,...extra})};}
async function setup(t,config={},handler){const provider=createSuuntoProvider(options(config)),store=await createNodeCloudStore({path:':memory:',encryptionKey:randomBytes(32)}),calls=[],clock={now:NOW},state={rows:[workout()],tokens:0};
 const normal=c=>{
  if(c.origin==='https://cloudapi-oauth.suunto.com'){state.tokens++;return {access_token:jwt(USER,clock.now),refresh_token:'synthetic-refresh-'+state.tokens,expires_in:86400,token_type:'bearer',scope:'workout',user:USER};}
  if(c.path==='/v3/workouts'||c.path==='/v2/workouts')return envelope(state.rows.slice(Number(c.query.get('offset')??0),Number(c.query.get('offset')??0)+Number(c.query.get('limit')??20)));
  if(/^\/v[23]\/workouts\/[^/]+(?:\/summary)?$/.test(c.path)){const key=c.path.split('/')[3],row=state.rows.find(r=>r.workoutKey===key);return row?envelope(row):new Response('',{status:404});}
  if(c.path==='/v2/route/')return [{id:'route-1',username:USER,created:NOW,modified:NOW,watchEnabled:false,startPoint:{latitude:0,longitude:0,altitude:null},activityIds:[0]}];
  if(c.path==='/v2/route/route-1')return {id:'route-1',username:USER,watchEnabled:false,description:'Synthetic route',future:null};
  if(c.path==='/v2/poi/')return [{pointOfInterest:{key:'poi-1',username:USER,creation:1602074065,modified:1602074065,point:{x:0,y:0,z:null,type:0},watchEnabled:false}}];
  if(c.path==='/v2/poi/detail')return {pointOfInterest:{key:c.query.get('poiKey'),username:USER,point:{x:0,y:0,z:0,name:'Synthetic POI'}}};
  if(c.path==='/v2/guides/items')return envelope([{id:'guide-1',username:USER,owner:'Synthetic app',pinned:false,localDate:'2026-10-21',modificationTime:NOW,fileModificationTime:NOW,richText:'Synthetic guide',activities:[3]}]);
  if(c.path.endsWith('/daily-activity-statistics'))return [{Name:'energyconsumption',Aggregation:'sum',Sources:[{Name:'synthetic-watch',Samples:[{TimeISO8601:'2026-10-21T05:00:00-07:00',Value:'0'},{TimeISO8601:'2026-10-21T05:00:00-07:00',Value:null}]}]}];
  if(c.path==='/247samples/activity')return [sample(),sample()];
  if(c.path==='/247samples/sleep')return [{timestamp:'2026-10-21T05:00:00-07:00',entryData:{SleepId:'9007199254740993',Duration:0,AvgHRV:0,AvgHRVSampleCount:0,IsNap:false,MaxSpo2:1,WakeAfterSleepOnsetDuration:0,DateTime:'2026-10-21T05:00:00-07:00',future:null}}];
  if(c.path==='/247samples/recovery')return [{timestamp:'2026-10-21T05:00:00-07:00',entryData:{Balance:0,StressState:0}}];
  if(c.path==='/v2/upload/upload-1')return {id:'upload-1',status:'ERROR',message:'Synthetic diagnostics',workoutKey:'',notifyUser:false};
  throw Error('Unexpected synthetic route '+c.path);
 };
 const engine=createCloudEngine({providers:[provider],store,clock:()=>clock.now,random:()=>0,authorize({principalId,target}){if(target.ownerId!=='owner'||principalId!==undefined&&principalId!=='owner')throw Error('Denied');},fetch:async(url,init)=>{const u=new URL(url);assert.ok(['https://cloudapi.suunto.com','https://cloudapi-oauth.suunto.com'].includes(u.origin));const c={origin:u.origin,path:u.pathname,query:u.searchParams,headers:new Headers(init.headers),method:init.method,body:init.body?Object.fromEntries(new URLSearchParams(init.body)):undefined};calls.push(c);const value=handler?await handler(c,()=>normal(c),{clock,state}):normal(c);return value instanceof Response?value:Response.json(value);}});
 t.after(async()=>{await engine.stop();await store.close();});return {provider,store,engine,clock,state,calls,async link(binding=target()){const flow=new URL((await engine.beginAuthorization({principalId:'owner',target:binding})).authorizationUrl);const account=await engine.completeAuthorization({principalId:'owner',providerId:'suunto',state:flow.searchParams.get('state'),code:'synthetic-code'});return {flow,account};},async sync(metric='workouts'){await engine.enqueue({...auth,metric});return engine.runDue({maxJobs:256});},async read(metric='workouts'){return (await engine.read({...auth,metric})).records;}};
}
test('all37 extension selectors are available and raw workout GET preserves opaque sensor/developer fields',async()=>{
 assert.equal(suuntoWorkoutExtensions.length,37);assert.ok(suuntoWorkoutExtensions.includes('IBIStreamExtension'));const d=direct(()=>envelope(workout()));const raw=await d.api.workouts.get(KEY,suuntoWorkoutExtensions);assert.equal(new URL(d.calls[0].url).searchParams.get('extensions').split(',').length,37);assert.deepEqual(raw.payload.extensions[0].values,[0.8,0.8,null]);assert.equal(raw.payload.extensions[1].channels[0].samples[0],0);
 await assert.rejects(d.api.workouts.get(KEY,['InventedExtension']),CloudError);await assert.rejects(d.api.workouts.get('../escape'),CloudError);
});
test('data reads require bearer+subscription headers while only fixed Suunto origins/paths are generated',async()=>{
 const d=direct(()=>envelope([]));await d.api.workouts.list({since:0,until:NOW,limit:2,offset:0,filterByModificationTime:true});const request=d.calls[0];assert.equal(request.headers.authorization,'Bearer synthetic-access');assert.equal(request.headers['Ocp-Apim-Subscription-Key'],'synthetic-subscription');assert.equal(new URL(request.url).searchParams.get('filter-by-modification-time'),'True');assert.ok(!request.url.includes('synthetic-subscription'));assert.ok(!request.url.includes('synthetic-access'));
});
test('24/7 ranges useepoch milliseconds/28-day bounds and statistics retain explicit ISO offsets',async()=>{
 const d=direct(()=>[]);await d.api.samples.activity(NOW-day,NOW);await d.api.samples.sleep(NOW-day,NOW);await d.api.samples.recovery(NOW-day,NOW);await d.api.samples.dailyStatistics('2026-10-20T05:00:00-07:00','2026-10-21T05:00:00-07:00');assert.equal(new URL(d.calls[0].url).searchParams.get('from'),String(NOW-day));assert.equal(new URL(d.calls[3].url).searchParams.get('startdate'),'2026-10-20T05:00:00-07:00');await assert.rejects(d.api.samples.activity(0,29*day),CloudError);await assert.rejects(d.api.samples.activity(NOW,NOW),CloudError);await assert.rejects(d.api.samples.dailyStatistics('2026-10-21','2026-10-22'),CloudError);
});
test('direct route/POI/guide/upload diagnostic reads retain native metadata and exact object binding',async()=>{
 const d=direct(input=>{const u=new URL(input.url);if(u.pathname==='/v2/route/')return [{id:'route-1',username:USER}];if(u.pathname==='/v2/route/route-1')return {id:'route-1',username:USER,watchEnabled:false};if(u.pathname==='/v2/poi/')return [{pointOfInterest:{key:'poi-1',username:USER}}];if(u.pathname==='/v2/poi/detail')return {pointOfInterest:{key:'poi-1',username:USER}};if(u.pathname==='/v2/guides/items')return envelope([{id:'guide-1',username:USER}]);return {id:'upload-1',status:'ERROR',message:'Synthetic log'};});
 await d.api.routes.list({page:0,size:5,since:0,sort:'asc'});await d.api.routes.get('route-1');await d.api.pointsOfInterest.list();await d.api.pointsOfInterest.get('poi-1');await d.api.guides.list({fileSince:NOW});assert.equal((await d.api.uploadStatus('upload-1')).message,'Synthetic log');assert.equal(d.calls.length,6);
});
test('explicit legacy v2/247 reads never become an automatic downgrade from failed v3 requests',async()=>{
 const d=direct(input=>new URL(input.url).pathname.includes('/workouts/')?envelope(workout()):new URL(input.url).pathname==='/v2/workouts'?envelope([]):[]);await d.api.legacy.workouts();await d.api.legacy.workout(KEY);await d.api.legacy.summary(KEY);await d.api.legacy.dailyStatistics('2026-10-20T00:00:00Z','2026-10-21T00:00:00Z');assert.equal(d.calls.length,4);
 const denied=direct(()=>{throw new CloudError('provider-error',undefined,404);});await assert.rejects(denied.api.workouts.get(KEY),CloudError);assert.ok(denied.calls.every(c=>!c.url.includes('/v2/')));
});
test('foreign usernames/mismatched IDs/inaccessible workouts are errors, not records or deletion proofs',async()=>{
 for(const row of [workout(OTHER),workout(KEY,{username:'other'}),workout(KEY,{accessible:false})]){const d=direct(()=>envelope(row));await assert.rejects(d.api.workouts.get(KEY),CloudError);}
 const d=direct(()=>({id:'other',username:USER}));await assert.rejects(d.api.routes.get('route-1'),CloudError);
});
test('malformed envelopes, oversize pages and duplicate extension selection fail visibly',async()=>{
 for(const raw of [{error:{code:'synthetic',description:'never echo'}},envelope({}),envelope([workout(),workout(OTHER)])]){const d=direct(()=>raw);await assert.rejects(d.api.workouts.list({limit:1}),CloudError);}
 const d=direct(()=>envelope(workout()));await assert.rejects(d.api.workouts.get(KEY,['SummaryExtension','SummaryExtension']),CloudError);
});
test('FIT/GPX/ZIP exports are explicit fixed-origin bounded owned bytes including Buffer inputs',async()=>{
 const bytes=Buffer.from('synthetic-file'),calls=[],request=async input=>({data:input.url.includes('/route/')?{id:'route-1',username:USER}:envelope(workout()),headers:{}});const files=createSuuntoFileClient({request,accessToken:'synthetic-access',subscriptionKey:'synthetic-subscription',providerUserId:USER,requestBytes:async input=>{calls.push(input);return {bytes,contentType:'application/octet-stream'};}});
 const fit=await files.workoutFit(KEY);bytes[0]=0;assert.equal(fit.bytes[0],115);await files.routeGpx('route-1');await files.guideZip('guide-1');await files.legacyWorkoutFit(KEY);assert.equal(calls.length,4);assert.ok(calls[0].url.endsWith('/v3/workouts/'+KEY+'/fit'));assert.ok(calls[1].url.endsWith('/v2/route/route-1/export'));assert.equal(calls[2].maxResponseBytes,8*1024*1024);
 const big=createSuuntoFileClient({request,accessToken:'synthetic',subscriptionKey:'synthetic',maxResponseBytes:1,requestBytes:async()=>({bytes:Buffer.alloc(2),contentType:'application/zip'})});await assert.rejects(big.guideZip('guide-1'),is('capacity'));
});
test('OAuth usesstate/confidentialBasic/form and no subscription key or fictitious PKCE/scope on auth requests',async t=>{
 const s=await setup(t),{flow,account}=await s.link();assert.ok(flow.searchParams.has('state'));assert.equal(flow.searchParams.has('scope'),false);assert.equal(flow.searchParams.has('code_challenge'),false);assert.equal(account.providerUserId,USER);assert.equal(s.calls[0].headers.get('authorization'),'Basic '+btoa('synthetic-client:synthetic-secret'));assert.equal(s.calls[0].headers.has('ocp-apim-subscription-key'),false);assert.equal(s.calls[0].body.grant_type,'authorization_code');assert.equal(s.calls[0].body.redirect_uri,'https://host.invalid/callback');assert.equal(s.calls[1].headers.get('ocp-apim-subscription-key'),'synthetic-subscription');assert.equal(s.provider.environment,'production');assert.equal(s.provider.verifyWebhook,undefined);
});
test('fresh token identity is locally sealed; arbitrary JWTs, altered credentials and cross-user targets cannot link',async t=>{
 const s=await setup(t),{account}=await s.link(),c=await s.store.invoke('getCredential',{id:account.id,generation:account.generation});const ctx={target:account,credential:c,nowMs:NOW,signal:new AbortController().signal,deferRequestsUntil:async()=>{},request:async()=>assert.fail('Must reject before network')};
 for(const extra of [{accessToken:jwt('other')},{refreshToken:'other'},{scopes:['other']},{expiresAtMs:NOW+999999999},{providerData:{...c.providerData,meta:{user:'other'}}}])await assert.rejects(s.provider.verify({...ctx,credential:{...c,...extra}}),CloudError);await assert.rejects(s.link({...target(),id:'wrong',providerUserId:'other'}),is('forbidden'));
});
test('missing/expired/malformed/coarse-scope token grants fail without guessing unsigned caller identity',async t=>{
 for(const extra of [{access_token:'opaque-not-a-jwt'},{access_token:jwt('other'),user:USER},{scope:'read'},{refresh_token:undefined},{expires_in:0},{token_type:'Basic'}]){const s=await setup(t,{},(c,next)=>c.origin.includes('oauth')?{...next(),...extra}:next());await assert.rejects(s.link(),CloudError);}
});
test('all8 branches preserve raw sensors/quality/units/duplicates/logs with participant binding through SQLite',async t=>{
 const s=await setup(t,{metrics:['workouts','activity','sleep','recovery','daily-statistics','routes','points-of-interest','guides']});await s.link();for(const metric of Object.keys(s.provider.metrics))assert.ok((await s.sync(metric)).every(j=>j.code==='ok'),metric);
 const workoutRow=(await s.read())[0];assert.equal(workoutRow.source.targetUserId,'participant');assert.equal(workoutRow.source.providerUserId,USER);assert.equal(workoutRow.observedTimeMs,undefined);assert.equal(workoutRow.data.payload.energyConsumption,0);assert.equal(workoutRow.data.payload.extensions[0].values[2],null);assert.equal(s.calls.find(c=>c.query.has('extensions')).query.get('extensions').split(',').length,37);
 const activity=assembleSuuntoSampleWindows(await s.read('activity')).flatMap(w=>w.parts.flatMap(p=>p.raw));assert.equal(activity.length,2);assert.equal(activity[0].entryData.SpO2,0.98);assert.deepEqual(activity[0],activity[1]);assert.equal(activity[0].entryData.HRExt.Max,null);const sleep=assembleSuuntoSampleWindows(await s.read('sleep'))[0].parts[0].raw[0];assert.equal(sleep.entryData.SleepId,'9007199254740993');assert.equal(sleep.entryData.IsNap,false);assert.equal(sleep.entryData.MaxSpo2,1);assert.equal((await s.read('routes'))[0].data.watchEnabled,false);assert.equal((await s.read('points-of-interest'))[0].data.pointOfInterest.point.name,'Synthetic POI');
});
test('modification-time workout sync advances a fixed anchor and rechecks exact IDs without listing by start time',async t=>{
 const s=await setup(t,{metrics:['workouts']});await s.link();await s.sync();s.clock.now+=day;s.state.rows[0]=workout(KEY,{isEdited:true,description:'Updated'});assert.ok((await s.sync()).every(j=>j.code==='ok'));assert.equal((await s.read())[0].data.payload.isEdited,true);const list=s.calls.filter(c=>c.path==='/v3/workouts'&&c.query.get('limit')!=='1').at(-1);assert.equal(list.query.get('until'),String(s.clock.now));assert.equal(list.query.get('since'),String(NOW-day));assert.equal(list.query.get('filter-by-modification-time'),'True');
});
test('pending exact-object failure preserves resumable identifiers and saved history before retry',async t=>{
 let fail=true;const s=await setup(t,{metrics:['workouts'],pageSize:1},(c,next)=>c.path==='/v3/workouts/'+KEY&&fail?new Response('',{status:503}):next());await s.link();assert.ok((await s.sync()).some(j=>j.code==='transient'));assert.equal((await s.read()).length,0);fail=false;s.clock.now+=60000;assert.ok((await s.engine.runDue({maxJobs:256})).every(j=>j.code==='ok'));assert.equal((await s.read()).length,1);assert.equal(s.calls.filter(c=>c.path==='/v3/workouts/'+KEY).length,2);
});
test('sample capacity halves the queued range and commits a matching manifest without altering history data',async t=>{
 const s=await setup(t,{metrics:['activity'],sampleHistoryStartMs:NOW-2*day},(c,next)=>c.path==='/247samples/activity'&&Number(c.query.get('to'))-Number(c.query.get('from'))>day?new Response('',{status:413}):next());await s.link();assert.ok((await s.sync('activity')).every(j=>j.code==='ok'));const windows=assembleSuuntoSampleWindows(await s.read('activity'));assert.ok(windows.every(w=>w.status==='complete'));assert.ok(windows[0].parts.length>1);assert.ok(windows[0].parts.every(p=>p.toMs-p.fromMs<=day));assert.equal(windows[0].parts[0].fromMs,windows[0].fromMs);assert.equal(windows[0].parts.at(-1).toMs,windows[0].toMs);
});
test('empty sample re-query removes active readings and old split parts cannot count under a new manifest',async t=>{
 let empty=false;const s=await setup(t,{metrics:['activity'],sampleHistoryStartMs:NOW-2*day},(c,next)=>c.path==='/247samples/activity'?(empty?[]:Number(c.query.get('to'))-Number(c.query.get('from'))>day?new Response('',{status:413}):next()):next());await s.link();await s.sync('activity');const first=assembleSuuntoSampleWindows(await s.read('activity'))[0];assert.equal(first.parts[0].raw.length,2);s.clock.now+=day;empty=true;await s.sync('activity');const current=assembleSuuntoSampleWindows(await s.read('activity'));assert.ok(current.every(w=>w.status==='complete'&&w.parts.every(p=>p.raw.length===0)));
});
test('same timestamps/null aggregated sources remain grouped; current window reports updating on mixed cycles',async t=>{
 const s=await setup(t,{metrics:['daily-statistics']});await s.link();await s.sync('daily-statistics');const rows=await s.read('daily-statistics'),window=assembleSuuntoSampleWindows(rows)[0];assert.equal(window.parts[0].raw[0].Sources[0].Samples[0].Value,'0');assert.equal(window.parts[0].raw[0].Sources[0].Samples[1].Value,null);const copy=structuredClone(rows);copy.find(r=>r.data.kind==='sample-window-part').data.cycle='other';assert.equal(assembleSuuntoSampleWindows(copy)[0].status,'updating');
});
test('targeted host hints re-read current server object, authenticate404, and never turn403 into deletion',async t=>{
 let status=200;const s=await setup(t,{metrics:['workouts']},(c,next)=>c.path==='/v3/workouts/'+KEY&&status!==200?new Response('',{status}):next());await s.link();await s.sync();s.clock.now+=day;status=403;await s.engine.enqueueObject({...auth,metric:'workouts',objectId:KEY});assert.ok((await s.engine.runDue()).some(j=>j.code!=='ok'));assert.equal((await s.read())[0].deleted,undefined);status=404;s.clock.now+=day;await s.engine.enqueueObject({...auth,metric:'workouts',objectId:KEY});assert.ok((await s.engine.runDue()).every(j=>j.code==='ok'));assert.equal((await s.read())[0].deleted,true);await assert.rejects(s.engine.enqueueObject({...auth,principalId:'stranger',metric:'workouts',objectId:KEY}));
});
test('refresh rotates durably, retains omitted refresh tokens and rejects a changed user',async t=>{
 const s=await setup(t,{metrics:['workouts']},(c,next)=>c.body?.grant_type==='refresh_token'?{...next(),refresh_token:undefined}:next()),{account}=await s.link();s.clock.now+=day;assert.ok((await s.sync()).every(j=>j.code==='ok'));const credential=await s.store.invoke('getCredential',{id:account.id,generation:account.generation});assert.equal(credential.refreshToken,'synthetic-refresh-1');assert.ok(s.calls.filter(c=>c.path==='/v3/workouts'&&c.query.get('limit')==='1').length>=2);
 const wrong=await setup(t,{metrics:['workouts']},(c,next)=>c.body?.grant_type==='refresh_token'?{...next(),access_token:jwt('other',NOW+day),user:'other'}:next());await wrong.link();wrong.clock.now+=day;assert.ok((await wrong.sync()).some(j=>j.code==='reauthorization-required'));
});
test('refresh400/HTTP401 and429 are sanitized lifecycle/backoff signals rather than raw credential messages',async t=>{
 const s=await setup(t,{metrics:['workouts']},(c,next)=>c.body?.grant_type==='refresh_token'?new Response('sensitive token content',{status:400}):next());await s.link();s.clock.now+=day;assert.ok((await s.sync()).some(j=>j.code==='reauthorization-required'));
 let limited=false;const q=await setup(t,{metrics:['workouts']},(c,next)=>limited?new Response('',{status:429,headers:{'retry-after':'120'}}):next());await q.link();limited=true;assert.ok((await q.sync()).some(j=>j.code==='rate-limited'));
});
test('default quota mirrors public Developer product without claiming production limits',()=>{
 const p=createSuuntoProvider({...options(),rate:undefined});assert.deepEqual(p.rate.app,[{limit:10,windowMs:60000},{limit:200,windowMs:7*day}]);assert.equal(Object.keys(p.metrics).length,5);assert.ok(!p.metrics.routes);assert.equal(p.oauth.pkce.unsupportedReason.includes('does not document PKCE'),true);
});
test('repeated list pages and foreign configuration/user/metric cursors fail visibly',async t=>{
 const repeated=await setup(t,{metrics:['workouts'],pageSize:1},(c,next)=>c.path==='/v3/workouts'?envelope([workout()]):next());await repeated.link();assert.ok((await repeated.sync()).some(j=>j.code==='protocol'));
 const s=await setup(t,{metrics:['workouts']}),{account}=await s.link(),credential=await s.store.invoke('getCredential',{id:account.id,generation:account.generation}),ctx={target:account,credential,nowMs:NOW,signal:new AbortController().signal,deferRequestsUntil:async()=>{},metric:'workouts',cursor:null,request:async()=>({data:envelope([workout()]),headers:{}})};const page=await s.provider.fetchPage(ctx);for(const bad of [{...page.cursor,subject:'other'},{...page.cursor,metric:'sleep'},{...page.cursor,tag:'wrong'},{...page.cursor,stack:[[1,1]]}])await assert.rejects(s.provider.fetchPage({...ctx,cursor:bad}),CloudError);
});
test('explicit local purge is authorized and does not call remote GET deauthorization',async t=>{
 const s=await setup(t,{metrics:['workouts']});await s.link();await s.sync();await assert.rejects(s.engine.purgeAccount({...auth,principalId:'stranger'}));assert.equal((await s.engine.purgeAccount(auth)).records,1);assert.ok(s.calls.every(c=>!c.path.includes('deauthorize')));let request;await deauthorizeSuuntoAccess({accessToken:'synthetic-access',clientId:'synthetic-client',request:async input=>{request=input;return {data:null,headers:{}};}});assert.equal(new URL(request.url).origin,'https://cloudapi-oauth.suunto.com');assert.equal(new URL(request.url).searchParams.get('client_id'),'synthetic-client');assert.equal(request.headers.authorization,'Bearer synthetic-access');assert.equal(request.method,undefined);
});
test('known credential keys/URL secrets are removed without converting native units or clocks',async()=>{
 const d=direct(()=>envelope(workout(KEY,{access_token:'synthetic',future:{client_secret:'synthetic',value:0},url:'https://x.invalid/data?subscription-key=synthetic&date=1'})));const raw=await d.api.workouts.get(KEY);assert.equal(raw.payload.access_token,undefined);assert.equal(raw.payload.future.client_secret,undefined);assert.equal(raw.payload.future.value,0);assert.equal(raw.payload.url,'https://x.invalid/data?date=1');assert.equal(raw.payload.startTime,NOW);
});

const hook=(extra={})=>({type:'WORKOUT_CREATED',username:USER,workout:{workoutKey:KEY,energyConsumption:0},...extra});
function signed(raw,form=false){const body=Buffer.from(form?raw:JSON.stringify(raw));return {body,headers:{'content-type':form?'application/x-www-form-urlencoded':'application/json','x-hmac-sha256-signature':createHmac('sha256','synthetic-hook-secret').update(body).digest('hex')}};}
test('independent HMAC signs all five current notification types without a fake freshness or mutation claim',async()=>{
 const v=await createSuuntoWebhookVerifier({notificationSecret:'synthetic-hook-secret'});for(const event of [hook(),hook({type:'ROUTE_CREATED',route:{id:'route-1'}}),...['ACTIVITY','SLEEP','RECOVERY'].map(k=>hook({type:'SUUNTO_247_'+k+'_CREATED',samples:[sample(),sample()]}))]){const h=await v.verify(signed(event));assert.equal(h.providerUserId,USER);assert.equal(h.hintOnly,true);assert.equal(h.signedFreshness,false);assert.match(h.fingerprint,/^[0-9a-f]{64}$/);}const h=await v.verify(signed(hook()));assert.equal(h.objectId,KEY);
});
test('signed legacy form callback is bounded and duplicate form fields cannot choose a different user/object',async()=>{
 const v=await createSuuntoWebhookVerifier({notificationSecret:'synthetic-hook-secret'}),h=await v.verify(signed('workoutid='+KEY+'&username='+USER,true));assert.equal(h.objectId,KEY);await assert.rejects(v.verify(signed('workoutid='+KEY+'&username='+USER+'&username=other',true)),CloudError);
});
test('webhook verification snapshots Node Buffer bytes before asynchronous HMAC work',async()=>{
 const v=await createSuuntoWebhookVerifier({notificationSecret:'synthetic-hook-secret'}),input=signed(hook()),pending=v.verify(input);input.body.fill(0);assert.equal((await pending).objectId,KEY);const changed=signed(hook());changed.body[2]^=1;await assert.rejects(v.verify(changed),is('unauthorized'));const wrong=signed(hook());wrong.headers['x-hmac-sha256-signature']='0'.repeat(64);await assert.rejects(v.verify(wrong),is('unauthorized'));
});
test('webhook malformed/unknown/unzoned/capacity payloads fail without unbounded parsing or guessed timestamps',async()=>{
 const v=await createSuuntoWebhookVerifier({notificationSecret:'synthetic-hook-secret'});for(const body of [hook({type:'WORKOUT_DELETED'}),hook({username:''}),hook({workout:{workoutKey:'../bad'}}),hook({type:'SUUNTO_247_SLEEP_CREATED',samples:[{timestamp:'2026-10-21T12:00:00',entryData:{}}]})])await assert.rejects(v.verify(signed(body)),CloudError);const small=await createSuuntoWebhookVerifier({notificationSecret:'synthetic-hook-secret',maxBodyBytes:10});await assert.rejects(small.verify(signed(hook())),is('capacity'));const noHeader=signed(hook());delete noHeader.headers['x-hmac-sha256-signature'];await assert.rejects(v.verify(noHeader),is('unauthorized'));
});
test('public audit accounts for32 operations/10 APIs/110 schema entries and explicit health-write exclusions',async()=>{
 const a=JSON.parse(await readFile(new URL('../evidence/coverage/suunto-coverage.json',import.meta.url),'utf8'));assert.equal(a.summary.operations,32);assert.equal(a.summary.apis,10);assert.equal(a.summary.schemaEntries,110);assert.equal(a.summary.extensions,37);assert.equal(a.summary.dataReadOperations,20);assert.ok(a.exclusions.some(e=>e.surface.includes('writes')));
});
test('sample history floor persists across daily/full cycles and never fetches earlier sample history',async t=>{
 const floor=NOW-600000,s=await setup(t,{metrics:['activity'],sampleHistoryStartMs:floor,fullReconciliationMs:day});await s.link();await s.sync('activity');s.clock.now+=day;await s.sync('activity');const requests=s.calls.filter(c=>c.path==='/247samples/activity');assert.ok(requests.every(c=>Number(c.query.get('from'))>=floor));const windows=assembleSuuntoSampleWindows(await s.read('activity'));assert.equal(windows[0].fromMs,floor);
});
test('saturated minimum sample interval fails visibly rather than marking an empty window complete',async t=>{
 const s=await setup(t,{metrics:['workouts','activity'],sampleHistoryStartMs:NOW-1000},(c,next)=>c.path==='/247samples/activity'?new Response('',{status:413}):next());await s.link();assert.ok((await s.sync('activity')).some(j=>j.code!=='ok'));assert.equal((await s.read('activity')).length,0);
});
test('an early access-token401 permits one refresh/proof before replaying the same health read',async t=>{
 let refused=false;const s=await setup(t,{metrics:['workouts']},(c,next)=>{if(c.path==='/v3/workouts'&&c.query.get('limit')!=='1'&&!refused){refused=true;return new Response('private provider body',{status:401});}return next();});await s.link();assert.ok((await s.sync()).every(j=>j.code==='ok'));assert.equal(s.state.tokens,2);assert.equal((await s.read()).length,1);
});
test('primary/secondary subscription-key rotation retains sealed OAuth identity and history cursor',async t=>{
 const s=await setup(t,{metrics:['workouts']}),{account}=await s.link(),credential=await s.store.invoke('getCredential',{id:account.id,generation:account.generation}),ctx={target:account,credential,nowMs:NOW,signal:new AbortController().signal,deferRequestsUntil:async()=>{},request:async input=>{assert.equal(input.headers['Ocp-Apim-Subscription-Key'],'synthetic-secondary');return {data:envelope([]),headers:{}};}};
 const next=createSuuntoProvider(options({metrics:['workouts'],subscriptionKey:'synthetic-secondary'}));assert.equal((await next.verify(ctx)).providerUserId,USER);const first=await s.provider.fetchPage({...ctx,request:async()=>({data:envelope([]),headers:{}}),metric:'workouts',cursor:null});const resumed=await next.fetchPage({...ctx,metric:'workouts',cursor:first.cursor});assert.equal(resumed.hasMore,false);
});
test('FIT endpoints preserve numeric workout IDs without pretending the numeric ID is a workout key',async()=>{
 const calls=[],files=createSuuntoFileClient({accessToken:'synthetic',subscriptionKey:'synthetic',request:async()=>assert.fail('No documented JSON-by-numeric-ID endpoint'),requestBytes:async input=>{calls.push(input);return {bytes:Buffer.from('synthetic'),contentType:'application/octet-stream'};}});await files.workoutFit('9007199254740993');await files.legacyWorkoutFit(123);assert.ok(calls[0].url.endsWith('/9007199254740993/fit'));assert.ok(calls[1].url.endsWith('/exportFit/123'));await assert.rejects(files.workoutFit(Number.MAX_SAFE_INTEGER+1),CloudError);
 const verifier=await createSuuntoWebhookVerifier({notificationSecret:'synthetic-hook-secret'}),hint=await verifier.verify(signed('workoutid=123&username='+USER,true));assert.equal(hint.legacyWorkoutId,'123');assert.equal(hint.objectId,undefined);assert.equal(hint.sampleRangeMs,undefined);
});
