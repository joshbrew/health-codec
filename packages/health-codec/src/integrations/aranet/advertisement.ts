import{AranetError,type AranetModel,type AranetQuantity}from'./types.js';
import{aranetModels}from'./codec.js';
import{aranetQuantity,aranetTemperature,aranetPressure,aranetHumidity2}from'./quantity.js';
interface AdvertisementBase{readonly batteryPercent:number;readonly intervalSeconds:number;readonly ageSeconds:number;readonly counter:number}
export interface Aranet4AdvertisementValues extends AdvertisementBase{readonly co2:AranetQuantity<'ppm'>;readonly temperature:AranetQuantity<'degC'>;readonly pressure:AranetQuantity<'hPa'>;readonly humidity:AranetQuantity<'%'>;readonly statusCode:number}
export interface Aranet2AdvertisementValues extends AdvertisementBase{readonly temperature:AranetQuantity<'degC'>;readonly humidity:AranetQuantity<'%'>;readonly statusBits:number;readonly humidityStatus:number;readonly temperatureStatus:number}
export interface AranetRadiationAdvertisementValues extends AdvertisementBase{
  /** Advertisement's unsigned32 fields,not the GATT unsigned64 counters. */
  readonly doseTotalNSv:number;readonly accumulationSeconds:number;
  /** Native unsigned16 nSv/h advertisement rate,not the history10nSv/h word encoding. */
  readonly doseRateNSvPerHour:number;
}
export interface AranetRadonAdvertisementValues extends AdvertisementBase{readonly radon:AranetQuantity<'Bq/m3'>;readonly pressure:AranetQuantity<'hPa'>;readonly statusCode:number}
export type AranetAdvertisementValues<M extends AranetModel>=M extends'aranet4'?Aranet4AdvertisementValues:M extends'aranet2'?Aranet2AdvertisementValues:M extends'radiation'?AranetRadiationAdvertisementValues:M extends'radon-plus'?AranetRadonAdvertisementValues&{readonly temperature:AranetQuantity<'degC'>;readonly humidity:AranetQuantity<'%'>}:AranetRadonAdvertisementValues;
export interface AranetAdvertisement<M extends AranetModel=AranetModel>{readonly model:M;readonly manufacturerId:1794;
  /** Manufacturer payload only:company ID bytes and BLE AD length/type are excluded. */
  readonly raw:Uint8Array;readonly flags:{readonly raw:number;readonly disconnected:boolean;readonly calibrationState:number;readonly dfuActive:boolean;readonly smartHomeEnabled:boolean};
  /** Raw firmware header bytes retained;no inferred cross-generation version numbering. */
  readonly firmwareBytes:Uint8Array;readonly values:AranetAdvertisementValues<M>|null;
}
/** Pure manufacturer-payload decode. Requires company0x0702 and explicit model,never a name/length guess.
 * Does not scan,pair,open GATT,start a worker,merge with GATT values or authenticate an advertiser.
 * Aranet4 has no model prefix;other selected Home payloads have explicit1/2/3 tags.
 */
export function decodeAranetAdvertisement<M extends AranetModel>(model:M,input:{readonly manufacturerId:number;readonly data:Uint8Array}):AranetAdvertisement<M>{
  if(!aranetModels.includes(model)||!input||input.manufacturerId!==0x0702)throw new AranetError('input');const data=input.data,offset=model==='aranet4'?0:1;
  if(!(data instanceof Uint8Array)||data.length<offset+5||data.length>64)throw new AranetError('format');const raw=data.slice(),v=new DataView(raw.buffer),u=(o:number)=>v.getUint16(o,true);
  if(offset&&raw[0]!==(model==='aranet2'?1:model==='radiation'?2:3))throw new AranetError('format');
  const flags=raw[offset],smartHomeEnabled=(flags&0x20)!==0,base={model,manufacturerId:1794 as const,raw,flags:{raw:flags,disconnected:!!(flags&1),calibrationState:flags>>2&3,dfuActive:!!(flags&0x10),smartHomeEnabled},firmwareBytes:raw.slice(offset+1,offset+5)};
  if(!smartHomeEnabled)return{...base,values:null};
  if(raw.length!==(model==='aranet4'?22:24))throw new AranetError('format');
  const common={batteryPercent:raw[model==='aranet4'?15:17],intervalSeconds:u(model==='aranet4'?17:19),ageSeconds:u(model==='aranet4'?19:21),counter:raw[model==='aranet4'?21:23]};
  let values:unknown;
  if(model==='aranet4')values={...common,co2:aranetQuantity(u(8),'ppm',1,!!(u(8)&0x8000)),temperature:aranetTemperature(u(10)),pressure:aranetPressure(u(12)),humidity:aranetQuantity(raw[14],'%'),statusCode:raw[16]};
  else if(model==='aranet2'){const statusBits=raw[18];values={...common,temperature:aranetTemperature(u(10)),humidity:aranetHumidity2(u(14)),statusBits,humidityStatus:statusBits&3,temperatureStatus:statusBits>>2&3};}
  else if(model==='radiation')values={...common,doseTotalNSv:v.getUint32(6,true),accumulationSeconds:v.getUint32(10,true),doseRateNSvPerHour:u(14)};
  else values={...common,radon:aranetQuantity(u(8),'Bq/m3',1,u(8)>=0x1f00),pressure:aranetPressure(u(12)),statusCode:raw[18],...(model==='radon-plus'?{temperature:aranetTemperature(u(10)),humidity:aranetHumidity2(u(14))}:{})};
  return{...base,values:values as AranetAdvertisementValues<M>};
}
