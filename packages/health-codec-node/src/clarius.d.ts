import type { SourceIdentity } from "health-codec";
import {
  clariusCastSourceDevice,
  type ClariusCastSource,
  type ClariusCastEvent,
  type ClariusCastProcessedInfo,
  type ClariusCastRawInfo,
  type ClariusCastSpectralInfo,
  type ClariusCastPosition,
  type ClariusCastTgc,
} from "health-codec/local/clarius";
export class ClariusCastNativeError extends Error {
  readonly code:
    | "input"
    | "format"
    | "ownership"
    | "backend"
    | "backend-missing"
    | "backend-version"
    | "device"
    | "capacity"
    | "deadline"
    | "busy"
    | "closed"
    | "aborted"
    | "unsupported";
  readonly nativeStatus?: number;
  readonly closeResult?: ClariusCastNativeClose;
  constructor(code: ClariusCastNativeError["code"], nativeStatus?: number);
}
export interface ClariusCastRuntimeOptions {
  /** Absolute Python3.11+ executable;only standard-library modules are used. */ readonly pythonExecutable: string;
  /** Absolute installed Cast13.1 native library. Loaded only by the selected child,never at import. */ readonly libraryPath: string;
  /** Required trusted SHA256;verified before the library is loaded. No runtime version getter exists. */ readonly librarySha256: string;
  /** Explicit trusted host override;never populate from remote setup input. */ readonly bridgePath?: string;
  /** Per-operation deadline:default30s,max120s. Hung SDK calls cannot block the application event loop. */ readonly timeoutMs?: number;
  /** Default5s,max30s. The owned child is terminated if disconnect/destroy stalls. */ readonly closeTimeoutMs?: number;
  /** Default30s,max60s idle process lease. No keepalive or background drain. */ readonly leaseMs?: number;
  readonly signal?: AbortSignal;
}
export interface ClariusCastNativeOptions extends ClariusCastRuntimeOptions {
  /** Explicit ownership identity;does not grant access or attest a probe serial. */ readonly source: SourceIdentity;
  /** Literal IPv4/IPv6 App casting endpoint;no DNS/service/probe discovery. */ readonly address: string;
  readonly port: number;
  /** Explicit host-provided certificate. No default research certificate/authentication bypass is selected. */ readonly certificate: string;
  /** Existing absolute security-key directory;not automatically created. */ readonly storeDir: string;
  /** Processed ARGB output:default640×480;requested allocation must fit maxFrameBytes. */ readonly width?: number;
  readonly height?: number;
  /** Default10s,max60s;must be below timeoutMs. Readiness waits for the native connection callback. */ readonly connectionTimeoutMs?: number;
  /** Default1s,max10s;must be below closeTimeoutMs. */ readonly disconnectTimeoutMs?: number;
  /** Blocking native queue wait per requested read:default100ms,max1000ms. Null means empty,not EOF. */ readonly readWaitMs?: number;
  /** Default4MiB,max32MiB callback payload. Canonical wire response budget is48MiB. */ readonly maxFrameBytes?: number;
  /** Default256,max1024 frame-tagged IMU samples;bounded before pointer traversal. */ readonly maxPositions?: number;
  /** Default16KiB,max64KiB UTF-8 diagnostic text. */ readonly maxTextBytes?: number;
  /** Native queue default4,max64. Overflow fails acquisition visibly. */ readonly maxBufferedReadings?: number;
  /** Native queue default32MiB,max64MiB including retained payload and metadata accounting. */ readonly maxBufferedBytes?: number;
}
export interface ClariusCastNativeClose {
  readonly disconnectStatus: number | null;
  readonly disconnectCallbackStatus: number | null;
  readonly destroyStatus: number | null;
  readonly forced: boolean;
  readonly processExited: boolean;
  readonly callbacksDetachedByDestroy: boolean;
  readonly retainedReadings: 0;
  readonly retainedBytes: 0;
}
export interface ClariusCastProbeInfo {
  /** Native platform version:1=original,2=HD,3=HD3;other native ints remain visible. */ readonly version: number;
  readonly elements: number;
  /** Native element pitch;the pinned struct does not specify a unit. */ readonly pitch: number;
  /** Native radius in millimeters. */ readonly radius: number;
  /** Native center frequency in Hz. */ readonly frequency: number;
}
export interface ClariusCastNativeLayout<K extends PropertyKey> {
  readonly size: number;
  readonly alignment: number;
  readonly offsets: Readonly<Record<K, number>>;
}
export interface ClariusCastNativeRuntime {
  readonly headerVersion: "13.1.0";
  readonly librarySha256: string;
  /** No SDK version query is exposed by the pinned interface;never inferred from a filename. */ readonly runtimeVersion: null;
  readonly platform: "win32" | "linux" | "darwin";
  readonly pointerBits: 64;
  readonly byteOrder: "little";
  readonly vendorPythonImported: false;
  readonly symbols: readonly (
    | "castDefaultInitParams"
    | "castInit"
    | "castDestroy"
    | "castConnect"
    | "castDisconnect"
    | "castIsConnected"
    | "castProbeInfo"
  )[];
  readonly structures: {
    readonly CusTgcInfo: ClariusCastNativeLayout<keyof ClariusCastTgc>;
    readonly CusPosInfo: ClariusCastNativeLayout<keyof ClariusCastPosition>;
    readonly CusProbeInfo: ClariusCastNativeLayout<keyof ClariusCastProbeInfo>;
    readonly CusProcessedImageInfo: ClariusCastNativeLayout<
      keyof ClariusCastProcessedInfo
    >;
    readonly CusRawImageInfo: ClariusCastNativeLayout<keyof ClariusCastRawInfo>;
    readonly CusSpectralImageInfo: ClariusCastNativeLayout<
      keyof ClariusCastSpectralInfo
    >;
    readonly Args: ClariusCastNativeLayout<"argc" | "argv">;
    readonly CusInitParams: ClariusCastNativeLayout<
      | "args"
      | "storeDir"
      | "newProcessedImageFn"
      | "newRawImageFn"
      | "newSpectralImageFn"
      | "newImageReadyFn"
      | "newImuDataFn"
      | "freezeFn"
      | "buttonFn"
      | "progressFn"
      | "errorFn"
      | "width"
      | "height"
    >;
  };
}
export interface ClariusCastConnectionStatus {
  readonly imagePort: number;
  readonly imuPort: number;
  /** Must be0 (CUS_SUCCESS),not1;setup rejects a mismatch. */ readonly swRevMatch: 0;
}
export interface ClariusCastNativeStatus {
  readonly received: number;
  readonly delivered: number;
  readonly retainedReadings: number;
  readonly retainedBytes: number;
  readonly reservedReadings: number;
  readonly reservedBytes: number;
  readonly highReadings: number;
  readonly highBytes: number;
  /** Native castIsConnected result,not a generated boolean. */ readonly connected: number;
}
export interface ClariusCastNativeSession extends ClariusCastSource {
  readonly source: Readonly<SourceIdentity>;
  readonly runtime: ClariusCastNativeRuntime;
  readonly connection: ClariusCastConnectionStatus;
  /** One read demand,one native event. No SDK poller,worker timer or decoded history in JS. */ read(): Promise<ClariusCastEvent | null>;
  /** Explicit native probe info query;setup does not automatically query every device field. */ probeInfo(): Promise<ClariusCastProbeInfo>;
  /** One explicit queue/native-connection observation. */ status(): Promise<ClariusCastNativeStatus>;
  /** Local process/pipe counters only;does not send a native request. */ stats(): Readonly<{
    pending: boolean;
    stderrBytes: number;
    processExited: boolean;
    receiveBufferBytes: number;
    pendingOperation: boolean;
  }>;
  /** Idempotent disconnect/destroy/process exit receipt;forced=true reports uncertain native cleanup. */ close(): Promise<ClariusCastNativeClose>;
}
/** Load/check only:castDefaultInitParams,exact layouts and symbol availability;does not initialize SDK graphics or connect. */
export function inspectClariusCast(
  input: ClariusCastRuntimeOptions,
): Promise<
  Readonly<{
    runtime: ClariusCastNativeRuntime;
    defaultInitZero: true;
    closeResult: ClariusCastNativeClose;
  }>
>;
/** Explicit full native SDK initialization and App connection. No transmit/freeze/parameter/firmware operation. */
export function openClariusCast(
  input: ClariusCastNativeOptions,
): Promise<ClariusCastNativeSession>;
/** Host-pinned factory;common .start({}) cannot replace the library,address,certificate,source or process path. */
export function clariusCastNativeDevice(
  input: Omit<ClariusCastNativeOptions, "signal">,
): ReturnType<
  typeof clariusCastSourceDevice<
    Record<string, never>,
    ClariusCastNativeSession
  >
>;
