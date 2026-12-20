import{AranetError,type AranetModel,type AranetCurrent,type AranetQuantity,type AranetRadonAverage,type AranetProfile}from'./types.js';
import{aranetQuantity as q,aranetTemperature,aranetPressure,aranetHumidity2}from'./quantity.js';
export const aranetModels=Object.freeze(['aranet4','aranet2','radiation','radon-plus','radon-one']as const);
const uuid=(n:string)=>`f0cd${n}-95da-4f4b-9ac8-aa55d312af0c`;
export const aranetUuids=Object.freeze({service:'0000fce0-0000-1000-8000-00805f9b34fb',legacyService:uuid('1400'),command:uuid('1402'),current4:uuid('1503'),current4Extended:uuid('3001'),currentOther:uuid('1504'),state:uuid('1401'),totalReadings:uuid('2001'),interval:uuid('2002'),historyV1:uuid('2003'),age:uuid('2004'),historyV2:uuid('2005'),informationService:'0000180a-0000-1000-8000-00805f9b34fb'});
export function aranetProfile<M extends AranetModel>(model:M,service:'current'|'legacy'='current',format:'extended'|'basic'='extended',notificationHistory=false):AranetProfile<M>{
  if(!aranetModels.includes(model)||!['current','legacy'].includes(service)||!['extended','basic'].includes(format)||model!=='aranet4'&&(service==='legacy'||format==='basic'))throw new AranetError('input');
  if(typeof notificationHistory!=='boolean'||notificationHistory&&!['aranet4','aranet2'].includes(model))throw new AranetError('input');
  return Object.freeze({model,service:service==='current'?aranetUuids.service:aranetUuids.legacyService,currentCharacteristic:model==='aranet4'?format==='basic'?aranetUuids.current4:aranetUuids.current4Extended:aranetUuids.currentOther,identity:'host-selected-model',historyProtocol:'v2',notificationHistoryEnabled:notificationHistory,rawWaveforms:false});
}
const average=(v:DataView,o:number):AranetRadonAverage=>{const raw=v.getUint32(o+4,true),progress=raw>=0xff000000;return{timeSeconds:v.getUint32(o,true),raw,valueBqM3:progress?null:raw,progress:progress?raw&0xffffff:null};};
/** Selected GATT value layout only (not manufacturer advertisements). Exact lengths and model tags are checked.
 * Wire reference:Anrijs/Aranet4-Python414079c;independent bounded TypeScript decoder,see source.json/NOTICE.
 * Twentieth-degree raw resolution is retained;invalid bits do not become -1 and Plus zeros are not discarded.
 */
export function decodeAranetCurrent<M extends AranetModel>(model:M,input:Uint8Array,format:'extended'|'basic'='extended'):AranetCurrent<M>{
  aranetProfile(model,'current',format);const length=model==='aranet4'?format==='basic'?9:13:model==='aranet2'?12:model==='radiation'?28:47;
  if(!(input instanceof Uint8Array)||input.byteLength!==length)throw new AranetError('format');
  // The pinned unsigned/flag reference and other implementations disagree on negative temperatures.
  // Retain ambiguous high-bit encodings as null/raw until an exact firmware contract is established.
  const raw=input.slice(),v=new DataView(raw.buffer),u=(o:number)=>v.getUint16(o,true),temp=(o:number)=>aranetTemperature(u(o)),pressure=(o:number)=>aranetPressure(u(o)),humidity=(o:number)=>aranetHumidity2(u(o));
  if(model==='aranet4')return{model,raw,batteryPercent:v.getUint8(7),co2:q(u(0),'ppm',1,(u(0)&0x8000)!==0),temperature:temp(2),pressure:pressure(4),humidity:q(v.getUint8(6),'%'),statusCode:v.getUint8(8),...(format==='extended'?{intervalSeconds:u(9),ageSeconds:u(11)}:{})}as unknown as AranetCurrent<M>;
  if(u(0)!==(model==='aranet2'?2:model==='radiation'?4:3))throw new AranetError('format');
  const base={model,raw,intervalSeconds:u(2),ageSeconds:u(4),batteryPercent:v.getUint8(6)};
  if(model==='aranet2'){const statusBits=v.getUint8(11);return{...base,temperature:temp(7),humidity:humidity(9),statusBits,temperatureStatus:statusBits>>2&3,humidityStatus:statusBits&3}as unknown as AranetCurrent<M>;}
  if(model==='radiation')return{...base,doseRateNSvPerHour:v.getUint32(7,true),doseTotalNSv:v.getBigUint64(11,true),accumulationSeconds:v.getBigUint64(19,true),statusBits:v.getUint8(27)}as unknown as AranetCurrent<M>;
  const radon=v.getUint32(13,true);return{...base,radon:q(radon,'Bq/m3',1,radon>=0x1f00),pressure:pressure(9),statusCode:v.getUint8(17),averages:{hours24:average(v,18),days7:average(v,26),days30:average(v,34)},...(model==='radon-plus'?{temperature:temp(7),humidity:humidity(11)}:{})}as unknown as AranetCurrent<M>;
}
