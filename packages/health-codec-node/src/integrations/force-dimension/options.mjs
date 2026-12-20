import {nativeObject,nativeList,nativePath,nativeInteger} from '../../transports/process/native-validation.mjs';
import {forceDimensionReads} from 'health-codec/local/force-dimension';
export class ForceDimensionHostError extends Error {
  constructor(code,nativeStatus){super(`Force Dimension host: ${code}`);this.name='ForceDimensionHostError';this.code=code;if(nativeStatus!==undefined)this.nativeStatus=nativeStatus;}
}
const E=ForceDimensionHostError;
export function snapshotForceDimensionOptions(input){
 const o=nativeObject(input,['pythonExecutable','libraryPath','bridgePath','selection','mode','operations','timeoutMs','closeTimeoutMs','leaseMs','signal'],E,true);
 if(o.mode!=='brake-monitor'||(o.signal!==undefined&&!(o.signal instanceof AbortSignal)))throw new E('input');
 const s=nativeObject(o.selection,['index','serialNumber','systemType'],E,true);
 const selection={index:nativeInteger(s.index,0,127,E),serialNumber:nativeInteger(s.serialNumber,0,65535,E)};
 if(s.systemType!==undefined)selection.systemType=nativeInteger(s.systemType,0,2147483647,E);
 const operations=readOperations(o.operations??['dhdGetPosition','dhdGetStatus']);
 return Object.freeze({pythonExecutable:nativePath(o.pythonExecutable,E),libraryPath:nativePath(o.libraryPath,E),...(o.bridgePath===undefined?{}:{bridgePath:nativePath(o.bridgePath,E)}),selection:Object.freeze(selection),mode:o.mode,operations:Object.freeze(operations),timeoutMs:nativeInteger(o.timeoutMs??10000,100,300000,E),closeTimeoutMs:nativeInteger(o.closeTimeoutMs??2000,1,30000,E),leaseMs:nativeInteger(o.leaseMs??60000,1000,300000,E),signal:o.signal});
}
export function readOperations(value){
 const ops=nativeList(value,1,21,E);
 if(new Set(ops).size!==ops.length||ops.some(op=>typeof op!=='string'||!op.startsWith('dhd')||!Object.hasOwn(forceDimensionReads,op)))throw new E('input');
 return ops;
}
