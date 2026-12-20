import { ViatomError, type ViatomFamily } from "../types.js";
import {
  prepareViatomFileAcquisition,
  type ViatomFileAcquisitionInput,
} from "../file-acquisition.js";
import {
  oxyClassicRecordingDevice,
  oxyClassicRecordingPolicy,
  type ViatomOxyClassicRecordPolicy,
  type ViatomOxyClassicMapping,
} from "../oxy-classic-device.js";
import {
  oxySleepRecordingDevice,
  type ViatomOxySleepMapping,
} from "../oxy-sleep-device.js";
import {
  sleepRecordingPolicy,
  openOxySleepRecording,
} from "../oxy-s3/recording.js";
import type {
  ViatomS3RecordOptions,
  ViatomS3Recording,
  ViatomS3RecordMetadata,
} from "../oxy-s3/recording-types.js";
import {
  createViatomS2File,
  snapshotS2File,
  type ViatomS2FileSetup,
  type ViatomS2FileMetadata,
} from "./file-client.js";
type ClassicSetup = Extract<ViatomS2FileSetup, { wireFamily: "oxy" }>;
type SleepSetup = Extract<ViatomS2FileSetup, { wireFamily: "oxy2" }>;
export type ViatomS2RecordingDeviceOptions =
  ViatomOxyClassicRecordPolicy<"oxy-s2-classic40-stored-sdk139"> &
    ViatomFileAcquisitionInput<ClassicSetup, ViatomFamily>;
export type ViatomS2SleepRecordOptions =
  ViatomS3RecordOptions<"oxy-s2-sleep-stored-sdk139">;
export interface ViatomS2SleepRecording extends ViatomS3Recording<
  "oxy-s2-sleep-stored-sdk139",
  "BBSM S2",
  65
> {}
export interface ViatomS2SleepRecordMetadata extends ViatomS3RecordMetadata<
  "oxy-s2-sleep-stored-sdk139",
  "BBSM S2",
  65
> {}
export type ViatomS2SleepRecordingDeviceOptions = ViatomS2SleepRecordOptions &
  ViatomFileAcquisitionInput<SleepSetup, ViatomFamily> & {
    readonly batchSamples?: number;
  };
const classic = {
    profile: "oxy-s2-classic40-stored-sdk139",
    model: "BBSM S2",
    sdkModelId: 65,
  } as const,
  sleep = {
    profile: "oxy-s2-sleep-stored-sdk139",
    model: "BBSM S2",
    sdkModelId: 65,
  } as const;
/** S2 modern dofc bodies use the one S3-format reader,with their own model/profile metadata and explicit layout/version pins. */
export function openViatomS2SleepRecording(
  bytes: Uint8Array,
  options: ViatomS2SleepRecordOptions,
): ViatomS2SleepRecording {
  return openOxySleepRecording(bytes, options, sleep);
}
/** Classic S2 Oxy40 finite HR/SpO2/activity/profile;not the modern four-byte sleep format. */
export function viatomS2RecordingDevice<
  const M extends ViatomOxyClassicMapping,
>(
  mapping: M & Record<Exclude<keyof M, keyof ViatomOxyClassicMapping>, never>,
  input: ViatomS2RecordingDeviceOptions,
) {
  const p = oxyClassicRecordingPolicy(input, classic.profile);
  if (input.native && input.native.wireFamily !== "oxy")
    throw new ViatomError("input");
  const a = prepareViatomFileAcquisition<
    ClassicSetup,
    ViatomFamily,
    ViatomS2FileMetadata<"oxy">
  >(
    input,
    p.maxBytes,
    (native, source) => snapshotS2File({ ...native, source }) as typeof native,
    (native, source, signal) =>
      createViatomS2File({ ...native, source, signal }),
  );
  return oxyClassicRecordingDevice(mapping, p, classic, a);
}
/** Modern S2 native sleep/oximetry codes,finite getters and acknowledged host-prepared A5 acquisition. */
export function viatomS2SleepRecordingDevice<
  const M extends ViatomOxySleepMapping,
>(
  mapping: M & Record<Exclude<keyof M, keyof ViatomOxySleepMapping>, never>,
  input: ViatomS2SleepRecordingDeviceOptions,
) {
  const p = sleepRecordingPolicy(input, sleep.profile);
  if (input.native && input.native.wireFamily !== "oxy2")
    throw new ViatomError("input");
  const a = prepareViatomFileAcquisition<
    SleepSetup,
    ViatomFamily,
    ViatomS2FileMetadata<"oxy2">
  >(
    input,
    p.maxBytes,
    (native, source) => snapshotS2File({ ...native, source }) as typeof native,
    (native, source, signal) =>
      createViatomS2File({ ...native, source, signal }),
  );
  return oxySleepRecordingDevice(mapping, p, sleep, a);
}
