import {BitalinoError} from './codec.js';
import type {BitalinoPort} from './client.js';
import {openSerialBytePort,type SerialPortLike} from '../../transports/serial/byte-port.js';
import {BytePortError} from '../../local/ports.js';
export type BitalinoSerialPort=SerialPortLike;
/** BITalino's115200-baud boundary uses the shared exclusively owned serial lifecycle. */
export function openBitalinoSerialPort(native:BitalinoSerialPort,options:{signal?:AbortSignal;timeoutMs?:number;closeTimeoutMs?:number;clock?:()=>number}={}):BitalinoPort {
  const map=(e:unknown):never=>{throw e instanceof BytePortError?new BitalinoError(e.code):e;};
  try{const port=openSerialBytePort(native,{...options,baudRate:115200}),ready=port.ready.catch(map);void ready.catch(()=>{});
    return Object.freeze({ready,get closed(){return port.closed;},read:()=>port.read().catch(map),write:(bytes:Uint8Array)=>port.write(bytes).catch(map),close:()=>port.close()});
  }catch(e){return map(e);}
}
