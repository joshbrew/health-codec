import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
import {EventEmitter} from 'node:events';
import {Worker} from 'node:worker_threads';
import {createHealthApi} from '../dist/api/index.js';
import {bangleDevice,serialDevice} from '../dist/api/local.js';
import {bangleStreams} from '../dist/local/bangle/index.js';
const tick=()=>new Promise(resolve=>setTimeout(resolve,0));
const values={ppg:{raw:-12.5,filt:2.25,bpm:72.5,confidence:99},heartRate:{bpm:75,confidence:88},accelerometer:{x:0,y:-.25,z:1},magnetometer:{x:1,y:2,z:3,dx:0,dy:0,dz:0,heading:90},pressure:{temperature:23.5,pressure:1000,altitude:10}};
function watchHarness(){
  const context=createContext({});runInContext(readFileSync(new URL('../watch/healthcodec.app.js',import.meta.url),'utf8'),context);
  const sensors=Object.assign(new EventEmitter(),{setHRMPower(){},setCompassPower(){},setBarometerPower(){}}),timers=new Map(),commands=[];
  let listener,failed,now=100000,timerId=0,closes=0;
  const app=context.HealthCodecBangleCompanion({Bangle:sensors,board:'BANGLEJS2',firmware:'2v29',time:()=>now/1000,write:bytes=>listener?.(Uint8Array.from(bytes)),setInterval:fn=>{timers.set(++timerId,fn);return timerId;},clearInterval:id=>timers.delete(id),status(){}});
  const transport={deviceId:'simulated-bangle',deviceName:'Synthetic Bangle',kind:'synthetic',listen(data,error){listener=data;failed=error;return ()=>{listener=failed=undefined;};},async write(bytes){const command=String.fromCharCode(...bytes);commands.push(JSON.parse(command.slice(6)));app.receive(command);},close(){closes++;app.disconnect();}};
  return {transport,commands,get closes(){return closes;},emit(stream){now+=40;sensors.emit(bangleStreams[stream].event,values[stream]);for(let n=0;n<3;n++){now+=100;for(const fn of [...timers.values()])fn();}},drop(){app.disconnect();failed?.(new Error('synthetic radio disconnect'));}};
}
test('real companion/native Bangle protocol streams through the common API with ACK backpressure and clean stop', {timeout:3000},async t=>{
  const watch=watchHarness(),handle=createHealthApi({watch:bangleDevice()}).device('watch');t.after(()=>handle.disconnect());
  await handle.setup({targetUserId:'owner',connectionId:'watch-session',transport:watch.transport});const stream=handle.stream('ppg'),first=stream.next();await tick();await tick();watch.emit('ppg');
  const result=(await first).value;assert.equal(result.status,'ok');assert.equal(result.data.ppg.stream,'ppg');assert.equal(result.data.ppg.channels[0].values[0],-12.5);assert.equal(result.data.ppg.channels[0].unit,'count');assert.match(result.data.ppg.clockId,/^bangle-system:/);assert.strictEqual(result.raw,result.data.ppg);
  await tick();assert.equal(watch.commands.filter(c=>c.op==='ack').length,0);const second=stream.next();await tick();await tick();assert.equal(watch.commands.filter(c=>c.op==='ack').length,1);watch.emit('ppg');assert.equal((await second).value.status,'ok');
  await stream.return();assert.equal(handle.api.connection().closed,false);assert.equal(handle.api.connection().activeStreams.length,0);assert.equal(typeof handle.api.lastStopResult.discardedSamples,'number');assert.equal(watch.closes,0);await handle.disconnect();assert.equal(watch.closes,1);
});
test('Bangle sequential one-shot metric reads restart deliberately and retain each native event/channel shape', {timeout:3000},async t=>{
  const watch=watchHarness(),handle=createHealthApi({watch:bangleDevice()}).device('watch');t.after(()=>handle.disconnect());await handle.setup({targetUserId:'owner',connectionId:'watch-session',transport:watch.transport});
  for(const [metric,method]of [['accelerometer','getAccelerometer'],['magnetometer','getMagnetometer'],['pressure','getPressure'],['heartRate','getHeartRate'],['ppg','getPpg']]){
    const pending=handle[method]();await tick();await tick();watch.emit(metric);const result=await pending;assert.equal(result.status,'ok');assert.equal(result.data[metric].stream,metric);assert.equal(handle.api.connection().activeStreams.length,0);
  }
  assert.equal(watch.commands.filter(c=>c.op==='start').length,5);assert.equal(watch.commands.filter(c=>c.op==='stop').length,5);assert.equal((await handle.getEeg()).status,'unsupported');
});
test('Bangle physical disconnect terminates a pending common read without leaking protocol errors', {timeout:3000},async t=>{
  const watch=watchHarness(),handle=createHealthApi({watch:bangleDevice()}).device('watch');t.after(()=>handle.disconnect());await handle.setup({targetUserId:'owner',connectionId:'watch-session',transport:watch.transport});
  const pending=handle.getPpg();await tick();watch.drop();assert.equal((await pending).status,'source-error');await tick();assert.equal(watch.closes,1);
});

class WorkerAdapter extends EventTarget {
  constructor(){super();this.messages=[];this.waiters=[];this.worker=new Worker(new URL('./fixtures/local-api-serial-worker.mjs',import.meta.url));
    this.worker.on('message',data=>{this.messages.push(data);for(const wait of [...this.waiters])if(wait.type===data.type){this.waiters.splice(this.waiters.indexOf(wait),1);wait.resolve(data);}this.dispatchEvent(new MessageEvent('message',{data}));});
    this.worker.on('error',error=>{const event=new Event('error');Object.defineProperty(event,'message',{value:error.message});this.dispatchEvent(event);});
  }
  postMessage(message){this.worker.postMessage(message);}
  terminate(){this.terminated??=this.worker.terminate();return this.terminated;}
  async stats(){const response=new Promise(resolve=>this.waiters.push({type:'test-stats',resolve}));this.postMessage({type:'test-stats'});return (await response).stats;}
}
const serialSetup=worker=>({targetUserId:'owner',connectionId:'serial-session',deviceId:'synthetic-port',open:{baudRate:115200},profile:'interleaved',settings:{sampleRateHz:100,channels:[{key:'red',unit:'count'}],format:'int16',littleEndian:true},batchSamples:2,maxInFlight:1,processing:{channels:{red:[{type:'moving-average',samples:3}]}},port:{getInfo:()=>({usbVendorId:65535,usbProductId:42}),readable:null,open(){throw Error('Must open only in worker');},close(){throw Error('Must close only in worker');}},workerFactory:()=>worker});
test('actual serial acquisition/filter worker keeps its ACK held across common stream consumption', {timeout:4000},async t=>{
  const worker=new WorkerAdapter(),handle=createHealthApi({raw:serialDevice(['ppg'])}).device('raw');t.after(async()=>{await handle.disconnect();await worker.terminate();});
  await handle.setup(serialSetup(worker));const stream=handle.stream('ppg'),result=(await stream.next()).value;assert.equal(result.status,'ok');assert.deepEqual([...result.data.ppg.channels[0].values],[0,1]);assert.equal(result.data.ppg.processing.invalidSamples,0);assert.deepEqual(result.data.ppg.processing.transformedChannels,['red']);assert.equal(result.data.ppg.clockId,'host-estimated:serial-session');assert.strictEqual(result.raw,result.data.ppg);
  await worker.stats();assert.equal(worker.messages.filter(m=>m.type==='block').length,1);const next=await stream.next();assert.equal(next.value.status,'ok');assert.equal(next.value.data.ppg.sequence,1);await stream.return();
  await handle.disconnect();await worker.terminated;const stats=worker.messages.find(m=>m.type==='test-final-stats').stats;assert.equal(stats.opens,1);assert.equal(stats.closes,1);assert.equal(stats.cancels,1);
});
test('serial common one-shot reads preserve worker filter state and continue using the same owned connection', {timeout:4000},async t=>{
  const worker=new WorkerAdapter(),handle=createHealthApi({raw:serialDevice(['ppg','accelerometer'])}).device('raw');t.after(async()=>{await handle.disconnect();await worker.terminate();});
  await handle.setup(serialSetup(worker));const first=await handle.getPpg(),second=await handle.getAccelerometer();assert.equal(first.status,'ok');assert.equal(second.status,'ok');assert.equal(first.data.ppg.sequence,0);assert.equal(second.data.accelerometer.sequence,1);assert.deepEqual([...second.data.accelerometer.channels[0].values],[2,4]);assert.equal(handle.api.connection().closed,false);
});
