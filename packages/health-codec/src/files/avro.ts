import {binaryFile, fileBytes, HealthImportError, importInteger, checkImportAbort, utf8, type BinaryFileSource} from './binary.js';

/** Writer schema, including unknown attributes and logical-type annotations. No reader-schema resolution or logical coercion. */
export type AvroSchema = string | readonly AvroSchema[] | {readonly type: AvroSchema; readonly [attribute: string]: unknown};
export type AvroValue = null | boolean | number | bigint | string | Uint8Array | AvroValue[] | {[field: string]: AvroValue};
export interface AvroReadOptions {
  readonly signal?: AbortSignal;
  readonly maxFileBytes?: number;
  readonly maxHeaderBytes?: number;
  readonly maxBlockBytes?: number;
  readonly maxDecodedBlockBytes?: number;
  readonly maxRecords?: number;
  readonly maxBlockRecords?: number;
  /** Aggregate decoded nodes per block, including array items, map keys and primitive values. */
  readonly maxValues?: number;
  readonly maxDepth?: number;
  /** Host codec for deflate or optional codecs. Must enforce maxOutputBytes while inflating, not after unbounded allocation.
   * The Avro snappy payload includes its trailing big-endian CRC32, which the host must verify. */
  readonly decompress?: (codec: string, bytes: Uint8Array, context: {readonly maxOutputBytes: number; readonly signal?: AbortSignal}) => Promise<Uint8Array>;
}
export type AvroEvent =
  | {readonly type: 'header'; readonly schema: AvroSchema; readonly schemaText: string; readonly codec: string; /** Native map entries as a null-prototype object, compatible with the common HTTP/socket wire codec. */ readonly metadata: Readonly<Record<string, Uint8Array>>; readonly sync: Uint8Array}
  | {readonly type: 'block'; readonly blockIndex: number; readonly firstRecordIndex: number; readonly offset: number; readonly records: readonly AvroValue[]; /** Exact encoded compressed payload, without count/length/sync. */ readonly raw: Uint8Array};

function limits(o: AvroReadOptions) {
  return {file: importInteger(o.maxFileBytes ?? 1024 ** 3, 1, Number.MAX_SAFE_INTEGER), header: importInteger(o.maxHeaderBytes ?? 1024 ** 2, 32, 16 * 1024 ** 2), block: importInteger(o.maxBlockBytes ?? 16 * 1024 ** 2, 1, 128 * 1024 ** 2), decoded: importInteger(o.maxDecodedBlockBytes ?? 64 * 1024 ** 2, 1, 256 * 1024 ** 2), records: importInteger(o.maxRecords ?? 100000, 1, 10000000), blockRecords: importInteger(o.maxBlockRecords ?? 1024, 1, 65536), values: importInteger(o.maxValues ?? 2000000, 1, 16000000), depth: importInteger(o.maxDepth ?? 64, 1, 128)};
}
const bad = (): never => {throw new HealthImportError('format');};
const count = (n: bigint, max: number) => {if (n < 0n) bad(); if (n > BigInt(max)) throw new HealthImportError('capacity'); return Number(n);};

class Cursor {
  offset = 0;
  readonly view: DataView;
  constructor(readonly bytes: Uint8Array, readonly maxValues: number, readonly maxDepth: number, readonly signal?: AbortSignal) {this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);}
  values = 0;
  node(depth: number) {checkImportAbort(this.signal); if (depth > this.maxDepth || ++this.values > this.maxValues) throw new HealthImportError('capacity');}
  take(n: number): Uint8Array {if (n < 0 || this.offset + n > this.bytes.length) throw new HealthImportError('truncated', this.offset); const b = this.bytes.subarray(this.offset, this.offset + n); this.offset += n; return b;}
  long(): bigint {let u = 0n; for (let i = 0; i < 10; i++) {const b = this.take(1)[0]; if (i === 9 && b > 1) bad(); u |= BigInt(b & 127) << BigInt(7 * i); if (!(b & 128)) return (u >> 1n) ^ -(u & 1n);} return bad();}
  bytesValue(): Uint8Array {return this.take(count(this.long(), this.bytes.length)).slice();}
  string(): string {return utf8(this.bytesValue());}
}

type Decode = (cursor: Cursor, depth: number) => AvroValue;
/** Compile a bounded closure tree once. Never generates source, evaluates code, applies defaults or drops unknown writer fields. */
function compile(schema: unknown, maxDepth: number): Decode {
  const names = new Map<string, Decode>(); let nodes = 0;
  function build(s: unknown, ns = '', depth = 0): Decode {
    if (++nodes > 8192 || depth > maxDepth) throw new HealthImportError('capacity');
    let decode: Decode;
    if (Array.isArray(s)) {
      if (!s.length || s.some(Array.isArray)) return bad();
      const branches = s.map(x => build(x, ns, depth + 1));
      decode = (c, d) => {const i = count(c.long(), branches.length - 1); return branches[i](c, d + 1);};
    } else if (typeof s === 'string') {
      switch (s) {
        case 'null': decode = () => null; break;
        case 'boolean': decode = c => {const b = c.take(1)[0]; return b === 0 ? false : b === 1 ? true : bad();}; break;
        case 'long': decode = c => c.long(); break;
        case 'int': decode = c => {const n = c.long(); return n < -2147483648n || n > 2147483647n ? bad() : Number(n);}; break;
        case 'float': decode = c => {const p = c.offset; c.take(4); return c.view.getFloat32(p, true);}; break;
        case 'double': decode = c => {const p = c.offset; c.take(8); return c.view.getFloat64(p, true);}; break;
        case 'bytes': decode = c => c.bytesValue(); break;
        case 'string': decode = c => c.string(); break;
        default: {const named = names.get(s.includes('.') ? s : ns ? ns + '.' + s : s); if (!named) return bad(); decode = named;}
      }
    } else if (s && typeof s === 'object') {
      const o = s as Record<string, unknown>;
      if (['record', 'enum', 'fixed'].includes(o.type as string)) {
        if (typeof o.name !== 'string' || !/^[A-Za-z_][\w]*(\.[A-Za-z_][\w]*)*$/.test(o.name)) return bad();
        const namespace = o.namespace ?? ns; if (typeof namespace !== 'string' || namespace && !/^[A-Za-z_][\w]*(\.[A-Za-z_][\w]*)*$/.test(namespace)) return bad();
        const full = o.name.includes('.') ? o.name : namespace ? namespace + '.' + o.name : o.name;
        if (names.has(full)) return bad();
        let body: Decode | undefined;
        names.set(full, (c, d) => body!(c, d));
        if (o.type === 'record') {
          if (!Array.isArray(o.fields)) return bad();
          const seen = new Set<string>(), fields = o.fields.map((f: unknown) => {
            if (!f || typeof f !== 'object') return bad(); const field = f as Record<string, unknown>;
            if (typeof field.name !== 'string' || !/^[A-Za-z_]\w*$/.test(field.name) || seen.has(field.name)) return bad();
            seen.add(field.name); return [field.name, build(field.type, full.includes('.') ? full.slice(0, full.lastIndexOf('.')) : '', depth + 1)] as const;
          });
          body = (c, d) => {const result: Record<string, AvroValue> = Object.create(null); for (const [key, fn] of fields) result[key] = fn(c, d + 1); return result;};
        } else if (o.type === 'enum') {
          if (!Array.isArray(o.symbols) || !o.symbols.length || o.symbols.some(x => typeof x !== 'string' || !/^[A-Za-z_]\w*$/.test(x)) || new Set(o.symbols).size !== o.symbols.length) return bad();
          const symbols = (o.symbols as string[]).slice(); body = c => symbols[count(c.long(), symbols.length - 1)];
        } else {const size = importInteger(o.size as number, 1, 128 * 1024 ** 2); body = c => c.take(size).slice();}
        decode = body;
      } else if (o.type === 'array' || o.type === 'map') {
        const isMap = o.type === 'map', item = build(isMap ? o.values : o.items, ns, depth + 1);
        decode = (c, d) => {
          const out: AvroValue[] | Record<string, AvroValue> = isMap ? Object.create(null) : [];
          let total = 0;
          for (;;) {
            let n = c.long(); if (!n) break;
            let end: number | undefined;
            if (n < 0n) {n = -n; end = c.offset; const size = count(c.long(), c.bytes.length); end = c.offset + size; if (end > c.bytes.length) throw new HealthImportError('truncated', c.offset);}
            const size = count(n, c.maxValues); total += size; if (total > c.maxValues) throw new HealthImportError('capacity');
            for (let i = 0; i < size; i++) {
              if (isMap) {c.node(d + 1); const key = c.string(); if (Object.hasOwn(out, key)) bad(); (out as Record<string, AvroValue>)[key] = item(c, d + 1);}
              else (out as AvroValue[]).push(item(c, d + 1));
            }
            if (end !== undefined && c.offset !== end) bad();
          }
          return out;
        };
      } else return build(o.type, ns, depth + 1);
    } else return bad();
    return (c, d) => {c.node(d); return decode(c, d);};
  }
  return build(schema);
}

/** Bounded platform inflater for required Avro raw-DEFLATE blocks. Optional codecs require an explicit host implementation. */
export async function decompressAvro(codec: string, bytes: Uint8Array, context: {readonly maxOutputBytes: number; readonly signal?: AbortSignal}): Promise<Uint8Array> {
  checkImportAbort(context.signal);
  importInteger(context.maxOutputBytes, 1, 256 * 1024 ** 2);
  if (codec !== 'deflate' || typeof DecompressionStream === 'undefined') throw new HealthImportError('unsupported');
  let decoder: DecompressionStream;
  try {decoder = new DecompressionStream('deflate-raw');} catch {throw new HealthImportError('unsupported');}
  const stream = new Blob([new Uint8Array(bytes)]).stream().pipeThrough(decoder), reader = stream.getReader();
  const chunks: Uint8Array[] = []; let total = 0;
  const abort = () => {void reader.cancel().catch(() => {});};
  context.signal?.addEventListener('abort', abort, {once: true});
  try {
    for (;;) {checkImportAbort(context.signal); const item = await reader.read(); checkImportAbort(context.signal); if (item.done) break; total += item.value.byteLength; if (total > context.maxOutputBytes) throw new HealthImportError('capacity'); chunks.push(item.value);}
    const out = new Uint8Array(total); let offset = 0; for (const chunk of chunks) {out.set(chunk, offset); offset += chunk.length;} return out;
  } catch (e) {throw e instanceof HealthImportError ? e : new HealthImportError('format');}
  finally {context.signal?.removeEventListener('abort', abort); await reader.cancel().catch(() => {}); reader.releaseLock();}
}

/** Async random-access OCF reader: Blob/range source avoids whole-file loading. One validated block is yielded per consumer pull.
 * int=number, long=bigint, float/double=number, bytes/fixed=owned Uint8Array; record/map have null prototypes.
 * Unions expose the selected value; schema and encoded block retain the branch discriminator. Logical types remain native.
 * null and deflate supported; no RPC/single-object encoding, reader-schema resolution, encryption or ZIP extraction. */
export async function* readAvro(input: Uint8Array | Blob | BinaryFileSource, options: AvroReadOptions = {}): AsyncGenerator<AvroEvent> {
  const o = {...options}, l = limits(o);
  const inputSize=input instanceof Uint8Array?input.byteLength:input?.size;
  if(typeof inputSize!=='number'||!Number.isSafeInteger(inputSize)||inputSize<4)throw new HealthImportError('input');
  if(inputSize>l.file)throw new HealthImportError('capacity');
  const sourceInput = input instanceof Uint8Array || typeof Blob !== 'undefined' && input instanceof Blob ? binaryFile(input as Uint8Array | Blob) : input as BinaryFileSource;
  if (!sourceInput || typeof sourceInput.read !== 'function') throw new HealthImportError('input');
  const source:BinaryFileSource={size:inputSize,read:sourceInput.read.bind(sourceInput)};
  importInteger(source.size, 4, l.file); checkImportAbort(o.signal);
  let offset = 0, window = new Uint8Array(0), windowStart = 0, header = true;
  const ownedRange=async(start:number,size:number)=>{try{return new Uint8Array(await fileBytes(source,start,size,o.signal));}catch(e){throw e instanceof HealthImportError?e:new HealthImportError('format',start);}};
  const take = async (size: number) => {
    checkImportAbort(o.signal); if (header && offset + size > l.header) throw new HealthImportError('capacity', offset);
    if (offset + size > source.size) throw new HealthImportError('truncated', offset);
    let b: Uint8Array;
    if (offset >= windowStart && offset + size <= windowStart + window.length) b = window.subarray(offset - windowStart, offset - windowStart + size);
    else if (size < 65536) {windowStart = offset; window = await ownedRange(offset,Math.min(65536,source.size-offset)); b = window.subarray(0, size);}
    else b = await ownedRange(offset,size);
    offset += size; return b.slice();
  };
  const long = async () => {let u = 0n; for (let i = 0; i < 10; i++) {const b = (await take(1))[0]; if (i === 9 && b > 1) bad(); u |= BigInt(b & 127) << BigInt(i * 7); if (!(b & 128)) return (u >> 1n) ^ -(u & 1n);} return bad();};
  const bytes = async () => take(count(await long(), l.header));
  if ((await take(4)).some((b, i) => b !== [79, 98, 106, 1][i])) bad();
  const metadata = new Map<string, Uint8Array>();
  for (;;) {
    let n = await long(); if (!n) break; let end: number | undefined;
    if (n < 0n) {n = -n; const size = count(await long(), l.header); end = offset + size;}
    const size = count(n, 1024); if (metadata.size + size > 1024) throw new HealthImportError('capacity');
    for (let i = 0; i < size; i++) {const key = utf8(await bytes()); if (metadata.has(key)) bad(); metadata.set(key, await bytes());}
    if (end !== undefined && offset !== end) bad();
  }
  const sync = await take(16), schemaBytes = metadata.get('avro.schema'); if (!schemaBytes) bad();
  const schemaText = utf8(schemaBytes!), codec = metadata.has('avro.codec') ? utf8(metadata.get('avro.codec')!) : 'null';
  let schema: AvroSchema; try {schema = JSON.parse(schemaText) as AvroSchema;} catch {return bad();}
  const decode = compile(schema, l.depth);
  if (codec !== 'null' && codec !== 'deflate' && !o.decompress) throw new HealthImportError('unsupported');
  // Exposed schema mutations cannot change the already-compiled decoder. Returned metadata and raw blocks are caller-owned.
  const metadataFields:Record<string,Uint8Array>=Object.create(null);for(const [key,value]of metadata)metadataFields[key]=value;
  yield {type: 'header', schema, schemaText, codec, metadata:metadataFields, sync: sync.slice()}; header = false;
  let blockIndex = 0, firstRecordIndex = 0;
  while (offset < source.size) {
    checkImportAbort(o.signal); const start = offset, n = count(await long(), l.blockRecords); if (!n) bad();
    if (firstRecordIndex + n > l.records) throw new HealthImportError('capacity', start);
    const size = count(await long(), l.block), raw = await take(size), marker = await take(16);
    if (marker.some((b, i) => b !== sync[i])) bad();
    let data: Uint8Array;
    try {data = codec === 'null' ? raw : await (o.decompress ?? decompressAvro)(codec, raw.slice(), {maxOutputBytes: l.decoded, signal: o.signal});}
    catch (e) {throw e instanceof HealthImportError ? e : new HealthImportError('format', start);}
    checkImportAbort(o.signal);
    if (!(data instanceof Uint8Array) || typeof SharedArrayBuffer !== 'undefined' && data.buffer instanceof SharedArrayBuffer) throw new HealthImportError('format', start);
    if (data.length > l.decoded) throw new HealthImportError('capacity', start);
    const cursor = new Cursor(data, l.values, l.depth, o.signal), records: AvroValue[] = [];
    for (let i = 0; i < n; i++) records.push(decode(cursor, 0));
    if (cursor.offset !== data.length) bad();
    yield {type: 'block', blockIndex: blockIndex++, firstRecordIndex, offset: start, records, raw}; firstRecordIndex += n;
  }
  checkImportAbort(o.signal);
}
