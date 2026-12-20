import { openByteSession } from '../../local/byte-session.js';
import { createMasimoAscii1Decoder } from './codec.js';
import { MasimoError, type MasimoOptions, type MasimoConnection } from './types.js';
/** Read-only selected dock output. Host confirms ASCII1,9600/8N1/no handshaking and line delimiter.
 * No port chooser, configuration writes, cloud calls, SDK downloads or autonomous polling.
 */
export async function connectMasimoAscii1(input:MasimoOptions):Promise<MasimoConnection> {
  const options={...input};
  if(options.expectedSerialNumber!==undefined&&!/^\d{1,32}$/.test(options.expectedSerialNumber))throw new MasimoError('input');
  return openByteSession(options,createMasimoAscii1Decoder(options),(packet,meta)=>{
    if(options.expectedSerialNumber!==undefined&&packet.serialNumber!==options.expectedSerialNumber)throw new MasimoError('ownership');
    return {...meta,packet};
  },1,MasimoError);
}
