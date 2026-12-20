import { type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import type { ViatomFhr666Connection, ViatomFhr666DeviceOptions, ViatomFhr666Reading, ViatomFhr666Info, ViatomFhr666Audio, ViatomFhr666Metadata } from "./types.js";
export interface ViatomFhr666Mapping {
    readonly heartRate?: true;
    readonly audio?: true;
    readonly events?: true;
    readonly profile?: true;
}
export interface ViatomFhr666HeartRate {
    readonly values: Uint8Array;
    readonly unit: "native-hr-byte";
    readonly parameters: ViatomFhr666Info;
    readonly clockBasis: "host-receipt";
    readonly documentedNominalRateHz: null;
}
export interface ViatomFhr666AudioPacket extends ViatomFhr666Audio {
    readonly startByteIndex: number;
    readonly clockBasis: "host-retained-encoded-byte-index";
    readonly continuity: "not-established";
}
type Reading = ViatomFhr666Reading | {
    readonly kind: "fhr666-profile";
    readonly profile: ViatomFhr666Metadata;
};
type Data<K> = K extends "heartRate" ? ViatomFhr666HeartRate : K extends "audio" ? ViatomFhr666AudioPacket : K extends "events" ? HealthEventBatch<ViatomFhr666Reading> : ViatomFhr666Metadata;
type Routes<M> = {
    readonly [K in keyof M]: PullRoute<ViatomFhr666Connection, Reading> & {
        select(r: Reading): Data<K> | undefined;
    };
};
/** Familiar passive HR/audio/events/profile;one shared native cursor,raw encoding retained and canonical .api.connection(). */
export declare function viatomFhr666Device<const M extends ViatomFhr666Mapping>(mapping: M & Record<Exclude<keyof M, keyof ViatomFhr666Mapping>, never>, input: ViatomFhr666DeviceOptions): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomFhr666Connection, Reading, Routes<M>>;
export {};
