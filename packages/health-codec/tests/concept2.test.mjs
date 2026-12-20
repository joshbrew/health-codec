import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {createCloudEngine,CloudError} from 'health-codec/cloud';
import {createNodeCloudStore} from 'health-codec/cloud/node';
import {createConcept2Provider,createConcept2DataClient,createConcept2PublicClient,createConcept2FileClient,parseConcept2WebhookHint,concept2ReadScopes,concept2MachineTypes} from 'health-codec/cloud/concept2';
const NOW=Date.UTC(2026,9,21,12),USER='9007199254740993',RESULT='9007199254740997',OTHER='42',auth={principalId:'owner',accountId:'account'};
const target=(name='account',environment='sandbox')=>({id:name,providerId:'concept2',environment,ownerId:'owner',targetUserId:'participant',providerUserId:USER});
const row=(extra={})=>({id:RESULT,user_id:USER,date:'2026-10-21 13:15:41',timezone:'Europe/London',date_utc:'2026-10-21 12:15:41',distance:5000,time:12000,time_formatted:'20:00.0',type:'rower',workout_type:'FixedDistanceInterval',source:'ErgData',weight_class:'L',verified:true,ranked:false,comments:'Synthetic workout',privacy:'private',stroke_rate:30,stroke_count:600,heart_rate:{min:'0',max:'170',average:'140',ending:'150',recovery:'70'},drag_factor:115,rest_time:600,rest_distance:100,calories_total:300,wattminutes_total:4500,workout:{intervals:[{time:6000,distance:2500,rest_time:300,rest_distance:50,heart_rate:{ending:150,rest:70},targets:{pace:1200}}]},metadata:{data:{serial_number:'00901',pm_version:5,firmware_version:707,hr_type:'BT',other:'synthetic'}},unknown_future:{quality:null},...extra});
const strokes={data:[{t:0,d:0,p:0,spm:0,hr:0,future:null},{t:23,d:155,p:971,spm:35,hr:156},{t:0,d:0,p:971,spm:30,hr:140}],futureEnvelope:{retained:true}};
const tokens=(extra={})=>({access_token:'synthetic-access',token_type:'Bearer',expires_in:604800,refresh_token:'synthetic-refresh',future:{retained:true},...extra});
const profile={data:{id:USER,username:'Synthetic user',dob:'1980-01-01',email:'synthetic@example.invalid',country:'GBR',age_restricted:false,email_permission:false,max_heart_rate:null,logbook_privacy:'private'}};
const page=(rows=[row()],number=2,current=1,total=rows.length)=>({data:rows,meta:{pagination:{total,count:rows.length,per_page:number,current_page:current,total_pages:Math.max(1,Math.ceil(total/number)),links:{next:'http://evil.example/never-follow'}}},futureEnvelope:'retained'});
const options=(extra={})=>({environment:'sandbox',authentication:{kind:'oauth2',clientId:'synthetic-client',clientSecret:'synthetic-secret',redirectUri:'https://host.example/concept2'},pageSize:2,minimumSyncIntervalMs:60000,fullReconciliationMs:3600000,rate:{app:[{limit:100000,windowMs:60000}]},...extra});
function normal(c){
 if(c.path==='/oauth/access_token')return tokens();if(c.path==='/api/users/me')return profile;
 if(c.path==='/api/users/me/results')return page([row()],Number(c.query.get('number')),Number(c.query.get('page')));
 if(c.path.endsWith('/strokes'))return strokes;if(/^\/api\/users\/me\/results\/\d+$/.test(c.path))return {data:row({id:c.path.split('/').at(-1)})};
 throw Error('Unexpected synthetic route');
}
async function setup(t,config={},handler,engineOptions={},storeOptions={}){
 const provider=createConcept2Provider(options(config)),store=await createNodeCloudStore({path:':memory:',encryptionKey:randomBytes(32),...storeOptions}),clock={now:NOW},requests=[],events=[];
 const engine=createCloudEngine({providers:[provider],store,clock:()=>clock.now,random:()=>0,authorize({principalId,target}){if(target.ownerId!=='owner'||principalId!==undefined&&principalId!=='owner')throw Error('denied');},onEvent:e=>events.push(e),fetch:async(url,init)=>{
  const u=new URL(url);assert.equal(u.origin,config.environment==='production'?'https://log.concept2.com':'https://log-dev.concept2.com');const call={path:u.pathname,query:u.searchParams,params:new URLSearchParams(init.body),headers:new Headers(init.headers),method:init.method};requests.push(call);
  const data=handler?await handler(call,()=>normal(call),clock):normal(call);return data instanceof Response?data:new Response(JSON.stringify(data).replaceAll('"'+USER+'"',USER).replaceAll('"'+RESULT+'"',RESULT),{headers:{'content-type':'application/json'}});
 },...engineOptions});
 t.after(async()=>{await engine.stop();await store.close();});
 async function link(binding=target('account',config.environment??'sandbox')){
  if(config.authentication?.kind==='personal-token')return engine.link({principalId:'owner',target:binding,credential:{kind:'personal-token',accessToken:'synthetic-personal',scopes:config.scopes??concept2ReadScopes}});
  const flow=new URL((await engine.beginAuthorization({principalId:'owner',target:binding})).authorizationUrl);return engine.completeAuthorization({principalId:'owner',providerId:'concept2',state:flow.searchParams.get('state'),code:'synthetic-code'});
 }
 return {provider,store,engine,requests,clock,events,link,async sync(metric){await engine.enqueue({...auth,metric});return engine.runDue();},async read(metric){return (await engine.read({...auth,metric})).records;},async object(metric,id=RESULT){await engine.enqueueObject({...auth,metric,objectId:id});return engine.runDue();}};
}
const is=code=>e=>e instanceof CloudError&&e.code===code;
test('OAuth always sends explicit comma read scopes and S256/state; scope-less documented token is endpoint-probed',async t=>{
 const s=await setup(t);const flow=new URL((await s.engine.beginAuthorization({principalId:'owner',target:target()})).authorizationUrl);assert.equal(flow.searchParams.get('scope'),'results:read,user:read');assert.equal(flow.searchParams.get('code_challenge_method'),'S256');
 const account=await s.engine.completeAuthorization({principalId:'owner',providerId:'concept2',state:flow.searchParams.get('state'),code:'synthetic-code'});assert.equal(account.providerUserId,USER);assert.equal(s.requests.length,3);assert.equal(s.requests[0].params.get('scope'),'results:read,user:read');assert.equal(s.requests[0].params.get('client_secret'),'synthetic-secret');assert.ok(s.requests[0].params.get('code_verifier'));assert.equal(s.requests[2].query.get('number'),'1');
 await assert.rejects(s.engine.completeAuthorization({principalId:'owner',providerId:'concept2',state:flow.searchParams.get('state'),code:'replay'}),is('forbidden'));
});
test('personal token mode verifies subject and read capabilities without inventing an API-key or refresh grant',async t=>{
 const s=await setup(t,{authentication:{kind:'personal-token'}});assert.equal(s.provider.oauth,undefined);assert.equal(s.provider.refresh,undefined);const account=await s.link();assert.equal(account.providerUserId,USER);assert.equal(s.requests.length,2);assert.equal(s.requests[0].headers.get('authorization'),'Bearer synthetic-personal');
});
test('four polling branches retain exact IDs, all units/metadata, raw zero values and interval resets',async t=>{
 const s=await setup(t);await s.link();for(const metric of Object.keys(s.provider.metrics))assert.ok((await s.sync(metric)).every(j=>j.code==='ok'),metric);
 const result=(await s.read('results'))[0],detail=(await s.read('result-details'))[0],stroke=(await s.read('strokes'))[0];assert.equal(result.id,RESULT);assert.equal(result.data.time,12000);assert.equal(result.data.date,'2026-10-21 13:15:41');assert.equal(result.observedTimeMs,Date.UTC(2026,9,21,12,15,41));assert.equal(result.source.targetUserId,'participant');assert.equal(result.source.providerUserId,USER);
 assert.equal(detail.data.metadata.data.serial_number,'00901');assert.equal(detail.data.unknown_future.quality,null);assert.deepEqual(stroke.data.response.data.map(s=>s.t),[0,23,0]);assert.equal(stroke.data.response.data[0].hr,0);assert.equal(stroke.data.availability,'available');assert.equal(stroke.data.response.futureEnvelope.retained,true);
 assert.ok(s.requests.every(c=>c.path.startsWith('/oauth/')||c.headers.get('accept')==='application/vnd.c2logbook.v1+json'));assert.equal(s.requests.find(c=>c.path.endsWith(RESULT)).query.get('include'),'metadata,user');
});
test('ambiguous local workout end without date_utc never becomes a guessed timestamp',async t=>{
 const s=await setup(t,{},c=>c.path==='/api/users/me/results'?page([row({date_utc:null,timezone:null})],Number(c.query.get('number'))):normal(c));await s.link();await s.sync('results');assert.equal((await s.read('results'))[0].observedTimeMs,undefined);
});
test('token confirmed scope reduction blocks data, and scope-less grant still requires actual read probe success',async t=>{
 const narrow=await setup(t,{},c=>c.path==='/oauth/access_token'?tokens({scope:'user:read'}):normal(c));await narrow.link();await assert.rejects(narrow.sync('results'),is('forbidden'));assert.equal(narrow.requests.length,2);
 const denied=await setup(t,{},c=>c.path==='/api/users/me/results'?new Response('{}',{status:403}):normal(c));await assert.rejects(denied.link(),is('forbidden'));
});
test('write/unknown scopes and wrong profile/result subjects cannot be linked or committed',async t=>{
 for(const scope of ['user:read,results:write','user:read,invented','results:read']){const s=await setup(t,{},c=>c.path==='/oauth/access_token'?tokens({scope}):normal(c));await assert.rejects(s.link(),CloudError);}
 const wrong=await setup(t);await assert.rejects(wrong.link({...target(),providerUserId:'7'}),is('forbidden'));
 let foreign=false;const s=await setup(t,{},c=>c.path==='/api/users/me/results'?page([row({user_id:foreign?'7':USER})],Number(c.query.get('number'))):normal(c));await s.link();foreign=true;assert.equal((await s.sync('results'))[0].code,'forbidden');assert.equal((await s.read('results')).length,0);
});
test('host sealed OAuth credentials bind tokens, expiry, scope ceiling, environment and metadata',async t=>{
 const s=await setup(t),account=await s.link(),c=await s.store.invoke('getCredential',{id:'account',generation:account.generation});
 for(const forged of [{...c,refreshToken:'forged'},{...c,expiresAtMs:c.expiresAtMs+1},{...c,scopes:['user:read']},{...c,providerData:{...c.providerData,meta:{scopeSource:'forged'}}}])await assert.rejects(s.provider.verify({credential:forged,target:target(),nowMs:NOW,signal:new AbortController().signal,request:async()=>assert.fail(),deferRequestsUntil:async()=>{}}),is('forbidden'));
});
test('refresh resends original narrow read scope and durably persists rotation before identity/probe calls',async t=>{
 const s=await setup(t,{},c=>c.path==='/oauth/access_token'?tokens({expires_in:c.params.get('grant_type')==='refresh_token'?604800:60,access_token:c.params.get('grant_type')==='refresh_token'?'synthetic-new':'synthetic-access',refresh_token:c.params.get('grant_type')==='refresh_token'?'synthetic-new-refresh':'synthetic-refresh'}):normal(c));const account=await s.link();s.clock.now+=31000;assert.equal((await s.sync('profile'))[0].code,'ok');
 const refresh=s.requests.filter(c=>c.path==='/oauth/access_token')[1];assert.equal(refresh.params.get('scope'),'results:read,user:read');assert.equal(refresh.params.get('refresh_token'),'synthetic-refresh');assert.equal((await s.store.invoke('getCredential',{id:'account',generation:account.generation})).refreshToken,'synthetic-new-refresh');
});
test('rotation followed by verification429 resumes saved new grant without a second refresh',async t=>{
 let rotated=false,once=true;const s=await setup(t,{},c=>{if(c.path==='/oauth/access_token'){if(c.params.get('grant_type')==='refresh_token')rotated=true;return tokens({expires_in:rotated?604800:60,access_token:rotated?'synthetic-new':'synthetic-access'});}if(rotated&&once&&c.path==='/api/users/me'){once=false;return new Response('{}',{status:429,headers:{'retry-after':'120'}});}return normal(c);});const account=await s.link();s.clock.now+=31000;assert.equal((await s.sync('profile'))[0].code,'rate-limited');assert.equal((await s.store.invoke('getCredential',{id:'account',generation:account.generation})).accessToken,'synthetic-new');s.clock.now+=120000;assert.equal((await s.engine.runDue())[0].code,'ok');assert.equal(s.requests.filter(c=>c.params.get('grant_type')==='refresh_token').length,1);
});
test('missing refresh result, wrong bearer type and invalid lifetime fail rather than downgrade',async t=>{
 for(const bad of [{refresh_token:undefined},{token_type:'Basic'},{expires_in:'604800'}]){const s=await setup(t,{},c=>c.path==='/oauth/access_token'?tokens(bad):normal(c));await assert.rejects(s.link(),CloudError);}
});
test('initial history and stable incremental watermark use GMT updated_after; full reconciliation removes that filter',async t=>{
 const s=await setup(t,{historyStart:'2020-01-01'});await s.link();await s.sync('results');s.clock.now+=60000;await s.sync('results');const call=s.requests.filter(c=>c.path==='/api/users/me/results'&&c.query.get('number')==='2').at(-1);assert.equal(call.query.get('from'),'2020-01-01');assert.equal(call.query.get('updated_after'),'2026-10-21 11:55:00');s.clock.now+=3600000;await s.sync('results');assert.equal(s.requests.at(-1).query.has('updated_after'),false);
});
test('numeric pagination ignores next URLs and separately schedules exact detail IDs within the request budget',async t=>{
 const s=await setup(t,{},c=>c.path==='/api/users/me/results'&&c.query.get('number')==='2'?page([row({id:c.query.get('page')==='1'?RESULT:OTHER})],1,Number(c.query.get('page')),2):normal(c),{maxRequestsPerJob:3});await s.link();assert.ok((await s.sync('result-details')).every(j=>j.code==='ok'));assert.deepEqual(s.requests.filter(c=>c.path==='/api/users/me/results'&&c.query.get('number')==='2').map(c=>c.query.get('page')),['1','2']);assert.equal((await s.read('result-details')).length,2);
});
test('detail failure retries its saved pending object without repeating collection discovery',async t=>{
 let once=true;const s=await setup(t,{},c=>{if(c.path.endsWith(RESULT)&&once){once=false;return new Response('{}',{status:500});}return normal(c);});await s.link();assert.equal((await s.sync('result-details')).at(-1).code,'transient');s.clock.now+=2000;assert.equal((await s.engine.runDue())[0].code,'ok');assert.equal(s.requests.filter(c=>c.path==='/api/users/me/results'&&c.query.get('number')==='2').length,1);
});
test('repeated pages, wrong page metadata and configured scan cap fail visibly',async t=>{
 for(const [config,handler,expected]of [[{},c=>c.path==='/api/users/me/results'&&c.query.get('number')==='2'?page([row()],1,Number(c.query.get('page')),3):normal(c),'protocol'],[{},c=>c.path==='/api/users/me/results'&&c.query.get('number')==='2'?page([row()],2,9,10):normal(c),'invalid-input'],[{maxHistoryPages:1},c=>c.path==='/api/users/me/results'&&c.query.get('number')==='2'?page([row()],1,1,3):normal(c),'capacity']]){const s=await setup(t,config,handler);await s.link();const jobs=await s.sync('results');assert.ok(jobs.some(j=>j.code===expected||expected==='invalid-input'&&j.code==='protocol'));}
});
test('targeted host reconciliation fetches exactly one authenticated object without history scanning',async t=>{
 const s=await setup(t);await s.link();const before=s.requests.length;assert.equal((await s.object('results'))[0].code,'ok');assert.equal(s.requests.length-before,1);assert.equal(s.requests.at(-1).path,'/api/users/me/results/'+RESULT);assert.equal((await s.read('results'))[0].id,RESULT);
});
test('targeted deletion uses upstream404, and a stale callback cannot remove a still-current result',async t=>{
 let gone=false;const s=await setup(t,{},c=>gone&&c.path.endsWith(RESULT)?new Response('{}',{status:404}):normal(c));await s.link();await s.object('results');assert.equal((await s.read('results'))[0].deleted,undefined);gone=true;await s.object('results');assert.equal((await s.read('results'))[0].deleted,true);assert.equal((await s.read('results'))[0].data,undefined);
});
test('missing stroke data has separate availability; parent404 alone confirms a removed result',async t=>{
 let parentGone=false;const s=await setup(t,{},c=>c.path.endsWith('/strokes')||parentGone&&c.path.endsWith(RESULT)?new Response('{}',{status:404}):normal(c));await s.link();assert.equal((await s.object('strokes'))[0].code,'ok');assert.equal((await s.read('strokes'))[0].data.availability,'unavailable');assert.equal((await s.read('strokes'))[0].deleted,undefined);parentGone=true;await s.object('strokes');assert.equal((await s.read('strokes'))[0].deleted,true);
});
test('targeted reconciliation preserves the history watermark/cursor and coalesces duplicate pending IDs',async t=>{
 const s=await setup(t);await s.link();await s.sync('results');s.clock.now+=60000;await s.engine.enqueueObject({...auth,metric:'results',objectId:OTHER});await s.engine.enqueueObject({...auth,metric:'results',objectId:OTHER});const before=s.requests.length;await s.engine.runDue();assert.equal(s.requests.length-before,1);await s.sync('results');assert.equal(s.requests.at(-1).query.get('updated_after'),'2026-10-21 11:55:00');
});
test('in-flight target response is fenced when another recheck for that object arrives',async t=>{
 let release,entered;const wait=new Promise(r=>release=r),ready=new Promise(r=>entered=r);let once=true,gone=false;
 const s=await setup(t,{},async c=>{if(c.path.endsWith(RESULT)){if(once){once=false;entered();await wait;return {data:row()};}if(gone)return new Response('{}',{status:404});}return normal(c);});await s.link();await s.engine.enqueueObject({...auth,metric:'results',objectId:RESULT});const running=s.engine.runDue({maxJobs:1});await ready;gone=true;await s.engine.enqueueObject({...auth,metric:'results',objectId:RESULT});release();await running;assert.equal((await s.read('results')).length,0);await s.engine.runDue();assert.equal((await s.read('results'))[0].deleted,true);
});
test('object queue enforces host policy, granted metric, explicit provider opt-in and pending capacity',async t=>{
 const s=await setup(t,{},undefined,{}, {maxJobs:1});await s.link();await assert.rejects(s.engine.enqueueObject({...auth,principalId:'stranger',metric:'results',objectId:RESULT}),is('forbidden'));await assert.rejects(s.engine.enqueueObject({...auth,metric:'profile',objectId:USER}),is('forbidden'));await s.engine.enqueueObject({...auth,metric:'results',objectId:RESULT});await assert.rejects(s.engine.enqueueObject({...auth,metric:'results',objectId:OTHER}),is('capacity'));await s.engine.disconnect(auth);await assert.rejects(s.engine.enqueueObject({...auth,metric:'results',objectId:OTHER}),is('forbidden'));
});
test('targeted403 is blocked, never converted into deletion or weaker scope',async t=>{
 const s=await setup(t,{},c=>c.path.endsWith(RESULT)?new Response('{}',{status:403}):normal(c));await s.link();assert.equal((await s.object('results'))[0].code,'forbidden');assert.equal((await s.read('results')).length,0);
});
test('unverified callbacks parse exact IDs only; deletion has no assumed owner or authority',()=>{
 const encode=x=>new TextEncoder().encode(JSON.stringify(x).replaceAll('"'+USER+'"',USER).replaceAll('"'+RESULT+'"',RESULT));
 for(const type of ['result-added','result-updated']){const hint=parseConcept2WebhookHint(encode({data:{type,result:row()}}));assert.equal(hint.claimedProviderUserId,USER);assert.equal(hint.resultId,RESULT);assert.equal(hint.authoritative,false);assert.equal(hint.authentication,'none-documented');assert.equal(hint.result,undefined);}
 const hint=parseConcept2WebhookHint(encode({data:{type:'result-deleted',result_id:RESULT}}));assert.equal(hint.claimedProviderUserId,undefined);assert.equal(hint.authoritative,false);assert.throws(()=>parseConcept2WebhookHint(encode({data:{type:'guessed'}})),CloudError);assert.throws(()=>parseConcept2WebhookHint(new Uint8Array(65537)),CloudError);
});
test('generic trusted webhook ingress stays disabled; no callback payload enters the store',async t=>{
 const s=await setup(t);await s.link();await assert.rejects(s.engine.ingestWebhook('concept2',{headers:{},body:new TextEncoder().encode('{"data":{"type":"result-deleted","result_id":42}}')}),CloudError);assert.equal((await s.read('results')).length,0);
});
test('private data client supports every documented filter/include, metadata header and exact own path',async()=>{
 const calls=[],client=createConcept2DataClient({environment:'production',accessToken:'synthetic-access',providerUserId:USER,metadataHeaders:{'X-PM-Version':'5','X-Other':'Synthetic fixture'},request:async r=>{calls.push(r);const u=new URL(r.url);return {data:normal({path:u.pathname,query:u.searchParams}),headers:{}};}});
 await client.user();await client.results({number:250,page:2,from:'2020-01-01',to:'2026-10-21 12:00:00',updatedAfter:'2026-10-01 00:00:00',type:'bike'});await client.result(RESULT,['strokes','metadata','user']);await client.strokes(RESULT);
 assert.equal(calls.length,4);assert.equal(new URL(calls[1].url).searchParams.get('updated_after'),'2026-10-01 00:00:00');assert.equal(calls[0].headers['X-PM-Version'],'5');assert.equal(calls[0].numericMode,'lossless-integers');assert.ok(calls.every(r=>r.url.startsWith('https://log.concept2.com/api/users/me')));
});
test('input validation rejects paths/unsafe IDs/calendar rollover/reversed ranges/unknown includes and spoofed metadata',async()=>{
 const c=createConcept2DataClient({environment:'sandbox',accessToken:'synthetic',request:async()=>assert.fail()});
 for(const fn of [()=>c.results({number:251}),()=>c.results({from:'2026-02-30'}),()=>c.results({from:'2026-10-21',to:'2026-10-01'}),()=>c.results({type:'guessed'}),()=>c.result('../escape'),()=>c.result(9007199254740992),()=>c.result(RESULT,['guessed'])])await assert.rejects(fn(),CloudError);
 assert.throws(()=>createConcept2DataClient({environment:'sandbox',accessToken:'synthetic',metadataHeaders:{Authorization:'spoofed'},request:async()=>assert.fail()}),CloudError);
});
test('all six public catalogs keep raw envelopes, send no credentials and tolerate live empty-root mismatch',async()=>{
 const calls=[],c=createConcept2PublicClient({request:async r=>{calls.push(r);return {data:r.url.includes('/current?')?{}:{data:[{key:'synthetic',unknown:true}],meta:{pagination:{per_page:20}}},headers:{}};}});
 for(const invoke of [()=>c.all({number:1}),()=>c.current(),()=>c.upcoming(60),()=>c.recent(30),()=>c.season(2026),()=>c.events(2026)]){const r=await invoke();assert.ok(Array.isArray(r.data));assert.ok(r.raw);}
 assert.equal(calls.length,6);assert.ok(calls.every(r=>!r.headers.authorization));assert.equal(new URL(calls[0].url).searchParams.get('number'),'1');assert.equal((await c.all()).raw.meta.pagination.per_page,20);
 const empty=createConcept2PublicClient({request:async()=>({data:[],headers:{}})});assert.deepEqual(await empty.current(),{data:[],raw:[]});
});
test('explicit CSV/FIT/TCX exports prove parent ownership and copy bounded returned bytes without following links',async()=>{
 const calls=[],original=new Uint8Array([14,0,16,32]);const client=createConcept2FileClient({environment:'sandbox',accessToken:'synthetic-access',providerUserId:USER,request:async r=>{calls.push(r);return {data:{data:row()},headers:{}};},requestBytes:async r=>{calls.push(r);return {bytes:original,contentType:'application/octet-stream'};}});
 for(const format of ['csv','fit','tcx']){const file=await client.download(RESULT,format);assert.notEqual(file.bytes,original);file.bytes[0]=99;assert.equal(original[0],14);assert.equal(file.format,format);}
 assert.equal(calls.length,6);assert.ok(calls.every(c=>c.url.startsWith('https://log-dev.concept2.com/api/users/me/results/'+RESULT)));assert.equal(calls[1].headers.authorization,'Bearer synthetic-access');assert.equal(calls[1].maxResponseBytes,8388608);
});
test('export cannot fetch after foreign owner, oversized hook output or invalid format',async()=>{
 let bytes=false;const client=createConcept2FileClient({environment:'production',accessToken:'synthetic',providerUserId:USER,request:async()=>({data:{data:row({user_id:'7'})},headers:{}}),requestBytes:async()=>{bytes=true;return {bytes:new Uint8Array(),contentType:'x'};}});await assert.rejects(client.download(RESULT,'fit'),is('forbidden'));assert.equal(bytes,false);await assert.rejects(client.download(RESULT,'zip'),is('invalid-input'));
 const large=createConcept2FileClient({environment:'production',accessToken:'synthetic',maxResponseBytes:8,request:async()=>({data:{data:row()},headers:{}}),requestBytes:async()=>({bytes:new Uint8Array(9),contentType:'x'})});await assert.rejects(large.download(RESULT,'tcx'),is('capacity'));
});
test('development and production origins are separate and unknown environment/configuration cannot be used',async t=>{
 const s=await setup(t,{environment:'production',authentication:{kind:'personal-token'}});await s.link();assert.equal(s.provider.origins[0],'https://log.concept2.com');assert.equal(concept2MachineTypes.length,10);
 for(const config of [{environment:'guessed'},{scopes:['results:read']},{pageSize:101},{historyStart:'2026-99-99'}])assert.throws(()=>createConcept2Provider(options(config)),CloudError);
});
test('429 Retry-After gates all work and no published fixed vendor quota is invented',async t=>{
 let limit=false;const s=await setup(t,{},c=>limit&&c.path==='/api/users/me/results'?new Response('sensitive error',{status:429,headers:{'retry-after':'120'}}):normal(c));await s.link();limit=true;assert.equal((await s.sync('results'))[0].code,'rate-limited');s.clock.now+=60000;assert.equal((await s.engine.runDue()).length,0);assert.ok(s.events.every(e=>!JSON.stringify(e).includes('sensitive')));assert.equal(createConcept2Provider(options({rate:undefined})).rate.app[0].limit,60);
});
test('purging account removes manual object work and prevents in-flight target data from returning',async t=>{
 let release,entered;const wait=new Promise(r=>release=r),ready=new Promise(r=>entered=r);const s=await setup(t,{},async c=>{if(c.path.endsWith(RESULT)){entered();await wait;}return normal(c);});await s.link();await s.engine.enqueueObject({...auth,metric:'results',objectId:RESULT});const running=s.engine.runDue({maxJobs:1});await ready;await s.engine.purgeAccount(auth);release();await running;assert.equal((await s.store.invoke('stats',{})).records,0);assert.equal((await s.store.invoke('stats',{})).jobs,0);
});
test('large stroke responses fail the shared JSON node bound visibly instead of clipping samples',async t=>{
 const s=await setup(t,{},c=>c.path.endsWith('/strokes')?{data:Array.from({length:12000},(_,i)=>({t:i,d:i,p:1000,spm:30,hr:140}))}:normal(c));await s.link();assert.equal((await s.object('strokes'))[0].code,'protocol');assert.equal((await s.read('strokes')).length,0);
});
