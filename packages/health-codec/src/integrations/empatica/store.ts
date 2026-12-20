import type {BinaryFileSource} from '../../files/binary.js';

/** Read-only, host-authenticated Empatica study object access. No bundled keys, AWS signing, guessed REST URLs or implicit public access. */
export class EmpaticaStoreError extends Error {
  constructor(readonly code:'input'|'ownership'|'source'|'version'|'capacity'|'aborted'|'busy') {super(`Empatica data access: ${code}`); this.name='EmpaticaStoreError';}
}
export interface EmpaticaStudyBinding {
  readonly bucket:string;
  /** Exact host-approved prefix ending in /. Include v2/organization/study/site/participant_data/... as authorized. */
  readonly prefix:string;
  readonly ownerId:string;
  readonly targetUserId:string;
}
export interface EmpaticaObject {readonly key:string;readonly etag:string;readonly size:number;readonly lastModifiedMs?:number;}
export interface EmpaticaObjectDriver {
  /** Use approved AWS credentials server-side. maxKeys must be forwarded as the page limit. */
  list(request:{readonly bucket:string;readonly prefix:string;readonly continuation?:string;readonly maxKeys:number;readonly signal?:AbortSignal}):Promise<{readonly objects:readonly EmpaticaObject[];readonly continuation?:string}>;
  /** Exact byte range [offset,offset+length); enforce If-Match on EVERY request and return the actual response ETag. */
  read(request:{readonly bucket:string;readonly key:string;readonly etag:string;readonly offset:number;readonly length:number;readonly signal?:AbortSignal}):Promise<{readonly etag:string;readonly bytes:Uint8Array}>;
}
export interface EmpaticaCheckpoint {readonly key:string;readonly etag:string;}
export interface EmpaticaDataAccessOptions {
  readonly binding:EmpaticaStudyBinding;
  readonly driver:EmpaticaObjectDriver;
  /** Rechecked before and after each host request and before delivering a file to an ingestion callback. */
  readonly authorize:(binding:EmpaticaStudyBinding,operation:'list'|'read'|'ingest',object?:EmpaticaObject)=>void|Promise<void>;
  readonly maxPageSize?:number;
  readonly maxObjectBytes?:number;
  readonly maxRangeBytes?:number;
}
const integer=(n:number,min:number,max:number)=>{if(!Number.isSafeInteger(n)||n<min||n>max)throw new EmpaticaStoreError('input');return n;};
const text=(s:unknown,max:number):s is string=>typeof s==='string'&&s.length>0&&s.length<=max&&!/[\x00-\x1f\x7f]/.test(s);
/** Host driver is explicitly injected: signed S3 SDK/range requests, private proxy or local fixture. Importing never contacts AWS.
 * Storage ownership and patient authorization are host decisions; prefix constraints additionally prevent accidental cross-study reads. */
export function createEmpaticaDataAccess(options:EmpaticaDataAccessOptions) {
  if(!options||typeof options.authorize!=='function'||!options.driver||typeof options.driver.list!=='function'||typeof options.driver.read!=='function')throw new EmpaticaStoreError('input');
  const b=options.binding;
  const binding=Object.freeze({bucket:b?.bucket,prefix:b?.prefix,ownerId:b?.ownerId,targetUserId:b?.targetUserId}),driver={list:options.driver.list.bind(options.driver),read:options.driver.read.bind(options.driver)},authorize=options.authorize;
  if(!text(binding.bucket,255)||!/^[a-z0-9][a-z0-9.-]*[a-z0-9]$/.test(binding.bucket)||!text(binding.prefix,1024)||!binding.prefix.endsWith('/')||binding.prefix.startsWith('/')||binding.prefix.split('/').some(x=>x==='.'||x==='..')||!text(binding.ownerId,512)||!text(binding.targetUserId,512))throw new EmpaticaStoreError('input');
  const pageSize=integer(options.maxPageSize??100,1,1000),maxObject=integer(options.maxObjectBytes??1024**3,1,Number.MAX_SAFE_INTEGER),maxRange=integer(options.maxRangeBytes??64*1024**2,1,256*1024**2);
  let busy=false;
  const check=(signal?:AbortSignal)=>{if(signal?.aborted)throw new EmpaticaStoreError('aborted');};
  async function auth(operation:'list'|'read'|'ingest',object:EmpaticaObject|undefined,signal?:AbortSignal){check(signal);try{await authorize(binding,operation,object);}catch{throw new EmpaticaStoreError('ownership');}check(signal);}
  function reference(value:EmpaticaObject):EmpaticaObject {
    if(!value||!text(value.key,1024)||!text(value.etag,1024)||!Number.isSafeInteger(value.size)||value.size<0||value.size>maxObject||value.lastModifiedMs!==undefined&&(!Number.isSafeInteger(value.lastModifiedMs)||value.lastModifiedMs<0))throw new EmpaticaStoreError('input');
    if(!value.key.startsWith(binding.prefix)||value.key===binding.prefix||value.key.split('/').some(k=>k==='.'||k==='..'))throw new EmpaticaStoreError('ownership');
    return Object.freeze({key:value.key,etag:value.etag,size:value.size,...(value.lastModifiedMs===undefined?{}:{lastModifiedMs:value.lastModifiedMs})});
  }
  async function list(request:{readonly continuation?:string;readonly signal?:AbortSignal}={}) {
    const {continuation,signal}=request;if(continuation!==undefined&&!text(continuation,8192))throw new EmpaticaStoreError('input');
    await auth('list',undefined,signal);
    let response:Awaited<ReturnType<EmpaticaObjectDriver['list']>>;
    try{response=await driver.list({bucket:binding.bucket,prefix:binding.prefix,continuation,maxKeys:pageSize,signal});}catch{check(signal);throw new EmpaticaStoreError('source');}
    await auth('list',undefined,signal);
    if(!response||!Array.isArray(response.objects)||response.objects.length>pageSize||response.continuation!==undefined&&!text(response.continuation,8192))throw new EmpaticaStoreError('source');
    const objects=response.objects.map(reference);if(new Set(objects.map(x=>x.key)).size!==objects.length)throw new EmpaticaStoreError('source');
    return Object.freeze({objects:Object.freeze(objects),continuation:response.continuation});
  }
  function file(value:EmpaticaObject):BinaryFileSource {
    const ref=reference(value);
    return Object.freeze({size:ref.size,async read(offset:number,length:number,signal?:AbortSignal) {
      integer(offset,0,ref.size);integer(length,0,Math.min(ref.size-offset,maxRange));await auth('read',ref,signal);
      if(!length)return new Uint8Array(0);
      let result:Awaited<ReturnType<EmpaticaObjectDriver['read']>>;
      try{result=await driver.read({bucket:binding.bucket,key:ref.key,etag:ref.etag,offset,length,signal});}catch{check(signal);throw new EmpaticaStoreError('source');}
      await auth('read',ref,signal);
      if(!result||result.etag!==ref.etag)throw new EmpaticaStoreError('version');
      if(!(result.bytes instanceof Uint8Array)||result.bytes.length!==length||typeof SharedArrayBuffer!=='undefined'&&result.bytes.buffer instanceof SharedArrayBuffer)throw new EmpaticaStoreError('source');
      return new Uint8Array(result.bytes);
    }});
  }
  /** One explicit polling pass, no timer. Changed ETags are reingested. Checkpoint is bounded, private, and host-persisted only after success.
   * At-least-once: callbacks must stage/idempotently commit by key+etag. A failed pass returns no new checkpoint. No remote deletes/writes. */
  async function poll(request:{readonly checkpoint?:readonly EmpaticaCheckpoint[];readonly maxPages?:number;readonly maxObjects?:number;readonly signal?:AbortSignal;readonly onObject:(object:EmpaticaObject,source:BinaryFileSource)=>void|Promise<void>}) {
    if(busy)throw new EmpaticaStoreError('busy');
    if(!request||typeof request.onObject!=='function')throw new EmpaticaStoreError('input');
    const maxPages=integer(request.maxPages??32,1,10000),maxObjects=integer(request.maxObjects??10000,1,100000);
    if(request.checkpoint!==undefined&&(!Array.isArray(request.checkpoint)||request.checkpoint.length>maxObjects))throw new EmpaticaStoreError('capacity');
    const prior=new Map<string,string>();for(const p of request.checkpoint??[]){reference({...p,size:0});if(prior.has(p.key))throw new EmpaticaStoreError('input');prior.set(p.key,p.etag);}
    busy=true;
    try {
      let continuation:string|undefined,pages=0,ingested=0;const seen=new Set<string>(),tokens=new Set<string>(),next=new Map(prior);
      do {
        if(++pages>maxPages)throw new EmpaticaStoreError('capacity');const page=await list({continuation,signal:request.signal});
        for(const ref of page.objects) {
          if(seen.has(ref.key))throw new EmpaticaStoreError('source');seen.add(ref.key);if(seen.size>maxObjects)throw new EmpaticaStoreError('capacity');
          if(prior.get(ref.key)!==ref.etag) {
            await auth('ingest',ref,request.signal);await request.onObject(ref,file(ref));await auth('ingest',ref,request.signal);next.set(ref.key,ref.etag);ingested++;
            if(next.size>maxObjects)throw new EmpaticaStoreError('capacity');
          }
        }
        continuation=page.continuation;if(continuation){if(tokens.has(continuation))throw new EmpaticaStoreError('source');tokens.add(continuation);}
      }while(continuation);
      check(request.signal);return Object.freeze({complete:true as const,pages,listed:seen.size,ingested,checkpoint:Object.freeze([...next].map(([key,etag])=>Object.freeze({key,etag})))});
    } finally {busy=false;}
  }
  return Object.freeze({binding,list,file,poll});
}
