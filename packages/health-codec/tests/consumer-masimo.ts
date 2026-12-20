import {createHealthApi} from '../dist/api/index.js';
import {masimoAscii1Device,type MasimoPort,type MasimoAscii1Packet} from '../dist/local/masimo.js';
declare const port:MasimoPort;
const definition=masimoAscii1Device({profile:'radical7-service-4649a',lineEnding:'crlf',
  source:{targetUserId:'u',connectionId:'c',deviceId:'monitor',transport:'serial'},openPort:()=>port});
const monitor=createHealthApi({monitor:definition}).device('monitor');
await monitor.start({});
const r=await monitor.getOxygenSaturation();
if(r.status==='ok') {
  const oxygen:number|null=r.data.oxygenSaturation.value;
  const units:'%'=r.data.oxygenSaturation.unit;
  const native:MasimoAscii1Packet=r.raw.packet;
  const year:number=native.calendar.yearOfCentury;
  const alarm:string=native.native.alarm;
  void [oxygen,units,year,alarm];
  // @ts-expect-error Unresolved device local calendar is not a UTC timestamp.
  native.calendar.timeMs;
}
const native=await monitor.api.connection().read();
const co:number|null=native.packet.carboxyhemoglobin.value;
const stopped:false|undefined=monitor.api.lastCloseResult?.nativeAcquisitionStopped;
// @ts-expect-error The selected ASCII output has no optical waveform.
monitor.getPpg();
// @ts-expect-error Native tools use the canonical .api property.
monitor.specific;
// @ts-expect-error No inference from another vendor wire mode.
masimoAscii1Device({profile:'mightysat',lineEnding:'crlf'});
// @ts-expect-error Caller confirms the delimiter bytes explicitly.
masimoAscii1Device({profile:'radical7-service-4649a'});
void [co,stopped];
