import type {
  PcdConnection,
  PcdParseOptions,
  PcdDefinition,
} from "health-codec/clinical/ihe-pcd";
import type {
  Hl7Connection,
  Hl7DuplexSocket,
  Hl7Endpoint,
  Hl7LinkOptions,
} from "health-codec-node/hl7-v2";
export interface PcdNodeConnection<
  S extends Hl7DuplexSocket = Hl7DuplexSocket,
> extends PcdConnection {
  /** Actual managed transport/socket. Explicit native writes (e.g. approved ACKs) belong here;no ACK is generated or sent automatically. External reads invalidate managed ordering/buffering. */ readonly api: {
    readonly transport: Hl7Connection<S>;
  };
}
export interface PcdNodeOptions extends Hl7LinkOptions {
  readonly endpoint: Hl7Endpoint;
  readonly connectTimeoutMs?: number;
  readonly codec?: PcdParseOptions;
}
/** One explicitly configured TCP/verified TLS peer. No hidden backend,discovery,retry,polling,cache or automatic acknowledgement. */
export declare function connectPcd(
  options: PcdNodeOptions,
): Promise<PcdNodeConnection>;
/** Host owns listening,peer authorization and connection count. Adopting TLS requires the socket to have verified client authentication. */
export declare function adoptPcdSocket<S extends Hl7DuplexSocket>(
  socket: S,
  options: Hl7LinkOptions & {
    readonly security: "plain" | "tls";
    readonly codec?: PcdParseOptions;
  },
): PcdNodeConnection<S>;
/** Claim an existing owned HL7 cursor exactly once;the original decoded message/bytes are reused. */
export declare function pcdConnection<S extends Hl7DuplexSocket>(
  transport: Hl7Connection<S>,
  codec?: PcdParseOptions,
): PcdNodeConnection<S>;
/** Common events report/stream;select multiple typed metrics from one report with selectPcdMetrics. */
export declare function pcdDevice(): PcdDefinition<
  PcdNodeOptions,
  PcdNodeConnection
>;
