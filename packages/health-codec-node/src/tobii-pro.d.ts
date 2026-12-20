import type { SourceIdentity } from "health-codec";
import type {
  TobiiProStream,
  TobiiProConnection,
  TobiiProError,
  tobiiProSourceDevice,
  TobiiProControls,
  TobiiProControl,
  TobiiProDiscovery,
} from "health-codec/local/tobii-pro";
export interface TobiiProOptions<
  S extends readonly TobiiProStream[] = readonly ["gaze"],
> {
  /** Explicit absolute interpreter path with host-installed tobii-research==2.1.0. Audited wheel is CPython3.10/Windows-x64;no runtime is implicitly installed. */
  readonly pythonExecutable: string;
  /** Optional absolute trusted-host helper override,never remote setup. */ readonly bridgePath?: string;
  /** Exact SDK tet-tcp:// or tet-usb:// address and independently selected serial;both must agree with the connected tracker. No automatic discovery. */
  readonly address: string;
  readonly serial: string;
  readonly source: SourceIdentity;
  /** Default gaze only. Requested unsupported capabilities fail startup;no silent downgrade. Additional streams consume their own bounded queues. */
  readonly streams?: S;
  /** Explicit trusted-host write grants;default[]. Configuration/calibration/license groups remain separate. */
  readonly controls?: readonly TobiiProControl[];
  /** Aggregate across selected callbacks,default1024/hard8192 records;overflow fails closed. */ readonly maxBufferedRecords?: number;
  /** Aggregate estimated native retention,default8MiB/hard16MiB;each dictionary max1MiB,one fatal diagnostic max256KiB extra. Not total SDK/JS heap. */ readonly maxBufferedBytes?: number;
  /** Default/hard64 callbacks per demanded pull;estimated1MiB batch target,one larger allowed record up to1MiB. */ readonly batchRecords?: number;
  /** Idle helper request lease default30s,1..60s;expiry unsubscribes/exits rather than keeping unused acquisition alive indefinitely. */ readonly leaseMs?: number;
  /** Startup/per-operation deadline default10s,hard120s. No retry/reconnect. */ readonly timeoutMs?: number;
  /** Acknowledged helper cleanup default2s,hard30s,then terminate only the owned helper. Serial lease remains until process exit. */ readonly closeTimeoutMs?: number;
  readonly signal?: AbortSignal;
}
export interface TobiiProSession extends TobiiProConnection, TobiiProControls {
  readonly ready: Promise<void>;
  /** Native fatal notification/error dictionary retained when supplied by the SDK;no native exception text or stack. */ readonly lastFailure:
    TobiiProError | undefined;
  stats(): Readonly<{
    pending: boolean;
    stderrBytes: number;
    processExited: boolean;
    /** Allocated receive frame/header bytes only,not SDK/process/JS heap. Zero once close settles,including forced cleanup. */ readonly receiveBufferBytes: number;
  }>;
  close(): Promise<{
    readonly forced: boolean;
    readonly processExited: boolean;
    readonly subscriptionsStopped: boolean;
    readonly calibrationLeft: boolean;
    readonly calibrationWasActive: boolean;
    readonly failure?: {
      readonly code: TobiiProError["code"];
      readonly nativeRecord?: import("health-codec/local/tobii-pro").TobiiProRecord;
    };
  }>;
}
export function createTobiiPro<
  const S extends readonly TobiiProStream[] = readonly ["gaze"],
>(options: TobiiProOptions<S>): TobiiProSession;
export function tobiiProDevice<
  const S extends readonly TobiiProStream[] = readonly ["gaze"],
>(
  options: Omit<TobiiProOptions<S>, "signal">,
): ReturnType<typeof tobiiProSourceDevice<S, TobiiProSession>>;
export interface TobiiProDiscoveryOptions {
  readonly pythonExecutable: string;
  readonly bridgePath?: string;
  /** Enumeration count default64/hard256;complete metadata <=1MiB. Order/duplicates remain as the SDK returned them. */ readonly maxDevices?: number;
  readonly timeoutMs?: number;
  readonly closeTimeoutMs?: number;
  readonly signal?: AbortSignal;
}
/** Finite explicit enumeration;no device selected or subscribed. Returns only after clean helper release/exit. */
export function findTobiiPro(
  options: TobiiProDiscoveryOptions,
): Promise<TobiiProDiscovery>;
