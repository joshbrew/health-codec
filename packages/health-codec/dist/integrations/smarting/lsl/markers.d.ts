import { type PullRoute } from "../../../api/pull.js";
import type { HealthEvent } from "../../../api/types.js";
import type { LslDescriptor, LslStringBatch, LslInt32Batch } from "../../../bridges/types.js";
import { type SmartingLslChannel, type SmartingLslConnection, type SmartingLslOptions } from "./types.js";
export type SmartingLslMarkerFormat = "string" | "int32";
/** Actual observed single-row irregular marker outlet;string follows the vendor's functional LSL example,int32 is explicit interoperability only. Names are never guessed. */
export interface SmartingLslMarkerConfig {
    readonly uid: string;
    readonly sourceId: string;
    readonly name: string;
    readonly type: "Markers";
    readonly sampleRateHz: 0;
    readonly format: SmartingLslMarkerFormat;
    readonly channels: readonly [SmartingLslChannel];
}
export type SmartingLslMarkerBatch<F extends SmartingLslMarkerFormat = SmartingLslMarkerFormat> = F extends "int32" ? LslInt32Batch : LslStringBatch;
export interface SmartingLslMarkerMetadata {
    readonly profile: "host-pinned-smarting-lsl-markers";
    readonly descriptor: Readonly<LslDescriptor>;
    readonly clock: "original-lsl-seconds-not-utc";
    readonly interpretation: "opaque-native-codes-no-trimming-parsing-or-edge-filter";
    readonly origin: "selected-publisher-not-assumed-headset-events";
}
export interface SmartingLslMarkerReading<F extends SmartingLslMarkerFormat = SmartingLslMarkerFormat> {
    readonly batch: SmartingLslMarkerBatch<F>;
    readonly smarting: SmartingLslMarkerMetadata;
}
/** Canonical HealthEvent with a precise native code type. Empty strings,zero and held codes remain events. */
export interface SmartingLslMarkerEvent<F extends SmartingLslMarkerFormat = SmartingLslMarkerFormat> extends HealthEvent {
    readonly clock: {
        readonly kind: "device";
        readonly value: number;
        readonly unit: "s";
        readonly clockId: string;
    };
    readonly code: {
        readonly system: "smarting-lsl-marker";
        readonly value: F extends "int32" ? number : string;
    };
}
export type SmartingLslMarkerOptions<Input, C extends SmartingLslConnection> = SmartingLslOptions<Input, C> & {
    /** Default4096,max65536;overflow fails before publication. Native pull may already have consumed the batch;no retry or event truncation. */ readonly maxEvents?: number;
};
/** Copies exact observed marker pins. No default stream name/source or guessed enum. */
export declare function validateSmartingLslMarkerConfig<const S extends SmartingLslMarkerConfig>(input: S): Readonly<S>;
export declare function readSmartingLslMarkerMetadata(d: LslDescriptor, input: SmartingLslMarkerConfig): Promise<SmartingLslMarkerMetadata>;
/** Pure bounded projection;does not consume another inlet sample. Never parses string codes as JSON/numbers or filters empty/held/zero markers. */
export declare function smartingLslEvents<F extends SmartingLslMarkerFormat>(reading: SmartingLslMarkerReading<F>, maxEvents?: number): readonly SmartingLslMarkerEvent<F>[];
type Route<C, F extends SmartingLslMarkerFormat> = PullRoute<C, SmartingLslMarkerReading<F>> & {
    select(r: SmartingLslMarkerReading<F>): readonly SmartingLslMarkerEvent<F>[];
};
/** One independent marker cursor. Numeric EEG/motion outlets remain separate;no joining or implicit clock correction. Concrete inlet tools stay on .api.connection(). */
export declare function smartingLslMarkerSourceDevice<const S extends SmartingLslMarkerConfig, Input, C extends SmartingLslConnection>(input: S, options: SmartingLslMarkerOptions<Input, C>): import("../../../api/pull.js").PullDeviceDefinition<Input, C, SmartingLslMarkerReading<S["format"]>, {
    readonly events: Route<C, S["format"]>;
}>;
export {};
