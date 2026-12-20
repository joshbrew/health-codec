import type { SourceIdentity } from "health-codec";
import type {
  BertecProfile,
  BertecMapping,
  BertecConnection,
  BertecCloseReport,
} from "health-codec/local/bertec";
import { bertecSourceDevice } from "health-codec/local/bertec";
/** Native SDK2.57 stream modes supported by this selected route.
 * 0=NONE;1=CLASSIC;3=EXTCLOCK;5=EXTAUXCONTROL;6=EXTUNCONTROLLED;
 * 32=RUNHIGH;33=RUNLOW;34=START_PULSE_ON;35=START_PULSE_ONOFF.
 * CLASSIC generates a master reference signal. Internal generator modes2/4,
 * subset masks and live reconfiguration are not exposed by this route. */
export type BertecStartupSyncMode = 0 | 1 | 3 | 5 | 6 | 32 | 33 | 34 | 35;
/** 0=NONE;32=RUNHIGH;33=RUNLOW;34=START_PULSE_ON;35=START_PULSE_ONOFF. */
export type BertecStartupAuxMode = 0 | 32 | 33 | 34 | 35;
export interface BertecStartupControl {
  /** Default0. Native firmware/hardware preflight and exact readback are required. */
  readonly syncPinMode?: BertecStartupSyncMode;
  /** Default0;must be0 for CLASSIC and nonzero for EXTAUXCONTROL. */
  readonly auxPinMode?: BertecStartupAuxMode;
}
export interface BertecOptions {
  readonly profile: BertecProfile;
  readonly source: SourceIdentity;
  readonly serialNumbers: readonly string[];
  /** Absolute host Python3 path;stdlib ctypes only. No automatic installation. */
  readonly pythonExecutable: string;
  /** Absolute Windows-x64 BertecDevice.dll2.57 path,with installed USB driver/native dependencies. */
  readonly libraryPath: string;
  /** Explicit compatible host backend for testing/custom deployment;default is the packaged ctypes bridge. Never taken from remote setup input. */
  readonly bridgePath?: string;
  /** Explicit SDK automatic zeroing policy;default false. No immediate tare unless command('zeroNow',{}) is called. */
  readonly autoZero?: boolean;
  /** Host-fixed startup selection only. Default NONE/NONE,all-device mask.
   * Nonbasic modes require matching hardware/firmware and may block waiting for
   * physical inputs;the existing parent request deadline still owns cancellation.
   * Preflight/start success does not prove cross-device timing alignment. */
  readonly streamControl?: BertecStartupControl;
  /** Optional SDK samples-to-average,1–4096 (adapter resource cap). 1 requests
   * disabled averaging;larger values reduce output rate. Omitted preserves the
   * SDK setting. External-clock modes3/5/6 reject values greater than1. */
  readonly averaging?: number;
  /** Optional SDK running-average window,1–4096. 1 requests disabled filtering;
   * omitted preserves the SDK setting. Header/manual disagree about the exact
   * enabling threshold;the adapter preserves native readback without inventing
   * a filter formula. External-clock modes3/5/6 reject values greater than1. */
  readonly lowpassFiltering?: number;
  readonly batchFrames?: number;
  readonly capacityFrames?: number;
  readonly timeoutMs?: number;
  readonly discoveryTimeoutMs?: number;
  readonly closeTimeoutMs?: number;
  readonly leaseMs?: number;
  readonly signal?: AbortSignal;
}
export interface BertecNativeConnection extends BertecConnection {
  readonly source: Readonly<SourceIdentity>;
  readonly ready: Promise<unknown>;
  /** Waits for actual child exit and serial-lease release. The graceful/kill
   * budget is not a total wall-clock teardown guarantee. */
  close(): Promise<BertecCloseReport & { readonly processExited: true }>;
  stats(): Readonly<{
    pending: boolean;
    stderrBytes: number;
    processExited: boolean;
    /** Allocated canonical-wire receive frame/header bytes;zero after close settles. Excludes SDK/process/JS heap. */ readonly receiveBufferBytes: number;
  }>;
}
/** Opens only on explicit call. Main application never loads the DLL;one child owns all native operations. */
export function createBertec(input: BertecOptions): BertecNativeConnection;
/** Inert registration with selected typed getters and canonical native .api tools. */
export function bertecDevice<const M extends BertecMapping>(
  mapping: M,
  input: Omit<BertecOptions, "signal">,
): ReturnType<typeof bertecSourceDevice<M, BertecNativeConnection>>;
