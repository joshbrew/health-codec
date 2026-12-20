import test from 'node:test';
import assert from 'node:assert/strict';
import {createHealthApi} from '../dist/api/index.js';
import {polarDevice,standardBleDevice,profileBleDevice,profileSerialDevice,wearDevice} from '../dist/api/local-sources.js';
import {Worker} from 'node:worker_threads';
import {registerHooks} from 'node:module';
import {connectStandardBle,standardBleProfiles} from '../dist/local/standard/index.js';
import {polarUuids} from '../dist/local/polar/index.js';
import {getDeviceProfile} from '../dist/local/devices/index.js';
import {createWearClient} from '../dist/local/wear/index.js';
const tick=()=>new Promise(resolve=>setTimeout(resolve,0)),bytes=(...v)=>new DataView(Uint8Array.from(v).buffer);
class Characteristic extends EventTarget {
  value;starts=0;stops=0;read=()=>bytes(0,0,0,0);write=()=>{};
  async readValue(){return this.read();}async writeValueWithResponse(value){return this.write(value);}async startNotifications(){this.starts++;}async stopNotifications(){this.stops++;}
  emit(value){this.value=value;this.dispatchEvent(new Event('characteristicvaluechanged'));}
}
function deviceHarness(characteristicFor){
  let closes=0;const device=Object.assign(new EventTarget(),{id:crypto.randomUUID(),gatt:{connected:false,async connect(){this.connected=true;return this;},disconnect(){this.connected=false;closes++;device.dispatchEvent(new Event('gattserverdisconnected'));},async getPrimaryService(service){return {getCharacteristic:async key=>characteristicFor(service,key)};}}});
  return {device,get closes(){return closes;}};
}

test('focused local entries resolve their own acquisition path and reuse the grouped factories', async () => {
  const loaded = new Set();
  const hook = registerHooks({
    resolve(specifier, context, next) {
      const result = next(specifier, context);
      if (context.parentURL?.includes('?selected-route')) loaded.add(new URL(result.url).pathname.split('/dist/')[1]);
      return result;
    },
  });
  try {
    for (const [file, route, name, grouped, acquisition] of [
      ['local-heart-rate', 'heart-rate', 'heartRateDevice', 'local', ['local/index.js']],
      ['local-serial', 'serial', 'serialDevice', 'local', ['local/serial.js']],
      ['local-standard-ble', 'standard-ble', 'standardBleDevice', 'local-sources', ['local/standard/client.js']],
      ['local-profile-ble', 'profile-ble', 'profileBleDevice', 'local-sources', ['local/devices/client.js', 'local/devices/profiles.js']],
      ['local-profile-serial', 'profile-serial', 'profileSerialDevice', 'local-sources', ['local/devices/profiles.js', 'local/devices/worker-client.js']],
    ]) {
      const entry = await import(`../dist/api/${file}.js?selected-route`);
      assert.equal(typeof entry[name], 'function');
      assert.deepEqual([...loaded].sort(), ['api/callback.js', ...acquisition].sort());
      loaded.clear();
      const ordinary = await import(`health-codec/api/local/${route}`);
      assert.equal(ordinary[name], (await import(`../dist/api/${grouped}.js`))[name]);
    }
  } finally {
    hook.deregister();
  }
});

test('profile routes share the direct client and worker implementations', async () => {
  const devices = await import('health-codec/local/devices');
  const worker = await import('health-codec/local/devices/worker');
  const registry = await import('../dist/local/devices/profiles.js');
  const ble = await import('../dist/local/devices/client.js');
  const serial = await import('../dist/local/devices/worker-client.js');
  const runtime = await import('../dist/local/devices/worker-runtime.js');
  assert.equal(devices.getDeviceProfile, registry.getDeviceProfile);
  assert.equal(devices.connectDeviceBle, ble.connectDeviceBle);
  assert.equal(worker.connectDeviceSerial, serial.connectDeviceSerial);
  assert.equal(worker.createDeviceWorkerRuntime, runtime.createDeviceWorkerRuntime);
});

test('direct and common standard BLE both reject a second pending owner', async () => {
  const wire = deviceHarness(() => new Characteristic());
  const profile = standardBleProfiles.weight;
  const originalConnect = wire.device.gatt.connect.bind(wire.device.gatt);
  const pending = Promise.withResolvers();
  wire.device.gatt.connect = async () => { await pending.promise; return originalConnect(); };
  const input = { targetUserId: 'owner', connectionId: 'scale', device: wire.device };
  const { standardBleDevice: focused } = await import('health-codec/api/local/standard-ble');
  const direct = connectStandardBle({ ...input, profiles: [profile], onMeasurement() {} });
  const common = createHealthApi({ scale: focused({ weight: profile }) }).device('scale');
  try {
    assert.equal((await common.setup(input)).status, 'source-error');
  } finally {
    pending.resolve();
    await common.disconnect();
    await (await direct).close();
  }
});
test('standard common weight preserves its exact native quantity/status and required features',async()=>{
  const weight=new Characteristic(),feature=new Characteristic(),wire=deviceHarness((_s,key)=>key===standardBleProfiles.weight.characteristic?weight:feature);
  const d=createHealthApi({scale:standardBleDevice({weight:standardBleProfiles.weight})}).device('scale');
  try{assert.equal((await d.setup({targetUserId:'owner',connectionId:'scale',device:wire.device})).status,'ready');const pending=d.getWeight();weight.emit(bytes(0,200,0));const result=await pending;assert.equal(result.status,'ok');assert.equal(result.data.weight.measurement.weight.value,1);assert.equal(result.data.weight.measurement.weight.unit,'kg');assert.strictEqual(result.raw,result.data.weight);assert.ok(d.api.connection().features.weight);assert.equal((await d.getPpg()).status,'unsupported');}finally{await d.disconnect();}
  assert.equal(weight.stops,1);assert.equal(wire.closes,1);
});

test('a standard BLE route keeps the profile selected at construction', async () => {
  const weight = new Characteristic(), feature = new Characteristic();
  const wire = deviceHarness((_service, key) => key === standardBleProfiles.weight.characteristic ? weight : feature);
  const mapping = { weight: standardBleProfiles.weight };
  const definition = standardBleDevice(mapping);
  mapping.weight = standardBleProfiles.bloodPressure;
  const device = await createHealthApi({ scale: definition }).start('scale', {
    targetUserId: 'owner', connectionId: 'scale', device: wire.device,
  });
  try {
    const pending = device.getWeight();
    weight.emit(bytes(0, 200, 0));
    const reading = await pending;
    assert.equal(reading.status, 'ok');
    assert.equal(reading.raw.profileId, 'weight');
  } finally {
    await device.disconnect();
  }
});
test('standard common metric routing ignores unrelated native readings visibly without mislabelling them',async()=>{
  const weight=new Characteristic(),bp=new Characteristic(),feature=new Characteristic();feature.read=()=>bytes(0,0,0,0);
  const wire=deviceHarness((_s,key)=>key===standardBleProfiles.weight.characteristic?weight:key===standardBleProfiles.bloodPressure.characteristic?bp:feature);
  // BP feature is UINT16; the native client validates it separately.
  const bpFeature=new Characteristic();bpFeature.read=()=>bytes(0,0);
  const original=wire.device.gatt.getPrimaryService;wire.device.gatt.getPrimaryService=async service=>({getCharacteristic:async key=>key===standardBleProfiles.bloodPressure.feature.characteristic?bpFeature:(await original(service)).getCharacteristic(key)});
  const d=createHealthApi({multi:standardBleDevice({weight:standardBleProfiles.weight,bloodPressure:standardBleProfiles.bloodPressure})}).device('multi');
  try{await d.setup({targetUserId:'owner',connectionId:'multi',device:wire.device});const pending=d.getWeight();await tick();bp.emit(bytes(0,120,0,80,0,90,0));await tick();weight.emit(bytes(0,200,0));const result=await pending;assert.equal(result.status,'ok');assert.equal(result.raw.profileId,'weight');assert.equal(d.api.bufferStats().ignored,1);}finally{await d.disconnect();}
});
function polarHarness(){
  const control=new Characteristic(),data=new Characteristic(),writes=[];
  control.read=()=>bytes(15,7,2);control.write=value=>{writes.push([...value]);control.emit(bytes(240,value[0],value[1],0,0,...(value[0]===1?[0,1,130,0,1,1,14,0]:[])));};
  return {...deviceHarness((_s,key)=>key===polarUuids.control?control:data),control,data,writes};
}
test('common Polar negotiates explicit settings and completes stop while preserving native bigint acquisition clock',async()=>{
  const wire=polarHarness(),d=createHealthApi({polar:polarDevice({ecg:{measurement:'ecg',sampleRateHz:130,resolutionBits:14}})}).device('polar');
  try{await d.setup({targetUserId:'owner',connectionId:'polar',device:wire.device});assert.equal(wire.writes.length,0);const pending=d.getEcg();await tick();await tick();const frame=bytes(0,...new Array(8).fill(0),0,1,0,0,2,0,0);frame.setBigUint64(1,599616023171427291n,true);wire.data.emit(frame);const result=await pending;assert.equal(result.status,'ok');assert.equal(result.data.ecg.polar.deviceTimeNs,599616023171427291n);assert.deepEqual([...result.data.ecg.channels[0].values],[1,2]);assert.strictEqual(result.data.ecg,result.raw);assert.deepEqual(d.api.connection().activeStreams,[]);assert.deepEqual(wire.writes.map(w=>w[0]),[1,2,3]);}finally{await d.disconnect();}
});
test('common device-profile binding retains original bytes and native packet metadata',async()=>{
  const c=new Characteristic(),wire=deviceHarness(()=>c),d=createHealthApi({muse:profileBleDevice('muse',{ppg:['ppg2']})}).device('muse');
  try{await d.setup({targetUserId:'owner',connectionId:'muse',device:wire.device,streams:['ppg2']});const pending=d.getPpg();await tick();const packet=new Uint8Array(20);packet[1]=7;packet[4]=13;c.emit(new DataView(packet.buffer));const result=await pending;assert.equal(result.status,'ok');assert.equal(result.raw.profileId,'muse');assert.equal(result.raw.packet.counter,7);assert.equal(result.raw.packet.samples.red[0],13);assert.deepEqual(result.raw.packet.raw,packet);assert.strictEqual(result.data.ppg,result.raw);}finally{await d.disconnect();}
});
function wearHarness(){
  const calls=[];return {calls,client:createWearClient({nodes:async()=>({nodes:[]}),async exchange({request}){calls.push(request);if(request.op==='start')return {version:1,ok:true,sessionId:request.sessionId};if(request.op==='read')return {version:1,ok:true,sessionId:request.sessionId,readIndex:request.readIndex,batch:{sessionId:request.sessionId,stream:'samsung.ppg',sequence:0,sampleSequence:0,droppedSamples:3,clock:'samsung-sdk-ms',timestamps:['9223372036854775800'],channels:[{key:'green',unit:'count',values:[null]}],extras:[{GREEN_STATUS:-1}]}};return {version:1,ok:true,discardedQueuedSamples:2,unacknowledgedSamples:1};}})};
}
test('common Wear preserves exact SDK times,missing values,quality/loss and native stop report',async()=>{
  const f=wearHarness(),d=createHealthApi({watch:wearDevice(f.client,{ppg:['samsung.ppg']})}).device('watch');
  try{await d.setup({nodeId:'watch',source:{targetUserId:'owner',connectionId:'wear',deviceId:'watch',transport:'wear'},streams:['samsung.ppg']});assert.equal(f.calls.length,1);const result=await d.getPpg();assert.equal(result.status,'ok');assert.equal(result.raw.timestamps[0],9223372036854775800n);assert.equal(result.raw.valid[0][0],0);assert.ok(Number.isNaN(result.raw.channels[0].values[0]));assert.equal(result.raw.extras[0].GREEN_STATUS,-1);assert.equal(result.raw.droppedSamples,3);assert.strictEqual(result.raw,result.data.ppg);}finally{await d.disconnect();}
  assert.deepEqual(d.api.lastCloseResult,{discardedQueuedSamples:2,unacknowledgedSamples:1});assert.equal(f.calls.filter(c=>c.op==='stop').length,1);
});
test('existing local family definitions reject mismatched settings/streams before setup',()=>{
  assert.throws(()=>polarDevice({ecg:{measurement:'ppg',sampleRateHz:100}}));assert.throws(()=>profileBleDevice('muse',{ppg:['not-a-stream']}));assert.throws(()=>standardBleDevice({weight:standardBleProfiles.weight,activity:standardBleProfiles.weight}));assert.throws(()=>wearDevice(wearHarness().client,{ppg:[]}));assert.ok(getDeviceProfile('muse'));
});
test('common vendor-profile serial uses real worker framing/ACK and releases the worker-owned port',async()=>{
  const worker=new Worker(new URL('./fixtures/profile-api-serial-worker.mjs',import.meta.url)),messages=[],listeners=new Map();let terminated;
  worker.on('message',m=>messages.push(m));
  const workerHandle={postMessage:(m,t)=>worker.postMessage(m,t),terminate:()=>{terminated??=worker.terminate();},addEventListener(type,l){const handler=type==='message'?data=>l({data}):l;listeners.set(l,{type,handler});worker.on(type,handler);},removeEventListener(_type,l){const entry=listeners.get(l);if(entry){worker.off(entry.type,entry.handler);listeners.delete(l);}}};
  const d=createHealthApi({sensor:profileSerialDevice('hegduino',['ppg','events'])}).device('sensor');
  try{assert.equal((await d.setup({targetUserId:'owner',connectionId:'heg',port:{getInfo:()=>({usbVendorId:65535,usbProductId:43})},workerFactory:()=>workerHandle})).status,'ready');
    const stream=d.stream('ppg'),result=(await stream.next()).value;assert.equal(result.status,'ok');assert.equal(result.raw.packet.samples.heg[0],3);assert.equal(result.raw.packet.deviceTime.value,123);assert.strictEqual(result.raw,result.data.ppg);await new Promise(resolve=>setTimeout(resolve,20));assert.equal(messages.filter(m=>m.type==='packets').length,1);await stream.return();
    await d.disconnect();await terminated;const stats=messages.find(m=>m.type==='test-final').stats;assert.equal(stats.opens,1);assert.equal(stats.closes,1);assert.equal(stats.cancels,1);
  }finally{await d.disconnect();await worker.terminate();}
});
