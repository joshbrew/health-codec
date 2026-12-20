import test from 'node:test';
import assert from 'node:assert/strict';
import { encodeHealthWire, decodeHealthWire, HealthWireError } from '../dist/rpc/wire.js';
const roundtrip = (value) => decodeHealthWire(encodeHealthWire(value));
test('wire retains every typed array format, exceptional floats, BigInt and exact owned subranges', () => {
  for (const Type of [
    Int8Array,
    Uint8Array,
    Uint8ClampedArray,
    Int16Array,
    Uint16Array,
    Int32Array,
    Uint32Array,
    Float32Array,
    Float64Array,
    BigInt64Array,
    BigUint64Array,
  ]) {
    const big = Type === BigInt64Array || Type === BigUint64Array,
      input = new Type(big ? [1n, 9223372036854775800n] : [1, 2]);
    assert.deepEqual(roundtrip(input), input);
  }
  const input = {
    values: new Float64Array([NaN, Infinity, -Infinity, -0]),
    big: 2n ** 63n,
    absent: undefined,
  };
  assert.deepEqual(roundtrip(input), input);
  const backing = new Uint8Array([99, 1, 2, 88]),
    view = new DataView(backing.buffer, 1, 2),
    output = roundtrip(view);
  assert.equal(output.buffer.byteLength, 2);
  assert.deepEqual([...new Uint8Array(output.buffer)], [1, 2]);
});
test('wire deduplicates raw/projection references without confusing native tag-like keys', () => {
  const samples = new Float32Array([1, 2]),
    raw = { samples },
    input = { raw, data: { ppg: raw }, r: 0, s: 'bigint', t: 'typed' };
  const output = roundtrip(input);
  assert.strictEqual(output.raw, output.data.ppg);
  assert.strictEqual(output.raw.samples, output.data.ppg.samples);
  assert.deepEqual(output, input);
});
test('wire preserves null prototypes, prototype-like owned keys, dates and arraybuffers', () => {
  const input = Object.create(null);
  Object.defineProperty(input, '__proto__', { value: { danger: true }, enumerable: true });
  input.constructor = 'native';
  input.date = new Date(1234);
  input.buffer = new Uint8Array([3]).buffer;
  const output = roundtrip(input);
  assert.equal(Object.getPrototypeOf(output), null);
  assert.equal(output.__proto__.danger, true);
  assert.equal({}.danger, undefined);
  assert.deepEqual(output.date, input.date);
  assert.deepEqual(output.buffer, input.buffer);
});
test('wire rejects executable, accessor, SDK class, cyclic and shared memory values', () => {
  const cycle = {};
  cycle.self = cycle;
  for (const value of [
    () => {},
    new (class NativeSdk {})(),
    cycle,
    new SharedArrayBuffer(8),
    {
      get token() {
        throw new Error('must not execute');
      },
    },
  ])
    assert.throws(() => encodeHealthWire(value), HealthWireError);
});
test('wire preserves ordered Maps,native values,object keys and repeated metadata identity', () => {
  const key={id:'native'},samples=new Float64Array([NaN,-0,Infinity]);
  const meta=new Map([['__proto__',[9007199254740993n]],['custom',samples],[key,{native:true}]]);
  const output=roundtrip({key,raw:meta,data:{imaging:meta}});
  assert.ok(output.raw instanceof Map);assert.strictEqual(output.raw,output.data.imaging);
  assert.deepEqual([...output.raw.keys()].slice(0,2),['__proto__','custom']);
  assert.deepEqual(output.raw.get('__proto__'),[9007199254740993n]);
  assert.deepEqual(output.raw.get('custom'),samples);assert.equal(output.raw.get(output.key).native,true);
  assert.equal({}.native,undefined);
});
test('wire Map transport rejects cycles,subclasses,accessors and oversized entry lists without invoking custom methods', () => {
  const cycle=new Map();cycle.set('self',cycle);
  const accessor=new Map();Object.defineProperty(accessor,'size',{get(){throw Error('must not run');}});
  class NativeMap extends Map {entries(){throw Error('must not run');}}
  for(const input of [cycle,accessor,new NativeMap()])assert.throws(()=>encodeHealthWire(input),HealthWireError);
  assert.throws(()=>encodeHealthWire(new Map([['a',1],['b',2]]),{maxNodes:1}),{code:'capacity'});
});
test('wire Map decoder refuses duplicate keys,malformed pairs and self references', () => {
  for(const entries of [[['a',1],['a',2]],[['a',1,2]],[['a',{r:0}]]]){
    assert.throws(()=>decodeHealthWire(JSON.stringify({version:1,root:{r:0},nodes:[{t:'map',v:entries}]})),{code:'format'});
  }
});
test('wire bounds encoded/decoded bytes, nodes and nesting', () => {
  assert.throws(() => encodeHealthWire('long', { maxBytes: 8 }), { code: 'capacity' });
  assert.throws(() => roundtrip({ a: new Uint8Array(9 * 1024 ** 2) }), { code: 'capacity' });
  assert.throws(() => encodeHealthWire([{}, {}], { maxNodes: 2 }), { code: 'capacity' });
  assert.throws(() => encodeHealthWire({ a: { b: {} } }, { maxDepth: 1 }), { code: 'capacity' });
  assert.throws(() => decodeHealthWire(encodeHealthWire('hello'), { maxBytes: 8 }), { code: 'capacity' });
});
test('wire rejects malformed UTF8, missing references, cycles and unaligned binary', () => {
  for (const input of [
    new Uint8Array([255]),
    '{}',
    JSON.stringify({ version: 1, root: { r: 0 }, nodes: [] }),
    JSON.stringify({ version: 1, root: { r: 0 }, nodes: [{ t: 'array', v: [{ r: 0 }] }] }),
    JSON.stringify({ version: 1, root: { r: 0 }, nodes: [{ t: 'typed', f: 'f64', v: 'AQ==' }] }),
  ])
    assert.throws(() => decodeHealthWire(input), { code: 'format' });
});

test('multi-megabyte canonical byte projection retains all byte values,subrange ownership and shared identity',()=>{
  const backing=new Uint8Array(1024*1024+17);for(let i=0;i<backing.length;i++)backing[i]=i%256;
  const selected=backing.subarray(7,backing.length-5),input={raw:selected,data:{image:selected}};
  const out=roundtrip(input);assert.deepEqual(out.raw,selected);assert.equal(out.raw,out.data.image);assert.equal(out.raw.buffer.byteLength,selected.byteLength);
});

test('host bulk base64 and portable browser paths preserve canonical bytes,exact view ownership and invalid-input rejection',async()=>{
  const savedBuffer=globalThis.Buffer;
  const from=Object.getOwnPropertyDescriptor(Uint8Array,'fromBase64');
  const to=Object.getOwnPropertyDescriptor(Uint8Array.prototype,'toBase64');
  const variants=[];
  try{
    globalThis.Buffer=undefined;
    delete Uint8Array.fromBase64;delete Uint8Array.prototype.toBase64;
    variants.push(await import('../dist/rpc/wire.js?portable-base64-proof'));
    Object.defineProperty(Uint8Array,'fromBase64',{configurable:true,value:text=>Uint8Array.from(savedBuffer.from(text,'base64'))});
    Object.defineProperty(Uint8Array.prototype,'toBase64',{configurable:true,value:function(){return savedBuffer.from(this.buffer,this.byteOffset,this.byteLength).toString('base64');}});
    variants.push(await import('../dist/rpc/wire.js?native-bulk-base64-proof'));
  }finally{
    globalThis.Buffer=savedBuffer;
    if(from)Object.defineProperty(Uint8Array,'fromBase64',from);else delete Uint8Array.fromBase64;
    if(to)Object.defineProperty(Uint8Array.prototype,'toBase64',to);else delete Uint8Array.prototype.toBase64;
  }
  for(const wire of [{encodeHealthWire,decodeHealthWire},...variants]){
    for(const length of [0,1,2,3,7,32769,65537]){
      const backing=Uint8Array.from({length:length+2},(_,i)=>i&255),input=backing.subarray(1,length+1);
      const encoded=wire.encodeHealthWire(input,{maxBytes:1048576});
      assert.deepEqual(encoded,encodeHealthWire(input,{maxBytes:1048576}));
      const out=wire.decodeHealthWire(encoded,{maxBytes:1048576});
      assert.equal(Object.getPrototypeOf(out),Uint8Array.prototype);
      assert.equal(out.byteOffset,0);assert.equal(out.buffer.byteLength,length);assert.deepEqual(out,input);
    }
    for(const text of ['A','AA=A','====','AA-_','AA==\n']){
      const raw=JSON.stringify({version:1,root:{r:0},nodes:[{t:'typed',f:'u8',v:text}]});
      assert.throws(()=>wire.decodeHealthWire(raw),{code:'format'});
    }
  }
});
