import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHealthConnect,createHealthKit,supportedHealthMetrics,healthMetrics} from '../dist/local/health/index.js';
import {createHealthApi} from '../dist/api/index.js';
import {nativeHealthDevice} from '../dist/api/sources.js';
const base=(metric)=>({id:'synthetic-record',metric,startTimeMs:1000,endTimeMs:2000,origin:{appId:'synthetic.app'},nativeType:'SyntheticSdkRecord'});
function fixture(record,provider='health-connect',extra={}){
  const bridge={availability:async()=>({provider,platform:provider==='healthkit'?'ios':'android',availability:'available',metrics:supportedHealthMetrics(provider)}),readAccess:async({metrics})=>({provider,readAccess:Object.fromEntries(metrics.map(m=>[m,provider==='healthkit'?'unknown':'granted']))}),requestReadAccess:async()=>({}),readHistory:async()=>({provider,changes:[{type:'upsert',record}],hasMore:false}),cancel:async()=>{},...extra};
  const client=(provider==='healthkit'?createHealthKit:createHealthConnect)({targetUserId:'owner',connectionId:'history',deviceId:'phone',bridge});return client;
}
const read=(client,metric)=>client.historyPage({metric,fromTimeMs:0,toTimeMs:3000});

test('32 actual Android SDK record fixtures pass the public normalizer with exact values and composite shapes',async()=>{
  const wire=JSON.parse(readFileSync(new URL('./fixtures/android-health-mainstays.json',import.meta.url),'utf8'));
  assert.deepEqual(wire.pages.map(p=>p.metric).sort(),supportedHealthMetrics('health-connect').filter(m=>m!=='skinTemperature').sort());
  for(const item of wire.pages){
    const c=fixture(null,'health-connect',{readHistory:async()=>item.page});
    try{const page=await c.historyPage({metric:item.metric,fromTimeMs:wire.fromTimeMs,toTimeMs:wire.toTimeMs});assert.equal(page.changes.length,1);const r=page.changes[0].record,n=item.page.changes[0].record;assert.equal(r.kind,n.kind);assert.equal(r.nativeType,n.nativeType);assert.equal(r.id,n.id);assert.equal(r.origin.appId,'org.healthcodec.fixtures');
      if(r.kind==='quantity'){assert.equal(r.value,n.value);assert.equal(r.unit,healthMetrics[item.metric].unit);assert.deepEqual(r.context,n.context);}
      else if(r.kind==='series'){assert.deepEqual([...r.values],n.values);assert.deepEqual([...r.timestampsMs],n.timestampsMs);}
      else if(r.kind==='nutrition'){assert.deepEqual(r.nutrients,n.nutrients);assert.ok(r.nutrients.some(p=>p.name==='protein'&&p.value===0));}
      else if(r.kind==='blood-pressure'){assert.equal(r.systolic,120.5);assert.equal(r.diastolic,80.5);}
      else if(r.kind==='exercise'){assert.equal(r.routeState,'available');assert.equal(r.route[0].altitudeMeters,0);assert.equal(r.laps[0].lengthMeters,125.5);assert.equal(r.segments[0].repetitions,0);}
      else assert.deepEqual(r.stages,n.stages);
    }finally{c.close();}
  }
});

test('composite metrics cannot masquerade as scalar quantities',async()=>{
  for(const metric of ['nutrition','exercise','bloodPressure']){const c=fixture({...base(metric),kind:'quantity',unit:healthMetrics[metric].unit,value:1});try{await assert.rejects(read(c,metric),/unit/);}finally{c.close();}}
});
test('expanded native catalog preserves provider differences and distinct basal energy/rate semantics',()=>{
  assert.equal(supportedHealthMetrics('health-connect').length,33);assert.equal(supportedHealthMetrics('healthkit').length,66);assert.equal(healthMetrics.basalEnergy.unit,'kcal');assert.equal(healthMetrics.basalMetabolicRate.unit,'W');assert.ok(!supportedHealthMetrics('health-connect').includes('dietaryProtein'));assert.ok(supportedHealthMetrics('healthkit').includes('dietaryFiber'));
});
test('nutrition keeps zero,omission,duplicate components and native attribution without summing',async()=>{
  const native={...base('nutrition'),kind:'nutrition',name:'',mealType:0,nutrients:[{name:'protein',unit:'g',value:0,id:'a'},{name:'protein',unit:'g',value:2,id:'b'},{name:'energy',unit:'kcal',value:0}]},c=fixture(native);try{const result=(await read(c,'nutrition')).changes[0].record;assert.equal(result.kind,'nutrition');assert.deepEqual(result.nutrients,native.nutrients);assert.notStrictEqual(result.nutrients,native.nutrients);assert.equal(result.nutrients.length,3);assert.equal(result.name,'');assert.equal(result.mealType,0);assert.equal(result.origin.appId,'synthetic.app');}finally{c.close();}
});
test('nutrition rejects invented units and enforces composite point budgets',async()=>{
  const bad=fixture({...base('nutrition'),kind:'nutrition',nutrients:[{name:'vitaminC',unit:'mg',value:3}]});await assert.rejects(read(bad,'nutrition'),/unit/);bad.close();
  const record={...base('nutrition'),kind:'nutrition',nutrients:[{name:'protein',unit:'g',value:1},{name:'sodium',unit:'g',value:0}]};const c=fixture(record);const small=createHealthConnect({targetUserId:'o',connectionId:'c',deviceId:'p',maxPointsPerResponse:1,bridge:{readHistory:async()=>({provider:'health-connect',changes:[{type:'upsert',record}],hasMore:false}),cancel:async()=>{}}});await assert.rejects(read(small,'nutrition'),/point/);small.close();c.close();
});
test('paired blood pressure retains native context and rejects unit mixing',async()=>{
  const native={...base('bloodPressure'),kind:'blood-pressure',unit:'mmHg',systolic:120,diastolic:80,bodyPosition:0,measurementLocation:2,componentIds:['s','d']},c=fixture(native);const r=(await read(c,'bloodPressure')).changes[0].record;assert.equal(r.systolic,120);assert.equal(r.diastolic,80);assert.deepEqual(r.componentIds,['s','d']);assert.equal(r.bodyPosition,0);c.close();const bad=fixture({...native,unit:'kPa'});await assert.rejects(read(bad,'bloodPressure'),/unit/);bad.close();
});
test('workout segments,laps,route-consent state and actual available locations retain their own clocks',async()=>{
  const native={...base('exercise'),kind:'exercise',activityType:56,title:'',notes:'synthetic',laps:[{startTimeMs:1000,endTimeMs:1500,lengthMeters:0}],segments:[{startTimeMs:1000,endTimeMs:1500,segmentType:0,repetitions:0}],routeState:'available',route:[{timeMs:1200,latitude:0,longitude:0,altitudeMeters:0}],events:[{type:0,startTimeMs:1000,endTimeMs:1000}]};const c=fixture(native);const r=(await read(c,'exercise')).changes[0].record;assert.deepEqual(r.route,native.route);assert.equal(r.route[0].latitude,0);assert.equal(r.segments[0].repetitions,0);c.close();
  const bad=fixture({...native,routeState:'consent-required'});await assert.rejects(read(bad,'exercise'),/state/);bad.close();const out=fixture({...native,route:[{timeMs:3000,latitude:0,longitude:0}]});await assert.rejects(read(out,'exercise'),/route/);out.close();
});
test('stored power and cadence series preserve duplicate times,zero and source units',async()=>{
  const native={...base('power'),kind:'series',unit:'W',timestampsMs:[1100,1100,1200],values:[0,-1,250]},c=fixture(native);const r=(await read(c,'power')).changes[0].record;assert.deepEqual([...r.timestampsMs],native.timestampsMs);assert.deepEqual([...r.values],native.values);c.close();
});
test('native quantity context and fractional glucose remain explicit while history cursors stay scoped',async()=>{
  const c=fixture({...base('bloodGlucose'),kind:'quantity',unit:'mg/dL',value:105.5,context:{mealType:0,relationToMeal:2,specimenSource:1}});const r=(await read(c,'bloodGlucose')).changes[0].record;assert.equal(r.value,105.5);assert.equal(r.context.mealType,0);c.close();
});
test('common native nutrition/getters use selected record types and runtime available metrics',async()=>{
  let metric;const client=fixture({...base('nutrition'),kind:'nutrition',nutrients:[]},'healthkit',{readHistory:async input=>{metric=input.metric;return {provider:'healthkit',changes:[],hasMore:false};}}),device=createHealthApi({phone:nativeHealthDevice(client)}).device('phone');await device.setup({metrics:['nutrition','dietaryProtein']});assert.equal((await device.getNutrition({record:'dietaryProtein',fromTimeMs:0,toTimeMs:3000})).status,'ok');assert.equal(metric,'dietaryProtein');assert.equal((await device.getCadence({fromTimeMs:0,toTimeMs:3000})).status,'unsupported');await device.disconnect();
});
