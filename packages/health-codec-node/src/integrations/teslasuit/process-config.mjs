import {isAbsolute} from 'node:path';
import {encodeHealthWire,decodeHealthWire} from 'health-codec/rpc/wire';
import {own,integer,normalizeHostOptions,checkedHostRequest} from './host-config.mjs';
export const configLimits=Object.freeze({maxBytes:262144,maxNodes:65536,maxDepth:64});
export const snapshot=value=>decodeHealthWire(encodeHealthWire(value,configLimits),configLimits);
export class TeslasuitProcessError extends Error{constructor(code){super('Teslasuit SDK process: '+code);this.name='TeslasuitProcessError';this.code=code;}}
export const fail=code=>{throw new TeslasuitProcessError(code);};
export function checkedProcessConfig(input){
 try{
  const c=own(snapshot(input),['sdk','host','startupTimeoutMs','closeTimeoutMs','statusTimeoutMs','maxMessageBytes','maxPendingBytes','maxPendingReadings']);
  const sdk=own(c.sdk,['libraryPath','librarySha256','abiProfile']);
  if(typeof sdk.libraryPath!=='string'||!isAbsolute(sdk.libraryPath)||sdk.libraryPath.includes('\0')||typeof sdk.librarySha256!=='string'||!/^[a-f0-9]{64}$/i.test(sdk.librarySha256)||sdk.abiProfile!=='estimated-windows-x64')fail('input');
  const normalized=normalizeHostOptions(c.host);
  return {config:Object.freeze({...c,sdk:Object.freeze(sdk),startupTimeoutMs:integer(c.startupTimeoutMs??30000,1,300000),closeTimeoutMs:integer(c.closeTimeoutMs??5000,100,30000),statusTimeoutMs:integer(c.statusTimeoutMs??2000,1,30000),maxMessageBytes:integer(c.maxMessageBytes??4194304,4096,33554432),maxPendingBytes:integer(c.maxPendingBytes??8388608,4096,67108864),maxPendingReadings:integer(c.maxPendingReadings??4,1,64)}),normalized};
 }catch{fail('input');}
}
export function checkedProcessRequest(value,normalized){try{return checkedHostRequest(snapshot(value),normalized);}catch{fail('input');}}
export const wireLimits=c=>({maxBytes:c.maxMessageBytes,maxNodes:1000000,maxDepth:64});
