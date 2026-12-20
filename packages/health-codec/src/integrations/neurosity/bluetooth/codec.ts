import { createSource, type SourceIdentity } from '../../../core/index.js';
import type { SignalBlock } from '../../../processing/processor.js';
import { NeurosityError } from '../sdk/validate.js';
export interface NeurosityBluetoothSamples {
  /** Native big-endian uint64 Unix-millisecond words. No lossy Number conversion. */
  readonly timestampsMs: BigUint64Array;
  /** Native uint16 marker words; their meaning is firmware-specific, not inferred label text. */
  readonly markers: Uint16Array;
  readonly channels: readonly { readonly name: string; readonly values: Float64Array }[];
  /** Explicit format metadata supplied by the selected device; it is not encoded in this packet. */
  readonly sampleRateHz: number;
  readonly sampleCount: number;
}
/** Independent decoder of the documented SDK binary layout: uint64 BE timestamp, uint16 BE marker, N float64 BE channels.
 * Complete payloads only; no remainder dropping, fallback channel count/rate, hidden re-filtering or SDK epoch/marker loss.
 * There is no wire checksum or format identifier. Correct characteristic, framing and model selection remain the transport's responsibility.
 */
export function decodeNeurosityBluetooth(input: ArrayBuffer | ArrayBufferView, options: { channelNames: readonly string[]; sampleRateHz: number; maxSamples?: number }): NeurosityBluetoothSamples {
  const names = options.channelNames, rate = options.sampleRateHz, max = options.maxSamples ?? 4096;
  if (!Array.isArray(names) || !names.length || names.length > 64 || new Set(names).size !== names.length || names.some(n => typeof n !== 'string' || !n || n.length > 256) || !Number.isFinite(rate) || rate <= 0 || rate > 16384 || !Number.isInteger(max) || max < 1 || max > 65536) throw new NeurosityError('invalid-output');
  let view: DataView;
  try {
    if (input instanceof ArrayBuffer) view = new DataView(input);
    else if (ArrayBuffer.isView(input) && input.buffer instanceof ArrayBuffer) view = new DataView(input.buffer, input.byteOffset, input.byteLength);
    else throw new NeurosityError('invalid-output');
  } catch { throw new NeurosityError('invalid-output'); }
  const stride = 10 + 8 * names.length;
  if (!view.byteLength || view.byteLength > 1048576 || view.byteLength % stride) throw new NeurosityError('invalid-output');
  const sampleCount = view.byteLength / stride;
  if (sampleCount > max) throw new NeurosityError('capacity');
  const timestampsMs = new BigUint64Array(sampleCount), markers = new Uint16Array(sampleCount), channels = names.map(name => ({ name, values: new Float64Array(sampleCount) }));
  for (let i = 0; i < sampleCount; i++) {
    let offset = i * stride; timestampsMs[i] = view.getBigUint64(offset, false);offset += 8;
    markers[i] = view.getUint16(offset, false);offset += 2;
    for (const channel of channels) { const v = view.getFloat64(offset, false);if (!Number.isFinite(v)) throw new NeurosityError('invalid-output');channel.values[i] = v;offset += 8; }
  }
  return { timestampsMs, markers, channels, sampleCount, sampleRateHz: rate };
}
/** Copy into an owned worker-ready dense block only after checking every native timestamp against the declared rate.
 * Integer-ms timestamp quantization allows 1.01ms tolerance by default. Larger gaps/out-of-order data are rejected, not resampled.
 * Exact native timestamps/markers remain in the original decoded object. Values beyond Number's safe range cannot enter DSP.
 */
export function neurosityBluetoothToSignalBlock(samples: NeurosityBluetoothSamples, options: { source: SourceIdentity; sequence: number; unit: string; clockId?: string; timingToleranceMs?: number }): SignalBlock {
  const tolerance = options.timingToleranceMs ?? 1.01;
  if (!(samples.timestampsMs instanceof BigUint64Array) || !(samples.timestampsMs.buffer instanceof ArrayBuffer) || !(samples.markers instanceof Uint16Array) || !(samples.markers.buffer instanceof ArrayBuffer) || !Number.isInteger(samples.sampleCount) || samples.sampleCount < 1 || samples.sampleCount > 65536 || samples.sampleCount !== samples.timestampsMs.length || samples.markers.length !== samples.sampleCount || !Number.isFinite(samples.sampleRateHz) || samples.sampleRateHz <= 0 || samples.sampleRateHz > 16384 || !Number.isFinite(tolerance) || tolerance < 0 || tolerance > 1000 || !Number.isSafeInteger(options.sequence) || options.sequence < 0 || typeof options.unit !== 'string' || !options.unit.trim()) throw new NeurosityError('invalid-output');
  const first = samples.timestampsMs[0];
  if (first > BigInt(Number.MAX_SAFE_INTEGER) || !Array.isArray(samples.channels) || !samples.channels.length || samples.channels.length > 64 || new Set(samples.channels.map(c => c.name)).size !== samples.channels.length) throw new NeurosityError('invalid-output');
  for (let i = 0; i < samples.sampleCount; i++) {
    const t = samples.timestampsMs[i];
    if (t > BigInt(Number.MAX_SAFE_INTEGER) || t < first || i > 0 && t < samples.timestampsMs[i - 1] || Math.abs(Number(t - first) - i * 1000 / samples.sampleRateHz) > tolerance) throw new NeurosityError('invalid-output');
  }
  const channels = samples.channels.map(c => {
    if (typeof c.name !== 'string' || !c.name || c.name.length > 256 || !(c.values instanceof Float64Array) || !(c.values.buffer instanceof ArrayBuffer) || c.values.length !== samples.sampleCount || !c.values.every(Number.isFinite)) throw new NeurosityError('invalid-output');
    return { key: c.name, unit: options.unit, values: c.values.slice() };
  });
  return { source: createSource(options.source), sequence: options.sequence, streamId: 'neurosity:bluetooth-eeg', sampleRateHz: samples.sampleRateHz, startTimeMs: Number(first), clockId: options.clockId ?? `neurosity:${options.source.deviceId}:device-unix-ms`, channels };
}
