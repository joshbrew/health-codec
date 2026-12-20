import {Reader,receipt,type Decimal16,type DeviceDateTime} from './values.js';
export interface GlucoseReading {
  readonly kind:'glucose';readonly flags:number;readonly receivedTimeMs:number;readonly sequenceNumber:number;readonly baseTime:DeviceDateTime;readonly timeOffsetMinutes?:number;
  /** Native SFLOAT base units from GLS1.0.1, never relabelled as clinical display units. */
  readonly concentration?:Decimal16;readonly unit:'kg/L'|'mol/L';readonly sampleType?:number;readonly sampleLocation?:number;readonly sensorStatus?:number;readonly contextFollows:boolean;
  /** Future trailing bytes are retained; unknown RFU flags/status/nibbles do not erase known fields. */
  readonly extensions:Uint8Array;
}
const tail=(r:Reader)=>{const result=new Uint8Array(r.data.buffer,r.data.byteOffset+r.offset,r.data.byteLength-r.offset).slice();r.offset=r.data.byteLength;return result;};
/** Glucose Service1.0.1 base units take precedence over inconsistent display-unit wording in GSS flag descriptions. */
export function decodeGlucose(data:DataView,receivedTimeMs=Date.now()):GlucoseReading{
  const r=new Reader(data),flags=r.u8();receipt(receivedTimeMs);const sequenceNumber=r.u16(),baseTime=r.date(),timeOffsetMinutes=flags&1?r.i16():undefined;
  let concentration:Decimal16|undefined,sampleType:number|undefined,sampleLocation:number|undefined;
  if(flags&2){concentration=r.sf();const loc=r.u8();sampleType=loc&15;sampleLocation=loc>>>4;}
  return {kind:'glucose',flags,receivedTimeMs,sequenceNumber,baseTime,...(timeOffsetMinutes===undefined?{}:{timeOffsetMinutes}),...(concentration?{concentration,sampleType,sampleLocation}:{}),unit:flags&4?'mol/L':'kg/L',...(flags&8?{sensorStatus:r.u16()}:{}),contextFollows:Boolean(flags&16),extensions:tail(r)};
}
export interface GlucoseContextReading {
  readonly kind:'glucose-context';readonly flags:number;readonly receivedTimeMs:number;readonly sequenceNumber:number;readonly extendedFlags?:number;
  readonly carbohydrate?:{readonly id:number;readonly quantity:Decimal16;readonly unit:'kg'};readonly meal?:number;readonly tester?:number;readonly health?:number;
  readonly exercise?:{readonly seconds:number;readonly intensityPercent:number};readonly medication?:{readonly id:number;readonly quantity:Decimal16;readonly unit:'kg'|'L'};readonly hba1cPercent?:Decimal16;readonly extensions:Uint8Array;
}
/** Context remains a separate sequence-linked record. No cross-user/device merge or implicit mmol/L/mg/dL conversion. */
export function decodeGlucoseContext(data:DataView,receivedTimeMs=Date.now()):GlucoseContextReading{
  const r=new Reader(data),flags=r.u8();receipt(receivedTimeMs);const sequenceNumber=r.u16(),extendedFlags=flags&128?r.u8():undefined;
  const carbohydrate=flags&1?{id:r.u8(),quantity:r.sf(),unit:'kg' as const}:undefined,meal=flags&2?r.u8():undefined,th=flags&4?r.u8():undefined;
  const exercise=flags&8?{seconds:r.u16(),intensityPercent:r.u8()}:undefined,medication=flags&16?{id:r.u8(),quantity:r.sf(),unit:flags&32?'L' as const:'kg' as const}:undefined,hba1cPercent=flags&64?r.sf():undefined;
  return {kind:'glucose-context',flags,receivedTimeMs,sequenceNumber,...(extendedFlags===undefined?{}:{extendedFlags}),...(carbohydrate?{carbohydrate}:{}),...(meal===undefined?{}:{meal}),...(th===undefined?{}:{tester:th&15,health:th>>>4}),...(exercise?{exercise}:{}),...(medication?{medication}:{}),...(hba1cPercent?{hba1cPercent}:{}),extensions:tail(r)};
}
export interface GlucoseFeatures {readonly kind:'glucose';readonly supported:number;}
export function decodeGlucoseFeatures(data:DataView):GlucoseFeatures{const r=new Reader(data),supported=r.u16();r.end();return {kind:'glucose',supported};}

/** Bluetooth E2E CRC: reflected0x1021/0x8408,seed0xffff,no final XOR,little-endian wire. GSS sample3e010203040506070809 =>0x2f01. */
export function bluetoothE2eCrc(data:DataView):number{
  let crc=65535;for(let at=0;at<data.byteLength;at++){crc^=data.getUint8(at);for(let bit=0;bit<8;bit++)crc=crc&1?(crc>>>1)^0x8408:crc>>>1;}return crc;
}
function checked(data:DataView,crcRequired:boolean){
  if(!crcRequired)return data;if(data.byteLength<2)throw new RangeError('Truncated E2E CRC');
  const body=new DataView(data.buffer,data.byteOffset,data.byteLength-2);if(bluetoothE2eCrc(body)!==data.getUint16(data.byteLength-2,true))throw new Error('Bluetooth E2E CRC mismatch');return body;
}
export interface CgmFeatures {readonly kind:'cgm';readonly supported:number;readonly sampleType:number;readonly sampleLocation:number;readonly crcSupported:boolean;readonly crcRaw:number;}
/** Feature has an always-present CRC slot; validate it only when E2E support is advertised. */
export function decodeCgmFeatures(data:DataView):CgmFeatures{
  const r=new Reader(data),supported=r.u24(),loc=r.u8(),crcRaw=r.u16();r.end();const crcSupported=Boolean(supported&4096);checked(data,crcSupported);return {kind:'cgm',supported,sampleType:loc&15,sampleLocation:loc>>>4,crcSupported,crcRaw};
}
export interface CgmRecord {
  readonly size:number;readonly flags:number;readonly concentration:Decimal16;readonly unit:'mg/dL';readonly timeOffsetMinutes:number;
  readonly status?:number;readonly calibrationTemperatureStatus?:number;readonly warningStatus?:number;readonly trend?:Decimal16;readonly trendUnit:'mg/dL/min';readonly qualityPercent?:Decimal16;readonly crcRaw?:number;readonly extensions:Uint8Array;
}
export interface CgmReading {readonly kind:'cgm';readonly receivedTimeMs:number;readonly records:readonly CgmRecord[];}
/** Decode every size-delimited record atomically. Features must be read first; CRC policy is never guessed from remaining length. */
export function decodeCgm(data:DataView,features:CgmFeatures,receivedTimeMs=Date.now()):CgmReading{
  const all=new Reader(data);receipt(receivedTimeMs);if(!features||features.kind!=='cgm'||typeof features.crcSupported!=='boolean')throw new TypeError('Read CGM features before measurement');
  const records:CgmRecord[]=[];
  while(all.offset<data.byteLength){const size=data.getUint8(all.offset);if(size<6)throw new RangeError('Invalid CGM record size');const at=all.take(size),record=new DataView(data.buffer,data.byteOffset+at,size),body=checked(record,features.crcSupported),r=new Reader(body);r.u8();const flags=r.u8(),concentration=r.sf(),timeOffsetMinutes=r.u16();
    const status=flags&128?r.u8():undefined,calibrationTemperatureStatus=flags&64?r.u8():undefined,warningStatus=flags&32?r.u8():undefined;
    const trend=flags&1?r.sf():undefined,qualityPercent=flags&2?r.sf():undefined;
    records.push({size,flags,concentration,unit:'mg/dL',timeOffsetMinutes,...(status===undefined?{}:{status}),...(calibrationTemperatureStatus===undefined?{}:{calibrationTemperatureStatus}),...(warningStatus===undefined?{}:{warningStatus}),...(trend?{trend}:{}),trendUnit:'mg/dL/min',...(qualityPercent?{qualityPercent}:{}),...(features.crcSupported?{crcRaw:record.getUint16(size-2,true)}:{}),extensions:tail(r)});
  }
  if(!records.length)throw new RangeError('At least one CGM record required');return {kind:'cgm',receivedTimeMs,records};
}
export interface CgmSessionStart {readonly deviceTime:DeviceDateTime;readonly timezoneQuarterHours:number|null;readonly timezoneRaw:number;readonly daylightOffsetRaw:number;}
/** Device calendar and signed quarter-hour timezone; unknown-128 remains null. No inferred UTC clock or absent DST rule. */
export function decodeCgmSessionStart(data:DataView,features:CgmFeatures):CgmSessionStart{
  const r=new Reader(checked(data,features.crcSupported)),deviceTime=r.date(),tz=r.u8(),timezoneRaw=tz&128?tz-256:tz,daylightOffsetRaw=r.u8();r.end();
  if(timezoneRaw!==-128&&(timezoneRaw< -48||timezoneRaw>56))throw new RangeError('Invalid CGM timezone');return {deviceTime,timezoneQuarterHours:timezoneRaw===-128?null:timezoneRaw,timezoneRaw,daylightOffsetRaw};
}
export function decodeCgmStatus(data:DataView,features:CgmFeatures){const r=new Reader(checked(data,features.crcSupported)),timeOffsetMinutes=r.u16(),status=r.u8(),calibrationTemperatureStatus=r.u8(),warningStatus=r.u8();r.end();return {timeOffsetMinutes,status,calibrationTemperatureStatus,warningStatus};}
export function decodeCgmRunTime(data:DataView,features:CgmFeatures){const r=new Reader(checked(data,features.crcSupported)),minutes=r.u16();r.end();return {minutes};}
