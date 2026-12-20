import type {CortexSocket} from 'health-codec/local/emotiv';
export interface CortexNodeSocketOptions {
  /** Host-provided trusted CA PEM(s). No CA file is read/bundled and no global certificate store is changed. */
  readonly ca?:string|Uint8Array;
  readonly allowRemote?:boolean;readonly maxMessageBytes?:number;readonly handshakeTimeoutMs?:number;
}
/** Secure ws-based factory; hostname/certificate verification is always on. Optional package's existing ws dependency only. */
export function createCortexNodeSocketFactory(options?:CortexNodeSocketOptions):(url:string)=>CortexSocket;
