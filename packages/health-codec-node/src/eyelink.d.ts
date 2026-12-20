import type { SourceIdentity } from "health-codec";
import type {
  EyeLinkConnection,
  EyeLinkError,
  eyeLinkSourceDevice,
} from "health-codec/local/eyelink";
export { EyeLinkError } from "health-codec/local/eyelink";
export interface EyeLinkOptions {
  /** Absolute host interpreter with sr-research-pylink==2.2.596.0 and matching licensed runtime installed separately. Never auto-installed. */
  readonly pythonExecutable: string;
  /** Exact IPv4 tracker host address. busytest=1 refuses existing primary ownership;no discovery, takeover, dummy or broadcast mode. */
  readonly address: string;
  readonly source: SourceIdentity;
  /** Required explicit grant to start link-only recording (0,0,1,1),then stop it on close. Tracker must be idle. No EDF writes/filter/calibration changes. */
  readonly recording: "owned-link" | "manual-link";
  /** Default[]. Immutable trusted-host grants;configuration/calibration/files require idle owned connection. */
  readonly controls?: readonly import("health-codec/local/eyelink").EyeLinkGrant[];
  /** Optional trusted Python module:createDisplay(tracker,sdk),closeDisplay(display). Loaded only by calibrate();no renderer installed or window opened by import/start. */
  readonly graphicsModulePath?: string;
  /** Explicit remote EDF selection and existing local directory. SDK open may close/replace its current file;this host grant authorizes that action. Local publication never overwrites. */
  readonly edf?: {
    readonly remoteName: string;
    readonly localDirectory: string;
    readonly maxBytes?: number;
  };
  /** Absolute trusted helper override for host testing, never accepted through remote common setup. */
  readonly bridgePath?: string;
  /** Demand-only batch default16/hard32. No extra native/JS retention ring. */
  readonly batchRecords?: number;
  /** Reject a pull when SDK reports more queued sample/events than this;default4096/hard16384. Not a limit on SDK internal memory or proof against earlier device loss. */
  readonly maxQueuedRecords?: number;
  /** Idle request lease default30s,1..60s;expiry stops owned recording and exits. No keepalive. */
  readonly leaseMs?: number;
  /** Per-request/startup deadline default10s,1..120s. Cleanup may force termination of only the owned helper. */
  readonly timeoutMs?: number;
  /** Cleanup grace default2s,1ms..30s;endpoint remains locally leased until actual helper exit. */
  readonly closeTimeoutMs?: number;
  readonly signal?: AbortSignal;
}
export interface EyeLinkCloseResult {
  readonly forced: boolean;
  readonly processExited: boolean;
  readonly recordingStopped: boolean;
  /** True only when startRecording returned success;partial failed starts still get a stop attempt. */
  readonly recordingWasStarted: boolean;
  readonly connectionClosed: boolean;
  /** Unchanged SDK close return code,or null if close was not returned/acknowledged. */
  readonly connectionCloseStatus: number | null;
  readonly edfClosed: boolean;
  readonly edfCloseStatus: number | null;
  readonly graphicsClosed: boolean;
  readonly failure?: {
    readonly code: EyeLinkError["code"];
    readonly nativeStatus?: number;
  };
}
export type EyeLinkNativeBatch =
  import("health-codec/local/eyelink").EyeLinkBatch<
    Exclude<import("health-codec/local/eyelink").EyeLinkKind, "raw">
  >;
export interface EyeLinkSession extends EyeLinkConnection {
  /** Native mode/clock/last calibration. modeData stays null until a sample/eye event was read. */
  status(): Promise<import("health-codec/local/eyelink").EyeLinkStatus>;
  /** Finite typed configuration,configuration grant and idle mode required. Commands apply in order,no rollback/retry. Profile remains the initial descriptor. */
  configure(
    value: import("health-codec/local/eyelink").EyeLinkConfiguration,
  ): Promise<
    import("health-codec/local/eyelink").EyeLinkControlResults["configure"]
  >;
  /** Printable ASCII1..255 bytes,messages grant;original SDK sendMessage,not a command. */
  message(value: string): Promise<{ readonly result: number }>;
  /** Owned idle session only;includes file samples/events iff this session opened its pinned EDF. */
  startRecording(): Promise<{ readonly result: 0 }>;
  /** Stop only this session's recording;failed explicit stop is not repeated during cleanup. */
  stopRecording(): Promise<null>;
  /** Calibration grant + trusted display module;native setup menu may calibrate/validate/configure. Original SDK result/message retained;bounded by operation deadline. */
  calibrate(): Promise<
    import("health-codec/local/eyelink").EyeLinkCalibrationResult
  >;
  /** Calibration grant,externally drawn target;draw=0,allow_setup=0. Result27/NO_REPLY/etc retain native meanings. */
  driftCorrect(target: {
    readonly x: number;
    readonly y: number;
  }): Promise<
    import("health-codec/local/eyelink").EyeLinkControlResults["driftCorrect"]
  >;
  /** Files grant,manual idle state;one explicit pinned EDF per connection. May replace an existing remote file per SDK. */
  openDataFile(): Promise<{ readonly result: 0 }>;
  closeDataFile(): Promise<{ readonly result: 0 }>;
  /** Owned closed EDF only. Private EDF-only staging;post-transfer size admission;SHA256;atomic no-replace local publication. SDK disk writes are not hard-quota bounded. */
  transferDataFile(): Promise<
    import("health-codec/local/eyelink").EyeLinkTransferResult
  >;
  readonly ready: Promise<void>;
  readonly lastFailure: EyeLinkError | undefined;
  /** Original demanded link records only;raw optical samples are not supplied by getFloatData. SDK loss markers remain records. */
  read(): Promise<EyeLinkNativeBatch | null>;
  stats(): Readonly<{
    pending: boolean;
    stderrBytes: number;
    processExited: boolean;
    receiveBufferBytes: number;
    /** Number of admitted native records,not source sampling rate. */ records: number;
    /** Observed SDK63 markers,not estimated lost sample count. */ lostMarkers: number;
  }>;
  close(): Promise<EyeLinkCloseResult>;
}
export function createEyeLink(options: EyeLinkOptions): EyeLinkSession;
export function eyeLinkDevice(
  options: Omit<EyeLinkOptions, "signal">,
): ReturnType<typeof eyeLinkSourceDevice<EyeLinkSession>>;
