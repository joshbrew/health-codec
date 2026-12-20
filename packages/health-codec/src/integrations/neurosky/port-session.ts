import {createSource,type SourceIdentity} from '../../core/index.js';
import {BytePortError} from '../../local/ports.js';
import {ThinkGearError,type ThinkGearPort,type ThinkGearCloseReport} from './models.js';
import {thinkGearInteger,thinkGearBytes} from './codec.js';
export interface ThinkGearPortOptions {
  readonly source:SourceIdentity;readonly openPort:(signal:AbortSignal)=>ThinkGearPort|Promise<ThinkGearPort>;
  readonly signal?:AbortSignal;/** Whole operation,including fragmented input. */readonly timeoutMs?:number;readonly closeTimeoutMs?:number;
  /** Explicit native nominal rate,not inferred from model name/receipt timing. */readonly sampleRateHz?:number;
  readonly batchSamples?:number;readonly maxBatchBytes?:number;
}
const leases=new WeakSet<object>();
const normalize=(e:unknown)=>e instanceof ThinkGearError?e:e instanceof BytePortError?new ThinkGearError(e.code):new ThinkGearError('transport');
/** Shared owned byte lifecycle; one operation at a time,no prefetch/no per-sample timer. */
export async function openThinkGearPort(input:ThinkGearPortOptions,partial:()=>number=()=>0,recording:()=>boolean=()=>false){
  const options={...input},source=createSource(options.source),timeout=thinkGearInteger(options.timeoutMs??15000,1,300000),closeTimeout=thinkGearInteger(options.closeTimeoutMs??2000,1,30000);
  if(typeof options.openPort!=='function'||options.sampleRateHz!==undefined&&(!Number.isFinite(options.sampleRateHz)||options.sampleRateHz<=0||options.sampleRateHz>16384))throw new ThinkGearError('input');
  let port:ThinkGearPort|undefined,closed=false,busy=false,closing:Promise<ThinkGearCloseReport>|undefined,pending=new Uint8Array(0),offset=0,receipt=0,terminal:ThinkGearError|undefined;
  const life=new AbortController(),cancels=new Set<(error:ThinkGearError)=>void>();
  const check=()=>{if(closed||options.signal?.aborted)throw terminal??new ThinkGearError(options.signal?.aborted?'aborted':'closed');};
  function bound<T>(fn:()=>Promise<T>,ms=timeout,cleanup=false):Promise<T>{return new Promise((resolve,reject)=>{
    if(!cleanup){try{check();}catch(e){reject(e);return;}}
    let done=false;const finish=(error?:ThinkGearError,value?:T)=>{if(done)return;done=true;clearTimeout(timer);cancels.delete(cancel);error?reject(error):resolve(value as T);},cancel=(e:ThinkGearError)=>finish(e),timer=setTimeout(()=>{const e=new ThinkGearError('deadline');finish(e);if(!cleanup){terminal=e;void close();}},ms);
    if(!cleanup)cancels.add(cancel);Promise.resolve().then(()=>{if(!cleanup)check();return fn();}).then(value=>finish(undefined,value),e=>finish(normalize(e)));
  });}
  function close():Promise<ThinkGearCloseReport>{
    if(closing)return closing;closed=true;options.signal?.removeEventListener('abort',aborted);const partialBytes=pending.length-offset+partial(),recordingMayContinue=recording();for(const cancel of [...cancels])cancel(terminal??new ThinkGearError('closed'));life.abort();
    closing=(async()=>{let forced=!port,portClosed=false;if(port){try{const result=await bound(()=>port!.close(),closeTimeout,true);portClosed=port.closed;forced=result.forced||!portClosed;if(!forced)leases.delete(port);}catch{forced=true;portClosed=port.closed;}}pending=new Uint8Array(0);offset=0;return{forced,portClosed,partialBytes,nativeAcquisitionStopped:false as const,recordingMayContinue};})();return closing;
  }
  const aborted=()=>{terminal=new ThinkGearError('aborted');void close();};options.signal?.addEventListener('abort',aborted,{once:true});
  try{
    await bound(async()=>{check();const candidate=await options.openPort(life.signal);if(!candidate||candidate.closed||leases.has(candidate)||typeof candidate.read!=='function'||typeof candidate.write!=='function'||typeof candidate.close!=='function')throw new ThinkGearError('ownership');leases.add(candidate);if(closed){try{const r=await candidate.close();if(!r.forced&&candidate.closed)leases.delete(candidate);}catch{}throw new ThinkGearError('closed');}port=candidate;await candidate.ready;check();});
  }catch(e){await close();throw normalize(e);}
  return Object.freeze({source,check,close,get closed(){return closed;},get port(){return port!;},
    async run<T>(fn:()=>Promise<T>):Promise<T>{check();if(busy)throw new ThinkGearError('busy');busy=true;try{return await bound(fn);}catch(e){const error=normalize(e);terminal=error;await close();throw error;}finally{busy=false;}},
    async write(bytes:Uint8Array){check();thinkGearBytes(bytes);if(!bytes.length)throw new ThinkGearError('input');await port!.write(bytes);check();},
    async take<T>(consume:(bytes:Uint8Array,receivedTimeMs:number)=>{consumed:number;value?:T}):Promise<T>{
      for(;;){check();if(offset===pending.length){const part=await port!.read();check();thinkGearBytes(part.bytes);if(!part.bytes.length||!Number.isFinite(part.receivedTimeMs))throw new ThinkGearError('format');pending=part.bytes.slice();offset=0;receipt=part.receivedTimeMs;}
        const result=consume(pending.subarray(offset),receipt);if(!Number.isSafeInteger(result.consumed)||result.consumed<1||result.consumed>pending.length-offset)throw new ThinkGearError('format');offset+=result.consumed;if(result.value!==undefined)return result.value;
      }
    },
  });
}
