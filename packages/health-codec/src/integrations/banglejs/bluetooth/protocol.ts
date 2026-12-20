import { createSource, type SourceIdentity } from '../../../core/index.js';
import { finite, integer, positive } from '../../../processing/filters.js';
import { validateBlock, type SignalBlock } from '../../../processing/block.js';

export const bangleUuids = Object.freeze({ service: '6e400001-b5a3-f393-e0a9-e50e24dcca9e', receive: '6e400003-b5a3-f393-e0a9-e50e24dcca9e', transmit: '6e400002-b5a3-f393-e0a9-e50e24dcca9e' });
const definitions = {
  ppg: { id: 1, event: 'HRM-raw', fields: ['raw', 'filt', 'bpm', 'confidence'], units: ['count', 'count', 'bpm', '%'] },
  accelerometer: { id: 2, event: 'accel', fields: ['x', 'y', 'z'], units: ['g', 'g', 'g'] },
  magnetometer: { id: 3, event: 'mag', fields: ['x', 'y', 'z', 'dx', 'dy', 'dz', 'heading'], units: ['device-unit', 'device-unit', 'device-unit', 'device-unit', 'device-unit', 'device-unit', 'deg'] },
  pressure: { id: 4, event: 'pressure', fields: ['temperature', 'pressure', 'altitude'], units: ['degC', 'hPa', 'm'] },
  heartRate: { id: 5, event: 'HRM', fields: ['bpm', 'confidence'], units: ['bpm', '%'] }
} as const;
export type BangleStream = keyof typeof definitions;
for (const value of Object.values(definitions)) { Object.freeze(value.fields); Object.freeze(value.units); Object.freeze(value); }
export const bangleStreams = Object.freeze(definitions);
export function bangleStreamMask(streams: readonly BangleStream[]): number {
  integer(streams.length, 1, 5, 'Bangle stream count'); let mask = 0;
  for (const stream of streams) { if (!Object.hasOwn(bangleStreams, stream)) throw new TypeError('Unknown Bangle stream'); const bit = 2 ** (bangleStreams[stream].id - 1); if (mask & bit) throw new TypeError('Duplicate Bangle stream'); mask |= bit; }
  return mask;
}
export function bangleStreamsFromMask(mask: number): readonly BangleStream[] {
  integer(mask, 0, 31, 'Bangle stream mask'); return Object.freeze((Object.keys(bangleStreams) as BangleStream[]).filter(key => mask & 2 ** (bangleStreams[key].id - 1)));
}
export interface BangleFrame { type: 1 | 2 | 3; session: number; id: number; streamId: number; count: number; payload: Uint8Array }
export interface BangleBatch {
  source: Readonly<SourceIdentity>;
  stream: BangleStream;
  /** Watch-wide transmitted batch number, not an inferred BLE packet counter. */
  sequence: number;
  sampleSequence: number;
  timestampsMs: Float64Array;
  clockId: string;
  receivedTimeMs: number;
  invalidValues: number;
  channels: readonly { key: string; unit: string; values: Float64Array }[];
}
/** A validated batch for one native event. Channel names/units come from the companion protocol; timestamps remain callback-relative watch milliseconds. */
export type BangleBatchFor<Stream extends BangleStream> = Omit<BangleBatch,'stream'|'channels'> & {
  stream:Stream;
  channels:readonly {key:typeof bangleStreams[Stream]['fields'][number];unit:typeof bangleStreams[Stream]['units'][number];values:Float64Array}[];
};
export interface BangleSignalBlock extends SignalBlock {
  bangle: { sampleSequence: number; watchBatchSequence: number; timestampsMs: Float64Array; receivedTimeMs: number; timing: 'caller-rate-within-tolerance'; toleranceMs: number };
}
const crcTable = Uint16Array.from({ length: 256 }, (_, index) => {
  let value = index << 8;
  for (let bit = 0; bit < 8; bit++) value = value & 0x8000 ? (value << 1 ^ 0x1021) & 0xffff : value << 1 & 0xffff;
  return value;
});
export function bangleCrc16(bytes: Uint8Array): number {
  let crc = 0xffff;
  for (const byte of bytes) crc = (crc << 8 ^ crcTable[(crc >>> 8) ^ byte]) & 0xffff;
  return crc;
}
export function decodeBangleFrame(bytes: Uint8Array): BangleFrame {
  integer(bytes.length, 18, 256, 'Bangle frame bytes'); const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint8(0) !== 72 || view.getUint8(1) !== 67 || view.getUint8(2) !== 1 || view.getUint16(4, true) !== bytes.length) throw new RangeError('Invalid Bangle frame header/version/length');
  const type = view.getUint8(3); if (![1, 2, 3].includes(type)) throw new TypeError('Unknown Bangle frame type');
  if (view.getUint16(bytes.length - 2, true) !== bangleCrc16(bytes.subarray(0, -2))) throw new RangeError('Bangle frame CRC mismatch');
  const streamId = view.getUint8(14), count = view.getUint8(15);
  if (type !== 2 && (streamId || count)) throw new RangeError('Control/fault frame has sample fields');
  return { type: type as 1 | 2 | 3, session: view.getUint32(6, true), id: view.getUint32(10, true), streamId, count, payload: bytes.slice(16, -2) };
}
/** NUS is a byte stream: notifications can split or combine arbitrary frame boundaries. */
export class BangleFrameDecoder {
  private buffer = new Uint8Array(256); private used = 0; private discarded = 0;
  constructor(private maxDiscardedBytes = 1024) { integer(maxDiscardedBytes, 0, 65536, 'maxDiscardedBytes'); }
  reset() { this.used = this.discarded = 0; }
  push(bytes: Uint8Array, emit: (frame: BangleFrame) => void) {
    integer(bytes.length, 0, 65536, 'notification bytes');
    for (const byte of bytes) {
      if (!this.used && byte !== 72) { if (++this.discarded > this.maxDiscardedBytes) throw new Error('Bangle companion handshake not found; run the watch app first'); continue; }
      if (this.used === 1 && byte !== 67) { this.used = byte === 72 ? 1 : 0; if (++this.discarded > this.maxDiscardedBytes) throw new Error('Bangle framing garbage budget exceeded'); continue; }
      this.buffer[this.used++] = byte;
      if (this.used >= 6) {
        const length = this.buffer[4] | this.buffer[5] << 8;
        if (length < 18 || length > 256 || this.buffer[2] !== 1) throw new RangeError('Unsupported Bangle frame header');
        if (this.used === length) { const frame = decodeBangleFrame(this.buffer.subarray(0, length)); this.used = 0; this.discarded = 0; emit(frame); }
      }
    }
  }
}
/** Commands are inert JS comments if the companion is absent; no program source/eval is sent. */
export function encodeBangleCommand(command: { op: 'hello' | 'start' | 'stop' | 'ping' | 'ack'; session: number; id: number; mask?: number }): Uint8Array {
  if (!['hello', 'start', 'stop', 'ping', 'ack'].includes(command.op)) throw new TypeError('Unknown Bangle command');
  integer(command.session, 1, 0xffffffff, 'session'); integer(command.id, 1, 0xffffffff, 'command id');
  const value = { op: command.op, s: command.session, id: command.id, ...(command.mask === undefined ? {} : { mask: integer(command.mask, 1, 31, 'stream mask') }) };
  const text = `//HC1 ${JSON.stringify(value)}\n`; if (text.length > 128) throw new RangeError('Bangle command too long');
  return Uint8Array.from(text, ch => ch.charCodeAt(0));
}
export function decodeBangleControl(frame: BangleFrame): { op?: string; code: number; [key: string]: unknown } {
  if (frame.type === 2 || frame.payload.length > 238 || frame.payload.some(v => v < 32 || v > 126)) throw new TypeError('Invalid Bangle control payload');
  const result = JSON.parse(String.fromCharCode(...frame.payload));
  if (!result || typeof result !== 'object' || Array.isArray(result) || !Number.isSafeInteger(result.code) || result.code < 0) throw new TypeError('Invalid Bangle response status'); return result;
}
export function decodeBangleBatch(frame: BangleFrame, source: SourceIdentity, clockId: string, receivedTimeMs: number): BangleBatch {
  if (frame.type !== 2) throw new TypeError('Expected a Bangle sample frame');
  const entry = (Object.entries(bangleStreams) as [BangleStream, typeof bangleStreams[BangleStream]][]).find(([, d]) => d.id === frame.streamId);
  if (!entry) throw new TypeError('Unknown Bangle sample stream');
  const [stream, definition] = entry, stride = 8 * (definition.fields.length + 1);
  integer(frame.count, 1, 32, 'sample count');
  if (frame.payload.length !== 4 + stride * frame.count) throw new RangeError('Bangle sample count/length mismatch');
  const view = new DataView(frame.payload.buffer, frame.payload.byteOffset, frame.payload.byteLength), sampleSequence = view.getUint32(0, true);
  if (sampleSequence + frame.count > 0x100000000) throw new RangeError('Bangle sample sequence overflow');
  const timestampsMs = new Float64Array(frame.count), output = definition.fields.map(() => new Float64Array(frame.count));
  let at = 4, invalidValues = 0;
  for (let n = 0; n < frame.count; n++) {
    const timestamp = finite(view.getFloat64(at, true), 'watch timestamp'); at += 8;
    if (timestamp < 0 || n && timestamp <= timestampsMs[n - 1]) throw new RangeError('Bangle timestamps must increase'); timestampsMs[n] = timestamp;
    for (let ch = 0; ch < output.length; ch++, at += 8) { const value = view.getFloat64(at, true); if (Number.isNaN(value)) invalidValues++; else finite(value, 'Bangle sample'); output[ch][n] = value; }
  }
  return { source: createSource(source), stream, sequence: frame.id, sampleSequence, timestampsMs, clockId, receivedTimeMs: finite(receivedTimeMs, 'receipt time'), invalidValues, channels: definition.fields.map((key, i) => ({ key, unit: definition.units[i], values: output[i] })) };
}
/** Explicit timing check, no interpolation. Select only waveform channels; BPM/confidence stay events. */
export function bangleBatchToSignalBlock(batch: BangleBatch, options: { sequence: number; sampleRateHz: number; toleranceMs: number; channels: readonly string[] }): BangleSignalBlock {
  positive(options.sampleRateHz, 'sampleRateHz'); if (finite(options.toleranceMs, 'toleranceMs') < 0) throw new RangeError('Negative timing tolerance');
  if (options.toleranceMs > 500 / options.sampleRateHz) throw new RangeError('Timing tolerance must not exceed half a sample interval');
  integer(batch.timestampsMs.length, 2, 32, 'timing sample count'); integer(options.channels.length, 1, 7, 'selected channels');
  if (new Set(options.channels).size !== options.channels.length || options.channels.some(key => ['bpm', 'confidence', 'heading', 'temperature', 'pressure', 'altitude'].includes(key))) throw new TypeError('Select distinct waveform channels; estimates/environment remain event data');
  const channels = options.channels.map(key => { const channel = batch.channels.find(c => c.key === key); if (!channel) throw new TypeError('Channel not in batch'); return { ...channel, values: channel.values.slice() }; });
  for (let i = 0; i < batch.timestampsMs.length; i++) if (Math.abs(batch.timestampsMs[i] - batch.timestampsMs[0] - i * 1000 / options.sampleRateHz) > options.toleranceMs) throw new RangeError('Bangle event timing does not match the chosen uniform rate');
  const block: BangleSignalBlock = { source: batch.source, streamId: `bangle:${batch.stream}`, sequence: integer(options.sequence, 0, Number.MAX_SAFE_INTEGER, 'signal sequence'), sampleRateHz: options.sampleRateHz, startTimeMs: batch.timestampsMs[0], clockId: batch.clockId, channels,
    bangle: { sampleSequence: batch.sampleSequence, watchBatchSequence: batch.sequence, timestampsMs: batch.timestampsMs.slice(), receivedTimeMs: batch.receivedTimeMs, timing: 'caller-rate-within-tolerance', toleranceMs: options.toleranceMs } };
  validateBlock(block); return block;
}
