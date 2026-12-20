import type { NeurosityDeviceInfo, NeurosityReading, NeurosityStream } from './models.js';
export class NeurosityError extends Error {
  constructor(readonly code: 'invalid-output' | 'aborted' | 'closed' | 'busy' | 'identity-changed' | 'source-error' | 'capacity' | 'unsupported' | 'sdk-reused') { super(`Neurosity ${code}`);this.name = 'NeurosityError'; }
}
const bad = (): never => { throw new NeurosityError('invalid-output'); };
const object = (v: unknown): Record<string, unknown> => v && typeof v === 'object' && !Array.isArray(v) && [Object.prototype, null].includes(Object.getPrototypeOf(v)) ? v as Record<string, unknown> : bad();
const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const text = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= 256;
const numbers = (v: unknown, count: number) => Array.isArray(v) && v.length === count && v.every(finite);
const fields = (v: Record<string, unknown>, keys: readonly string[]) => keys.every(k => finite(v[k]));
/** Bounded estimate includes extension fields/backing arrays; rejects cycles, getters, shared buffers and excessive depth.
 * Raw event identity is preserved. This traversal allocates no JSON or copy of the sample data.
 */
export function neurosityRetainedBytes(value: unknown, maxBytes = 1048576): number {
  const seen = new Set<object>();let bytes = 0, nodes = 0;
  const visit = (v: unknown, depth: number): void => {
    if (++nodes > 131072 || depth > 16 || bytes > maxBytes) throw new NeurosityError('capacity');
    if (v === null || v === undefined || typeof v === 'boolean') { bytes += 8;return; }
    if (typeof v === 'number') { if (!Number.isFinite(v)) bad();bytes += 8;return; }
    if (typeof v === 'string') { bytes += v.length * 2 + 16;return; }
    if (typeof v !== 'object') bad();
    const obj = v as object;if (seen.has(obj)) bad();seen.add(obj);
    if (!Array.isArray(v)) object(v);
    bytes += 32;
    for (const key of Object.keys(obj)) {
      bytes += key.length * 2 + 16;
      const property = Object.getOwnPropertyDescriptor(obj, key);
      if (!property || !('value' in property)) return bad();visit(property.value, depth + 1);
    }
    seen.delete(obj);
  };visit(value, 0);
  if (bytes > maxBytes) throw new NeurosityError('capacity');return bytes;
}
export function validateNeurosityDevice(value: unknown): asserts value is NeurosityDeviceInfo {
  neurosityRetainedBytes(value, 65536);const v = object(value);
  if (!['deviceId', 'deviceNickname', 'manufacturer', 'model', 'modelName', 'modelVersion', 'osVersion', 'apiVersion'].every(k => text(v[k])) || !Number.isInteger(v.channels) || (v.channels as number) < 1 || (v.channels as number) > 64 || !finite(v.samplingRate) || v.samplingRate <= 0 || v.samplingRate > 16384 || !Array.isArray(v.channelNames) || v.channelNames.length !== v.channels || !v.channelNames.every(text) || new Set(v.channelNames).size !== v.channelNames.length || v.emulator !== undefined && typeof v.emulator !== 'boolean') bad();
}
/** Validate only the selected stream's documented output. No hard-coded 250/256 Hz or eight-channel assumption. */
export function validateNeurosityReading(kind: NeurosityStream, native: unknown, device: NeurosityDeviceInfo): number {
  const bytes = neurosityRetainedBytes(native);
  if (kind === 'osVersion') { if (!text(native)) bad();return bytes; }
  const v = object(native);
  if (['raw', 'rawUnfiltered', 'psd', 'powerByBand'].includes(kind)) {
    const info = object(v.info), n = device.channels;
    if (!Array.isArray(info.channelNames) || info.channelNames.length !== n || info.channelNames.some((name, i) => name !== device.channelNames[i]) || info.samplingRate !== device.samplingRate || !finite(info.startTime) || info.startTime < 0 || info.startTime > 8.64e15 || info.notchFrequency !== undefined && !text(info.notchFrequency)) bad();
    if (kind === 'powerByBand') { if (!['gamma', 'beta', 'alpha', 'theta', 'delta'].every(k => numbers(v[k], n))) bad(); }
    else {
      const matrix = kind === 'psd' ? v.psd : v.data;
      if (!Array.isArray(matrix) || matrix.length !== n || !Array.isArray(matrix[0]) || !matrix[0].length || matrix[0].length > 8192) return bad();
      const count = matrix[0].length;
      if (!matrix.every(row => numbers(row, count))) bad();
      if (kind === 'psd' && (v.label !== 'psd' || !numbers(v.freqs, count) || !text(info.notchFrequency))) bad();
    }
  } else if (kind === 'accelerometer') {
    if (!fields(v, ['timestamp', 'acceleration', 'inclination', 'orientation', 'pitch', 'roll', 'x', 'y', 'z'])) bad();
  } else if (kind === 'signalQuality' || kind === 'signalQualityV2') {
    const channels = kind === 'signalQuality' ? v : object(v.byChannel);
    const quality = (q: unknown) => { const value = object(q);return kind === 'signalQuality' ? finite(value.standardDeviation) && ['great', 'good', 'bad', 'noContact'].includes(String(value.status)) : fields(value, ['score', 'standardDeviation', 'spectrumSlope']) && ['adequate', 'degraded'].includes(String(value.status)); };
    if (!Object.keys(channels).length || Object.keys(channels).some(name => !device.channelNames.includes(name) || !quality(channels[name]))) bad();
    if (kind === 'signalQualityV2' && (!finite(v.timestamp) || !quality(v.overall))) bad();
  } else if (kind === 'status') {
    if (!fields(v, ['battery', 'lastHeartbeat']) || typeof v.charging !== 'boolean' || typeof v.sleepMode !== 'boolean' || !['online', 'offline', 'updating', 'booting', 'shuttingOff'].includes(String(v.state)) || ![null, 'updating', 'charging'].includes(v.sleepModeReason as null) || typeof v.ssid !== 'string') bad();
  } else if (kind === 'settings') {
    if (['lsl', 'osc', 'supportAccess', 'activityLogging', 'researchProgram'].some(k => v[k] !== undefined && typeof v[k] !== 'boolean')) bad();
  } else if (kind === 'focus' || kind === 'calm') {
    if (v.metric !== 'awareness' || v.label !== kind || !fields(v, ['probability', 'timestamp'])) bad();
  } else if (kind === 'streamingState') {
    if (typeof v.connected !== 'boolean' || !['wifi', 'bluetooth'].includes(String(v.activeMode)) || !['wifi-only', 'wifi-with-bluetooth-fallback', 'bluetooth-with-wifi-fallback'].includes(String(v.streamingMode))) bad();
  } else bad();
  return bytes;
}
export function neurosityReadingBytes(reading: NeurosityReading): number { return neurosityRetainedBytes(reading); }
