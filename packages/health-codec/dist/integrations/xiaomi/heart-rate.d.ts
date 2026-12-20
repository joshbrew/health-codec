import { type HeartRateSetupOptions, type LocalBufferOptions } from '../../api/local.js';
import type { HealthOperationContext } from '../../api/types.js';
/** Documented setting paths; host selection is not firmware, GATT or model-identity verification. */
export declare const xiaomiHeartRateModels: readonly ["smart-band-10", "smart-band-11", "smart-band-10-pro", "smart-band-10-pro-nfc", "smart-band-10-pro-ceramic", "watch-s4-41mm"];
export type XiaomiHeartRateModel = typeof xiaomiHeartRateModels[number];
export type XiaomiHeartRateSetup = HeartRateSetupOptions & {
    /** Confirm the selected model's on-device Share HR/HR broadcast setting.
     * Missing/false returns guidance before chooser or radio I/O. This is a host assertion, not SDK detection. */
    readonly broadcastEnabled?: boolean;
};
/** Selected-model Bluetooth HR broadcast, using the one canonical SIG service probe/decoder and owned callback lifecycle.
 * Native BPM, optional RR/contact/energy and host receipt clock retain the standard meaning.
 * No raw PPG, private pairing/history, computed HRV, cloud login or inferred other-model compatibility.
 * Inject the existing Capacitor Bluetooth transport for mobile; this entry loads no native plugin.
 */
export declare function xiaomiHeartRateDevice(model: XiaomiHeartRateModel, bounds?: LocalBufferOptions): Readonly<{
    transport: import("../../api/types.js").HealthSourceInfo['transport'];
    disconnect: (context: HealthOperationContext<import("../../local/bluetooth-heart-rate.js").HeartRateConnection>) => Promise<void>;
    api: {
        connection(): import("../../local/bluetooth-heart-rate.js").HeartRateConnection;
        bufferStats(): import("../../api/callback.js").LocalBufferStats;
        readonly lastStopResult: undefined;
        readonly lastCloseResult: void | undefined;
    };
    streams: {
        readonly heartRate: (request: import("../../api/callback.js").LocalReadRequest | undefined, context: HealthOperationContext<import("../../local/bluetooth-heart-rate.js").HeartRateConnection>) => AsyncGenerator<import("../../api/types.js").HealthPayload<import("../../local/bluetooth-heart-rate.js").HeartRateReading, import("../../local/bluetooth-heart-rate.js").HeartRateReading, import("../../api/types.js").HealthStandardProjection>, any, any>;
    };
    id: "xiaomi-heart-rate-smart-band-10" | "xiaomi-heart-rate-smart-band-10-pro" | "xiaomi-heart-rate-smart-band-10-pro-ceramic" | "xiaomi-heart-rate-smart-band-10-pro-nfc" | "xiaomi-heart-rate-smart-band-11" | "xiaomi-heart-rate-watch-s4-41mm";
    setup(input: XiaomiHeartRateSetup, context: HealthOperationContext): Promise<{
        readonly status: 'action-required';
        readonly action: import("../../api/types.js").HealthSetupAction;
    } | {
        readonly status: 'ready';
        readonly session: import("../../local/bluetooth-heart-rate.js").HeartRateConnection;
    }>;
    getHeartRate: (request: import("../../api/callback.js").LocalReadRequest | undefined, context: HealthOperationContext<import("../../local/bluetooth-heart-rate.js").HeartRateConnection>) => Promise<import("../../api/types.js").HealthPayload<import("../../local/bluetooth-heart-rate.js").HeartRateReading, import("../../local/bluetooth-heart-rate.js").HeartRateReading, import("../../api/types.js").HealthStandardProjection>>;
}>;
