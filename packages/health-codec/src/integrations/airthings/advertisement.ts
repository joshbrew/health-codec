import{AirthingsError}from'./error.js';
export type AirthingsAdvertisedModel='wave-gen1'|'wave-mini'|'wave-plus'|'wave-radon'|'wave-enhance-eu'|'wave-enhance-us'|'corentium-home2';
export interface AirthingsAdvertisement{readonly manufacturerId:820;readonly raw:Uint8Array;readonly model:AirthingsAdvertisedModel|null;readonly serial:string|null;readonly flags:number|null;readonly connectivity:'bluetooth'|'smartlink'|null;
  /** Coarse native state,not a battery percentage. Unknown/unpopulated stays null. */
  readonly batteryState:'full'|'low'|'limited'|'stopped'|null;readonly shouldPoll:boolean;readonly identity:'advertisement-not-authenticated';
}
/** Pure manufacturer0x0334 payload metadata. No environmental readings,scan loop or mode mutation is inferred. */
export function decodeAirthingsAdvertisement(input:{readonly manufacturerId:number;readonly data:Uint8Array}):AirthingsAdvertisement{
  if(!input||input.manufacturerId!==820)throw new AirthingsError('input');if(!(input.data instanceof Uint8Array)||input.data.length<4||input.data.length>64)throw new AirthingsError('format');const raw=input.data.slice(),v=new DataView(raw.buffer),text=String(v.getUint32(0,true)),serial=text.length===10?text:null,code=serial?.slice(0,4),models:Record<string,AirthingsAdvertisedModel>={'2900':'wave-gen1','2920':'wave-mini','2930':'wave-plus','2950':'wave-radon'},model=code&&models[code]||serial?.startsWith('321')&&'wave-enhance-eu'||serial?.startsWith('322')&&'wave-enhance-us'||serial?.startsWith('325')&&'corentium-home2'||null;
  const flags=raw.length>=6&&(model==='wave-plus'||model==='wave-radon')&&v.getUint16(4,true)!==0x5aa5?v.getUint16(4,true):null,connectivity=flags===null?null:flags&0x1000?'smartlink':'bluetooth',batteryState=flags===null?null:(['full','low','limited','stopped']as const)[flags>>>8&3];
  return{manufacturerId:820,raw,model,serial,flags,connectivity,batteryState,shouldPoll:connectivity!=='smartlink'&&batteryState!=='stopped',identity:'advertisement-not-authenticated'};
}
