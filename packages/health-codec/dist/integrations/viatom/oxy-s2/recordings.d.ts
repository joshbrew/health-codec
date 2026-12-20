import { type ViatomFamily } from "../types.js";
import { type ViatomFileAcquisitionInput } from "../file-acquisition.js";
import { type ViatomOxyClassicRecordPolicy, type ViatomOxyClassicMapping } from "../oxy-classic-device.js";
import { type ViatomOxySleepMapping } from "../oxy-sleep-device.js";
import type { ViatomS3RecordOptions, ViatomS3Recording, ViatomS3RecordMetadata } from "../oxy-s3/recording-types.js";
import { type ViatomS2FileSetup, type ViatomS2FileMetadata } from "./file-client.js";
type ClassicSetup = Extract<ViatomS2FileSetup, {
    wireFamily: "oxy";
}>;
type SleepSetup = Extract<ViatomS2FileSetup, {
    wireFamily: "oxy2";
}>;
export type ViatomS2RecordingDeviceOptions = ViatomOxyClassicRecordPolicy<"oxy-s2-classic40-stored-sdk139"> & ViatomFileAcquisitionInput<ClassicSetup, ViatomFamily>;
export type ViatomS2SleepRecordOptions = ViatomS3RecordOptions<"oxy-s2-sleep-stored-sdk139">;
export interface ViatomS2SleepRecording extends ViatomS3Recording<"oxy-s2-sleep-stored-sdk139", "BBSM S2", 65> {
}
export interface ViatomS2SleepRecordMetadata extends ViatomS3RecordMetadata<"oxy-s2-sleep-stored-sdk139", "BBSM S2", 65> {
}
export type ViatomS2SleepRecordingDeviceOptions = ViatomS2SleepRecordOptions & ViatomFileAcquisitionInput<SleepSetup, ViatomFamily> & {
    readonly batchSamples?: number;
};
/** S2 modern dofc bodies use the one S3-format reader,with their own model/profile metadata and explicit layout/version pins. */
export declare function openViatomS2SleepRecording(bytes: Uint8Array, options: ViatomS2SleepRecordOptions): ViatomS2SleepRecording;
/** Classic S2 Oxy40 finite HR/SpO2/activity/profile;not the modern four-byte sleep format. */
export declare function viatomS2RecordingDevice<const M extends ViatomOxyClassicMapping>(mapping: M & Record<Exclude<keyof M, keyof ViatomOxyClassicMapping>, never>, input: ViatomS2RecordingDeviceOptions): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, import("../oxy-classic-device.js").ViatomOxyClassicStoredConnection<"oxy-s2-classic40-stored-sdk139", "BBSM S2", 65, ViatomS2FileMetadata<"oxy">>, import("../oxy-classic-device.js").ViatomOxyClassicStoredReading<"oxy-s2-classic40-stored-sdk139", "BBSM S2", 65>, { readonly [K in (M & Record<Exclude<keyof M, keyof ViatomOxyClassicMapping>, never> extends infer T ? { [K in keyof T]-?: undefined extends T[K] ? never : K; } : never)[keyof M | Exclude<keyof M, keyof ViatomOxyClassicMapping>]]: import("../../../api/pull.js").PullRoute<import("../oxy-classic-device.js").ViatomOxyClassicStoredConnection<"oxy-s2-classic40-stored-sdk139", "BBSM S2", 65, ViatomS2FileMetadata<"oxy">>, import("../oxy-classic-device.js").ViatomOxyClassicStoredReading<"oxy-s2-classic40-stored-sdk139", "BBSM S2", 65>> & {
    select(r: import("../oxy-classic-device.js").ViatomOxyClassicStoredReading<"oxy-s2-classic40-stored-sdk139", "BBSM S2", 65>): (K extends "profile" ? import("../oxy-classic-device.js").ViatomOxyClassicStoredMetadata<"oxy-s2-classic40-stored-sdk139", "BBSM S2", 65> : K extends "activity" ? import("../types.js").ViatomRecordBlock : {
        readonly values: K extends "heartRate" ? Uint16Array<ArrayBufferLike> : Uint8Array<ArrayBufferLike>;
        readonly invalid: Uint8Array;
        readonly unit: "%" | "bpm";
        readonly sampleIndices: Uint32Array;
        readonly clockBasis: "sample-index";
    }) | undefined;
}; }>;
/** Modern S2 native sleep/oximetry codes,finite getters and acknowledged host-prepared A5 acquisition. */
export declare function viatomS2SleepRecordingDevice<const M extends ViatomOxySleepMapping>(mapping: M & Record<Exclude<keyof M, keyof ViatomOxySleepMapping>, never>, input: ViatomS2SleepRecordingDeviceOptions): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, import("../oxy-sleep-device.js").ViatomOxySleepConnection<"oxy-s2-sleep-stored-sdk139", "BBSM S2", 65, ViatomS2FileMetadata<"oxy2">>, import("../oxy-sleep-device.js").ViatomOxySleepReading<"oxy-s2-sleep-stored-sdk139", "BBSM S2", 65>, { readonly [K in (M & Record<Exclude<keyof M, keyof ViatomOxySleepMapping>, never> extends infer T ? { [K in keyof T]-?: undefined extends T[K] ? never : K; } : never)[keyof M | Exclude<keyof M, keyof ViatomOxySleepMapping>]]: import("../../../api/pull.js").PullRoute<import("../oxy-sleep-device.js").ViatomOxySleepConnection<"oxy-s2-sleep-stored-sdk139", "BBSM S2", 65, ViatomS2FileMetadata<"oxy2">>, import("../oxy-sleep-device.js").ViatomOxySleepReading<"oxy-s2-sleep-stored-sdk139", "BBSM S2", 65>> & {
    select(r: import("../oxy-sleep-device.js").ViatomOxySleepReading<"oxy-s2-sleep-stored-sdk139", "BBSM S2", 65>): (K extends "profile" ? ViatomS3RecordMetadata<"oxy-s2-sleep-stored-sdk139", "BBSM S2", 65> : K extends "sleep" ? import("../oxy-sleep-device.js").ViatomOxyStoredSleep : K extends "activity" ? import("../oxy-s3/recording-types.js").ViatomS3StoredSamples : import("../oxy-sleep-device.js").ViatomOxyStoredSignal) | undefined;
}; }>;
export {};
