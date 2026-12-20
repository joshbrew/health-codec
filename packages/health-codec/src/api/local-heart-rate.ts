import { allocationBytes } from './local-utils.js';
import { callbackDevice, type LocalCallbacks } from './callback.js';
import type { LocalBufferOptions } from './local.js';
import { connectHeartRate, type HeartRateConnectionOptions, type HeartRateReading } from '../local/index.js';

export type HeartRateSetupOptions = Omit<
  HeartRateConnectionOptions,
  'onMeasurement' | 'onError' | 'onDisconnect' | 'signal'
> & { readonly signal?: AbortSignal };
/** Standard Bluetooth Heart Rate Measurement notifications. Native bpm, RR milliseconds, contact and optional energy remain unchanged.
 * The receipt timestamp is host Unix milliseconds, not beat acquisition time. RR intervals do not automatically become an HRV statistic.
 * Passive notifications cannot be paused by this bridge; exceeding either buffer bound closes the owned link visibly.
 * An injected Bluetooth/Capacitor adapter can be supplied in setup using the existing structural client options.
 */
export function heartRateDevice(bounds: LocalBufferOptions = {}) {
  return callbackDevice({
    id: 'ble-heart-rate',
    transport: 'bluetooth',
    ...bounds,
    connect: (input: HeartRateSetupOptions, events: LocalCallbacks<HeartRateReading>, signal: AbortSignal) =>
      connectHeartRate({
        ...input,
        signal,
        onMeasurement: (reading) => {
          void events.push(reading).catch(events.fail);
        },
        onError: events.fail,
        onDisconnect: () => events.fail(),
      }),
    retainedBytes: (reading: HeartRateReading) => allocationBytes([reading.rrIntervalsMs.buffer]),
    routes: { heartRate: { select: (reading: HeartRateReading) => reading } },
  });
}
