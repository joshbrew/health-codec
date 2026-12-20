import type { SourceIdentity } from "health-codec";
import {
  brainAccessSdkSourceDevice,
  type BrainAccessSdkSelection,
  type BrainAccessSdkMetadata,
  type BrainAccessSdkChunk,
  type BrainAccessSdkVersion,
} from "health-codec/local/brainaccess/sdk";
export class BrainAccessNativeError extends Error {
  readonly code:
    | "input"
    | "metadata"
    | "sequence"
    | "format"
    | "ownership"
    | "unsupported"
    | "backend"
    | "backend-missing"
    | "backend-version"
    | "device"
    | "capacity"
    | "deadline"
    | "aborted"
    | "closed"
    | "busy";
  /** Exact nonzero native initiation/error status when the C API supplied one. */ readonly nativeStatus?: number;
  constructor(code: BrainAccessNativeError["code"], nativeStatus?: number);
}
export interface BrainAccessRuntimeOptions {
  /** Absolute host-installed Python3 path;stdlib only,no vendor Python/NumPy/MNE requirement. */ readonly pythonExecutable: string;
  /** Absolute explicitly installed bacore.dll/libbacore.so3.6.1 path. Never searched/downloaded on import. */ readonly libraryPath: string;
  /** Optional explicit trusted helper override;never accepted from remote request bodies. */ readonly bridgePath?: string;
  /** Whole pipe request deadline,default30000ms,max120000. */ readonly timeoutMs?: number;
  /** Cleanup grace,default15000ms,range501..30000;native disconnect settle is5sWindows/1sLinux. */ readonly closeTimeoutMs?: number;
  /** Callback transition/first data deadline,default5000ms,max120000;parent request deadline remains independent. */ readonly transitionTimeoutMs?: number;
  /** Idle request lease,default30000ms,range1000..60000;no hidden keepalive. */ readonly leaseMs?: number;
  readonly signal?: AbortSignal;
  readonly maxDevices?: number;
}
export interface BrainAccessRuntimeInfo {
  readonly profile: "brainaccess-c-3.6.1";
  readonly coreVersion: BrainAccessSdkVersion;
  readonly sizeTBits: 64;
  readonly byteOrder: "little";
  readonly platform: "win32" | "linux";
  readonly vendorPythonImported: false;
  readonly symbols: readonly string[];
  readonly structSizes: Readonly<{
    Version: 3;
    DeviceInfo: 24;
    Battery: 3;
    ChargingSettings: 2;
    BleDevice: 16;
    Annotation: 16;
    CoreConfig: 432;
  }>;
}
export interface BrainAccessNativeText {
  /** Original bounded native bytes;fixed200-byte config fields retain NUL/padding. */ readonly bytes: Uint8Array;
  readonly text: string | null;
  readonly encodingValid: boolean;
}
export interface BrainAccessCoreConfig {
  readonly logBufferSize: bigint;
  readonly logPath: BrainAccessNativeText;
  readonly logLevel: number;
  readonly appendLogs: boolean;
  readonly timestampsEnabled: boolean;
  readonly autoflush: boolean;
  readonly threadIdsEnabled: boolean;
  readonly chunkSize: bigint;
  readonly enableLogs: boolean;
  readonly updatePath: BrainAccessNativeText;
  readonly adapterIndex: number;
}
export type BrainAccessControl =
  "annotate" | "clearAnnotations" | "charging" | "stream";
export interface BrainAccessChannelPlan {
  readonly channelId: number;
  readonly label: string;
  /** Default true. Disabled rows must be absent from the observed map. */ readonly enabled?: boolean;
  /** Native gain multiplier for an observed measurement channel;no units conversion. */ readonly gain?:
    1 | 2 | 4 | 6 | 8 | 12;
  /** One enabled measurement channel may be selected as bias. C3.6.1 has no polarity argument. */ readonly bias?: true;
}
export interface BrainAccessCoreConfigPatch {
  /** 1..16MiB. Unspecified fields retain the current native configuration. */ readonly logBufferSize?: number;
  /** Explicit absolute UTF8 path,at most199bytes. Applying config may create/truncate native logs per appendLogs. */ readonly logPath?: string;
  /** 0verbose,1debug,2info,3warning,4error per C header constants. */ readonly logLevel?:
    0 | 1 | 2 | 3 | 4;
  readonly appendLogs?: boolean;
  readonly timestampsEnabled?: boolean;
  readonly autoflush?: boolean;
  readonly threadIdsEnabled?: boolean;
  /** 1..100. Fixed for this session. */ readonly chunkSize?: number;
  readonly enableLogs?: boolean;
  readonly adapterIndex?: number;
}
export interface BrainAccessNativeOptions<
  C extends readonly BrainAccessControl[] = readonly BrainAccessControl[],
> extends BrainAccessRuntimeOptions {
  readonly source: Readonly<SourceIdentity>;
  /** Exact ASCII broadcast name;connect is by name,then serial is verified before configuration/acquisition. */ readonly deviceName: string;
  /** Mandatory exact native serial,including small values as bigint;not authenticated wearer identity. */ readonly expectedSerial: bigint;
  /** Explicit channel enable plan and labels. Additional active native rows are retained;an unresolved row map fails closed. */
  readonly channels: readonly BrainAccessChannelPlan[];
  /** Explicit live control grants. Literal tuples expose exactly their granted methods. Default none. Remote mapping/allowlisting is separate. */ readonly controls?: C;
  /** Applied/read back after init,before manager creation. Layout/rate/core changes require a fresh session. No firmware update path setter. */ readonly coreConfig?: BrainAccessCoreConfigPatch;
  /** Default off. Excitation requires one explicit bias channel;raw profile access only,no computed impedance or voltage EEG getters. */ readonly impedanceMode?:
    "off" | "hz7_8" | "hz31_2" | "sampleRateDiv4";
  /** Explicit startup rate,default250. Native model rejection is preserved;no rate fallback. */ readonly sampleRateHz?: BrainAccessSdkMetadata["sampleRateHz"];
  /** Default256,max8192;no overwrite. */ readonly maxBufferedChunks?: number;
  /** Raw callback queue accounting,default8MiB,max64MiB. Not a native driver heap bound. */ readonly maxBufferedBytes?: number;
  /** One callback's raw array bytes,default1MiB,max4MiB. */ readonly maxChunkBytes?: number;
  readonly maxSamples?: number;
  readonly maxValues?: number;
  /** Optional absolute read-only log path grant;must match the native config's current log path. No path may be supplied to readLog(). */ readonly logPath?: string;
}
export interface BrainAccessNativeQueue {
  readonly queuedChunks: number;
  readonly queuedBytes: number;
  readonly peakQueuedChunks: number;
  readonly peakQueuedBytes: number;
  readonly admittedChunks: number;
  readonly deliveredChunks: number;
  readonly discardedChunks: number;
  readonly batteryUpdates: number;
  readonly failure: string | null;
}
export interface BrainAccessBatteryUpdate {
  /** Original uint8 cache value;0 can mean not yet reported. Not silently clamped into a fresh percentage. */ readonly level: number;
  readonly isChargerConnected: boolean;
  readonly isCharging: boolean;
  readonly receivedTimeNs: bigint;
}
export interface BrainAccessNativeBattery {
  readonly level: number;
  readonly isChargerConnected: boolean;
  readonly isCharging: boolean;
  readonly updatesObserved: number;
  readonly lastUpdate: BrainAccessBatteryUpdate | null;
  readonly freshness: "callback-observed" | "cached-before-any-update";
}
export interface BrainAccessNativeStatus {
  readonly source: Readonly<SourceIdentity>;
  readonly connected: boolean;
  readonly streaming: boolean;
  readonly deviceInfo: BrainAccessSdkMetadata["deviceInfo"];
  readonly queue: BrainAccessNativeQueue;
  /** Host monotonic receipt,not UTC/capture time. */ readonly receivedTimeNs: bigint;
}
export interface BrainAccessAnnotationPage {
  readonly source: Readonly<SourceIdentity>;
  readonly total: number;
  readonly offset: number;
  readonly nextOffset: number;
  readonly records: readonly {
    readonly sampleNumber: bigint;
    readonly annotation: BrainAccessNativeText;
  }[];
  readonly clock: "device-sample-number-no-utc";
}
export interface BrainAccessLogPage {
  readonly exists: boolean;
  readonly offset: number;
  readonly nextOffset: number;
  readonly bytes: Uint8Array;
  readonly sizeAtRead: bigint;
  readonly modifiedTimeNs: bigint | null;
  readonly eof: boolean;
}
export interface BrainAccessNativeClose {
  readonly forced: boolean;
  readonly processExited: boolean;
  readonly nativeStreamStopped: boolean;
  /** SDK stream stop/disconnect does not establish standalone device recording state. */ readonly deviceRecordingStopped: false;
  readonly disconnected?: boolean;
  readonly managerFreed?: boolean;
  readonly coreCloseCompleted?: boolean;
  /** Exact C3.6.1 shutdown status;null if not invoked. Zero required for clean close. */ readonly coreCloseStatus?:
    number | null;
  readonly quarantined: boolean;
  readonly discardedChunks?: number;
  readonly queue?: BrainAccessNativeQueue;
  readonly failure?: { readonly code: string; readonly nativeStatus?: number };
}
export interface BrainAccessChargingSettings {
  readonly enabledOnWhileCharging: boolean;
  /** Original uint8 minutes,including zero;no undocumented timeout semantics inferred. */ readonly sleepTimeoutMinutes: number;
}
export interface BrainAccessStreamReceipt {
  readonly changed: boolean;
  readonly paused: boolean;
  readonly streaming: boolean;
  /** Host resume count,not a device sample epoch or native loss estimate. */ readonly episode: number;
  readonly discardedChunks: number;
  readonly deviceRecordingStopped: false;
}
interface BrainAccessNativeSessionBase {
  readonly source: Readonly<SourceIdentity>;
  readonly ready: Promise<{
    readonly metadata: Readonly<BrainAccessSdkMetadata>;
  }>;
  readonly closed: boolean;
  readonly lastFailure: BrainAccessNativeError | undefined;
  /** Next original callback chunk,or null when empty. Native pointers were copied before callback return;all original row dtypes/clocks remain. */
  read(): Promise<BrainAccessSdkChunk | null>;
  metadata(): Readonly<BrainAccessSdkMetadata>;
  runtime(): BrainAccessRuntimeInfo;
  /** Requested immutable startup plan,not per-channel native readback. Pause/resume reapplies this same plan. */
  getCapturePlan(): {
    readonly channels: readonly BrainAccessChannelPlan[];
    readonly sampleRateHz: BrainAccessSdkMetadata["sampleRateHz"];
    readonly impedanceMode: NonNullable<
      BrainAccessNativeOptions["impedanceMode"]
    >;
    readonly verification: "requested-plan-only";
  };
  /** Read native charging settings without a write grant. */ getChargingSettings(): Promise<BrainAccessChargingSettings>;
  /** Query connected/streaming/identity and bounded callback queue;identity drift fails closed. */ getStatus(): Promise<BrainAccessNativeStatus>;
  /** Cached native values plus separately observed battery callback provenance;does not request a fresh radio report. */ getBattery(): Promise<BrainAccessNativeBattery>;
  /** Copy native core/log configuration;does not change configuration or open a log/firmware file. */ getCoreConfig(): Promise<BrainAccessCoreConfig>;
  /** Bounded native annotation page,up to256records/1024bytes each;sample counters stay bigint. No annotations are cleared. */
  getAnnotations(options?: {
    readonly offset?: number;
    readonly limit?: number;
  }): Promise<BrainAccessAnnotationPage>;
  /** Read raw bytes only from the registration's logPath grant;default64KiB,max1MiB/page. Throws unsupported if no path was granted. */
  readLog(options?: {
    readonly offset?: number;
    readonly maxBytes?: number;
  }): Promise<BrainAccessLogPage>;
  stats(): Readonly<{
    pending: boolean;
    stderrBytes: number;
    processExited: boolean;
    receiveBufferBytes: number;
    pendingOperations: number;
    maxPendingOperations: 16;
  }>;
  close(): Promise<BrainAccessNativeClose>;
}
type Granted<
  C extends readonly BrainAccessControl[],
  K extends BrainAccessControl,
  T,
> = number extends C["length"] ? Partial<T> : K extends C[number] ? T : {};
export type BrainAccessNativeSession<
  C extends readonly BrainAccessControl[] = readonly [],
> = BrainAccessNativeSessionBase &
  Granted<
    C,
    "annotate",
    {
      /** Add1..1024printable ASCII bytes to the native sample-indexed annotation log. Native status0 means accepted,not durable persistence. */
      annotate(
        text: string,
      ): Promise<{
        readonly nativeStatus: 0;
        readonly accepted: true;
        readonly clock: "device-sample-number-no-utc";
      }>;
    }
  > &
  Granted<
    C,
    "clearAnnotations",
    {
      /** Explicit destructive native clear. C void return cannot establish a verified empty log. */
      clearAnnotations(): Promise<{
        readonly invocationCompleted: true;
        readonly clearedVerified: false;
      }>;
    }
  > &
  Granted<
    C,
    "charging",
    {
      /** Native bool acceptance plus actual readback;matchesRequested does not establish physical charging behavior. */
      setChargingSettings(
        settings: BrainAccessChargingSettings,
      ): Promise<{
        readonly accepted: true;
        readonly readback: BrainAccessChargingSettings;
        readonly matchesRequested: boolean;
      }>;
    }
  > &
  Granted<
    C,
    "stream",
    {
      /** Await stop callback/state,discard and report queued chunks. Idempotent;does not stop standalone recording. */ pause(): Promise<BrainAccessStreamReceipt>;
      /** Reapply fixed plan,await start+first data,recheck row/type/rate map before releasing data. No reconnect or automatic retry. */ resume(): Promise<BrainAccessStreamReceipt>;
    }
  >;
/** Explicit version/ABI/symbol inspection without core initialization,scan or manager creation. */
export function inspectBrainAccessRuntime(
  options: BrainAccessRuntimeOptions,
): Promise<BrainAccessRuntimeInfo>;
/** Connect only to inspect a selected device's original serial/features,then disconnect. Does not configure channels or start acquisition. */
export function inspectBrainAccessDevice(
  options: BrainAccessRuntimeOptions & { readonly deviceName: string },
): Promise<{
  readonly runtime: BrainAccessRuntimeInfo;
  readonly deviceName: string;
  readonly deviceInfo: BrainAccessSdkMetadata["deviceInfo"];
  readonly features: BrainAccessSdkMetadata["features"];
  readonly coreConfig: BrainAccessCoreConfig;
  readonly close: BrainAccessNativeClose;
}>;
/** Explicit SDK scan in an isolated process;native strings retain bytes and invalid encodings. */
export function discoverBrainAccessSdk(
  options: BrainAccessRuntimeOptions,
): Promise<{
  readonly runtime: BrainAccessRuntimeInfo;
  readonly coreConfig: BrainAccessCoreConfig;
  readonly devices: readonly {
    readonly name: BrainAccessNativeText;
    readonly macAddress: BrainAccessNativeText;
  }[];
  readonly close: BrainAccessNativeClose;
}>;
/** Create an explicitly selected native source;ready waits for connect/config/start callbacks and the first copied data. */
export function createBrainAccessSdk<
  const C extends readonly BrainAccessControl[] = readonly [],
>(options: BrainAccessNativeOptions<C>): BrainAccessNativeSession<C>;
/** Inert common registration. Starting owns one native helper;native methods remain typed at board.api.connection(). */
export function brainAccessSdkDevice<
  const S extends BrainAccessSdkSelection,
  const C extends readonly BrainAccessControl[] = readonly [],
>(
  selection: S,
  options: Omit<BrainAccessNativeOptions<C>, "signal">,
): ReturnType<
  typeof brainAccessSdkSourceDevice<S, BrainAccessNativeSession<C>>
>;
