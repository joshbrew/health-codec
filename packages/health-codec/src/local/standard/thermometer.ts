import {Reader,flagsKnown,receipt,type StandardMeasurement,type DeviceDateTime,type Decimal16} from './values.js';
export interface Decimal32 {readonly raw:number;readonly value:number|null;readonly status:Decimal16['status'];}
/** IEEE11073 medfloat32 (signed24-bit mantissa and signed8-bit base10 exponent), not IEEE754 float32. */
export function decodeMedFloat32(raw:number):Decimal32{
  if(!Number.isInteger(raw)||raw<0||raw>0xffffffff)throw new RangeError('medfloat32 requires uint32');
  const m=raw&0xffffff,exp=raw>>>24,exponent=exp&128?exp-256:exp;
  const special:Partial<Record<number,Decimal16['status']>>={0x7fffff:'nan',0x800000:'not-at-resolution',0x7ffffe:'positive-infinity',0x800002:'negative-infinity',0x800001:'reserved'};
  const status=special[m];return status?{raw,value:null,status}:{raw,value:(m&0x800000?m-0x1000000:m)*10**exponent,status:'valid'};
}
export interface TemperatureReading extends StandardMeasurement {readonly kind:'temperature';readonly temperature:Decimal32;readonly unit:'degC'|'degF';readonly deviceTime?:DeviceDateTime;readonly temperatureType?:number;}
/** Final or intermediate Health Thermometer measurement. Device calendar/type and unavailable/special values remain distinct from zero. */
export function decodeTemperature(data:DataView,receivedTimeMs=Date.now()):TemperatureReading{
  const r=new Reader(data),flags=r.u8();flagsKnown(flags,7);receipt(receivedTimeMs);
  const result:TemperatureReading={kind:'temperature',flags,receivedTimeMs,temperature:decodeMedFloat32(r.u32()),unit:flags&1?'degF':'degC',...(flags&2?{deviceTime:r.date()}:{}),...(flags&4?{temperatureType:r.u8()}:{})};r.end();return result;
}
