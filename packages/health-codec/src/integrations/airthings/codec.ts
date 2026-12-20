import{AirthingsError,type AirthingsWaveModel,type AirthingsPackedModel,type AirthingsCurrent,type AirthingsQuantity,type AirthingsGen1Field,type AirthingsGen1Result,type AirthingsGen1Services,type AirthingsProfile}from'./types.js';
export const airthingsWaveModels=Object.freeze(['wave-gen1','wave-mini','wave-plus','wave-radon']as const);
const sig=(s:string)=>`0000${s}-0000-1000-8000-00805f9b34fb`,at=(s:string)=>`b42e${s}-ade7-11e4-89d3-123b93f75cba`;
export const airthingsUuids=Object.freeze({informationService:sig('180a'),model:sig('2a24'),serial:sig('2a25'),firmware:sig('2a26'),hardware:sig('2a27'),manufacturer:sig('2a29'),gen1Service:at('1f6e'),miniService:at('3882'),plusService:at('1c08'),radonService:at('4a8e'),miniData:at('3b98'),plusData:at('2a68'),radonData:at('4dcc')});
export const airthingsGen1Characteristics=Object.freeze({temperature:sig('2a6e'),humidity:sig('2a6f'),radonShortTerm:at('01aa'),radonLongTerm:at('0a4c'),calendar:sig('2a08'),lightMotion:at('1348')});
export function airthingsProfile<M extends AirthingsWaveModel>(model:M,services?:AirthingsGen1Services):AirthingsProfile<M>{
  if(!airthingsWaveModels.includes(model))throw new AirthingsError('input');let gen1Services:AirthingsGen1Services|undefined;
  if(model==='wave-gen1'){
    if(!services||typeof services!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(services)))throw new AirthingsError('input');const selected:Record<string,string>={};
    for(const k of Reflect.ownKeys(services)){const d=Object.getOwnPropertyDescriptor(services,k)!;if(typeof k!=='string'||!Object.hasOwn(airthingsGen1Characteristics,k)||!d.enumerable||!('value'in d)||typeof d.value!=='string'||!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(d.value))throw new AirthingsError('input');selected[k]=d.value.toLowerCase();}
    if(['temperature','humidity','radonShortTerm','radonLongTerm'].some(k=>!selected[k]))throw new AirthingsError('input');gen1Services=Object.freeze(selected)as unknown as AirthingsGen1Services;
  }else if(services!==undefined)throw new AirthingsError('input');
  const specs={'wave-gen1':['2900',gen1Services?.temperature??airthingsUuids.gen1Service,airthingsGen1Characteristics.temperature],'wave-mini':['2920',airthingsUuids.miniService,airthingsUuids.miniData],'wave-plus':['2930',airthingsUuids.plusService,airthingsUuids.plusData],'wave-radon':['2950',airthingsUuids.radonService,airthingsUuids.radonData]}as const;
  return Object.freeze({model,modelCode:specs[model][0],service:specs[model][1],characteristic:specs[model][2],...(gen1Services?{gen1Services}:{}),identity:'native-model-code-not-authenticated',historyImplemented:false,atomImplemented:false,cloudImplemented:false});
}
function quantity<U extends string>(raw:number,value:number,unit:U,min:number,max:number,missing=false,dependency=false):AirthingsQuantity<U>{const reason=dependency?'missing-humidity':missing?'not-available':value<min||value>max?'range':undefined;return{raw,value:reason?null:value,unit,valid:reason===undefined,...(reason?{reason}:{})};}
const radon=(raw:number)=>quantity(raw,raw,'Bq/m3',0,16383),light=(raw:number,missing=false)=>quantity(raw,Math.floor(raw*100/255),'%',0,100,missing);
/** Exact20-byte selected Wave layouts. Wave Mini has no inferred version header;Plus/Radon require known version1.
 * Native unsigned/signed/centikelvin distinctions and firmware missing-humidity temperature dependency survive.
 */
export function decodeAirthingsCurrent<M extends AirthingsPackedModel>(model:M,input:Uint8Array):AirthingsCurrent<M>{
  if(!['wave-mini','wave-plus','wave-radon'].includes(model))throw new AirthingsError('input');if(!(input instanceof Uint8Array)||input.length!==20)throw new AirthingsError('format');const raw=input.slice(),v=new DataView(raw.buffer),u=(o:number)=>v.getUint16(o,true);
  if(model==='wave-mini')return{model,raw,illuminancePercent:light(raw[0],u(0)===65535),temperature:quantity(u(2),(u(2)-27315)/100,'degC',-40,100,u(2)===65535),pressure:quantity(u(4),u(4)/50,'hPa',0,65534/50,u(4)===65535),humidity:quantity(u(6),u(6)/100,'%',0,100),voc:quantity(u(8),u(8),'ppb',0,65534)}as AirthingsCurrent<M>;
  if(raw[0]!==1)throw new AirthingsError('version');const humidity=quantity(raw[1],raw[1]/2,'%',0,100),common={model,raw,sensorVersion:1 as const,illuminancePercent:light(raw[2]),humidity,temperature:quantity(u(8),v.getInt16(8,true)/100,'degC',-40,100,u(8)===65535,!humidity.valid),radonShortTerm:radon(u(4)),radonLongTerm:radon(u(6))};
  return(model==='wave-plus'?{...common,pressure:quantity(u(10),u(10)/50,'hPa',0,1310),co2:quantity(u(12),u(12),'ppm',0,65534),voc:quantity(u(14),u(14),'ppb',0,65534)}:common)as unknown as AirthingsCurrent<M>;
}
/** Gen1 is multi-characteristic. Calendar remains raw fields;light is relative percent,motion a unitless byte code. */
export function decodeAirthingsGen1<F extends AirthingsGen1Field>(field:F,input:Uint8Array):AirthingsGen1Result<F>{
  if(!Object.hasOwn(airthingsGen1Characteristics,field))throw new AirthingsError('input');const length=field==='calendar'?7:2;if(!(input instanceof Uint8Array)||input.length!==length)throw new AirthingsError('format');const raw=input.slice(),v=new DataView(raw.buffer),word=v.getUint16(0,true);let value:unknown;
  if(field==='calendar')value={year:word,month:raw[2],day:raw[3],hour:raw[4],minute:raw[5],second:raw[6]};
  else if(field==='lightMotion')value={illuminancePercent:light(raw[0]),accelerometerCode:raw[1]};
  else value=field==='temperature'?quantity(word,v.getInt16(0,true)/100,'degC',-40,100):field==='humidity'?quantity(word,word/100,'%',0,100):radon(word);
  return{field,raw,value}as AirthingsGen1Result<F>;
}
