import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCapacitorBluetooth, normalizeBleUuid, type CapacitorBleClient } from '../src/local/capacitor.js';
import { connectHeartRate } from '../src/local/bluetooth-heart-rate.js';
import { connectDeviceBle } from '../src/local/devices/client.js';
import { connectStandardBle } from '../src/local/standard/client.js';
import { standardBleProfiles } from '../src/local/standard/profiles.js';
import { openBangleBluetooth } from '../src/local/bangle/bluetooth.js';
function fake() {
  const notifications = new Map<string,(v:DataView)=>void>(), writes: Uint8Array[] = [], requested:any[] = [];
  let disconnects = 0, initialized = 0, disconnected: (()=>void) | undefined;
  const client: CapacitorBleClient = {
    async initialize(){ initialized++; }, async isEnabled(){return true;}, async requestDevice(o){requested.push(o);return {deviceId:'native-test',name:'Sensor'};},
    async connect(id,callback){disconnected=()=>callback?.(id);}, async disconnect(){disconnects++;},
    async read(){return new DataView(new ArrayBuffer(2));}, async write(id,s,c,v){writes.push(new Uint8Array(v.buffer,v.byteOffset,v.byteLength).slice());}, async writeWithoutResponse(id,s,c,v){writes.push(new Uint8Array(v.buffer,v.byteOffset,v.byteLength).slice());},
    async startNotifications(id,s,c,callback){notifications.set(c,callback);}, async stopNotifications(id,s,c){notifications.delete(c);}
  };
  return { client, notifications, writes, requested, get disconnects(){return disconnects;}, get initialized(){return initialized;}, drop(){disconnected?.();}, emit(v:DataView, key=[...notifications.keys()][0]){notifications.get(key)!(v);} };
}
async function selected(f= fake(), settings={}) { const bluetooth=createCapacitorBluetooth(f.client,settings); await bluetooth.initialize(); const device=await bluetooth.requestDevice({filters:[{services:['heart_rate']}]}); return {f,bluetooth,device}; }
test('Capacitor construction is passive; explicit permission init and faithful UUID/filter mapping',async()=>{
  const f=fake(), bluetooth=createCapacitorBluetooth(f.client); assert.equal(f.initialized,0);
  await assert.rejects(bluetooth.requestDevice({filters:[{services:['heart_rate']}]}),/initialize/); await bluetooth.initialize();
  await assert.rejects(bluetooth.requestDevice({filters:[{namePrefix:'A'},{namePrefix:'B'}]}),/exactly one/);
  await bluetooth.requestDevice({filters:[{services:['heart_rate']}],optionalServices:['180f']}); assert.deepEqual(f.requested[0].services,['0000180d-0000-1000-8000-00805f9b34fb']); assert.equal(normalizeBleUuid('2a37'),'00002a37-0000-1000-8000-00805f9b34fb'); assert.throws(()=>normalizeBleUuid('unknown_name')); await bluetooth.close();
});
test('Actual HR client runs through native facade; sliced views and transport identity survive',async()=>{
  const {f,bluetooth}=await selected(); const readings:any[]=[];
  const connection=await connectHeartRate({bluetooth,targetUserId:'participant',connectionId:'hr',onMeasurement:p=>readings.push(p)});
  const data=Uint8Array.of(99,0,72,88); f.emit(new DataView(data.buffer,1,2)); assert.equal(readings[0].hr,72); assert.equal(readings[0].source.transport,'capacitor-ble');
  await connection.close(); await bluetooth.close(); assert.equal(f.disconnects,1);
});
test('Standard BLE mandatory feature read and indication work on native facade',async()=>{
  const {f,bluetooth}=await selected(); const readings:any[]=[];
  const session=await connectStandardBle({bluetooth,profiles:[standardBleProfiles.bloodPressure],targetUserId:'u',connectionId:'bp',onMeasurement:r=>{readings.push(r);}});
  f.emit(new DataView(Uint8Array.of(0,120,0,80,0,90,0).buffer)); await new Promise(r=>setTimeout(r,0)); assert.equal(readings.length,1); assert.equal(session.source.transport,'capacitor-ble'); await session.close(); await bluetooth.close();
});
test('Bangle Nordic UART writes are ordered through native facade',async()=>{
  const {f,bluetooth}=await selected(); const session=await openBangleBluetooth({bluetooth,timeoutMs:100});
  assert.equal(session.kind,'capacitor-ble'); await session.write(new Uint8Array(45).fill(7)); assert.deepEqual(f.writes.map(b=>b.length),[20,20,5]); await session.close(); await bluetooth.close();
});
test('Every new BLE profile shares native lifecycle; subscribe explicitly, start explicitly',async()=>{
  for (const [profile,streams,settings] of [['blueberry2',['long','short'],{}],['muse',['eeg0','telemetry'],{}],['ganglion',['data'],{ganglionMode:'legacy-delta'}],['nrf5x',['eeg','ppg'],{}],['hegduino',['data'],{}],['cognixion-one',['data'],{}],['freeeeg16',['data'],{}],['espruino',['data'],{}]] as const) {
    const {f,bluetooth}=await selected(); const session=await connectDeviceBle({profile,streams,settings,bluetooth,targetUserId:'u',connectionId:profile,onReading(){}});
    assert.equal(f.notifications.size,streams.length); assert.equal(f.writes.length,0); assert.equal(session.source.transport,'capacitor-ble'); await session.close(); await bluetooth.close(); assert.equal(f.disconnects,1);
  }
});
test('Native GATT rejects a second owner across adapter instances and releases completed ownership',async()=>{
  const f=fake(), a=await selected(f), b=createCapacitorBluetooth(f.client); await b.initialize(); await a.device.gatt!.connect();
  await assert.rejects(b.requestDevice({filters:[{namePrefix:'Sensor'}]}),/owned/); await a.bluetooth.close(); const device=await b.requestDevice({filters:[{namePrefix:'Sensor'}]}); await device.gatt!.connect(); await b.close(); assert.equal(f.disconnects,2);
});
test('Native notification setup failure releases the owned connection',async()=>{
  const f=fake(); f.client.startNotifications=async()=>{throw new Error('denied');}; const {bluetooth}=await selected(f);
  await assert.rejects(connectHeartRate({bluetooth,targetUserId:'u',connectionId:'c',onMeasurement(){}}),/denied/); await bluetooth.close(); assert.equal(f.disconnects,1);
});
test('Native timeout quarantines pending connects, disconnects late completion and never emits late samples',async()=>{
  const f=fake(); let finish!:()=>void; f.client.connect=()=>new Promise(resolve=>{finish=resolve;});
  const {bluetooth,device}=await selected(f,{operationTimeoutMs:15}); await assert.rejects(device.gatt!.connect(),/timed out/);
  await assert.rejects(bluetooth.requestDevice({filters:[{namePrefix:'Sensor'}]}),/owned/); finish(); await new Promise(r=>setTimeout(r,5)); assert.equal(f.disconnects,2); await bluetooth.close();
});
test('Native operation queue is bounded and bytes are copied before asynchronous writes',async()=>{
  const f=fake(); let finish!:()=>void; f.client.read=()=>new Promise(resolve=>{finish=()=>resolve(new DataView(new ArrayBuffer(1)));});
  const {bluetooth,device}=await selected(f,{maxPendingOperations:1}); await device.gatt!.connect(); const c=await (await device.gatt!.getPrimaryService('180d')).getCharacteristic('2a37');
  const pending=c.readValue(); await new Promise(r=>setTimeout(r,0)); await assert.rejects(c.readValue(),/queue is full/); finish(); await pending;
  const bytes=Uint8Array.of(1,2); const write=c.writeValueWithResponse(bytes); bytes[0]=99; await write; assert.deepEqual(f.writes[0],Uint8Array.of(1,2)); await bluetooth.close();
});
test('Oversized native notifications fail closed and explicit radio drop closes consumers',async()=>{
  const f=fake(), errors:any[]=[]; const {bluetooth}=await selected(f,{maxNotificationBytes:2,onError:e=>errors.push(e)});
  const session=await connectHeartRate({bluetooth,targetUserId:'u',connectionId:'c',onMeasurement(){}}); f.emit(new DataView(new ArrayBuffer(3))); await new Promise(r=>setTimeout(r,0)); assert.equal(session.closed,true); assert.equal(errors.length,1); await bluetooth.close();
});
test('Slow BLE consumers overflow visibly rather than accumulating sensor history',async()=>{
  const {f,bluetooth}=await selected(), errors:any[]=[]; let release!:()=>void;
  const session=await connectDeviceBle({profile:'blueberry',streams:['data'],bluetooth,targetUserId:'u',connectionId:'bb',maxPendingReadings:1,onReading:()=>new Promise<void>(resolve=>{release=resolve;}),onError:e=>errors.push(e)});
  for(let i=0;i<4;i++)f.emit(new DataView(new ArrayBuffer(14))); assert.equal(session.closed,true); assert.equal(errors.length,1); release(); await bluetooth.close();
});
test('Native discovered characteristics expose UART capabilities and negotiated MTU',async()=>{
  const f=fake(); f.client.getServices=async()=>[{uuid:'180d',characteristics:[{uuid:'2a37',properties:{writeWithoutResponse:true}}]}]; f.client.getMtu=async()=>64;
  const {bluetooth,device}=await selected(f); await device.gatt!.connect(); const c=await (await device.gatt!.getPrimaryService('180d')).getCharacteristic('2a37'); assert.equal(c.properties!.writeWithoutResponse,true);assert.equal(await bluetooth.getMtu(device.id),64);
  await assert.rejects(device.gatt!.getPrimaryService('180f'),/absent/); await bluetooth.close();
});
test('Native radio disconnect closes an owned acquisition exactly once',async()=>{
  const {f,bluetooth}=await selected(); const reasons:string[]=[];
  const session=await connectDeviceBle({profile:'blueberry',streams:['data'],bluetooth,targetUserId:'u',connectionId:'c',onReading(){},onDisconnect:r=>reasons.push(r)});
  f.drop(); f.drop(); assert.equal(session.closed,true); assert.deepEqual(reasons,['device']); await bluetooth.close();assert.equal(f.disconnects,0);
});
test('Browser profile timeout quarantines its device until late setup is released',async()=>{
  const device=new EventTarget() as EventTarget & {id:string;gatt:any};device.id='late-browser-profile';let resolve!:()=>void,disconnects=0;
  device.gatt={connected:false,connect:()=>new Promise(r=>{resolve=()=>{device.gatt.connected=true;r(device.gatt);};}),disconnect(){device.gatt.connected=false;disconnects++;},async getPrimaryService(){throw new Error('not reached');}};
  const options={device,profile:'blueberry',streams:['data'],targetUserId:'u',connectionId:'late',onReading(){},operationTimeoutMs:10};
  await assert.rejects(connectDeviceBle(options),/timed out|closed/);await assert.rejects(connectDeviceBle({...options,connectionId:'other'}),/owned/);resolve();await new Promise(r=>setTimeout(r,0));assert.equal(disconnects,1);
});
