import {
  emWaveSessionDevice,
  type EmWaveDeviceOptions,
} from "health-codec/files/heartmath-emdb";
export type EmWaveDatabaseErrorCode =
  | "input"
  | "format"
  | "metadata"
  | "sequence"
  | "unsupported"
  | "ownership"
  | "backend-missing"
  | "backend-version"
  | "device"
  | "capacity"
  | "deadline"
  | "busy"
  | "backend"
  | "aborted"
  | "closed";
export class EmWaveDatabaseError extends Error {
  readonly code: EmWaveDatabaseErrorCode;
  readonly nativeStatus?: number;
  constructor(code: EmWaveDatabaseErrorCode, nativeStatus?: number);
}
export type EmWaveDatabaseOptions<P extends boolean = false> = Omit<
  EmWaveDeviceOptions<Record<string, never>, P>,
  "open"
> & {
  /** Explicit trusted absolute database path;not opened on import/construction. */ readonly path: string;
  /** Host-installed Python3.11+ with stdlib SQLite incremental BLOB support. No interpreter/SDK is downloaded or bundled. */ readonly pythonExecutable: string;
  /** Default30s,1..60s idle child lease;expiry releases the snapshot,no automatic keepalive/reconnect. */ readonly leaseMs?: number;
  /** Default512MiB,max64GiB main-file bound before open. Does not bound existing SQLite WAL sidecars. */ readonly maxDatabaseBytes?: number;
  /** Default1million,max10million approximate SQLite VM steps per operation. */ readonly maxSqlSteps?: number;
};
export interface EmWaveDatabaseInfo {
  readonly profile: "emwave-db9-incremental";
  readonly pythonVersion: string;
  readonly sqliteVersion: string;
  readonly schemaSha256: string;
  readonly columns: 35;
  readonly rowIdBits: 64;
  readonly readOnly: true;
  readonly snapshot: "single-read-transaction";
  readonly textEncoding: "utf-8" | "utf-16-le" | "utf-16-be";
  readonly testRecId: bigint;
  readonly clientRecId: bigint;
  readonly leaseMs: number;
}
export interface EmWaveDatabaseStats {
  readonly rangeCalls: number;
  readonly blobBytesRead: number;
  readonly maxRangeBytes: number;
  readonly openBlobHandles: number;
  readonly sqlSteps: number;
  readonly clientReadAttempts: 0;
  readonly metadataUtf8Bytes: number;
  readonly transport: Readonly<{
    pending: boolean;
    stderrBytes: number;
    processExited: boolean;
    receiveBufferBytes: number;
    pendingOperations: number;
    maxPendingOperations: 16;
  }>;
}
export interface EmWaveDatabaseTools {
  /** Request-channel state only. Use lastCloseReceipt to distinguish acknowledged database/BLOB disposal from forced process termination. */
  readonly closed: boolean;
  /** Sanitized provider failure,including runtime capability failures;available before readiness. */ readonly lastFailure:
    EmWaveDatabaseError | undefined;
  /** Full native child acknowledgment;missing fields mean no such acknowledgment was received. */ readonly lastCloseReceipt:
    | Readonly<{
        forced: boolean;
        processExited: boolean;
        databaseClosed?: boolean;
        blobHandlesClosed?: number;
        readOnly?: boolean;
      }>
    | undefined;
  /** Checked runtime/schema/owner/session receipt for the current open snapshot. Throws closed before readiness/after disconnect;does not read sensor bytes. */
  metadata(): EmWaveDatabaseInfo;
  /** One explicit bounded diagnostic request,not a poller. Counts actual raw BLOB bytes,range calls and pending requests;never advances the common sensor cursor. */
  stats(): Promise<EmWaveDatabaseStats>;
}
type Definition<P extends boolean> = ReturnType<
  typeof emWaveSessionDevice<Record<string, never>, P>
>;
/** Same selected native/common getters on a read-only SQLite snapshot in one isolated stdlib child.
 * Honors actual VersionTable/schema/client/session/Endian;one bulk native request per block. No account table,arbitrary SQL,live controls or current-format inference.
 * parser.maxBlockBytes defaults1MiB,max4MiB here to fit canonical health-wire v1. getPpg requires explicit ppg:true and stored Pulse.
 */
export function emWaveDatabaseDevice<const P extends boolean = false>(
  options: EmWaveDatabaseOptions<P>,
): Omit<Definition<P>, "api"> & {
  readonly api: Definition<P>["api"] & { database(): EmWaveDatabaseTools };
};
