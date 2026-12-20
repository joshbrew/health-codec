import type { LocalBufferOptions } from './local.js';
import { type HeartRateConnectionOptions, type HeartRateReading } from '../local/index.js';
export type HeartRateSetupOptions = Omit<HeartRateConnectionOptions, 'onMeasurement' | 'onError' | 'onDisconnect' | 'signal'> & {
    readonly signal?: AbortSignal;
};
/** Standard Bluetooth Heart Rate Measurement notifications. Native bpm, RR milliseconds, contact and optional energy remain unchanged.
 * The receipt timestamp is host Unix milliseconds, not beat acquisition time. RR intervals do not automatically become an HRV statistic.
 * Passive notifications cannot be paused by this bridge; exceeding either buffer bound closes the owned link visibly.
 * An injected Bluetooth/Capacitor adapter can be supplied in setup using the existing structural client options.
 */
export declare function heartRateDevice(bounds?: LocalBufferOptions): import("./callback.js").CallbackDeviceDefinition<HeartRateSetupOptions, import("../local/bluetooth-heart-rate.js").HeartRateConnection, HeartRateReading, {
    heartRate: {
        select: (reading: HeartRateReading) => HeartRateReading;
    };
}>;
