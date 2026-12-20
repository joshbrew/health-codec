import type {
  ViatomCheckmeLeNativeOptions,
  ViatomCheckmeLeInfo,
  ViatomCheckmeLeInfoPins,
  ViatomCheckmeLeDownloadOptions,
  ViatomCheckmeLeDownload,
  ViatomCheckmeLeNativeConnection,
  ViatomCheckmeLeNativeMetadata,
} from "../checkme-le/native-types.js";
import type {
  ViatomPulsebitModel,
  ViatomPulsebitIndexRecord,
  ViatomPulsebitIndexMetadata,
  ViatomPulsebitRecordingOptions,
  ViatomPulsebitRecordingMetadata,
  viatomPulsebitModels,
} from "./types.js";
export interface ViatomPulsebitInfoPins extends ViatomCheckmeLeInfoPins {
  readonly BranchCode: string;
}
export interface ViatomPulsebitInfo extends ViatomCheckmeLeInfo {
  readonly BranchCode: string;
}
/** Selected AA/55 classic03/04/05/14 contract with independently known stable INFO pins. No model/firmware/radio fallback. */
export interface ViatomPulsebitNativeOptions<
  N extends ViatomPulsebitModel = ViatomPulsebitModel,
> extends Omit<ViatomCheckmeLeNativeOptions, "profile" | "expectedInfo"> {
  readonly profile: "pulsebit-classic-sdk139";
  readonly model: N;
  readonly expectedInfo: ViatomPulsebitInfoPins;
}
export interface ViatomPulsebitNativeMetadata<
  N extends ViatomPulsebitModel = ViatomPulsebitModel,
> extends Omit<ViatomCheckmeLeNativeMetadata, "profile" | "info"> {
  readonly profile: "pulsebit-classic-sdk139";
  readonly model: N;
  readonly sdkModelId: (typeof viatomPulsebitModels)[N]["sdkModelId"];
  readonly info: ViatomPulsebitInfo;
  readonly identity: "selected-link-and-pinned-native-info";
}
export interface ViatomPulsebitListOptions extends ViatomCheckmeLeDownloadOptions {
  /** Default4096,hard100000 complete index rows. Bound is forwarded to download before allocation. */
  readonly maxRecords?: number;
}
export interface ViatomPulsebitNativeConnection<
  N extends ViatomPulsebitModel = ViatomPulsebitModel,
> extends Omit<
  ViatomCheckmeLeNativeConnection,
  "readLog" | "metadata" | "getInfo"
> {
  metadata(): ViatomPulsebitNativeMetadata<N>;
  getInfo(): Promise<ViatomPulsebitInfo>;
  /** Downloads1dlc.dat using03/04/05,then strict17-byte index rows. No07/08/09 request or app-user prefix. */
  listFiles(options?: ViatomPulsebitListOptions): Promise<
    ViatomCheckmeLeDownload & {
      readonly metadata: ViatomPulsebitIndexMetadata<N>;
      readonly files: readonly ViatomPulsebitIndexRecord[];
    }
  >;
  /** Explicit known-name download plus existing strict44-byte body validation. Bytes remain complete;waveform decoding is demand-driven in the separate reader. */
  readRecording(
    name: string,
    options?: ViatomCheckmeLeDownloadOptions & {
      readonly recording?: Omit<
        ViatomPulsebitRecordingOptions<N>,
        "model" | "profile"
      >;
    },
  ): Promise<
    ViatomCheckmeLeDownload & {
      readonly metadata: ViatomPulsebitRecordingMetadata<N>;
    }
  >;
}
export type ViatomPulsebitDownloadOptions = ViatomCheckmeLeDownloadOptions;
export type ViatomPulsebitDownload = ViatomCheckmeLeDownload;
