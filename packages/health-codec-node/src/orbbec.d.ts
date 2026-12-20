import type { SourceIdentity } from "health-codec";
import type {
  OrbbecSelection,
  OrbbecConnection,
  OrbbecError,
  OrbbecEnum,
  OrbbecSdkIdentity,
  OrbbecDeviceInfo,
  orbbecSourceDevice,
} from "health-codec/local/orbbec";
export { OrbbecError } from "health-codec/local/orbbec";
export interface OrbbecRuntimeBase {
  /** Absolute standard-GIL CPython3.11–3.14. V2 uses host-installed pyorbbecsdk2==2.1.3/native2.10.6;v1 uses an explicitly hashed host extension/native1.10.16. No SDK/runtime/dependencies installed on import. */ readonly pythonExecutable: string;
  /** Optional absolute trusted helper override,never remote setup. */ readonly bridgePath?: string;
  /** Optional absolute trusted SDK config XML path;not executable remote input. */ readonly configPath?: string;
  /** Explicit SDK enumeration toggle,defaultfalse. Applied after context construction;not a guarantee of zero SDK startup network activity. */ readonly networkDevices?: boolean;
  readonly timeoutMs?: number;
  readonly closeTimeoutMs?: number;
  readonly leaseMs?: number;
  readonly signal?: AbortSignal;
}
/** SDK families are incompatible,never automatic fallbacks. Legacy source1.3.4 has no runtime wrapper version;the host pins its compiled extension hash. Keep that file and dependent SDK libraries immutable while running. */
export type OrbbecRuntime = OrbbecRuntimeBase &
  (
    | { readonly sdk: "v2"; readonly binding?: never }
    | {
        readonly sdk: "v1";
        readonly binding: Readonly<{
          readonly path: string;
          readonly sha256: string;
        }>;
      }
  );
export interface OrbbecNetworkTarget {
  /** Exact host-selected IPv4 endpoint;no DNS resolution or automatic IP/firmware configuration. */ readonly address: string;
  readonly port: number;
}
export interface OrbbecPlaybackOptions {
  /** Absolute existing immutable host recording. The recorded serial must match the explicit serial pin. */ readonly path: string;
  /** Native playback speed,finite0.01–16,default1. SDK float conversion applies;not a lossless non-real-time mode. */ readonly rate?: number;
  /** Initial relative seek in integer milliseconds,default0,performed before opening sensors. SDK may seek to a nearby recorded frame;inspect native position. Reopen for another cursor. */ readonly startMs?: number;
}
export interface OrbbecRecordingOptions {
  /** Absolute existing host-controlled output directory;never remote setup. */ readonly directory: string;
  /** Simple ASCII .bag basename. Existing targets are never replaced. */ readonly fileName: string;
  /** Explicit native LZ4 flag,defaultfalse. SDK recording additionally copies/queues frames internally. */ readonly compression?: boolean;
  /** Post-exit file admission,default64GiB/hard1TiB;not a live disk quota or native writer-memory limit. */ readonly maxBytes?: number;
}
export type OrbbecRecordingResult =
  | Readonly<{
      status: "published";
      path: string;
      container: "ros1-bag";
      bytes: number;
      sha256: string;
      stagingRemoved: boolean;
    }>
  | Readonly<{
      status: "unpublished";
      stagingPath: string;
      stagingDirectory: string;
      reason: "unclean-close" | "capacity" | "format" | "ownership" | "backend";
    }>;
export interface OrbbecPropertyDescriptor {
  readonly id: number;
  readonly name: string;
  readonly nativeType: OrbbecEnum;
  readonly permission: OrbbecEnum;
  readonly kind: "bool" | "int" | "float" | null;
}
export interface OrbbecPropertyRange<T> {
  readonly current: T;
  readonly min: T;
  readonly max: T;
  readonly step: T;
  readonly default: T;
}
export type OrbbecPropertyResult =
  | {
      readonly property: OrbbecPropertyDescriptor & { readonly kind: "bool" };
      readonly value: boolean;
      /** Legacy v1 bool range return type is not registered in its binding;the native value still works. */ readonly range: OrbbecPropertyRange<boolean> | null;
    }
  | {
      readonly property: OrbbecPropertyDescriptor & {
        readonly kind: "int" | "float";
      };
      readonly value: number;
      readonly range: OrbbecPropertyRange<number>;
    };
export interface OrbbecPlaybackStatus {
  readonly status: OrbbecEnum;
  readonly positionMs: number | bigint;
  readonly durationMs: number | bigint;
}
export type OrbbecOptions<
  S extends readonly OrbbecSelection[] = readonly OrbbecSelection[],
> = OrbbecRuntime & {
  readonly source: SourceIdentity;
  readonly serial: string;
  readonly streams: S;
  /** Optional direct endpoint,independent from broadcast enumeration. Mutually exclusive with playback. Actual opened serial/UID is checked. */ readonly network?: OrbbecNetworkTarget;
  /** Native owned recording from this SDK device,starts with setup. Mutually exclusive with playback. */ readonly recording?: OrbbecRecordingOptions;
  /** File playback starts paused. Mutually exclusive with recording,network,configPath and property-write grants. */ readonly playback?: OrbbecPlaybackOptions;
  /** Default[]: exact scalar native property IDs/kinds allowed to write. No implicit retries,rollback or close-time restore. */ readonly writableProperties?: readonly {
    readonly propertyId: number;
    readonly kind: "bool" | "int" | "float";
  }[];
  /** Native OBFrameMetadataType IDs,max64,default[]. Unsupported on a frame is explicit false/null. Original values retain signed64. */ readonly metadata?: readonly number[];
  /** Defaultfalse. Video opaque metadata,max64KiB;SDK getter uses a small NumPy allocation when requested. No frame pixel array getter is used. */ readonly rawMetadata?: boolean;
  /** Default8MiB/hard32MiB. Complete native buffers,no inferred packed row stride. */ readonly maxFrameBytes?: number;
  /** Aggregate fail-closed callback records,default128/hard8192. */ readonly maxBufferedRecords?: number;
  /** Estimated retained record bytes,default16MiB/hard128MiB;not total SDK/process heap. */ readonly maxBufferedBytes?: number;
  /** Demanded records per IPC read,default16/hard32;no common prefetch. */ readonly batchRecords?: number;
  /** Default4MiB/hard32MiB target;one admitted larger record can be returned alone. */ readonly batchBytes?: number;
} & (
    | { readonly sdk: "v2" }
    | {
        readonly sdk: "v1";
        readonly recording?: never;
        readonly playback?: never;
      }
  );
export interface OrbbecCloseResult {
  readonly forced: boolean;
  readonly processExited: boolean;
  readonly exitCode: number | null;
  readonly signal: string | null;
  readonly sensorsStopped: boolean;
  readonly callbacksReleased: boolean;
  readonly referencesReleased: boolean;
  readonly failure?: { readonly code: OrbbecError["code"] };
  readonly recording?: OrbbecRecordingResult;
}
export interface OrbbecSession extends OrbbecConnection {
  /** Finite fresh native property page,including unsupported structured kinds (kind:null). No polling or conversion of struct data. */
  listProperties(page: {
    readonly offset: number;
    readonly limit: number;
  }): Promise<
    Readonly<{
      offset: number;
      total: number;
      properties: readonly OrbbecPropertyDescriptor[];
    }>
  >;
  /** Actual readable bool/int/float SDK getter and range. V1 boolean range is null because the binding does not register its C++ return type. Range current is a separate native read;not an atomic snapshot. */
  getProperty(input: {
    readonly propertyId: number;
  }): Promise<OrbbecPropertyResult>;
  /** One exactly granted/readable/writable scalar set then native readback. SDK owns step/mode/dependency rules. A native failure closes uncertain state;no retry/restore. */
  setProperty(
    input:
      | {
          readonly propertyId: number;
          readonly kind: "bool";
          readonly value: boolean;
        }
      | {
          readonly propertyId: number;
          readonly kind: "int" | "float";
          readonly value: number;
        },
  ): Promise<OrbbecPropertyResult>;
  getDeviceState(): Promise<Readonly<{ state: number | bigint }>>;
  /** SDK-v2 recorded-device route only;SDK-v1 rejects unsupported. Original unsigned64 millisecond positions,not UTC/frame microsecond clocks. */ playbackStatus(): Promise<OrbbecPlaybackStatus>;
  /** SDK-v2 playback only. Already admitted records remain queued when paused. */ playbackPause(): Promise<OrbbecPlaybackStatus>;
  /** SDK-v2 playback only;not a lossless non-real-time mode. */ playbackResume(): Promise<OrbbecPlaybackStatus>;
  /** SDK-v2 playback only. Finite0.01–16;native rate is not fabricated in the receipt. */ playbackSetRate(
    rate: number,
  ): Promise<OrbbecPlaybackStatus>;
  /** SDK-v2 recording only. File pause only,live acquisition continues. Native acknowledgment does not assert a saved-frame count. */ recordingPause(): Promise<
    Readonly<{ paused: boolean }>
  >;
  /** SDK-v2 recording only;live delivery is independent of file pause. */ recordingResume(): Promise<
    Readonly<{ paused: boolean }>
  >;
  readonly ready: Promise<void>;
  readonly lastFailure: OrbbecError | undefined;
  stats(): Readonly<{
    pending: boolean;
    stderrBytes: number;
    processExited: boolean;
    receiveBufferBytes: number;
    records: number;
  }>;
  close(): Promise<OrbbecCloseResult>;
}
export function createOrbbec<const S extends readonly OrbbecSelection[]>(
  options: OrbbecOptions<S>,
): OrbbecSession;
export function orbbecDevice<const S extends readonly OrbbecSelection[]>(
  options: OrbbecOptions<S> & { readonly signal?: never },
): ReturnType<typeof orbbecSourceDevice<S, OrbbecSession>>;
export function findOrbbecDevices(options: OrbbecRuntime): Promise<
  OrbbecSdkIdentity & {
    readonly devices: readonly OrbbecDeviceInfo[];
    readonly close: OrbbecCloseResult;
  }
>;
export type OrbbecInspection = OrbbecSdkIdentity & {
  readonly acquisition: "live" | "playback";
  readonly device: OrbbecDeviceInfo;
  readonly sensorCount: number;
  readonly sensorIndex: number;
  readonly nativeSensor: OrbbecEnum;
  readonly offset: number;
  readonly total: number;
  readonly profiles: readonly {
    readonly nativeStream: OrbbecEnum;
    readonly nativeFormat: OrbbecEnum;
    readonly selection: OrbbecSelection | null;
  }[];
  readonly close: OrbbecCloseResult;
};
export function inspectOrbbec(
  options: OrbbecRuntime & {
    readonly serial: string;
    readonly sensorIndex?: number;
    readonly offset?: number;
    readonly limit?: number;
    readonly network?: OrbbecNetworkTarget;
    readonly playback?: OrbbecPlaybackOptions;
  } & (
      { readonly sdk: "v2" } | { readonly sdk: "v1"; readonly playback?: never }
    ),
): Promise<OrbbecInspection>;
