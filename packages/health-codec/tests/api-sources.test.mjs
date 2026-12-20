import test from 'node:test';
import assert from 'node:assert/strict';
import {createHealthApi} from '../dist/api/index.js';
import {ouraDevice,whoopDevice,dexcomDevice,garminPersonalDevice,nativeHealthDevice,rideWithGpsDevice} from '../dist/api/sources.js';
import {createOuraDataClient} from '../dist/cloud/oura.js';
import {createWhoopDataClient} from '../dist/cloud/whoop.js';
import {createDexcomDataClient} from '../dist/cloud/dexcom.js';
import {createGarminPersonalClient} from '../dist/cloud/garmin-personal.js';
import {createRideWithGpsDataClient} from '../dist/cloud/ridewithgps.js';

test('real Oura client binding preserves field-selected pages, raw identity and concrete native methods',async()=>{
  const calls=[],raw={data:[{id:'sleep-a',total_sleep_duration:0,heart_rate:{items:[null,51]}}],next_token:'next'};
  const client=createOuraDataClient({accessToken:'fixture-token',request:async input=>{calls.push(input);return {data:raw,headers:{}};}});
  const api=createHealthApi({ring:ouraDevice(client)}),ring=api.device('ring');
  assert.equal(calls.length,0);assert.equal((await ring.getSleep()).status,'setup-required');
  assert.equal((await ring.setup()).status,'ready');assert.equal(calls.length,0);
  const result=await ring.getSleep({start:'2026-10-01',fields:['id','total_sleep_duration']});
  assert.equal(result.status,'ok');assert.strictEqual(result.raw,raw);assert.strictEqual(result.data.sleep,raw);
  assert.equal(result.data.sleep.data[0].total_sleep_duration,0);assert.equal(result.data.sleep.data[0].heart_rate.items[0],null);
  assert.strictEqual(ring.api,client);assert.equal(typeof ring.api.latest,'function');
  const url=new URL(calls[0].url);assert.equal(url.pathname,'/v2/usercollection/sleep');assert.equal(url.searchParams.get('start_date'),'2026-10-01');assert.equal(url.searchParams.get('fields'),'id,total_sleep_duration');
  assert.equal((await ring.getPpg()).status,'unsupported');assert.equal(calls.length,1);
  await api.close();
});
test('WHOOP and Oura common getters keep incompatible native sleep envelopes',async()=>{
  const raw={records:[{id:'fixture',score:{stage_summary:{total_rem_sleep_time_milli:0}}}],next_token:null};
  const client=createWhoopDataClient({accessToken:'fixture-token',request:async input=>{assert.equal(new URL(input.url).pathname,'/developer/v2/activity/sleep');return {data:raw,headers:{}};}});
  const device=createHealthApi({band:whoopDevice(client)}).device('band');await device.setup();
  const result=await device.getSleep({limit:1});assert.equal(result.status,'ok');assert.strictEqual(result.data.sleep,raw);assert.equal(result.data.sleep.records[0].score.stage_summary.total_rem_sleep_time_milli,0);
  assert.equal((await device.beginLogin()).status,'unsupported');assert.equal((await device.getPpg()).status,'unsupported');await device.disconnect();
});
test('Dexcom common glucose getter retains native device clocks, display time, censoring and units',async()=>{
  const raw={recordType:'egv',recordVersion:'3.0',userId:'owner',records:[{systemTime:'2026-10-21T02:00:00',displayTime:'2026-10-20T19:00:00',value:39,unit:'mg/dL',status:'low',trendRate:null}]};
  const client=createDexcomDataClient({accessToken:'fixture-token',providerUserId:'owner',request:async()=>({data:raw,headers:{}})});
  const device=createHealthApi({cgm:dexcomDevice(client)}).device('cgm');await device.setup();
  const result=await device.getGlucose({startDate:'2026-10-20T00:00:00',endDate:'2026-10-21T23:00:00'});
  assert.equal(result.status,'ok');assert.strictEqual(result.raw,raw);assert.equal(result.data.glucose.records[0].status,'low');assert.equal(result.data.glucose.records[0].displayTime,'2026-10-20T19:00:00');await device.disconnect();
});
test('Garmin common day queries use documented native parameter names and preserve response arrays',async()=>{
  const calls=[],raw={heartRateValues:[[1792540800000,null],[1792540860000,60]]};
  const client=createGarminPersonalClient({accessToken:'fixture-token',request:async input=>{calls.push(input);return {data:raw,headers:{}};}});
  const device=createHealthApi({watch:garminPersonalDevice(client)}).device('watch');await device.setup();
  const result=await device.getHeartRate({date:'2026-10-21'});assert.equal(result.status,'ok');assert.strictEqual(result.raw,raw);assert.strictEqual(result.data.heartRate.heartRateValues,raw.heartRateValues);
  const url=new URL(calls[0].url);assert.equal(url.pathname,'/wellness-service/wellness/dailyHeartRate');assert.equal(url.searchParams.get('date'),'2026-10-21');await device.disconnect();
});
test('native source binding explicitly prompts, preserves page/cursors and uses the facade cancellation signal',async()=>{
  const calls=[],page={changes:[{type:'delete',id:'deleted-sleep'}],hasMore:true,nextCursor:{token:'anchor'},provider:'healthkit',metric:'sleep'};
  let receivedSignal;
  const client={provider:'healthkit',availability:async()=>({provider:'healthkit',availability:'available',platform:'ios',metrics:['sleep']}),
    readAccess:async()=>{throw Error('explicit prompt expected');},requestReadAccess:async(metrics)=>{calls.push(metrics);return {provider:'healthkit',readAccess:{sleep:'unknown'},promptCompleted:true};},
    historyPage:async input=>{calls.push(input);receivedSignal=input.signal;return page;},close(){calls.push('closed');}};
  const device=createHealthApi({phone:nativeHealthDevice(client)}).device('phone');
  const setup=await device.setup({metrics:['sleep'],requestPermissions:true});assert.equal(setup.status,'ready');assert.equal(setup.session.permissions.readAccess.sleep,'unknown');
  const result=await device.getSleep({fromTimeMs:0,toTimeMs:1000,pageSize:10});assert.equal(result.status,'ok');assert.strictEqual(result.raw,page);assert.equal(result.data.sleep.changes[0].type,'delete');assert.equal(calls[1].metric,'sleep');assert.ok(receivedSignal instanceof AbortSignal);
  await device.disconnect();await device.disconnect();assert.equal(calls.filter(x=>x==='closed').length,1);
});
test('native unavailable setup returns an actionable state without pretending permissions were granted',async()=>{
  let permissionCalls=0;const client={provider:'health-connect',availability:async()=>({availability:'install-or-update-required'}),requestReadAccess:async()=>{permissionCalls++;},close(){}};
  const device=createHealthApi({phone:nativeHealthDevice(client)}).device('phone');const setup=await device.setup({metrics:['sleep'],requestPermissions:true});
  assert.equal(setup.status,'action-required');assert.equal(permissionCalls,0);assert.equal((await device.getSleep({fromTimeMs:0,toTimeMs:1000})).status,'setup-required');await device.disconnect();
});

test('native history common getters stay within the setup-selected metrics even if the platform offers more',async()=>{
  let reads=0;
  const client={provider:'health-connect',availability:async()=>({availability:'available',metrics:['sleep','heartRate']}),
    readAccess:async()=>({readAccess:{sleep:'granted'}}),historyPage:async()=>{reads++;return {changes:[]};},close(){}};
  const device=createHealthApi({phone:nativeHealthDevice(client)}).device('phone'),metrics=['sleep'];
  await device.setup({metrics});metrics.push('heartRate');
  assert.equal((await device.getHeartRate({fromTimeMs:0,toTimeMs:1000})).status,'unsupported');assert.equal(reads,0);
  assert.equal((await device.getSleep({fromTimeMs:0,toTimeMs:1000})).status,'ok');assert.equal(reads,1);await device.disconnect();
});

test('Ride with GPS common activity/events/profile routes retain native envelopes and the complete client tree',async()=>{
  const calls=[],trips={trips:[{id:9,distance:0}],meta:{next_page_url:null},auth_token:'must-remain-redacted'},events={events:[]},profile={user:{id:7}};
  const client=createRideWithGpsDataClient({authentication:{kind:'oauth2',accessToken:'fixture-token'},providerUserId:'7',request:async input=>{
    calls.push(input);const path=new URL(input.url).pathname;return {data:path.endsWith('/trips.json')?trips:path.endsWith('/events.json')?events:profile,headers:{}};
  }});
  const device=await createHealthApi({cycling:rideWithGpsDevice(client)}).start('cycling');
  assert.equal(calls.length,0);assert.strictEqual(device.api,client);
  const activity=await device.getActivity(),calendar=await device.getEvents(),user=await device.getProfile();
  assert.equal(activity.status,'ok');assert.strictEqual(activity.data.activity,activity.raw);assert.equal(activity.raw.trips[0].distance,0);assert.equal(activity.raw.meta.next_page_url,null);assert.equal('auth_token' in activity.raw,false);
  assert.equal(calendar.status,'ok');assert.strictEqual(calendar.data.events,calendar.raw);assert.equal(calendar.raw.events.length,0);assert.equal(user.status,'ok');assert.strictEqual(user.data.profile,user.raw);assert.equal(user.raw.user.id,7);
  assert.equal(typeof device.api.routes.polyline,'function');assert.equal((await device.getPpg()).status,'unsupported');assert.equal(calls.length,3);await device.disconnect();
});
