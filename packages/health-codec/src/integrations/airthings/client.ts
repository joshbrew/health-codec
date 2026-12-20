import{createSource}from'../../core/index.js';
import{openAirthingsSession}from'./session.js';
import{AirthingsError,type AirthingsWaveModel,type AirthingsOptions,type AirthingsConnection,type AirthingsGen1Field,type AirthingsReading,type AirthingsCurrent}from'./types.js';
import{airthingsProfile,airthingsUuids,airthingsGen1Characteristics,decodeAirthingsCurrent,decodeAirthingsGen1}from'./codec.js';
import{airthingsWaveAssembler,decodeAirthingsDiagnostics,decodeAirthingsSubVersion}from'./diagnostics.js';
const integer=(v:number,min:number,max:number)=>{if(!Number.isSafeInteger(v)||v<min||v>max)throw new AirthingsError('input');return v;};
const keys=new Set(['model','targetUserId','connectionId','gen1Services','expectedSerial','bluetoothReady','diagnostics','device','bluetooth','signal','clock','operationTimeoutMs','minReadIntervalMs']);
export function airthingsOptions<M extends AirthingsWaveModel>(input:AirthingsOptions<M>):AirthingsOptions<M>{
  if(!input||typeof input!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(input)))throw new AirthingsError('input');const out:Record<string,unknown>={};for(const k of Reflect.ownKeys(input)){const d=Object.getOwnPropertyDescriptor(input,k)!;if(typeof k!=='string'||!keys.has(k)||!d.enumerable||!('value'in d))throw new AirthingsError('input');out[k]=d.value;}
  const o=out as unknown as AirthingsOptions<M>,profile=airthingsProfile(o.model,o.gen1Services);if(profile.gen1Services)out.gen1Services=profile.gen1Services;
  integer(o.operationTimeoutMs??10000,1,60000);integer(o.minReadIntervalMs??1000,0,3600000);if(o.bluetoothReady!==undefined&&typeof o.bluetoothReady!=='boolean'||o.diagnostics!==undefined&&(typeof o.diagnostics!=='boolean'||o.model==='wave-gen1')||o.clock!==undefined&&typeof o.clock!=='function'||o.signal!==undefined&&!(o.signal instanceof AbortSignal)||o.expectedSerial!==undefined&&(typeof o.expectedSerial!=='string'||!/^\d{10}$/.test(o.expectedSerial)||!o.expectedSerial.startsWith(profile.modelCode)))throw new AirthingsError('input');
  createSource({targetUserId:o.targetUserId,connectionId:o.connectionId,deviceId:'pending',transport:'bluetooth'});return out as unknown as AirthingsOptions<M>;
}
/** Owned Wave session. Current-only by default;diagnostics discovery and requests are explicitly opt-in. */
export async function connectAirthings<const M extends AirthingsWaveModel>(input:AirthingsOptions<M>):Promise<AirthingsConnection<M>>{
  const o=airthingsOptions(input),profile=airthingsProfile(o.model,o.gen1Services);if(o.bluetoothReady===false)throw new AirthingsError('unsupported');
  const command=o.model==='wave-plus'?'b42e2d06-ade7-11e4-89d3-123b93f75cba':o.model==='wave-mini'?'b42e3ef4-ade7-11e4-89d3-123b93f75cba':'b42e50d8-ade7-11e4-89d3-123b93f75cba';
  const session=await openAirthingsSession(o,{modelCode:profile.modelCode,filterService:o.model==='wave-gen1'?airthingsUuids.gen1Service:profile.service,services:[profile.service,...Object.values(profile.gen1Services??{})],channels:[o.diagnostics?{id:'diagnostics',writeWithResponse:true,protocol:{service:profile.service,command,response:command,maxWriteBytes:9,maxNotifyBytes:512}}:{id:'current',notify:false,protocol:{service:profile.service,command:profile.characteristic,response:profile.characteristic,maxWriteBytes:1,maxNotifyBytes:20}}]});let sequence=0;
  return Object.freeze({get closed(){return session.closed;},ready:Promise.resolve(),source:session.source,profile,
    current:()=>session.transaction(async()=>{await session.pace();let current:AirthingsCurrent<M>;
      if(o.model==='wave-gen1'){const fields:Record<string,unknown>={},raw:Record<string,{receivedTimeMs:number;raw:Uint8Array}>={};for(const[field,service]of Object.entries(profile.gen1Services!)){const b=await session.read(service,airthingsGen1Characteristics[field as AirthingsGen1Field],7),decoded=decodeAirthingsGen1(field as AirthingsGen1Field,b);raw[field]={receivedTimeMs:session.clock(),raw:decoded.raw};fields[field]=decoded.value;}current={model:o.model,...fields,raw}as unknown as AirthingsCurrent<M>;
      }else current=decodeAirthingsCurrent(o.model as Exclude<M,'wave-gen1'>,await session.read(profile.service,profile.characteristic,20))as AirthingsCurrent<M>;
      session.markRead();return{source:session.source,receivedTimeMs:session.clock(),sequence:sequence++,current}as AirthingsReading<M>;
    }),
    information:(field:'model'|'serial'|'firmware'|'hardware'|'manufacturer')=>{if(!['model','serial','firmware','hardware','manufacturer'].includes(field))return Promise.reject(new AirthingsError('input'));return session.transaction(()=>session.information(field));},
    ...(o.model==='wave-gen1'?{}:{diagnostics:()=>{if(!o.diagnostics)return Promise.reject(new AirthingsError('unsupported'));return session.transaction(async()=>decodeAirthingsDiagnostics(o.model as Exclude<M,'wave-gen1'>,await session.exchange(Uint8Array.of(0x6d),airthingsWaveAssembler(o.model==='wave-mini'?34:30))));}}),
    ...(!['wave-plus','wave-radon'].includes(o.model)?{}:{subChipVersion:()=>{if(!o.diagnostics)return Promise.reject(new AirthingsError('unsupported'));let packets=0;return session.transaction(async()=>decodeAirthingsSubVersion(await session.exchange(Uint8Array.of(0x72,1,0,0,0,0,0,0,0),b=>{if(++packets>64)throw new AirthingsError('capacity');return b[0]===0x72?b:null;})));}}),close:session.close,
  })as unknown as AirthingsConnection<M>;
}
