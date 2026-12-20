import {test} from 'node:test';import assert from 'node:assert/strict';import {resolve} from 'node:path';import {spawn} from 'node:child_process';import {Worker} from 'node:worker_threads';import {fileURLToPath} from 'node:url';
import {encodeHealthWire} from 'health-codec/rpc/wire';import {createNovintFalcon} from '../src/novint-falcon.mjs';import {closeOwnedNativeSessions} from '../src/native/lifecycle.mjs';import {options,pythonExecutable} from './novint-falcon-test-runtime.mjs';
const pause=ms=>new Promise(r=>setTimeout(r,ms)),code=c=>e=>e.code===c;
function clean(r){assert.equal(r.forced,false);assert.equal(r.processExited,true);assert.equal(r.noHandleOpened,false);assert.equal(r.handleClosed,true);assert.equal(r.closeStatus,0);assert.equal(r.zeroWriteCompleted,true);assert.equal(r.physicalStopAcknowledged,false);}
async function using(mode,run,extra={}){const c=createNovintFalcon(options(mode,extra));try{await c.ready;return await run(c);}finally{await c.close();}}
test('real native ABI uses exact selected device,normal mode and retained explicit startup exchange',()=>using('normal',async c=>{
 const m=c.metadata();assert.equal(m.openedDevice.id,0x0403cb48);assert.equal(m.selection.locationId,28);assert.equal(m.libraryVersion,0x00010430);assert.equal(m.driverVersion,0x00021236);assert.equal(m.startup.exchange,1);assert.equal(m.startup.frames[0].encoders[1],1);assert.deepEqual(m.nativeWidths,{pointer:8,dword:4,status:4});assert.equal(m.firmwareIdentityVerified,false);assert.equal(new TextDecoder().decode(m.command),'<AAAAAAAAAAAAAA>');const r=await c.read();assert.equal(r.exchange,2);assert.deepEqual(r.frames[0].encoders,[-32768,2,32767]);assert.equal(r.frames[0].homingMask,7);assert.equal(r.frames[0].raw[14],0);assert.equal(r.raw.native.bytesRead,16);clean(await c.close());assert.equal(c.stats().leaseHeld,false);assert.equal(c.stats().receiveBufferBytes,0);
}));
test('no I/O polling or next-request prefetch occurs while the consumer is idle',()=>using('normal',async c=>{
 const a=await c.api.FT_GetModemStatus();await pause(100);const b=await c.api.FT_GetModemStatus();assert.deepEqual(b,a);assert.equal(a.value>>>16,1);await c.read();assert.equal((await c.api.FT_GetModemStatus()).value>>>16,2);
}));
test('fragmented driver reads preserve every original byte chunk',()=>using('fragment',async c=>{const r=await c.read();assert.deepEqual(r.raw.chunks.map(b=>b.length),[3,3,3,3,3,1]);assert.equal(r.raw.native.readCalls,6);assert.equal(r.frames[0].unknownByte14,0);}));
test('multiple complete replies are all returned rather than retaining only the last SDK packet',()=>using('multiple',async c=>{assert.equal(c.metadata().startup.frames.length,2);const r=await c.read();assert.equal(r.frames.length,2);assert.deepEqual(r.frames.map(f=>f.encoders[1]),[2,1002]);}));
test('opaque non-NUL serial bytes are pinned without text conversion',()=>using('opaque',async c=>{assert.deepEqual((await c.api.FT_GetDeviceInfo()).serialNumber,new Uint8Array([78,255,73]));},{selection:{serialNumber:new Uint8Array([78,255,73])}}));
test('metadata/options are copied and returned snapshots cannot retarget the serial',async()=>{
 const o=options(),c=createNovintFalcon(o);o.selection.serialNumber[0]=0;try{const m=await c.ready;m.selection.serialNumber[0]=0;m.startup.frames[0].raw[0]=0;assert.equal(c.metadata().selection.serialNumber[0],78);assert.equal(c.metadata().startup.frames[0].raw[0],60);assert.equal((await c.read()).frames[0].encoders[0],-32768);}finally{await c.close();}
});
for(const mode of ['wrong-id','wrong-description','busy','borrowed','duplicate'])test('pre-open '+mode+' never opens or closes a borrowed/ambiguous handle',async()=>{
 const c=createNovintFalcon(options(mode));await assert.rejects(c.ready,code('ownership'));const r=await c.close();assert.equal(r.noHandleOpened,true);assert.equal(r.forced,false);assert.equal(r.handleClosed,false);assert.equal(r.zeroWriteCompleted,false);
});
test('post-open serial mismatch closes the owned driver handle without sending to the wrong device',async()=>{
 const c=createNovintFalcon(options('wrong-open-serial'));await assert.rejects(c.ready,code('ownership'));const r=await c.close();assert.equal(r.handleClosed,true);assert.equal(r.zeroCommandRequired,false);assert.equal(r.zeroWriteCompleted,false);assert.equal(r.forced,false);
});
for(const mode of ['unknown-open','null-open'])test(mode+' never manufactures no-handle or native close acknowledgement',async()=>{
 const c=createNovintFalcon(options(mode));await assert.rejects(c.ready);const r=await c.close();assert.equal(r.noHandleOpened,false);assert.equal(r.handleClosed,false);assert.equal(r.forced,true);
});
test('enumeration limits and open/configuration failures retain native status and honest cleanup',async()=>{
 for(const [mode,expected] of [['many','capacity'],['open-error','device'],['config-error','device']]){const c=createNovintFalcon(options(mode));await assert.rejects(c.ready,code(expected));const r=await c.close();assert.equal(r.forced,false);if(mode==='config-error'){assert.equal(r.handleClosed,true);assert.equal(r.zeroCommandRequired,false);assert.equal(r.failure.operation,'FT_SetBaudRate');assert.equal(r.failure.nativeStatus,6);}else assert.equal(r.noHandleOpened,true);}
});
for(const mode of ['write-error','partial-write'])test(mode+' cleanup checks zero write independently of FT_Close',async()=>{
 const c=createNovintFalcon(options(mode));await assert.rejects(c.ready);const r=await c.close();assert.equal(r.forced,true);assert.equal(r.handleClosed,true);assert.equal(r.zeroWriteCompleted,false);assert.equal(r.errors[0].operation,'FT_Write');assert.equal(r.failure.operation,'FT_Write');
});
test('malformed replies are retained as failure chunks and never promoted to typed data',async()=>{
 const c=createNovintFalcon(options('malformed'));await assert.rejects(c.ready,code('format'));const r=await c.close();clean(r);assert.equal(r.failure.exchange.chunks[0][1],0);
});
test('firmware absence/no fresh reply times out explicitly without flashing or a retry spin',async()=>{
 const c=createNovintFalcon(options('no-reply',{exchangeTimeoutMs:80}));await assert.rejects(c.ready,code('deadline'));const r=await c.close();clean(r);assert.equal(r.failure.code,'deadline');
});
for(const [mode,error] of [['read-error','device'],['queue-error','device'],['queue-overflow','capacity'],['read-no-reply','deadline']])test('read failure '+mode+' retires the source with original native diagnostics',async()=>{
 const c=createNovintFalcon(options(mode,{exchangeTimeoutMs:80}));try{await c.ready;await assert.rejects(c.read(),code(error));const r=await c.close();clean(r);assert.equal(r.failure.code,error);if(mode==='read-error'){assert.equal(r.failure.operation,'FT_Read');assert.equal(r.failure.nativeStatus,4);}}finally{await c.close();}
});
test('changed native identity cannot silently retarget a live handle',()=>using('changed-identity',async c=>{await assert.rejects(c.api.FT_GetDeviceInfo(),code('ownership'));clean(await c.close());}));
test('failed zero cleanup and FT_Close status remain distinct after actual process exit',async()=>{
 for(const mode of ['close-write-error','close-error']){const c=createNovintFalcon(options(mode));await c.ready;const r=await c.close();assert.equal(r.forced,true);assert.equal(r.processExited,true);assert.equal(r.physicalStopAcknowledged,false);if(mode==='close-error'){assert.equal(r.closeStatus,4);assert.equal(r.zeroWriteCompleted,true);assert.equal(r.handleClosed,false);}else{assert.equal(r.zeroWriteCompleted,false);assert.equal(r.handleClosed,true);}}
});
test('same serial is reserved during startup/closing and released only after actual exit',async()=>{
 const c=createNovintFalcon(options());assert.throws(()=>createNovintFalcon(options()),code('ownership'));await c.ready;const p=c.close();assert.throws(()=>createNovintFalcon(options()),code('ownership'));await p;await using('normal',async next=>{assert.equal((await next.read()).exchange,2);});
});
test('one pending request rejects concurrent read/status locally without killing a healthy session',()=>using('fragment',async c=>{
 const p=c.read();await pause(1);await assert.rejects(c.api.FT_GetModemStatus(),code('busy'));await p;assert.equal(c.closed,false);
}));
test('blocked native initialization/read/close are killed after grace with no fabricated driver result',async()=>{
 for(const mode of ['init-hang','read-hang','close-hang']){const c=createNovintFalcon(options(mode,{timeoutMs:500,exchangeTimeoutMs:100,closeTimeoutMs:100}));try{if(mode==='init-hang')await assert.rejects(c.ready,code('deadline'));else{await c.ready;if(mode==='read-hang')await assert.rejects(c.read(),code('deadline'));}const r=await c.close();assert.equal(r.forced,true);assert.equal(r.handleClosed,false);assert.equal(r.processExited,true);}finally{await c.close();}}
});
test('abort cancels a blocked native read;process exit is not a physical stop acknowledgement',async()=>{
 const a=new AbortController(),c=createNovintFalcon(options('read-hang',{signal:a.signal,closeTimeoutMs:100}));await c.ready;const p=c.read();await pause(40);a.abort();await assert.rejects(p,code('aborted'));const r=await c.close();assert.equal(r.forced,true);assert.equal(r.physicalStopAcknowledged,false);assert.equal(r.processExited,true);
});
test('idle lease releases through actual native close without polling or a heartbeat',()=>using('normal',async c=>{const r=await c.closedPromise;clean(r);assert.equal(c.stats().lastFailure,'deadline');},{leaseMs:1000}));
test('worker cleanup registry includes a still-starting native process',async()=>{
 const c=createNovintFalcon(options('init-hang',{closeTimeoutMs:100}));const rejected=assert.rejects(c.ready);await assert.rejects(closeOwnedNativeSessions());await rejected;assert.equal((await c.close()).processExited,true);
});
test('parent EOF terminates blocked native initialization using its own watchdog',async()=>{
 const child=spawn(pythonExecutable,['-I','-u','-B',fileURLToPath(new URL('../src/integrations/novint-falcon/bridge.py',import.meta.url))],{windowsHide:true,stdio:['pipe','ignore','pipe']});const {pythonExecutable:p,timeoutMs,signal,...args}=options('init-hang',{closeTimeoutMs:100,leaseMs:60000});const body=Buffer.from(encodeHealthWire({id:1,method:'init',args})),head=Buffer.alloc(4);head.writeUInt32LE(body.length);const exit=new Promise((resolve,reject)=>{child.once('error',reject);child.once('close',code=>resolve(code));});child.stdin.on('error',()=>{});let timer;try{const entered=new Promise(resolve=>{let output='';child.stderr.on('data',b=>{output+=b.toString();if(output.includes('NATIVE_INIT_ENTERED'))resolve();});});child.stdin.write(Buffer.concat([head,body]));await Promise.race([entered,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('native init never entered')),2500);})]);clearTimeout(timer);child.stdin.end();assert.equal(await Promise.race([exit,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('orphan host')),2500);})]),1);}finally{clearTimeout(timer);if(child.exitCode===null)child.kill('SIGKILL');}
});
test('closing while waiting cooperatively ends polling and acknowledges native cleanup before grace',async()=>{
 const c=createNovintFalcon(options('read-no-reply',{exchangeTimeoutMs:1000,closeTimeoutMs:100}));await c.ready;const pending=c.read(),rejected=assert.rejects(pending,code('closed'));await pause(30);const r=await c.close();await rejected;clean(r);assert.equal(r.failure.code,'closed');
});
test('OS-confirmed missing interpreter or unavailable DLL does not invent a handle',async()=>{
 for(const patch of [{pythonExecutable:resolve('absent-python.exe')},{libraryPath:resolve('absent-driver.dll')}]){const c=createNovintFalcon(options('normal',patch));await assert.rejects(c.ready,code('backend-missing'));const r=await c.close();assert.equal(r.noHandleOpened,true);assert.equal(r.forced,false);assert.equal(r.zeroCommandRequired,false);assert.equal(r.zeroWriteCompleted,false);}
});
test('strict options reject accessors,unknown writers,shared serials,NULs and invalid budgets without startup',()=>{
 let touched=false;const o=options();Object.defineProperty(o,'libraryPath',{enumerable:true,get(){touched=true;throw Error();}});assert.throws(()=>createNovintFalcon(o),code('input'));assert.equal(touched,false);
 for(const patch of [{firmware:'auto'},{mode:'force'},{write:()=>{}},{backend:'libusb'},{selection:{serialNumber:new Uint8Array([0])}},{selection:{serialNumber:new Uint8Array(new SharedArrayBuffer(8))}},{exchangeTimeoutMs:2000,timeoutMs:1000},{pollIntervalMs:0}])assert.throws(()=>createNovintFalcon(options('normal',patch)),code('input'));
});
test('actual Node module worker owns the optional driver process and selected API',async()=>{
 const source=`import {parentPort,workerData} from 'node:worker_threads';import {runNovintFalconHostProof} from ${JSON.stringify(new URL('./novint-falcon-proof.mjs',import.meta.url).href)};parentPort.postMessage(await runNovintFalconHostProof(workerData));`;
 const worker=new Worker(new URL('data:text/javascript,'+encodeURIComponent(source)),{workerData:options()});let result;worker.once('message',r=>{result=r;});await new Promise((resolve,reject)=>{worker.once('error',reject);worker.once('exit',code=>code===0?resolve():reject(Error('worker failed')));});assert.equal(result.compiledSyntheticDriver,true);assert.equal(result.actualProcessExit,true);assert.equal(result.vendorDriverLoaded,false);
});
