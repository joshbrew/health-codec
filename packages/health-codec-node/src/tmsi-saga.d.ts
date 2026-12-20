import type { SourceIdentity } from "health-codec";
export {
  openTmsiSaga,
  type TmsiSagaManagementSession,
  type TmsiSagaManagementClose,
  type TmsiSagaConfigurationWrite,
  type TmsiSagaWriteReceipt,
  type TmsiSagaRecordingInfo,
  type TmsiSagaDownloadOptions,
  type TmsiSagaRecordingLayout,
  type TmsiSagaStoredChunk,
  type TmsiSagaTransferStatus,
  type TmsiSagaTransferStop,
} from "./integrations/tmsi/saga/management.js";
import {
  tmsiSagaSourceDevice,
  type TmsiSagaMetadata,
  type TmsiSagaDescriptor,
  type TmsiSagaChunk,
  type TmsiSagaStructures,
  type TMSiDevList,
  type TMSiDevStatReport,
  type TMSiDevFullStatReport,
  type TMSiDevBatReport,
  type TMSiTime,
  type TMSiDevStorageReport,
  type TMSiDevGetSens,
} from "health-codec/local/tmsi/saga";
import type { TmsiSdkSelection } from "health-codec/local/tmsi/sdk";
export class TmsiSagaNativeError extends Error {
  readonly code:
    | "input"
    | "metadata"
    | "format"
    | "ownership"
    | "sequence"
    | "unsupported"
    | "capacity"
    | "device"
    | "backend"
    | "backend-missing"
    | "backend-version"
    | "aborted"
    | "deadline"
    | "closed"
    | "busy";
  /** Exact unsigned32 C status,when supplied. No automatic retry/reopen. */ readonly nativeStatus?: number;
  constructor(code: TmsiSagaNativeError["code"], nativeStatus?: number);
}
export interface TmsiSagaRuntimeOptions {
  /** Absolute host Python3.11+ path;stdlib only. No vendor Python/NumPy requirement. */ readonly pythonExecutable: string;
  /** Absolute host-installed SAGA C library and external driver dependencies. No implicit search/download. */ readonly libraryPath: string;
  /** Required SHA256 of the exact trusted library;verified before loading. The API supplies no SDK-version getter. */ readonly librarySha256: string;
  /** Explicit trusted helper override,never supplied by remote request bodies. */ readonly bridgePath?: string;
  readonly signal?: AbortSignal;
  /** Per-request deadline,default30s,max120s;hung C work is isolated from the UI/server. */ readonly timeoutMs?: number;
  /** Default5s,max30s;owned child is terminated if SDK close stalls. */ readonly closeTimeoutMs?: number;
  /** Default30s idle lease,max60s;no hidden keepalive. */ readonly leaseMs?: number;
  /** One discovery call,default16/max64 sentinel slots. No retries or cached selection. */ readonly maxDevices?: number;
  /** PC->dock:1USB(default),2network. */ readonly dockInterface?: 1 | 2;
  /** Dock->recorder:3WiFi,4electrical/docked(default),5optical. */ readonly recorderInterface?:
    3 | 4 | 5;
}
export interface TmsiSagaSelection {
  /** Current native discovery ID,not durable serial identity. */ readonly deviceId: number;
  /** Exact expected recorder uint32 serial. Both device and dock serials are checked before starting. */ readonly expectedSerial: number;
  readonly expectedDockSerial: number;
}
export type TmsiSagaNativeOptions = TmsiSagaRuntimeOptions &
  TmsiSagaSelection & {
    readonly source: Readonly<SourceIdentity>;
    /** Default128,max4096 sets. Buffer size is fixed for the owned stream. */ readonly batchSamples?: number;
    /** Default262144,max1048576 values across all active rows. */ readonly maxValues?: number;
    /** Array-storage bound,default8MiB,max64MiB;not native driver/process heap. */ readonly maxRetainedBytes?: number;
    /** First nonempty matching data deadline,default5s,max120s;parent timeout remains independent. */ readonly firstDataTimeoutMs?: number;
  } & (
    | {
        readonly mode?: "signal";
        readonly sampling: {
          /** Explicit per-stream choice;no reliance on unreviewed SDK defaults. */ readonly disableAutoswitch: boolean;
          readonly disableRepairLogging: boolean;
          readonly disableAverageReference: boolean;
        };
      }
    | { readonly mode: "impedance"; readonly sampling?: never }
  );
export interface TmsiSagaRuntimeInfo {
  readonly profile: "tmsi-saga-python-interface-5.3.0.0-c";
  readonly librarySha256: string;
  readonly pointerBits: 64;
  readonly byteOrder: "little";
  readonly platform: "win32" | "linux";
  /** Hash/export/layout inspection does not identify the library release. */ readonly libraryVersion: null;
  readonly vendorPythonImported: false;
  readonly symbols: readonly string[];
  readonly structSizes: Readonly<Record<keyof TmsiSagaStructures, number>>;
}
export interface TmsiSagaClose {
  readonly forced: boolean;
  readonly processExited: boolean;
  /** Exact native stop/close statuses,or null if not called. */ readonly samplingStopStatus?:
    number | null;
  readonly deviceCloseStatus?: number | null;
  readonly samplingStopAcknowledged?: boolean;
  /** Stream stop does not establish standalone/SD recording state. */ readonly standaloneRecordingStopped: false;
  readonly handleClosed?: boolean;
}
export interface TmsiSagaNativeSession {
  readonly source: Readonly<SourceIdentity>;
  readonly ready: Promise<{ readonly metadata: TmsiSagaMetadata }>;
  readonly closed: boolean;
  readonly lastFailure: TmsiSagaNativeError | undefined;
  /** Original C sample-major Float32 storage. Integer-format rows retain raw words;no SDK scaling/masks/sensor conversion/overflow replacement. One cursor. */ read(): Promise<TmsiSagaChunk | null>;
  /** Independent snapshot;changing returned metadata cannot alter future attribution or row layout. */ metadata(): TmsiSagaMetadata;
  runtime(): TmsiSagaRuntimeInfo;
  /** Startup configuration snapshot;does not issue settings requests during sampling. Original fixed-byte names and native flags are retained. */ getConfiguration(): Promise<TmsiSagaDescriptor>;
  /** Explicit native status request with checked source serials. Counters describe host calls,not inferred packet loss. */ getStatus(): Promise<{
    readonly status: TMSiDevStatReport;
    readonly receivedTimeNs: bigint;
    readonly nativeReads: number;
    readonly deliveredChunks: number;
    readonly emptyReads: number;
    readonly allocatedValues: number;
    readonly hostQueueChunks: number;
  }>;
  /** Explicit full status,battery scalars,unconverted civil clock and storage report. No timezone/UTC or fresh-battery guarantee inferred. */ getFullStatus(): Promise<{
    readonly status: TMSiDevFullStatReport;
    readonly batteries: readonly TMSiDevBatReport[];
    readonly clock: TMSiTime;
    readonly storage: TMSiDevStorageReport;
    readonly receivedTimeNs: bigint;
  }>;
  /** Complete bounded native sensor reports,including opaque128-byte metadata. No unsupported sensor calibration is guessed. */ getSensors(): Promise<
    readonly TMSiDevGetSens[]
  >;
  stats(): Readonly<{
    pending: boolean;
    stderrBytes: number;
    processExited: boolean;
    receiveBufferBytes: number;
    pendingOperations: number;
    maxPendingOperations: 16;
  }>;
  close(): Promise<TmsiSagaClose>;
}
/** Explicit library hash/export/layout inspection only;no scan,open or device call. */ export function inspectTmsiSagaRuntime(
  options: TmsiSagaRuntimeOptions,
): Promise<TmsiSagaRuntimeInfo>;
/** One explicit native discovery before any handle is opened;one process-local coordinator owner at a time. */ export function discoverTmsiSaga(
  options: TmsiSagaRuntimeOptions,
): Promise<{
  readonly runtime: TmsiSagaRuntimeInfo;
  readonly devices: readonly TMSiDevList[];
  readonly close: TmsiSagaClose;
}>;
/** Discover/select exact device+dock serials,open,read original status/configuration and close. No sampling/reset/settings/clock/SD writes. */ export function inspectTmsiSagaDevice(
  options: TmsiSagaRuntimeOptions & TmsiSagaSelection,
): Promise<{
  readonly runtime: TmsiSagaRuntimeInfo;
  readonly descriptor: TmsiSagaDescriptor;
  readonly close: TmsiSagaClose;
}>;
/** Explicit owned live acquisition;ready awaits exact identity/configuration,local buffer reset,start status and first matching nonempty data. */ export function createTmsiSaga(
  options: TmsiSagaNativeOptions,
): TmsiSagaNativeSession;
/** Inert definition using the same familiar generic getters. Runtime/source/flags are host-pinned;setup stays empty. Original native methods retain exact hints at .api.connection(). */
type WithoutSignal<T> = T extends unknown ? Omit<T, "signal"> : never;
export function tmsiSagaDevice<const S extends TmsiSdkSelection>(
  selection: S,
  options: WithoutSignal<TmsiSagaNativeOptions>,
): ReturnType<typeof tmsiSagaSourceDevice<S, TmsiSagaNativeSession>>;
