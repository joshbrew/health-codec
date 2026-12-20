import type { SourceIdentity } from "../../../core/index.js";
import type { DeviceHandle } from "../../../transports/bluetooth/types.js";
import type { ViatomEr1AxisReading } from "./axis.js";
import type {
  ViatomEcgConfigFrame,
  ViatomMonitorModeReading,
} from "./config.js";
import type { CommandGattLink } from "../../../transports/bluetooth/command-gatt.js";
import type {
  ViatomMonitorFamily,
  ViatomMonitorLive,
  ViatomMonitorDecodeOptions,
} from "./monitor-types.js";
import type {
  ViatomFrame,
  ViatomOxy2Info,
  ViatomFileEntry,
  ViatomFileOptions,
} from "../types.js";
export type ViatomEcgFamily = "er1" | "er2" | ViatomMonitorFamily;
/** Explicit scale provenance;native signed counts/invalid samples always survive. No filter or clinical interpretation is applied. */
export type ViatomEcgCalibration =
  "native-counts" | "documented-0.002467" | "sdk-analog-ratio";
export interface ViatomEcgWave {
  readonly values: Int16Array;
  /** Native0x7fff marks an unavailable sample;it is never silently converted to zero. */
  readonly invalid: Uint8Array;
  readonly unit: "native-count";
  readonly sampleRateHz: 125;
  readonly millivolts: Float64Array | null;
  readonly scaleMillivoltsPerCount: number | null;
  readonly calibration: ViatomEcgCalibration;
  readonly raw: Uint8Array;
}
export interface ViatomEcgParameters {
  readonly heartRate: number;
  /** Native values preserved;common validity only flags0/65535,not inferred arrhythmia or accuracy. */
  readonly heartRateInvalid: boolean;
  readonly systemFlags: number;
  /** ER2 flag interpretations;ER1 preserves the flag byte without assuming the same bit semantics. */
  readonly rFlag: boolean | null;
  readonly signalPoor: boolean | null;
  readonly batteryState: number | null;
  readonly batteryPercent: number;
  readonly recordTimeRaw: number;
  /** ER1 source exposes duration only when status bit1 is set;ER2 exposes it unconditionally. */
  readonly recordTimeSeconds: number | null;
  readonly runStatus: number;
  readonly currentState: number;
  readonly lastState: number;
  /** ER1 low3-bit lead-on rule;ER2 source does not expose this interpretation. */
  readonly leadOn: boolean | null;
  readonly raw: Uint8Array;
}
export type ViatomEcgLive<F extends ViatomEcgFamily = ViatomEcgFamily> =
  F extends ViatomMonitorFamily
    ? ViatomMonitorLive<F>
    : {
        readonly family: F;
        readonly parameters: ViatomEcgParameters;
        readonly wave: ViatomEcgWave;
        readonly raw: Uint8Array;
      };
/** Chosen binary INFO offsets are shared with OxyII;reserved bytes are not reinterpreted as an ECG project id. Exact original bytes remain available. */
export interface ViatomEcgInfo<
  F extends ViatomEcgFamily = ViatomEcgFamily,
> extends Omit<ViatomOxy2Info, "family" | "projectId"> {
  readonly family: F;
  readonly reserved18To19: Uint8Array;
  readonly headerProfile: "lepu-info-maxlen31-serial38";
}
export interface ViatomEcgMetadata<
  F extends ViatomEcgFamily = ViatomEcgFamily,
> {
  readonly family: F;
  readonly deviceId: string;
  readonly info: ViatomEcgInfo<F>;
  readonly infoResponse: ViatomFrame;
  readonly calibration: F extends ViatomMonitorFamily
    ? null
    : ViatomEcgCalibration;
  /** Monitor header rate codes are preserved in each reading;the nominal250Hz is not substituted for a measured/negotiated clock. */
  readonly sampleRateHz: F extends ViatomMonitorFamily ? null : 125;
  readonly documentedNominalRateHz: F extends ViatomMonitorFamily ? 250 : 125;
  readonly decode?: ViatomMonitorDecodeOptions<Extract<F, ViatomMonitorFamily>>;
  readonly mode: "readonly-demand";
}
export interface ViatomEcgReading<F extends ViatomEcgFamily = ViatomEcgFamily> {
  readonly kind: "ecg-live";
  readonly source: SourceIdentity;
  readonly index: number;
  readonly data: ViatomEcgLive<F>;
  readonly frame: ViatomFrame;
  /** Final host receipt only;no sensor acquisition timestamp,continuous sample counter or packet-loss estimate is fabricated. */
  readonly clock: { readonly kind: "utc-ms"; readonly timeMs: number };
  readonly clockBasis: "host-receipt";
}
export interface ViatomEcgProfileReading<
  F extends ViatomEcgFamily = ViatomEcgFamily,
  P extends ViatomEcgMetadata<F> = ViatomEcgMetadata<F>,
> {
  readonly kind: "ecg-profile";
  readonly source: SourceIdentity;
  readonly profile: P;
}
export interface ViatomEcgFileChunk<
  F extends ViatomEcgFamily = ViatomEcgFamily,
> {
  readonly source: SourceIdentity;
  readonly family: F;
  readonly name: string;
  readonly offset: number;
  readonly total: number;
  readonly block: number;
  readonly done: boolean;
  readonly raw: ViatomFrame;
}
export interface ViatomEcgFileDownload<
  F extends ViatomEcgFamily = ViatomEcgFamily,
> {
  readonly source: SourceIdentity;
  readonly family: F;
  readonly name: string;
  /** Complete opaque native recording. No oximetry parser,EDF/header guess,report interpretation or filesystem write runs implicitly. */
  readonly bytes: Uint8Array;
  readonly declaredBytes: number;
  readonly chunks: number;
  readonly start: ViatomFrame;
  readonly end: ViatomFrame;
  readonly complete: true;
}
export interface ViatomEcgFileOptions<
  F extends ViatomEcgFamily = ViatomEcgFamily,
> extends Omit<ViatomFileOptions, "onChunk"> {
  readonly onChunk?: (chunk: ViatomEcgFileChunk<F>) => void | Promise<void>;
}
export interface ViatomEcgCloseReport {
  readonly forced: boolean;
  readonly linkClosed: boolean;
  /** Closing the data link does not stop a measurement or restore device settings. */
  readonly nativeAcquisitionStopped: false;
  readonly fileReadClosed: boolean | null;
}
interface ViatomEcgOptionsBase<F extends ViatomEcgFamily> {
  readonly family: F;
  readonly source: SourceIdentity;
  readonly expectedDeviceId: string;
  readonly expectedSerial?: string;
  /** Optional exact eight-byte branch pin,checked on every INFO. */
  readonly expectedBranch?: string;
  /** Optional exact firmware pin in displayed tuple order,checked on every INFO. */
  readonly expectedFirmware?: readonly [number, number, number, number];
  /** Exactly one granted BLE/Capacitor facade or owned host byte-link provider. No first-device scan or native runtime download. */
  readonly device?: DeviceHandle;
  readonly openLink?: (
    signal: AbortSignal,
    fail: (error?: unknown) => void,
  ) => CommandGattLink | Promise<CommandGattLink>;
  /** Default5000ms,max300000ms per native command/setup stage. */
  readonly timeoutMs?: number;
  /** Default2000ms,max30000ms,including native close/pending-work fencing. */
  readonly closeTimeoutMs?: number;
  /** Default8192,max65535 native payload bytes. */
  readonly maxPayloadBytes?: number;
  /** Default0,max1000ms between<=20-byte writes. */
  readonly writePauseMs?: number;
  readonly signal?: AbortSignal;
}
export type ViatomEcgOptions<F extends ViatomEcgFamily = ViatomEcgFamily> =
  F extends ViatomEcgFamily
    ? ViatomEcgOptionsBase<F> &
        (F extends ViatomMonitorFamily
          ? {
              /** Exact caller-reviewed modern profile pins;no marketing-name/older-layout fallback. */
              readonly expectedBranch: string;
              readonly expectedFirmware: readonly [
                number,
                number,
                number,
                number,
              ];
              /** Defaultpreserve. Waveform decoding and Lepod compression policy remain explicit. */
              readonly decode?: ViatomMonitorDecodeOptions<F>;
              readonly calibration?: never;
            }
          : {
              /** Defaultnative-counts. Rounded guide and older SDK analog ratio differ;calibrated output is opt-in. */
              readonly calibration?: ViatomEcgCalibration;
              readonly decode?: never;
            })
    : never;
interface ViatomEcgConnectionBase<F extends ViatomEcgFamily = ViatomEcgFamily> {
  /** Connect,subscribe and request INFO only;no clock sync,reset,alarm write,measurement control or realtime polling. */
  readonly ready: Promise<void>;
  readonly closed: boolean;
  metadata(): ViatomEcgMetadata<F>;
  /** One demand poll:ER1 command03/body7D;ER2/Lepod command03/empty;modern ER3 command06/empty. Native bytes/status/clock provenance remain exact. */
  read(): Promise<ViatomEcgReading<F>>;
  getInfo(): Promise<ViatomEcgInfo<F>>;
  /** Typed .data plus unedited configuration frame:00 for ER1/ER2,09 for modern ER3/Lepod. No settings write or implicit query. */
  getConfig(): Promise<ViatomEcgConfigFrame<F>>;
  /** F2 name+zero offset,F3 absolute offsets,F4 acknowledgement. Default4MiB/8192chunks/120s;hard64MiB/65536chunks/3600s. */
  readFile(
    name: string,
    options?: ViatomEcgFileOptions<F>,
  ): Promise<ViatomEcgFileDownload<F>>;
  stats(): { readonly frames: number; readonly polls: number };
  close(): Promise<ViatomEcgCloseReport>;
}
export type ViatomEcgConnection<F extends ViatomEcgFamily = ViatomEcgFamily> =
  ViatomEcgConnectionBase<F> &
    (F extends ViatomMonitorFamily
      ? {
          /** Readonly mode00,u1..4 bytes interpreted as a native unsigned integer;full frame retained. Unknown numeric modes survive. */
          getMode(): Promise<
            ViatomMonitorModeReading<Extract<F, ViatomMonitorFamily>>
          >;
        }
      : {
          /** ER1/ER2 F1 exact count/16-byte native slots. Modern monitor SDK listing is a no-op and is intentionally unavailable. */
          listFiles(): Promise<{
            readonly source: SourceIdentity;
            readonly family: F;
            readonly files: readonly ViatomFileEntry[];
            readonly raw: ViatomFrame;
          }>;
        }) &
    (F extends "er1"
      ? {
          /** One readonly09/empty demand request;typed signed flat native axis words with original header/rate byte/frame and host receipt clock. No XYZ order or calibration is assumed. */
          getAxis(): Promise<ViatomEr1AxisReading>;
        }
      : Record<never, never>);
