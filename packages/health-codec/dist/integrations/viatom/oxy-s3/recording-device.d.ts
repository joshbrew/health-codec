import { type ViatomOxySleepMapping, type ViatomOxySleepConnection, type ViatomOxySleepReading, type ViatomOxyStoredSleep, type ViatomOxyStoredSignal } from "../oxy-sleep-device.js";
import { type ViatomFileAcquisitionInput } from "../file-acquisition.js";
import type { ViatomFamily } from "../types.js";
import { type ViatomS3FileSetup, type ViatomS3FileMetadata } from "./file-client.js";
import type { ViatomS3RecordOptions } from "./recording-types.js";
export type ViatomS3RecordingDeviceOptions = ViatomS3RecordOptions & ViatomFileAcquisitionInput<ViatomS3FileSetup, ViatomFamily> & {
    readonly batchSamples?: number;
};
export interface ViatomS3RecordingConnection extends ViatomOxySleepConnection<"oxy-s3-stored-sdk139", "BBSM S3", 199, ViatomS3FileMetadata> {
}
export type ViatomS3StoredSleep = ViatomOxyStoredSleep;
export type ViatomS3StoredSignal = ViatomOxyStoredSignal;
export type ViatomS3RecordedReading = ViatomOxySleepReading<"oxy-s3-stored-sdk139", "BBSM S3", 199>;
/** Finite S3 sleep/SpO2/HR/activity/profile;one canonical cursor and acknowledged file acquisition. */
export declare function viatomS3RecordingDevice<const M extends ViatomOxySleepMapping>(mapping: M & Record<Exclude<keyof M, keyof ViatomOxySleepMapping>, never>, input: ViatomS3RecordingDeviceOptions): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomOxySleepConnection<"oxy-s3-stored-sdk139", "BBSM S3", 199, ViatomS3FileMetadata>, ViatomOxySleepReading<"oxy-s3-stored-sdk139", "BBSM S3", 199>, { readonly [K in (M & Record<Exclude<keyof M, keyof ViatomOxySleepMapping>, never> extends infer T ? { [K in keyof T]-?: undefined extends T[K] ? never : K; } : never)[keyof M | Exclude<keyof M, keyof ViatomOxySleepMapping>]]: import("../../../api/pull.js").PullRoute<ViatomOxySleepConnection<"oxy-s3-stored-sdk139", "BBSM S3", 199, ViatomS3FileMetadata>, ViatomOxySleepReading<"oxy-s3-stored-sdk139", "BBSM S3", 199>> & {
    select(r: ViatomOxySleepReading<"oxy-s3-stored-sdk139", "BBSM S3", 199>): (K extends "profile" ? import("./recording-types.js").ViatomS3RecordMetadata<"oxy-s3-stored-sdk139", "BBSM S3", 199> : K extends "sleep" ? ViatomOxyStoredSleep : K extends "activity" ? import("./recording-types.js").ViatomS3StoredSamples : ViatomOxyStoredSignal) | undefined;
}; }>;
