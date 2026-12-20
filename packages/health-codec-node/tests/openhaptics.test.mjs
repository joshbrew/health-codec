import {test} from 'node:test';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {spawn} from 'node:child_process';
import {Worker} from 'node:worker_threads';
import {fileURLToPath} from 'node:url';
import {createOpenHaptics} from '../src/openhaptics.mjs';
import {openHapticsReads} from 'health-codec/local/openhaptics';
import {encodeHealthWire} from 'health-codec/rpc/wire';
import {pythonPath} from './plux-test-runtime.mjs';
const bridgeLibraryPath=process.env.HEALTH_CODEC_OPENHAPTICS_MONITOR??resolve('.temp/openhaptics-native/monitor.dll');
const libraryPath=process.env.HEALTH_CODEC_OPENHAPTICS_FIXTURE??resolve('.temp/openhaptics-native/fixture.dll');
const reads=Object.entries(openHapticsReads).map(([parameter,spec])=>({parameter,accessor:spec.accessors.includes('hdGetDoublev')?'hdGetDoublev':spec.accessors[0],count:spec.kind==='bytes'?0:spec.lengths.at(-1)}));
const options=(mode='normal',extra={})=>({pythonExecutable:pythonPath,bridgeLibraryPath,libraryPath,profile:'windows-3.5.0-x64',selection:{configName:mode,serialNumber:new Uint8Array([79,72,255])},mode:'stopped-scheduler-monitor',reads,timeoutMs:2000,closeTimeoutMs:500,...extra});
const pause=ms=>new Promise(r=>setTimeout(r,ms)),code=value=>e=>e.code===value;
async function using(mode,run,extra){const c=createOpenHaptics(options(mode,extra));try{await c.ready;return await run(c);}finally{await c.close();}}
test('compiled native callback,exact serial/ABI and demand-driven coherent frame',()=>using('normal',async c=>{
 const m=c.metadata();assert.equal(m.deviceHandle,7);assert.equal(m.longBytes,4);assert.equal(m.schedulerStarted,false);assert.equal(m.forceOffAcknowledged,true);assert.equal(new TextDecoder().decode(m.sdkVersionString),'synthetic-3.30/NOT-3.5');
 const batch=await c.readBatch(['HD_CURRENT_POSITION','HD_UPDATE_RATE','HD_LAST_TRANSFORM']);assert.equal(batch[0].kind,'success');assert.ok(Object.is(batch[0].values[0],-0));assert.equal(batch[1].values[0],1);assert.equal(batch[2].values.length,16);assert.equal(batch[2].raw.nativeFrame.callbackCount,1);
 await pause(100);const next=await c.read('HD_UPDATE_RATE');assert.equal(next.values[0],2);
 const r=await c.close();assert.equal(r.forced,false);assert.equal(r.forceOffAcknowledged,true);assert.equal(r.handleClosed,true);assert.equal(r.processExited,true);assert.deepEqual(await c.close(),r);assert.equal(c.stats().leaseHeld,false);assert.equal(c.stats().receiveBufferBytes,0);
}));
for(const r of reads)test('native selected format '+r.parameter,()=>using('normal',async c=>{
 const value=await c.read(r.parameter);assert.equal(value.kind,'success');assert.equal(value.parameter,r.parameter);assert.equal(value.accessor,r.accessor);assert.equal(value.values.length,r.count||('HD_VERSION'===r.parameter?22:r.parameter==='HD_DEVICE_SERIAL_NUMBER'?3:7));
 if(openHapticsReads[r.parameter].kind==='long'){assert.equal(value.values[0],-2147483648n);assert.equal(value.values[1],2147483647n);}
 if(openHapticsReads[r.parameter].kind==='boolean-byte')assert.equal(value.values[0],255);
}));
test('all49 formats share one frame and all alternate float accessors work',()=>using('normal',async c=>{
 const all=await c.readBatch(reads.map(r=>r.parameter));assert.equal(all.length,49);assert.ok(all.every(r=>r.kind==='success'));
}).then(()=>using('normal',async c=>{const r=await c.read('HD_CURRENT_POSITION');assert.ok(Object.is(r.values[0],-0));},{reads:[{parameter:'HD_CURRENT_POSITION',accessor:'hdGetFloatv',count:3}]})));
test('SDK may execute the native callback on its own thread without Python callbacks',()=>using('threaded',async c=>{assert.equal((await c.read('HD_CURRENT_POSITION')).kind,'success');}));
test('getter errors stay local and retain LIFO order,foreign handles and failed buffers',()=>using('read-error',async c=>{
 const [bad,good]=await c.readBatch(['HD_CURRENT_POSITION','HD_CURRENT_VELOCITY']);assert.equal(bad.kind,'error');assert.equal(good.kind,'success');assert.deepEqual(bad.errors.map(e=>e.hHD),[99,7]);assert.deepEqual(bad.errors.map(e=>e.internalErrorCode),[-21,-20]);assert.equal(bad.raw.errors[0].stage,3);assert.ok(Object.is(bad.raw.values[0],-0));assert.equal(bad.values,undefined);
}));
for(const mode of ['begin-error','end-error','schedule-error'])test(mode+' invalidates the whole frame',()=>using(mode,async c=>{const rows=await c.readBatch(['HD_CURRENT_POSITION','HD_CURRENT_VELOCITY']);assert.ok(rows.every(r=>r.kind==='error'));assert.ok(rows.every(r=>r.errors[0].hHD===7));}));
test('bounded64-entry drain is incomplete and never promotes unexecuted buffers',()=>using('overflow',async c=>{
 const rows=await c.readBatch(['HD_CURRENT_POSITION','HD_CURRENT_VELOCITY']);assert.equal(rows[0].kind,'incomplete');assert.equal(rows[0].errors.length,64);assert.equal(rows[1].kind,'incomplete');assert.equal(rows[1].values,undefined);const close=await c.close();assert.equal(close.forced,true);assert.equal(close.handleClosed,true);
}));
test('unterminated/oversized native strings cannot become successful values',()=>using('overlong',async c=>{const rows=await c.readBatch(['HD_DEVICE_MODEL_TYPE','HD_CURRENT_POSITION']);assert.ok(rows.every(r=>r.kind==='incomplete'));}));
for(const mode of ['no-callback','twice','nan','crash'])test(mode+' retires the process without fabricated data',async()=>{
 const c=createOpenHaptics(options(mode));try{await c.ready;await assert.rejects(c.read('HD_CURRENT_POSITION'),code(mode==='nan'?'format':mode==='crash'?'backend':'device'));const r=await c.close();assert.equal(r.processExited,true);assert.equal(c.stats().leaseHeld,false);if(mode==='crash'){assert.equal(r.forced,true);assert.equal(r.forceOffAcknowledged,false);assert.equal(r.handleClosed,false);}if(mode==='no-callback'||mode==='twice'){assert.equal(r.frameFailure.callbackCount,mode==='twice'?2:0);assert.equal(r.frameFailure.errorsComplete,true);}}finally{await c.close();}
});
for(const [mode,error] of [['init-error','device'],['force-stuck','device']])test('startup rejects '+mode,async()=>{const c=createOpenHaptics(options(mode));await assert.rejects(c.ready,code(error));const r=await c.close();assert.equal(r.processExited,true);assert.equal(c.stats().leaseHeld,false);if(mode==='init-error')assert.equal(r.noHandleOpened,true);});
test('mismatched serial never retargets;startup cleanup remains acknowledged',async()=>{
 const c=createOpenHaptics(options('normal',{selection:{configName:'normal',serialNumber:new Uint8Array([1])}}));await assert.rejects(c.ready,code('ownership'));const r=await c.close();assert.equal(r.handleClosed,true);assert.equal(r.forceOffAcknowledged,true);assert.equal(r.forced,false);
});
test('missing SDK/monitor/incorrect profile never opens a handle',async()=>{
 for(const extra of [{libraryPath:resolve('missing.dll')},{bridgeLibraryPath:resolve('missing.dll')},{profile:'linux-3.4-0-amd64',reads:[{parameter:'HD_CURRENT_POSITION',accessor:'hdGetDoublev',count:3}]}]){const c=createOpenHaptics(options('normal',extra));await assert.rejects(c.ready);const r=await c.close();assert.equal(r.noHandleOpened,true);assert.equal(r.forced,false);}
});
test('cleanup force/disable errors remain uncertain after process exit',async()=>{
 for(const mode of ['close-force-error','close-error'])await using(mode,async c=>{await c.read('HD_CURRENT_POSITION');const r=await c.close();assert.equal(r.forced,true);assert.equal(r.processExited,true);assert.ok(r.errors.length);if(mode==='close-error')assert.equal(r.handleClosed,false);else{assert.equal(r.forceOffAcknowledged,false);assert.equal(r.handleClosed,true);}});
});
test('one pending request,selected accessors and serial ownership are enforced',async()=>{
 const o=options('read-slow',{reads:[{parameter:'HD_CURRENT_POSITION',accessor:'hdGetDoublev',count:3}]});const c=createOpenHaptics(o);o.selection.serialNumber[0]=0;o.reads[0].count=16;
 assert.throws(()=>createOpenHaptics(options()),code('ownership'));
 try{await c.ready;assert.deepEqual(Object.keys(c.api),['hdGetDoublev']);await assert.rejects(c.read('HD_LAST_POSITION'),code('unsupported'));await assert.rejects(c.api.hdGetDoublev('HD_CURRENT_ENCODER_VALUES'),code('unsupported'));const p=c.read('HD_CURRENT_POSITION');await assert.rejects(c.read('HD_CURRENT_POSITION'),code('busy'));await p;const close=c.close();assert.throws(()=>createOpenHaptics(options()),code('ownership'));await close;}finally{await c.close();}
 await using('normal',async c=>{assert.equal((await c.read('HD_CURRENT_POSITION')).kind,'success');});
});
test('deadline/abort/blocked close wait for actual exit without inventing native acknowledgement',async()=>{
 for(const mode of ['init-hang','read-hang','close-hang']){const c=createOpenHaptics(options(mode,{timeoutMs:200,closeTimeoutMs:50}));if(mode==='init-hang')await assert.rejects(c.ready,code('deadline'));else{await c.ready;if(mode==='read-hang')await assert.rejects(c.read('HD_CURRENT_POSITION'),code('deadline'));}const r=await c.close();assert.equal(r.forced,true);assert.equal(r.processExited,true);assert.equal(r.handleClosed,false);}
 const a=new AbortController(),c=createOpenHaptics(options('read-hang',{signal:a.signal,closeTimeoutMs:50}));await c.ready;const p=c.read('HD_CURRENT_POSITION');await pause(40);a.abort();await assert.rejects(p,code('aborted'));assert.equal((await c.close()).forced,true);
});
test('idle native lease releases the handle without polling',()=>using('normal',async c=>{const r=await c.closedPromise;assert.equal(r.handleClosed,true);assert.equal(r.forced,false);},{leaseMs:1000}));
test('parent EOF kills blocked initialization using its own host watchdog',async()=>{
 const child=spawn(pythonPath,['-I','-u','-B',fileURLToPath(new URL('../src/integrations/openhaptics/bridge.py',import.meta.url))],{windowsHide:true,stdio:['pipe','ignore','ignore']});
 const {pythonExecutable,timeoutMs,...args}=options('init-hang',{closeTimeoutMs:70,leaseMs:60000});const body=Buffer.from(encodeHealthWire({id:1,method:'init',args})),header=Buffer.alloc(4);header.writeUInt32LE(body.length);const exit=new Promise((resolve,reject)=>{child.once('error',reject);child.once('close',code=>resolve(code));});child.stdin.on('error',()=>{});child.stdin.end(Buffer.concat([header,body]));let timer;try{assert.equal(await Promise.race([exit,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('orphan host')),2000);})]),1);}finally{clearTimeout(timer);if(child.exitCode===null)child.kill('SIGKILL');}
});
test('actual Node module worker can own the optional native host',async()=>{
 const source=`import {parentPort,workerData} from 'node:worker_threads';import {createOpenHaptics} from ${JSON.stringify(new URL('../src/openhaptics.mjs',import.meta.url).href)};const c=createOpenHaptics(workerData);try{await c.ready;const r=await c.read('HD_CURRENT_POSITION');parentPort.postMessage({kind:r.kind,negativeZero:Object.is(r.values[0],-0),close:await c.close()});}finally{await c.close();}`;
 const w=new Worker(new URL('data:text/javascript,'+encodeURIComponent(source)),{workerData:options()});const result=await new Promise((resolve,reject)=>{w.once('message',resolve);w.once('error',reject);});assert.equal(result.kind,'success');assert.equal(result.negativeZero,true);assert.equal(result.close.forced,false);await w.terminate();
});
test('configuration/accessors reject malformed or unselected formats before spawning',()=>{
 let called=false;const bad=options();Object.defineProperty(bad,'profile',{get(){called=true;return 'windows-3.5.0-x64';}});assert.throws(()=>createOpenHaptics(bad),code('input'));assert.equal(called,false);
 for(const extra of [{reads:[{parameter:'HD_CURRENT_POSITION',accessor:'hdGetLongv',count:3}]},{reads:[{parameter:'HD_CURRENT_POSITION',accessor:'hdGetDoublev',count:16}]},{reads:[{parameter:'HD_DEVICE_MODEL_TYPE',accessor:'hdGetString',count:1}]},{mode:'servo'},{selection:{configName:'',serialNumber:new Uint8Array([1])}}])assert.throws(()=>createOpenHaptics(options('normal',extra)),code('input'));
});
test('selection bytes and parameter data never invoke custom property/coercion hooks',()=>{
 let invoked=false;const serial=new Uint8Array([1]);Object.defineProperty(serial,'length',{get(){invoked=true;return 1;}});
 assert.throws(()=>createOpenHaptics(options('normal',{selection:{configName:'normal',serialNumber:serial}})),code('input'));
 const parameter={[Symbol.toPrimitive](){invoked=true;return 'HD_CURRENT_POSITION';}};
 assert.throws(()=>createOpenHaptics(options('normal',{reads:[{parameter,accessor:'hdGetDoublev',count:3}]})),code('input'));assert.equal(invoked,false);
});
test('OS-confirmed missing interpreter releases startup ownership without native acknowledgement',async()=>{
 const c=createOpenHaptics(options('normal',{pythonExecutable:resolve('absent-python.exe')}));await assert.rejects(c.ready,code('backend-missing'));const r=await c.close();assert.equal(r.processExited,true);assert.equal(r.noHandleOpened,true);assert.equal(r.forced,false);assert.equal(r.forceOffAcknowledged,false);assert.equal(r.handleClosed,false);
});
