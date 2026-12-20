import type {
  OpenIgtLinkOptions,
  OpenIgtMessage,
} from "health-codec/clinical/openigtlink";
import type { TcpBytePort } from "./ports.js";
export interface OpenIgtTcpOptions extends OpenIgtLinkOptions {
  /** Explicit host-authorized IP literal; no discovery,DNS,TLS or scanner SDK is inferred. */ readonly host: string;
  readonly port: number;
  readonly signal?: AbortSignal;
  /** Default1MiB,64KiB–16MiB; Node readable backpressure and visible overflow. */ readonly maxBufferedBytes?: number;
  /** Default10s,1ms–300s. */ readonly connectTimeoutMs?: number;
  /** Default30s,1ms–300s; active read inactivity only. */ readonly readTimeoutMs?: number;
  /** Default30s,1ms–300s; cumulative active network waiting on a partial message,excluding consumer pause. */ readonly frameTimeoutMs?: number;
  /** Default2s,1ms–30s; confirmation of native socket cleanup. */ readonly closeTimeoutMs?: number;
}
export interface OpenIgtTcpConnection {
  /** Exact owned native byte port. Its explicit raw writes can issue controls and are outside this read-only message workflow. No controls are sent by the wrapper. */ readonly api: {
    readonly port: TcpBytePort;
  };
  readonly closed: boolean;
  /** One cursor,one pending next. Raw bytes and native device clock remain in message; readTimeMs is final host-buffer-read time,not acquisition time. */
  readonly messages: AsyncIterableIterator<
    Readonly<{ message: OpenIgtMessage; readTimeMs: number }>
  >;
  stats(): Readonly<{
    closed: boolean;
    reading: boolean;
    pendingBytes: number;
    capacityBytes: number;
    expectedBytes: number;
    failed: boolean;
  }>;
  /** Cancels pending and buffered delivery. forced=true means native cleanup was not confirmed within its deadline. */ close(): Promise<{
    forced: boolean;
  }>;
}
/** Independent read-only IMAGE/TRANSFORM/opaque stream; no automatic start/stop request,reconnect,frame dropping,volume assembly,model capability or modality inference. Only the selected Node TCP route loads on connection. */
export declare function connectOpenIgtLink(
  options: OpenIgtTcpOptions,
): Promise<OpenIgtTcpConnection>;
