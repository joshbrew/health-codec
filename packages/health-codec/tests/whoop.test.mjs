import assert from 'node:assert/strict';
import test from 'node:test';
import { createHmac, randomBytes } from 'node:crypto';
import { createCloudEngine, CloudError } from 'health-codec/cloud';
import { createNodeCloudStore } from 'health-codec/cloud/node';
import { createWhoopProvider, createWhoopDataClient, revokeWhoopAccess, whoopScopes, whoopCollections } from 'health-codec/cloud/whoop';
import { createWhoopPartnerReadClient, verifyWhoopPartnerWebhook } from 'health-codec/cloud/whoop/partner';

const NOW = Date.UTC(2026,9,21,12), SECRET = 'synthetic-whoop-secret', USER = '9007199254740997', CYCLE = '9007199254740999';
const SLEEP = '550e8400-e29b-41d4-a716-446655440000', WORKOUT = '550e8400-e29b-41d4-a716-446655440001', TRACE = '550e8400-e29b-41d4-a716-446655440002';
const auth = { principalId:'owner', accountId:'whoop-account' }, target = id => ({ id:id??auth.accountId, providerId:'whoop', ownerId:'owner', targetUserId:'participant', environment:'production' });
const defer = () => { let resolve; const promise = new Promise(yes=>{resolve=yes;}); return { promise,resolve }; };
const options = extra => ({ clientId:'fixture-client', clientSecret:SECRET, redirectUri:'https://host.example/oauth/whoop', historyStartMs:NOW-3600000, rate:{ app:[{ limit:10000,windowMs:60000 }] }, ...extra });
const tokens = extra => ({ token_type:'Bearer', access_token:'synthetic-access', refresh_token:'synthetic-refresh', expires_in:3600, scope:whoopScopes.join(' '), ...extra });
const row = (metric, extra={}) => ({ ...(metric === 'recoveries' ? { sleep_id:SLEEP, cycle_id:CYCLE } : { id:metric === 'cycles' ? CYCLE : metric === 'sleep' ? SLEEP : WORKOUT, ...(metric === 'sleep' ? { cycle_id:CYCLE,nap:false } : {}) }), user_id:USER, created_at:'2026-10-21T07:00:00Z', updated_at:'2026-10-21T08:00:00Z', start:'2026-10-20T23:00:00+05:30', end:null, timezone_offset:'+05:30', score_state:'PENDING_SCORE', future:{ quality:0,retained:true }, ...extra });
function normal(call) {
  if (call.path === '/oauth/oauth2/token') return tokens();
  if (call.path.endsWith('/user/profile/basic')) return { user_id:USER, first_name:'Synthetic', last_name:'User', email:'synthetic@example.invalid' };
  if (call.path.endsWith('/measurement/body')) return { height_meter:1.8, weight_kilogram:75, max_heart_rate:190, future:null };
  if (call.path.includes('/activity-mapping/')) return { v2_activity_id:SLEEP };
  if (call.path.endsWith('/user/access')) return new Response(null,{status:204});
  for (const [metric,d] of Object.entries(whoopCollections)) if (call.path === `/developer/v2/${d.route}`) return { records:[row(metric)],next_token:null };
  if (call.path.endsWith('/recovery')) return row('recoveries',{score_state:'SCORED',score:{ user_calibrating:false,recovery_score:61,resting_heart_rate:55,hrv_rmssd_milli:31.8,spo2_percentage:96.5,skin_temp_celsius:33.7 }});
  if (call.path.includes('/activity/sleep/') || call.path.endsWith('/sleep')) return row('sleep');
  if (call.path.includes('/activity/workout/')) return row('workouts');
  if (call.path.includes('/cycle/')) return row('cycles');
  throw Error('Unexpected synthetic route');
}
async function setup(t, config={}, route, extra={}) {
  const provider = createWhoopProvider(options(config)), store = await createNodeCloudStore({path:':memory:',encryptionKey:randomBytes(32)}), requests=[], clock={now:NOW}, events=[];
  const engine = createCloudEngine({ providers:[provider],store,clock:()=>clock.now,random:()=>0,authorize({principalId,target}) { if(target.ownerId!=='owner'||principalId!==undefined&&principalId!=='owner')throw Error('denied'); },onEvent:e=>events.push(e),
    fetch:async(url,init)=>{ const parsed=new URL(url);assert.equal(parsed.origin,'https://api.prod.whoop.com');const call={path:parsed.pathname,query:parsed.searchParams,params:new URLSearchParams(init.body),headers:new Headers(init.headers),method:init.method};requests.push(call);const value=route?await route(call,()=>normal(call),clock):normal(call);return value instanceof Response?value:new Response(JSON.stringify(value).replaceAll(`"${USER}"`,USER).replaceAll(`"${CYCLE}"`,CYCLE)); },...extra });
  t.after(async()=>{await engine.stop();await store.close();});
  async function link(binding=target()) { const flow=new URL((await engine.beginAuthorization({principalId:'owner',target:binding})).authorizationUrl);return engine.completeAuthorization({principalId:'owner',providerId:'whoop',state:flow.searchParams.get('state'),code:'synthetic-code'}); }
  return {engine,store,provider,requests,clock,events,link,async sync(metric){await engine.enqueue({...auth,metric});return engine.runDue();},async read(metric){return(await engine.read({...auth,metric})).records;}};
}
function webhook(type='sleep.updated',extra={},timestamp=String(NOW)) {
  const event={user_id:USER,id:type.startsWith('workout')?WORKOUT:SLEEP,type,trace_id:TRACE,...extra},body=Buffer.from(JSON.stringify(event).replaceAll(`"${USER}"`,USER));
  return {body,headers:{'x-whoop-signature-timestamp':timestamp,'x-whoop-signature':createHmac('sha256',SECRET).update(timestamp).update(body).digest('base64')}};
}
test('WHOOP OAuth binds state/PKCE, exact body credentials, verified int64 subject and explicit server grants',async t=>{
  const s=await setup(t);const flow=new URL((await s.engine.beginAuthorization({principalId:'owner',target:target()})).authorizationUrl);assert.equal(flow.pathname,'/oauth/oauth2/auth');assert.equal(flow.searchParams.get('code_challenge_method'),'S256');assert.equal(flow.searchParams.get('scope'),whoopScopes.join(' '));
  const account=await s.engine.completeAuthorization({principalId:'owner',providerId:'whoop',state:flow.searchParams.get('state'),code:'synthetic-code'});assert.equal(account.providerUserId,USER);assert.equal(s.requests[0].params.get('client_secret'),SECRET);assert.ok(s.requests[0].params.get('code_verifier'));assert.equal(s.requests[0].params.get('redirect_uri'),options().redirectUri);
  await assert.rejects(s.engine.completeAuthorization({principalId:'owner',providerId:'whoop',state:flow.searchParams.get('state'),code:'again'}),{code:'forbidden'});
  await assert.rejects(s.engine.link({principalId:'owner',target:target('forged'),credential:{kind:'oauth2',accessToken:'forged',scopes:whoopScopes,providerData:{scopes:whoopScopes,binding:'0'.repeat(64)}}}),{code:'forbidden'});
});
test('WHOOP all six data branches retain fields, native units, no-score states, offsets and exact long cycle IDs',async t=>{
  const s=await setup(t);await s.link();for(const metric of [...Object.keys(whoopCollections),'profile','body-measurements'])assert.ok((await s.sync(metric)).every(j=>j.code==='ok'),metric);
  const sleep=(await s.read('sleep'))[0],recovery=(await s.read('recoveries'))[0];assert.equal(sleep.data.cycle_id,CYCLE);assert.equal(sleep.data.score_state,'PENDING_SCORE');assert.equal('score'in sleep.data,false);assert.equal(sleep.data.end,null);assert.equal(sleep.data.timezone_offset,'+05:30');assert.equal(sleep.observedTimeMs,Date.parse(sleep.data.start));assert.equal(sleep.revision,'2026-10-21T08:00:00Z');assert.equal(recovery.id,SLEEP);assert.equal(recovery.data.cycle_id,CYCLE);assert.equal((await s.read('body-measurements'))[0].data.height_meter,1.8);assert.equal(sleep.source.targetUserId,'participant');
  for(const call of s.requests.filter(c=>Object.values(whoopCollections).some(d=>c.path===`/developer/v2/${d.route}`)))assert.equal(call.query.get('limit'),'25');
});
test('partial consent is honored; exact recovery requires sleep while explicit reconcile mode accepts recovery-only access',async t=>{
  const granted=['read:profile','read:recovery'];const exact=await setup(t,{},(c,next)=>c.path==='/oauth/oauth2/token'?tokens({scope:granted.join(' '),refresh_token:undefined}):next());await assert.rejects(exact.link(),{code:'forbidden'});
  const s=await setup(t,{scopes:granted,recoveryWebhooks:'reconcile'},(c,next)=>c.path==='/oauth/oauth2/token'?tokens({scope:granted.join(' '),refresh_token:undefined}):next());assert.deepEqual((await s.link()).scopes,granted);await assert.rejects(s.sync('workouts'),{code:'forbidden'});assert.equal((await s.sync('recoveries'))[0].code,'ok');
});
test('missing, unknown or expanded token scopes and mismatched expected subjects fail closed',async t=>{
  for(const scope of [undefined,'read:profile unknown','read:profile read:workout']){const s=await setup(t,{scopes:['read:profile']},(c,next)=>c.path==='/oauth/oauth2/token'?tokens({scope}):next());await assert.rejects(s.link(),CloudError);}
  const s=await setup(t);await assert.rejects(s.link({...target(),providerUserId:'123'}),{code:'forbidden'});
});
test('page tokens are opaque, date windows persist until pagination completes, then reconciliation revisits overlap',async t=>{
  const s=await setup(t,{historyStartMs:NOW-65*86400000},(c,next)=>c.path==='/developer/v2/cycle'?{records:[row('cycles')],next_token:c.query.has('nextToken')?null:'opaque+/= %'}:next());await s.link();assert.ok((await s.sync('cycles')).every(j=>j.code==='ok'));
  const calls=s.requests.filter(c=>c.path==='/developer/v2/cycle');assert.equal(calls.length,6);assert.equal(calls[1].query.get('nextToken'),'opaque+/= %');assert.equal(calls[0].query.get('start'),calls[1].query.get('start'));assert.equal(calls[1].query.get('end'),calls[2].query.get('start'));
  s.clock.now+=86400000;await s.sync('cycles');assert.equal(s.requests.filter(c=>c.path==='/developer/v2/cycle').at(-1).query.get('start'),new Date(NOW-7*86400000).toISOString());
});
test('repeated tokens, cross-subject rows and wrong UUIDs cannot commit data',async t=>{
  const repeated=await setup(t,{},(c,next)=>c.path==='/developer/v2/cycle'?{records:[row('cycles')],next_token:'same'}:next());await repeated.link();assert.equal((await repeated.sync('cycles')).at(-1).code,'protocol');
  const wrong=await setup(t,{},(c,next)=>c.path==='/developer/v2/activity/sleep'?{records:[row('sleep',{user_id:'123'})]}:next());await wrong.link();assert.equal((await wrong.sync('sleep'))[0].code,'forbidden');assert.equal((await wrong.read('sleep')).length,0);
});
test('rotating refresh explicitly requests offline, persists its new token and detects changed subject',async t=>{
  const s=await setup(t,{},(c,next)=>c.path==='/oauth/oauth2/token'?tokens({expires_in:60,access_token:c.params.get('grant_type')==='refresh_token'?'rotated-access':'synthetic-access',refresh_token:'rotated-refresh'}):next());await s.link();s.clock.now+=31000;assert.equal((await s.sync('sleep'))[0].code,'ok');const refresh=s.requests.filter(c=>c.path==='/oauth/oauth2/token')[1];assert.equal(refresh.params.get('scope'),'offline');assert.equal(refresh.params.get('refresh_token'),'rotated-refresh');assert.equal(s.requests.at(-1).headers.get('authorization'),'Bearer rotated-access');
  const bad=await setup(t,{},(c,next)=>c.path==='/oauth/oauth2/token'?tokens({expires_in:60}):c.path.endsWith('/profile/basic')&&bad.clock.now>NOW?{user_id:123}:next());await bad.link();bad.clock.now+=31000;assert.equal((await bad.sync('sleep'))[0].code,'reauthorization-required');
});
test('without offline consent an expired grant requires reauthorization and no refresh request is attempted',async t=>{
  const s=await setup(t,{scopes:['read:profile','read:sleep']},(c,next)=>c.path==='/oauth/oauth2/token'?tokens({scope:'read:profile read:sleep',refresh_token:undefined,expires_in:60}):next());await s.link();s.clock.now+=31000;assert.equal((await s.sync('sleep'))[0].code,'reauthorization-required');assert.equal(s.requests.filter(c=>c.path==='/oauth/oauth2/token').length,1);
});
test('WHOOP HMAC base64 covers exact raw bytes/int64 subject; trace duplicates survive changed delivery timestamps',async t=>{
  const s=await setup(t);await s.link();const event=webhook();assert.equal((await s.engine.ingestWebhook('whoop',event)).queued,1);assert.equal((await s.engine.ingestWebhook('whoop',webhook('sleep.updated',{},String(NOW+1000)))).duplicate,true);
  await assert.rejects(s.engine.ingestWebhook('whoop',{...event,body:Buffer.concat([event.body,Buffer.from(' ')])}),{code:'forbidden'});
  for(const bad of [webhook('sleep.updated',{},String(NOW-4000000)),webhook('sleep.updated',{},String(NOW+400000)),webhook('sleep.updated',{id:123}),webhook('unsupported'),{...event,headers:{...event.headers,'x-whoop-signature':'bad'}}])await assert.rejects(s.engine.ingestWebhook('whoop',bad),CloudError);
  const log=(await s.read('events-sleep'))[0];assert.equal(log.data.event.user_id,USER);assert.equal(log.data.deliveryTimestampMs,NOW);
});
test('targeted sleep/workout and recovery updates resolve exact UUIDs, including old records outside reconciliation',async t=>{
  const s=await setup(t);await s.link();for(const type of ['sleep.updated','workout.updated','recovery.updated']){await s.engine.ingestWebhook('whoop',webhook(type));assert.ok((await s.engine.runDue()).every(j=>j.code==='ok'));}
  const recovery=(await s.read('recoveries'))[0];assert.equal(recovery.id,SLEEP);assert.equal(recovery.data.score.hrv_rmssd_milli,31.8);assert.ok(s.requests.some(c=>c.path===`/developer/v2/cycle/${CYCLE}/recovery`));assert.equal(s.requests.some(c=>c.path==='/developer/v2/recovery'),false);
});
test('delete is confirmed by 404 while delayed delete with a still-current object retains its current data',async t=>{
  let gone=false;const s=await setup(t,{},(c,next)=>gone&&c.path.endsWith(SLEEP)?new Response('{}',{status:404}):c.path==='/developer/v2/activity/sleep'?{records:[row('sleep',{history_proof:true})],next_token:null}:next());await s.link();await s.engine.ingestWebhook('whoop',webhook('sleep.deleted'));await s.engine.runDue();assert.equal((await s.read('sleep'))[0].deleted,undefined);
  s.clock.now+=1000;await s.sync('sleep');assert.equal((await s.read('sleep'))[0].data.history_proof,true);
  gone=true;s.clock.now+=1000;await s.engine.ingestWebhook('whoop',webhook('sleep.deleted',{trace_id:'different-trace'},String(NOW+2000)));await s.engine.runDue();assert.equal((await s.read('sleep'))[0].deleted,true);
});
test('recovery delete resolves its sleep/cycle and never substitutes a different sleep recovery',async t=>{
  const deleted=await setup(t,{},(c,next)=>c.path.endsWith('/recovery')&&c.path.includes('/cycle/')?new Response('{}',{status:404}):next());await deleted.link();await deleted.engine.ingestWebhook('whoop',webhook('recovery.deleted'));assert.equal((await deleted.engine.runDue())[0].code,'ok');assert.equal((await deleted.read('recoveries'))[0].deleted,true);
  const mismatch=await setup(t,{},(c,next)=>c.path.endsWith('/recovery')&&c.path.includes('/cycle/')?row('recoveries',{sleep_id:WORKOUT}):next());await mismatch.link();await mismatch.engine.ingestWebhook('whoop',webhook('recovery.updated'));assert.equal((await mismatch.engine.runDue())[0].code,'protocol');assert.equal((await mismatch.read('recoveries')).length,0);
});
test('a delete arriving in-flight fences an older targeted result and a retryable update 404 does not invent deletion',async t=>{
  const entered=defer(),release=defer();let first=true;const s=await setup(t,{},async(c,next)=>{if(c.path.endsWith(SLEEP)){if(first){first=false;entered.resolve();await release.promise;return next();}return new Response('{}',{status:404});}return next();});await s.link();await s.engine.ingestWebhook('whoop',webhook());const running=s.engine.runDue({maxJobs:1});await entered.promise;await s.engine.ingestWebhook('whoop',webhook('sleep.deleted',{trace_id:'delete-trace'},String(NOW+1000)));release.resolve();await running;assert.equal((await s.read('sleep')).length,0);await s.engine.runDue();assert.equal((await s.read('sleep'))[0].deleted,true);
  const pending=await setup(t,{},(c,next)=>c.path.endsWith(SLEEP)?new Response('{}',{status:404}):next());await pending.link();await pending.engine.ingestWebhook('whoop',webhook());assert.equal((await pending.engine.runDue())[0].code,'transient');assert.equal((await pending.read('sleep')).length,0);
});
test('reconcile-only recovery uses bounded collection reads but still persists explicit sleep-keyed deletion',async t=>{
  const s=await setup(t,{recoveryWebhooks:'reconcile',scopes:['read:profile','read:recovery']},(c,next)=>c.path==='/oauth/oauth2/token'?tokens({scope:'read:profile read:recovery',refresh_token:undefined}):next());await s.link();await s.engine.ingestWebhook('whoop',webhook('recovery.updated'));assert.equal((await s.engine.runDue())[0].code,'ok');assert.equal(s.requests.at(-1).path,'/developer/v2/recovery');const count=s.requests.length;
  s.clock.now+=1000;await s.engine.ingestWebhook('whoop',webhook('recovery.deleted'));await s.engine.runDue();assert.equal(s.requests.length,count);assert.equal((await s.read('recoveries'))[0].deleted,true);
});
test('current host policy and scopes govern both event logs and target queues',async t=>{
  const s=await setup(t,{},undefined,{authorize({action}){if(action==='sync')throw Error('withdrawn');}});await s.link();assert.equal((await s.engine.ingestWebhook('whoop',webhook())).queued,0);assert.equal((await s.read('events-sleep')).length,0);
});
test('WHOOP relative reset headers gate 429 and successful quota exhaustion durably without epoch guessing',async t=>{
  const s=await setup(t,{},(c,next)=>c.path==='/developer/v2/cycle'?new Response('{}',{status:429,headers:{'x-ratelimit-reset':'86400','retry-after':'3'}}):next());await s.link();assert.equal((await s.sync('cycles'))[0].code,'rate-limited');s.clock.now+=60000;assert.equal((await s.engine.runDue()).length,0);assert.ok(s.events.some(e=>e.upstreamStatus===429));
  const exhausted=await setup(t,{},(c,next)=>c.path==='/developer/v2/cycle'?new Response(JSON.stringify(next()),{headers:{'x-ratelimit-remaining':'0','x-ratelimit-reset':'120'}}):next());await exhausted.link();assert.equal((await exhausted.sync('cycles'))[0].code,'ok');assert.equal((await exhausted.sync('sleep')).length,0);exhausted.clock.now+=120000;assert.equal((await exhausted.engine.runDue())[0].code,'ok');
});
test('explicit WHOOP client covers cycle relationships, legacy mapping, exact query parameters and remote revocation',async()=>{
  const calls=[],request=async input=>{calls.push(input);return{data:input.method==='DELETE'?null:{future:true},headers:{}};},c=createWhoopDataClient({request,accessToken:'synthetic'});
  await c.list('cycles',{start:'2026-01-01T00:00:00Z',end:'2026-02-01T00:00:00Z',nextToken:'opaque+/=',limit:25});await c.cycle(CYCLE);await c.sleep(SLEEP);await c.workout(WORKOUT);await c.sleepForCycle(CYCLE);await c.recoveryForCycle(CYCLE);await c.profile();await c.bodyMeasurements();await c.mapActivity(CYCLE);await revokeWhoopAccess({request,accessToken:'synthetic'});
  assert.equal(calls.length,10);assert.equal(new URL(calls[0].url).searchParams.get('nextToken'),'opaque+/=');assert.equal(calls.at(-1).method,'DELETE');assert.ok(calls[4].url.endsWith(`/cycle/${CYCLE}/sleep`));
  for(const fn of [()=>c.list('constructor'),()=>c.list('sleep',{limit:26}),()=>c.sleep('../escape'),()=>c.cycle(9007199254740997),()=>c.cycle('9223372036854775808'),()=>c.list('sleep',{start:'2026-01-01'})])assert.throws(fn,CloudError);
});
test('partner reads use separate client credentials, preserve all metadata, serialize work and verify policy twice',async()=>{
  let now=NOW;const calls=[],policies=[],id=SLEEP;const c=createWhoopPartnerReadClient({clientId:'partner-client',clientSecret:'partner-secret',clock:()=>now,authorize:a=>policies.push(a),request:async input=>{calls.push(input);return{data:input.url.endsWith('/token')?{token_type:'Bearer',access_token:'partner-token',expires_in:60}:{id,patient:{id:WORKOUT,full_metadata:{retained:true}},url:'https://untrusted.invalid/never-fetch'},headers:{}};}});
  const result=await c.requisition(id);await c.serviceRequest(id);await c.document(id);assert.equal(result.patient.full_metadata.retained,true);assert.equal(calls.filter(i=>i.url.endsWith('/token')).length,1);assert.equal(JSON.parse(calls[0].body).grant_type,'client_credentials');assert.equal(JSON.parse(calls[0].body).scope,'whoop-partner/token');assert.equal(policies.length,6);assert.equal(calls.some(i=>i.url.includes('untrusted.invalid')),false);now+=31000;await c.document(id);assert.equal(calls.filter(i=>i.url.endsWith('/token')).length,2);c.close();await assert.rejects(c.document(id),{code:'closed'});
});
test('partner permission denial precedes network; 401 retries once; binary bridge enforces content bounds and owned buffers',async()=>{
  let calls=0;const denied=createWhoopPartnerReadClient({clientId:'p',clientSecret:'s',authorize(){throw Error('denied');},request:async()=>{calls++;return{data:null,headers:{}};}});await assert.rejects(denied.document(SLEEP),{code:'forbidden'});assert.equal(calls,0);
  let reads=0,tokens=0;const source=Uint8Array.from([9,1,2,3,9]);const c=createWhoopPartnerReadClient({clientId:'p',clientSecret:'s',authorize(){},maxDocumentBytes:3,request:async input=>{if(input.url.endsWith('/token')){tokens++;return{data:{access_token:'partner',token_type:'bearer',expires_in:3600},headers:{}};}if(++reads===1)throw new CloudError('unauthorized',undefined,401);return{data:{id:SLEEP},headers:{}};},requestBytes:async input=>{assert.equal(input.maxResponseBytes,3);assert.ok(input.url.endsWith(`/document/${SLEEP}/content`));return{bytes:source.subarray(1,4),contentType:'application/pdf'};}});
  await c.document(SLEEP);assert.equal(tokens,2);const file=await c.downloadDocument(SLEEP);source[1]=77;assert.deepEqual([...file.bytes],[1,2,3]);c.close();
  const huge=createWhoopPartnerReadClient({clientId:'p',clientSecret:'s',authorize(){},maxDocumentBytes:1,request:async()=>({data:{access_token:'partner',token_type:'bearer',expires_in:3600},headers:{}}),requestBytes:async()=>({bytes:new Uint8Array(2),contentType:'application/pdf'})});await assert.rejects(huge.downloadDocument(SLEEP),{code:'capacity'});huge.close();
});
test('partner overlapping calls reject boundedly; close discards a pending response and unknown resource IDs fail',async()=>{
  const entered=defer(),release=defer();const c=createWhoopPartnerReadClient({clientId:'p',clientSecret:'s',authorize(){},request:async input=>{if(input.url.endsWith('/token'))return{data:{access_token:'p',token_type:'bearer',expires_in:3600},headers:{}};entered.resolve();await release.promise;return{data:{id:SLEEP},headers:{}};}});const pending=c.document(SLEEP);await entered.promise;await assert.rejects(c.document(WORKOUT),{code:'capacity'});c.close();release.resolve();await assert.rejects(pending,{code:'closed'});
});
test('partner WHOOP-Signed hex authenticates only raw body with separate secret and no invented timestamp guarantee',async()=>{
  const body=Buffer.from(JSON.stringify({event_type:'lab_requisition.created',resource_id:SLEEP,future:{retained:true}})),signature=createHmac('sha256','partner-signing-secret').update(body).digest('hex');
  const pending=verifyWhoopPartnerWebhook({body,signature,signingSecret:'partner-signing-secret'});body.fill(0);const event=await pending;assert.equal(event.resourceId,SLEEP);assert.equal(event.data.future.retained,true);assert.equal(event.id.length,64);
  await assert.rejects(verifyWhoopPartnerWebhook({body,signature,signingSecret:'partner-signing-secret'}),{code:'forbidden'});
});
test('partner post-read denial and malformed responses never expose data or arbitrary request error messages',async()=>{
  const make=extra=>createWhoopPartnerReadClient({clientId:'p',clientSecret:'s',authorize(){},request:async input=>({data:input.url.endsWith('/token')?{access_token:'p',token_type:'bearer',expires_in:3600}:{id:SLEEP,patient:{sensitive:true}},headers:{}}),...extra});
  const denied=make({authorize({resource}){if(resource)throw Error('withdrawn');}});await assert.rejects(denied.document(SLEEP),{code:'forbidden'});denied.close();
  const broken=make({request:async()=>{throw Error('synthetic-secret-must-not-escape');}});await assert.rejects(broken.document(SLEEP),error=>error instanceof CloudError&&error.code==='provider-error'&&!error.message.includes('synthetic-secret'));broken.close();
  const wrong=make({request:async input=>({data:input.url.endsWith('/token')?{access_token:'p',token_type:'bearer',expires_in:3600}:{id:WORKOUT},headers:{}})});await assert.rejects(wrong.document(SLEEP),{code:'protocol'});wrong.close();
});
