import {binaryFile, fileBytes, checkImportAbort, HealthImportError, importInteger, utf8, type BinaryFileSource} from './binary.js';
import {readXml, xmlRecords, type XmlNode} from './xml.js';
export {binaryFile, HealthImportError, type BinaryFileSource} from './binary.js';
export type XdfFormat = 'int8' | 'int16' | 'int32' | 'int64' | 'float32' | 'double64' | 'string';
export interface XdfStreamInfo {
  readonly streamId: number; readonly channelCount: number; readonly nominalSampleRateHz: number;
  readonly format: XdfFormat | (string & {}); readonly name?: string; readonly type?: string;
  readonly node: XmlNode; readonly xml: string;
}
export interface XdfValuesByFormat {int8:Int8Array;int16:Int16Array;int32:Int32Array;int64:BigInt64Array;float32:Float32Array;double64:Float64Array;string:readonly string[]}
export type XdfValues = XdfValuesByFormat[XdfFormat];
export type XdfSamples = { [F in XdfFormat]: {
  readonly kind:'samples';readonly streamId:number;readonly sampleCount:number;readonly channelCount:number;readonly format:F;readonly values:XdfValuesByFormat[F];
  /** Source-clock seconds. Missing values are NaN with mask=0; no interpolation,dejitter,clock repair or UTC conversion. */
  readonly timestamps:Float64Array;readonly timestampPresent:Uint8Array;readonly raw:Uint8Array;readonly offset:number;
}}[XdfFormat];
export type XdfEvent =
  | {readonly kind: 'file-header'; readonly version: number; readonly xml: string; readonly node: XmlNode; readonly offset: number}
  | {readonly kind: 'stream-header'; readonly stream: XdfStreamInfo; readonly offset: number}
  | XdfSamples
  | {readonly kind: 'clock-offset'; readonly streamId: number; readonly collectionTimeSeconds: number; readonly offsetSeconds: number; readonly raw: Uint8Array; readonly offset: number}
  | {readonly kind: 'stream-footer'; readonly streamId: number; readonly xml: string; readonly node: XmlNode; readonly offset: number}
  | {readonly kind: 'boundary'; readonly raw: Uint8Array; readonly offset: number}
  | {readonly kind: 'unknown'; readonly tag: number; readonly raw: Uint8Array; readonly offset: number}
  | {readonly kind: 'end'; readonly chunks: number; readonly complete: boolean; readonly unclosedStreamIds: readonly number[]; readonly offset: number};
export interface XdfOptions {
  readonly maxFileBytes?: number; readonly maxChunkBytes?: number; readonly maxChunks?: number; readonly maxStreams?: number;
  readonly maxChannels?: number; readonly maxSamplesPerChunk?: number; readonly maxValuesPerChunk?: number; readonly maxStringBytes?: number;
  /** Unknown tags are emitted raw. Unknown sample formats fail explicitly rather than being decoded with a guessed element size. */
  readonly requireFooters?: boolean; readonly signal?: AbortSignal;
}
class Cursor {
  readonly view: DataView; pos = 0;
  constructor(readonly bytes: Uint8Array, readonly offset: number) {this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);}
  need(n: number) {if (n < 0 || this.pos + n > this.bytes.length) throw new HealthImportError('truncated', this.offset + this.pos);}
  u8() {this.need(1); return this.bytes[this.pos++];}
  u32() {this.need(4); const n = this.view.getUint32(this.pos, true); this.pos += 4; return n;}
  f64() {this.need(8); const n = this.view.getFloat64(this.pos, true); this.pos += 8; return n;}
  length() {
    const width = this.u8(); this.need(width);
    if (width === 1) return this.u8(); if (width === 4) return this.u32();
    if (width !== 8) throw new HealthImportError('format', this.offset + this.pos - 1);
    const n = this.view.getBigUint64(this.pos, true); this.pos += 8;
    if (n > BigInt(Number.MAX_SAFE_INTEGER)) throw new HealthImportError('capacity', this.offset + this.pos - 8); return Number(n);
  }
  end() {if (this.pos !== this.bytes.length) throw new HealthImportError('format', this.offset + this.pos);}
}
async function metadata(xml: string): Promise<XmlNode> {
  let node: XmlNode | undefined;
  for await (const item of xmlRecords(readXml(xml, {maxBytes: 16 * 1024 ** 2, maxTokenChars: 1024 ** 2}), e => e.depth === 0, {maxRecordChars: 16 * 1024 ** 2})) {if (node) throw new HealthImportError('format'); node = item.node;}
  if (!node || node.localName !== 'info' || node.namespaceURI) throw new HealthImportError('format'); return node;
}
function field(node: XmlNode, name: string, required = false): string | undefined {
  const nodes = node.content.filter((v): v is XmlNode => typeof v !== 'string' && v.localName === name && !v.namespaceURI);
  if (nodes.length > 1 || required && nodes.length !== 1 || nodes.some(n => n.content.some(v => typeof v !== 'string'))) throw new HealthImportError('format');
  return nodes[0]?.content.join('').trim();
}
const boundary = [0x43,0xa5,0x46,0xdc,0xcb,0xf5,0x41,0x0f,0xb3,0x0e,0xd5,0x46,0x73,0x83,0xcb,0xe4];
const numericWidths: Record<string, number> = {int8:1,int16:2,int32:4,int64:8,float32:4,double64:8};
/** XDF1 baseline reader. Exact int64/string values and clock observations remain native. No sample dropping, resampling or speculative clock repair. */
export async function* readXdf(input: BinaryFileSource | Uint8Array | Blob, options: XdfOptions = {}): AsyncGenerator<XdfEvent> {
  checkImportAbort(options.signal);
  if (input instanceof Uint8Array && input.length > (options.maxFileBytes ?? 8 * 1024 ** 3)) throw new HealthImportError('capacity');
  const source = input instanceof Uint8Array || typeof Blob !== 'undefined' && input instanceof Blob ? binaryFile(input) : input as BinaryFileSource;
  const maxFile = importInteger(options.maxFileBytes ?? 8 * 1024 ** 3, 4, Number.MAX_SAFE_INTEGER), maxChunk = importInteger(options.maxChunkBytes ?? 16 * 1024 ** 2, 2, 64 * 1024 ** 2);
  const maxChunks = importInteger(options.maxChunks ?? 10_000_000, 1, 100_000_000), maxStreams = importInteger(options.maxStreams ?? 256, 1, 4096), maxChannels = importInteger(options.maxChannels ?? 512, 0, 4096);
  const maxSamples = importInteger(options.maxSamplesPerChunk ?? 1_000_000, 1, 8_000_000), maxValues = importInteger(options.maxValuesPerChunk ?? 1_000_000, 1, 8_000_000), maxString = importInteger(options.maxStringBytes ?? 1024 ** 2, 0, 16 * 1024 ** 2);
  if (!source || typeof source.read !== 'function' || !Number.isSafeInteger(source.size) || source.size < 4 || source.size > maxFile) throw new HealthImportError('capacity');
  if (utf8(await fileBytes(source, 0, 4, options.signal)) !== 'XDF:') throw new HealthImportError('format');
  const streams = new Map<number, XdfStreamInfo>(), closed = new Set<number>(); let offset = 4, chunks = 0;
  while (offset < source.size) {
    if (++chunks > maxChunks) throw new HealthImportError('capacity', offset);
    const chunkOffset = offset, width = (await fileBytes(source, offset++, 1, options.signal))[0];
    if (![1,4,8].includes(width)) throw new HealthImportError('format', chunkOffset);
    const encoded = new Uint8Array(width + 1); encoded[0] = width; encoded.set(await fileBytes(source, offset, width, options.signal), 1); offset += width;
    const length = new Cursor(encoded, chunkOffset).length(); if (length < 2) throw new HealthImportError('format', chunkOffset); if (length > maxChunk) throw new HealthImportError('capacity', chunkOffset);
    const bytes = await fileBytes(source, offset, length, options.signal), view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), tag = view.getUint16(0, true), raw = bytes.subarray(2);
    const c = new Cursor(raw, offset + 2); offset += length;
    if (chunks === 1 && tag !== 1 || chunks > 1 && tag === 1) throw new HealthImportError('format', chunkOffset);
    if (tag === 1) {
      const xml = utf8(raw, chunkOffset), node = await metadata(xml), v = field(node, 'version', true)!;
      if (!/^1(?:\.\d+)?$/.test(v)) throw new HealthImportError('unsupported', chunkOffset);
      yield {kind: 'file-header', version: Number(v), xml, node, offset: chunkOffset};
    } else if (tag === 2) {
      const streamId = c.u32(); if (streams.has(streamId)) throw new HealthImportError('format', chunkOffset); if (streams.size >= maxStreams) throw new HealthImportError('capacity', chunkOffset);
      const xml = utf8(raw.subarray(c.pos), chunkOffset), node = await metadata(xml), count = field(node, 'channel_count', true)!, rate = field(node, 'nominal_srate', true)!, format = field(node, 'channel_format', true)!;
      if (!/^\d+$/.test(count) || !/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(rate) || !format) throw new HealthImportError('format', chunkOffset);
      const channelCount = Number(count), nominalSampleRateHz = Number(rate);
      if (!Number.isSafeInteger(channelCount) || channelCount > maxChannels || !Number.isFinite(nominalSampleRateHz)) throw new HealthImportError('capacity', chunkOffset);
      const stream: XdfStreamInfo = Object.freeze({streamId, channelCount, nominalSampleRateHz, format, name: field(node, 'name'), type: field(node, 'type'), node, xml}); streams.set(streamId, stream);
      yield {kind: 'stream-header', stream, offset: chunkOffset};
    } else if (tag === 3) {
      const streamId = c.u32(), stream = streams.get(streamId); if (!stream || closed.has(streamId)) throw new HealthImportError('format', chunkOffset);
      const {channelCount, format} = stream, sampleCount = c.length(), count = sampleCount * channelCount;
      if (sampleCount > maxSamples || count > maxValues || !Number.isSafeInteger(count)) throw new HealthImportError('capacity', chunkOffset);
      const constructors = {int8: Int8Array, int16: Int16Array, int32: Int32Array, int64: BigInt64Array, float32: Float32Array, double64: Float64Array} as const;
      if (format !== 'string' && !Object.hasOwn(constructors, format)) throw new HealthImportError('unsupported', chunkOffset);
      const values: XdfValues = format === 'string' ? [] : new constructors[format as keyof typeof constructors](count);
      const timestamps = new Float64Array(sampleCount); timestamps.fill(NaN); const timestampPresent = new Uint8Array(sampleCount);
      for (let sample = 0; sample < sampleCount; sample++) {
        const timestampBytes = c.u8();
        if (timestampBytes === 8) {const t = c.f64(); if (!Number.isFinite(t)) throw new HealthImportError('format', chunkOffset); timestamps[sample] = t; timestampPresent[sample] = 1;}
        else if (timestampBytes !== 0) throw new HealthImportError('format', chunkOffset);
        for (let channel = 0; channel < channelCount; channel++) {
          const index = sample * channelCount + channel;
          if (format === 'string') {const length = c.length(); if (length > maxString) throw new HealthImportError('capacity', chunkOffset); c.need(length); (values as string[]).push(utf8(raw.subarray(c.pos, c.pos + length), chunkOffset)); c.pos += length;}
          else {
            const n = numericWidths[format]; c.need(n);
            if (format === 'int64') (values as BigInt64Array)[index] = c.view.getBigInt64(c.pos, true);
            else (values as Int8Array | Int16Array | Int32Array | Float32Array | Float64Array)[index] = format === 'int8' ? c.view.getInt8(c.pos) : format === 'int16' ? c.view.getInt16(c.pos,true) : format === 'int32' ? c.view.getInt32(c.pos,true) : format === 'float32' ? c.view.getFloat32(c.pos,true) : c.view.getFloat64(c.pos,true);
            c.pos += n;
          }
        }
      }
      c.end(); yield {kind:'samples', streamId, sampleCount, channelCount, format: format as XdfFormat, values, timestamps, timestampPresent, raw, offset:chunkOffset} as XdfSamples;
    } else if (tag === 4) {
      const streamId = c.u32(); if (!streams.has(streamId) || closed.has(streamId)) throw new HealthImportError('format', chunkOffset);
      const collectionTimeSeconds = c.f64(), offsetSeconds = c.f64(); c.end();
      if (!Number.isFinite(collectionTimeSeconds) || !Number.isFinite(offsetSeconds)) throw new HealthImportError('format', chunkOffset);
      yield {kind:'clock-offset',streamId,collectionTimeSeconds,offsetSeconds,raw,offset:chunkOffset};
    } else if (tag === 5) {
      if (raw.length !== 16 || boundary.some((b,i) => raw[i] !== b)) throw new HealthImportError('format',chunkOffset);
      yield {kind:'boundary',raw,offset:chunkOffset};
    } else if (tag === 6) {
      const streamId = c.u32(); if (!streams.has(streamId) || closed.has(streamId)) throw new HealthImportError('format',chunkOffset);
      const xml = utf8(raw.subarray(c.pos),chunkOffset), node = await metadata(xml); closed.add(streamId); yield {kind:'stream-footer',streamId,xml,node,offset:chunkOffset};
    } else yield {kind:'unknown',tag,raw,offset:chunkOffset};
  }
  if (!chunks) throw new HealthImportError('truncated',offset);
  const unclosedStreamIds = [...streams.keys()].filter(id => !closed.has(id));
  if (options.requireFooters && unclosedStreamIds.length) throw new HealthImportError('truncated',offset);
  yield {kind:'end',chunks,complete:unclosedStreamIds.length === 0,unclosedStreamIds,offset};
}
