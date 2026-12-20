import { arrusDevice as definition } from "health-codec/clinical/arrus";
import type {
  UltrasoundConnection,
  UltrasoundLimits,
  UltrasoundSource,
} from "health-codec/clinical/arrus";
/** Minimal structural Node socket; no @types/node dependency for browser consumers. */
export interface ArrusSocket {
  readonly destroyed: boolean;
  readonly connecting: boolean;
  readonly readableEnded: boolean;
  readonly readableLength: number;
  readonly readableHighWaterMark: number;
  readonly readableEncoding?: string | null;
  readonly readableFlowing?: boolean | null;
  readonly encrypted?: boolean;
  readonly authorized?: boolean;
  on(event: string, listener: (...args: any[]) => void): unknown;
  once(event: string, listener: (...args: any[]) => void): unknown;
  off(event: string, listener: (...args: any[]) => void): unknown;
  listenerCount(event: string): number;
  pause(): unknown;
  read(size: number): Uint8Array | null;
  destroy(): unknown;
  setNoDelay(value: boolean): unknown;
}
export interface ArrusEndpoint {
  readonly security: "plain" | "tls";
  readonly host: string;
  readonly port: number;
  readonly ca?: string | Uint8Array | readonly (string | Uint8Array)[];
  readonly cert?: string | Uint8Array;
  readonly key?: string | Uint8Array;
  /** Defaults to host. Certificate verification is always enabled. */ readonly servername?: string;
}
export interface ArrusLinkOptions {
  readonly codec?: UltrasoundLimits;
  /** Whole active frame deadline, default 30000ms, max 300000. No timer while the consumer is idle. */ readonly timeoutMs?: number;
  readonly signal?: AbortSignal;
}
export interface ArrusConnectOptions extends ArrusLinkOptions {
  readonly endpoint: ArrusEndpoint;
  readonly connectTimeoutMs?: number;
}
export interface ArrusNodeConnection<
  S extends ArrusSocket = ArrusSocket,
> extends UltrasoundConnection {
  /** Actual owned source/socket. Writing/control is not part of the managed receive protocol. Never read from the socket concurrently. */
  readonly api: { readonly source: UltrasoundSource & { readonly socket: S } };
}
export declare const arrusExporterPath: string;
export declare function connectArrus(
  options: ArrusConnectOptions,
): Promise<ArrusNodeConnection>;
export declare function adoptArrusSocket<S extends ArrusSocket>(
  socket: S,
  options: ArrusLinkOptions & { readonly security: "plain" | "tls" },
): ArrusNodeConnection<S>;
export declare function arrusDevice(): ReturnType<
  typeof definition<ArrusConnectOptions, ArrusNodeConnection>
>;
