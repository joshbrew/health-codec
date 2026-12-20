import type {
  Hl7Message,
  Hl7ParseOptions,
  MllpFrame,
} from "health-codec/clinical/hl7-v2";
export type Hl7LinkErrorCode =
  | "input"
  | "ownership"
  | "tls"
  | "transport"
  | "closed"
  | "aborted"
  | "busy"
  | "deadline"
  | "capacity"
  | "frame"
  | "message"
  | "truncated";
export declare class Hl7LinkError extends Error {
  readonly code: Hl7LinkErrorCode;
  /** unknown means bytes may have been sent; never automatically retry. */ readonly delivery?:
    "not-sent" | "unknown";
  constructor(code: Hl7LinkErrorCode, delivery?: "not-sent" | "unknown");
}
/** Structural Node Socket/TLSSocket boundary; adopting a concrete socket retains its full type on .api.socket. Binary,connected,unclaimed paused-mode sockets only. */
export interface Hl7DuplexSocket {
  readonly destroyed: boolean;
  readonly connecting: boolean;
  readonly readableLength: number;
  readonly readableHighWaterMark: number;
  readonly readableEncoding: string | null;
  readonly readableFlowing?: boolean | null;
  listenerCount(event: string): number;
  readonly encrypted?: boolean;
  readonly authorized?: boolean;
  pause(): unknown;
  read(size: number): Uint8Array | null;
  write(data: Uint8Array, callback: (error?: Error | null) => void): boolean;
  destroy(): unknown;
  setNoDelay(value: boolean): unknown;
  on(event: string, listener: (...args: any[]) => void): unknown;
  once(event: string, listener: (...args: any[]) => void): unknown;
  off(event: string, listener: (...args: any[]) => void): unknown;
}
export interface Hl7LinkOptions {
  readonly signal?: AbortSignal;
  /** Default1MiB,16bytes–16MiB. Same payload ceiling for parsing,framing and outbound messages. */ readonly maxMessageBytes?: number;
  /** Default64KiB,1byte–1MiB; read only this many bytes at a time. */ readonly maxChunkBytes?: number;
  /** Default256KiB,128KiB–16MiB. Adopted readableHighWaterMark must leave64KiB headroom. */ readonly maxBufferedBytes?: number;
  /** Default64,1–4096; coalesced-frame burst cap. */ readonly maxFramesPerChunk?: number;
  /** Default30s,1ms–300s; active read inactivity only,not consumer pause time. */ readonly readTimeoutMs?: number;
  /** Default30s,1ms–300s; cumulative network waiting while a partial frame exists,excluding consumer pauses. */ readonly frameTimeoutMs?: number;
  /** Default10s,1ms–300s; local write callback deadline. */ readonly writeTimeoutMs?: number;
  /** Default2s,1ms–30s; forced=true means native socket close was not confirmed. */ readonly closeTimeoutMs?: number;
  readonly parse?: Omit<Hl7ParseOptions, "maxMessageBytes">;
}
export interface Hl7ReceivedMessage {
  readonly message: Hl7Message;
  readonly frame: MllpFrame;
  /** Host time when the final bytes were read from Node's buffer; not acquisition/first-network-arrival time. */ readonly readTimeMs: number;
}
export interface Hl7Connection<S extends Hl7DuplexSocket = Hl7DuplexSocket> {
  /** Exact owned native socket. External reads/listeners/writes can invalidate managed buffering/order guarantees. */ readonly api: {
    readonly socket: S;
  };
  readonly closed: boolean;
  /** One cursor,one pending next; a second pending next rejects busy. Break/return/EOF closes the connection. Earlier complete frames precede framing errors,with socket already closed. */ readonly messages: AsyncIterableIterator<Hl7ReceivedMessage>;
  /** Validates one complete unframed ER7 message. Resolves only local write completion,never peer acceptance,ACK or durability. One write pending; no queue,retry or ACK matching loop. */
  send(
    payload: Uint8Array,
  ): Promise<{ readonly status: "written"; readonly bytes: number }>;
  stats(): Readonly<{
    closed: boolean;
    bufferedSocketBytes: number;
    pendingFrameBytes: number;
    reading: boolean;
    writing: boolean;
  }>;
  close(): Promise<{ forced: boolean }>;
}
/** Caller owns listen,address/peer authorization and connection count. TLS sockets must already report encrypted/authorized; server adoption therefore requires actual client-auth policy. */
export declare function adoptHl7V2Socket<S extends Hl7DuplexSocket>(
  socket: S,
  options: Hl7LinkOptions & { readonly security: "plain" | "tls" },
): Hl7Connection<S>;
export type Hl7Endpoint =
  | { readonly security: "plain"; readonly host: string; readonly port: number }
  | {
      readonly security: "tls";
      readonly host: string;
      readonly port: number;
      readonly servername?: string;
      readonly ca?: string | Uint8Array | readonly (string | Uint8Array)[];
      readonly cert?: string | Uint8Array;
      readonly key?: string | Uint8Array;
    };
/** Opens exactly one configured peer; plain TCP is explicitly unencrypted. TLS>=1.2 always checks certificate/hostname. Host supplies trust/client material,never certificate file paths. */
export declare function connectHl7V2(
  options: Hl7LinkOptions & {
    readonly endpoint: Hl7Endpoint;
    readonly connectTimeoutMs?: number;
  },
): Promise<Hl7Connection>;
