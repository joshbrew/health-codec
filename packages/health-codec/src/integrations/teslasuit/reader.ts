import {snapshotNativeRecord} from '../../local/native-record.js';
import {hapticsFields} from '../../local/haptics-request.js';
import {teslasuitDocumentationSnapshot,teslasuitRecordSchema} from './schema.js';
import type {TeslasuitDecodeOptions,TeslasuitRecord,TeslasuitRecordName} from './types.js';
export class TeslasuitRecordError extends Error {
  constructor(readonly code:'input'|'format'|'capacity'){super(`Teslasuit record: ${code}`);this.name='TeslasuitRecordError';}
}
const fail=(code:'input'|'format'|'capacity'):never=>{throw new TeslasuitRecordError(code);};
export function teslasuitDecodeLimits(input:TeslasuitDecodeOptions){
  const o=hapticsFields(input,['maxBytes','maxValues','maxDepth','maxArrayLength'],()=>new TeslasuitRecordError('input'));
  const bound=(key:string,fallback:number,max:number)=>{const v=o[key]===undefined?fallback:o[key];if(!Number.isSafeInteger(v)||(v as number)<1||(v as number)>max)return fail('input');return v as number;};
  return{maxBytes:bound('maxBytes',1048576,16777216),maxValues:bound('maxValues',65536,1000000),maxDepth:bound('maxDepth',32,64),maxArray:bound('maxArrayLength',4096,65536)};
}
/** Internal validation of an already owned subtree;callback payloads are not recopied. */
export function checkedTeslasuitValue<K extends TeslasuitRecordName>(type:K,value:unknown):TeslasuitRecord<K>['data']{validate(type,value);return value as TeslasuitRecord<K>['data'];}
function validate(type:string,value:unknown):void {
  if(type==='float32'){if(typeof value!=='number')fail('format');return;}
  if(type==='uint64'){if(typeof value!=='bigint'||value<0n||value>18446744073709551615n)fail('format');return;}
  if(type==='int32'||type==='uint32'||type==='uint8'){
    if(!Number.isInteger(value)||(value as number)<(type==='int32'?-2147483648:0)||(value as number)>(type==='int32'?2147483647:type==='uint8'?255:4294967295))fail('format');return;
  }
  if(type==='bytes16'){if(!(value instanceof Uint8Array)||value.length!==16)fail('format');return;}
  if(type==='uint32[]'){
    if(!Array.isArray(value)&&!(value instanceof Uint32Array))return fail('format');
    for(const v of value)validate('uint32',v);return;
  }
  const schema=teslasuitRecordSchema[type as TeslasuitRecordName];if(!schema)return fail('input');
  if(!value||typeof value!=='object'||Array.isArray(value)||ArrayBuffer.isView(value))return fail('format');
  const record=value as Record<string,unknown>;
  for(const[key,field]of Object.entries(schema)){if(!Object.hasOwn(record,key))return fail('format');validate(field,record[key]);}
  if(type==='TsBiaConfig'&&record.number_of_channels!==(record.channels as ArrayLike<number>).length)fail('format');
}
/** Validate an already copied native named-field record,not a C pointer,ABI buffer,hardware packet or actuator command.
 * One owned bounded snapshot preserves unknown fields,IEEE values,exact uint64 bigint values and source component names.
 * No connection,calibration,filtering,physical-unit conversion,stimulation,force lock or native getter is performed.
 */
export function decodeTeslasuitRecord<K extends TeslasuitRecordName>(type:K,input:unknown,options:TeslasuitDecodeOptions={}):TeslasuitRecord<K>{
  if(typeof type!=='string'||!Object.hasOwn(teslasuitRecordSchema,type))return fail('input');
  try{
    const{value}=snapshotNativeRecord(input,teslasuitDecodeLimits(options),fail);validate(type,value);
    return Object.freeze({type,data:value as TeslasuitRecord<K>['data'],raw:Object.freeze({documentationSnapshot:teslasuitDocumentationSnapshot,value:value as TeslasuitRecord<K>['data']})});
  }catch(error){if(error instanceof TeslasuitRecordError)throw error;return fail('format');}
}
export interface TeslasuitStatusClassification {
  /** Original signed or unsigned32-bit copied return value;not overwritten with a success boolean. */
  readonly raw:number;
  readonly bits:number;
  /** Published high-bit rule. Does not establish meaningful output memory,cleanup,physical effects or device readiness. */
  readonly succeeded:boolean;
}
/** Interpret the documented status high bit,including signed C int returns. No guessed numeric values for named status categories. */
export function teslasuitStatusBits(status:number):number{
  if(!Number.isInteger(status)||status<-2147483648||status>4294967295)return fail('input');
  return status>>>0;
}
/** Interpret the documented high bit while preserving the original signed/unsigned32-bit copied result.
 * Good-family status alone does not establish initialized output,readiness or cleanup.
 */
export function classifyTeslasuitStatus(status:number):TeslasuitStatusClassification{
  const bits=teslasuitStatusBits(status);return Object.freeze({raw:status,bits,succeeded:bits<2147483648});
}
