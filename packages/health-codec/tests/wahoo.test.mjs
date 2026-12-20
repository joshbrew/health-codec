import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {createCloudEngine,CloudError} from 'health-codec/cloud';
import {createNodeCloudStore} from 'health-codec/cloud/node';
import {createWahooProvider,createWahooDataClient,revokeWahooAccess,parseWahooWebhookHint,createWahooFileClient,readWahooPlan,wahooReadScopes} from 'health-codec/cloud/wahoo';
const NOW=Date.UTC(2026,9,21,12),USER='9007199254740993',WORKOUT='9007199254740997',OTHER='42',SUMMARY='9007199254740999';
const KEY=new Uint8Array(32).fill(7),authorization={principalId:'owner',accountId:'account'};
const target=(name='account')=>({id:name,providerId:'wahoo',environment:'sandbox',ownerId:'owner',targetUserId:'participant',providerUserId:USER});
const summary=(extra={})=>({id:SUMMARY,user_id:USER,name:'Synthetic session',ascent_accum:'0.00',cadence_avg:'75.25',calories_accum:'550.00',distance_accum:'20000.25',duration_active_accum:'1800.00',duration_paused_accum:'120.25',duration_total_accum:'1920.25',heart_rate_avg:'145.50',power_bike_np_last:'200.00',power_bike_tss_last:'30.25',power_avg:'190.25',speed_avg:'7.20',work_accum:'342450.00',time_zone:'America/Denver',manual:false,edited:true,fitness_app_id:4,file:{url:'https://cdn.wahooligan.com/synthetic/activity.fit?signature=synthetic'},created_at:'2026-10-21T10:00:00Z',updated_at:'2026-10-21T11:00:00Z',unknown_future:{quality:null},...extra});
const workout=(extra={})=>({id:WORKOUT,starts:'2026-10-21T11:00:00+02:00',day_code:2485,minutes:32,name:'Synthetic ride',plan_id:12,plan_ids:[12,13],route_id:14,workout_token:'host-reference',workout_type_id:61,workout_summary:summary(),created_at:'2026-10-21T10:00:00Z',updated_at:'2026-10-21T11:00:00Z',...extra});
const plan=(extra={})=>({id:'12',user_id:USER,name:'Synthetic intervals',file:{url:'https://cdn.wahooligan.com/synthetic/plan.json'},deleted:false,external_id:'host / plan+1',workout_type_family_id:0,workout_type_location_id:0,provider_updated_at:null,created_at:'2026-10-21T10:00:00Z',updated_at:'2026-10-21T11:00:00Z',future:true,...extra});
const route=(extra={})=>({...plan({id:'14'}),start_lat:0,start_lng:-0.25,distance:'20000.25',ascent:'0.00',descent:'2.50',...extra});
const zone=(extra={})=>({id:'15',user_id:USER,zone_1:100,zone_2:120,zone_3:140,zone_4:160,zone_5:180,zone_6:200,zone_7:250,zone_count:8,ftp:300,critical_power:310,originator_type:0,fitness_app_id:2,workout_type_id:61,workout_type_family_id:0,workout_type_location_id:0,updated_at:'2026-10-21T11:00:00Z',...extra});
const tokens=(extra={})=>({token_type:'Bearer',access_token:'synthetic-access',refresh_token:'synthetic-refresh',expires_in:7200,scope:wahooReadScopes.join(' '),created_at:NOW/1000,future_metadata:{retained:true},...extra});
const profile=(extra={})=>({id:USER,height:'1.80',weight:'75.00',first:'Synthetic',last:'Owner',birth:'1980-01-01',gender:3,updated_at:'2026-10-21T11:00:00Z',future_flag:false,...extra});
const options=(extra={})=>({clientId:'synthetic-client',credentialBindingKey:KEY,redirectUri:'https://host.example/wahoo',environment:'sandbox',scopes:wahooReadScopes,pageSize:2,minimumSyncIntervalMs:60000,summarySyncIntervalMs:60000,fullReconciliationMs:3600000,rate:{app:[{limit:100000,windowMs:60000}]},...extra});
const normal=c=>{
 if(c.path==='/oauth/token')return tokens();if(c.path==='/v1/user')return profile();if(c.path==='/v1/permissions')return new Response(null,{status:204});
 if(c.path==='/v1/workouts')return {workouts:c.query.get('page')==='1'?[workout(),workout({id:OTHER,workout_summary:null})]:[],total:2,page:Number(c.query.get('page')),per_page:Number(c.query.get('per_page')),order:'descending',sort:'starts'};
 if(c.path.endsWith('/workout_summary'))return summary();if(/^\/v1\/workouts\/\d+$/.test(c.path))return workout();
 if(c.path.endsWith('/plans')&&c.path.includes('/workouts/'))return [plan()];if(c.path==='/v1/plans')return [plan()];if(c.path==='/v1/plans/12')return plan();
 if(c.path==='/v1/routes')return [route()];if(c.path==='/v1/routes/14')return route();if(c.path==='/v1/power_zones')return [zone()];if(c.path==='/v1/power_zones/15')return zone();throw Error('Unexpected synthetic route');
};
async function setup(t,config={},handler,engineOptions={},storeOptions={}){
 const provider=createWahooProvider(options(config)),store=await createNodeCloudStore({path:':memory:',encryptionKey:randomBytes(32),...storeOptions}),clock={now:NOW},requests=[],events=[];
 const engine=createCloudEngine({providers:[provider],store,clock:()=>clock.now,random:()=>0,authorize({principalId,target}){if(target.ownerId!=='owner'||principalId!==undefined&&principalId!=='owner')throw Error('denied');},onEvent:e=>events.push(e),fetch:async(url,init)=>{
   const parsed=new URL(url);assert.equal(parsed.origin,'https://api.wahooligan.com');const call={path:parsed.pathname,query:parsed.searchParams,body:init.body?JSON.parse(init.body):{},headers:new Headers(init.headers),method:init.method};requests.push(call);
   const data=handler?await handler(call,()=>normal(call),clock):normal(call);return data instanceof Response?data:new Response(JSON.stringify(data).replaceAll('"'+USER+'"',USER).replaceAll('"'+WORKOUT+'"',WORKOUT).replaceAll('"'+SUMMARY+'"',SUMMARY),{headers:{'content-type':'application/json'}});
 },...engineOptions});
 t.after(async()=>{await engine.stop();await store.close();});
 const link=async(binding=target())=>{const flow=new URL((await engine.beginAuthorization({principalId:'owner',target:binding})).authorizationUrl);return engine.completeAuthorization({principalId:'owner',providerId:'wahoo',state:flow.searchParams.get('state'),code:'synthetic-code'});};
 return {provider,store,engine,clock,requests,events,link,async sync(metric){await engine.enqueue({...authorization,metric});return engine.runDue();},async read(metric){return (await engine.read({...authorization,metric})).records;}};
}
const is=code=>e=>e instanceof CloudError&&e.code===code;

test('Wahoo PKCE authorization confirms exact subject/scopes and sends JSON body secrets only',async t=>{
 const s=await setup(t),flow=new URL((await s.engine.beginAuthorization({principalId:'owner',target:target()})).authorizationUrl);assert.equal(flow.searchParams.get('code_challenge_method'),'S256');assert.equal(flow.searchParams.has('client_secret'),false);
 const account=await s.engine.completeAuthorization({principalId:'owner',providerId:'wahoo',state:flow.searchParams.get('state'),code:'synthetic-code'});assert.equal(account.providerUserId,USER);assert.equal(account.environment,'sandbox');
 assert.equal(s.requests[0].headers.get('content-type'),'application/json');assert.equal(s.requests[0].body.client_secret,undefined);assert.match(s.requests[0].body.code_verifier,/^[A-Za-z0-9._~-]{43,128}$/);
 await assert.rejects(s.engine.completeAuthorization({principalId:'owner',providerId:'wahoo',state:flow.searchParams.get('state'),code:'replay'}),is('forbidden'));
});
test('confidential mode explicitly excludes PKCE; PKCE requires independent stable host sealing key',async t=>{
 const s=await setup(t,{oauthMode:'confidential',clientSecret:'synthetic-client-secret',credentialBindingKey:undefined});const flow=new URL((await s.engine.beginAuthorization({principalId:'owner',target:target()})).authorizationUrl);assert.equal(flow.searchParams.has('code_challenge'),false);
 await s.engine.completeAuthorization({principalId:'owner',providerId:'wahoo',state:flow.searchParams.get('state'),code:'synthetic-code'});assert.equal(s.requests[0].body.client_secret,'synthetic-client-secret');assert.equal(s.requests[0].body.code_verifier,undefined);
 for(const config of [{credentialBindingKey:undefined},{credentialBindingKey:new Uint8Array(31)},{clientSecret:'accidentally-public'},{oauthMode:'confidential',clientSecret:undefined},{environment:'guessed'},{pageSize:51}])assert.throws(()=>createWahooProvider(options(config)),CloudError);
});
test('six data branches preserve native decimals, source flags, unknown fields, clocks and owner routing',async t=>{
 const s=await setup(t);await s.link();for(const metric of Object.keys(s.provider.metrics)){const jobs=await s.sync(metric);assert.ok(jobs.every(j=>j.code==='ok'),metric+JSON.stringify(jobs));}
 const workouts=await s.read('workouts'),summaries=await s.read('workout-summaries'),p=(await s.read('profile'))[0];assert.equal(workouts[0].id,WORKOUT);assert.equal(workouts[0].data.workout_summary.work_accum,'342450.00');assert.equal(workouts[0].observedTimeMs,Date.parse(workout().starts));assert.equal(workouts[0].source.ownerId,'owner');assert.equal(workouts[0].source.targetUserId,'participant');
 assert.equal(summaries.find(r=>r.id===WORKOUT).data.summary.edited,true);assert.equal(summaries.find(r=>r.id===OTHER).data.summary,null);assert.equal(summaries.find(r=>r.id===WORKOUT).revision,'2026-10-21T11:00:00Z');assert.equal(p.data.weight,'75.00');assert.equal((await s.read('routes'))[0].data.start_lat,0);assert.equal((await s.read('power-zones'))[0].data.critical_power,310);assert.equal((await s.read('plans'))[0].data.future,true);
 assert.equal(s.requests.filter(r=>r.path.endsWith('/workout_summary')).length,1);
});
test('scope subsets prevent ungranted routes; unknown/missing/server-expanded scopes and wrong identity fail',async t=>{
 const s=await setup(t,{scopes:['user_read']},c=>c.path==='/oauth/token'?tokens({scope:'user_read',refresh_token:undefined}):normal(c));await s.link();await assert.rejects(s.sync('workouts'),is('forbidden'));assert.equal((await s.sync('profile'))[0].code,'ok');
 for(const scope of [undefined,'workouts_read','user_read invented','user_read workouts_read']){const bad=await setup(t,{scopes:['user_read']},c=>c.path==='/oauth/token'?tokens({scope}):normal(c));await assert.rejects(bad.link(),CloudError);}
 const foreign=await setup(t);await assert.rejects(foreign.link({...target(),providerUserId:'4'}),is('forbidden'));
});
test('grant metadata seals access/refresh/expiry/scopes and persisted PKCE verifier against caller modification',async t=>{
 const s=await setup(t),account=await s.link(),c=await s.store.invoke('getCredential',{id:'account',generation:account.generation}),before=s.requests.length;
 for(const changed of [{...c,refreshToken:'forged'},{...c,expiresAtMs:c.expiresAtMs+1},{...c,scopes:['user_read']},{...c,providerData:{...c.providerData,meta:{...c.providerData.meta,verifier:'a'.repeat(43)}}}])await assert.rejects(s.provider.verify({credential:changed,target:target(),request:async()=>assert.fail(),nowMs:NOW,signal:new AbortController().signal,deferRequestsUntil:async()=>{}}),is('forbidden'));
 assert.equal(s.requests.length,before);
});
test('PKCE verifier survives refresh; new credentials are saved before identity call invalidates previous grant',async t=>{
 let firstVerifier;const s=await setup(t,{},c=>{
   if(c.path==='/oauth/token'){if(c.body.grant_type==='authorization_code')firstVerifier=c.body.code_verifier;else assert.equal(c.body.code_verifier,firstVerifier);return tokens({expires_in:60,access_token:c.body.grant_type==='refresh_token'?'synthetic-new-access':'synthetic-access',refresh_token:c.body.grant_type==='refresh_token'?'synthetic-new-refresh':'synthetic-refresh'});}return normal(c);
 });const account=await s.link();s.clock.now+=31000;assert.equal((await s.sync('profile'))[0].code,'ok');const saved=await s.store.invoke('getCredential',{id:'account',generation:account.generation});assert.equal(saved.refreshToken,'synthetic-new-refresh');assert.equal(saved.providerData.meta.verifier,firstVerifier);assert.equal(s.requests.at(-1).headers.get('authorization'),'Bearer synthetic-new-access');
});
test('post-rotation identity throttling resumes saved grant without refreshing twice',async t=>{
 let refreshed=false,gate=true;const s=await setup(t,{},c=>{
   if(c.path==='/oauth/token'){if(c.body.grant_type==='refresh_token')refreshed=true;return tokens({expires_in:refreshed?7200:60,access_token:refreshed?'synthetic-new-access':'synthetic-access',refresh_token:refreshed?'synthetic-new-refresh':'synthetic-refresh'});}
   if(c.path==='/v1/user'&&refreshed&&gate){gate=false;return new Response('{}',{status:429,headers:{'x-ratelimit-reset':'120'}});}return normal(c);
 });const account=await s.link();s.clock.now+=31000;assert.equal((await s.sync('profile'))[0].code,'rate-limited');const saved=await s.store.invoke('getCredential',{id:'account',generation:account.generation});assert.equal(saved.accessToken,'synthetic-new-access');assert.equal((await s.store.invoke('getAccount',{id:'account'})).verificationPending,true);
 s.clock.now+=120000;assert.equal((await s.engine.runDue())[0].code,'ok');assert.equal(s.requests.filter(r=>r.body.grant_type==='refresh_token').length,1);
});
test('expired grant without refresh token requires relinking; missing rotated token cannot fall back silently',async t=>{
 const a=await setup(t,{},c=>c.path==='/oauth/token'?tokens({refresh_token:undefined,expires_in:60}):normal(c));await a.link();a.clock.now+=31000;assert.equal((await a.sync('profile'))[0].code,'reauthorization-required');
 const b=await setup(t,{},c=>c.path==='/oauth/token'?tokens({expires_in:60,...(c.body.grant_type==='refresh_token'?{refresh_token:undefined}:{})}):normal(c));await b.link();b.clock.now+=31000;assert.equal((await b.sync('profile'))[0].code,'reauthorization-required');
});
test('workout paging is durable, recent cycles stop at configured head and full reconciliation revisits old edits',async t=>{
 const s=await setup(t,{},c=>c.path==='/v1/workouts'?{workouts:Number(c.query.get('page'))===1?[workout()]:[workout({id:OTHER})],total:2,page:Number(c.query.get('page')),per_page:1}:normal(c));await s.link();await s.sync('workouts');assert.deepEqual(s.requests.filter(r=>r.path==='/v1/workouts').map(r=>r.query.get('page')),['1','2']);
 s.clock.now+=60000;await s.sync('workouts');assert.deepEqual(s.requests.filter(r=>r.path==='/v1/workouts').map(r=>r.query.get('page')),['1','2','1']);
 s.clock.now+=3600000;await s.sync('workouts');assert.deepEqual(s.requests.filter(r=>r.path==='/v1/workouts').slice(-2).map(r=>r.query.get('page')),['1','2']);
});
test('summary work is bounded per job and unchanged recent revisions avoid redundant GETs',async t=>{
 const s=await setup(t,{},undefined,{maxRequestsPerJob:1});await s.link();assert.ok((await s.sync('workout-summaries')).every(j=>j.code==='ok'));assert.equal(s.requests.filter(r=>r.path.endsWith('/workout_summary')).length,1);
 s.clock.now+=60000;assert.ok((await s.sync('workout-summaries')).every(j=>j.code==='ok'));assert.equal(s.requests.filter(r=>r.path.endsWith('/workout_summary')).length,1);
 s.clock.now+=3600000;await s.sync('workout-summaries');assert.equal(s.requests.filter(r=>r.path.endsWith('/workout_summary')).length,2);
});
test('omitted nested summary triggers direct detail fetch; explicit pending null does not fabricate a result',async t=>{
 const s=await setup(t,{},c=>c.path==='/v1/workouts'?{workouts:[workout({workout_summary:undefined})],page:1,per_page:2,total:1}:normal(c));await s.link();await s.sync('workout-summaries');assert.equal((await s.read('workout-summaries'))[0].data.summary.id,SUMMARY);
});
test('a summary returning after a pending-null cycle cannot be hidden by the prior revision memo',async t=>{
 let pending=false;const s=await setup(t,{},c=>c.path==='/v1/workouts'?{workouts:[workout({workout_summary:pending?null:summary()})],page:1,per_page:2,total:1}:normal(c));await s.link();await s.sync('workout-summaries');pending=true;s.clock.now+=60000;await s.sync('workout-summaries');assert.equal((await s.read('workout-summaries'))[0].data.summary,null);
 pending=false;s.clock.now+=60000;await s.sync('workout-summaries');assert.equal(s.requests.filter(r=>r.path.endsWith('/workout_summary')).length,2);assert.equal((await s.read('workout-summaries'))[0].data.summary.id,SUMMARY);
});
test('explicitly deleted metadata retains upstream flag; absent snapshot rows never invent a deletion',async t=>{
 let rows=[plan({deleted:true})];const s=await setup(t,{},c=>c.path==='/v1/plans'?rows:normal(c));await s.link();await s.sync('plans');assert.equal((await s.read('plans'))[0].deleted,true);assert.equal((await s.read('plans'))[0].data.deleted,true);rows=[];s.clock.now+=60000;await s.sync('plans');assert.equal((await s.read('plans')).length,1);
});
test('failed summary fetch resumes its pending exact ID from durable cursor',async t=>{
 let fail=true;const s=await setup(t,{},c=>{if(c.path.endsWith('/workout_summary')&&fail){fail=false;return new Response('{}',{status:500});}return normal(c);});await s.link();const jobs=await s.sync('workout-summaries');assert.equal(jobs.at(-1).code,'transient');assert.equal(s.requests.filter(r=>r.path==='/v1/workouts').length,1);s.clock.now+=2000;await s.engine.runDue();assert.equal(s.requests.filter(r=>r.path==='/v1/workouts').length,1);assert.equal((await s.read('workout-summaries')).find(r=>r.id===WORKOUT).data.summary.id,SUMMARY);
});
test('foreign collection rows, mismatched summary parent, malformed page and repeating pages cannot commit',async t=>{
 for(const [metric,handler]of [['plans',c=>c.path==='/v1/plans'?[plan({user_id:'7'})]:normal(c)],['workout-summaries',c=>c.path.endsWith('/workout_summary')?summary({workout:{id:'7'}}):normal(c)],['workouts',c=>c.path==='/v1/workouts'?{workouts:[workout()],total:2,page:1,per_page:0}:normal(c)],['workouts',c=>c.path==='/v1/workouts'?{workouts:[workout()],total:3,page:Number(c.query.get('page')),per_page:1}:normal(c)]]){
   const s=await setup(t,{},handler);await s.link();const jobs=await s.sync(metric);assert.ok(jobs.some(j=>['forbidden','protocol','invalid-input'].includes(j.code)));
 }
});
test('cursor ownership/config binding rejects substitution and maximum scan budget fails visibly',async t=>{
 const s=await setup(t,{maxHistoryPages:1},c=>c.path==='/v1/workouts'?{workouts:[workout()],total:3,page:1,per_page:1}:normal(c));const account=await s.link();assert.equal((await s.sync('workouts')).at(-1).code,'capacity');
 const credential=await s.store.invoke('getCredential',{id:'account',generation:account.generation});await assert.rejects(s.provider.fetchPage({credential,target:target(),metric:'workouts',cursor:{v:1,tag:'forged',subject:USER},request:async()=>assert.fail(),nowMs:NOW,signal:new AbortController().signal,deferRequestsUntil:async()=>{}}),is('protocol'));
});
test('scope mode and sandbox/production quota budgets reflect documented tiers',()=>{
 const a=createWahooProvider(options({rate:undefined})),b=createWahooProvider(options({environment:'production',rate:undefined}));assert.deepEqual(a.rate.app.map(w=>w.limit),[25,100,250]);assert.deepEqual(b.rate.app.map(w=>w.limit),[200,1000,5000]);assert.equal(a.verifyWebhook,undefined);assert.equal(a.maxConcurrency,1);
});
test('successful exhausted triple headers defer all branches; missing reset avoids immediate polling',async t=>{
 let exhausted=false;const s=await setup(t,{},c=>exhausted&&c.path==='/v1/workouts'?new Response(JSON.stringify(normal(c)),{headers:{'x-ratelimit-remaining':'250,100,0','x-ratelimit-reset':'120'}}):normal(c));await s.link();exhausted=true;assert.equal((await s.sync('workouts'))[0].code,'ok');assert.equal((await s.sync('profile')).length,0);s.clock.now+=120000;assert.equal((await s.engine.runDue())[0].code,'ok');
 const missing=await setup(t,{},c=>c.path==='/v1/workouts'?new Response(JSON.stringify(normal(c)),{headers:{'x-ratelimit-remaining':'250,0,20','x-ratelimit-reset':'0'}}):normal(c));await missing.link();await missing.sync('workouts');assert.equal((await missing.sync('profile')).length,0);missing.clock.now+=3600000;assert.equal((await missing.engine.runDue()).length,0);
});
test('429 uses relative seconds and does not expose provider errors; 422 remains blocked',async t=>{
 const s=await setup(t,{},c=>c.path==='/v1/workouts'?new Response('sensitive-provider-text',{status:429,headers:{'x-ratelimit-reset':'300','retry-after':'2'}}):normal(c));await s.link();assert.equal((await s.sync('workouts'))[0].code,'rate-limited');s.clock.now+=60000;assert.equal((await s.engine.runDue()).length,0);assert.ok(s.events.every(e=>!JSON.stringify(e).includes('sensitive')));
 const unapproved=await setup(t,{},c=>c.path==='/v1/workouts'?new Response('{}',{status:422}):normal(c));await unapproved.link();assert.equal((await unapproved.sync('workouts'))[0].code,'provider-error');
});
test('explicit data client covers all eleven GET paths, external filters and exact IDs without file downloads',async()=>{
 const calls=[],c=createWahooDataClient({providerUserId:USER,accessToken:'synthetic-access',request:async input=>{const u=new URL(input.url),r={path:u.pathname,query:u.searchParams};calls.push(input);return {data:normal(r),headers:{}};}});
 await c.user();await c.workouts();await c.workout(WORKOUT);await c.workoutSummary(WORKOUT);await c.plans('host / plan+1');await c.plan('12');await c.plansForWorkout(WORKOUT);await c.routes('host / route+1');await c.route('14');await c.powerZones();await c.powerZone('15');
 assert.equal(calls.length,11);assert.equal(new URL(calls[4].url).searchParams.get('external_id'),'host / plan+1');for(const input of calls){assert.equal(input.numericMode,'lossless-integers');assert.equal(input.headers.authorization,'Bearer synthetic-access');assert.equal(new URL(input.url).origin,'https://api.wahooligan.com');}
 for(const fn of [()=>c.workout('../escape'),()=>c.workout(9007199254740992)])assert.throws(fn,CloudError);await assert.rejects(c.workouts({perPage:101}),CloudError);
});
test('remote deauthorization is explicit and uses no generic profile/workout modification endpoint',async()=>{
 const calls=[];await revokeWahooAccess({accessToken:'synthetic-access',request:async r=>{calls.push(r);return {data:null,headers:{}};}});assert.equal(calls[0].method,'DELETE');assert.equal(calls[0].url,'https://api.wahooligan.com/v1/permissions');assert.equal(calls[0].allowEmptyResponse,true);
});
const webhook=(extra={})=>new TextEncoder().encode(JSON.stringify({event_type:'workout_summary',webhook_token:'synthetic-shared-token',user:{id:USER},workout_summary:summary({workout:{id:WORKOUT}}),...extra}).replaceAll('"'+USER+'"',USER).replaceAll('"'+WORKOUT+'"',WORKOUT).replaceAll('"'+SUMMARY+'"',SUMMARY));
test('shared-token callback parsing yields bounded IDs only and never pretends to be a fresh signed event',async()=>{
 const hint=await parseWahooWebhookHint({body:webhook(),webhookToken:'synthetic-shared-token'});assert.equal(hint.providerUserId,USER);assert.equal(hint.workoutId,WORKOUT);assert.equal(hint.summaryId,SUMMARY);assert.equal(hint.authentication,'shared-token-no-signed-freshness');assert.equal(Object.keys(hint).some(k=>['data','raw','webhook_token'].includes(k)),false);
 const old=webhook({workout_summary:summary({updated_at:'2018-01-01T00:00:00Z',workout:{id:WORKOUT}})});assert.equal((await parseWahooWebhookHint({body:old,webhookToken:'synthetic-shared-token'})).authentication,'shared-token-no-signed-freshness');
 assert.equal((await parseWahooWebhookHint({body:webhook(),webhookToken:'synthetic-shared-token'})).id,hint.id);
});
test('callback wrong token, wrong event/owner, malformed UTF8/JSON and oversized data fail closed',async()=>{
 for(const body of [webhook({webhook_token:'forged'}),webhook({user:{id:'7'}}),webhook({event_type:'invented'}),new Uint8Array([255]),new TextEncoder().encode('{'),new Uint8Array(65537)])await assert.rejects(parseWahooWebhookHint({body,webhookToken:'synthetic-shared-token'}),CloudError);
});
test('ordinary generic webhook ingestion is disabled and callbacks do not inject provider health data',async t=>{
 const s=await setup(t);await s.link();await assert.rejects(s.engine.ingestWebhook('wahoo',{headers:{},body:webhook()}),CloudError);assert.equal((await s.read('workouts')).length,0);
});
test('explicit file download requires host approval/exact origin, forwards no bearer and copies bytes',async()=>{
 const original=new Uint8Array([14,0,16,32]),calls=[];const files=createWahooFileClient({allowedOrigins:['https://cdn.wahooligan.com'],authorizeFile:r=>calls.push({authorize:r}),requestBytes:async r=>{calls.push(r);return {bytes:original,contentType:'application/vnd.ant.fit'};}});
 for(const kind of ['activity-fit','route-fit','plan-json']){const data=await files.download(summary(),kind);assert.notEqual(data.bytes,original);data.bytes[0]=99;assert.equal(original[0],14);}
 assert.equal(calls.filter(r=>r.url).length,3);assert.equal(calls.some(r=>r.headers),false);assert.match(calls[1].url,/signature=synthetic/);
 for(const url of ['https://evil.example/file.fit','http://cdn.wahooligan.com/file.fit','https://user:pass@cdn.wahooligan.com/file.fit','https://cdn.wahooligan.com/file.fit#bad'])await assert.rejects(files.download({file:{url}},'activity-fit'),is('forbidden'));
});
test('file hook enforces returned byte budget and honors denial before download',async()=>{
 let called=false;const denied=createWahooFileClient({allowedOrigins:['https://cdn.wahooligan.com'],authorizeFile:()=>{throw new CloudError('forbidden');},requestBytes:async()=>{called=true;return {bytes:new Uint8Array(),contentType:'x'};}});await assert.rejects(denied.download(summary(),'activity-fit'),is('forbidden'));assert.equal(called,false);
 const large=createWahooFileClient({allowedOrigins:['https://cdn.wahooligan.com'],maxResponseBytes:8,authorizeFile:()=>{},requestBytes:async()=>({bytes:new Uint8Array(9),contentType:'x'})});await assert.rejects(large.download(summary(),'activity-fit'),is('capacity'));
});
test('plan JSON reader preserves targets, repeated intervals, controls and future fields without expanding or executing them',()=>{
 const raw={header:{name:'Synthetic plan',version:'1.0.0',ftp:250,unknown:0},intervals:[{exit_trigger_type:'repeat',exit_trigger_value:1000000000,intervals:[{exit_trigger_type:'time',exit_trigger_value:60,targets:[{type:'ftp',low:0.7,high:0.8}],controls:[{type:'grade',value:0.02}],future_flag:null}]}]};
 assert.deepEqual(readWahooPlan(new TextEncoder().encode(JSON.stringify(raw))),raw);assert.throws(()=>readWahooPlan(new Uint8Array([255])),CloudError);assert.throws(()=>readWahooPlan(new TextEncoder().encode('{"header":{"version":"invalid"},"intervals":[]}')),CloudError);
 let nested={};for(let i=0;i<35;i++)nested={nested};assert.throws(()=>readWahooPlan(new TextEncoder().encode(JSON.stringify({header:{version:'2.0.0'},intervals:[],nested}))),is('capacity'));
});
test('account purge removes live data/credentials/jobs/cursors and pending grants without touching a second account',async t=>{
 const s=await setup(t);const account=await s.link();await s.sync('profile');await s.sync('workouts');await s.engine.beginAuthorization({principalId:'owner',target:target()});await s.link(target('other-account'));await s.engine.enqueue({principalId:'owner',accountId:'other-account',metric:'profile'});await s.engine.runDue();
 const result=await s.engine.purgeAccount(authorization);assert.equal(result.records,3);assert.equal(result.oauthTransactions,1);assert.equal(await s.store.invoke('getCredential',{id:'account',generation:account.generation}),null);assert.equal(await s.store.invoke('getAccount',{id:'account'}),null);assert.equal((await s.store.invoke('read',{accountId:'account',metric:'workouts',after:0,limit:100})).records.length,0);assert.equal((await s.store.invoke('stats',{})).accounts,1);assert.equal((await s.engine.read({principalId:'owner',accountId:'other-account',metric:'profile'})).records.length,1);
});
test('account purge checks host authorization and generation, and restores encrypted record capacity',async t=>{
 const s=await setup(t,{},undefined,{}, {maxRecords:1});const account=await s.link();await s.sync('profile');await assert.rejects(s.engine.purgeAccount({principalId:'stranger',accountId:'account'}),is('forbidden'));await assert.rejects(s.store.invoke('purgeAccount',{id:'account',generation:'stale'}),is('stale'));await s.engine.purgeAccount(authorization);
 await s.link(target('new-account'));await s.engine.enqueue({principalId:'owner',accountId:'new-account',metric:'profile'});assert.equal((await s.engine.runDue())[0].code,'ok');assert.equal((await s.store.invoke('stats',{})).records,1);
 const denied=await setup(t,{},undefined,{authorize({action}){if(action==='purge')throw Error('purge denied');}});await denied.link();await denied.engine.disconnect(authorization);await assert.rejects(denied.engine.purgeAccount(authorization),is('forbidden'));assert.equal((await denied.store.invoke('stats',{})).accounts,1);
});
test('purge fences a running data fetch before it can recreate removed account records',async t=>{
 let release,entered;const ready=new Promise(r=>entered=r),wait=new Promise(r=>release=r);let block=false;
 const s=await setup(t,{},async c=>{if(c.path==='/v1/user'&&block){entered();await wait;}return normal(c);});await s.link();block=true;await s.engine.enqueue({...authorization,metric:'profile'});const running=s.engine.runDue();await ready;await s.engine.purgeAccount(authorization);release();await running;assert.equal((await s.store.invoke('stats',{})).records,0);assert.equal((await s.store.invoke('stats',{})).accounts,0);
});
