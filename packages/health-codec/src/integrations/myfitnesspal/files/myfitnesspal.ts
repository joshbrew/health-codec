const integer=(v:number,min:number,max:number)=>{if(!Number.isSafeInteger(v)||v<min||v>max)throw new MyFitnessPalImportError('input');return v;};
import { readCsv, readCsvStream, csvCells, CsvImportError } from '../../../files/csv.js';
import type { CsvReadOptions, CsvEvent } from '../../../files/csv.js';
export type MyFitnessPalExportKind='nutrition'|'progress'|'exercise';
export type MyFitnessPalImportErrorCode='input'|'format'|'capacity'|'aborted'|'deadline'|'worker';
/** Diagnostics contain only codes and positions, never food names, notes or source bytes. */
export class MyFitnessPalImportError extends Error {
 readonly code:MyFitnessPalImportErrorCode;readonly line:number;
 constructor(code:MyFitnessPalImportErrorCode,line=0){super(`MyFitnessPal import failed: ${code} (line ${line})`);this.name='MyFitnessPalImportError';this.code=code;this.line=line;}
}

export interface MyFitnessPalCsvOptions extends Omit<CsvReadOptions,'kind'>{readonly kind:MyFitnessPalExportKind}
export type MyFitnessPalCsvEvent=(Omit<Extract<CsvEvent,{type:'header'}>,'kind'>&{readonly kind:MyFitnessPalExportKind})|(Omit<Extract<CsvEvent,{type:'row'}>,'kind'>&{readonly kind:MyFitnessPalExportKind});
const kinds=['nutrition','progress','exercise'];
const convert=(e:unknown)=>e instanceof CsvImportError?new MyFitnessPalImportError(e.code,e.line):e;
function check(o:MyFitnessPalCsvOptions){if(!o||!kinds.includes(o.kind))throw new MyFitnessPalImportError('input');}
export function readMyFitnessPalCsv(input:Uint8Array|string,o:MyFitnessPalCsvOptions):Generator<MyFitnessPalCsvEvent>{check(o);let iterator:Generator<CsvEvent>;try{iterator=readCsv(input,o);}catch(e){throw convert(e);}return(function*(){try{yield* iterator as Generator<MyFitnessPalCsvEvent>;}catch(e){throw convert(e);}})();}
export async function* readMyFitnessPalCsvStream(input:AsyncIterable<Uint8Array>,o:MyFitnessPalCsvOptions):AsyncGenerator<MyFitnessPalCsvEvent>{check(o);try{yield* readCsvStream(input,o) as AsyncGenerator<MyFitnessPalCsvEvent>;}catch(e){throw convert(e);}}
export const myFitnessPalCells=csvCells;
export interface MyFitnessPalImportSource {readonly exportId:string;readonly ownerId:string;readonly targetUserId:string;readonly importedTimeMs:number}
export interface MyFitnessPalImportBatch {readonly source:MyFitnessPalImportSource&{readonly providerId:'myfitnesspal';readonly transport:'file';readonly identityBinding:'host-asserted-export'};readonly sequence:number;readonly events:readonly MyFitnessPalCsvEvent[]}
/** Persistence stays host-owned: stage batches, then publish only if the returned summary says complete. */
export function createMyFitnessPalImportClient(options:{readonly source:MyFitnessPalImportSource;readonly authorize:(source:MyFitnessPalImportBatch['source'])=>void|Promise<void>;readonly onBatch:(batch:MyFitnessPalImportBatch)=>void|Promise<void>;readonly batchSize?:number}){
 if(!options||typeof options.authorize!=='function'||typeof options.onBatch!=='function')throw new MyFitnessPalImportError('input');const s=options.source;if(!s||[s.exportId,s.ownerId,s.targetUserId].some(v=>typeof v!=='string'||!v.length||v.length>512||/[\x00-\x1f\x7f]/.test(v)))throw new MyFitnessPalImportError('input');integer(s.importedTimeMs,0,Number.MAX_SAFE_INTEGER);const authorize=options.authorize,onBatch=options.onBatch;const source=Object.freeze({exportId:s.exportId,ownerId:s.ownerId,targetUserId:s.targetUserId,importedTimeMs:s.importedTimeMs,providerId:'myfitnesspal' as const,transport:'file' as const,identityBinding:'host-asserted-export' as const}),batchSize=integer(options.batchSize??128,1,1024);let busy=false;
 async function consume(make:()=>Iterable<MyFitnessPalCsvEvent>|AsyncIterable<MyFitnessPalCsvEvent>,signal?:AbortSignal){if(busy)throw new MyFitnessPalImportError('capacity');busy=true;let sequence=0,rows=0;try{await authorize(source);let events:MyFitnessPalCsvEvent[]=[];const flush=async()=>{if(signal?.aborted)throw new MyFitnessPalImportError('aborted');await authorize(source);if(signal?.aborted)throw new MyFitnessPalImportError('aborted');await onBatch(Object.freeze({source,sequence:sequence++,events:Object.freeze(events)}));events=[];};for await(const event of make()){if(signal?.aborted)throw new MyFitnessPalImportError('aborted');events.push(Object.freeze(event));if(event.type==='row')rows++;if(events.length>=batchSize)await flush();}if(events.length)await flush();if(signal?.aborted)throw new MyFitnessPalImportError('aborted');await authorize(source);if(signal?.aborted)throw new MyFitnessPalImportError('aborted');return Object.freeze({complete:true as const,source,rows,batches:sequence});}finally{busy=false;}}
 return Object.freeze({importCsv:(input:Uint8Array|string,o:MyFitnessPalCsvOptions)=>{if(busy)return Promise.reject(new MyFitnessPalImportError('capacity'));const iterator=readMyFitnessPalCsv(input,o);return consume(()=>iterator,o.signal);},importCsvStream:(input:AsyncIterable<Uint8Array>,o:MyFitnessPalCsvOptions)=>consume(()=>readMyFitnessPalCsvStream(input,o),o.signal)});
}
