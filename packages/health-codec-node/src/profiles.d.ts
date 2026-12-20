import type { BrainFlowBatch, BrainFlowDescriptor } from "health-codec/bridges";
import type { PullDeviceDefinition, PullRoute } from "health-codec/api/local";
import type { BrainFlowOptions, BrainFlowSession } from "./index.js";
import type { NativePollOptions, BrainFlowDeviceCommands } from "./api.js";
export interface BrainFlowProfileMetrics {
  /**32 SDK-scaled electrical rows at nominal512Hz; EEG/EMG/ECG descriptors point to the same inputs. Explicit serial path; no EOG/IMU or automatic gain control. */
  "ironbci-32": "eeg" | "emg" | "ecg";
  /** Eight EEG rows at nominal125Hz, two raw lead-off rows. SDK5.23 hard-codes gain12 and ignores other_info gain; this profile rejects it. */
  "neuropawn-knight": "eeg";
  /** Eight EEG and nine float32-origin IMU values in Float64 rows. Motion units remain unknown; raw retains both lead-off fields. */
  "neuropawn-knight-imu":
    "eeg" | "accelerometer" | "gyroscope" | "magnetometer";
  /** Reverse-TCP8-channel default500Hz plus independent50Hz motion/chip temperature. Requires explicit local bind/discovery acknowledgment; preparation resets the ADC. */
  biolistener:
    | "eeg"
    | "emg"
    | "ecg"
    | "eog"
    | "accelerometer"
    | "gyroscope"
    | "temperature";
  /** Eight EMG ADC-code rows at nominal500Hz; Windows vendor wrapper, explicitly allowed first-device discovery. No voltage conversion or motion stream. */
  "oymotion-gforce-pro": "emg";
  /** Two native EMG ADC-code rows. SDK5.23 wrapper emits only2 samples of each32-byte transaction; see OYMOTION.md before live use. */
  "oymotion-gforce-dual": "emg";
  /** Four SDK-scaled EEG rows A2/A1/C4/C3 at250Hz through paired Bluetooth Classic; no browser GATT or native config commands. */
  enophone: "eeg";
  /** Two EEG and one ECG row, SDK-paired by queue position with an EEG-derived time. Not proof of simultaneous hardware capture. */
  "synchroni-trio": "eeg" | "ecg";
  /** Seven EEG and one ECG row; independent native source queues are paired by position. */
  "synchroni-octo": "eeg" | "ecg";
  /** Eight EEG rows. Physical model/firmware and vendor helper acceptance remain required. */
  "synchroni-ob5000max": "eeg";
  /** Eight EEG rows. Same channel count as OB5000MAX does not identify a model. */
  "synchroni-neo": "eeg";
  /** One EEG row at nominal250Hz; explicit native Bluetooth identifier required. */
  "synchroni-uno": "eeg";
  /** Twenty-three EEG and one ECG row at nominal500Hz; no heart-rate/diagnostic derivation. */
  "synchroni-ob3000": "eeg" | "ecg";
  galea:
    | "eeg"
    | "emg"
    | "eog"
    | "eda"
    | "ppg"
    | "temperature"
    | "accelerometer"
    | "gyroscope"
    | "magnetometer";
  pieeg: "eeg";
  "ant-neuro-ee-410": "emg";
  "ant-neuro-ee-411": "eeg";
  "ant-neuro-ee-430": "eeg";
  "ant-neuro-ee-211": "eeg";
  "ant-neuro-ee-212": "eeg";
  "ant-neuro-ee-213": "eeg";
  "ant-neuro-ee-214": "eeg" | "emg";
  "ant-neuro-ee-215": "eeg" | "emg";
  "ant-neuro-ee-221": "eeg";
  "ant-neuro-ee-222": "eeg";
  "ant-neuro-ee-223": "eeg" | "emg";
  "ant-neuro-ee-224": "eeg";
  "ant-neuro-ee-225": "eeg" | "emg";
  "ant-neuro-ee-511": "eeg" | "emg";
  /** Four SDK EEG rows, motion, and native optical rows for host fNIRS/optics processing. No oxygenation conversion is implied. */
  "muse-s-athena": "eeg" | "accelerometer" | "gyroscope" | "nirs";
  shimmer3:
    | "accelerometer"
    | "gyroscope"
    | "magnetometer"
    | "ecg"
    | "eda"
    | "temperature";
  "neurosity-crown": "eeg";
  "neurosity-notion-1": "eeg";
  "neurosity-notion-2": "eeg";
  emotibit:
    | "accelerometer"
    | "gyroscope"
    | "magnetometer"
    | "ppg"
    | "eda"
    | "temperature";
  brainbit: "eeg";
  unicorn: "eeg" | "accelerometer" | "gyroscope";
  "callibri-eeg": "eeg";
  "callibri-emg": "emg";
  "callibri-ecg": "ecg";
  "mentalab-explore-4": "eeg" | "accelerometer" | "gyroscope" | "temperature";
  "mentalab-explore-8": "eeg" | "accelerometer" | "gyroscope" | "temperature";
}
export type BrainFlowProfileId = keyof BrainFlowProfileMetrics;
export type BrainFlowProfileMetric<Id extends BrainFlowProfileId> =
  BrainFlowProfileMetrics[Id];
/** Native descriptor fields used by the common model getters; these are not inferred row numbers or unit conversions. */
export interface BrainFlowMetricFields {
  eeg: "eeg_channels";
  emg: "emg_channels";
  ecg: "ecg_channels";
  eog: "eog_channels";
  ppg: "ppg_channels";
  nirs: "optical_channels";
  eda: "eda_channels";
  temperature: "temperature_channels";
  accelerometer: "accel_channels";
  gyroscope: "gyro_channels";
  magnetometer: "magnetometer_channels";
}
export interface BrainFlowProfileSpec<Id extends BrainFlowProfileId> {
  readonly id: Id;
  readonly boardId: number;
  readonly name: string;
  /** Accepted model-specific selectors. An empty array requires explicit allowDiscovery. */
  readonly identityFields: readonly (
    "serial_number" | "mac_address" | "serial_port" | "ip_address"
  )[];
  readonly minimumLibraryVersion?: string;
  readonly allowDiscovery?: boolean;
  /** Native reverse server policy; bind address is not a device selector. */
  readonly localListener?: {
    readonly addressField: "ip_address";
    readonly portField: "ip_port";
    readonly maxPortAttempts: number;
  };
  /** Integration-owned setup check, before opening a native process. Playback has a separate explicit file path. */
  readonly validateParams?: (
    params: NonNullable<BrainFlowOptions["params"]>,
    playback: boolean,
  ) => void;
  readonly metrics: {
    readonly [Metric in BrainFlowProfileMetric<Id>]: {
      readonly preset: 0 | 1 | 2;
      readonly field: Id extends "neuropawn-knight-imu"
        ? Metric extends "accelerometer" | "gyroscope" | "magnetometer"
          ? "other_channels"
          : BrainFlowMetricFields[Metric]
        : BrainFlowMetricFields[Metric];
      /** Audited positions inside the descriptor field, rather than absolute hard-coded native row numbers. */
      readonly positions?: readonly number[];
      readonly fieldCount?: number;
    };
  };
}
export const brainFlowProfiles: {
  readonly [Id in BrainFlowProfileId]: BrainFlowProfileSpec<Id>;
};
export interface BrainFlowProfileBinding<
  Id extends BrainFlowProfileId = BrainFlowProfileId,
  Metric extends BrainFlowProfileMetric<Id> = BrainFlowProfileMetric<Id>,
> {
  readonly profileId: Id;
  readonly boardId: number;
  readonly metrics: Readonly<
    Record<
      Metric,
      {
        readonly preset: 0 | 1 | 2;
        readonly channels: readonly `row:${number}`[];
        readonly sampleRateHz: number;
        readonly clockId: string;
      }
    >
  >;
}
/** Descriptor fields are checked against the loaded native library, not inferred from a channel-count lookup table. */
export function bindBrainFlowProfile<
  Id extends BrainFlowProfileId,
  const Metrics extends readonly BrainFlowProfileMetric<Id>[] =
    readonly BrainFlowProfileMetric<Id>[],
>(
  profileId: Id,
  descriptors: readonly BrainFlowDescriptor[],
  metrics?: Metrics,
): BrainFlowProfileBinding<
  Id,
  Extract<Metrics[number], BrainFlowProfileMetric<Id>>
>;
/** This preset's selected metrics only; absent presets stay absent. The raw batch retains all native rows, source clocks and queue evidence. */
export function groupBrainFlowProfileBatch<
  Id extends BrainFlowProfileId,
  Metric extends BrainFlowProfileMetric<Id>,
>(
  batch: BrainFlowBatch,
  binding: BrainFlowProfileBinding<Id, Metric>,
): {
  readonly data: Partial<Record<Metric, BrainFlowBatch>>;
  readonly raw: BrainFlowBatch;
};
type ProfileSetupBase = Omit<BrainFlowOptions, "boardId" | "presets"> & {
  /** Explicit native autodiscovery; source.deviceId remains a host routing key, not proof of a physical serial. */
  readonly allowDiscovery?: boolean;
  /** Use native PLAYBACK_FILE_BOARD with this profile's model as master_board. Every selected preset needs its corresponding file/file_aux/file_anc. */
  readonly playback?: boolean;
};
/** Model-specific setup: explicit SPP/SPI paths or paired/vendor Bluetooth identifiers; first-device-only wrappers require deliberate discovery. Playback uses a separate explicit native file. */
export type BrainFlowProfileSetup<
  Id extends BrainFlowProfileId = BrainFlowProfileId,
  Metric extends BrainFlowProfileMetric<Id> = BrainFlowProfileMetric<Id>,
> = Id extends "ironbci-32" | "neuropawn-knight" | "neuropawn-knight-imu"
  ? Omit<ProfileSetupBase, "params" | "playback" | "allowDiscovery"> &
      (
        | {
            readonly playback?: false;
            readonly allowDiscovery?: false;
            readonly params: {
              readonly serial_port: string;
              readonly timeout?: number;
              readonly other_info?: never;
            };
          }
        | {
            readonly playback: true;
            readonly allowDiscovery?: false;
            readonly params: NonNullable<BrainFlowOptions["params"]> & {
              readonly file: string;
            };
          }
      )
  : Id extends "biolistener"
    ? Omit<ProfileSetupBase, "params" | "playback" | "allowDiscovery"> &
        (
          | {
              readonly playback?: false;
              /** Explicit acceptance of a first inbound device; binding is not authentication or peer selection. */ readonly allowDiscovery: true;
              readonly params: {
                /** Local numeric IPv4 interface. */ readonly ip_address: string;
                /** First of up to200 tried local ports. */ readonly ip_port: number;
                readonly timeout?: number;
              };
            }
          | {
              readonly playback: true;
              readonly allowDiscovery?: false;
              /** Only selected presets need files:electrical→file,motion/temperature→file_aux. */
              readonly params: NonNullable<BrainFlowOptions["params"]> &
                (Extract<Metric, "eeg" | "emg" | "ecg" | "eog"> extends never
                  ? {}
                  : { readonly file: string }) &
                (Extract<
                  Metric,
                  "accelerometer" | "gyroscope" | "temperature"
                > extends never
                  ? {}
                  : { readonly file_aux: string });
            }
        )
    : Id extends "enophone" | `synchroni-${string}`
      ? Omit<ProfileSetupBase, "params" | "playback" | "allowDiscovery"> &
          (
            | {
                readonly playback?: false;
                readonly allowDiscovery?: false;
                /** OS/vendor Bluetooth identifier, not an authenticated hardware identity. */
                readonly params: NonNullable<BrainFlowOptions["params"]> & {
                  readonly mac_address: string;
                };
              }
            | {
                readonly playback: true;
                readonly params: NonNullable<BrainFlowOptions["params"]> & {
                  readonly file: string;
                };
                readonly allowDiscovery?: false;
              }
          )
      : Id extends "oymotion-gforce-pro" | "oymotion-gforce-dual"
        ? Omit<ProfileSetupBase, "params" | "playback" | "allowDiscovery"> &
            (
              | {
                  readonly playback?: false;
                  /** Vendor wrapper chooses its first discovered device and ignores identity selectors. */
                  readonly allowDiscovery: true;
                  readonly params?: Omit<
                    NonNullable<BrainFlowOptions["params"]>,
                    | "mac_address"
                    | "serial_number"
                    | "serial_port"
                    | "ip_address"
                  > & {
                    readonly mac_address?: never;
                    readonly serial_number?: never;
                    readonly serial_port?: never;
                    readonly ip_address?: never;
                  };
                }
              | {
                  readonly playback: true;
                  readonly params: NonNullable<BrainFlowOptions["params"]> & {
                    readonly file: string;
                  };
                  readonly allowDiscovery?: false;
                }
            )
        : Id extends "shimmer3" | "pieeg"
          ? Omit<ProfileSetupBase, "params" | "playback" | "allowDiscovery"> &
              (
                | {
                    readonly playback?: false;
                    readonly allowDiscovery?: false;
                    readonly params: NonNullable<BrainFlowOptions["params"]> & {
                      readonly serial_port: string;
                    };
                  }
                | {
                    readonly playback: true;
                    readonly params: NonNullable<BrainFlowOptions["params"]> & {
                      readonly file: string;
                    };
                    readonly allowDiscovery?: false;
                  }
              )
          : ProfileSetupBase;

type ProfileRoutes<Metric extends string> = {
  readonly [M in Metric]: PullRoute<BrainFlowSession, BrainFlowBatch> & {
    select: (batch: BrainFlowBatch) => BrainFlowBatch;
  };
};
type ProfileDevice<
  Id extends BrainFlowProfileId,
  Metric extends BrainFlowProfileMetric<Id>,
> = Omit<
  PullDeviceDefinition<
    BrainFlowProfileSetup<Id, Metric>,
    BrainFlowSession,
    BrainFlowBatch,
    ProfileRoutes<Metric>
  >,
  "api"
> & {
  readonly api: PullDeviceDefinition<
    BrainFlowProfileSetup<Id, Metric>,
    BrainFlowSession,
    BrainFlowBatch,
    ProfileRoutes<Metric>
  >["api"] & {
    /** Exact validated semantic/preset/row/rate bindings for this active device. */
    profile(): BrainFlowProfileBinding<Id, Metric>;
  };
  readonly commands: BrainFlowDeviceCommands;
};
/** Own one isolated native process. Normal stream return leaves native acquisition alive until disconnect; idle leases still apply.
 * Getters for two metrics in the same preset consume different native batches; group from raw when simultaneous channels are needed.
 */
export function brainFlowProfileDevice<
  Id extends BrainFlowProfileId,
  const Metrics extends readonly BrainFlowProfileMetric<Id>[] =
    readonly BrainFlowProfileMetric<Id>[],
>(
  profileId: Id,
  options?: NativePollOptions & {
    readonly metrics?: Metrics;
    /** Optional host adapter/testing boundary; default uses the existing isolated native session. */
    readonly createSession?: (options: BrainFlowOptions) => BrainFlowSession;
  },
): ProfileDevice<Id, Extract<Metrics[number], BrainFlowProfileMetric<Id>>>;
