import{AranetError,type AranetModel}from'./types.js';
export interface AranetState<M extends AranetModel=AranetModel>{readonly model:M;readonly raw:Uint8Array;readonly nativeFlags:number;readonly nativeOptions:number;readonly bluetoothRange:'normal'|'extended';readonly smartHomeEnabled:boolean;readonly loraEnabled:boolean;
  readonly buzzer:'unavailable'|'off'|'on'|'once'|'each';
  /** Display setting only;does not rescale current/history wire values. */
  readonly temperatureDisplayUnit:'degC'|'degF'|null;readonly calibrationState:'inactive'|'in-progress'|'end-request'|'error'|null;readonly calibrationProgress:number|null;
  readonly automaticCalibration:boolean|null;readonly warningPreset:'ISO'|'custom'|null;readonly pulseBeep:boolean|null;readonly radiationDisplayUnit:'Sv'|'rem'|null;readonly radonDisplayUnit:'Bq/m3'|'pCi/L'|null;
}
export interface AranetInterval{readonly seconds:number;readonly raw:Uint8Array}
export interface AranetSettings<M extends AranetModel=AranetModel>{readonly state:AranetState<M>;readonly interval:AranetInterval}
export interface AranetSettingReceipt<M extends AranetModel,K extends'bluetoothRange'|'smartHomeEnabled'>{readonly setting:K;readonly requested:K extends'bluetoothRange'?'normal'|'extended':boolean;readonly command:Uint8Array;readonly previous:AranetState<M>;readonly observed:AranetState<M>;
  /** Readback equality,not a device acknowledgement or physical behavior guarantee. False is returned without retry/rollback. */
  readonly verified:boolean;
}
export interface AranetIntervalReceipt{readonly setting:'measurementInterval';readonly requestedMinutes:1|2|5|10;readonly command:Uint8Array;readonly previous:AranetInterval;readonly observed:AranetInterval;readonly verified:boolean}
const tags={aranet4:0xf1,aranet2:0xf2,radiation:0xf4,'radon-plus':0xf3,'radon-one':0xf3}as const;
/** Model-tagged sensor-state bytes. Unknown flags/tail stay raw;no unsupported setting writes are inferred. */
export function decodeAranetState<M extends AranetModel>(model:M,input:Uint8Array):AranetState<M>{
  if(!Object.hasOwn(tags,model))throw new AranetError('input');if(!(input instanceof Uint8Array)||input.length<4||input.length>512||input[0]!==tags[model])throw new AranetError('format');const raw=input.slice(),c=raw[1],o=raw[2],radon=model==='radon-plus'||model==='radon-one';
  return{model,raw,nativeFlags:c,nativeOptions:o,bluetoothRange:o&2?'extended':'normal',smartHomeEnabled:!!(o&0x80),loraEnabled:!!(c&0x10),buzzer:model==='aranet2'?'unavailable':!(c&1)?'off':radon?'on':c&2?'each':'once',temperatureDisplayUnit:model==='radiation'?null:c&0x20?'degC':'degF',calibrationState:model!=='aranet4'?null:c&8?c&4?'error':'end-request':c&4?'in-progress':'inactive',calibrationProgress:model==='aranet4'?raw[3]:null,automaticCalibration:model==='aranet4'?!!(c&0x80):null,warningPreset:model==='aranet2'?raw[3]===1?'ISO':'custom':null,pulseBeep:model==='radiation'?!!(c&0x20):null,radiationDisplayUnit:model==='radiation'?c&0x80?'Sv':'rem':null,radonDisplayUnit:radon?c&0x80?'Bq/m3':'pCi/L':null};
}
/** Only the reviewed native commands;no arbitrary register/calibration/reset/DFU command builder. */
export function aranetSettingCommand(setting:'bluetoothRange',value:'normal'|'extended'):Uint8Array;
export function aranetSettingCommand(setting:'smartHomeEnabled',value:boolean):Uint8Array;
export function aranetSettingCommand(setting:'measurementInterval',value:1|2|5|10):Uint8Array;
export function aranetSettingCommand(setting:string,value:unknown):Uint8Array{
  if(setting==='bluetoothRange'&&(value==='normal'||value==='extended'))return Uint8Array.of(0x92,value==='extended'?1:0);
  if(setting==='smartHomeEnabled'&&typeof value==='boolean')return Uint8Array.of(0x91,value?1:0);
  if(setting==='measurementInterval'&&typeof value==='number'&&[1,2,5,10].includes(value))return Uint8Array.of(0x90,value);
  throw new AranetError('input');
}
