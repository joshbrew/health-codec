import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac, randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createCloudEngine, CloudError } from 'health-codec/cloud';
import { createNodeCloudStore } from 'health-codec/cloud/node';
import { createPolarAccessLinkProvider, createPolarAccessLinkClient, createPolarAccessLinkAdministration, verifyPolarAccessLinkWebhook, polarAccessLinkScope, polarAccessLinkMetrics, polarWebhookEvents } from 'health-codec/cloud/polar';
const NOW=Date.UTC(2026,9,21,12), USER='9007199254740997', SECRET='synthetic-client-secret', SIGNING='synthetic-signing-key', DATE='2026-10-21';
const target=(id='polar-account')=>({id,providerId:'polar-accesslink',ownerId:'owner',targetUserId:'participant',environment:'production'}), auth={principalId:'owner',accountId:'polar-account'};
const options=extra=>({clientId:'fixture-client',clientSecret:SECRET,redirectUri:'https://host.example/callback',historyStartDate:DATE,minimumSyncIntervalMs:1000,webhookSigningSecret:SIGNING,rate:{app:[{limit:10000,windowMs:60000}],resetAfterHeader:'ratelimit-reset',resetAfterHeaderFormat:'polar-pairs'},...extra});
const token=extra=>({access_token:'synthetic-access',token_type:'bearer',x_user_id:USER,expires_in:31535999,...extra});
const ownerUrl=`https://www.polaraccesslink.com/v3/users/${USER}`;
const exercise=(extra={})=>({id:'exercise_A1',polar_user:ownerUrl,start_time:'2026-10-21T07:00:00',start_time_utc_offset:330,device:'synthetic-device',duration:'PT1H',heart_rate:{average:0,maximum:178},samples:[{sample_type:1,recording_rate:1,data:'0,55,56'}],route:[{latitude:0,longitude:1,time:0,satellites:0,fix:0}],heart_rate_zones:[{index:0,lower_limit:0,upper_limit:100,in_zone:'PT1M'}],training_load_pro:{cardio_load:0,user_rpe:0},future:{retained:true},...extra});
const normal=call=>{
  if(call.path==='/v2/oauth2/token')return token();
  if(call.path===`/v3/users/${USER}`)return {'polar-user-id':USER,'member-id':'host-member',weight:70,extra_info:{unknown:true}};
  if(call.path==='/v3/users')return {'polar-user-id':USER,'member-id':JSON.parse(call.body)['member-id']};
  if(call.path==='/v3/users/physical-info')return {weight:0,height:180,resting_heart_rate:0,weight_source:'MANUAL',birthday:'1990-01-01',future:{retained:true}};
  if(call.path==='/v3/exercises')return [exercise()];
  if(call.path.startsWith('/v3/exercises/'))return exercise();
  if(call.path==='/v3/users/activities')return [{start_time:DATE+'T00:00:00',end_time:DATE+'T23:59:59',steps:0,active_calories:0,samples:{steps:[{timestamp:0,steps:0}],inactivity_stamps:[{start:'12:00'}]}}];
  if(call.path===`/v3/users/activities/${DATE}`)return normal({...call,path:'/v3/users/activities'})[0];
  if(call.path==='/v3/users/activities/samples')return [{date:DATE,steps:{interval_ms:60000,samples:[{steps:0,timestamp:0}]},activity_zones:{samples:[{zone:0,timestamp:0}]}}];
  if(call.path===`/v3/users/activities/samples/${DATE}`)return normal({...call,path:'/v3/users/activities/samples'})[0];
  if(call.path==='/v3/users/sleep'||call.path===`/v3/users/sleep/${DATE}`){const row={polar_user:ownerUrl,date:DATE,sleep_start_time:'2026-10-20T23:00:00+03:00',sleep_end_time:'2026-10-21T07:00:00+03:00',light_sleep:0,deep_sleep:2000,rem_sleep:1000,hypnogram:{'00:30':5},heart_rate_samples:{'00:30':0},sleep_score:0};return call.path.endsWith(DATE)?row:{nights:[row]};}
  if(call.path==='/v3/users/sleep/available')return {available:[{date:DATE,start_time:'23:00',end_time:'07:00'}]};
  if(call.path.startsWith('/v3/users/nightly-recharge')){const row={date:DATE,polar_user:ownerUrl,heart_rate_avg:0,heart_rate_variability_avg:0,hrv_samples:{'00:30':0},breathing_samples:{'00:30':13.5}};return call.path.endsWith(DATE)?row:{recharges:[row]};}
  if(call.path.startsWith('/v3/users/continuous-heart-rate'))return {polar_user:ownerUrl,date:DATE,heart_rate_samples:[{heart_rate:0,sample_time:'00:02:08'},{heart_rate:55,sample_time:'00:09:08'}]};
  if(call.path.startsWith('/v3/users/cardio-load'))return [{date:DATE,cardio_load_status:'LOAD_STATUS_NOT_AVAILABLE',cardio_load:null,strain:0,tolerance:0}];
  if(call.path.startsWith('/v3/users/sleepwise/'))return [{period_start_time:'2026-10-21T00:00:00Z',period_end_time:'2026-10-22T00:00:00Z',result_type:'VALID',sleep_timezone_offset_minutes:180,hourly_data:[{validity:'VALID',alertness_level:0,start_time:'2026-10-21T08:00:00Z'}]}];
  if(call.path.endsWith('/bodytemperature'))return [{source_device_id:'TEST',measurement_type:'TM_SKIN_TEMPERATURE',sensor_location:'SL_DISTAL',start_time:'2026-10-21T01:00:00',end_time:'2026-10-21T02:00:00',modified_time:'2026-10-21T03:00:00',samples:[{temperature_celsius:0,recording_time_delta_milliseconds:0}]}];
  if(call.path.endsWith('/skintemperature'))return [{sleep_date:DATE,sleep_time_skin_temperature_celsius:0,deviation_from_baseline_celsius:0}];
  if(call.path.endsWith('/skincontacts'))return [{source_device_id:'TEST',start_time:'2026-10-21T01:00:00',end_time:'2026-10-21T02:00:00',modified_time:'2026-10-21T03:00:00',skin_contact_changes:[{skin_contact:false,recording_time_delta_milliseconds:0}]}];
  if(call.path.endsWith('/ecg'))return [{source_device_id:'TEST',test_time:1792560000,time_zone_offset:330,average_heart_rate_bpm:0,heart_rate_variability_ms:0,rri_ms:100,pulse_transit_time_quality_index:0,samples:[{recording_time_delta_ms:0,amplitude_mv:0},{recording_time_delta_ms:7,amplitude_mv:-0.5}],quality_measurements:[{recording_time_delta_ms:0,quality_level:'LOW'}]}];
  if(call.path.endsWith('/spo2'))return [{source_device_id:'TEST',test_time:1792560000,time_zone_offset:330,test_status:'FAILED',blood_oxygen_percent:0,spo2_class:'UNKNOWN',spo2_quality_average_percent:0,altitude_meters:0}];
  throw new Error('Unexpected synthetic route '+call.path);
};
async function setup(t,config={},route,engineOptions={}){
  const provider=createPolarAccessLinkProvider(options(config)),store=await createNodeCloudStore({path:':memory:',encryptionKey:randomBytes(32)}),requests=[],events=[],clock={now:NOW};
  const engine=createCloudEngine({providers:[provider],store,clock:()=>clock.now,random:()=>0,authorize({principalId,target}){if(target.ownerId!=='owner'||principalId!==undefined&&principalId!=='owner')throw new Error('denied');},onEvent:e=>events.push(e),fetch:async(url,init)=>{
    const u=new URL(url);assert.ok(['https://www.polaraccesslink.com','https://polarremote.com'].includes(u.origin));const call={path:u.pathname,query:u.searchParams,method:init.method,body:init.body,params:new URLSearchParams(init.body),headers:new Headers(init.headers)};requests.push(call);const value=route?await route(call,()=>normal(call)):normal(call);return value instanceof Response?value:new Response(JSON.stringify(value).replaceAll('"'+USER+'"',USER));
  },...engineOptions});t.after(async()=>{await engine.stop();await store.close();});
  return {engine,store,provider,requests,clock,events,async link(binding=target()){const flow=new URL((await engine.beginAuthorization({principalId:'owner',target:binding})).authorizationUrl);return engine.completeAuthorization({principalId:'owner',providerId:'polar-accesslink',state:flow.searchParams.get('state'),code:'fixture-code'});},async sync(metric){await engine.enqueue({...auth,metric});return engine.runDue();},async read(metric){return (await engine.read({...auth,metric})).records;}};
}
function webhook(event='EXERCISE',extra={}){
  const value={event,user_id:USER,entity_id:'exercise_A1',date:DATE,from:DATE,to:DATE,timestamp:new Date(NOW).toISOString(),url:'https://evil.invalid/never-follow',...extra},body=Buffer.from(JSON.stringify(value).replaceAll('"'+USER+'"',USER));return {body,headers:{'polar-webhook-event':event,'polar-webhook-signature':createHmac('sha256',SIGNING).update(body).digest('hex')}};
}
test('Polar OAuth uses single-use state, S256, exact Basic credentials and lossless authenticated subject',async t=>{
  const s=await setup(t),flow=new URL((await s.engine.beginAuthorization({principalId:'owner',target:target()})).authorizationUrl);assert.equal(flow.origin,'https://flow.polar.com');assert.equal(flow.searchParams.get('scope'),polarAccessLinkScope);assert.equal(flow.searchParams.get('code_challenge_method'),'S256');
  const account=await s.engine.completeAuthorization({principalId:'owner',providerId:'polar-accesslink',state:flow.searchParams.get('state'),code:'code'});assert.equal(account.providerUserId,USER);assert.equal(s.requests[0].headers.get('authorization'),'Basic '+Buffer.from('fixture-client:'+SECRET).toString('base64'));assert.ok(s.requests[0].params.get('code_verifier'));assert.equal(s.requests[0].params.get('redirect_uri'),options().redirectUri);
  await assert.rejects(s.engine.completeAuthorization({principalId:'owner',providerId:'polar-accesslink',state:flow.searchParams.get('state'),code:'again'}),{code:'forbidden'});
});
test('explicit registration creates only a missing authorized subject and verifies member ID',async t=>{
  let registered=false;const s=await setup(t,{registerMemberId:()=> 'host-member'},(c,next)=>c.path===`/v3/users/${USER}`&&!registered?new Response(null,{status:204}):c.path==='/v3/users'?(registered=true,next()):next());await s.link();assert.equal(s.requests.filter(c=>c.method==='POST'&&c.path==='/v3/users').length,1);
  const required=await setup(t,{},(c,next)=>c.path===`/v3/users/${USER}`?new Response(null,{status:204}):next());await assert.rejects(required.link(),{code:'forbidden'});assert.equal(required.requests.some(c=>c.path==='/v3/users'),false);
});
test('registration conflicts are resolved only by matching identity/member; expected subject checked before writes',async t=>{
  let reads=0;const s=await setup(t,{registerMemberId:()=> 'host-member'},(c,next)=>c.path===`/v3/users/${USER}`&&++reads===1?new Response(null,{status:204}):c.path==='/v3/users'?new Response(null,{status:409}):next());await s.link();assert.equal(reads,2);
  const wrong=await setup(t,{registerMemberId:()=> 'other-member'});await assert.rejects(wrong.link(),{code:'forbidden'});
  const bound=await setup(t,{registerMemberId:()=> 'host-member'});await assert.rejects(bound.link({...target(),providerUserId:'123'}),{code:'forbidden'});assert.equal(bound.requests.length,1);
});
test('all 17 pollable branches preserve original data, zeros, status, raw ECG/RRI/quality and sparse timing',async t=>{
  const s=await setup(t);await s.link();for(const metric of polarAccessLinkMetrics){const jobs=await s.sync(metric);assert.equal(jobs[0].code,'ok',metric);assert.equal((await s.read(metric)).length,1,metric);}
  const ecg=(await s.read('ecg'))[0],temp=(await s.read('body-temperature'))[0],chr=(await s.read('continuous-heart-rate'))[0];assert.equal(ecg.data.samples[1].recording_time_delta_ms,7);assert.equal(ecg.data.samples[1].amplitude_mv,-0.5);assert.equal(ecg.data.rri_ms,100);assert.equal(ecg.data.time_zone_offset,330);assert.equal(ecg.data.quality_measurements[0].quality_level,'LOW');assert.equal(ecg.observedTimeMs,undefined);
  assert.equal(temp.data.samples[0].temperature_celsius,0);assert.equal(temp.revision,'2026-10-21T03:00:00.000Z');assert.equal(temp.observedTimeMs,Date.parse('2026-10-21T01:00:00Z'));assert.equal(chr.data.heart_rate_samples[1].sample_time,'00:09:08');assert.equal(chr.observedTimeMs,undefined);
  assert.equal((await s.read('exercises'))[0].data.future.retained,true);assert.equal((await s.read('exercises'))[0].observedTimeMs,undefined);assert.equal((await s.read('spo2'))[0].data.test_status,'FAILED');assert.equal((await s.read('cardio-load'))[0].data.cardio_load,null);assert.equal(ecg.source.targetUserId,'participant');
  const ex=s.requests.find(c=>c.path==='/v3/exercises');assert.equal(ex.query.get('samples'),'true');assert.equal(ex.query.get('zones'),'true');assert.equal(ex.query.get('route'),'true');
});
test('date windows are inclusive, resumable and reconcile overlap without skipping boundary days',async t=>{
  const s=await setup(t,{historyStartDate:'2026-09-01',windowDays:28});await s.link();await s.sync('skin-temperature');const q=s.requests.filter(c=>c.path.endsWith('/skintemperature'));assert.equal(q.length,2);assert.equal(q[0].query.get('to'),'2026-09-28');assert.equal(q[1].query.get('from'),'2026-09-29');assert.equal(q[1].query.get('to'),DATE);
  s.clock.now+=day;await s.sync('skin-temperature');assert.equal(s.requests.filter(c=>c.path.endsWith('/skintemperature')).at(-1).query.get('from'),'2026-10-15');
});
const day=86400000;
test('activity history clamps provider retention; no fabricated deletions for missing snapshot data',async t=>{
  const s=await setup(t,{historyStartDate:'2020-01-01'},(c,next)=>c.path==='/v3/users/activities'?[]:next());await s.link();await s.sync('activities');const q=s.requests.find(c=>c.path==='/v3/users/activities');assert.equal(q.query.get('from'),new Date(NOW-364*day).toISOString().slice(0,10));assert.equal((await s.read('activities')).length,0);
});
test('invalid token scopes, forged credential metadata, unsafe identities and cross-user data fail closed',async t=>{
  const bad=await setup(t,{},(c,next)=>c.path==='/v2/oauth2/token'?token({scope:'unknown'}):next());await assert.rejects(bad.link(),CloudError);
  const forged=await setup(t);await assert.rejects(forged.engine.link({principalId:'owner',target:target(),credential:{kind:'oauth2',accessToken:'forged',scopes:[polarAccessLinkScope],providerData:{userId:USER,binding:'fake'}}}),{code:'forbidden'});
  const cross=await setup(t,{},(c,next)=>c.path==='/v3/exercises'?[exercise({polar_user:'https://www.polaraccesslink.com/v3/users/123'})]:next());await cross.link();assert.equal((await cross.sync('exercises'))[0].code,'forbidden');assert.equal((await cross.read('exercises')).length,0);
});
test('expiry or remote revocation requires fresh authorization; authorization codes never refresh/replay',async t=>{
  const expired=await setup(t,{},(c,next)=>c.path==='/v2/oauth2/token'?token({expires_in:60}):next());await expired.link();expired.clock.now+=31000;assert.equal((await expired.sync('sleep'))[0].code,'reauthorization-required');assert.equal(expired.requests.filter(c=>c.path==='/v2/oauth2/token').length,1);
  const revoked=await setup(t,{},(c,next)=>c.path==='/v3/users/sleep'?new Response(null,{status:401}):next());await revoked.link();assert.equal((await revoked.sync('sleep'))[0].code,'reauthorization-required');
});
test('signed events route all seven types, retain event logs, deduplicate and never follow supplied URLs',async t=>{
  const s=await setup(t);await s.link();for(const event of polarWebhookEvents){const request=webhook(event);const a=await s.engine.ingestWebhook('polar-accesslink',request);assert.equal(a.duplicate,false);assert.equal((await s.engine.ingestWebhook('polar-accesslink',request)).duplicate,true);await s.engine.runDue();s.clock.now+=1000;}
  assert.equal((await s.read('events')).length,7);assert.ok(s.requests.some(c=>c.path==='/v3/exercises/exercise_A1'));assert.ok(s.requests.some(c=>c.path===`/v3/users/sleep/${DATE}`));assert.ok(s.requests.some(c=>c.path===`/v3/users/activities/samples/${DATE}`));
});
test('webhook authentication checks raw bytes, event header, timestamp freshness, subject and bounds',async()=>{
  const signed=webhook();const promise=verifyPolarAccessLinkWebhook({...signed,nowMs:NOW,signingSecret:SIGNING});signed.body.fill(0);assert.equal((await promise).userId,USER);
  for(const request of [signed,{...webhook(),headers:{...webhook().headers,'polar-webhook-event':'SLEEP'}},webhook('EXERCISE',{timestamp:'2000-01-01T00:00:00Z'}),webhook('EXERCISE',{timestamp:new Date(NOW+600000).toISOString()})])await assert.rejects(verifyPolarAccessLinkWebhook({...request,nowMs:NOW,signingSecret:SIGNING}),CloudError);
  const ping=webhook('PING');assert.equal((await verifyPolarAccessLinkWebhook({...ping,nowMs:NOW,signingSecret:SIGNING})).ping,true);
});
test('targeted update 404 is retryable and cannot erase a stored exercise or history cursor',async t=>{
  const s=await setup(t,{},(c,next)=>c.path==='/v3/exercises/exercise_A1'?new Response(null,{status:404}):next());await s.link();await s.sync('exercises');await s.engine.ingestWebhook('polar-accesslink',webhook());s.clock.now+=1000;const jobs=await s.engine.runDue();assert.equal(jobs[0].code,'transient');assert.notEqual((await s.read('exercises'))[0].deleted,true);
});
test('current host policy gates both webhook logs and queued reads',async t=>{
  const s=await setup(t,{},undefined,{authorize({action}){if(action==='sync')throw Error('denied');}});await s.link();assert.equal((await s.engine.ingestWebhook('polar-accesslink',webhook())).queued,0);assert.equal((await s.read('events')).length,0);
});
for(const [name,usage,limit,resets,wait] of [['short','500,10','500,5000','120,86000',120000],['long','10,5000','500,5000','60,1800',1800000],['both','500,5000','500,5000','60,1800',1800000]])test(`Polar ${name} quota pair backs off only until exhausted windows reset`,async t=>{
  const s=await setup(t,{},(c,next)=>c.path==='/v3/users/sleep'?new Response('{}',{status:429,headers:{'ratelimit-usage':usage,'ratelimit-limit':limit,'ratelimit-reset':resets,'retry-after':'3'}}):next());await s.link();assert.equal((await s.sync('sleep'))[0].code,'rate-limited');s.clock.now+=wait-1;assert.equal((await s.engine.runDue()).length,0);s.clock.now+=1;assert.equal((await s.engine.runDue())[0].code,'rate-limited');
});
test('successful exhaustion persists an app-wide gate while keeping the returned data',async t=>{
  const s=await setup(t,{},(c,next)=>c.path==='/v3/users/sleep'?new Response(JSON.stringify(next()),{headers:{'ratelimit-usage':'500,10','ratelimit-limit':'500,5000','ratelimit-reset':'120,86000'}}):next());await s.link();assert.equal((await s.sync('sleep'))[0].code,'ok');assert.equal((await s.read('sleep')).length,1);assert.equal((await s.sync('exercises')).length,0);s.clock.now+=120000;assert.equal((await s.engine.runDue())[0].code,'ok');
});
test('explicit data/admin trees cover every schema route, including legacy fields, exports and PATCH',async()=>{
  const calls=[],exports=[],request=async input=>{calls.push(input);return {data:input.method==='DELETE'||input.method==='PUT'?null:{future:true},headers:{}};};
  const client=createPolarAccessLinkClient({request,accessToken:'synthetic',userId:USER,requestBytes:async input=>{exports.push(input);return {bytes:Uint8Array.of(0,1,2),contentType:'application/octet-stream'};}}),range={from:DATE,to:DATE};
  await client.exercises({samples:true,zones:true,route:true});await client.exercise('exercise_A1');for(const f of ['fit','tcx','gpx'])await client.exportExercise('exercise_A1',f);
  await client.register('host-member');await client.user();await client.unregister();await client.physicalInfo();await client.activities(range);await client.activity(DATE);await client.activitySamples(range);await client.activitySamplesForDate(DATE);await client.sleep();await client.sleepForDate(DATE);await client.availableSleep();await client.nightlyRecharge();await client.nightlyRechargeForDate(DATE);await client.continuousHeartRate(range);await client.continuousHeartRateForDate(DATE);await client.cardioLoad();await client.cardioLoadForDate(DATE);await client.cardioLoadRange(range);await client.cardioLoadDays(180);await client.cardioLoadMonths(6);await client.alertness();await client.alertness(range);await client.circadianBedtime();await client.circadianBedtime(range);await client.bodyTemperature(range);await client.skinTemperature(range);await client.skinContacts(range);await client.ecg(range);await client.spo2(range);
  for(const kind of ['exercise','activity','physical']){await client.legacy.create(kind);await client.legacy.list(kind,'12');await client.legacy.read(kind,'12','34');await client.legacy.commit(kind,'12');}await client.legacy.activitySteps('12','34');await client.legacy.activityZones('12','34');await client.legacy.heartRateZones('12','34');await client.legacy.availableSamples('12','34');await client.legacy.sample('12','34',1);for(const f of ['fit','tcx','gpx'])await client.legacy.export('12','34',f,f==='gpx'?true:undefined);
  const admin=createPolarAccessLinkAdministration({request,clientId:'client',clientSecret:SECRET});await admin.notifications();await admin.webhook();await admin.createWebhook({events:['EXERCISE'],url:'https://host.example/events'});await admin.updateWebhook('hook_1',{events:['SLEEP']});await admin.activateWebhook();await admin.deactivateWebhook();await admin.deleteWebhook('hook_1');
  const audit=JSON.parse(await readFile(new URL('../evidence/coverage/polar-accesslink-coverage.json',import.meta.url),'utf8'));
  for(const operation of audit.operations.filter(o=>o.path.startsWith('/v3'))){const match=new RegExp('^'+operation.path.replace(/\{[^}]+\}/g,'[^/]+')+'$');assert.ok([...calls,...exports].some(c=>(c.method??'GET')===operation.method&&match.test(new URL(c.url).pathname)),operation.method+' '+operation.path);}
  assert.equal(calls.length+exports.length,61);assert.equal(new URL(exports.at(-1).url).searchParams.get('includePauseTimes'),'true');assert.equal(calls.find(c=>c.method==='PATCH').body,'{"events":["SLEEP"]}');
});
test('explicit exports preserve binary ownership and enforce hooks, format/path and byte limits',async()=>{
  const original=Uint8Array.of(1,2),client=createPolarAccessLinkClient({request:async()=>({data:null,headers:{}}),accessToken:'x',userId:USER,maxExportBytes:2,requestBytes:async()=>({bytes:original,contentType:'application/octet-stream'})});const result=await client.exportExercise('a','fit');original[0]=99;assert.equal(result.bytes[0],1);
  const small=createPolarAccessLinkClient({request:async()=>({data:null,headers:{}}),accessToken:'x',userId:USER,maxExportBytes:1,requestBytes:async()=>({bytes:original,contentType:'application/octet-stream'})});await assert.rejects(small.exportExercise('a','fit'),{code:'capacity'});
  const absent=createPolarAccessLinkClient({request:async()=>({data:null,headers:{}}),accessToken:'x',userId:USER});await assert.rejects(absent.exportExercise('a','fit'),{code:'invalid-input'});assert.throws(()=>client.exportExercise('../escape','fit'),CloudError);assert.throws(()=>client.exportExercise('a','csv'),CloudError);
});
test('invalid dates, oversized ranges, unsafe routes, sample types and invalid config are rejected locally',()=>{
  let requests=0;const c=createPolarAccessLinkClient({request:async()=>{requests++;return {data:null,headers:{}};},accessToken:'x',userId:USER});
  for(const fn of [()=>c.sleepForDate('2026-02-30'),()=>c.activities({from:'2026-01-01',to:'2026-01-29'}),()=>c.continuousHeartRate({from:DATE}),()=>c.cardioLoadDays(181),()=>c.cardioLoadMonths(7),()=>c.exercise('../escape'),()=>c.legacy.sample('1','2',-1),()=>c.legacy.list('constructor','1'),()=>c.exercises({samples:'yes'})])assert.throws(fn);assert.equal(requests,0);
  assert.throws(()=>createPolarAccessLinkProvider(options({historyStartDate:'bad'})),CloudError);assert.throws(()=>createPolarAccessLinkClient({request:()=>{},accessToken:'x',userId:'9223372036854775808'}),CloudError);
});
test('engine enforces origin and quota bounds while permitting explicit Polar webhook PATCH',async t=>{
  const provider=createPolarAccessLinkProvider(options());
  provider.fetchPage=async ctx=>{const admin=createPolarAccessLinkAdministration({request:ctx.request,clientId:'fixture-client',clientSecret:SECRET});await admin.updateWebhook('hook_1',{events:['SLEEP']});return {records:[],cursor:null,hasMore:false};};
  const s=await setup(t,{},(c,next)=>c.path==='/v3/webhooks/hook_1'?{data:{id:'hook_1',events:['SLEEP']}}:next(),{providers:[provider]});await s.link();assert.equal((await s.sync('profile'))[0].code,'ok');assert.equal(s.requests.at(-1).method,'PATCH');assert.ok(s.requests.at(-1).headers.get('authorization').startsWith('Basic '));
});
test('declared legacy commits and webhook activation accept empty HTTP200; data reads remain strict',async t=>{
  const provider=createPolarAccessLinkProvider(options());provider.fetchPage=async ctx=>{
    const client=createPolarAccessLinkClient({request:ctx.request,accessToken:ctx.credential.accessToken,userId:USER});assert.equal(await client.legacy.commit('exercise','12'),null);
    const admin=createPolarAccessLinkAdministration({request:ctx.request,clientId:'fixture-client',clientSecret:SECRET});assert.equal(await admin.activateWebhook(),null);return {records:[],cursor:null,hasMore:false};
  };
  const s=await setup(t,{},(c,next)=>c.method==='PUT'||c.path==='/v3/webhooks/activate'?new Response('',{status:200}):next(),{providers:[provider]});await s.link();assert.equal((await s.sync('profile'))[0].code,'ok');
  const strict=await setup(t,{},(c,next)=>c.path==='/v3/users/sleep'?new Response('',{status:200}):next());await strict.link();assert.equal((await strict.sync('sleep'))[0].code,'protocol');
});
