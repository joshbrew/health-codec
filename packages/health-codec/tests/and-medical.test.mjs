import test from'node:test';import assert from'node:assert/strict';
import{andMedicalDevice,connectAndMedical,getAndMedicalModel}from'../dist/local/and-medical.js';
import{createHealthApi}from'../dist/api/index.js';
import{connectStandardBle}from'../dist/local/standard/index.js';
import{createCapacitorBluetooth}from'../dist/local/capacitor.js';
import{harness,view,bpBytes,weightBytes,temperatureBytes,tick}from'./fixtures/and-medical.mjs';
const setup=f=>({targetUserId:'owner',connectionId:'and-test',device:f.device,clock:()=>1234});
test('A&D construction is inert and explicitly selects the documented model profile',()=>{
 for(const [model,metric]of[['ua-651ble','bloodPressure'],['ua-656ble','bloodPressure'],['uc-352ble','weight'],['ut-201ble-a','temperature']]){const d=andMedicalDevice(model);assert.equal(getAndMedicalModel(model).metric,metric);assert.equal(Object.keys(d.streams).length,1);assert.equal(d.id,'and-medical:'+model);}for(const m of['ua-651ble-plus','ua-767pbt','uc-421ble','unknown'])assert.throws(()=>andMedicalDevice(m));
});
test('A&D BP keeps source clock,user slot,status,raw bytes and exact feature without writes',async()=>{
 const f=harness(),readings=[],c=await connectAndMedical('ua-651ble',{...setup(f),onMeasurement:r=>{readings.push(r);}}),v=bpBytes();f.measurement.emit(v);
 assert.equal(readings[0].measurement.systolic.value,120);assert.equal(readings[0].measurement.pulseRateBpm.value,60);assert.equal(readings[0].measurement.deviceUserId,255);assert.equal(readings[0].measurement.measurementStatus,5);assert.equal(readings[0].measurement.deviceTime.clock,'device-local-unspecified');assert.equal(readings[0].measurement.receivedTimeMs,1234);assert.equal(readings[0].source.targetUserId,'owner');assert.equal(c.feature.supported,63);assert.deepEqual([...c.feature.rawBytes],[63,0]);v.setUint8(1,0);assert.equal(readings[0].measurement.rawBytes[1],120);assert.equal(f.feature.reads,1);assert.equal(f.measurement.writes.length,0);assert.equal(c.requestRecords,undefined);await c.close();assert.equal(f.measurement.stops,1);assert.equal(f.disconnects,1);
});
test('A&D UA-656BLE uses the same declared SIG contract while retaining model identity and special values',async()=>{
 const f=harness('ua-656ble'),readings=[],c=await connectAndMedical('ua-656ble',{...setup(f),onMeasurement:r=>readings.push(r)});f.measurement.emit(view(1,255,7,80,0,90,0));assert.equal(readings[0].model,'ua-656ble');assert.equal(readings[0].measurement.unit,'kPa');assert.equal(readings[0].measurement.systolic.status,'nan');assert.equal(readings[0].measurement.systolic.value,null);assert.equal(readings[0].measurement.deviceTime,undefined);await c.close();
});
test('A&D scale preserves imperial weight,BMI,height and unknown native user independently',async()=>{
 const f=harness('uc-352ble'),readings=[],c=await connectAndMedical('uc-352ble',{...setup(f),onMeasurement:r=>readings.push(r)});f.measurement.emit(weightBytes());const r=readings[0].measurement;assert.equal(r.weight.value,100);assert.equal(r.weight.unit,'lb');assert.equal(r.bmi.value,25);assert.equal(r.height.value,7);assert.equal(r.height.unit,'in');assert.equal(r.deviceUserId,255);assert.equal(c.feature.kind,'weight');assert.equal(c.feature.rawBytes.length,4);await c.close();
});
test('A&D thermometer retains decimal32 and final indication without invented feature reads',async()=>{
 const f=harness('ut-201ble-a'),readings=[],c=await connectAndMedical('ut-201ble-a',{...setup(f),onMeasurement:r=>readings.push(r)});f.measurement.emit(temperatureBytes());const r=readings[0].measurement;assert.equal(r.temperature.value,37);assert.equal(r.temperatureType,2);assert.equal(r.unit,'degC');assert.equal(r.deviceTime.year,2026);assert.equal(c.feature,undefined);assert.equal(f.feature.reads,0);assert.equal(f.calls.filter(([k])=>k==='characteristic').length,1);await c.close();
});
test('A&D common getters carry native measurements and complete routed raw readings for all four models',async()=>{
 for(const [model,getter,key,packet]of[['ua-651ble','getBloodPressure','bloodPressure',bpBytes],['ua-656ble','getBloodPressure','bloodPressure',bpBytes],['uc-352ble','getWeight','weight',weightBytes],['ut-201ble-a','getTemperature','temperature',temperatureBytes]]){const f=harness(model),d=createHealthApi({and:andMedicalDevice(model)}).device('and');await d.start(setup(f));const pending=d[getter]();await tick();f.measurement.emit(packet());const r=await pending;assert.equal(r.status,'ok');assert.equal(r.raw.model,model);assert.strictEqual(r.data[key],r.raw.measurement);assert.equal(d.api.connection().model,model);await d.disconnect();assert.equal(f.disconnects,1);}
});
test('A&D expected platform ID rejects supplied and chooser mismatch before connecting',async()=>{
 const f=harness(),o={...setup(f),expectedDeviceId:'different',onMeasurement:()=>{}};await assert.rejects(connectAndMedical('ua-651ble',o),/identity/);await assert.rejects(connectAndMedical('ua-651ble',{...o,device:undefined,bluetooth:{requestDevice:async()=>f.device}}),/identity/);assert.equal(f.connects,0);assert.equal(f.disconnects,0);await assert.rejects(connectAndMedical('ua-651ble',{...o,expectedDeviceId:''}),/ID/);
});
test('A&D chooser requests only the selected service and snapshots callbacks',async()=>{
 const f=harness(),requests=[],a=[],b=[],options={targetUserId:'owner',connectionId:'chooser',expectedDeviceId:f.device.id,bluetooth:{requestDevice:async q=>{requests.push(q);return f.device;}},onMeasurement:r=>{a.push(r);}};const opening=connectAndMedical('ua-651ble',options);options.onMeasurement=r=>{b.push(r);};const c=await opening;f.measurement.emit(bpBytes());assert.equal(a.length,1);assert.equal(b.length,0);assert.deepEqual(requests,[{filters:[{services:[f.p.service]}]}]);await c.close();
});
test('A&D and the public standard BLE entry share one physical ownership registry',async()=>{
 const f=harness(),c=await connectAndMedical('ua-651ble',{...setup(f),onMeasurement:()=>{}});await assert.rejects(connectStandardBle({...setup(f),profiles:[f.p],onMeasurement:()=>{}}),/owned|connected/);assert.equal(f.connects,1);assert.equal(f.disconnects,0);await c.close();const next=await connectAndMedical('ua-651ble',{...setup(f),onMeasurement:()=>{}});await next.close();assert.equal(f.connects,2);
});
test('A&D feature failure releases ownership and does not subscribe before feature validation',async()=>{
 const f=harness();f.feature.read=()=>view(0);await assert.rejects(connectAndMedical('ua-651ble',{...setup(f),onMeasurement:()=>{}}));assert.equal(f.measurement.starts,0);assert.equal(f.disconnects,1);f.feature.read=()=>view(0,0);const c=await connectAndMedical('ua-651ble',{...setup(f),onMeasurement:()=>{}});await c.close();
});
test('A&D abort and close stop delivery and remove event listeners',async()=>{
 const f=harness(),signal=new AbortController(),r=[],c=await connectAndMedical('ua-651ble',{...setup(f),signal:signal.signal,onMeasurement:x=>r.push(x)});signal.abort();await c.close();f.measurement.emit(bpBytes());assert.equal(c.closed,true);assert.equal(r.length,0);assert.equal(f.measurement.stops,1);
});
test('A&D malformed/oversized packets report errors without inventing measurements',async()=>{
 const f=harness(),errors=[],readings=[],c=await connectAndMedical('ua-651ble',{...setup(f),onMeasurement:r=>readings.push(r),onError:e=>errors.push(e)});f.measurement.emit(view(0,1));f.measurement.emit(new DataView(new ArrayBuffer(513)));assert.equal(errors.length,2);assert.equal(readings.length,0);f.measurement.emit(bpBytes());assert.equal(readings[0].sequence,2);await c.close();
});
test('A&D slow native consumers have bounded delivery and close on overflow',async()=>{
 const f=harness(),errors=[];let release;const held=new Promise(r=>{release=r;});const c=await connectAndMedical('ua-651ble',{...setup(f),maxPendingReadings:1,onMeasurement:()=>held,onError:e=>errors.push(e)});f.measurement.emit(bpBytes());f.measurement.emit(bpBytes());f.measurement.emit(bpBytes());await c.close();release();assert.equal(c.closed,true);assert.match(errors[0].message,/queue full/);assert.equal(f.disconnects,1);
});
test('A&D explicit native attribute reads stay within the selected service',async()=>{
 const f=harness(),c=await connectAndMedical('ua-651ble',{...setup(f),onMeasurement:()=>{}});assert.deepEqual([...await c.readAttribute('00002a37-0000-1000-8000-00805f9b34fb')],[1,2,3]);assert.equal(f.attribute.reads,1);assert.equal(f.measurement.writes.length,0);await c.close();await assert.rejects(c.readAttribute('2a37'));
});
test('A&D four model sessions run through the production Capacitor facade without vendor SDK or writes',async()=>{
 for(const [model,packet]of[['ua-651ble',bpBytes],['ua-656ble',bpBytes],['uc-352ble',weightBytes],['ut-201ble-a',temperatureBytes]]){const p=getAndMedicalModel(model).profile,notifications=new Map(),writes=[],requests=[],readings=[];let disconnects=0;const client={async initialize(){},async isEnabled(){return true;},async requestDevice(o){requests.push(o);return{deviceId:'native-'+model,name:'A&D'};},async connect(){},async disconnect(){disconnects++;},async read(id,s,c){assert.equal(s,p.service);assert.equal(c,p.feature.characteristic);return model==='uc-352ble'?view(0,0,0,0):view(0,0);},async write(...args){writes.push(args);},async writeWithoutResponse(...args){writes.push(args);},async startNotifications(id,s,c,cb){notifications.set(c,cb);},async stopNotifications(id,s,c){notifications.delete(c);}};
 const bluetooth=createCapacitorBluetooth(client);await bluetooth.initialize();const c=await connectAndMedical(model,{targetUserId:'owner',connectionId:'native',bluetooth,onMeasurement:r=>readings.push(r)});notifications.get(p.characteristic)(packet());assert.equal(readings[0].model,model);assert.equal(readings[0].source.transport,'capacitor-ble');assert.deepEqual(requests[0].services,[p.service]);assert.equal(writes.length,0);await c.close();await bluetooth.close();assert.equal(notifications.size,0);assert.equal(disconnects,1);}
});
