import { createSource } from '../core/index.js';
import type { BridgeBatch, BridgeMessage, BridgeRead, BridgeValues } from './types.js';
const MAGIC = 0x31424348; // HCB1, little endian, followed by length and bounded JSON header.
export const MAX_BRIDGE_FRAME_BYTES = 2_097_152;
const MAX_META_BYTES = 65536;
const HEADER_BYTES = 24;
const SHARED_TIMESTAMPS = 1;
const encoder = new TextEncoder(), decoder = new TextDecoder('utf-8', { fatal: true });
const align = (n: number) => (n + 7) & ~7;
const formats = { f32: Float32Array, f64: Float64Array, i8: Int8Array, i16: Int16Array, i32: Int32Array, i64: BigInt64Array };
/** Match two decoded read frames before sharing the source timestamp array. */
export function pairBridgeBatches(raw: BridgeBatch, reply: BridgeMessage): BridgeRead {
  const processed = reply.batch;
  if (reply.error || reply.hasProcessed !== undefined || !processed?.processing ||
      processed.sequence !== raw.sequence || processed.streamId !== raw.streamId ||
      processed.clockId !== raw.clockId || processed.timestamps.length !== raw.timestamps.length ||
      (processed.timestamps !== raw.timestamps &&
        raw.timestamps.some((time, index) => !Object.is(time, processed.timestamps[index]))) ||
      processed.source.targetUserId !== raw.source.targetUserId ||
      processed.source.connectionId !== raw.source.connectionId ||
      processed.source.deviceId !== raw.source.deviceId || processed.source.transport !== raw.source.transport) {
    throw new Error('Processed bridge reply did not match its input batch');
  }
  return { raw, processed: { ...processed, timestamps: raw.timestamps } };
}
function integer(value: unknown, min: number, max: number): number {
  if (!Number.isSafeInteger(value) || (value as number) < min || (value as number) > max) throw new Error('Invalid bridge integer'); return value as number;
}
function text(value: unknown) { if (typeof value !== 'string' || !value.trim() || value.length > 1024) throw new Error('Invalid bridge text'); return value; }
function format(values: BridgeValues): string {
  for (const [name, Constructor] of Object.entries(formats)) if (values instanceof Constructor && values.buffer instanceof ArrayBuffer) return name;
  if (Array.isArray(values) && values.every(s => typeof s === 'string')) return 'str';
  throw new Error('Unsupported bridge values');
}
export function validateBridgeBatch(batch: BridgeBatch): void {
  createSource(batch.source); text(batch.streamId); text(batch.clockId); integer(batch.sequence, 0, Number.MAX_SAFE_INTEGER);
  if (!Number.isFinite(batch.sampleRateHz) || batch.sampleRateHz < 0 || batch.sampleRateHz > 1e7) throw new Error('Invalid bridge sample rate');
  if (!(batch.timestamps instanceof Float64Array) || !(batch.timestamps.buffer instanceof ArrayBuffer) || batch.timestamps.some(t => !Number.isFinite(t))) throw new Error('Invalid original bridge timestamps');
  const count = integer(batch.timestamps.length, 1, 65536), seen = new Set<string>();
  integer(batch.channels.length, 1, 256); integer(count * batch.channels.length, 1, 65536);
  for (const c of batch.channels) { text(c.key); text(c.unit); if (c.label !== undefined) text(c.label); if (seen.has(c.key)) throw new Error('Duplicate bridge channel'); seen.add(c.key); if (c.values.length !== count) throw new Error('Bridge shape mismatch'); format(c.values); }
  integer(batch.native.bufferedSamples, 0, 16777216); integer(batch.native.capacitySamples, 1, 16777216);
  if (typeof batch.native.atCapacity !== 'boolean' || batch.native.droppedSamples !== null) throw new Error('Invalid native queue evidence');
}
/** A paired continuation can omit the timestamps already carried by the first frame. */
export function encodeBridgeMessage(message: BridgeMessage, pairedInput?: BridgeBatch): ArrayBuffer {
  integer(message.id, 0, 0x7fffffff);
  if (pairedInput) pairBridgeBatches(pairedInput, message);
  const payloads: { bytes: Uint8Array; format: string }[] = [];
  let meta: Record<string, unknown> = { ...message }, payloadSize = 0;
  delete meta.id;
  if (message.batch) {
    const b = message.batch; validateBridgeBatch(b);
    if (!pairedInput) payloads.push({ bytes: new Uint8Array(b.timestamps.buffer,b.timestamps.byteOffset,b.timestamps.byteLength), format:'f64' });
    const channels = b.channels.map(c => {
      const fmt = format(c.values); let bytes: Uint8Array;
      if (fmt === 'str') {
        const strings:Uint8Array[]=[];let size=0;
        for(const value of c.values as readonly string[]) {
          if(value.length>MAX_BRIDGE_FRAME_BYTES)throw new Error('Bridge string budget exceeded');
          const encoded=encoder.encode(value);size+=4+encoded.length;
          if(size>MAX_BRIDGE_FRAME_BYTES)throw new Error('Bridge string budget exceeded');strings.push(encoded);
        }
        bytes = new Uint8Array(size); const view = new DataView(bytes.buffer); let offset = 0;
        for (const s of strings) { view.setUint32(offset,s.length,true); bytes.set(s,offset+4); offset += 4+s.length; }
      } else { const values = c.values as Exclude<BridgeValues,readonly string[]>; bytes = new Uint8Array(values.buffer,values.byteOffset,values.byteLength); }
      payloads.push({bytes,format:fmt}); return { key:c.key,unit:c.unit,...(c.label ? {label:c.label} : {}),format:fmt,bytes:bytes.length };
    });
    meta.batch = { source:b.source,streamId:b.streamId,sequence:b.sequence,sampleRateHz:b.sampleRateHz,clockId:b.clockId,native:b.native,count:b.timestamps.length,channels,...(b.processing?{processing:b.processing}:{}) };
  }
  const json = encoder.encode(JSON.stringify(meta));
  if (json.length > MAX_META_BYTES) throw new Error('Bridge header budget exceeded');
  payloadSize = payloads.reduce((n,p) => n+align(p.bytes.length),0);
  const size = HEADER_BYTES+align(json.length)+payloadSize;
  if (size > MAX_BRIDGE_FRAME_BYTES) throw new Error('Bridge frame budget exceeded');
  const output = new ArrayBuffer(size), view = new DataView(output); view.setUint32(0,MAGIC,true); view.setUint32(4,size,true); view.setUint32(8,json.length,true); view.setUint32(12,1,true); view.setUint32(16,message.id,true);
  if (pairedInput) view.setUint32(20, SHARED_TIMESTAMPS, true);
  const bytes = new Uint8Array(output); bytes.set(json,HEADER_BYTES); let offset = HEADER_BYTES+align(json.length);
  // Native supported hosts and browsers are little endian. Do not silently emit host-endian data elsewhere.
  if (new Uint8Array(new Uint16Array([1]).buffer)[0] !== 1) throw new Error('Bridge encoding requires a little-endian host');
  for (const p of payloads) { bytes.set(p.bytes,offset); offset += align(p.bytes.length); }
  return output;
}
/** Supply the first batch of the same pending request when decoding a paired continuation. */
export function decodeBridgeMessage(input: ArrayBuffer, pairedInput?: BridgeBatch): BridgeMessage {
  if (!(input instanceof ArrayBuffer) || input.byteLength < HEADER_BYTES || input.byteLength > MAX_BRIDGE_FRAME_BYTES) throw new Error('Invalid bridge frame size');
  const view = new DataView(input);
  if (view.getUint32(0,true) !== MAGIC || view.getUint32(4,true) !== input.byteLength || view.getUint32(12,true) !== 1) throw new Error('Invalid bridge frame/version');
  const headerSize = integer(view.getUint32(8,true), 2, MAX_META_BYTES); let offset = HEADER_BYTES+align(headerSize);
  if (offset > input.byteLength) throw new Error('Truncated bridge header');
  const message = JSON.parse(decoder.decode(new Uint8Array(input,HEADER_BYTES,headerSize))) as BridgeMessage;
  const flags = view.getUint32(20, true);
  if (!message || typeof message !== 'object' || Array.isArray(message) || Object.hasOwn(message,'id') ||
      (flags !== 0 && flags !== SHARED_TIMESTAMPS)) throw new Error('Invalid bridge header');
  const sharesTime = flags === SHARED_TIMESTAMPS;
  if (sharesTime && (!pairedInput || !message.batch || message.error || message.hasProcessed !== undefined)) {
    throw new Error('Shared bridge timestamps require a pending paired input');
  }
  message.id = view.getUint32(16,true);
  integer(message.id, 0, 0x7fffffff);
  if (message.batch) {
    const b: any = message.batch, count = integer(b.count,1,65536);
    const timeBytes = sharesTime ? 0 : count * 8;
    if (!Array.isArray(b.channels) || b.channels.length < 1 || b.channels.length > 256 || count*b.channels.length > 65536 || offset+timeBytes > input.byteLength ||
        (sharesTime && pairedInput!.timestamps.length !== count)) throw new Error('Invalid bridge sample budget');
    const timestamps = sharesTime ? pairedInput!.timestamps : new Float64Array(input,offset,count);
    offset += timeBytes;
    const channels = b.channels.map((c: any) => {
      const size = integer(c.bytes,0,MAX_BRIDGE_FRAME_BYTES);
      if (offset+size > input.byteLength) throw new Error('Truncated bridge values');
      let values: BridgeValues;
      if (c.format === 'str') {
        let position = offset; const strings: string[] = [];
        for (let i = 0; i < count; i++) {
          if (position+4 > offset+size) throw new Error('Truncated bridge string');
          const length = view.getUint32(position,true); position += 4;
          if (position+length > offset+size) throw new Error('Invalid bridge string size');
          strings.push(decoder.decode(new Uint8Array(input,position,length))); position += length;
        }
        if (position !== offset+size) throw new Error('Trailing bridge string bytes'); values = strings;
      } else {
        if (!Object.hasOwn(formats,c.format)) throw new Error('Unknown bridge channel format');
        const Constructor = formats[c.format as keyof typeof formats];
        if (size !== count*Constructor.BYTES_PER_ELEMENT) throw new Error('Invalid bridge numeric shape');
        values = new Constructor(input,offset,count);
      }
      offset += align(size); return {key:c.key,unit:c.unit,...(c.label ? {label:c.label} : {}),values};
    });
    message.batch = { source:createSource(b.source),streamId:b.streamId,sequence:b.sequence,sampleRateHz:b.sampleRateHz,clockId:b.clockId,native:b.native,timestamps,channels,...(b.processing?{processing:b.processing}:{}) };
    validateBridgeBatch(message.batch);
  }
  if (offset !== input.byteLength) throw new Error('Trailing bridge payload');
  if (new Uint8Array(new Uint16Array([1]).buffer)[0] !== 1) throw new Error('Bridge decoding requires a little-endian host');
  if (sharesTime) pairBridgeBatches(pairedInput!, message);
  return message;
}
/** Pipe framing retains at most one partial frame; binary payload views share the completed frame. */
export class BridgeFrameDecoder {
  private header = new Uint8Array(HEADER_BYTES); private used = 0; private frame: Uint8Array | undefined;
  feed(chunk: Uint8Array, received: (frame: ArrayBuffer) => void): void {
    let cursor = 0;
    while (cursor < chunk.length) {
      const target = this.frame ?? this.header, copy = Math.min(target.length-this.used,chunk.length-cursor);
      target.set(chunk.subarray(cursor,cursor+copy),this.used); this.used += copy; cursor += copy;
      if (!this.frame && this.used === HEADER_BYTES) {
        const v = new DataView(this.header.buffer), size = v.getUint32(4,true);
        if (v.getUint32(0,true) !== MAGIC || size < HEADER_BYTES || size > MAX_BRIDGE_FRAME_BYTES) throw new Error('Invalid pipe frame budget');
        this.frame = new Uint8Array(size); this.frame.set(this.header);
      }
      if (this.frame && this.used === this.frame.length) { const complete = this.frame.buffer; this.frame = undefined; this.used = 0; received(complete as ArrayBuffer); }
    }
  }
  finish() { if (this.used) throw new Error('Truncated bridge pipe'); }
}
