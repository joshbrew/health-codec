import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Worker } from 'node:worker_threads';
import { registerHooks } from 'node:module';
import { createDeviceWorkerRuntime } from '../dist/local/devices/worker-runtime.js';
import { createDeviceDecodeWorker } from '../dist/local/devices/worker.js';
function workerFactory() {
  const worker = new Worker(new URL('./device-worker-entry.mjs', import.meta.url)), listeners = new Map();
  return { postMessage:(m,t)=>worker.postMessage(m,t), terminate:()=>void worker.terminate(),
    addEventListener(type,listener){const handler=type==='message'?data=>listener({data}):listener;listeners.set(listener,{type,handler});worker.on(type,handler);},
    removeEventListener(type,listener){const found=listeners.get(listener);if(found){worker.off(found.type,found.handler);listeners.delete(listener);}} };
}

test('worker initialization loads only the selected profile and can be closed during loading', async () => {
  const modules = [];
  const hook = registerHooks({
    resolve(specifier, context, next) {
      const result = next(specifier, context);
      if (context.parentURL?.endsWith('/local/devices/profile-loader.js')) modules.push(specifier);
      return result;
    },
  });
  try {
    const messages = [];
    const runtime = createDeviceWorkerRuntime({ post: message => messages.push(message) });
    const start = { type: 'init', id: 1, profile: 'blueberry2', streams: ['long'] };
    const started = runtime.handle(start);
    start.streams[0] = 'short';
    await runtime.handle({ type: 'init', id: 2, profile: 'muse', streams: ['eeg0'] });
    await started;
    await runtime.handle({ type: 'decode', id: 3, stream: 'long', bytes: new Uint8Array(14) });
    assert.deepEqual(modules, ['../../integrations/blueberry2/profile.js']);
    assert.equal(messages.find(message => message.id === 2).type, 'error');
    assert.equal(messages.find(message => message.id === 3).packets[0].stream, 'blueberry2-long');
    await runtime.handle({ type: 'close', id: 4 });

    const closing = createDeviceWorkerRuntime({ post: message => messages.push(message) });
    const pending = closing.handle({ type: 'init', id: 5, profile: 'muse', streams: ['eeg0'] });
    await closing.handle({ type: 'close', id: 6 });
    await pending;
    assert.equal(messages.find(message => message.id === 5).type, 'error');
    assert.equal(messages.find(message => message.id === 6).type, 'result');
  } finally {
    hook.deregister();
  }
});
test('Real worker transfers decoded PPG without detaching caller input, and supports repeat sessions',async()=>{
  for(let i=0;i<2;i++){
    const decoder=await createDeviceDecodeWorker({profile:'blueberry2',streams:['long','short'],workerFactory});
    try {const data=new Uint8Array(14);new DataView(data.buffer).setInt32(2,123);const p=(await decoder.decode('long',data))[0];assert.equal(p.samples.red[0],123);assert.equal(p.raw.length,14);assert.equal(data.byteLength,14);assert.equal((await decoder.decode('short',data))[0].stream,'blueberry2-short');}
    finally{await decoder.close();}assert.equal(decoder.closed,true);
  }
});
test('Real worker retains line fragmentation state between transferable messages',async()=>{
  const decoder=await createDeviceDecodeWorker({profile:'hegduino',streams:['data'],settings:{textFraming:'line'},workerFactory});
  try {assert.deepEqual(await decoder.decode('data',new TextEncoder().encode('123|1|')),[]);const p=(await decoder.decode('data',new TextEncoder().encode('2|3\n')))[0];assert.equal(p.deviceTime.value,123);assert.equal(p.samples.heg[0],3);}
  finally {await decoder.close();}
});
test('Worker client rejects queue overflow and terminates a hung worker on deadline',async()=>{
  let message,terminated=0;
  const workerFactory=()=>({addEventListener(type,l){if(type==='message')message=l;},removeEventListener(){},terminate(){terminated++;},postMessage(m){if(m.type==='init')queueMicrotask(()=>message({data:{type:'result',id:m.id}}));}});
  const decoder=await createDeviceDecodeWorker({profile:'blueberry',streams:['data'],workerFactory,maxInFlight:1,timeoutMs:20});
  const pending=decoder.decode('data',new Uint8Array(14));await assert.rejects(decoder.decode('data',new Uint8Array(14)),/queue is full/);await assert.rejects(pending,/timed out/);assert.equal(terminated,1);assert.equal(decoder.closed,true);
});
