import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { createHonorClient, honorDevice, honorHealthOrigins, honorSampleScopes, honorStatisticScopes, honorHealthScopes, honorSportTypes } from '../dist/cloud/honor.js';
import { CloudError } from '../dist/cloud/index.js';
import { createHealthApi } from '../dist/api/index.js';
const day=86400000, now=Date.UTC(2026,10,2), q={fromMs:now-day,toMs:now-1};
const scopes=[...Object.values(honorSampleScopes),...Object.values(honorStatisticScopes),...Object.values(honorHealthScopes),'https://www.hihonor.com/healthkit/activityrecord.read'];
function fixture(options={}) {
  const requests=[], contexts=[];let response=options.response??{data:{code:'200',message:'',data:{scopes:['HEART_RATE'],heartRateData:[{startTime:0,endTime:1,detail:{dynamicHeartRate:0,restingHeartRate:null},extension:{source:'synthetic'}}]}},headers:{'x-fixture':'synthetic'}};
  const controller=new AbortController();
  const context={target:{id:'account',providerId:'honor',ownerId:'owner',targetUserId:'user',providerUserId:'synthetic-subject',environment:options.environment??'production'},credential:{kind:'oauth2',accessToken:'synthetic-at',scopes},signal:controller.signal,nowMs:now,async deferRequestsUntil(){},async request(input){requests.push(input);return response;},...options.context};
  const client=createHonorClient(async input=>{contexts.push(input);return context;},{appId:'synthetic-app',secretId:'synthetic-secret',...options.config});
  return {client,requests,contexts,context,controller,setResponse(value){response=value;}};
}
const rejectsCode=(promise,code)=>assert.rejects(promise,e=>e instanceof CloudError&&e.code===code);

test('factory and common setup are inert; signed request uses exact HONOR production contract',async()=>{
  const f=fixture(),d=createHealthApi({watch:honorDevice(f.client)}).device('watch');assert.equal(f.contexts.length,0);await d.start();assert.equal(f.contexts.length,0);
  const result=await d.getHeartRate(q);assert.equal(result.status,'ok');assert.equal(result.data.heartRate,result.raw);assert.equal(result.raw.data.data.heartRateData[0].detail.dynamicHeartRate,0);assert.equal(result.raw.data.data.heartRateData[0].detail.restingHeartRate,null);
  const r=f.requests[0],body=JSON.parse(r.body);assert.equal(r.url,honorHealthOrigins.production+'/health/data/bridge/open/sampleSets');assert.equal(r.method,'POST');assert.equal(r.numericMode,'lossless-integers');assert.deepEqual(r.headers,{'content-type':'application/json'});assert.deepEqual(body,{startTime:q.fromMs,endTime:q.toMs,dataTypes:['HEART_RATE'],openId:'synthetic-subject',appId:'synthetic-app',accessToken:'synthetic-at',secretData:createHmac('sha256','synthetic-secret').update('synthetic-subject').digest('base64')});assert.ok(f.contexts[0].signal instanceof AbortSignal);await d.disconnect();
});
test('all four native routes and nineteen sample/statistic/health selectors use documented scopes and sandbox host',async()=>{
  const f=fixture({environment:'sandbox',config:{environment:'sandbox'},response:{data:{code:'200',data:{}},headers:{}}});
  for(const type of Object.keys(honorSampleScopes))await f.client.sampleSets({...q,dataTypes:[type]});
  await f.client.statistics({...q,dataTypes:Object.keys(honorStatisticScopes)});await f.client.healthRecords({...q,dataTypes:Object.keys(honorHealthScopes)});await f.client.sportRecords({...q,dataTypes:honorSportTypes});
  assert.equal(f.requests.length,12);assert.ok(f.requests.every(r=>r.url.startsWith(honorHealthOrigins.sandbox+'/')));assert.deepEqual(f.requests.slice(-3).map(r=>new URL(r.url).pathname.split('/').pop()),['sportStat','healthRecord','sportRecord']);
});
test('query validation rejects unsupported selectors, injected identity, duplicate types and wrong windows before context/IO',async()=>{
  const f=fixture();for(const bad of [{...q,dataTypes:['HEART_RATE','WEIGHT']},{...q,dataTypes:['__proto__']},{...q,dataTypes:['RECORD_SLEEP']},{...q,dataTypes:['HEART_RATE'],openId:'injected'},{...q,fromMs:0,toMs:8*day,dataTypes:['HEART_RATE']},{...q,fromMs:1.5,dataTypes:['HEART_RATE']},{...q,fromMs:q.toMs,dataTypes:['HEART_RATE']}])await rejectsCode(f.client.sampleSets(bad),'invalid-input');
  await rejectsCode(f.client.statistics({...q,dataTypes:['STEPS','STEPS']}),'invalid-input');await rejectsCode(f.client.sportRecords({...q,dataTypes:[]}), 'invalid-input');assert.equal(f.contexts.length,0);
});
test('context approval boundary rejects wrong provider, environment, kind, expired token and missing scope without network',async()=>{
  for(const [change,code] of [[{target:{providerId:'huawei',environment:'production'}},'forbidden'],[{target:{providerId:'honor',environment:'sandbox'}},'forbidden'],[{credential:{kind:'api-key',accessToken:'secret',scopes}},'unauthorized'],[{credential:{kind:'oauth2',accessToken:'secret',scopes:[]}},'forbidden'],[{credential:{kind:'oauth2',accessToken:'secret',scopes,expiresAtMs:now}},'reauthorization-required']]){const f=fixture({context:change});await rejectsCode(f.client.sampleSets({...q,dataTypes:['HEART_RATE']}),code);assert.equal(f.requests.length,0);}
});
test('future/current endpoint times reject locally and first-link/calendar retention remains provider policy',async()=>{
  const f=fixture();await rejectsCode(f.client.sampleSets({...q,toMs:now,dataTypes:['HEART_RATE']}),'invalid-input');assert.equal(f.requests.length,0);
  // A historical sleep request is not evidence of first-link availability. Provider must decide its calendar/entitlement horizon.
  await f.client.healthRecords({fromMs:now-30*day,toMs:now-1,dataTypes:['SLEEP']});assert.equal(f.requests.length,1);
});
test('host resolves fresh credentials and subject per call; query selection snapshots before asynchronous resolution',async()=>{
  let release;const gate=new Promise(r=>release=r),f=fixture();const c=createHonorClient(async()=>{await gate;return f.context;},{appId:'a',secretId:'s'}),types=['HEART_RATE'],input={...q,dataTypes:types};const p=c.sampleSets(input);types[0]='WEIGHT';input.fromMs=0;release();await p;assert.deepEqual(JSON.parse(f.requests[0].body).dataTypes,['HEART_RATE']);assert.equal(JSON.parse(f.requests[0].body).startTime,q.fromMs);
  f.context.credential={...f.context.credential,accessToken:'synthetic-replacement'};f.context.target={...f.context.target,providerUserId:'synthetic-other'};await c.sampleSets({...q,dataTypes:['HEART_RATE']});const body=JSON.parse(f.requests[1].body);assert.equal(body.accessToken,'synthetic-replacement');assert.equal(body.secretData,createHmac('sha256','s').update('synthetic-other').digest('base64'));
});
test('all documented service failures are sanitized and map token/scope/system errors distinctly',async()=>{
  for(const [code,expected] of [['10012','reauthorization-required'],['10022','forbidden'],['10023','forbidden'],['999','transient'],['10100','transient'],['10041','provider-error'],['10001','provider-error']]){const f=fixture({response:{data:{code,message:'synthetic-secret should never appear'},headers:{}}});await assert.rejects(f.client.sampleSets({...q,dataTypes:['HEART_RATE']}),e=>e instanceof CloudError&&e.code===expected&&!JSON.stringify(e).includes('synthetic-secret')&&!e.message.includes('synthetic-secret'));}
});
test('native transport/body identity, unknown extensions, zeros, null, missing and integer-text clocks survive unchanged',async()=>{
  const native={data:{code:'200',data:{heartRateData:[{startTime:'9007199254740993',detail:{dynamicHeartRate:0,restingHeartRate:null}}],custom:{unknown:[0,null,'raw']}}},headers:{'x-native':'retained'}};const f=fixture({response:native});assert.equal(await f.client.sampleSets({...q,dataTypes:['HEART_RATE']}),native);
  assert.equal((await f.client.sampleSets({...q,dataTypes:['WEIGHT']})).data.data.custom,native.data.data.custom);
});
test('sleep/cycle shapes keep seconds, minutes, future stage codes and source extensions',async()=>{
  const data={scopes:['SLEEP','MENSTRUAL_CYCLE'],sleepData:[{startTime:now-day,sleepTimestamp:123,wakeupTimestamp:456,deepSleep:0,extraInfo:'native',nightSegment:[{s:123,e:456,d:0,t:9999}],napSegment:null}],menstrualCycleData:[{status:0,subStatus:null,volume:1,level:2}]};const f=fixture({response:{data:{code:'200',data},headers:{}}});assert.equal((await f.client.healthRecords({...q,dataTypes:['SLEEP','MENSTRUAL_CYCLE']})).data.data,data);
});
test('nested workouts retain all native units/coordinates, seconds, nullable pace fields and sample names',async()=>{
  const workout={startTime:123,endTime:456,dataType:'RECORD_RUNNING_OUTDOOR',recPreview:{startTime:123,distance:0,speed:7},recDetail:{summaryEntity:{totalRiseHeight:0},tracePointEntityList:[{timestamp:123,latitude:0,longitude:0,altitude:-1,speed:0}],workoutPaceEntityList:[{paceId:'native',paceDataList:[{distanceTail:null,unit:0,pointCount:null}]}],detailDataList:[{startTime:123,interval:5,detailDataList:[{elevation:-2,heartRate:0,trashFrequency:0}]}],sectionDataEntityList:[{actionId:'217B',distance:2,groundContactTime:0}],externEntity:{countryCode:'CN',fatigueLevel:0}}};const f=fixture({response:{data:{code:'200',data:{sportRecord:[workout]}},headers:{}}});assert.equal((await f.client.sportRecords({...q,dataTypes:['RECORD_RUNNING_OUTDOOR']})).data.data.sportRecord[0],workout);
});
test('malformed documented envelopes and deeply nested typed fields reject without making up replacements',async()=>{
  for(const data of [null,{code:200,data:{}},{code:'200',data:null},{code:'200',data:{scopes:[1]}},{code:'200',data:{heartRateData:{}}},{code:'200',data:{heartRateData:[null]}},{code:'200',data:{sleepData:[{nightSegment:[{s:1.5}]}]}},{code:'200',data:{sportRecord:[{recDetail:{detailDataList:[{detailDataList:[{heartRate:'90'}]}]}}]}}]){const f=fixture({response:{data,headers:{}}});await rejectsCode(f.client.sampleSets({...q,dataTypes:['HEART_RATE']}),'protocol');}
});
test('response traversal is bounded for nested known and unknown extensions, including cycles in an injected host',async()=>{
  const unknown={};unknown.cycle=unknown;const f=fixture({response:{data:{code:'200',data:{unknown}},headers:{}}});await rejectsCode(f.client.sampleSets({...q,dataTypes:['HEART_RATE']}),'capacity');
  const small=fixture({config:{maxEntries:2},response:{data:{code:'200',data:{heartRateData:[{detail:{dynamicHeartRate:1}}]}},headers:{}}});await rejectsCode(small.client.sampleSets({...q,dataTypes:['HEART_RATE']}),'capacity');
});
test('abort before host and during uncooperative request suppresses stale results without exposing abort reasons',async()=>{
  const f=fixture(),controller=new AbortController();controller.abort('synthetic-private');await rejectsCode(f.client.sampleSets({...q,signal:controller.signal,dataTypes:['HEART_RATE']}),'closed');assert.equal(f.contexts.length,0);
  let release,entered;const gate=new Promise(r=>release=r),seen=new Promise(r=>entered=r);f.context.request=async()=>{entered();await gate;return {data:{code:'200',data:{}},headers:{}};};const next=new AbortController(),p=f.client.sampleSets({...q,signal:next.signal,dataTypes:['HEART_RATE']});await seen;next.abort('synthetic-private');release();await rejectsCode(p,'closed');
});
test('common getters forward exact native methods; unsupported raw sensors stay absent and errors are public codes',async()=>{
  const f=fixture({response:{data:{code:'200',data:{stepData:[{steps:0}]}},headers:{}}}),d=createHealthApi({watch:honorDevice(f.client)}).device('watch');await d.start();assert.equal(d.api,f.client);
  assert.equal((await d.getSleep(q)).status,'ok');assert.equal((await d.getSteps(q)).data.steps.data.data.stepData[0].steps,0);assert.equal((await d.getActivity({...q,dataTypes:['RECORD_RIDING']})).status,'ok');assert.equal((await d.getPpg()).status,'unsupported');
  f.setResponse({data:{code:'10012',message:'private'},headers:{}});const r=await d.getHeartRate(q);assert.equal(r.status,'source-error');assert.equal(r.code,'reauthorization-required');await d.disconnect();
});
test('host failures are sanitized; shared CloudError identity survives and construction rejects invalid configuration',async()=>{
  const c=createHonorClient(()=>{throw new Error('synthetic-private');},{appId:'a',secretId:'s'});await rejectsCode(c.sampleSets({...q,dataTypes:['HEART_RATE']}),'unauthorized');
  const f=fixture({context:{async request(){throw new Error('synthetic-private');}}});await rejectsCode(f.client.sampleSets({...q,dataTypes:['HEART_RATE']}),'provider-error');
  assert.throws(()=>createHonorClient(()=>f.context,{appId:'a',secretId:'s',environment:'huawei'}),e=>e instanceof CloudError&&e.code==='invalid-input');
});
