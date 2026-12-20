import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readAvro} from '../dist/files/avro.js';
import {binaryFile,HealthImportError} from '../dist/files/binary.js';
const fixture=name=>new Uint8Array(readFileSync(new URL('./fixtures/empatica/'+name,import.meta.url)));
const collect=it=>Array.fromAsync(it),is=code=>e=>e instanceof HealthImportError&&e.code===code;
const enc=new TextEncoder(),cat=(...parts)=>Uint8Array.from(parts.flatMap(x=>[...x]));
function long(n){n=BigInt(n);let u=(n<<1n)^(n>>63n),b=[];do{let x=Number(u&127n);u>>=7n;b.push(x|(u?128:0));}while(u);return Uint8Array.from(b);}
const bytes=b=>cat(long(b.length),b),str=s=>bytes(enc.encode(s));
function ocf(schema,payload,{codec='null',records=1}={}){const sync=Uint8Array.from({length:16},(_,i)=>i+1);return cat([79,98,106,1],long(2),str('avro.schema'),str(JSON.stringify(schema)),str('avro.codec'),str(codec),[0],sync,long(records),bytes(payload),sync);}
for(const codec of ['null','deflate'])test(`Apache Python ${codec} multi-block fixtures decode without long rounding`,async()=>{
 const events=await collect(readAvro(fixture(`embraceplus-${codec}.avro`)));assert.equal(events.length,4);assert.equal(events[0].codec,codec);assert.equal(events[0].schema.name,'SyntheticEmbracePlus');
 for(const [i,e]of events.slice(1).entries()){assert.equal(e.firstRecordIndex,i);assert.equal(e.blockIndex,i);assert.equal(e.records[0].rawData.systolicPeaks.peaksTimeNanos[0],1800000000000000123n);assert.equal(e.records[0].rawData.futureField.__proto__,'literal');assert.ok(e.raw.byteLength>0);}
});
test('all Avro binary primitive/named/recursive/union/map/fixed/enum types match independent Python writer',async()=>{
 const [header,block]=await collect(readAvro(fixture('types.avro'))),r=block.records[0];assert.equal(r.i,-2147483648);assert.equal(r.l,9223372036854775807n);assert.equal(r.map.__proto__,-9223372036854775808n);assert.equal(Object.getPrototypeOf(r),null);assert.equal(Object.getPrototypeOf(r.map),null);assert.equal(r.f,1.25);assert.equal(r.d,-2.5);assert.equal(r.b,true);assert.deepEqual([...r.bytes],[0,1,255]);assert.deepEqual([...r.fixed],[120,121,122]);assert.equal(r.enum,'SECOND');assert.equal(r.nullable,'hello');assert.equal(r.tree.next.value,2);assert.equal(r.tree.next.next,null);assert.equal(header.metadata['avro.schema'] instanceof Uint8Array,true);
});
test('schema and sync metadata mutations after header do not change compiled decoder',async()=>{
 const it=readAvro(fixture('types.avro')),h=(await it.next()).value;h.schema.fields.find(f=>f.name==='enum').type.symbols[1]='CHANGED';h.sync.fill(0);h.metadata['avro.schema'].fill(0);const block=(await it.next()).value;assert.equal(block.records[0].enum,'SECOND');await it.return();
});
test('negative-sized array/map blocks validate exact declared bytes, zero terminators and block count',async()=>{
 const schema={type:'record',name:'Arrays',fields:[{name:'a',type:{type:'array',items:'int'}},{name:'m',type:{type:'map',values:'string'}}]};
 const a=cat(long(2),long(-3)),m=cat(str('__proto__'),str('safe')),data=cat(long(-2),long(a.length),a,[0],long(-1),long(m.length),m,[0]);
 const [,block]=await collect(readAvro(ocf(schema,data)));assert.deepEqual(block.records[0].a,[2,-3]);assert.equal(block.records[0].m.__proto__,'safe');
 const bad=cat(long(-2),long(a.length+1),a,[0],long(-1),long(m.length),m,[0]);await assert.rejects(collect(readAvro(ocf(schema,bad))),is('format'));
});
test('bad magic, synchronization, truncated input, invalid varints and block remainder are rejected',async()=>{
 const good=fixture('types.avro'),bad=good.slice();bad[bad.length-1]^=1;await assert.rejects(collect(readAvro(bad)),is('format'));
 await assert.rejects(collect(readAvro(good.slice(0,-1))),is('truncated'));
 await assert.rejects(collect(readAvro(Uint8Array.of(0,0,0,0))),is('format'));
 await assert.rejects(collect(readAvro(ocf('long',Uint8Array.from({length:10},()=>255)))),is('format'));
 await assert.rejects(collect(readAvro(ocf('int',cat(long(1),[0])))),is('format'));
 await assert.rejects(collect(readAvro(ocf('boolean',[2]))),is('format'));
});
test('schema names, missing references, duplicate fields, union indices and invalid UTF8 fail explicitly',async()=>{
 for(const schema of ['Missing',{type:'record',name:'X',fields:[{name:'x',type:'int'},{name:'x',type:'int'}]}])await assert.rejects(collect(readAvro(ocf(schema,[0]))),is('format'));
 await assert.rejects(collect(readAvro(ocf(['null','int'],long(-1)))),is('format'));
 await assert.rejects(collect(readAvro(ocf('string',bytes([255])))),is('format'));
});
test('allocation, schema recursion, decoded-node, file, header and record limits apply before block delivery',async()=>{
 const f=fixture('types.avro');for(const options of [{maxFileBytes:4},{maxHeaderBytes:32},{maxBlockBytes:1},{maxValues:1},{maxDepth:1}])await assert.rejects(collect(readAvro(f,options)),is('capacity'));
 await assert.rejects(collect(readAvro(fixture('embraceplus-null.avro'),{maxRecords:1})),is('capacity'));
 await assert.rejects(collect(readAvro(ocf({type:'array',items:'null'},cat(long(1000000000),[0])))),is('capacity'));
 await assert.rejects(collect(readAvro(ocf('null',[],{records:2000}))),is('capacity'));
});
test('optional compression requires an explicit host codec and verifies output type/size',async()=>{
 const input=ocf('int',[2],{codec:'custom'});await assert.rejects(collect(readAvro(input)),is('unsupported'));
 const [,block]=await collect(readAvro(input,{decompress:async(codec,payload,ctx)=>{assert.equal(codec,'custom');assert.deepEqual([...payload],[2]);assert.ok(ctx.maxOutputBytes>0);return payload;}}));assert.equal(block.records[0],1);
 await assert.rejects(collect(readAvro(input,{decompress:async()=>new Uint8Array(3),maxDecodedBlockBytes:2})),is('capacity'));
 await assert.rejects(collect(readAvro(input,{decompress:async()=>{throw new Error('private source');}})),e=>e.code==='format'&&!e.message.includes('private'));
});
test('required raw deflate output is bounded during inflation, not just after decoding',async()=>{
 await assert.rejects(collect(readAvro(fixture('embraceplus-deflate.avro'),{maxDecodedBlockBytes:16})),is('capacity'));
});
test('range sources are demand driven, support Blob and enforce abort between blocks',async()=>{
 const f=fixture('embraceplus-null.avro'),source=binaryFile(f);let reads=0;const signal=new AbortController();
 const it=readAvro({size:source.size,async read(o,n,s){reads++;return source.read(o,n,s);}},{signal:signal.signal});await it.next();const held=reads;await new Promise(r=>setTimeout(r,5));assert.equal(reads,held);await it.next();signal.abort();await assert.rejects(it.next(),is('aborted'));
 assert.equal((await collect(readAvro(new Blob([f])))).length,4);
 await assert.rejects(collect(readAvro(f,{signal:AbortSignal.abort()})),is('aborted'));
 await assert.rejects(collect(readAvro({size:10,read:async()=>new Uint8Array(1)})),is('truncated'));
});
