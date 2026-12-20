import type { SourceIdentity } from "health-codec";
export {
  openTmsiApex,
  pairTmsiApex,
  type TmsiApexManagementSession,
  type TmsiApexManagementClose,
  type TmsiApexWriteReceipt,
  type TmsiApexDownloadOptions,
  type TmsiApexStoredChunk,
  type TmsiApexTransferStatus,
  type TmsiApexEventResult,
  type TmsiApexPairingOptions,
} from "./integrations/tmsi/apex/management.js";
import {
  tmsiApexSourceDevice,
  type TmsiApexMetadata,
  type TmsiApexDescriptor,
  type TmsiApexChunk,
  type TmsiApexImpedanceReading,
  type TmsiApexStructures,
  type TMSiDevList,
  type TMSiDongleList,
  type TMSiDevInfoReport,
  type TMSiDevPowerStatus,
  type TMSiInterfaceStatus,
  type TMSiTime,
  type TMSiDevCardStatus,
  type TMSiDeviceDriverVersionInfo,
} from "health-codec/local/tmsi/apex";
import type { TmsiSdkSelection } from "health-codec/local/tmsi/sdk";
export class TmsiApexNativeError extends Error {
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
  /** Original unsigned32 C error/status,when supplied. No takeover/retry. */ readonly nativeStatus?: number;
  constructor(code: TmsiApexNativeError["code"], nativeStatus?: number);
}
export interface TmsiApexRuntimeOptions {
  /** Absolute host-installed Python3.11+;stdlib only,no vendor Python or NumPy. */ readonly pythonExecutable: string;
  /** Explicit installed C library,never searched/downloaded. */ readonly libraryPath: string;
  /** Exact trusted-file SHA256,checked before loading. */ readonly librarySha256: string;
  /** Trusted helper override;not a remote request field. */ readonly bridgePath?: string;
  readonly signal?: AbortSignal;
  /** Request deadline default30s,max120s. */ readonly timeoutMs?: number;
  /** Default5s,max30s before owned child termination. */ readonly closeTimeoutMs?: number;
  /** Idle lease default30s,max60s,no keepalive. */ readonly leaseMs?: number;
  /** Discovery table slots,default16,max64;returned counts/at-capacity flags retained. */ readonly maxDevices?: number;
  /**1USB(default) or6Bluetooth. Pairing is never automatic. */ readonly interface?:
    1 | 6;
}
export type TmsiApexDeviceSelection = {
  readonly deviceId: number;
  readonly expectedSerial: number;
} & (
  | {
      readonly interface?: 1;
      readonly dongleId?: never;
      readonly expectedDongleSerial?: never;
    }
  | {
      readonly interface: 6;
      readonly dongleId: number;
      readonly expectedDongleSerial: number;
    }
);
export type TmsiApexNativeOptions = TmsiApexRuntimeOptions &
  TmsiApexDeviceSelection & {
    readonly source: Readonly<SourceIdentity>;
    /** Default128,max4096 sets;fixed native allocation. */ readonly batchSamples?: number;
    /** Default262144,max1048576 values/records. */ readonly maxValues?: number;
    /** Array-storage bound default8MiB,max64MiB;not SDK/process heap. */ readonly maxRetainedBytes?: number;
    /** First-data deadline default5s,max120s;parent deadline independent. */ readonly firstDataTimeoutMs?: number;
  } & (
    | {
        readonly mode?: "signal";
        readonly sampling: {
          readonly disableLiveImpedance: boolean;
          readonly disableAverageReference: boolean;
        };
      }
    | { readonly mode: "impedance"; readonly sampling?: never }
  );
export interface TmsiApexRuntimeInfo {
  readonly profile: "tmsi-apex-python-interface-5.3.0.0-c";
  readonly librarySha256: string;
  readonly pointerBits: 64;
  readonly byteOrder: "little";
  readonly platform: "win32" | "linux";
  /** Exact native driver/libusb version words and fixed-byte strings. Not inferred from Python package version. */ readonly libraryVersion: TMSiDeviceDriverVersionInfo;
  readonly vendorPythonImported: false;
  readonly symbols: readonly string[];
  readonly structSizes: Readonly<Record<keyof TmsiApexStructures, number>>;
}
export interface TmsiApexClose {
  readonly forced: boolean;
  readonly processExited: boolean;
  readonly samplingStopStatus?: number | null;
  readonly deviceCloseStatus?: number | null;
  readonly samplingStopAcknowledged?: boolean;
  readonly handleClosed?: boolean;
  /** Interface/stream close never establishes standalone card-recording state. */ readonly standaloneRecordingStopped: false;
}
export interface TmsiApexNativeSession {
  readonly source: Readonly<SourceIdentity>;
  readonly ready: Promise<{ readonly metadata: TmsiApexMetadata }>;
  readonly closed: boolean;
  readonly lastFailure: TmsiApexNativeError | undefined;
  /** One cursor:signal raw Float32 words or original six-byte impedance records. No Python conversions. */ read(): Promise<TmsiApexChunk | null>;
  /** Consume the same cursor in impedance mode,with exact per-record IDs/Re/Im and metadata-known flags. Unknown/reordered/duplicate IDs remain raw;throws unsupported in signal mode. */ getImpedance(): Promise<TmsiApexImpedanceReading | null>;
  metadata(): TmsiApexMetadata;
  runtime(): TmsiApexRuntimeInfo;
  /** Owned startup snapshot,not a repeated hardware configuration query. Includes all channel/cycling/reference/impedance fields. */ getConfiguration(): Promise<TmsiApexDescriptor>;
  /** Explicit native identity/info plus host counters;no per-chunk settings query. */ getStatus(): Promise<{
    readonly info: TMSiDevInfoReport;
    readonly nativeReads: number;
    readonly deliveredChunks: number;
    readonly emptyReads: number;
    readonly allocatedValues: number;
    readonly hostQueueChunks: number;
    readonly receivedTimeNs: bigint;
  }>;
  /** Original signed battery/current/charge fields,no freshness or normalization inferred. */ getPowerStatus(): Promise<TMSiDevPowerStatus>;
  getInterfaceStatus(): Promise<TMSiInterfaceStatus>;
  /** Original civil clock including source year/month conventions;no UTC synthesis. */ getClock(): Promise<TMSiTime>;
  /** Read-only card capacity/count;no directory/download/reset yet. */ getCardStatus(): Promise<TMSiDevCardStatus>;
  stats(): Readonly<{
    pending: boolean;
    stderrBytes: number;
    processExited: boolean;
    receiveBufferBytes: number;
    pendingOperations: number;
    maxPendingOperations: 16;
  }>;
  close(): Promise<TmsiApexClose>;
}
/** Explicit fingerprint/export/layout and native driver-version call only,no discovery/open/pairing. */ export function inspectTmsiApexRuntime(
  options: TmsiApexRuntimeOptions,
): Promise<TmsiApexRuntimeInfo>;
/** Single native device and dongle discovery calls,with real returned counts;no implicit retry/pairing. */ export function discoverTmsiApex(
  options: TmsiApexRuntimeOptions,
): Promise<{
  readonly runtime: TmsiApexRuntimeInfo;
  readonly devices: readonly TMSiDevList[];
  readonly dongles: readonly TMSiDongleList[];
  readonly deviceTableAtCapacity: boolean;
  readonly dongleTableAtCapacity: boolean;
  readonly close: TmsiApexClose;
}>;
export function inspectTmsiApexDevice(
  options: TmsiApexRuntimeOptions & TmsiApexDeviceSelection,
): Promise<{
  readonly runtime: TmsiApexRuntimeInfo;
  readonly descriptor: TmsiApexDescriptor;
  readonly close: TmsiApexClose;
}>;
export function createTmsiApex(
  options: TmsiApexNativeOptions,
): TmsiApexNativeSession;
type WithoutSignal<T> = T extends unknown ? Omit<T, "signal"> : never;
/** Inert definition;empty setup cannot override runtime/identity/flags. All native fields remain concrete at .api.connection(). */
export function tmsiApexDevice<const S extends TmsiSdkSelection>(
  selection: S,
  options: WithoutSignal<TmsiApexNativeOptions>,
): ReturnType<typeof tmsiApexSourceDevice<S, TmsiApexNativeSession>>;
