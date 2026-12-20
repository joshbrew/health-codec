import test from'node:test';import assert from'node:assert/strict';
import{createHealthApi}from'../dist/api/index.js';import{helioStrapDevice}from'../dist/local/helio-strap.js';import{createCapacitorBluetooth}from'../dist/local/capacitor.js';import{helioStrapFixture}from'./helio-strap-fixture.mjs';
const tick=()=>new Promise(r=>setTimeout(r,0)),handle=(bounds)=>createHealthApi({strap:helioStrapDevice(bounds)}).device('strap');
test('construction is inert and missing broadcast confirmation returns actionable setup before Bluetooth',async()=>{
 const f=helioStrapFixture(),h=handle();assert.equal(f.calls.length,0);const result=await h.setup({...f.options,heartRatePushEnabled:false});assert.equal(result.status,'action-required');assert.equal(result.action.kind,'bluetooth');assert.match(result.action.description,/Heart Rate Push/);assert.equal(f.calls.length,0);await h.start(f.options);await h.disconnect();
});
test('setup refuses cloud fields,ambiguous booleans and accessor configuration without running getters',async()=>{
 const f=helioStrapFixture();let getters=0;
 for(const extra of [{apiKey:'unused'},{heartRatePushEnabled:'yes'},{get heartRatePushEnabled(){getters++;return true;}}]){
  const h=handle(),input=Object.defineProperties({...f.options},Object.getOwnPropertyDescriptors(extra));await assert.rejects(h.start(input));
 }
 assert.equal(getters,0);assert.equal(f.calls.length,0);assert.throws(()=>helioStrapDevice({maxBufferedReadings:0}));
});
test('common getter preserves native BPM,RR order,contact,energy and host receipt clock',async()=>{
 const f=helioStrapFixture(),h=handle();await h.start(f.options);const reading=h.getHeartRate();await tick();f.characteristic.emit([0x1f,0x58,2,0x34,0x12,0,4,0,2]);const r=await reading;
 assert.equal(r.status,'ok');assert.strictEqual(r.raw,r.data.heartRate);assert.equal(r.raw.hr,600);assert.deepEqual([...r.raw.rrIntervalsMs],[1000,500]);assert.equal(r.raw.sensorContact,'detected');assert.equal(r.raw.energyExpendedKj,0x1234);assert.equal(r.raw.timestamp,1234);assert.equal(r.raw.source.targetUserId,'fixture-owner');assert.equal(h.api.connection().deviceName,f.device.name);assert.equal(f.calls.some(c=>c[0]==='disconnect'),false);await h.disconnect();
});
test('ordinary BPM packets do not invent RR,HRV,raw optical data or energy',async()=>{
 const f=helioStrapFixture(),h=handle();await h.start(f.options);const p=h.getHeartRate();await tick();f.characteristic.emit([0,72]);const r=await p;assert.equal(r.raw.rrIntervalsMs.length,0);assert.equal(r.raw.energyExpendedKj,undefined);assert.equal(r.raw.sensorContact,'not-supported');assert.equal((await h.getHrv()).status,'unsupported');assert.equal((await h.getPpg()).status,'unsupported');await h.disconnect();
});
test('explicit chooser asks only for the standard heart-rate service,not a guessed device name',async()=>{
 const f=helioStrapFixture(),h=handle();await h.start({...f.options,device:undefined,bluetooth:f.bluetooth});assert.deepEqual(f.calls[0],['chooser',{filters:[{services:['heart_rate']}]}]);assert.ok(f.calls.some(c=>c[0]==='service'&&c[1]==='heart_rate'));assert.ok(f.calls.some(c=>c[0]==='characteristic'&&c[1]==='heart_rate_measurement'));await h.disconnect();
});
test('stream cancellation closes the owned radio once and stale notifications cannot deliver data',async()=>{
 const f=helioStrapFixture(),h=handle();await h.start(f.options);const c=new AbortController(),pending=h.getHeartRate({signal:c.signal});await tick();c.abort();assert.equal((await pending).status,'aborted');await tick();f.characteristic.emit([0,90]);await h.disconnect();assert.equal(f.calls.filter(c=>c[0]==='disconnect').length,1);assert.equal(f.calls.filter(c=>c[0]==='stopNotifications').length,1);
});
test('malformed notifications and passive overflow fail visibly instead of growing a history queue',async()=>{
 for(const overflow of [false,true]){const f=helioStrapFixture(),h=handle({maxBufferedReadings:1});await h.start(f.options);f.characteristic.emit(overflow?[0,70]:[0x10,70]);if(overflow)f.characteristic.emit([0,71]);await tick();await tick();assert.equal(f.calls.filter(c=>c[0]==='disconnect').length,1);assert.equal((await h.getHeartRate()).status,'source-error');await h.disconnect();}
});
test('same device handle uses the injected Capacitor transport and exact normalized UUIDs without importing its plugin',async()=>{
 const f=helioStrapFixture(),bluetooth=createCapacitorBluetooth(f.native),h=handle();assert.equal(f.calls.length,0);await bluetooth.initialize();await h.start({...f.options,device:undefined,bluetooth});const p=h.getHeartRate();await tick();f.emitNative([0x16,70,0,4]);const r=await p;assert.equal(r.raw.hr,70);assert.equal(r.raw.rrIntervalsMs[0],1000);assert.equal(r.raw.source.transport,'capacitor-ble');assert.deepEqual(f.calls.find(c=>c[0]==='nativeStart').slice(1),['0000180d-0000-1000-8000-00805f9b34fb','00002a37-0000-1000-8000-00805f9b34fb']);await h.disconnect();await bluetooth.close();assert.equal(f.calls.filter(c=>c[0]==='nativeDisconnect').length,1);
});
