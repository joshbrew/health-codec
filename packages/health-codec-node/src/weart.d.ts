import type { WeartFrame, WeartDecoderStats } from 'health-codec/local/weart';
import type { WeartControlState, WeartEndpointQuarantine } from './weart-controls.js';
import type { WeartDeviceClose } from './weart-session.js';
export { weartEndpointState, recoverWeartEndpoint } from './weart-controls.js';
export type WeartTcpErrorCode = 'input' | 'busy' | 'aborted' | 'deadline' | 'transport' | 'closed' | 'capacity' | 'format' | 'truncated' | 'identity' | 'unsupported' | 'state' | 'quarantined';
export class WeartTcpError extends Error {
  readonly code: WeartTcpErrorCode;
  /** Available after selected-owner setup reached a socket and then failed cleanup/readiness. */ readonly closeResult?: WeartDeviceClose;
  constructor(code: WeartTcpErrorCode);
}
export interface WeartTcpSource {
  readonly targetUserId: string;
  readonly connectionId: string;
  /** Caller-assigned endpoint label, not a verified glove MAC/hand. No device selection or filtering is inferred. */
  readonly deviceId: string;
}
export interface WeartTcpOptions {
  /** IP literal only; default127.0.0.1. No DNS, discovery, TLS or authentication. */
  readonly host?: string;
  /** Middleware/WEART App native default13031. */ readonly port?: number;
  readonly source: WeartTcpSource;
  /** Cancels startup, pending reads/queries and the entire socket lifetime. */ readonly signal?: AbortSignal;
  /** Defaults10000ms;1..300000. */ readonly connectTimeoutMs?: number;
  /** Per read, not a whole-session idle timer. Defaults15000ms;1..300000. */ readonly readTimeoutMs?: number;
  /** Incomplete frame deadline from the first consumed byte;trickle data does not extend it. Defaults15000ms. */ readonly frameTimeoutMs?: number;
  /** Local TCP query write deadline, not a middleware response deadline. Defaults5000ms. */ readonly writeTimeoutMs?: number;
  /** Socket shutdown/worker-exit bound. Defaults2000ms;1..30000. */ readonly closeTimeoutMs?: number;
  /** Undelimited payload cap,defaults1MiB;1..16MiB. */ readonly maxFrameBytes?: number;
  /** Native read size,defaults64KiB;1..1MiB,<=maxBufferedBytes. */ readonly maxChunkBytes?: number;
  /** Checked Node readable buffer cap,defaults1MiB;1KiB..16MiB. OS buffers and temporary native read overshoot are separate. */ readonly maxBufferedBytes?: number;
  /** Fail closed if one read decodes more frames;defaults1024;1..16384. */ readonly maxFramesPerRead?: number;
}
export interface WeartTcpEndpoint {
  readonly host: string;
  readonly port: number;
  readonly remoteAddress: string;
  readonly remotePort: number;
}
export interface WeartTcpBatch {
  /** One-based delivered batch sequence, not a device packet/sample counter. */ readonly sequence: number;
  /** Host clock when the completing socket chunk was consumed. Not a hardware/acquisition timestamp. */ readonly receivedTimeMs: number;
  /** Worker performance.now() when that chunk was consumed;not interchangeable with another process clock. */ readonly receivedMonotonicMs: number;
  readonly source: WeartTcpSource;
  /** Full native frames,unknown records included. Raw buffers are transferred once from the worker. */ readonly frames: readonly WeartFrame[];
}
export interface WeartStatusQuery {
  readonly type: 'MW_GET_STATUS' | 'WA_GET_STATUS' | 'DEVICES_GET_STATUS';
  /** Explicit integer native envelope timestamp. No response correlation is inferred. */ readonly ts: number;
}
export interface WeartQueryReceipt {
  readonly type: WeartStatusQuery['type'];
  readonly bytes: number;
  readonly writtenTimeMs: number;
  /** Socket write callback only;not a native,physical or correlated response acknowledgement. */ readonly acknowledgement: 'local-tcp-write-only';
}
export interface WeartTcpClose {
  readonly reason: WeartTcpErrorCode | 'eof';
  /** Worker termination or controlled cleanup uncertainty. Does not assert physical confirmation. */ readonly forced: boolean;
  /** Controlled-owner transport termination fallback alone;separate from actuator uncertainty. */ readonly transportForced?: boolean;
  /** Worker observed its socket close;no actuator stop acknowledgement is implied. */ readonly socketClosed: boolean;
  readonly workerExited: true;
  /** Present only for a controlled selected owner. Software state;not physical acknowledgement. */ readonly control?: WeartControlState;
  readonly quarantine?: WeartEndpointQuarantine | null;
}
export interface WeartTcpStats {
  readonly workerThreadId: number;
  readonly workerExited: boolean;
  readonly pendingReads: number;
  readonly pendingQueries: number;
  readonly deliveredBatches: number;
  readonly deliveredFrames: number;
  /** Final decoder statistics when terminal status reached the owner;not a per-read IPC poll. */
  readonly decoder?: WeartDecoderStats & { readonly batches: number; /** Explicit status-query requests;guardian rounds have their own count. */ readonly queryWrites: number; readonly guardianPolls: number; readonly nativeWriteCalls: number; readonly nativeWriteBytes: number; readonly peakPendingWrites: number; readonly workerThreadId: number };
}
export interface WeartTcpConnection extends AsyncIterable<WeartTcpBatch> {
  readonly source: WeartTcpSource;
  readonly endpoint: WeartTcpEndpoint;
  readonly closed: boolean;
  /** Resolves after worker exit,including EOF,abort or failure. Never rejects. */ readonly closedPromise: Promise<WeartTcpClose>;
  /** One pending read;concurrent reads reject busy. Clean EOF returnsnull;errors reject and close the endpoint. */
  read(): Promise<WeartTcpBatch | null>;
  /** Three allowlisted status queries only,one pending query alongside one pending read.
   * Replies arrive unmodified through read();echoes/timestamps are not assigned correlation semantics.
   * Start/stop/raw-feed/calibration/heat/force/texture/exit/disconnect and arbitrary bytes are unavailable.
   */
  sendQuery(query: WeartStatusQuery): Promise<WeartQueryReceipt>;
  stats(): WeartTcpStats;
  /** Idempotent,interrupts pending work and waits for worker exit. Sends no native actuator/global stop command. */
  close(): Promise<WeartTcpClose>;
}
/** Explicit opt-in Node worker and socket. No vendor SDK/runtime or native-addon dependency.
 * One reservation per IP/port in this loaded module realm until worker exit,not cross-process exclusivity.
 * Passive telemetry only:an external authorized owner must already have enabled the desired native feeds.
 * Iterator break closes the connection. Await callbacks in the loop to preserve bounded backpressure.
 */
export function connectWeartTcp(options: WeartTcpOptions): Promise<WeartTcpConnection>;
