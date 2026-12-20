import { createSource, type SourceIdentity } from '../../core/index.js';
import type { SignalBlock } from '../../processing/processor.js';

export const movesenseUuids = Object.freeze({ service: '34802252-7185-4d5d-b431-630e7050e8f0', write: '34800001-7185-4d5d-b431-630e7050e8f0', notify: '34800002-7185-4d5d-b431-630e7050e8f0' });
export class MovesenseError extends Error {
  constructor(readonly code: 'input' | 'format' | 'unsupported' | 'identity' | 'ownership' | 'busy' | 'closed' | 'aborted' | 'deadline' | 'capacity' | 'transport' | 'status' | 'integrity', readonly status?: number, readonly packet?: Uint8Array) { super(`Movesense ${code}`);this.name = 'MovesenseError'; }
}
export const movesenseInteger = (v: number, min: number, max: number) => { if (!Number.isSafeInteger(v) || v < min || v > max) throw new MovesenseError('input');return v; };
export function movesenseBytes(input: Uint8Array, max = 65536) {
  if (!(input instanceof Uint8Array) || !(input.buffer instanceof ArrayBuffer) || input.length > max) throw new MovesenseError('input');return input;
}
export function movesensePath(path: string): Uint8Array {
  if (typeof path !== 'string' || !/^\/[A-Za-z0-9_./{}-]+$/.test(path) || path.includes('..') || path.includes('{') || path.includes('}')) throw new MovesenseError('input');
  const bytes = new TextEncoder().encode(path);if (bytes.length > 512) throw new MovesenseError('capacity');return bytes;
}
export interface MovesenseHello {
  readonly protocolVersion: 1; readonly serialNumber: string; readonly productName: string; readonly dfuMac: string; readonly appName: string; readonly appVersion: string;
  /** Newer firmware may append strings, e.g. SDK version. Retain them without assigning undocumented meanings. */
  readonly extraStrings: readonly string[]; readonly raw: Uint8Array;
}
/** HELLO is exceptional: no uint16 status precedes its version/strings. Pre-GSP Hello samples are rejected. */
export function decodeMovesenseHello(payload: Uint8Array): MovesenseHello {
  movesenseBytes(payload, 4096);if (payload[0] !== 1) throw new MovesenseError('unsupported');
  if (payload.length < 6 || payload[payload.length - 1] !== 0) throw new MovesenseError('format');
  let strings: string[];try { strings = new TextDecoder('utf-8', { fatal: true }).decode(payload.subarray(1)).split('\0'); } catch { throw new MovesenseError('format'); }
  strings.pop();if (strings.length < 5 || !strings[0]) throw new MovesenseError('format');
  return { protocolVersion: 1, serialNumber: strings[0], productName: strings[1], dfuMac: strings[2], appName: strings[3], appVersion: strings[4], extraStrings: strings.slice(5), raw: payload.slice() };
}
/** Explicit little-endian GET schema. Use only the exact device/firmware's published field order; SBEM streams use different layouts. */
export type MovesenseBinarySchema = 'u8' | 'i8' | 'u16' | 'i16' | 'u32' | 'i32' | 'u64' | 'i64' | 'f32' | 'f64' | { readonly array: MovesenseBinarySchema } | { readonly fields: readonly (readonly [string, MovesenseBinarySchema])[] };
export type MovesenseValue<S extends MovesenseBinarySchema> = S extends 'u64' | 'i64' ? bigint : S extends string ? number : S extends { readonly array: infer A extends MovesenseBinarySchema } ? readonly MovesenseValue<A>[] : S extends { readonly fields: infer F extends readonly (readonly [string, MovesenseBinarySchema])[] } ? { readonly [P in F[number] as P[0]]: MovesenseValue<P[1]> } : never;
/** Native numeric primitives, uint8 length-prefixed arrays, ordered records; exact int64 and strict complete consumption. No optional/null/string encoding guessed. */
export function decodeMovesenseValue<const S extends MovesenseBinarySchema>(bytes: Uint8Array, schema: S): MovesenseValue<S> {
  movesenseBytes(bytes);const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);let offset = 0, nodes = 0;
  const read = (s: MovesenseBinarySchema, depth: number): unknown => {
    if (++nodes > 8192 || depth > 16) throw new MovesenseError('capacity');
    if (typeof s === 'string') {
      const sizes = { u8: 1, i8: 1, u16: 2, i16: 2, u32: 4, i32: 4, u64: 8, i64: 8, f32: 4, f64: 8 } as const;
      if (!Object.hasOwn(sizes, s) || offset + sizes[s] > bytes.length) throw new MovesenseError('format');const p = offset;offset += sizes[s];
      const value = s === 'u8' ? view.getUint8(p) : s === 'i8' ? view.getInt8(p) : s === 'u16' ? view.getUint16(p, true) : s === 'i16' ? view.getInt16(p, true) : s === 'u32' ? view.getUint32(p, true) : s === 'i32' ? view.getInt32(p, true) : s === 'u64' ? view.getBigUint64(p, true) : s === 'i64' ? view.getBigInt64(p, true) : s === 'f32' ? view.getFloat32(p, true) : view.getFloat64(p, true);
      if (typeof value === 'number' && !Number.isFinite(value)) throw new MovesenseError('format');return value;
    }
    if (!s || typeof s !== 'object') throw new MovesenseError('input');
    if ('array' in s) { const count = read('u8', depth + 1) as number;return Array.from({ length: count }, () => read(s.array, depth + 1)); }
    if (!Array.isArray(s.fields) || s.fields.length > 128 || new Set(s.fields.map(row => row[0])).size !== s.fields.length) throw new MovesenseError('input');
    const result: Record<string, unknown> = Object.create(null);
    for (const [key, type] of s.fields) { if (!key || ['__proto__','prototype','constructor'].includes(key)) throw new MovesenseError('input');result[key] = read(type, depth + 1); }return result;
  };
  const value = read(schema, 0);if (offset !== bytes.length) throw new MovesenseError('format');return value as MovesenseValue<S>;
}
export interface MovesenseResource<T> { readonly path: string; decode(payload: Uint8Array): T }
/** Custom native GET resource, including firmware extensions. The decoder is explicit; raw response bytes remain beside its result. */
export function movesenseResource<const S extends MovesenseBinarySchema>(path: string, schema: S): MovesenseResource<MovesenseValue<S>> { movesensePath(path);return Object.freeze({ path, decode: (payload: Uint8Array) => decodeMovesenseValue(payload, schema) }); }
const record = <const F extends readonly (readonly [string, MovesenseBinarySchema])[]>(...fields: F) => ({ fields });
const array = <const S extends MovesenseBinarySchema>(item: S) => ({ array: item });
export const movesenseResources = Object.freeze({
  /** Native ECG capabilities, current 2.3 resource order. Reject incompatible optional-field/firmware encodings rather than guess. */
  ecgInfo: movesenseResource('/Meas/ECG/Info', record(['CurrentSampleRate','u16'], ['AvailableSampleRates',array('u16')], ['ArraySize','u16'], ['LowPass',array('u16')], ['HighPass',array('f32')])),
  accelerometerInfo: movesenseResource('/Meas/Acc/Info', record(['SampleRates',array('u16')], ['Ranges',array('u8')])),
  accelerometerConfig: movesenseResource('/Meas/Acc/Config', record(['GRange','u8'])),
  gyroscopeInfo: movesenseResource('/Meas/Gyro/Info', record(['SampleRates',array('u16')], ['Ranges',array('u16')])),
  gyroscopeConfig: movesenseResource('/Meas/Gyro/Config', record(['DPSRange','i32'])),
  magnetometerInfo: movesenseResource('/Meas/Magn/Info', record(['SampleRates',array('u16')], ['Scale',array('u16')])),
  magnetometerConfig: movesenseResource('/Meas/Magn/Config', record(['Scale','u16'])),
  imuInfo: movesenseResource('/Meas/IMU/Info', record(['SampleRates',array('u16')], ['AccRanges',array('u8')], ['GyroRanges',array('u16')], ['MagnRanges',array('u16')])),
  imuConfig: movesenseResource('/Meas/IMU/Config', record(['AccRange','u8'], ['GyroRange','u16'], ['MagnRange','u16'])),
  heartRateInfo: movesenseResource('/Meas/HR/Info', record(['Min','u16'], ['Max','u16'], ['Accuracy','f32'])),
  temperatureInfo: movesenseResource('/Meas/Temp/Info', record(['Min','i32'], ['Max','i32'], ['Accuracy','f32'])),
  loggerState: movesenseResource('/Mem/DataLogger/State','u8'),
  /** Microseconds since epoch as exact signed int64. Clock configuration/accuracy remain native concerns. */
  utcTime: movesenseResource('/Time','i64'),
  detailedTime: movesenseResource('/Time/Detailed', record(['utcTime','i64'], ['relativeTime','u32'], ['tickRate','u32'], ['accuracy','u32'])),
  /** Native directory page; caller handles firmware pagination/status. Size stays exact uint64. */
  logEntries: movesenseResource('/Mem/Logbook/Entries', record(['elements', array(record(['Id','u32'], ['ModificationTimestamp','u32'], ['Size','u64']))])),
});

export interface MovesenseEcgData<A extends Int32Array | Float32Array = Int32Array | Float32Array> { readonly Timestamp: number; readonly Samples: A }
export interface MovesenseVector { readonly x: number; readonly y: number; readonly z: number }
export interface MovesenseMotionData { readonly Timestamp: number; readonly ArrayAcc?: readonly MovesenseVector[]; readonly ArrayGyro?: readonly MovesenseVector[]; readonly ArrayMagn?: readonly MovesenseVector[] }
export interface MovesenseHeartRateData { /** Native average in bpm; zero is vendor-invalid, retained unchanged. */ readonly average: number; readonly rrData: Uint16Array }
export interface MovesenseTemperatureData { /** Kelvin, retained unchanged. */ readonly Measurement: number; readonly Timestamp: number }
export interface MovesenseStream<T> {
  readonly path: string;
  /** Exact generated SBEM payload length, excluding response/reference bytes. Required for deterministic continuation assembly. */
  readonly frameBytes: number;
  readonly sampleRateHz?: number;
  decode(payload: Uint8Array): T | Promise<T>;
  /** Optional owned dense conversion; native raw buffers stay available separately. */
  signal?(native: T): { readonly timestamp: number; readonly channels: SignalBlock['channels'] };
}
/** A complete GSP SBEM frame contract. Firmware-specific custom resources can supply their own strict decoder/worker. */
export function movesenseStream<T>(definition: MovesenseStream<T>): MovesenseStream<T> { movesensePath(definition.path);movesenseInteger(definition.frameBytes,1,65536);if (typeof definition.decode !== 'function' || definition.sampleRateHz !== undefined && (!Number.isFinite(definition.sampleRateHz) || definition.sampleRateHz <= 0)) throw new MovesenseError('input');return Object.freeze({ ...definition }); }
const exact = (bytes: Uint8Array, n: number) => { movesenseBytes(bytes);if (bytes.length !== n) throw new MovesenseError('format');return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength); };
const rate = (n: number) => movesenseInteger(n,1,10000);
const count = (n: number) => movesenseInteger(n,1,255);
const finite = (n: number) => { if (!Number.isFinite(n)) throw new MovesenseError('format');return n; };
function ecg<const Unit extends 'counts' | 'mV' = 'counts'>(sampleRateHz: number, options: { samples: number; unit?: Unit }): MovesenseStream<MovesenseEcgData<Unit extends 'mV' ? Float32Array : Int32Array>> {
  rate(sampleRateHz);const n = count(options.samples), unit = options.unit ?? 'counts';if (!['counts','mV'].includes(unit)) throw new MovesenseError('input');
  return movesenseStream({ path: `/Meas/ECG/${sampleRateHz}${unit === 'mV' ? '/mV' : ''}`, sampleRateHz, frameBytes: 4 + 4*n,
    decode(bytes) { const v = exact(bytes,4+4*n), Samples = unit === 'mV' ? new Float32Array(n) : new Int32Array(n);for (let i=0;i<n;i++) Samples[i] = finite(unit === 'mV' ? v.getFloat32(4+4*i,true) : v.getInt32(4+4*i,true));return { Timestamp: v.getUint32(0,true), Samples } as MovesenseEcgData<Unit extends 'mV' ? Float32Array : Int32Array>; },
    signal(native) { return {timestamp:native.Timestamp,channels:[{key:'ecg',unit:unit === 'mV' ? 'mV' : 'adc-count',values:Float64Array.from(native.Samples)}]}; },
  });
}
type MotionKind = 'accelerometer' | 'gyroscope' | 'magnetometer' | 'imu6' | 'imu6m' | 'imu9';
function motion<K extends MotionKind>(kind: K, sampleRateHz: number, options: { samples: number }) {
  rate(sampleRateHz);const n=count(options.samples), sets = { accelerometer:['Acc'],gyroscope:['Gyro'],magnetometer:['Magn'],imu6:['Acc','Gyro'],imu6m:['Acc','Magn'],imu9:['Acc','Gyro','Magn'] } as const;
  const names=sets[kind];if (!names) throw new MovesenseError('input');const size=4+12*n*names.length;
  type Native = MovesenseMotionData & { readonly [P in (typeof sets)[K][number] as `Array${P}`]: readonly MovesenseVector[] };
  return movesenseStream<Native>({path:`/Meas/${{accelerometer:'Acc',gyroscope:'Gyro',magnetometer:'Magn',imu6:'IMU6',imu6m:'IMU6m',imu9:'IMU9'}[kind]}/${sampleRateHz}`, sampleRateHz,frameBytes:size,
    decode(bytes) { const v=exact(bytes,size), result: Record<string,unknown>={Timestamp:v.getUint32(0,true)};let offset=4;for(const name of names) result[`Array${name}`]=Array.from({length:n},()=>{const row={x:finite(v.getFloat32(offset,true)),y:finite(v.getFloat32(offset+4,true)),z:finite(v.getFloat32(offset+8,true))};offset+=12;return row;});return result as Native; },
    signal(native) { const channels: Array<SignalBlock['channels'][number]>=[];for(const name of names)for(const axis of ['x','y','z'] as const)channels.push({key:`${name.toLowerCase()}:${axis}`,unit:name==='Acc'?'m/s^2':name==='Gyro'?'deg/s':'uT',values:Float64Array.from(native[`Array${name}` as keyof Native] as readonly MovesenseVector[],row=>row[axis])});return {timestamp:native.Timestamp,channels}; },
  });
}
export const movesenseStreams = Object.freeze({ ecg, motion,
  /** Exact RR count is a firmware/frame contract, not a promise that every HR packet has this count. Variable layouts need a verified custom adapter. */
  heartRate(options: { rrCount: number }) { const n=count(options.rrCount);return movesenseStream<MovesenseHeartRateData>({path:'/Meas/HR',frameBytes:4+2*n,decode(bytes){const v=exact(bytes,4+2*n);return {average:finite(v.getFloat32(0,true)),rrData:Uint16Array.from({length:n},(_,i)=>v.getUint16(4+2*i,true))};}}); },
  /** Generated SBEM order is Measurement then Timestamp, unlike the resource YAML property order. */
  temperature() { return movesenseStream<MovesenseTemperatureData>({path:'/Meas/Temp',frameBytes:8,decode(bytes){const v=exact(bytes,8);return {Measurement:finite(v.getFloat32(0,true)),Timestamp:v.getUint32(4,true)};}}); },
});
export interface MovesenseReading<T = unknown> {
  readonly source: SourceIdentity; readonly path: string; readonly reference: number; readonly sequence: number; readonly native: T;
  /** Complete generated SBEM value (no file header/descriptors), plus every original notification. */
  readonly payload: Uint8Array; readonly packets: readonly Uint8Array[]; readonly receivedTimeMs: number;
  readonly timing: 'native-clock-unmodified'; readonly lossDetection: 'no-sequence-or-checksum';
}
/** Strict conversion on owned buffers. Callers must assess continuity/wrap/reset from native clock evidence; no UTC unwrapping/resampling is invented. */
export function movesenseReadingToSignalBlock<T>(reading: MovesenseReading<T>, stream: MovesenseStream<T>): SignalBlock {
  if (reading.path !== stream.path || !stream.signal || !stream.sampleRateHz) throw new MovesenseError('unsupported');const signal=stream.signal(reading.native);
  return {source:createSource(reading.source),streamId:stream.path,sequence:reading.sequence,sampleRateHz:stream.sampleRateHz,startTimeMs:signal.timestamp,clockId:`movesense:${reading.source.connectionId}:relative-ms`,channels:signal.channels};
}
