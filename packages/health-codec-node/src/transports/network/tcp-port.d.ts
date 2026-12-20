import type { ReadBytePort, BytePortOptions } from "health-codec/local/ports";
export interface TcpAdoptOptions extends BytePortOptions {
  /** Read deadline in ms;null permits an indefinitely idle owned read. Cancellation,capacity and close still apply. Defaults to timeoutMs. */ readonly readTimeoutMs?:
    number | null;
  /** Paused-mode TCP buffering; default1MiB. A violating source closes visibly. */ readonly maxBufferedBytes?: number;
}
export interface TcpPortOptions extends TcpAdoptOptions {
  /** Explicit IP literal from trusted host configuration. No DNS. */ readonly host: string;
  readonly port: number;
}
/** Structural hint surface;no @types/node installation required. adoptTcpPort retains a
 * caller's concrete Socket subtype. Runtime adoption requires a real connected node:net Socket. */
export interface TcpSocket {
  readonly destroyed: boolean;
  readonly connecting: boolean;
  readonly readable: boolean;
  readonly writable: boolean;
  readonly remoteAddress?: string;
  readonly remotePort?: number;
  readonly readableLength: number;
  readonly readableHighWaterMark: number;
  readonly readableEncoding: string | null;
  readonly readableFlowing: boolean | null;
  readonly encrypted?: boolean;
  on(event: string, listener: (...args: any[]) => void): unknown;
  off(event: string, listener: (...args: any[]) => void): unknown;
  listenerCount(event: string): number;
  pause(): unknown;
  read(size: number): Uint8Array | null;
  write(bytes: Uint8Array, callback: (error?: Error | null) => void): unknown;
  destroy(): unknown;
  setNoDelay(value: boolean): unknown;
}
/** Runtime acceptance requires a node:net Server,already listening,without another connection listener. */
export interface TcpServer {
  readonly listening: boolean;
  on(event: string, listener: (...args: any[]) => void): unknown;
  off(event: string, listener: (...args: any[]) => void): unknown;
  listenerCount(event: string): number;
}
export interface TcpAcceptOptions extends TcpAdoptOptions {
  /** Exact native remoteAddress literal;IPv4-mapped IPv6 is not silently normalized. This is a route filter,not device authentication. */
  readonly peerAddress: string;
  /** Maximum rejected peers per accept,default4,max256. */ readonly maxRejectedConnections?: number;
}
export interface TcpBytePort<
  S extends TcpSocket = TcpSocket,
> extends ReadBytePort {
  readonly api: { readonly socket: () => S };
  write(bytes: Uint8Array, options?: { signal?: AbortSignal }): Promise<void>;
}
/** Raw TCP; run device decoding/DSP in a caller-owned worker or isolated native host. Writes acknowledge local socket I/O,not device receipt. */
export function openTcpPort(options: TcpPortOptions): TcpBytePort;
/** Take ownership only after validation. Connected,paused,binary,plain TCP;no flowing reader,other data/readable listener or second adoption. */
export function adoptTcpPort<S extends TcpSocket>(
  socket: S,
  options?: TcpAdoptOptions,
): TcpBytePort<S>;
/** Await one authorized peer connection. The listener belongs to the caller and remains open
 * after success/failure;close it explicitly in the host. timeoutMs bounds acceptance;signal
 * remains the accepted port lifetime signal. Reads and writes are demand-driven. */
export function acceptTcpPort(
  server: TcpServer,
  options: TcpAcceptOptions,
): Promise<TcpBytePort>;
