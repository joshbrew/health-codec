import { type HeartRateSetupOptions, type LocalBufferOptions } from '../../api/local.js';
import type { HealthOperationContext } from '../../api/types.js';
export type HelioStrapSetup = HeartRateSetupOptions & {
    /** Host confirmation of Zepp > Device > Amazfit Helio Strap > Health Monitoring > Heart Rate Push.
     * Missing/false returns a Bluetooth setup action before any chooser/radio operation;not an SDK verification. */
    readonly heartRatePushEnabled?: boolean;
};
/** Helio Strap's documented standard heart-rate broadcast. One canonical SIG decoder/common lifecycle,
 * with explicit selection and receipt clocks. RR/contact/energy exist only if actually supplied.
 * No private pairing,raw PPG,history,BioCharge,HRV computation or Strap Pro equivalence is inferred. */
export declare function helioStrapDevice(bounds?: LocalBufferOptions): Readonly<{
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
    id: "helio-strap";
    setup(input: HelioStrapSetup, context: HealthOperationContext): Promise<{
        readonly status: 'action-required';
        readonly action: import("../../api/types.js").HealthSetupAction;
    } | {
        readonly status: 'ready';
        readonly session: import("../../local/bluetooth-heart-rate.js").HeartRateConnection;
    }>;
    getHeartRate: (request: import("../../api/callback.js").LocalReadRequest | undefined, context: HealthOperationContext<import("../../local/bluetooth-heart-rate.js").HeartRateConnection>) => Promise<import("../../api/types.js").HealthPayload<import("../../local/bluetooth-heart-rate.js").HeartRateReading, import("../../local/bluetooth-heart-rate.js").HeartRateReading, import("../../api/types.js").HealthStandardProjection>>;
}>;
