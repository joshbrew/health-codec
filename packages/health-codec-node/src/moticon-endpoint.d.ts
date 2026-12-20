import type { SourceIdentity } from "health-codec";
import type {
  MoticonEndpointSession,
  MoticonEndpointMapping,
} from "health-codec/local/moticon-endpoint";
import { moticonEndpointDevice } from "health-codec/local/moticon-endpoint";
export interface MoticonEndpointTcpBinding {
  /** Explicit local IP literal. IPv6 is IPv6-only;no DNS/discovery. */
  readonly localAddress: string;
  /** 0 selects an OS-assigned port;read the actual port through native tcp().address(). */
  readonly localPort: number;
  /** Required IP literal of the authorized sender;optional source port. This filter is not TLS or authenticated device identity. */
  readonly remote: { readonly address: string; readonly port?: number };
  /** Default1MiB,min64KiB,max16MiB checked Node readable buffer. HWM backpressure is soft;OS/native buffers are separate. */
  readonly maxBufferedBytes?: number;
}
export interface MoticonEndpointTcpOptions extends MoticonEndpointTcpBinding {
  /** Default64KiB,max1MiB per read. No message queue/prefetch;core may retain one unconsumed chunk. */
  readonly maxChunkBytes?: number;
  /** Default15s,max300s for bind and each demand read;no background idle/accept timer after bind. */
  readonly timeoutMs?: number;
  /** Default2s,max30s for acknowledged socket/listener close. */
  readonly closeTimeoutMs?: number;
  readonly signal?: AbortSignal;
}
export interface MoticonEndpointTcpStats {
  readonly listening: boolean;
  readonly closed: boolean;
  readonly connected: boolean;
  readonly peer: Readonly<{ address: string; port: number }> | null;
  readonly rejectedPeers: number;
  readonly deliveredBytes: number;
  readonly deliveredChunks: number;
  readonly bufferedBytes: number;
  readonly maxBufferedBytes: number;
}
export interface MoticonEndpointTcpPort {
  /** Resolves when listening;does not attest a connected phone or a compatible SDK schema. */
  readonly ready: Promise<void>;
  readonly closed: boolean;
  address(): Readonly<{ address: string; port: number }>;
  stats(): Readonly<MoticonEndpointTcpStats>;
  /** One read at a time;host dequeue receipt,not acquisition time. EOF/abort/deadline are terminal. No automatic reconnect. */
  read(): Promise<{
    readonly bytes: Uint8Array;
    readonly receivedTimeMs: number;
  }>;
  /** Settles pending reads and waits for native listener and all accepted/rejected sockets,or reports forced. Never stops the phone/sensor. */
  close(): Promise<{ readonly forced: boolean }>;
}
export interface MoticonEndpointNodeOptions {
  readonly profile: "opengo-guide-3.4-u16be";
  /** Host-attested wearer/device identity;use a fresh connectionId for a new session. */
  readonly source: SourceIdentity;
  readonly tcp: MoticonEndpointTcpBinding;
  /** Payload cap0..65535;all payloads opaque protobuf until matching vendor schemas are supplied. */
  readonly maxMessageBytes?: number;
  readonly timeoutMs?: number;
  readonly closeTimeoutMs?: number;
  readonly maxChunkBytes?: number;
  readonly signal?: AbortSignal;
}
export interface MoticonEndpointNodeSession extends MoticonEndpointSession {
  /** Native read-only transport diagnostics. Do not interleave tcp().read() with session/common getters:one shared byte cursor. */
  tcp(): MoticonEndpointTcpPort;
}
/** Immediate explicit listener handle;await ready before address. Does not load a backend or schema. */
export function openMoticonEndpointTcpPort(
  options: MoticonEndpointTcpOptions,
): MoticonEndpointTcpPort;
/** Resolves when listening. Receive phone messages through read;does not start device acquisition. */
export function createMoticonEndpointNode(
  options: MoticonEndpointNodeOptions,
): Promise<MoticonEndpointNodeSession>;
/** Few-line common activity/profile registration. Only empty setup is accepted;binding,peer,source and limits stay host-owned. Native .api.connection().tcp() is retained. */
export function moticonEndpointDeviceNode<
  const M extends MoticonEndpointMapping,
>(
  mapping: M,
  options: MoticonEndpointNodeOptions,
): ReturnType<
  typeof moticonEndpointDevice<
    M,
    Record<string, never>,
    MoticonEndpointNodeSession
  >
>;
