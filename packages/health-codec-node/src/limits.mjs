import { isAbsolute } from 'node:path';
export function integer(value,min,max,name) { if(!Number.isSafeInteger(value) || value<min || value>max) throw new Error(`${name} must be ${min}..${max}`); return value; }
export function text(value,name,max=1024) { if(typeof value!=='string' || !value.trim() || value.length>max || value.includes('\0')) throw new Error(`Invalid ${name}`); return value; }
export function libraryPath(value) { text(value,'libraryPath',4096); if(!isAbsolute(value)) throw new Error('Use an explicit absolute native libraryPath'); return value; }
export function defaults(options) {
  return { batchSamples:integer(options.batchSamples??128,1,2048,'batchSamples'),capacitySamples:integer(options.capacitySamples??4096,128,65536,'capacitySamples'),timeoutMs:integer(options.timeoutMs??10000,100,120000,'timeoutMs'),leaseMs:integer(options.leaseMs??10000,1000,60000,'leaseMs') };
}
