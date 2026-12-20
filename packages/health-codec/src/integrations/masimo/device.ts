import { pullDevice } from '../../api/pull.js';
import { connectMasimoAscii1 } from './client.js';
import { MasimoError, type MasimoOptions, type MasimoConnection, type MasimoBatch } from './types.js';
type Setup=Partial<Pick<MasimoOptions,'source'|'openPort'>>;
/** Common oxygen/heart-rate getters consume the next monitor record; full native values/status/calendar accompany raw.
 * For correlated families read once through .api.connection().read(). ASCII1 contains no raw optical samples.
 * Host-pinned source/port cannot be retargeted by setup; expected SN is an optional additional comparison.
 */
export function masimoAscii1Device(input:Omit<MasimoOptions,'source'|'openPort'|'signal'>&Partial<Pick<MasimoOptions,'source'|'openPort'>>) {
  const options={...input,...(input.source?{source:{...input.source}}:{})};
  const read=(connection:MasimoConnection)=>connection.read();
  return pullDevice({
    id:'masimo:radical7:service-ascii1',transport:'serial',
    routes:{
      heartRate:{read,select:(batch:MasimoBatch)=>batch.packet.pulseRate},
      oxygenSaturation:{read,select:(batch:MasimoBatch)=>batch.packet.oxygenSaturation},
    },
    connect(values:Setup,signal:AbortSignal) {
      if(options.source&&values.source&&['targetUserId','connectionId','deviceId','transport'].some(k=>options.source![k as keyof typeof options.source]!==values.source![k as keyof typeof values.source]))throw new MasimoError('ownership');
      if(options.openPort&&values.openPort&&options.openPort!==values.openPort)throw new MasimoError('ownership');
      const source=options.source??values.source,openPort=options.openPort??values.openPort;
      if(!source||!openPort)throw new MasimoError('input');
      return connectMasimoAscii1({...options,source,openPort,signal});
    },
  });
}
