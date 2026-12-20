import {
  oxySleepRecordingDevice,
  type ViatomOxySleepMapping,
  type ViatomOxySleepConnection,
  type ViatomOxySleepReading,
  type ViatomOxyStoredSleep,
  type ViatomOxyStoredSignal,
} from "../oxy-sleep-device.js";
import {
  prepareViatomFileAcquisition,
  type ViatomFileAcquisitionInput,
} from "../file-acquisition.js";
import type { ViatomFamily } from "../types.js";
import {
  createViatomS3File,
  snapshotS3File,
  type ViatomS3FileSetup,
  type ViatomS3FileMetadata,
} from "./file-client.js";
import { s3RecordingPolicy } from "./recording.js";
import type { ViatomS3RecordOptions } from "./recording-types.js";
export type ViatomS3RecordingDeviceOptions = ViatomS3RecordOptions &
  ViatomFileAcquisitionInput<ViatomS3FileSetup, ViatomFamily> & {
    readonly batchSamples?: number;
  };
export interface ViatomS3RecordingConnection extends ViatomOxySleepConnection<
  "oxy-s3-stored-sdk139",
  "BBSM S3",
  199,
  ViatomS3FileMetadata
> {}
export type ViatomS3StoredSleep = ViatomOxyStoredSleep;
export type ViatomS3StoredSignal = ViatomOxyStoredSignal;
export type ViatomS3RecordedReading = ViatomOxySleepReading<
  "oxy-s3-stored-sdk139",
  "BBSM S3",
  199
>;
/** Finite S3 sleep/SpO2/HR/activity/profile;one canonical cursor and acknowledged file acquisition. */
export function viatomS3RecordingDevice<const M extends ViatomOxySleepMapping>(
  mapping: M & Record<Exclude<keyof M, keyof ViatomOxySleepMapping>, never>,
  input: ViatomS3RecordingDeviceOptions,
) {
  const p = s3RecordingPolicy(input),
    a = prepareViatomFileAcquisition<
      ViatomS3FileSetup,
      ViatomFamily,
      ViatomS3FileMetadata
    >(
      input,
      p.maxBytes,
      (native, source) => snapshotS3File({ ...native, source }),
      (native, source, signal) =>
        createViatomS3File({ ...native, source, signal }),
    );
  return oxySleepRecordingDevice(
    mapping,
    p,
    {
      profile: "oxy-s3-stored-sdk139",
      model: "BBSM S3",
      sdkModelId: 199,
    } as const,
    a,
  );
}
