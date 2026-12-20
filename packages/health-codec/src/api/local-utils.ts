import { healthGetters } from './types.js';
import type { HealthMetric } from './types.js';
/** Count backing allocations once, including pooled buffers. */
export const allocationBytes = (buffers: readonly ArrayBufferLike[], overhead = 1024) =>
  [...new Set(buffers)].reduce((sum, b) => sum + b.byteLength, overhead);
export const signalBytes = (batch: { channels: readonly { values: { buffer: ArrayBufferLike } }[] }) =>
  allocationBytes(batch.channels.map((c) => c.values.buffer));
export function metricKeys(mapping: object) {
  const keys = Object.keys(mapping);
  if (!keys.length || keys.some((key) => !Object.hasOwn(healthGetters, key)))
    throw new TypeError('Declare supported metric routes');
  return keys as HealthMetric[];
}
export type WithoutCallbacks<T> = Omit<
  T,
  'onBlock' | 'onReading' | 'onMeasurement' | 'onError' | 'onDisconnect' | 'signal'
> & { readonly signal?: AbortSignal };
