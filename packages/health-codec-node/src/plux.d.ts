import type { SourceIdentity } from "health-codec";
import type {
  HealthEvent,
  HealthEventBatch,
  HealthOperationContext,
} from "health-codec/api";
import type { PullDeviceDefinition } from "health-codec/api/local";
export class PluxError extends Error {
  readonly code:
    | "input"
    | "schema"
    | "capacity"
    | "busy"
    | "closed"
    | "aborted"
    | "deadline"
    | "backend"
    | "backend-missing"
    | "backend-version"
    | "overflow"
    | "disconnected"
    | "ownership"
    | "unsupported";
  constructor(code: PluxError["code"]);
}
export type PluxNativeValue =
  | null
  | boolean
  | number
  | bigint
  | string
  | Uint8Array
  | readonly PluxNativeValue[]
  | ReadonlyMap<PluxNativeValue, PluxNativeValue>
  | { readonly [key: string]: PluxNativeValue };
/** Native calendar fields,not UTC. SDK naive datetime has utcOffsetSeconds:null. */
export interface PluxDateTime {
  readonly year: number;
  readonly month: number;
  readonly day: number;
  readonly hour: number;
  readonly minute: number;
  readonly second: number;
  readonly microsecond: number;
  readonly fold: 0 | 1;
  readonly utcOffsetSeconds: number | null;
}
export interface PluxProperties {
  readonly description: string;
  readonly path: string;
  readonly uid: string;
  /** Encoded major/minor bytes,not dotted version text. */ readonly fwVersion: number;
  readonly hwVersion?: number;
  readonly productID: number;
  /** Only MemoryDev;native kBytes. */ readonly memorySize?: number;
  readonly [key: string]: PluxNativeValue | undefined;
}
export interface PluxSensor {
  readonly nativeType: "Sensor";
  readonly clas: number;
  readonly color: number;
  readonly type: number;
  readonly serialNum: number | bigint;
  readonly uid?: string;
  readonly hwVersion?: number;
  readonly productionTime?: PluxDateTime;
  readonly characteristics?: PluxNativeValue;
  readonly measurCalib?: PluxNativeValue;
  readonly [key: string]: unknown;
}
/** Source order is native tuple order;within a source,selected channel bits are ascending. Analog ports1–8 use channel0;port9 RED/IR and model-specific ports remain explicit. */
export interface PluxSource {
  readonly port: number;
  /** Native base-frequency divisor,default1;1–65535. */ readonly freqDivisor?: number;
  /** Default16. Values stay unsigned ADC counts. */ readonly nBits?: 8 | 16;
  /** Default1;8-bit mask. Analog ports require1;model/firmware supports the chosen digital/internal port. */ readonly chMask?: number;
}
export interface PluxAcquisition {
  /** Finite positive rate<=100000Hz;fractional rates preserved. SDK/model validates actual support;adapter bounds are not capability claims. */ readonly baseFreq: number;
  readonly sources: readonly PluxSource[];
}
export interface PluxColumn {
  readonly index: number;
  readonly port: number;
  readonly channel: number;
  readonly freqDivisor: number;
  readonly nBits: 8 | 16;
  /** Requested nominal rate;not measured timing. */ readonly sampleRateHz: number;
  readonly unit: "adc-count";
}
export interface PluxNormalizedAcquisition {
  readonly baseFreq: number;
  readonly sources: readonly Required<PluxSource>[];
  readonly columns: readonly PluxColumn[];
}
export interface PluxClock {
  readonly nativeType: "Clock";
  readonly source: number;
  readonly value: number | bigint | string | PluxDateTime;
}
export type PluxKnownSdkEvent =
  | {
      readonly nativeType: "DigInUpdate";
      readonly channel: number;
      readonly state: boolean;
      readonly timestamp: PluxClock;
    }
  | { readonly nativeType: "Disconnect"; readonly reason: number }
  | { readonly nativeType: "Sync"; readonly timestamps: readonly PluxClock[] }
  | {
      readonly nativeType: "SchedChange";
      readonly action: number;
      readonly schedStartTime: PluxDateTime | number;
    }
  | {
      readonly nativeType: "SensorTrack";
      readonly port: number;
      readonly connect: boolean;
      readonly idChanged: boolean;
    }
  | {
      readonly nativeType: "CalibrationData" | "FrameData";
      readonly data: PluxNativeValue;
    }
  | { readonly nativeType: "DeviceState"; readonly state: PluxNativeValue };
/** First narrow recognized,then nativeType for the audited SDK event fields. Unknown future events remain available without an invented schema. */
export type PluxSdkEvent =
  | (PluxKnownSdkEvent & { readonly recognized: true })
  | {
      readonly recognized: false;
      readonly nativeType: string;
      readonly [key: string]: unknown;
    };
export interface PluxSchedule {
  readonly nativeType: "Schedule" | "ScheduleEx";
  readonly startTime: PluxDateTime | number;
  readonly duration: number;
  readonly baseFreq: number;
  readonly sources: readonly Required<PluxSource>[];
  readonly nSessions: number;
  readonly repeatPeriod: number;
  readonly text: string;
  readonly running?: boolean;
  readonly [key: string]: unknown;
}
export interface PluxStoredSession {
  readonly nativeType: "Session";
  readonly startTime: PluxDateTime;
  readonly schedStartTime: PluxDateTime;
  readonly nFrames: number | bigint;
  readonly baseFreq: number;
  readonly sources: readonly PluxSessionSource[];
  readonly text: string;
  readonly properties: PluxNativeValue;
  readonly [key: string]: unknown;
}
export interface PluxSessionSource extends Required<PluxSource> {
  readonly nativeType: "SessionSource";
  readonly properties: PluxNativeValue;
  readonly sensor: PluxSensor;
  readonly [key: string]: unknown;
}
export interface PluxNodeOptions {
  /** Absolute existing Python>=3.10 executable. No interpreter search/install. */ readonly pythonPath: string;
  /** Absolute exact plux.pyd/plux.so or explicitly trusted host shim. ABI/platform/companion DLLs supplied by host;loaded only in owned process. */ readonly modulePath: string;
  /** Exact selected native path:MAC/BTH/BLE,COMn,/dev/... or USB[n]. No discovery. BLE path support is SDK/platform-specific. */ readonly path: string;
  readonly deviceClass?: "SignalsDev" | "MemoryDev";
  /** Default1.10 matches the audited current Win64_313 module;explicit other versions remain host compatibility responsibility. */ readonly expectedSdkVersion?: string;
  /** Optional native identity/version consistency guard before starting. Not cryptographic patient/device authentication. */ readonly expected?: {
    readonly uid?: string;
    readonly productID?: number;
    readonly fwVersion?: number;
    readonly hwVersion?: number;
  };
  /** Whole connect/per-request budget,default15s;1–300000ms. Deadline/abort ends owned process. */ readonly timeoutMs?: number;
  /** Bounded stop/close/process-exit budget,default2s;10–30000ms. Forced/unsettled closes quarantine the process-local selected path. */ readonly closeTimeoutMs?: number;
  /** Preallocated native callback ring,default8192;1–65536 frames. Overflow is explicit;no overwrite. At most64 values per frame. */ readonly maxBufferedFrames?: number;
  /** Separate native event queue,default256;1–4096. */ readonly maxBufferedEvents?: number;
  /** Existing canonical health wire per reply,default8MiB;4KiB–32MiB. Does not cap allocations inside the vendor SDK. */ readonly maxWireBytes?: number;
  /** SDK receive timeout allows serialized controls during quiet acquisition. Default250ms;10–1000ms. No SDK loop/timer while stopped. */ readonly receiveTimeoutMs?: number;
  readonly signal?: AbortSignal;
}
export interface PluxCloseReport {
  readonly forced: boolean;
  readonly processExited: boolean;
  /** SDK stop call returned,not independent physical confirmation. */ readonly stopReturned: boolean;
  readonly closeReturned: boolean;
  /** close() itself never issues stopSessionAcq;its separate receipt is available when explicitly called. No independent recording-stop proof is inferred. */ readonly internalRecordingStopped: false;
  /** Observed SDK replaySession call returned;false if not started or cleanup uncertain. */ readonly replayReturned: boolean;
  readonly replayCancelled: boolean;
}
export interface PluxReplayInfo {
  /** Exact selected native calendar,not assigned UTC. */ readonly startTime: PluxDateTime;
  readonly initialFrame: bigint;
  /** SDK replay returned naturally or cancellation completed;check cancelled separately. */ readonly ended: boolean;
  readonly cancelled: boolean;
}
export interface PluxReplayState {
  /** Fresh native header selected by startTime and checked against source/rate/frame-count expectations. */ readonly session: PluxStoredSession;
  readonly initialFrame: bigint;
  readonly ended: boolean;
  readonly cancelled: boolean;
}
export interface PluxBatchData {
  /** Complete row-major native callback tuples,including held lower-rate values. Original radio bytes are not exposed by this SDK. */ readonly samples: Uint16Array;
  readonly sequences: BigUint64Array;
  readonly frameCount: number;
  readonly channelCount: number;
  readonly events: readonly PluxSdkEvent[];
  readonly acquisition: PluxNormalizedAcquisition | undefined;
  readonly epoch: number;
  readonly active: boolean;
  readonly bufferedFrames: number;
  readonly totalReceivedFrames: number | bigint;
  /** Native sequence evidence;no guessed wrap/reset extension,fill or counter-derived UTC. */ readonly discontinuities: readonly {
    readonly index: number;
    readonly previous: bigint;
    readonly current: bigint;
    readonly kind: "forward-gap" | "non-increasing";
  }[];
  /** Host batch reply receipt,not per-sample capture time. */ readonly receivedTimeMs: number;
}
export interface PluxLiveBatch extends PluxBatchData {
  readonly clock: "native-frame-sequence-no-utc";
  readonly replay?: never;
  readonly liveEvents?: never;
}
export interface PluxReplayBatch extends PluxBatchData {
  readonly clock: "stored-session-frame-sequence-no-utc";
  readonly replay: PluxReplayInfo;
  /** Real-time notices dispatched during the download. Separate from historical events in events. */ readonly liveEvents: readonly PluxSdkEvent[];
}
export type PluxBatch = PluxLiveBatch | PluxReplayBatch;
export interface PluxScheduleInput {
  /** Exactly1 means the documented digital-input trigger;otherwise an explicit zone-free native calendar. No implicit host time. */ readonly startTime:
    1 | PluxDateTime;
  /** Seconds,default0=unlimited. UInt32 wrapper bound;SDK/model validates. */ readonly duration?: number;
  readonly baseFreq: number;
  readonly sources: readonly PluxSource[];
  /** SDK1.10 canonical field;only the verified single-session default is exposed for writes. */ readonly nSessions?: 1;
  readonly repeatPeriod?: 0;
  /** Default empty;at most70 Unicode codepoints,no NUL or unpaired surrogate. Native firmware encoding/limits still apply. */ readonly text?: string;
}
export interface PluxControlRequests {
  readonly setDOut: { readonly state: boolean };
  readonly setTime: PluxDateTime;
  readonly addSchedule: PluxSchedule;
  readonly deleteSchedule: 1 | PluxDateTime;
  readonly deleteAllSchedules: null;
  readonly deleteAllSessions: null;
  readonly stopSessionAcq: null;
  readonly reset: null;
}
export interface PluxControlReceipt<
  K extends keyof PluxControlRequests = keyof PluxControlRequests,
> {
  readonly operation: K;
  /** Native call returned,not physical/readback/atomic-persistence verification. Cancellation never rolls back a write. */ readonly sdkReturned: true;
  readonly request: PluxControlRequests[K];
  readonly nativeResult: PluxNativeValue;
}
export interface PluxControls {
  /** Explicit SDK digital output. Serialized during live acquisition;busy during incomplete replay. Model-specific effects remain native SDK behavior. No restoration on close. */ setDOut(
    state: boolean,
  ): Promise<PluxControlReceipt<"setDOut">>;
  /** MemoryDev,stopped/drained and no running internal schedule. Explicit native wall calendar with offset:null/fold:0;no datetime.now or epoch conversion. Device precision may differ. */ setTime(
    time: PluxDateTime,
  ): Promise<PluxControlReceipt<"setTime">>;
  /** MemoryDev,idle/drained,no running internal schedule. Programs internal SD acquisition;can run after disconnect. No automatic stop/delete on close. */ addSchedule(
    schedule: PluxScheduleInput,
  ): Promise<PluxControlReceipt<"addSchedule">>;
  /** MemoryDev,idle/drained. Exactly one fresh nonrunning schedule must match;native calendar identity is reused. */ deleteSchedule(
    startTime: 1 | PluxDateTime,
  ): Promise<PluxControlReceipt<"deleteSchedule">>;
  /** Explicitly removes all schedules. MemoryDev,idle/drained,no running internal schedule. */ deleteAllSchedules(): Promise<
    PluxControlReceipt<"deleteAllSchedules">
  >;
  /** Explicitly erases all stored sessions. MemoryDev,idle/drained,no running internal schedule. No hidden invocation/retry/undo. */ deleteAllSessions(): Promise<
    PluxControlReceipt<"deleteAllSessions">
  >;
  /** Explicitly stops internal SD acquisition;distinct from live stop(). Can coexist with live acquisition on the serialized owner. SDK return does not independently verify recording cessation. */ stopSessionAcq(): Promise<
    PluxControlReceipt<"stopSessionAcq">
  >;
  /** SDK1.10 reset to defaults/state. Idle/drained;MemoryDev also rejects running schedules. Terminal:bounded close follows a returned call;cached configuration is never reused. */ reset(): Promise<
    PluxControlReceipt<"reset"> & { readonly close: PluxCloseReport }
  >;
}
export interface PluxConnection extends PluxControls {
  readonly closed: boolean;
  readonly backend: {
    readonly kind: "plux-python";
    readonly version: string;
    readonly pythonVersion: string;
  };
  readonly properties: PluxProperties;
  diagnostics(): {
    readonly phase: "opening" | "ready" | "closing" | "closed";
    readonly active: boolean;
    readonly acquisition: PluxNormalizedAcquisition | undefined;
    readonly replay: PluxReplayState | undefined;
    readonly code: PluxError["code"] | undefined;
  };
  /** Explicit live acquisition. Pending/undrained prior data prevents restart;no hidden discard. No SD recording,outputs or clock set. */ start(
    acquisition: PluxAcquisition,
  ): Promise<{ readonly started: true; readonly channelCount: number }>;
  /** Stops owned live stream retaining unread ring/events,or cancels stored replay at a credited callback. Does not stop internal SD recording. A pending method still holds the one-operation lease. */ stop(): Promise<{
    readonly stopReturned: boolean;
    readonly bufferedFrames: number;
    readonly internalRecordingStopped: false;
    readonly replayEnded: boolean;
    readonly replayCancelled: boolean;
  }>;
  /** MemoryDev,stopped and drained only. Revalidates one native session by exact calendar/rate/sources/frame count. Prepares replay;first read starts one SDK replaySession call,which stays open across batches. No automatic live stop,SD modification or guessed resume between batches. */ startReplay(
    session: PluxStoredSession,
    options?: {
      /** Native starting frame sequence,default0. Nonnegative exact integer<=uint64;the selected SDK validates its own accepted range. */ readonly initialFrame?:
        number | bigint;
    },
  ): Promise<PluxReplayState>;
  /** Demand-driven bounded batch;empty live batch is normal. Replay pauses inside a callback between credited reads;event-cap flushes can precede the frame limit. Final replay.ended is explicit. Default min(256,ring),max4096 and <=configured ring. One pending operation across all methods. */ read(options?: {
    readonly maxFrames?: number;
  }): Promise<PluxBatch>;
  getProperties(): Promise<PluxProperties>;
  getSensors(): Promise<ReadonlyMap<number, PluxSensor>>;
  /** Native percent; -1 means charging. No zero clamp or battery getter projection is inferred. */ getBattery(): Promise<number>;
  getNumChannels(): Promise<number>;
  /** MemoryDev only. Native calendar remains zone-unspecified where the SDK does not supply an offset. */ getTime(): Promise<PluxDateTime>;
  getSchedules(): Promise<readonly PluxSchedule[]>;
  /** MemoryDev and stopped only;never auto-stops acquisition to read memory. */ getSessions(): Promise<
    readonly PluxStoredSession[]
  >;
  /** MemoryDev and stopped only;native kBytes. */ getMemoryUsed(): Promise<number>;
  close(): Promise<PluxCloseReport>;
}
export function connectPlux(options: PluxNodeOptions): Promise<PluxConnection>;
export function pluxAcquisition(
  input: PluxAcquisition,
): PluxNormalizedAcquisition;
export const pluxRequirements: Readonly<{
  runtime: string;
  referenceSdkVersion: "1.10";
  implicitDownloads: false;
  browserNative: false;
  threading: string;
}>;
export type PluxMetric =
  | "ecg"
  | "eeg"
  | "emg"
  | "eog"
  | "ppg"
  | "nirs"
  | "eda"
  | "temperature"
  | "accelerometer"
  | "pressure"
  | "respiration"
  | "oxygenSaturation";
export type PluxMetricMap = Partial<
  Record<
    PluxMetric,
    readonly { readonly port: number; readonly channel: number }[]
  >
> & { readonly events?: true };
export interface PluxSignalData {
  readonly channels: readonly (PluxColumn & {
    readonly values: Uint16Array;
    /** 1=updated at native seq%freqDivisor===0;0=native held value. No interpolation/removal. */ readonly updated: Uint8Array;
    readonly sequences: BigUint64Array;
  })[];
  readonly baseFreq: number;
  readonly clock: PluxBatch["clock"];
}
type Routes<M extends PluxMetricMap> = {
  readonly [K in keyof M]: {
    read: (c: PluxConnection) => Promise<PluxBatch>;
    select: (
      b: PluxBatch,
    ) =>
      | (K extends "events" ? readonly HealthEvent[] : PluxSignalData)
      | undefined;
  };
};
export type PluxDefinition<M extends PluxMetricMap> = PullDeviceDefinition<
  Record<string, never>,
  PluxConnection,
  PluxBatch,
  Routes<M>
> & {
  readonly terminalCommands: readonly ["reset"];
  readonly commands: PluxControlCommands & {
    /** Starts the host-pinned live acquisition or prepares the host-pinned replay again. No remote source/path overrides. */ start(
      request: { readonly signal?: AbortSignal } | undefined,
      context: HealthOperationContext<PluxConnection>,
    ):
      | ReturnType<PluxConnection["start"]>
      | ReturnType<PluxConnection["startReplay"]>;
    stop(
      request: { readonly signal?: AbortSignal } | undefined,
      context: HealthOperationContext<PluxConnection>,
    ): ReturnType<PluxConnection["stop"]>;
    /** Complete native batch,including clockless notices. Useful for explicitly draining before idle-only controls. */ read(
      request:
        | { readonly maxFrames?: number; readonly signal?: AbortSignal }
        | undefined,
      context: HealthOperationContext<PluxConnection>,
    ): ReturnType<PluxConnection["read"]>;
    describe(
      request: { readonly signal?: AbortSignal } | undefined,
      context: HealthOperationContext<PluxConnection>,
    ): Promise<{
      readonly backend: PluxConnection["backend"];
      readonly properties: PluxProperties;
      readonly sensors: ReadonlyMap<number, PluxSensor>;
      /** Historical sensor header during replay;live SDK inventory otherwise. */ readonly sensorOrigin:
        "stored-session" | "live-sdk";
      readonly replay: PluxReplayState | undefined;
    }>;
    getBattery(
      request: { readonly signal?: AbortSignal } | undefined,
      context: HealthOperationContext<PluxConnection>,
    ): Promise<number>;
  };
};
export interface PluxControlCommandInputs {
  readonly setDOut: { readonly state: boolean; readonly signal?: AbortSignal };
  readonly setTime: PluxDateTime & { readonly signal?: AbortSignal };
  readonly addSchedule: PluxScheduleInput & { readonly signal?: AbortSignal };
  readonly deleteSchedule: {
    readonly startTime: 1 | PluxDateTime;
    readonly signal?: AbortSignal;
  };
  readonly deleteAllSchedules: { readonly signal?: AbortSignal } | undefined;
  readonly deleteAllSessions: { readonly signal?: AbortSignal } | undefined;
  readonly stopSessionAcq: { readonly signal?: AbortSignal } | undefined;
  readonly reset: { readonly signal?: AbortSignal } | undefined;
}
/** Exact native control names on the common command handle. HTTP exposure still requires the host's command allowlist. */
export type PluxControlCommands = {
  readonly [K in keyof PluxControlCommandInputs]: (
    request: PluxControlCommandInputs[K],
    context: HealthOperationContext<PluxConnection>,
  ) => ReturnType<PluxControls[K]>;
};
/** Host-pinned source/runtime/acquisition and explicit metric→port/channel map. setup is empty;use same start/getters/stream/disconnect locally or over authorized HTTP. */
export function pluxDevice<const M extends PluxMetricMap>(
  metrics: M,
  options: PluxDeviceOptions,
): PluxDefinition<M>;
export type PluxDeviceOptions = Omit<
  PluxNodeOptions,
  "signal" | "deviceClass"
> & { readonly source: SourceIdentity } & (
    | {
        readonly deviceClass?: "SignalsDev" | "MemoryDev";
        readonly acquisition: PluxAcquisition;
        readonly replay?: never;
      }
    | {
        readonly deviceClass?: "MemoryDev";
        readonly acquisition?: never;
        readonly replay: {
          readonly session: PluxStoredSession;
          readonly initialFrame?: number | bigint;
        };
      }
  );
/** Scalar native clock values become canonical events;calendar clocks and clockless state/calibration/disconnect data stay in raw. No epoch/zone conversion. */
export function pluxEvents(
  batch: PluxBatch,
  source: SourceIdentity,
): HealthEventBatch<PluxSdkEvent>;
