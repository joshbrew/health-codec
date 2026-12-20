import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { CloudError } from 'health-codec/cloud';
import { createStravaClient, createStravaTransport, createStravaAuthorization, createStravaSubscriptionClient, stravaReadScopes, stravaStreamKeys, stravaRetryAt, verifyStravaWebhook, stravaWebhookChallenge } from 'health-codec/cloud/strava';
const now=Date.UTC(2026,9,21,12,7),athleteId='9007199254740993',activityId='9007199254740997';
const credential={accessToken:'synthetic-access',refreshToken:'synthetic-refresh',expiresAtMs:now+21600000,athleteId,scopes:[...stravaReadScopes]};
const profile={id:athleteId,bikes:[{id:'b123'}],shoes:[{id:'g456'}],unknown_future:{retained:true}};
const activity={id:activityId,athlete:{id:athleteId},start_date:'2026-10-21T12:00:00Z',start_date_local:'2026-10-21T05:00:00Z',timezone:'(GMT-07:00) America/Los_Angeles',resource_state:3,device_name:'Synthetic PPG watch',device_watts:false,unknown_future:{quality:'unreported'}};
const route={id:'123',athlete:{id:athleteId},map:{polyline:'synthetic'},private:true};
const effort={id:'456',athlete:{id:athleteId},activity:{id:activityId},segment:{id:'789'}};
const stream={time:{data:[0,1,4],series_type:'distance',original_size:19,resolution:'high',unknown_quality:null},heartrate:{data:[68,71,72],series_type:'time',original_size:3,resolution:'high'}};
const response=data=>({data,headers:{}});
const code=(expected)=>e=>e instanceof CloudError&&e.code===expected;
function host(handler){const calls=[];const request=async r=>{calls.push(r);return response(await handler(new URL(r.url),r));};return {request,calls};}
function makeClient(handler,options={}){const h=host(handler);return {...h,client:createStravaClient({request:h.request,credential,clock:()=>now,allowSubscriberEndpoints:true,...options})};}
const tokens=(extra={})=>({token_type:'Bearer',access_token:'synthetic-access',refresh_token:'synthetic-refresh',expires_at:(now+21600000)/1000,expires_in:21600,scope:'read activity:read',athlete:{id:athleteId},...extra});
function makeAuth(handler=()=>tokens(),options={}){
  const h=host((u,r)=>u.pathname==='/api/v3/athlete'?profile:handler(u,r));
  return {...h,auth:createStravaAuthorization({request:h.request,clientId:'12345',clientSecret:'synthetic-client-secret',redirectUri:'https://host.example/strava/callback',clock:()=>now,...options})};
}
function callback(flow,query={}){const u=new URL('https://host.example/strava/callback');u.search=new URLSearchParams({state:flow.state,code:'synthetic-code',scope:'read,activity:read',...query}).toString();return u.href;}
const encode=v=>new TextEncoder().encode(typeof v==='string'?v:JSON.stringify(v));
const webhookRaw=(extra={})=>({object_type:'activity',aspect_type:'update',object_id:activityId,owner_id:athleteId,subscription_id:17,event_time:now/1000,updates:{title:'Synthetic ride'},...extra});
function signed(raw=webhookRaw(),extra={}){const body=encode(raw),t=String(now/1000);return {body,signature:`t=${t},v1=${createHmac('sha256','synthetic-signing-secret').update(t+'.').update(body).digest('hex')}`,signingSecret:'synthetic-signing-secret',nowMs:now,subscriptionId:'17',expectedAthleteId:athleteId,...extra};}

test('all twenty own-account read operations preserve raw fields, fixed URLs and exact IDs',async()=>{
  const {client,calls}=makeClient(u=>{
    if(u.pathname==='/api/v3/athlete')return profile;
    if(u.pathname.endsWith('/stats'))return {all_ride_totals:{distance:12.5},unknown:44};
    if(u.pathname==='/api/v3/athlete/zones')return {heart_rate:{custom_zones:false,zones:[{min:0,max:-1}]}};
    if(u.pathname==='/api/v3/athlete/activities')return [activity];
    if(u.pathname===`/api/v3/activities/${activityId}`)return activity;
    if(u.pathname.endsWith('/laps'))return [{id:1,athlete:{id:athleteId},activity:{id:activityId},elapsed_time:4}];
    if(u.pathname.endsWith('/zones'))return [{type:'heartrate',sensor_based:true,distribution_buckets:[]}];
    if(u.pathname.endsWith('/streams'))return stream;
    if(u.pathname==='/api/v3/segments/starred')return [{id:'789',private:false}];
    if(u.pathname==='/api/v3/segments/789')return {id:'789',average_grade:2.3};
    if(u.pathname==='/api/v3/segment_efforts')return [effort];
    if(u.pathname==='/api/v3/segment_efforts/456')return effort;
    if(u.pathname==='/api/v3/gear/b123')return {id:'b123',distance:18,brand_name:'synthetic'};
    if(u.pathname.endsWith('/routes'))return [route];
    if(u.pathname==='/api/v3/routes/123')return route;
    if(u.pathname.endsWith('/export_gpx'))return '<?xml version="1.0"?>\n<gpx></gpx>\n';
    if(u.pathname.endsWith('/export_tcx'))return '<TrainingCenterDatabase>\n</TrainingCenterDatabase>';
    assert.fail('Unexpected route '+u.pathname);
  });
  assert.deepEqual(await client.athlete(),profile);
  assert.equal((await client.stats()).unknown,44);
  assert.equal((await client.zones()).heart_rate.zones[0].max,-1);
  assert.deepEqual(await client.activities({after:1,before:now/1000,page:2,perPage:100}),[activity]);
  assert.deepEqual(await client.activity(activityId,true),activity);
  assert.equal((await client.laps(activityId))[0].elapsed_time,4);
  assert.equal((await client.activityZones(activityId))[0].sensor_based,true);
  assert.deepEqual(await client.activityStreams(activityId,stravaStreamKeys),stream);
  assert.equal((await client.starredSegments({page:3}))[0].id,'789');
  assert.equal((await client.segment('789')).average_grade,2.3);
  assert.deepEqual(await client.segmentStreams('789',['distance','latlng','altitude']),stream);
  assert.deepEqual(await client.segmentEfforts({segmentId:'789',startDateLocal:'2026-10-01T00:00:00',endDateLocal:'2026-10-20T00:00:00',perPage:200}),[effort]);
  assert.deepEqual(await client.segmentEffort('456'),effort);
  assert.deepEqual(await client.segmentEffortStreams('456',['heartrate','time']),stream);
  assert.equal((await client.gear('b123')).distance,18);
  assert.deepEqual(await client.routes(),[route]);
  assert.deepEqual(await client.route('123'),route);
  assert.deepEqual(await client.routeStreams('123'),stream);
  assert.match(await client.routeGPX('123'),/\n<gpx>/);
  assert.match(await client.routeTCX('123'),/TrainingCenterDatabase/);
  assert.equal(new Set(calls.map(c=>new URL(c.url).pathname)).size,20);
  for(const r of calls){assert.equal(new URL(r.url).origin,'https://www.strava.com');assert.equal(r.headers.authorization,'Bearer synthetic-access');assert.equal(r.numericMode,'lossless-integers');}
  const streamsCall=calls.find(c=>c.url.includes('/activities/')&&c.url.includes('/streams'));
  assert.equal(new URL(streamsCall.url).searchParams.get('key_by_type'),'true');
  assert.deepEqual(new URL(streamsCall.url).searchParams.get('keys').split(','),stravaStreamKeys);
});
test('parent identity is checked before every activity child request; no persistent ownership cache',async()=>{
  let subject=athleteId;const {client,calls}=makeClient(u=>u.pathname.endsWith('/streams')?stream:{...activity,athlete:{id:subject}});
  await client.activityStreams(activityId,['time']);subject='2';
  await assert.rejects(client.activityStreams(activityId,['time']),code('forbidden'));
  assert.equal(calls.filter(r=>r.url.includes('/streams')).length,1);
});
test('routes, efforts, pages, profile and laps reject foreign owners',async()=>{
  const foreign={...activity,id:'123',athlete:{id:'2'}};
  for(const invoke of [c=>c.route('123'),c=>c.segmentEffort('123'),c=>c.routes(),c=>c.activities()]){
    const {client}=makeClient(u=>u.pathname.endsWith('/routes')||u.pathname.endsWith('/activities')?[foreign]:foreign);
    await assert.rejects(invoke(client),code('forbidden'));
  }
  await assert.rejects(makeClient(()=>({...profile,id:'2'})).client.athlete(),code('forbidden'));
  await assert.rejects(makeClient(u=>u.pathname.endsWith('/laps')?[{athlete:{id:'2'}}]:activity).client.laps(activityId),code('forbidden'));
});
test('gear requires detailed own inventory membership and rejects foreign identifier',async()=>{
  const {client,calls}=makeClient(()=>profile);await assert.rejects(client.gear('b999'),code('forbidden'));assert.equal(calls.length,1);
});
test('scope reductions and subscriber opt-in block before network',async()=>{
  const {client,calls}=makeClient(()=>assert.fail(),{credential:{...credential,scopes:['read']},allowSubscriberEndpoints:false});
  for(const invoke of [()=>client.activities(),()=>client.zones(),()=>client.gear('b123'),()=>client.segmentEffort('456'),()=>client.activityZones(activityId),()=>client.segmentEffortStreams('456',['time'])])await assert.rejects(invoke(),code('forbidden'));
  assert.equal(calls.length,0);
});
test('input validation rejects unsafe IDs, injected paths, reversed filters, unsupported channels and oversize pages',async()=>{
  const {client,calls}=makeClient(()=>assert.fail());
  for(const invoke of [()=>client.activity(9007199254740992),()=>client.route('../bad'),()=>client.gear('../bad'),()=>client.activities({perPage:201}),()=>client.activities({before:10,after:11}),()=>client.segmentStreams('1',['heartrate']),()=>client.activityStreams('1',[]),()=>client.segmentEfforts({segmentId:'1',startDateLocal:'nonsense'}),()=>client.segmentEfforts({segmentId:'1',startDateLocal:'2026-02-30T00:00:00'}),()=>client.segmentEfforts({segmentId:'1',startDateLocal:'2026-10-21T00:00:00',endDateLocal:'2026-10-20T00:00:00'})])await assert.rejects(invoke(),code('invalid-input'));
  assert.equal(calls.length,0);
});
test('expired credentials and closed clients do not request or deliver late data',async()=>{
  const {client,calls}=makeClient(()=>profile,{credential:{...credential,expiresAtMs:now}});await assert.rejects(client.athlete(),code('reauthorization-required'));assert.equal(calls.length,0);
  let release;const running=makeClient(()=>new Promise(r=>release=r));const pending=running.client.athlete();running.client.close();release(profile);await assert.rejects(pending,code('closed'));
});
test('authorization creates bounded state, fixed redirect, requested comma scopes and no invented PKCE',()=>{
  const {auth}=makeAuth();const flow=auth.begin({scopes:['read','activity:read'],expectedAthleteId:athleteId,approvalPrompt:'force'}),u=new URL(flow.url);
  assert.equal(flow.state.length,64);assert.equal(u.searchParams.get('scope'),'activity:read,read');assert.equal(u.searchParams.get('approval_prompt'),'force');assert.equal(u.searchParams.has('code_challenge'),false);assert.equal(u.searchParams.has('client_secret'),false);
  for(let i=1;i<32;i++)auth.begin({scopes:['read']});assert.throws(()=>auth.begin({scopes:['read']}),code('capacity'));auth.close();assert.throws(()=>auth.begin({scopes:['read']}),code('closed'));
});
test('OAuth completion checks callback/token scopes, identity and one-use state',async()=>{
  const {auth,calls}=makeAuth(),flow=auth.begin({scopes:['read','activity:read'],expectedAthleteId:athleteId});
  const grant=await auth.complete(callback(flow));assert.equal(grant.athleteId,athleteId);assert.equal(grant.expiresAtMs,now+21600000);assert.equal(grant.athlete,undefined);assert.ok(Object.isFrozen(grant.scopes));
  assert.equal(calls.length,2);const form=new URLSearchParams(calls[0].body);assert.equal(form.get('client_secret'),'synthetic-client-secret');assert.equal(form.get('grant_type'),'authorization_code');
  await assert.rejects(auth.complete(callback(flow)),code('forbidden'));assert.equal(calls.length,2);
});
test('OAuth denials consume state, expiry frees capacity, duplicate query and alien redirects reject',async()=>{
  let clock=now;const {auth,calls}=makeAuth(undefined,{clock:()=>clock});
  const flow=auth.begin({scopes:['read','activity:read']});await assert.rejects(auth.complete(callback(flow,{error:'access_denied'})),code('unauthorized'));await assert.rejects(auth.complete(callback(flow)),code('forbidden'));
  const fresh=auth.begin({scopes:['read','activity:read']});await assert.rejects(auth.complete(callback(fresh)+'&state=duplicate'),code('forbidden'));
  await assert.rejects(auth.complete(callback(fresh).replace('host.example','evil.example')),code('forbidden'));
  clock+=600001;await assert.rejects(auth.complete(callback(fresh)),code('forbidden'));assert.equal(calls.length,0);
});
test('callback scope is not authoritative without token scope; unexpected subject/capability fail',async()=>{
  for(const data of [tokens({scope:undefined}),tokens({scope:'read activity:read_all'}),tokens({athlete:{id:'2'}})]){
    const {auth}=makeAuth(()=>data),flow=auth.begin({scopes:['read','activity:read'],expectedAthleteId:athleteId});
    await assert.rejects(auth.complete(callback(flow)),e=>e instanceof CloudError&&['forbidden','protocol'].includes(e.code));
  }
});
test('token-confirmed smaller grant is retained without scope escalation',async()=>{
  const {auth}=makeAuth(()=>tokens({scope:'read'})),flow=auth.begin({scopes:['read','activity:read']});assert.deepEqual((await auth.complete(callback(flow))).scopes,['read']);
});
test('refresh accepts unchanged tokens and omitted scope, or durable-host rotation with narrower scope',async()=>{
  for(const data of [tokens({scope:undefined,athlete:undefined}),tokens({scope:'read',refresh_token:'synthetic-rotated',access_token:'synthetic-new',athlete:undefined})]){
    const {auth}=makeAuth(()=>data),grant=await auth.refresh({...credential,scopes:['read','activity:read']});assert.equal(grant.refreshToken,data.refresh_token);assert.equal(grant.scopes.includes('read'),true);
  }
});
test('refresh rejects expanded scopes, wrong subject, bad expiry and missing rotation result',async()=>{
  for(const data of [tokens({scope:'read activity:read_all'}),tokens({athlete:{id:'2'}}),tokens({expires_at:now/1000-1}),tokens({refresh_token:undefined}),tokens({expires_in:'21600'})])await assert.rejects(makeAuth(()=>data).auth.refresh({...credential,scopes:['read','activity:read']}),e=>e instanceof CloudError);
});
test('modern explicit revocation uses Basic credentials and body token, permits empty success',async()=>{
  const {auth,calls}=makeAuth(()=>null);await auth.revoke('synthetic-refresh','refresh_token');const r=calls[0];assert.equal(r.url,'https://www.strava.com/oauth/revoke');assert.equal(atob(r.headers.authorization.slice(6)),'12345:synthetic-client-secret');assert.equal(new URLSearchParams(r.body).get('token_type_hint'),'refresh_token');assert.equal(r.allowEmptyResponse,true);
});
test('webhook raw-body HMAC preserves exact IDs, future fields and stable reordered event identity',async()=>{
  const raw=webhookRaw({unknown_future:{a:[1,2]}}),event=await verifyStravaWebhook(signed(raw));assert.equal(event.ownerId,athleteId);assert.equal(event.objectId,activityId);assert.equal(event.action,'refresh-activity');assert.equal(event.raw.unknown_future.a[1],2);
  const reordered=Object.fromEntries(Object.entries(raw).reverse());assert.equal((await verifyStravaWebhook(signed(reordered))).id,event.id);
  const freshSignature=signed(raw,{nowMs:now+1000});assert.equal((await verifyStravaWebhook(freshSignature)).id,event.id);
});
test('webhook deletes/privacy changes evict and deauthorization purges account',async()=>{
  assert.equal((await verifyStravaWebhook(signed(webhookRaw({aspect_type:'delete'})))).action,'evict-activity');
  assert.equal((await verifyStravaWebhook(signed(webhookRaw({updates:{private:'true'}})))).action,'evict-activity');
  assert.equal((await verifyStravaWebhook(signed(webhookRaw({object_type:'athlete',object_id:athleteId,updates:{authorized:'false'}})))).action,'purge-account');
});
test('webhook rejects forgery, stale signature, owner/subscription mismatch, duplicate/malformed header and future event',async()=>{
  for(const value of [signed(webhookRaw(),{signature:'t=0,v1='+'0'.repeat(64)}),signed(webhookRaw(),{nowMs:now+301000}),signed(webhookRaw(),{expectedAthleteId:'2'}),signed(webhookRaw(),{subscriptionId:'99'}),signed(webhookRaw(),{signature:signed().signature+',t=1'}),signed(webhookRaw({event_time:now/1000+301})),signed(webhookRaw(),{body:encode(webhookRaw({updates:{title:'tampered'}}))})])await assert.rejects(verifyStravaWebhook(value),code('forbidden'));
});
test('webhook rejects oversized, malformed and deeply nested signed bodies without unbounded traversal',async()=>{
  await assert.rejects(verifyStravaWebhook(signed('x'.repeat(16385))),code('capacity'));await assert.rejects(verifyStravaWebhook(signed('{')),code('protocol'));
  let nested=1;for(let i=0;i<34;i++)nested={nested};await assert.rejects(verifyStravaWebhook(signed(webhookRaw({updates:{nested}}))),code('capacity'));
});
test('GET challenge checks all query parameters; duplicates and wrong verify token fail',()=>{
  const q=new URLSearchParams({'hub.mode':'subscribe','hub.verify_token':'synthetic-verify','hub.challenge':'challenge'});assert.deepEqual(stravaWebhookChallenge(q,'synthetic-verify'),{'hub.challenge':'challenge'});assert.throws(()=>stravaWebhookChallenge(q,'wrong'),code('forbidden'));q.append('hub.challenge','duplicate');assert.throws(()=>stravaWebhookChallenge(q,'synthetic-verify'),code('forbidden'));
});
test('subscription admin methods are explicit, one-subscription bounded and fixed-origin',async()=>{
  const h=host((u,r)=>r.method==='POST'?{id:17}:r.method==='DELETE'?null:[{id:17,callback_url:'https://host.example/hooks'}]),client=createStravaSubscriptionClient({...h,clientId:'12345',clientSecret:'synthetic-admin-secret'});
  assert.equal((await client.list())[0].id,17);assert.equal((await client.create('https://host.example/hooks','synthetic-verify')).id,17);await client.delete('17');
  assert.equal(new URL(h.calls[0].url).searchParams.get('client_secret'),'synthetic-admin-secret');assert.equal(h.calls[1].url.includes('synthetic-admin-secret'),false);assert.equal(h.calls[2].allowEmptyResponse,true);
  await assert.rejects(client.create('http://127.0.0.1/hooks','synthetic-verify'),code('invalid-input'));
});
test('quota headers handle both windows, read-only limits, UTC day and unknown 429 reset',()=>{
  const quarter=Date.UTC(2026,9,21,12,15),day=Date.UTC(2026,9,22);
  assert.equal(stravaRetryAt({'X-ReadRateLimit-Limit':'100,1000','X-ReadRateLimit-Usage':'100,10'},now),quarter);
  assert.equal(stravaRetryAt({'x-ratelimit-limit':'200,2000','x-ratelimit-usage':'200,2000'},now),day);
  assert.equal(stravaRetryAt({},now,429),quarter);assert.equal(stravaRetryAt({'retry-after':'3600'},now,429),now+3600000);
  assert.equal(stravaRetryAt({'x-readratelimit-limit':'garbled'},now),null);
});
test('transport preserves large integers, strips unrelated headers, uses no-store/redirect/error and no cookies',async()=>{
  let requestOptions;const t=createStravaTransport({clock:()=>now,fetch:async(_url,o)=>{requestOptions=o;return new Response('{"id":9007199254740993,"unknown_future":true}',{headers:{'content-type':'application/json','set-cookie':'discard','x-readratelimit-usage':'1,1'}});}});
  const r=await t.request({url:'https://www.strava.com/api/v3/athlete'});assert.equal(r.data.id,athleteId);assert.equal(r.headers['set-cookie'],undefined);assert.equal(requestOptions.redirect,'error');assert.equal(requestOptions.credentials,'omit');assert.equal(requestOptions.cache,'no-store');t.close();
});
test('transport supports multiline XML and empty200 revocation; MIME/invalidUTF8/malformedJSON reject',async()=>{
  for(const [responseValue,input,expected]of [[new Response('<gpx>\n</gpx>',{headers:{'content-type':'application/gpx+xml'}}),{responseFormat:'text'},'<gpx>\n</gpx>'],[new Response(''),{allowEmptyResponse:true},null]]){
    const t=createStravaTransport({clock:()=>now,fetch:async()=>responseValue});assert.equal((await t.request({url:'https://www.strava.com/oauth/revoke',method:'POST',...input})).data,expected);
  }
  for(const r of [new Response('{}',{headers:{'content-type':'text/html'}}),new Response('{',{headers:{'content-type':'application/json'}}),new Response(new Uint8Array([255]),{headers:{'content-type':'application/json'}})]){
    const t=createStravaTransport({clock:()=>now,fetch:async()=>r});await assert.rejects(t.request({url:'https://www.strava.com/api/v3/athlete'}),code('protocol'));
  }
});
test('transport byte ceiling handles declared lengths and actual streaming overflow',async()=>{
  for(const r of [new Response('0123456789',{headers:{'content-length':'10'}}),new Response(new ReadableStream({start(c){c.enqueue(encode('01234'));c.enqueue(encode('56789'));c.close();}})),new Response(new ReadableStream({pull(c){c.enqueue(new Uint8Array());}}))]){
    const t=createStravaTransport({clock:()=>now,maxResponseBytes:8,fetch:async()=>r});await assert.rejects(t.request({url:'https://www.strava.com/api/v3/athlete'}),code('capacity'));
  }
});
test('transport sanitizes errors and honors server gates before another network request',async()=>{
  let count=0;const t=createStravaTransport({clock:()=>now,fetch:async()=>{count++;return new Response('sensitive-provider-text',{status:429,headers:{'x-readratelimit-limit':'100,1000','x-readratelimit-usage':'100,1000'}});}});
  await assert.rejects(t.request({url:'https://www.strava.com/api/v3/athlete'}),e=>e instanceof CloudError&&e.code==='rate-limited'&&!e.message.includes('sensitive')&&e.retryAtMs===Date.UTC(2026,9,22));
  await assert.rejects(t.request({url:'https://www.strava.com/api/v3/athlete'}),code('rate-limited'));assert.equal(count,1);
});
test('transport locally reserves fixed-window budget and naturally resets without a polling timer',async()=>{
  let clock=now,count=0;const t=createStravaTransport({clock:()=>clock,readLimit15Minutes:1,readLimitPerDay:2,fetch:async()=>{count++;return Response.json({ok:true});}});
  const read=()=>t.request({url:'https://www.strava.com/api/v3/athlete'});await read();await assert.rejects(read(),code('rate-limited'));clock=Date.UTC(2026,9,21,12,15);await read();clock+=900000;await assert.rejects(read(),code('rate-limited'));clock=Date.UTC(2026,9,22);await read();assert.equal(count,3);
});
test('transport rejects concurrent calls without a queue, and close aborts an ignored-fetch deadline',async()=>{
  const t=createStravaTransport({clock:()=>now,fetch:async()=>new Promise(()=>{})});const pending=t.request({url:'https://www.strava.com/api/v3/athlete'});await assert.rejects(t.request({url:'https://www.strava.com/api/v3/athlete'}),code('capacity'));t.close();await assert.rejects(pending,code('closed'));await assert.rejects(t.request({url:'https://www.strava.com/api/v3/athlete'}),code('closed'));
  let release,canceled=false;const delayed=createStravaTransport({fetch:()=>new Promise(r=>release=r)});const late=delayed.request({url:'https://www.strava.com/api/v3/athlete'});delayed.close();await assert.rejects(late,code('closed'));
  release(new Response(new ReadableStream({cancel(){canceled=true;}})));await new Promise(r=>setImmediate(r));assert.equal(canceled,true);
});
test('transport deadlines cover stalled body reads and cancel the reader',async()=>{
  let canceled=false;const t=createStravaTransport({clock:()=>now,timeoutMs:15,fetch:async()=>new Response(new ReadableStream({start(c){c.enqueue(encode('{'));},cancel(){canceled=true;}}),{headers:{'content-type':'application/json'}})});
  await assert.rejects(t.request({url:'https://www.strava.com/api/v3/athlete'}),code('deadline'));assert.equal(canceled,true);
});
test('transport refuses off-origin, embedded credentials, fragments and write verbs before fetch',async()=>{
  const t=createStravaTransport({fetch:async()=>assert.fail()});for(const url of ['https://evil.example/api/v3/athlete','https://user:password@www.strava.com/api/v3/athlete','https://www.strava.com/api/v3/athlete#fragment','https://www.strava.com/unrelated'])await assert.rejects(t.request({url}),code('forbidden'));
  await assert.rejects(t.request({url:'https://www.strava.com/api/v3/athlete',method:'PUT'}),code('forbidden'));
  await assert.rejects(t.request({url:'https://www.strava.com/api/v3/activities',method:'POST'}),code('forbidden'));
});
