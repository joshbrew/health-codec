import type {NeonConnectedSensor,NeonStreamPort,NeonTimeEcho,NeonStatusSocket} from 'health-codec/local/neon';
export interface NeonNodeStreamOptions {
  /** Selected Companion IP or DNS hostname; advertised stream IP must resolve to this exact host. */readonly host:string;
  readonly localAddress?:string;readonly timeoutMs?:number;readonly closeTimeoutMs?:number;
  readonly maxQueuedPackets?:number;readonly maxQueuedBytes?:number;readonly maxControlBytes?:number;
  /** Explicitly choose an SDP payload type if automatic sensor/media selection is ambiguous. */readonly payloadType?:number;
}
/** No network I/O at construction. Each selected source opens owned RTSP TCP + even/odd RTP/RTCP UDP sockets; Node workers supported.
 * UDP delivery is not reliable; sensor sequence diagnostics retain observed gaps/reordering. TCP interleaved and tunneled WebSocket streams need a separate host driver. */
export function createNeonNodeStreamFactory(options:NeonNodeStreamOptions):(sensor:NeonConnectedSensor,signal:AbortSignal)=>Promise<NeonStreamPort>;
/** One explicit time echo; host must be an IP and port selected from the pinned phone status. Millisecond OS clock by default. */
export function measureNeonTimeOffset(options:{readonly host:string;readonly port:number;readonly signal?:AbortSignal;readonly timeoutMs?:number;readonly clockMs?:()=>bigint}):Promise<NeonTimeEcho>;
/** Inject into client.watchStatus: native262144-byte frame cap, verified TLS for wss,no redirects or compression. */
export function openNeonStatusSocket(url:string):NeonStatusSocket;
