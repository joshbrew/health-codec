import test from 'node:test';
import assert from 'node:assert/strict';
import {createHealthApi} from '../dist/api/index.js';
import {callbackDevice,heartRateDevice,serialDevice} from '../dist/api/local.js';
const tick=()=>new Promise(resolve=>setTimeout(resolve,0));
const value=(kind='ppg')=>({kind,values:new Int32Array([0,-10,15]),clockId:'device-native'});
function fixture(extra={},apiOptions={}){
  let events,life,closed=0,starts=0,stops=0,opens=0;
  const native={closed:false,async close(){if(this.closed)return;this.closed=true;closed++;events.fail();},settings:()=>({unit:'count'})};
  const source=callbackDevice({id:'fixture-local',transport:'bluetooth',
    connect:async(_input,callbacks,signal)=>{opens++;events=callbacks;life=signal;return native;},
    retainedBytes:reading=>reading.values.buffer.byteLength,
    routes:{ppg:{select:reading=>reading.kind==='ppg'?reading:undefined,start:()=>{starts++;},stop:()=>{stops++;return {discardedSamples:0};}}},...extra});
  const handle=createHealthApi({sensor:source},apiOptions).device('sensor');
  return {handle,native,get events(){return events;},get signal(){return life;},get closed(){return closed;},get starts(){return starts;},get stops(){return stops;},get opens(){return opens;}};
}
test('callback source construction is inert and setup exposes the concrete native session',async()=>{
  const f=fixture();assert.equal(f.opens,0);assert.throws(()=>f.handle.api.connection());
  await f.handle.setup({deviceId:'fixture'});assert.equal(f.opens,1);assert.strictEqual(f.handle.api.connection(),f.native);assert.deepEqual(f.handle.api.connection().settings(),{unit:'count'});
  assert.equal((await f.handle.getSleep()).status,'unsupported');await f.handle.disconnect();assert.equal(f.closed,1);
});
test('one-shot common getter preserves native objects/buffers and completes its stop before returning',async()=>{
  const f=fixture();await f.handle.setup({});const raw=value(),pending=f.handle.getPpg();await tick();const credit=f.events.push(raw);const result=await pending;
  assert.equal(result.status,'ok');assert.strictEqual(result.raw,raw);assert.strictEqual(result.data.ppg.values,raw.values);await credit;
  assert.equal(f.starts,1);assert.equal(f.stops,1);assert.deepEqual(f.handle.api.lastStopResult,{discardedSamples:0});assert.equal(f.closed,0);assert.equal(f.handle.api.bufferStats().retainedReadings,0);await f.handle.disconnect();
});
test('stream consumer holds producer credit until next pull; normal return stops sampling without aborting the session',async()=>{
  const f=fixture();await f.handle.setup({});const stream=f.handle.stream('ppg'),next=stream.next();await tick();let acked=false;
  const credit=f.events.push(value()).then(()=>acked=true);assert.equal((await next).value.status,'ok');await tick();assert.equal(acked,false);assert.equal(f.handle.api.bufferStats().retainedReadings,1);
  const second=stream.next();await tick();assert.equal(acked,true);const raw=value();const secondCredit=f.events.push(raw);assert.strictEqual((await second).value.raw,raw);
  await stream.return();await secondCredit;await credit;assert.equal(f.stops,1);assert.equal(f.signal.aborted,false);assert.equal(f.native.closed,false);await f.handle.disconnect();
});
test('only one common reader owns the physical session at a time',async()=>{
  const f=fixture();await f.handle.setup({});const first=f.handle.getPpg();await tick();const busy=await f.handle.getPpg();assert.equal(busy.code,'busy');assert.equal(f.starts,1);
  const credit=f.events.push(value());await first;await credit;await f.handle.disconnect();
});
test('passive sources retain bounded pre-read values and preserve their order',async()=>{
  const f=fixture({maxBufferedReadings:2});await f.handle.setup({});const a=value(),b=value();a.values[0]=1;b.values[0]=2;const credits=[f.events.push(a),f.events.push(b)];
  assert.equal(f.handle.api.bufferStats().retainedReadings,2);assert.strictEqual((await f.handle.getPpg()).raw,a);assert.strictEqual((await f.handle.getPpg()).raw,b);await Promise.all(credits);await f.handle.disconnect();
});
test('overflow closes the source visibly, frees retained credit, and never silently replaces an older sample',async()=>{
  const f=fixture({maxBufferedReadings:1});await f.handle.setup({});const credit=f.events.push(value());await assert.rejects(f.events.push(value()),error=>error.code==='capacity');await credit;await tick();
  assert.equal(f.closed,1);const stats=f.handle.api.bufferStats();assert.equal(stats.retainedReadings,0);assert.equal(stats.discarded,1);assert.equal((await f.handle.getPpg()).code,'closed');await f.handle.disconnect();
});
test('retained byte limit counts the complete backing allocation of a narrow view',async()=>{
  const f=fixture({maxBufferedBytes:100});await f.handle.setup({});const raw=value();raw.values=new Int32Array(new ArrayBuffer(1024),0,1);
  await assert.rejects(f.events.push(raw),error=>error.code==='capacity');await tick();assert.equal(f.closed,1);await f.handle.disconnect();
});
test('native disconnect wakes a pending read and diagnostics exclude native exception text',async()=>{
  const f=fixture();await f.handle.setup({});const pending=f.handle.getPpg();await tick();f.events.fail(new Error('private-patient-token'));
  const result=await pending;assert.equal(result.status,'source-error');assert.ok(!JSON.stringify(result).includes('private-patient-token'));await tick();assert.equal(f.closed,1);await f.handle.disconnect();
});
test('read cancellation releases the physical session and pending callback credits',async()=>{
  const f=fixture();await f.handle.setup({});const controller=new AbortController(),pending=f.handle.getPpg({signal:controller.signal});await tick();controller.abort();
  assert.equal((await pending).status,'aborted');await tick();assert.equal(f.signal.aborted,true);assert.equal(f.closed,1);await f.handle.disconnect();
});
test('per-pull timeout closes callback acquisition before the consumer resumes the iterator',async()=>{
  const f=fixture({}, {timeoutMs:15});await f.handle.setup({});const stream=f.handle.stream('ppg');assert.equal((await stream.next()).value.status,'deadline');await tick();assert.equal(f.closed,1);assert.equal((await stream.next()).done,true);await f.handle.disconnect();
});
test('selector failure after dequeue releases its credit and does not retain a lost reading',async()=>{
  const f=fixture({routes:{ppg:{select:()=>{throw new Error('private');}}}});await f.handle.setup({});const credit=f.events.push(value());const result=await f.handle.getPpg();await credit;await tick();
  assert.equal(result.status,'source-error');assert.equal(f.handle.api.bufferStats().retainedBytes,0);assert.equal(f.closed,1);await f.handle.disconnect();
});
test('failed native stop closes the session rather than leaving an unobserved active sensor',async()=>{
  const f=fixture({routes:{ppg:{select:reading=>reading,stop:()=>{throw Error('stop failed');}}}});await f.handle.setup({});const result=f.handle.getPpg();await tick();const credit=f.events.push(value());
  assert.equal((await result).status,'source-error');await credit;await tick();assert.equal(f.closed,1);await f.handle.disconnect();
});
test('late ignored-cancellation setup closes its native connection and prevents overlapping opens',async()=>{
  let finish,opens=0,closes=0;
  const definition=callbackDevice({id:'late',transport:'serial',connect:()=>{opens++;return new Promise(resolve=>finish=resolve);},retainedBytes:()=>0,routes:{ppg:{select:r=>r}}});
  const handle=createHealthApi({late:definition},{setupTimeoutMs:10}).device('late');assert.equal((await handle.setup({})).status,'deadline');assert.equal((await handle.setup({})).code,'busy');assert.equal(opens,1);
  finish({closed:false,close(){closes++;}});await tick();await tick();assert.equal(closes,1);await handle.disconnect();
});

test('callback ownership holds through asynchronous close and preserves the original cleanup receipt', async () => {
  let callbacks, completeClose, opens = 0, closes = 0;
  const receipt = { forced: true, queuedSamples: 3 };
  const definition = callbackDevice({
    id: 'cleanup-fixture', transport: 'serial', retainedBytes: () => 0,
    routes: { ppg: { select: reading => reading } },
    async connect(_input, events) {
      callbacks = events;
      opens++;
      return {
        closed: false,
        close() {
          closes++;
          return new Promise(resolve => { completeClose = () => resolve(receipt); });
        },
      };
    },
  });
  const device = await createHealthApi({ sensor: definition }).start('sensor', {});
  callbacks.fail();
  const closing = device.disconnect();
  await tick();
  assert.equal((await definition.setup({}, { signal: new AbortController().signal }).catch(error => error)).code, 'busy');
  assert.deepEqual([opens, closes], [1, 1]);
  assert.equal(device.api.lastCloseResult, undefined);
  completeClose();
  await closing;
  assert.strictEqual(device.api.lastCloseResult, receipt);
});
test('local route registration and buffer bounds fail before opening any device',()=>{
  for(const metrics of [[],['ppg','ppg'],['invalid']])assert.throws(()=>serialDevice(metrics));
  assert.throws(()=>heartRateDevice({maxBufferedReadings:0}));assert.throws(()=>fixture({maxBufferedBytes:Infinity}));
});

class HrCharacteristic extends EventTarget {
  value;starts=0;stops=0;
  async startNotifications(){this.starts++;}
  async stopNotifications(){this.stops++;}
  emit(bytes){this.value=new DataView(Uint8Array.from(bytes).buffer);this.dispatchEvent(new Event('characteristicvaluechanged'));}
}
function heartRateHarness(){
  const characteristic=new HrCharacteristic();let disconnects=0;
  const gatt={connected:false,async connect(){this.connected=true;return this;},disconnect(){this.connected=false;disconnects++;},async getPrimaryService(){return {getCharacteristic:async()=>characteristic};}};
  const device=Object.assign(new EventTarget(),{id:'fixture-strap',name:'Fixture',gatt});return {characteristic,device,get disconnects(){return disconnects;}};
}
test('real BLE heart-rate adapter uses common setup/getter and retains RR/contact/receipt clock fields',async()=>{
  const f=heartRateHarness(),handle=createHealthApi({strap:heartRateDevice()}).device('strap');
  await handle.setup({targetUserId:'owner',connectionId:'strap',device:f.device,clock:()=>1000});const pending=handle.getHeartRate();await tick();f.characteristic.emit([0x16,72,0,4]);
  const result=await pending;assert.equal(result.status,'ok');assert.equal(result.data.heartRate.hr,72);assert.equal(result.data.heartRate.sensorContact,'detected');assert.equal(result.data.heartRate.rrIntervalsMs[0],1000);assert.equal(result.data.heartRate.timestamp,1000);assert.strictEqual(result.raw,result.data.heartRate);assert.equal((await handle.getHrv()).status,'unsupported');
  await handle.disconnect();assert.equal(f.disconnects,1);assert.equal(f.characteristic.stops,1);
});
test('real passive BLE notifications overflow visibly and disconnect their owned GATT link',async()=>{
  const f=heartRateHarness(),handle=createHealthApi({strap:heartRateDevice({maxBufferedReadings:1})}).device('strap');await handle.setup({targetUserId:'owner',connectionId:'strap',device:f.device});
  f.characteristic.emit([0,70]);f.characteristic.emit([0,71]);await tick();await tick();assert.equal(f.disconnects,1);assert.equal(handle.api.bufferStats().discarded,1);assert.equal((await handle.getHeartRate()).code,'closed');await handle.disconnect();
});
