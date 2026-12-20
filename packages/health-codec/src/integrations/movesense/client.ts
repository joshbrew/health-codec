import { createSource, type SourceIdentity } from '../../core/index.js';
import { MovesenseError, decodeMovesenseHello, movesenseBytes, movesenseInteger, movesensePath } from './protocol.js';
import type { MovesenseHello, MovesenseResource, MovesenseStream, MovesenseReading } from './protocol.js';

/** Exclusive notification-preserving GATT pipe. No arbitrary TCP/JSON stream can substitute for BLE packet boundaries. */
export interface MovesenseLink {
  readonly ready: Promise<void>; readonly closed: boolean;
  /** Actual/verified ATT write-value ceiling, default BLE adapter20 bytes. No guessed command fragmentation. */
  readonly maxWriteBytes: number;
  write(packet: Uint8Array): Promise<void>;
  close(): Promise<{ readonly forced: boolean }>;
}
export interface MovesenseResponse<T = Uint8Array> { readonly reference: number; readonly status: number; readonly data: T; readonly payload: Uint8Array; readonly raw: Uint8Array }
export interface MovesenseCloseReport { readonly forced: boolean; readonly unsubscribed: number; readonly linkClosed: boolean }
export interface MovesenseOptions {
  readonly source: SourceIdentity;
  /** Exact HELLO serial number. Names/address suffixes are insufficient identity checks. */
  readonly expectedSerial: string;
  readonly openLink: (signal: AbortSignal, packet: (value: Uint8Array) => void, fail: (error?: unknown) => void) => MovesenseLink | Promise<MovesenseLink>;
  readonly onReading: (reading: MovesenseReading) => void | Promise<void>;
  readonly onError?: (error: MovesenseError) => void;
  readonly signal?: AbortSignal; readonly timeoutMs?: number; readonly fragmentTimeoutMs?: number;
  readonly maxBufferedReadings?: number; readonly maxBufferedBytes?: number; readonly maxNotificationBytes?: number;
  readonly clock?: () => number;
}
export interface MovesenseSubscription { readonly reference: number; readonly path: string; readonly response: MovesenseResponse; unsubscribe(): Promise<MovesenseResponse> }
export interface MovesenseConnection {
  readonly hello: MovesenseHello;
  /** Full original exceptional HELLO reply (status is synthetic200 because the HELLO wire has no status word). */
  readonly helloResponse: MovesenseResponse;
  readonly source: SourceIdentity; readonly closed: boolean; readonly link: MovesenseLink;
  /** Status and original bytes for any explicitly selected GET resource. No implicit pagination or background polling. */
  getRaw(path: string): Promise<MovesenseResponse>;
  /** Decode an explicitly typed native GET resource; non-2xx rejects with native status. Raw bytes remain alongside data. */
  get<T>(resource: MovesenseResource<T>): Promise<MovesenseResponse<T>>;
  /** Maximum four subscriptions. Each requires the exact firmware's generated SBEM frame length; no format inference. */
  subscribe<T>(stream: MovesenseStream<T>): Promise<MovesenseSubscription>;
  /** One exclusive bounded raw SBEM download; offsets must be contiguous. No end marker means failure, never fabricated success. */
  fetchLog(logId: number, options?: { readonly maxBytes?: number; readonly timeoutMs?: number; readonly expectedBytes?: bigint }): Promise<{ readonly logId: number; readonly bytes: Uint8Array; readonly packets: readonly Uint8Array[]; readonly complete: true }>;
  /** Explicit destructive native operation; never called by setup, reads, downloads or disconnect. */
  clearLogbook(): Promise<MovesenseResponse>;
  /** Explicit recording configuration; all UTF8/NUL paths must fit one negotiated ATT packet. Does not start logging. */
  setLoggerConfig(paths: readonly string[]): Promise<MovesenseResponse>;
  /** Explicit native logger state (ready2/logging3). Disconnect does not stop independent offline logging. */
  setLoggerState(state: 2 | 3): Promise<MovesenseResponse>;
  /** Explicit exact uint64 microseconds since epoch. Does not establish actual clock accuracy. */
  setUtcTime(microseconds: bigint): Promise<MovesenseResponse>;
  /** Explicit native system mode. Can power off/restart/enter DFU depending on firmware; never applied automatically. */
  setSystemMode(mode: number): Promise<MovesenseResponse>;
  stats(): { readonly received: number; readonly pendingReadings: number; readonly retainedBytes: number; readonly referencesUsed: number };
  close(): Promise<MovesenseCloseReport>;
}
const usedLinks = new WeakSet<object>();
type Slot = { stream: MovesenseStream<unknown>; confirmed: boolean; early: MovesenseReading[]; partial?: { bytes: Uint8Array; length: number; packets: Uint8Array[]; timer: ReturnType<typeof setTimeout> }; sequence: number };
/** GSPv1 coordinator. One command at a time, no queued polling/retries, no ref reuse that could relabel a late packet. Imports/setup do not acquire samples. */
export async function connectMovesense(input: MovesenseOptions): Promise<MovesenseConnection> {
  const options={...input}, source=createSource(options.source);
  if (typeof options.expectedSerial!=='string'||!options.expectedSerial.trim()||options.expectedSerial.length>128||typeof options.openLink!=='function'||typeof options.onReading!=='function') throw new MovesenseError('input');
  const timeout=movesenseInteger(options.timeoutMs??10000,1,300000), fragmentTimeout=movesenseInteger(options.fragmentTimeoutMs??2000,1,60000), maxCount=movesenseInteger(options.maxBufferedReadings??4,1,64), maxBytes=movesenseInteger(options.maxBufferedBytes??1048576,1,67108864), maxPacket=movesenseInteger(options.maxNotificationBytes??512,4,65536);
  const life=new AbortController(), slots=new Map<number,Slot>(), cancellation=new Set<(e:MovesenseError)=>void>();
  let link:MovesenseLink|undefined,closed=false,closing:Promise<MovesenseCloseReport>|undefined,closingStarted=false,terminalError:MovesenseError|undefined,reference=0,received=0,pendingCount=0,pendingBytes=0,tail:Promise<void>=Promise.resolve();
  let command: { reference:number; code:number; finish:(e?:MovesenseError,r?:MovesenseResponse)=>void }|undefined;
  let download: { reference:number; offset:number; chunks:Uint8Array[]; packets:Uint8Array[]; bytes:number; max:number; expectedBytes?:bigint; ended:boolean; finish:(e?:MovesenseError)=>void }|undefined;
  const check=(duringClose=false)=>{if(closed||closingStarted&&!duringClose)throw terminalError??new MovesenseError('closed');if(options.signal?.aborted&&!duringClose)throw new MovesenseError('aborted');};
  function deadline<T>(work:Promise<T>,ms=timeout):Promise<T>{return new Promise((resolve,reject)=>{let done=false;const finish=(e?:MovesenseError,v?:T)=>{if(done)return;done=true;clearTimeout(timer);cancellation.delete(cancel);e?reject(e):resolve(v as T);},cancel=(e:MovesenseError)=>finish(e),timer=setTimeout(()=>finish(new MovesenseError('deadline')),ms);cancellation.add(cancel);work.then(v=>finish(undefined,v),e=>finish(e instanceof MovesenseError?e:new MovesenseError('transport')));});}
  function fail(error?:unknown){if(closed||closingStarted)return;const clean=error instanceof MovesenseError?error:new MovesenseError('transport');terminalError=clean;command?.finish(clean);download?.finish(clean);void close(true).catch(()=>{});try{options.onError?.(clean);}catch{}}
  const nextReference=()=>{if(reference>=255)throw new MovesenseError('capacity');return ++reference;};
  const status=(r:MovesenseResponse)=>{if(r.status<200||r.status>=300)throw new MovesenseError('status',r.status,r.raw);return r;};
  async function request(code:number,data:Uint8Array=new Uint8Array(),referenceCode?:number,duringClose=false):Promise<MovesenseResponse>{
    check(duringClose);if(command)throw new MovesenseError('busy');if(download&&referenceCode!==download.reference)throw new MovesenseError('busy');
    if(!link||data.length+2>link.maxWriteBytes)throw new MovesenseError('capacity');
    const ref=referenceCode??nextReference();
    const bytes=new Uint8Array(data.length+2);bytes[0]=code;bytes[1]=ref;bytes.set(data,2);
    let resolve!:(r:MovesenseResponse)=>void,reject!:(e:MovesenseError)=>void;const response=new Promise<MovesenseResponse>((yes,no)=>{resolve=yes;reject=no;});void response.catch(()=>{});
    const waiting={reference:ref,code,finish:(e?:MovesenseError,r?:MovesenseResponse)=>{if(command!==waiting)return;command=undefined;e?reject(e):resolve(r!);}};command=waiting;
    try {const write=Promise.resolve().then(()=>{check(duringClose);return link!.write(bytes);});const result=await deadline(Promise.all([write,response]).then(([,r])=>r),duringClose?Math.min(timeout,2000):timeout);check(duringClose);return result;}
    catch(e){const clean=e instanceof MovesenseError?e:new MovesenseError('transport');waiting.finish(clean);if(!duringClose)fail(clean);throw clean;}
  }
  function deliver(slot:Slot,reading:MovesenseReading){
    if(closed||closingStarted)return;const bytes=reading.payload.byteLength+reading.packets.reduce((sum,p)=>sum+p.byteLength,0)+1024;
    if(pendingCount>=maxCount||pendingBytes+bytes>maxBytes){fail(new MovesenseError('capacity'));return;}pendingCount++;pendingBytes+=bytes;
    tail=tail.then(async()=>{if(closed||closingStarted||slots.get(reading.reference)!==slot)return;const native=await deadline(Promise.resolve().then(()=>slot.stream.decode(reading.payload)));if(closed||closingStarted||slots.get(reading.reference)!==slot)return;await deadline(Promise.resolve(options.onReading({...reading,native})));}).catch(fail).finally(()=>{pendingCount--;pendingBytes-=bytes;});
  }
  function packet(input:Uint8Array){
    if(closed)return;
    try {
      movesenseBytes(input,maxPacket);if(input.length<2)throw new MovesenseError('format');const raw=input.slice(),type=raw[0],ref=raw[1];if(![1,2,3].includes(type))throw new MovesenseError('unsupported');
      if(type===1){if(!command||command.reference!==ref)return;const isHello=command.code===0;if(!isHello&&raw.length<4)throw new MovesenseError('format');const payload=raw.slice(isHello?2:4);command.finish(undefined,{reference:ref,status:isHello?200:new DataView(raw.buffer).getUint16(2,true),data:payload,payload,raw});return;}
      if(closingStarted)return;
      if(download?.reference===ref){
        if(raw.length<6)throw new MovesenseError('format');const offset=new DataView(raw.buffer).getUint32(2,true),payload=raw.slice(6),d=download;
        if(d.ended){if(!payload.length&&offset===d.offset)return;throw new MovesenseError('integrity');}
        if(offset===0xffffffff){if(payload.length<2)throw new MovesenseError('format');throw new MovesenseError('status',new DataView(payload.buffer).getInt16(0,true),raw);}
        if(offset!==d.offset)throw new MovesenseError('integrity',undefined,raw);
        if(d.bytes+raw.length>2*d.max+65536||d.packets.length>=65536||payload.length>d.max-d.offset)throw new MovesenseError('capacity');
        d.packets.push(raw);d.bytes+=raw.length;if(!payload.length){if(d.expectedBytes!==undefined&&BigInt(d.offset)!==d.expectedBytes)throw new MovesenseError('integrity',undefined,raw);d.ended=true;d.finish();}else{d.chunks.push(payload);d.offset+=payload.length;}return;
      }
      const slot=slots.get(ref);if(!slot)return;
      if(type===2){if(slot.partial)throw new MovesenseError('integrity');const timer=setTimeout(()=>fail(new MovesenseError('deadline')),fragmentTimeout);slot.partial={bytes:new Uint8Array(slot.stream.frameBytes),length:0,packets:[],timer};}
      else if(!slot.partial)throw new MovesenseError('integrity');
      const p=slot.partial!,body=raw.subarray(2);if(!body.length||body.length>p.bytes.length-p.length||p.packets.length>=2)throw new MovesenseError('format');p.bytes.set(body,p.length);p.length+=body.length;p.packets.push(raw);
      if(p.length===p.bytes.length){clearTimeout(p.timer);slot.partial=undefined;const receipt=(options.clock??Date.now)();if(!Number.isFinite(receipt))throw new MovesenseError('input');const reading:MovesenseReading={source,path:slot.stream.path,reference:ref,sequence:slot.sequence++,native:undefined,payload:p.bytes,packets:p.packets,receivedTimeMs:receipt,timing:'native-clock-unmodified',lossDetection:'no-sequence-or-checksum'};received++;
        if(slot.confirmed)deliver(slot,reading);else{const early=[...slots.values()].flatMap(s=>s.early),earlyBytes=early.reduce((n,r)=>n+r.payload.length+r.packets.reduce((a,p)=>a+p.length,0)+1024,0),size=reading.payload.length+reading.packets.reduce((n,p)=>n+p.length,0)+1024;if(early.length+pendingCount>=maxCount||earlyBytes+pendingBytes+size>maxBytes)throw new MovesenseError('capacity');slot.early.push(reading);}
      }
    }catch(error){fail(error);}
  }
  async function unsubscribe(ref:number,duringClose=false){
    check(duringClose);const slot=slots.get(ref);if(!slot)throw new MovesenseError('input');const result=status(await request(2,new Uint8Array(),ref,duringClose));if(slot.partial)clearTimeout(slot.partial.timer);slots.delete(ref);return result;
  }
  async function close(force=false):Promise<MovesenseCloseReport>{
    if(closing)return closing;closingStarted=true;options.signal?.removeEventListener('abort',abort);
    const interrupted=!!command||!!download;const reason=terminalError??new MovesenseError(options.signal?.aborted?'aborted':'closed');command?.finish(reason);download?.finish(reason);for(const cancel of [...cancellation])cancel(reason);
    closing=(async()=>{let forced=force||interrupted,unsubscribed=0;
      if(!forced&&link&&!link.closed){for(const ref of slots.keys()){try{await unsubscribe(ref,true);unsubscribed++;}catch{forced=true;break;}}}
      closed=true;for(const slot of slots.values())if(slot.partial)clearTimeout(slot.partial.timer);slots.clear();if(forced)life.abort();
      if(link){try{const report=await deadline(link.close(),Math.min(timeout,2000));forced ||= report.forced||!link.closed;}catch{forced=true;}}
      life.abort();
      for(const cancel of [...cancellation])cancel(reason);return {forced,unsubscribed,linkClosed:!!link?.closed};
    })();return closing;
  }
  const abort=()=>fail(new MovesenseError('aborted'));options.signal?.addEventListener('abort',abort,{once:true});
  try{
    check();const opening=Promise.resolve().then(()=>options.openLink(life.signal,packet,fail)).then(async candidate=>{
      if(!candidate||typeof candidate.write!=='function'||typeof candidate.close!=='function'||candidate.closed||usedLinks.has(candidate))throw new MovesenseError('ownership');usedLinks.add(candidate);
      if(closed||closingStarted){await candidate.close();throw new MovesenseError('closed');}link=candidate;movesenseInteger(candidate.maxWriteBytes,2,512);return candidate;
    });await deadline(opening);check();await deadline(link!.ready);check();
    const helloResponse=await request(0),hello=decodeMovesenseHello(helloResponse.payload);if(hello.serialNumber!==options.expectedSerial)throw new MovesenseError('identity');
    return Object.freeze({hello,helloResponse,source,link:link!,get closed(){return closed||closingStarted;},close:()=>close(),
      getRaw:(path:string)=>request(4,movesensePath(path)),
      async get<T>(resource:MovesenseResource<T>):Promise<MovesenseResponse<T>>{const r=status(await request(4,movesensePath(resource.path)));try{return {...r,data:resource.decode(r.payload)};}catch(error){throw new MovesenseError(error instanceof MovesenseError?error.code:'format',undefined,r.raw);}},
      async subscribe<T>(stream:MovesenseStream<T>):Promise<MovesenseSubscription>{
        check();if(slots.size>=4||download)throw new MovesenseError('busy');movesenseInteger(stream.frameBytes,1,65536);if(typeof stream.decode!=='function')throw new MovesenseError('input');
        const path=movesensePath(stream.path),ref=nextReference(),slot:Slot={stream:{...stream},confirmed:false,early:[],sequence:0};if(path.length+2>link!.maxWriteBytes)throw new MovesenseError('capacity');slots.set(ref,slot);
        try{const response=status(await request(1,path,ref));check();slot.confirmed=true;for(const reading of slot.early)deliver(slot,reading);slot.early=[];return Object.freeze({reference:ref,path:stream.path,response,unsubscribe:()=>unsubscribe(ref)});}
        catch(error){if(slot.partial)clearTimeout(slot.partial.timer);slots.delete(ref);if(slot.early.length)fail(new MovesenseError('integrity'));throw error;}
      },
      async fetchLog(logId:number,bounds:{maxBytes?:number;timeoutMs?:number;expectedBytes?:bigint}={}){
        check();movesenseInteger(logId,0,0xffffffff);if(slots.size||download||command)throw new MovesenseError('busy');const max=movesenseInteger(bounds.maxBytes??16777216,1,268435456),ms=movesenseInteger(bounds.timeoutMs??60000,1,300000),ref=nextReference(),data=new Uint8Array(4);new DataView(data.buffer).setUint32(0,logId,true);
        let yes!:()=>void,no!:(e:MovesenseError)=>void;const done=new Promise<void>((resolve,reject)=>{yes=resolve;no=reject;});void done.catch(()=>{});
        if(bounds.expectedBytes!==undefined&&(typeof bounds.expectedBytes!=='bigint'||bounds.expectedBytes<0n||bounds.expectedBytes>BigInt(max)))throw new MovesenseError('capacity');
        const d={reference:ref,offset:0,chunks:[] as Uint8Array[],packets:[] as Uint8Array[],bytes:0,max,expectedBytes:bounds.expectedBytes,ended:false,finish:(e?:MovesenseError)=>{e?no(e):yes();}};download=d;
        try{await deadline((async()=>{status(await request(3,data,ref));await done;})(),ms);check();const bytes=new Uint8Array(d.offset);let offset=0;for(const chunk of d.chunks){bytes.set(chunk,offset);offset+=chunk.length;}return {logId,bytes,packets:d.packets,complete:true as const};}
        catch(error){fail(error);throw error;}finally{if(download===d)download=undefined;}
      },
      clearLogbook:()=>request(5).then(status),
      setLoggerConfig:async(paths:readonly string[])=>{if(!Array.isArray(paths)||paths.length>32||new Set(paths).size!==paths.length)throw new MovesenseError('input');const encoded=paths.map(movesensePath),bytes=new Uint8Array(encoded.reduce((n,p)=>n+p.length+1,0));let offset=0;for(const p of encoded){bytes.set(p,offset);offset+=p.length+1;}return status(await request(6,bytes));},
      setLoggerState:(state:2|3)=>{if(state!==2&&state!==3)throw new MovesenseError('input');return request(9,Uint8Array.of(state)).then(status);},
      setSystemMode:(mode:number)=>request(7,Uint8Array.of(movesenseInteger(mode,0,255))).then(status),
      setUtcTime:(us:bigint)=>{if(typeof us!=='bigint'||us<0n||us>0xffffffffffffffffn)throw new MovesenseError('input');const data=new Uint8Array(8);new DataView(data.buffer).setBigUint64(0,us,true);return request(8,data).then(status);},
      stats:()=>({received,pendingReadings:pendingCount,retainedBytes:pendingBytes,referencesUsed:reference}),
    });
  }catch(error){await close(true);throw error instanceof MovesenseError?error:new MovesenseError('transport');}
}
