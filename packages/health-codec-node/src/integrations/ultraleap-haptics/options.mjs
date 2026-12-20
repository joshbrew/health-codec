import {nativeObject,nativePath,nativeInteger} from '../../transports/process/native-validation.mjs';
import {ULTRALEAP_HAPTICS_PROFILE} from 'health-codec/local/ultraleap-haptics';
export class UltraleapHapticsHostError extends Error{constructor(code,nativeStatus){super(`Ultraleap haptics host: ${code}`);this.name='UltraleapHapticsHostError';this.code=code;if(nativeStatus!==undefined)this.nativeStatus=nativeStatus;}}
const E=UltraleapHapticsHostError;
export function snapshotUltraleapHapticsOptions(input){
 const o=nativeObject(input,['pythonExecutable','libraryPath','profile','selection','mode','historyMode','historyCapacity','stringLimitBytes','timeoutMs','closeTimeoutMs','leaseMs','signal'],E,true);
 if(o.profile!==ULTRALEAP_HAPTICS_PROFILE||o.mode!=='nonemitting-monitor'||!['peek','consume'].includes(o.historyMode)||(o.signal!==undefined&&!(o.signal instanceof AbortSignal)))throw new E('input');
 const stringLimitBytes=nativeInteger(o.stringLimitBytes??256,32,4096,E);
 const byteString=value=>{if(!(value instanceof Uint8Array)||Object.getPrototypeOf(value)!==Uint8Array.prototype||Reflect.ownKeys(value).some(k=>typeof k!=='string'||!/^(0|[1-9]\d*)$/.test(k))||!(value.buffer instanceof ArrayBuffer)||value.length<1||value.length>=stringLimitBytes||value.includes(0))throw new E('input');return new Uint8Array(value);};
 const s=nativeObject(o.selection,['kind','candidateIndex','identifier','modelName','serialNumber'],E);let selection;
 if(s.kind==='device'){selection={kind:s.kind,candidateIndex:nativeInteger(s.candidateIndex,0,127,E),identifier:byteString(s.identifier),modelName:byteString(s.modelName),serialNumber:byteString(s.serialNumber)};}
 else if(s.kind==='sdk-mock'&&s.candidateIndex===undefined&&s.identifier===undefined){selection={kind:s.kind,modelName:byteString(s.modelName),serialNumber:byteString(s.serialNumber)};}
 else throw new E('input');
 return Object.freeze({pythonExecutable:nativePath(o.pythonExecutable,E),libraryPath:nativePath(o.libraryPath,E),profile:o.profile,selection:Object.freeze(selection),mode:o.mode,historyMode:o.historyMode,historyCapacity:nativeInteger(o.historyCapacity??256,1,4096,E),stringLimitBytes,timeoutMs:nativeInteger(o.timeoutMs??10000,100,300000,E),closeTimeoutMs:nativeInteger(o.closeTimeoutMs??2000,100,30000,E),leaseMs:nativeInteger(o.leaseMs??60000,1000,300000,E),signal:o.signal});
}
