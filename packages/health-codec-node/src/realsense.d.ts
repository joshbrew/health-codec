import type { SourceIdentity } from "health-codec";
import type {
  RealSenseSelection,
  RealSenseConnection,
  RealSenseError,
  RealSenseEnum,
  realSenseSourceDevice,
} from "health-codec/local/realsense";
export { RealSenseError } from "health-codec/local/realsense";
export interface RealSenseRuntime {
  /** Absolute standard-GIL CPython3.11–3.14 interpreter with host-installed pyrealsense2==2.59.1.11053 and matching driver/runtime. No SDK/runtime/NumPy installed or loaded by import. */
  readonly pythonExecutable: string;
  /** Optional absolute trusted-host helper override;never remote setup. */ readonly bridgePath?: string;
  readonly timeoutMs?: number;
  readonly closeTimeoutMs?: number;
  readonly leaseMs?: number;
  readonly signal?: AbortSignal;
}
export interface RealSenseOptions<
  S extends readonly RealSenseSelection[] = readonly RealSenseSelection[],
> extends RealSenseRuntime {
  readonly source: SourceIdentity;
  readonly serial: string;
  /** Exact sensor/index/format/resolution/fps fingerprints. Use inspectRealSense pages;no wildcard,fallback or implicit alignment/synchronization. */
  readonly streams: S;
  /** Opt-in native frame_metadata_value ids,default[],max64. Unsupported fields are explicit supported:false/value:null. */ readonly metadata?: readonly number[];
  /** Aggregate admitted callback records,default128/hard8192. Overflow fails closed,never overwrites silently. */ readonly maxBufferedRecords?: number;
  /** Aggregate estimated retained bytes,default16MiB/hard128MiB;not total SDK/process heap. */ readonly maxBufferedBytes?: number;
  /** Default8MiB/hard32MiB per raw frame;larger video profiles require explicit limits. */ readonly maxFrameBytes?: number;
  /** Default16/hard32 records per demanded IPC batch. */ readonly batchRecords?: number;
  /** Default4MiB/hard32MiB batch target. One admitted larger frame is allowed alone. */ readonly batchBytes?: number;
  /** Default[]: exact native option IDs allowed to write on selected/opened sensors. No automatic restore. */
  readonly writableOptions?: readonly {
    readonly sensorIndex: number;
    readonly optionId: number;
  }[];
  /** Starts with owned streams. File publication waits for clean helper exit. Mutually exclusive with playback. */ readonly recording?: RealSenseRecordingOptions;
  /** Initially paused;explicitly call playbackResume. Mutually exclusive with recording and writableOptions. */ readonly playback?: RealSensePlaybackOptions;
}
export interface RealSensePlaybackOptions {
  /** Absolute existing local SDK recording path. Host must keep the file immutable for this session. */ readonly path: string;
  /** Defaultfalse. Real-time SDK playback may drop frames;non-real-time still fails closed on queue capacity. */ readonly realTime?: boolean;
  /** Initial integer microsecond seek before sensor open,default0. Reopen at another startUs for a fresh cursor;no mixed old/new frames. */ readonly startUs?: number;
}
export interface RealSenseRecordingOptions {
  /** Absolute existing host-controlled directory,not remote setup. */ readonly directory: string;
  /** ASCII basename ending .bag for ros1-bag or .db3 for ros2-db3;never replaces an existing target. */ readonly fileName: string;
  /** SDK build chooses actual writer format. Post-exit magic check rejects a mismatched build/container,retaining recovery data. */ readonly container:
    "ros1-bag" | "ros2-db3";
  /** Explicit SDK compression,defaultfalse to avoid implicit CPU cost. */ readonly compression?: boolean;
  /** Post-exit admission limit,default64GiB/hard1TiB;not a live disk quota or SDK memory bound. */ readonly maxBytes?: number;
}
export type RealSenseRecordingResult =
  | Readonly<{
      status: "published";
      path: string;
      container: "ros1-bag" | "ros2-db3";
      bytes: number;
      sha256: string;
      /** False leaves redundant private staging data for host cleanup. */ stagingRemoved: boolean;
    }>
  | Readonly<{
      status: "unpublished";
      stagingPath: string;
      /** Contains original SDK artifacts,including files the SDK may rename on failure. */ stagingDirectory: string;
      reason: "unclean-close" | "capacity" | "format" | "ownership" | "backend";
    }>;
export interface RealSenseOption {
  readonly sensorIndex: number;
  readonly option: RealSenseEnum;
  readonly readOnly: boolean;
  /** Original scalar SDK value,including nonfinite/signed-zero readings. No guessed units. */ readonly value: number;
  readonly description: string;
  readonly valueDescription: string | null;
  readonly range: Readonly<{
    min: number;
    max: number;
    step: number;
    default: number;
  }>;
}
export interface RealSensePlaybackStatus {
  /** Original status ID/name;stopped alone is not verified EOF or a fault classification. */ readonly status: RealSenseEnum;
  /** Exact native unsigned64 position,nanoseconds. */ readonly positionNs:
    number | bigint;
  /** Binding exposes chrono duration via timedelta,microseconds;sub-microsecond precision unavailable. */ readonly durationUs: number;
  readonly realTime: boolean;
}
export interface RealSenseCloseResult {
  readonly forced: boolean;
  readonly processExited: boolean;
  /** Actual helper process exit;null when no exit code is available. Nonzero or signaled exit is forced even after a close acknowledgment. */ readonly exitCode:
    number | null;
  readonly signal: string | null;
  readonly sensorsStopped: boolean;
  readonly sensorsClosed: boolean;
  readonly callbacksReleased: boolean;
  readonly recording?: RealSenseRecordingResult;
  readonly failure?: {
    readonly code: RealSenseError["code"];
    readonly nativeNotification?: import("health-codec/local/realsense").RealSenseNotification;
  };
}
export interface RealSenseSession extends RealSenseConnection {
  /** Finite native scalar option page,SDK order. Only selected/opened sensors;composite options are a separate unsupported contract. */
  listOptions(page: {
    readonly sensorIndex: number;
    readonly offset: number;
    readonly limit: number;
  }): Promise<
    Readonly<{
      sensorIndex: number;
      offset: number;
      total: number;
      options: readonly RealSenseEnum[];
    }>
  >;
  getOption(selection: {
    readonly sensorIndex: number;
    readonly optionId: number;
  }): Promise<RealSenseOption>;
  /** One allowlisted write and native readback. SDK remains authoritative for step/model/mode/dependencies. No rollback,retry or automatic restore. A native failure closes the session with uncertain applied state. */
  setOption(selection: {
    readonly sensorIndex: number;
    readonly optionId: number;
    readonly value: number;
  }): Promise<RealSenseOption>;
  playbackStatus(): Promise<RealSensePlaybackStatus>;
  /** Pauses SDK reading;already admitted records remain readable. */ playbackPause(): Promise<RealSensePlaybackStatus>;
  playbackResume(): Promise<RealSensePlaybackStatus>;
  /** Pauses file recording without stopping live streams. Native acknowledgment,no invented saved-frame count. */ recordingPause(): Promise<
    Readonly<{ paused: boolean }>
  >;
  recordingResume(): Promise<Readonly<{ paused: boolean }>>;
  readonly ready: Promise<void>;
  readonly lastFailure: RealSenseError | undefined;
  stats(): Readonly<{
    pending: boolean;
    stderrBytes: number;
    processExited: boolean;
    receiveBufferBytes: number;
    records: number;
  }>;
  /** Await explicitly,including after a failed ready. A clean SDK close plus zero-code process exit admits recording publication;forced/failed closure retains unpublished staging. Hashing is incremental after exit and outside the SDK deadline. */
  close(): Promise<RealSenseCloseResult>;
}
export function createRealSense<const S extends readonly RealSenseSelection[]>(
  options: RealSenseOptions<S>,
): RealSenseSession;
export function realSenseDevice<const S extends readonly RealSenseSelection[]>(
  options: Omit<RealSenseOptions<S>, "signal">,
): ReturnType<typeof realSenseSourceDevice<S, RealSenseSession>>;
export function findRealSenseDevices(options: RealSenseRuntime): Promise<{
  readonly sdkVersion: "2.59.1.11053";
  readonly devices: readonly Readonly<Record<string, string>>[];
  readonly close: RealSenseCloseResult;
}>;
export interface RealSenseInspection {
  readonly acquisition: "live" | "playback";
  readonly sdkVersion: "2.59.1.11053";
  readonly serial: string;
  readonly deviceInfo: Readonly<Record<string, string>>;
  readonly sensorCount: number;
  readonly sensorIndex: number;
  readonly offset: number;
  readonly total: number;
  readonly profiles: readonly {
    readonly uniqueId: number;
    readonly nativeStream: RealSenseEnum;
    readonly nativeFormat: RealSenseEnum;
    readonly index: number;
    readonly fps: number;
    readonly selection: RealSenseSelection | null;
  }[];
  readonly close: RealSenseCloseResult;
}
export function inspectRealSense(
  options: RealSenseRuntime & {
    readonly serial: string;
    readonly sensorIndex?: number;
    readonly offset?: number;
    readonly limit?: number;
    readonly playback?: RealSensePlaybackOptions;
  },
): Promise<RealSenseInspection>;
