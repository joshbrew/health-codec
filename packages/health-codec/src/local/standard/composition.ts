import {Reader,flagsKnown,receipt,quantity,type Quantity,type StandardMeasurement,type DeviceDateTime} from './values.js';
export interface BodyCompositionReading extends StandardMeasurement {
  readonly kind:'body-composition';readonly imperial:boolean;readonly morePackets:boolean;readonly bodyFat:Quantity;readonly deviceTime?:DeviceDateTime;readonly deviceUserId?:number;
  readonly basalMetabolism?:Quantity;readonly musclePercentage?:Quantity;readonly muscleMass?:Quantity;readonly fatFreeMass?:Quantity;readonly softLeanMass?:Quantity;readonly bodyWaterMass?:Quantity;
  /** The dated supplement contradicts itself on impedance scale. Raw is always retained; value stays null unless the host explicitly selects a scale. */
  readonly impedance?:{readonly raw:number;readonly value:number|null;readonly unit:'Ohm';readonly ohmsPerCount:.01|.1|undefined};
  readonly weight?:Quantity;readonly height?:Quantity;
}
export interface BodyCompositionLayout {readonly impedanceOhmsPerCount?:.01|.1;}
/** One native fragment, not a silently merged full composition. Multiple Packet Measurement flag remains explicit. */
export function decodeBodyComposition(data:DataView,layout:BodyCompositionLayout={},receivedTimeMs=Date.now()):BodyCompositionReading{
  if(layout.impedanceOhmsPerCount!==undefined&&layout.impedanceOhmsPerCount!==.01&&layout.impedanceOhmsPerCount!==.1)throw new TypeError('Explicit impedance scale must be0.01 or0.1Ohm/count');
  const r=new Reader(data),flags=r.u16();flagsKnown(flags,0x1fff);receipt(receivedTimeMs);const imperial=Boolean(flags&1),mass=()=>quantity(r.u16(),imperial?.01:.005,imperial?'lb':'kg');
  const result:BodyCompositionReading={kind:'body-composition',flags,receivedTimeMs,imperial,morePackets:Boolean(flags&4096),bodyFat:quantity(r.u16(),.1,'%',65535),
    ...(flags&2?{deviceTime:r.date()}:{}),...(flags&4?{deviceUserId:r.u8()}:{}),...(flags&8?{basalMetabolism:quantity(r.u16(),1,'kJ')}:{}),...(flags&16?{musclePercentage:quantity(r.u16(),.1,'%')}:{}),
    ...(flags&32?{muscleMass:mass()}:{}),...(flags&64?{fatFreeMass:mass()}:{}),...(flags&128?{softLeanMass:mass()}:{}),...(flags&256?{bodyWaterMass:mass()}:{}),
    ...(flags&512?{impedance:(()=>{const raw=r.u16();return {raw,value:layout.impedanceOhmsPerCount===undefined?null:raw*layout.impedanceOhmsPerCount,unit:'Ohm' as const,ohmsPerCount:layout.impedanceOhmsPerCount};})()}:{}),
    ...(flags&1024?{weight:mass()}:{}),...(flags&2048?{height:quantity(r.u16(),imperial?.1:.001,imperial?'in':'m')}:{})};r.end();return result;
}
export interface BodyCompositionFeatures {readonly kind:'body-composition';readonly supported:number;readonly weightResolutionCode:number;readonly heightResolutionCode:number;}
export function decodeBodyCompositionFeatures(data:DataView):BodyCompositionFeatures{const r=new Reader(data),supported=r.u32();r.end();return {kind:'body-composition',supported,weightResolutionCode:supported>>>11&15,heightResolutionCode:supported>>>15&7};}
