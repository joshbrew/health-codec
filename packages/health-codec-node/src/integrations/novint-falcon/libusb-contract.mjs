import {decodeNovintFalconFrame,encodeNovintFalconCommand} from 'health-codec/local/novint-falcon';
import {NovintFalconHostError as E} from './options.mjs';
const ZERO=encodeNovintFalconCommand({motorCommands:[0,0,0]}),same=(a,b)=>a instanceof Uint8Array&&b instanceof Uint8Array&&a.length===b.length&&a.every((n,i)=>n===b[i]),integer=(n,lo,hi)=>Number.isInteger(n)&&n>=lo&&n<=hi;
function selection(v,s){return v&&v.busNumber===s.busNumber&&v.deviceAddress===s.deviceAddress&&v.languageId===s.languageId&&same(v.portNumbers,s.portNumbers)&&same(v.serialDescriptor,s.serialDescriptor);}
export function usbInfo(v,s){
 const d=v?.descriptor,raw=d?.raw,languages=v?.languageDescriptor;
 if(v?.nativeStatus!==0||!selection(v.selection,s)||d?.vendorId!==0x403||d.productId!==0xcb48||!integer(d.serialIndex,1,255)||!integer(d.configurationCount,1,8)||!(raw instanceof Uint8Array)||raw.length!==18||raw[0]!==18||raw[1]!==1||(raw[8]|raw[9]<<8)!==d.vendorId||(raw[10]|raw[11]<<8)!==d.productId||raw[16]!==d.serialIndex||raw[17]!==d.configurationCount||!(languages instanceof Uint8Array)||languages.length<4||languages.length>254||languages.length%2||languages[0]!==languages.length||languages[1]!==3)throw new E('ownership');
 let found=false;for(let i=2;i<languages.length;i+=2)if((languages[i]|languages[i+1]<<8)===s.languageId)found=true;if(!found)throw new E('ownership');return v;
}
export function usbConfiguration(v){if(v?.nativeStatus!==0||!integer(v.configuration,1,255))throw new E('metadata');return v;}
export function usbReading(v,sequence){
 const n=v?.native;if(v?.exchange!==sequence||v.firmwareIdentityVerified!==false||!same(v.command,ZERO)||!Array.isArray(v.frames)||!v.frames.length||v.frames.length>256||!Array.isArray(v.transfers)||!v.transfers.length||v.transfers.length>256||n?.writeStatus!==0||n.writeBytes!==16||n.readCalls!==v.transfers.length)throw new E('format');
 const frames=v.frames.map(b=>decodeNovintFalconFrame(b)),transfers=[];let rawBytes=0,offset=0,sawResponse=false,preflightQuiet=false;
 for(const t of v.transfers){
  if(!t||!['preflight','response'].includes(t.phase)||![0,-7].includes(t.nativeStatus)||!(t.raw instanceof Uint8Array)||t.raw.length>64||t.raw.length===1)throw new E('format');
  if(t.phase==='preflight'){if(sawResponse||t.raw.length>2)throw new E('sequence');if(t.nativeStatus===-7)preflightQuiet=true;}else{if(!preflightQuiet)throw new E('sequence');sawResponse=true;}
  rawBytes+=t.raw.length;if(rawBytes>8192)throw new E('capacity');
  const payload=t.raw.subarray(Math.min(2,t.raw.length));if(t.phase==='response')for(const byte of payload){if(offset>=frames.length*16||byte!==frames[Math.floor(offset/16)].raw[offset%16])throw new E('format');offset++;}
  transfers.push(Object.freeze({...t,statusBytes:t.raw.slice(0,Math.min(2,t.raw.length)),payload:t.raw.slice(Math.min(2,t.raw.length))}));
 }
 const last=v.transfers.at(-1);if(!sawResponse||last.phase!=='response'||last.nativeStatus!==-7||last.raw.length>2||offset!==frames.length*16||n.payloadBytesRead!==offset||n.usbBytesRead!==rawBytes)throw new E('format');
 return Object.freeze({exchange:sequence,frames:Object.freeze(frames),raw:{...v,transfers:Object.freeze(transfers)}});
}
export function usbMetadata(v,o){
 if(!v||v.backend!=='libusb-1.0'||v.mode!==o.mode||v.firmware!=='preloaded'||v.firmwareIdentityVerified!==false||!selection(v.selection,o.selection)||!same(v.command,ZERO)||v.interfaceNumber!==0||v.alternateSetting!==0||![0,-12].includes(v.kernelDriverStatus)||v.nativeWidths?.pointer!==8||v.nativeWidths.int!==4||v.nativeWidths.ssize!==8||v.nativeWidths.deviceDescriptor!==18)throw new E('metadata');
 usbInfo(v.openedDevice,o.selection);usbConfiguration({nativeStatus:0,configuration:v.configuration});const ver=v.libraryVersion;if(ver?.major!==1||ver.minor!==0||!integer(ver.micro,27,65535)||!integer(ver.nano,0,65535))throw new E('metadata');
 const raw=v.configurationDescriptor;if(!(raw instanceof Uint8Array)||raw.length<9||raw.length>4096||raw[0]!==9||raw[1]!==2||(raw[2]|raw[3]<<8)!==raw.length||raw[5]!==v.configuration)throw new E('metadata');
 return {...v,startup:usbReading(v.startup,1)};
}
export function usbClose(r,noProcessStarted){
 const noHandleOpened=noProcessStarted||r.noHandleOpened===true,handleCloseReturned=r.handleCloseReturned===true,interfaceClaimed=r.interfaceClaimed===true,interfaceReleased=r.interfaceReleased===true,zeroCommandRequired=noHandleOpened?false:r.zeroCommandRequired!==false,zeroWriteCompleted=r.zeroWriteCompleted===true;
 return {forced:noProcessStarted?false:r.forced===true||(r.contextExitRequired!==false&&!r.contextExitReturned)||(r.deviceListFreeRequired!==false&&!r.deviceListFreeReturned)||(!noHandleOpened&&(!handleCloseReturned||(interfaceClaimed&&!interfaceReleased)||(zeroCommandRequired&&!zeroWriteCompleted))),processExited:true,noHandleOpened,handleCloseReturned,nativeCloseAcknowledged:false,interfaceClaimed,interfaceReleased,contextExitRequired:r.contextExitRequired===true,contextExitReturned:r.contextExitReturned===true,deviceListFreeRequired:r.deviceListFreeRequired===true,deviceListFreeReturned:r.deviceListFreeReturned===true,zeroCommandRequired,zeroWriteCompleted,physicalStopAcknowledged:false,errors:Array.isArray(r.errors)?structuredClone(r.errors):[],...(integer(r.releaseStatus,-99,0)?{releaseStatus:r.releaseStatus}:{}),...(r.failure?{failure:structuredClone(r.failure)}:{})};
}
