import { snapshotNativeRecord } from '../../local/native-record.js';
import { hapticsFields } from '../../local/haptics-request.js';
import { actronikaSdkSchema, actronikaSdkVersion } from './schema.js';
import type { ActronikaDecodeOptions, ActronikaRecord, ActronikaRecordName } from './types.js';
export class ActronikaRecordError extends Error {
  constructor(readonly code:'input'|'format'|'capacity') { super(`Actronika record: ${code}`);this.name='ActronikaRecordError'; }
}
const fail=(code:'input'|'format'|'capacity'):never=>{throw new ActronikaRecordError(code)};
export function actronikaDecodeLimits(options:ActronikaDecodeOptions) {
  const o=hapticsFields(options,['maxBytes','maxValues','maxDepth','maxArrayLength'],()=>new ActronikaRecordError('input'));
  const bound=(key:string,fallback:number,max:number)=>{const n=o[key]===undefined?fallback:o[key];if(!Number.isSafeInteger(n)||(n as number)<1||(n as number)>max)return fail('input');return n as number;};
  return {maxBytes:bound('maxBytes',1048576,16777216),maxValues:bound('maxValues',65536,1000000),maxDepth:bound('maxDepth',32,64),maxArray:bound('maxArrayLength',4096,65536)};
}
/** Internal validation of an already owned subtree;no second callback/profile copy. */
export function checkedActronikaValue<K extends ActronikaRecordName>(type:K,value:unknown):ActronikaRecord<K>['data'] {
  validate(type,value);return value as ActronikaRecord<K>['data'];
}
function validate(type:string,value:unknown):void {
  if(type==='DeviceInfo[]') {
    if(!Array.isArray(value))return fail('format');
    for(const record of value)validate('DeviceInfo',record);
    return;
  }
  if(type==='string|null') {if(value!==null&&typeof value!=='string')fail('format');return;}
  if(type==='bool') {if(typeof value!=='boolean')fail('format');return;}
  if(type==='float32') {if(typeof value!=='number')fail('format');return;}
  if(type==='int32'||type==='uint32') {
    if(!Number.isInteger(value)||(value as number)<(type==='int32'?-2147483648:0)||(value as number)>(type==='int32'?2147483647:4294967295))fail('format');return;
  }
  const schema=actronikaSdkSchema[type as ActronikaRecordName];
  if(!schema)return fail('input');
  if(typeof schema==='string')return validate(schema,value);
  if(!value||typeof value!=='object'||Array.isArray(value)||ArrayBuffer.isView(value))return fail('format');
  const record=value as Record<string,unknown>;
  for(const [key,field]of Object.entries(schema)) {
    if(!Object.hasOwn(record,key))return fail('format');
    validate(field,record[key]);
  }
}
/** Validate a copied SDK/wrapper DTO,not a native pointer,SPN pattern,hardware packet or playback command.
 * One bounded snapshot retains unknown fields,native enum/status values,nullable interop strings and float32-origin values.
 * No range clamp,rounding,default insertion,pairing,SDK initialization,logger or actuator output occurs.
 */
export function decodeActronikaRecord<K extends ActronikaRecordName>(type:K,input:unknown,options:ActronikaDecodeOptions={}):ActronikaRecord<K> {
  if(typeof type!=='string'||!Object.hasOwn(actronikaSdkSchema,type))return fail('input');
  try {
    const {value}=snapshotNativeRecord(input,actronikaDecodeLimits(options),fail);
    validate(type,value);
    return Object.freeze({type,data:value as ActronikaRecord<K>['data'],raw:Object.freeze({contractVersion:actronikaSdkVersion,value:value as ActronikaRecord<K>['data']})});
  } catch(error) {if(error instanceof ActronikaRecordError)throw error;return fail('format');}
}
