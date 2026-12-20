import {nativeObject,nativePath,nativeInteger} from '../../transports/process/native-validation.mjs';
export class NovintFalconHostError extends Error{constructor(code,nativeStatus){super(`Novint Falcon host: ${code}`);this.name='NovintFalconHostError';this.code=code;if(nativeStatus!==undefined)this.nativeStatus=nativeStatus;}}
const E=NovintFalconHostError;
export function snapshotNovintFalconOptions(input){
 const o=nativeObject(input,['pythonExecutable','libraryPath','backend','firmware','selection','mode','timeoutMs','closeTimeoutMs','leaseMs','exchangeTimeoutMs','pollIntervalMs','signal'],E,true);
 if(!['ftd2xx-windows-x64','libusb-1.0'].includes(o.backend)||o.firmware!=='preloaded'||o.mode!=='zero-command-monitor'||(o.signal!==undefined&&!(o.signal instanceof AbortSignal)))throw new E('input');
 function bytes(value,lo,hi){if(!(value instanceof Uint8Array)||Object.getPrototypeOf(value)!==Uint8Array.prototype||Reflect.ownKeys(value).some(k=>typeof k!=='string'||!/^(0|[1-9]\d*)$/.test(k))||value.length<lo||value.length>hi||!(value.buffer instanceof ArrayBuffer))throw new E('input');return new Uint8Array(value);}
 let selection;
 if(o.backend==='ftd2xx-windows-x64'){const s=nativeObject(o.selection,['serialNumber'],E),serial=bytes(s.serialNumber,1,15);if(serial.includes(0))throw new E('input');selection={serialNumber:serial};}
 else{const s=nativeObject(o.selection,['busNumber','deviceAddress','portNumbers','languageId','serialDescriptor'],E),ports=bytes(s.portNumbers,1,7),serial=bytes(s.serialDescriptor,4,254);if(ports.includes(0)||serial.length%2||serial[0]!==serial.length||serial[1]!==3)throw new E('input');selection={busNumber:nativeInteger(s.busNumber,1,255,E),deviceAddress:nativeInteger(s.deviceAddress,1,127,E),portNumbers:ports,languageId:nativeInteger(s.languageId,1,65535,E),serialDescriptor:serial};}
 const timeoutMs=nativeInteger(o.timeoutMs??10000,100,300000,E),exchangeTimeoutMs=nativeInteger(o.exchangeTimeoutMs??500,20,10000,E);
 if(exchangeTimeoutMs>=timeoutMs)throw new E('input');
 return Object.freeze({pythonExecutable:nativePath(o.pythonExecutable,E),libraryPath:nativePath(o.libraryPath,E),backend:o.backend,firmware:o.firmware,mode:o.mode,selection:Object.freeze(selection),timeoutMs,closeTimeoutMs:nativeInteger(o.closeTimeoutMs??2000,100,30000,E),leaseMs:nativeInteger(o.leaseMs??60000,1000,300000,E),exchangeTimeoutMs,pollIntervalMs:nativeInteger(o.pollIntervalMs??2,1,20,E),signal:o.signal});
}
