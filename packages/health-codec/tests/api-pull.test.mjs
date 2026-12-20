import test from 'node:test';
import assert from 'node:assert/strict';
import {createHealthApi} from '../dist/api/index.js';
import {pullDevice} from '../dist/api/local.js';
import {pullDevice as leafPull} from '../dist/api/pull.js';
import {LocalDeviceError as leafError} from '../dist/api/callback.js';
import {LocalDeviceError as localError} from '../dist/api/local.js';
test('registration barrel and lean pull entry share one runtime engine and callback error identity',()=>{assert.equal(pullDevice,leafPull);assert.equal(localError,leafError);});
const tick=ms=>new Promise(resolve=>setTimeout(resolve,ms??0));
test('independent native reader keys allow concurrent grouped getters without merging clocks or raw values',async()=>{
  const a={clockId:'ring-a',values:new Float32Array([1])},b={clockId:'ring-b',values:new Float64Array([2])};
  const f=fixture({options:{routes:{eeg:{readerKey:'a',read:async()=>a,select:r=>r},emg:{readerKey:'b',read:async()=>b,select:r=>r}}}});
  try{await f.handle.setup({});const r=await f.handle.getData({eeg:undefined,emg:undefined});assert.equal(r.status,'complete');assert.strictEqual(r.data.eeg,a);assert.strictEqual(r.data.emg,b);assert.notEqual(r.raw.eeg.clockId,r.raw.emg.clockId);}finally{await f.handle.disconnect();}
});
test('a yielded native stream holds only its own reader key while another socket remains usable',async()=>{
  const f=fixture({options:{routes:{eeg:{readerKey:'a',read:async()=>block(),select:r=>r},emg:{readerKey:'b',read:async()=>block(),select:r=>r},ecg:{readerKey:'a',read:async()=>block(),select:r=>r}}}});
  await f.handle.setup({});const stream=f.handle.stream('eeg');try{assert.equal((await stream.next()).value.status,'ok');assert.equal((await f.handle.getEcg()).code,'busy');assert.equal((await f.handle.getEmg()).status,'ok');assert.equal(f.closes,0);await stream.return();assert.equal((await f.handle.getEcg()).status,'ok');}finally{await stream.return();await f.handle.disconnect();}
});
test('a fault in one independent native socket closes the shared physical owner and terminates other leases',async()=>{
  const f=fixture({options:{routes:{eeg:{readerKey:'a',read:async()=>block(),select:r=>r},emg:{readerKey:'b',read:async()=>{throw new Error('native-fault');},select:r=>r}}}});
  await f.handle.setup({});const stream=f.handle.stream('eeg');try{assert.equal((await stream.next()).value.status,'ok');assert.equal((await f.handle.getEmg()).status,'source-error');await tick();assert.equal(f.closes,1);const after=await stream.next();assert.ok(after.done||['closed','source-error','aborted'].includes(after.value.status));}finally{await stream.return();await f.handle.disconnect();}
});
test('invalid reader identities reject before a physical source can open',()=>{for(const readerKey of ['',123,'a\0b','a'.repeat(257)])assert.throws(()=>fixture({options:{routes:{eeg:{readerKey,read:async()=>block(),select:r=>r}}}}));});
const block=()=>({clockId:'native-source',timestamps:new Float64Array([1.125]),values:new BigInt64Array([9223372036854775800n]),droppedSamples:null});
function fixture(config={}){
  let pulls=0,closes=0,lastSignal;
  const native={closed:false,read:async()=>{pulls++;return block();},close(){this.closed=true;closes++;return {forced:false};},...config.connection};
  const definition=pullDevice({id:'pull-fixture',transport:'lsl',emptyPollMs:2,maxEmptyPollMs:8,
    connect:(_input,signal)=>{lastSignal=signal;return native;},routes:{eeg:{read:c=>c.read(),select:r=>r}},...config.options});
  const handle=createHealthApi({source:definition},config.apiOptions).device('source');
  return {handle,native,get pulls(){return pulls;},get closes(){return closes;},get signal(){return lastSignal;}};
}
test('failed connect retains an own native close receipt without evaluating accessor receipts',async()=>{
 let getters=0;const receipt={forced:true,portClosed:false};
 for(const accessor of [false,true]){
  const error=Error('native setup failed');Object.defineProperty(error,'closeResult',accessor?{get(){getters++;return receipt;}}:{value:receipt});
  const f=fixture({options:{connect:()=>{throw error;}}});assert.equal((await f.handle.setup({})).status,'source-error');assert.equal(f.handle.api.lastCloseResult,accessor?undefined:receipt);await f.handle.disconnect();
 }
 assert.equal(getters,0);
});
test('pull source construction/setup does not prefetch, preserving exact native data and close report',async()=>{
  const f=fixture();assert.equal(f.pulls,0);await f.handle.setup({});await tick(5);assert.equal(f.pulls,0);
  const r=await f.handle.getEeg();assert.equal(r.status,'ok');assert.strictEqual(r.data.eeg,r.raw);assert.equal(r.raw.values[0],9223372036854775800n);assert.equal(r.raw.clockId,'native-source');assert.equal(r.raw.droppedSamples,null);assert.equal(f.pulls,1);
  await f.handle.disconnect();assert.equal(f.closes,1);assert.deepEqual(f.handle.api.lastCloseResult,{forced:false});
});
test('pull stream has no prefetch/timer while yielded; normal return leaves physical connection alive',async()=>{
  const f=fixture();await f.handle.setup({});const stream=f.handle.stream('eeg');assert.equal((await stream.next()).value.status,'ok');await tick(20);assert.equal(f.pulls,1);
  await stream.return();assert.equal(f.signal.aborted,false);assert.equal(f.closes,0);assert.equal((await f.handle.getEeg()).status,'ok');await f.handle.disconnect();
});
test('empty native pulls back off and return the eventual reading without a fixed hot loop',async()=>{
  let n=0;const raw=block(),times=[];const f=fixture({connection:{read:async()=>{times.push(performance.now());return ++n<5?null:raw;}}});await f.handle.setup({});
  const result=await f.handle.getEeg();assert.strictEqual(result.raw,raw);assert.equal(n,5);assert.equal(f.handle.api.stats().emptyPulls,4);assert.ok(times.at(-1)-times[0]>=14);await f.handle.disconnect();
});
test('cancel during empty-read sleep closes the native session promptly and stops further pulls',async()=>{
  let reads=0;const f=fixture({connection:{read:async()=>{reads++;return null;}},options:{emptyPollMs:1000,maxEmptyPollMs:1000}});await f.handle.setup({});
  const abort=new AbortController(),pending=f.handle.getEeg({signal:abort.signal});await tick(5);abort.abort();assert.equal((await pending).status,'aborted');await tick(10);assert.equal(f.closes,1);assert.equal(reads,1);await f.handle.disconnect();
});
test('deadline during a blocked native pull closes physical acquisition before caller resumes stream',async()=>{
  let reject;const f=fixture({connection:{read:()=>new Promise((_,r)=>reject=r),close(){this.closed=true;reject?.(Error('private'));return {forced:true};}},apiOptions:{timeoutMs:15}});await f.handle.setup({});const stream=f.handle.stream('eeg');
  assert.equal((await stream.next()).value.status,'deadline');await tick();assert.equal(f.native.closed,true);assert.deepEqual(f.handle.api.lastCloseResult,{forced:true});await stream.return();await f.handle.disconnect();
});
test('only one reader lease may drain a physical native ring',async()=>{
  let finish;const raw=block(),f=fixture({connection:{read:()=>new Promise(resolve=>finish=resolve)}});await f.handle.setup({});const pending=f.handle.getEeg();await tick();
  assert.equal((await f.handle.getEeg()).code,'busy');finish(raw);assert.strictEqual((await pending).raw,raw);await f.handle.disconnect();
});
test('native errors and asynchronous projections fail closed without disclosing exception text',async()=>{
  for(const options of [{connection:{read:async()=>{throw Error('private-participant');}}},{options:{routes:{eeg:{read:async()=>block(),select:async r=>r}}}}]){
    const f=fixture(options);await f.handle.setup({});const result=await f.handle.getEeg();assert.equal(result.status,'source-error');assert.ok(!JSON.stringify(result).includes('private-participant'));await tick();assert.equal(f.closes,1);await f.handle.disconnect();
  }
});
test('unrelated batch discards are counted and bounded instead of spinning forever',async()=>{
  const f=fixture({options:{maxSkippedReadings:2,routes:{eeg:{read:async()=>block(),select:()=>undefined}}}});await f.handle.setup({});assert.equal((await f.handle.getEeg()).code,'capacity');assert.equal(f.handle.api.stats().ignored,3);await tick();assert.equal(f.closes,1);await f.handle.disconnect();
});
test('setup cancellation closes an initializing native session immediately and fences late readiness',async()=>{
  let ready;const f=fixture({connection:{ready:new Promise(resolve=>ready=resolve)},apiOptions:{setupTimeoutMs:15}});assert.equal((await f.handle.setup({})).status,'deadline');await tick();assert.equal(f.closes,1);assert.equal((await f.handle.setup({})).code,'busy');ready({descriptors:[]});await tick();await f.handle.disconnect();
});
test('failed descriptor validation disposes native session before returning setup failure',async()=>{
  const f=fixture({options:{validate:()=>{throw Error('invalid native descriptor');}}});assert.equal((await f.handle.setup({})).status,'source-error');assert.equal(f.closes,1);
});
test('limits and metric definitions validate before opening a native session',()=>{
  assert.throws(()=>fixture({options:{routes:{bogus:{read:async()=>null,select:r=>r}}}}));assert.throws(()=>fixture({options:{emptyPollMs:0}}));assert.throws(()=>fixture({options:{emptyPollMs:100,maxEmptyPollMs:10}}));
});
