import {NeonError} from './models.js';
import {neonBytes} from './codec.js';
export interface NeonTimeEcho {
  readonly clientSendMs:bigint;readonly clientReceiveMs:bigint;readonly serverMs:bigint;readonly roundTripMs:bigint;
  /** Exact offset = client midpoint minus server. Divide this numerator by2; no offset is applied to readings automatically. */
  readonly offsetNumeratorMs:bigint;readonly offsetDenominator:2;readonly raw:Uint8Array;
}
export function encodeNeonTimeEcho(clientSendMs:bigint):Uint8Array {if(typeof clientSendMs!=='bigint'||clientSendMs<0n||clientSendMs>0xffffffffffffffffn)throw new NeonError('input');const out=new Uint8Array(8);new DataView(out.buffer).setBigUint64(0,clientSendMs);return out;}
/** Symmetric transport estimate only; no synchronization accuracy or OS clock stability is guaranteed. */
export function decodeNeonTimeEcho(input:Uint8Array,clientSendMs:bigint,clientReceiveMs:bigint):NeonTimeEcho {
  encodeNeonTimeEcho(clientSendMs);encodeNeonTimeEcho(clientReceiveMs);const raw=neonBytes(input,16);if(raw.length!==16)throw new NeonError('format');const d=new DataView(raw.buffer);if(d.getBigUint64(0)!==clientSendMs)throw new NeonError('ownership');if(clientReceiveMs<clientSendMs)throw new NeonError('format');const serverMs=d.getBigUint64(8);
  return {clientSendMs,clientReceiveMs,serverMs,roundTripMs:clientReceiveMs-clientSendMs,offsetNumeratorMs:clientSendMs+clientReceiveMs-2n*serverMs,offsetDenominator:2,raw};
}
