import{AirthingsError}from'./error.js';import type{AirthingsPackedModel}from'./types.js';
export interface AirthingsWaveDiagnostics{readonly model:AirthingsPackedModel;readonly raw:Uint8Array;readonly statusByte:number;readonly batteryMillivolts:number;readonly batteryVolts:number;
  /** Device-native chip fields only;missing/unreported versions stay null,no inferred chip build/version. */
  readonly versions:{readonly msp?:string|null;readonly ble?:string|null;readonly sub?:string|null};
}
export interface AirthingsSubVersion{readonly raw:Uint8Array;readonly statusByte:number|null;readonly version:string|null;readonly outcome:'reported'|'unreported'|'device-error'}
const dotted=(a:number,b:number,c:number)=>a===0&&b===0&&c===0?null:`${a}.${b}.${c}`;
const semantic=(word:number)=>word===0xffffffff?null:dotted(word>>>24,word>>>16&255,word>>>8&255);
function msp(deviceType:number,word:number){if(word===65535)return null;if(deviceType===2&&[0x0798,0x1e98,0x03c8,0x04c8].includes(word))return`${2010+(word&15)}-${String(word>>>4&15).padStart(2,'0')}-${String(word>>>8).padStart(2,'0')}`;return dotted(word>>>14,word>>>8&63,word>>>6&3);}
/** Native6D self-check response. Byte1 is retained without inventing a status/acknowledgement meaning. */
export function decodeAirthingsDiagnostics(model:AirthingsPackedModel,input:Uint8Array):AirthingsWaveDiagnostics{
  if(!['wave-plus','wave-radon','wave-mini'].includes(model))throw new AirthingsError('input');if(!(input instanceof Uint8Array)||input.length!==(model==='wave-mini'?34:30)||input[0]!==0x6d)throw new AirthingsError('format');const raw=input.slice(),v=new DataView(raw.buffer),batteryMillivolts=v.getUint16(26,true);
  return{model,raw,statusByte:raw[1],batteryMillivolts,batteryVolts:batteryMillivolts/1000,versions:model==='wave-mini'?{ble:semantic(v.getUint32(6,true)),sub:semantic(v.getUint32(18,true))}:{msp:msp(raw[6],v.getUint16(8,true))}};
}
/** Native72 SUB1 response. Unknown/unsupported shapes retain raw and return unreported,not fabricated versions. */
export function decodeAirthingsSubVersion(input:Uint8Array):AirthingsSubVersion{
  if(!(input instanceof Uint8Array)||input.length<1||input.length>512||input[0]!==0x72)throw new AirthingsError('format');const raw=input.slice();if(raw.length!==6)return{raw,statusByte:raw.length>1?raw[1]:null,version:null,outcome:'unreported'};const version=dotted(raw[2],raw[3],raw[4]),unreported=version===null||raw[2]===255||raw[3]===255||raw.slice(2).every((v,i)=>v===[0x30,0x30,0x30,0x31][i]);return{raw,statusByte:raw[1],version:unreported?null:raw[1]===0?version:null,outcome:unreported?'unreported':raw[1]===0?'reported':'device-error'};
}
/** Bounded byte-concatenated Wave notification response;strict target length,no repeated concatenation. */
export function airthingsWaveAssembler(expectedBytes:number,firstCommand=0x6d){if(!Number.isInteger(expectedBytes)||expectedBytes<1||expectedBytes>512)throw new AirthingsError('input');let length=0,count=0;const parts:Uint8Array[]=[];return(bytes:Uint8Array):Uint8Array|null=>{if(++count>64)throw new AirthingsError('capacity');if(!(bytes instanceof Uint8Array)||!bytes.length||length+bytes.length>expectedBytes)throw new AirthingsError('format');if(!parts.length&&bytes[0]!==firstCommand)throw new AirthingsError('format');parts.push(bytes.slice());length+=bytes.length;if(length<expectedBytes)return null;const raw=new Uint8Array(length);let at=0;for(const p of parts){raw.set(p,at);at+=p.length;}return raw;};}
