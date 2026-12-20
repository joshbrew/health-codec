import test from 'node:test';
import assert from 'node:assert/strict';
import { readFit, FitError, fitCrc } from '../dist/files/fit.js';
import { readFitInWorker, startFitWorker } from '../dist/files/fit-worker.js';
import { Worker } from 'node:worker_threads';
import { file, definition, basicFile, u16, u32, crc } from './fit-fixtures.mjs';
const events = (b,o) => [...readFit(b,o)];
const messages = (b,o) => events(b,o).filter(e=>e.kind==='message');
const error = (fn,code) => assert.throws(fn,e=>e instanceof FitError && e.code===code && Number.isInteger(e.offset));
test('FIT CRC known check vector and independent fixture oracle',()=>{
  assert.equal(fitCrc(new TextEncoder().encode('123456789')),0xbb3d);
  const b=basicFile(); assert.equal(fitCrc(b),0); assert.equal(fitCrc(b.subarray(0,-2)),crc(b.subarray(0,-2)));
});
test('activity fields preserve raw wire counts, offsets and clocks',()=>{
  const e=events(basicFile()); assert.deepEqual(e.map(e=>e.kind),['header','definition','message','end']);
  assert.equal(e[0].profileVersion,21800); assert.equal(e[0].headerCrc,'valid');
  assert.equal(e[2].globalMessage,20); assert.equal(e[2].timestamp,100); assert.equal(e[2].timestampSource,'field');
  assert.deepEqual(e[2].fields.map(f=>f.value),[100,140,88,510,2800]); assert.equal(e[3].records,2);
});
test('legacy, omitted and extended headers; protocol one and two',()=>{
  for(const options of [{headerSize:12,protocol:0x10},{headerCrc:false},{headerSize:18}]) {
    const e=events(file([definition(20,[[3,1,2]]),[0,0]],options)); assert.equal(e[2].fields[0].value,0);
    assert.equal(e[0].headerCrc,options.headerSize===12?'absent':options.headerCrc===false?'omitted':'valid');
  }
});
test('CRC failure in any chained file occurs before iterator exposure',()=>{
  const a=basicFile(),b=basicFile(); b[b.length-1]^=1;
  error(()=>readFit(Uint8Array.from([...a,...b])),'crc');
  const c=basicFile(); c[12]^=1; error(()=>readFit(c),'crc');
});
test('headers, truncation, signatures and trailing bytes fail closed',()=>{
  for(const end of [1,11,13,20,basicFile().length-1]) error(()=>events(basicFile().subarray(0,end)),'truncated');
  for(const [at,value] of [[0,13],[1,0x30],[8,0]]) { const b=basicFile(); b[at]=value; error(()=>events(b),'header'); }
  error(()=>events(Uint8Array.from([...basicFile(),1])),'truncated');
});
test('chained files reset definitions and timestamp state',()=>{
  const a=basicFile(), b=file([definition(50000,[[8,2,0x84]],{le:false,local:15}),[15,1,2]]);
  const m=messages(Uint8Array.from([...a,...b])); assert.equal(m[1].fileIndex,1); assert.equal(m[1].fields[0].value,258); assert.equal(m[1].timestamp,undefined);
  error(()=>events(Uint8Array.from([...a,...file([[0,1]])])),'definition');
});
test('all 17 base types, signed minimums, exact int64 and both architectures',()=>{
  const types=[0,1,2,0x83,0x84,0x85,0x86,7,0x88,0x89,10,0x8b,0x8c,13,0x8e,0x8f,0x90];
  const sizes=[1,1,1,2,2,4,4,4,4,8,1,2,4,3,8,8,8];
  for(const le of [true,false]) {
    const values=[2,-128,0,-32768,12,-2147483648,300,'é',1.25,-2.5,1,5,6,[1,255,2],-9007199254740993n,9007199254740993n,9007199254740994n];
    const bytes=values.flatMap((v,i)=>{
      if(i===7)return [0xc3,0xa9,0,0]; if(i===13)return v;
      const b=new Uint8Array(sizes[i]), d=new DataView(b.buffer);
      const methods=['setUint8','setInt8','setUint8','setInt16','setUint16','setInt32','setUint32',null,'setFloat32','setFloat64','setUint8','setUint16','setUint32',null,'setBigInt64','setBigUint64','setBigUint64'];
      d[methods[i]](0,v,le);return [...b];
    });
    const m=messages(file([definition(60000,types.map((t,i)=>[i,sizes[i],t]),{le}),[0,...bytes]]))[0];
    m.fields.forEach((f,i)=>assert.deepEqual(f.value instanceof Uint8Array?[...f.value]:f.value,values[i]));
  }
});
test('invalid sentinels, numeric arrays, bytes and non-sentinel IEEE payloads',()=>{
  const m=messages(file([definition(20,[[0,3,2],[1,2,0x83],[2,8,0x8f],[3,3,13],[4,4,0x88],[5,4,0x88],[6,1,10]]),[0,0,255,12,255,127,...new Array(8).fill(255),255,255,255,255,255,255,255,0,0,128,127,0]]))[0];
  assert.deepEqual(m.fields.map(f=>f.value),[[0,null,12],null,null,null,null,Infinity,null]);
});
test('UTF8 damage retains bytes and does not substitute replacement text',()=>{
  const m=messages(file([definition(20,[[0,3,7],[1,2,7]]),[0,0xc3,0x28,0,0,0]]))[0];
  assert.equal(m.fields[0].encoding,'invalid-utf8'); assert.equal(m.fields[0].value,null); assert.deepEqual([...m.fields[0].raw],[195,40,0]); assert.equal(m.fields[1].value,null);
});
test('unknown messages and future base types remain available as raw bytes',()=>{
  const f=messages(file([definition(0xff01,[[99,3,0x91]]),[0,7,8,9]]))[0].fields[0];
  assert.equal(f.encoding,'unknown'); assert.deepEqual([...f.value],[7,8,9]);
});
test('definitions can be reassigned without mutating previous events',()=>{
  const m=messages(file([definition(20,[[3,1,2]]),[0,80],definition(19,[[9,2,0x84]]),[0,...u16(1000)]]));
  assert.deepEqual(m.map(m=>[m.globalMessage,m.fields[0].value]),[[20,80],[19,1000]]);
});
test('compressed time equal offset, forward step, rollover and updated full anchor',()=>{
  const m=messages(file([definition(20,[[253,4,0x86],[3,1,2]]),[0,...u32(59),80],definition(20,[[3,1,2]],{local:1}),[0xbb,81],[0xbd,82],[0xa2,83],[0,...u32(128),84],[0xa1,85]]));
  assert.deepEqual(m.map(m=>m.timestamp),[59,59,61,66,128,129]);
  assert.deepEqual(m.map(m=>m.fields.at(-1).value),[80,81,82,83,84,85]);
});
test('compressed time replaces declared timestamp wire bytes and rejects absent anchor/overflow',()=>{
  const m=messages(file([definition(20,[[253,4,0x86],[3,1,2]]),[0,...u32(100),80],[0x85,81]]));
  assert.equal(m[1].timestamp,101); assert.deepEqual(m[1].fields.map(f=>f.number),[3]);
  error(()=>events(file([definition(20,[[3,1,2]]),[0x80,80]])),'timestamp');
  error(()=>events(file([definition(20,[[253,4,0x86]]),[0,...u32(0xfffffffe)],[0x80]])),'timestamp');
});
test('developer descriptions decode custom arrays, keep units and remain independent of consumer mutation',()=>{
  const b=file([definition(206,[[0,1,2],[1,1,2],[2,1,2],[3,4,7],[8,4,7]]),[0,0,7,0x84,97,98,0,0,109,115,0,0],definition(20,[[3,1,2]],{dev:[[7,4,0],[9,2,2]]}),[0,80,...u16(10),...u16(65535),3,4],[0,81,...u16(20),...u16(30),5,6]]);
  const iterator=readFit(b); let first; for(let item=iterator.next();!item.done;item=iterator.next()) {const e=item.value;if(e.kind==='message'&&e.globalMessage===20){first=e;break;}}
  assert.deepEqual(first.developerFields[0].decoded.value,[10,null]); assert.equal(first.developerFields[0].description[8],'ms');
  first.developerFields[0].description[2]=1; first.developerFields[0].decoded.raw.fill(0);
  const next=iterator.next().value; assert.deepEqual(next.developerFields[0].decoded.value,[20,30]); assert.equal(next.developerFields[1].decoded,undefined); assert.deepEqual([...next.developerFields[1].raw],[5,6]);
});
test('owned snapshot respects Buffer/view offsets and survives source or event mutation',()=>{
  const f=basicFile(), padded=Buffer.alloc(f.length+8,99); padded.set(f,4); const iter=readFit(padded.subarray(4,-4)); padded.fill(0);
  const h=iter.next().value; h.raw.fill(0); const d=iter.next().value; d.raw.fill(0);
  const m=iter.next().value; assert.equal(m.fields[1].value,140); assert.notEqual(m.fields[1].raw.buffer,padded.buffer);
});
test('byte, record, chain and developer metadata budgets and explicit cancellation',()=>{
  error(()=>events(basicFile(),{maxBytes:4}),'limit'); error(()=>events(basicFile(),{maxRecords:1}),'limit');
  error(()=>events(Uint8Array.from([...basicFile(),...basicFile()]),{maxFiles:1}),'limit');
  const controller=new AbortController(),iter=readFit(basicFile(),{signal:controller.signal}); iter.next(); controller.abort(); error(()=>iter.next(),'aborted');
  const b=file([definition(206,[[0,1,2],[1,1,2],[2,1,2]]),[0,0,0,2],[0,0,1,2]]); error(()=>events(b,{maxDeveloperFields:1}),'limit');
  for(const maxRecords of [0,NaN,Infinity,1.5]) error(()=>readFit(basicFile(),{maxRecords}),'input');
});
test('bad definition widths, duplicates, architecture, reserved flags and undefined data',()=>{
  const variants=[definition(20,[[3,3,0x84]]),definition(20,[[3,1,2],[3,1,2]]),definition(20,[[255,1,2]]),[64,0,2,20,0,0],[64,1,0,20,0,0],[16],[32],[0]];
  for(const records of variants) error(()=>events(file([records])),'definition');
  error(()=>events(file([definition(20,[[3,1,2]]),[0]])),'truncated');
});
test('empty and shared input rejected; iterator can release early without collecting',()=>{
  error(()=>readFit(new Uint8Array()),'input'); error(()=>readFit(new Uint8Array(new SharedArrayBuffer(10))),'input');
  const iter=readFit(basicFile());iter.next();assert.equal(iter.return().done,true);
});
function nodeWorkerFactory(onTerminate=()=>{},entry='./fit-node-worker.mjs') {
  return () => {
    const worker=new Worker(new URL(entry,import.meta.url));
    const wrappers=new Map();
    return {postMessage:(m,t)=>worker.postMessage(m,t),terminate:()=>{onTerminate();void worker.terminate();},
      addEventListener:(type,listener)=>{const fn=type==='message'?data=>listener({data}):listener;wrappers.set(listener,fn);worker.on(type,fn);},
      removeEventListener:(type,listener)=>worker.off(type,wrappers.get(listener)??listener)};
  };
}
test('actual Node worker returns bounded transferable batches with exact bigint and owned input',async()=>{
  const b=file([definition(20,[[9,8,0x8f]]),[0,1,0,0,0,0,0,32,0],[0,2,0,0,0,0,0,32,0]]), batches=[];
  let terminated=0;
  await readFitInWorker(b,{batchSize:2,workerFactory:nodeWorkerFactory(()=>terminated++),onBatch:async events=>{batches.push(events);await new Promise(r=>setTimeout(r,2));}});
  assert.equal(terminated,1);assert.ok(b.byteLength>0);assert.deepEqual(batches.map(b=>b.length),[2,2,1]);
  assert.equal(batches.flat().find(e=>e.kind==='message').fields[0].value,9007199254740993n);
});
test('worker runtime sends no further batch until exact acknowledgement',()=>{
  let receive;const sent=[];startFitWorker({onMessage:l=>receive=l,postMessage:m=>sent.push(m)});
  receive({type:'start',bytes:basicFile(),batchSize:1,options:{}});assert.equal(sent.length,1);
  receive({type:'ack',sequence:0});assert.equal(sent.length,2);receive({type:'ack',sequence:1});assert.equal(sent.length,3);
  receive({type:'ack',sequence:2});assert.equal(sent.length,4);receive({type:'ack',sequence:3});assert.equal(sent[4].type,'done');
});
test('actual worker propagates reader errors and a rejecting consumer terminates import',async()=>{
  const broken=basicFile();broken[broken.length-1]^=1;
  await assert.rejects(readFitInWorker(broken,{workerFactory:nodeWorkerFactory(),onBatch:()=>assert.fail('CRC must fail first')}),e=>e instanceof FitError&&e.code==='crc');
  let calls=0,terminated=0;
  await assert.rejects(readFitInWorker(basicFile(),{batchSize:1,workerFactory:nodeWorkerFactory(()=>terminated++),onBatch:()=>{calls++;throw new Error('consumer');}}),/consumer/);
  assert.equal(calls,1);assert.equal(terminated,1);
  await assert.rejects(readFitInWorker(basicFile(),{workerFactory:nodeWorkerFactory(),onBatch:()=>Promise.reject()}),/FIT import failed/);
});
test('abort terminates while consumer is pending; late settlement cannot acknowledge',async()=>{
  const controller=new AbortController();let release,terminated=0;
  const job=readFitInWorker(basicFile(),{batchSize:1,signal:controller.signal,workerFactory:nodeWorkerFactory(()=>terminated++),onBatch:()=>{controller.abort();return new Promise(r=>release=r);}});
  await assert.rejects(job,e=>e instanceof FitError&&e.code==='aborted');release();assert.equal(terminated,1);
});
test('worker deadline and validation clean up listeners and resources',async()=>{
  let terminated=0;const listeners=new Map();
  await assert.rejects(readFitInWorker(basicFile(),{timeoutMs:20,workerFactory:()=>({postMessage(){},terminate(){terminated++;},addEventListener:(t,l)=>listeners.set(t,l),removeEventListener:t=>listeners.delete(t)}),onBatch(){}}),/deadline/);
  assert.equal(terminated,1);assert.equal(listeners.size,0);
  await assert.rejects(readFitInWorker(basicFile(),{batchSize:0,onBatch(){}}),FitError);
});
test('worker protocol rejects duplicated acknowledgements and respects reader budgets',()=>{
  let receive;const sent=[];startFitWorker({onMessage:l=>receive=l,postMessage:m=>sent.push(m)});
  receive({type:'start',bytes:basicFile(),batchSize:1,options:{maxRecords:1}});
  receive({type:'ack',sequence:0}); receive({type:'ack',sequence:1}); assert.equal(sent.at(-1).code,'limit');
  let receive2;const out=[];startFitWorker({onMessage:l=>receive2=l,postMessage:m=>out.push(m)});
  receive2({type:'start',bytes:basicFile(),batchSize:1,options:{}});receive2({type:'ack',sequence:99});assert.equal(out.at(-1).type,'error');
});
test('developer application redefinition clears stale field type metadata',()=>{
  const m=messages(file([definition(206,[[0,1,2],[1,1,2],[2,1,2]]),[0,0,0,0x84],definition(207,[[3,1,2]],{local:1}),[1,0],definition(20,[],{dev:[[0,2,0]]}),[0,1,2]]));
  assert.equal(m.at(-1).developerFields[0].decoded,undefined);
});
test('exact emitted browser worker entry imports resolve and run through a Node platform shim',async()=>{
  let messages=0;
  await readFitInWorker(basicFile(),{workerFactory:nodeWorkerFactory(()=>{},'./fit-browser-node-worker.mjs'),onBatch:events=>{messages+=events.filter(e=>e.kind==='message').length;}});
  assert.equal(messages,1);
});
test('every integer and float invalid sentinel and zero-invalid variant retains its bytes',()=>{
  const types=[0,1,2,0x83,0x84,0x85,0x86,0x88,0x89,10,0x8b,0x8c,13,0x8e,0x8f,0x90];
  const sizes=[1,1,1,2,2,4,4,4,8,1,2,4,3,8,8,8];
  for(const le of [true,false]) {
    const data=types.flatMap((t,i)=>{
      const b=new Array(sizes[i]).fill([10,0x8b,0x8c,0x90].includes(t)?0:255);
      if([1,0x83,0x85,0x8e].includes(t))b[le?b.length-1:0]=127;return b;
    });
    const m=messages(file([definition(20,types.map((t,i)=>[i,sizes[i],t]),{le}),[0,...data]]))[0];
    assert.ok(m.fields.every(f=>f.value===null));assert.equal(m.fields.reduce((sum,f)=>sum+f.raw.length,0),data.length);
  }
});
