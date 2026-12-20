import type { ViatomBp2DecodeOptions, ViatomBp2Live } from "../bp2/types.js";
import type {
  ViatomBp2NativeOptions,
  ViatomBp2Info,
  ViatomBp2Metadata,
  ViatomBp2Reading,
  ViatomBp2StatusReading,
  ViatomBp2Connection,
} from "../bp2/native-types.js";
import type { ViatomFrame } from "../types.js";
import type {
  ViatomA5FileOptions,
  ViatomA5FileDownload,
} from "../file-transfer.js";
import type {
  ViatomBp2RecordingOptions,
  ViatomBp2StoredMetadata,
  ViatomBp2Recording,
  ViatomBp2StoredKind,
} from "../bp2/recording-types.js";
/** Explicit plaintext SDK1.3.9 BP2W branch. LP-BP2W is a different family. */
export interface ViatomBp2wDecodeOptions extends Omit<
  ViatomBp2DecodeOptions,
  "profile"
> {
  readonly profile: "bp2w-sdk139-rt";
}
/** Shared SDK doae.doag/doah realtime layout;raw words and marker semantics remain identical. */
export interface ViatomBp2wLive extends Omit<ViatomBp2Live, "profile"> {
  readonly profile: "bp2w-sdk139-rt";
}
export interface ViatomBp2wInfo extends Omit<
  ViatomBp2Info,
  "family" | "headerProfile"
> {
  readonly family: "bp2w";
  readonly headerProfile: "bp2w-sdk139-info38";
}
export interface ViatomBp2wNativeOptions extends Omit<
  ViatomBp2NativeOptions,
  "profile"
> {
  readonly profile: "bp2w-sdk139-rt";
}
export interface ViatomBp2wConfig {
  /** Full detached payload,including native date/config/reserved bytes;no fields are changed implicitly. */ readonly raw: Uint8Array;
  readonly soundFlagsRaw: number;
  readonly soundOn: boolean;
  readonly averageModeRaw: number;
  /** Documented0=single,1..4=three-read average. Unknown values remain null rather than defaulting. */ readonly averageMode:
    "single" | "average-3" | null;
  readonly averageIntervalSeconds: 30 | 60 | 90 | 120 | null;
}
export interface ViatomBp2wMetadata extends Omit<
  ViatomBp2Metadata,
  "profile" | "info"
> {
  readonly profile: "bp2w-sdk139-rt";
  readonly info: ViatomBp2wInfo;
}
export interface ViatomBp2wReading extends Omit<
  ViatomBp2Reading,
  "kind" | "data"
> {
  readonly kind: "bp2w-live";
  readonly data: ViatomBp2wLive;
}
export interface ViatomBp2wStatusReading extends Omit<
  ViatomBp2StatusReading,
  "kind"
> {
  readonly kind: "bp2w-status";
}
export interface ViatomBp2wConnection extends Omit<
  ViatomBp2Connection,
  "metadata" | "getInfo" | "read" | "getStatus" | "getConfig" | "readFile"
> {
  metadata(): ViatomBp2wMetadata;
  getInfo(): Promise<ViatomBp2wInfo>;
  read(): Promise<ViatomBp2wReading>;
  getStatus(): Promise<ViatomBp2wStatusReading>;
  /** Read command00;requires the complete audited36-byte configuration prefix,not the SDK's insufficient27-byte guard. */
  getConfig(): Promise<{
    readonly data: ViatomBp2wConfig;
    readonly frame: ViatomFrame;
  }>;
  readFile(
    name: string,
    options?: ViatomA5FileOptions<"bp2w">,
  ): Promise<ViatomA5FileDownload<"bp2w">>;
}
export interface ViatomBp2wRecordingOptions<
  K extends ViatomBp2StoredKind = ViatomBp2StoredKind,
> extends Omit<ViatomBp2RecordingOptions<K>, "profile"> {
  readonly profile: "bp2w-sdk139-stored";
}
export interface ViatomBp2wStoredMetadata<
  K extends ViatomBp2StoredKind = ViatomBp2StoredKind,
> extends Omit<ViatomBp2StoredMetadata<K>, "profile"> {
  readonly profile: "bp2w-sdk139-stored";
}
export interface ViatomBp2wRecording<
  K extends ViatomBp2StoredKind = ViatomBp2StoredKind,
> extends Omit<ViatomBp2Recording<K>, "metadata"> {
  metadata(): ViatomBp2wStoredMetadata<K>;
}
