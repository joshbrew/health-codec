import{AranetError,type AranetModel}from'./types.js';
import type{AranetHistoryParameter,AranetHistoryValue}from'./history-types.js';
import{aranetHistoryParameters,aranetHistoryParameter,type AranetHistorySession}from'./history.js';
import{aranetQuantity,aranetTemperature,aranetPressure,aranetHumidity2}from'./quantity.js';
export type AranetNotificationParameter=AranetHistoryParameter<'aranet4'|'aranet2'>;
export interface AranetNotificationFrame<P extends AranetNotificationParameter=AranetNotificationParameter>{readonly protocol:'v1';readonly parameter:P;readonly header:{readonly parameterCode:number;readonly startIndex:number;readonly count:number};readonly values:readonly AranetHistoryValue<P>[];readonly raw:Uint8Array;readonly trailingBytes:Uint8Array}
export interface AranetLogMetadata{readonly totalReadings:number;readonly intervalSeconds:number;readonly ageSeconds:number;readonly raw:{readonly totalReadings:Uint8Array;readonly interval:Uint8Array;readonly age:Uint8Array}}
export interface AranetNotificationPage<P extends AranetNotificationParameter=AranetNotificationParameter>{readonly protocol:'v1';readonly parameter:P;readonly source:AranetHistorySession['source'];readonly receivedTimeMs:number;readonly startIndex:number;readonly count:number;readonly done:boolean;readonly values:readonly AranetHistoryValue<P>[];
  /** Original notification frames;metadata comes from separate characteristic reads,never a synthesized v2 header. */
  readonly frames:readonly AranetNotificationFrame<P>[];readonly metadata:AranetLogMetadata;
}
export interface AranetNotificationOptions{readonly startIndex?:number;readonly endIndex?:number;readonly maxRecords?:number;readonly maxPackets?:number;readonly maxBytes?:number;
  /** Default16,maximum64 requested samples per native notification burst. Unsubscribed before yielding. */
  readonly windowRecords?:number;
  /** Callback-only producer cannot await consumers;overflow closes visibly. Defaults32 packets/8192 bytes. */
  readonly maxBufferedPackets?:number;readonly maxBufferedBytes?:number;readonly timeoutMs?:number;readonly signal?:AbortSignal;
}
const validParameter=(p:string)=>['temperature','humidity','humidity2','pressure','co2'].includes(p),integer=(v:number,min:number,max:number)=>{if(!Number.isSafeInteger(v)||v<min||v>max)throw new AranetError('input');return v;};
/** Native v1 notification command0x82,param,zero16,start16,end16. Both indices are one-based,inclusive. */
export function aranetNotificationCommand(parameter:AranetNotificationParameter,startIndex:number,endIndex:number):Uint8Array{if(!validParameter(parameter))throw new AranetError('input');integer(startIndex,1,65535);integer(endIndex,startIndex,65535);return Uint8Array.of(0x82,aranetHistoryParameters[parameter].code,0,0,startIndex&255,startIndex>>8,endIndex&255,endIndex>>8);}
/** Native4-byte notification header;no invented total/interval/age fields. Declared samples only;tail stays raw. */
export function decodeAranetNotification<P extends AranetNotificationParameter>(parameter:P,input:Uint8Array):AranetNotificationFrame<P>{
  if(!validParameter(parameter))throw new AranetError('input');if(!(input instanceof Uint8Array)||input.length<4||input.length>512)throw new AranetError('format');const raw=input.slice(),v=new DataView(raw.buffer),header={parameterCode:raw[0],startIndex:v.getUint16(1,true),count:raw[3]},width=parameter==='humidity'?1:2,used=4+header.count*width;
  if(header.parameterCode!==aranetHistoryParameters[parameter].code||used>raw.length||header.count>0&&(header.startIndex<1||header.startIndex+header.count-1>65535))throw new AranetError('format');
  const values:AranetHistoryValue<P>[]=[];for(let i=0,o=4;i<header.count;i++,o+=width){const word=width===1?raw[o]:v.getUint16(o,true),q=parameter==='temperature'?aranetTemperature(word):parameter==='pressure'?aranetPressure(word):parameter==='humidity2'?aranetHumidity2(word):parameter==='co2'?aranetQuantity(word,'ppm',1,!!(word&0x8000)):aranetQuantity(word,'%');values.push(q as AranetHistoryValue<P>);}
  return{protocol:'v1',parameter,header,values,raw,trailingBytes:raw.subarray(used)};
}
export interface AranetNotificationSession extends Omit<AranetHistorySession,'read'>{readonly enabled:boolean;metadata():Promise<AranetLogMetadata>;subscribe(receive:(raw:Uint8Array)=>void):Promise<void>;unsubscribe():Promise<void>}
/** Read one bounded notification burst fully and unsubscribe before yielding;no background listener/queue/timer while paused.
 * Request-before-subscribe order follows both pinned primary references. No guessed notification stop command is sent.
 */
export async function* streamAranetNotifications<P extends AranetNotificationParameter>(s:AranetNotificationSession,parameter:P,input:AranetNotificationOptions={}):AsyncGenerator<AranetNotificationPage<P>>{
  if(!input||typeof input!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(input)))throw new AranetError('input');const fields:Record<string,unknown>={},allowed=['startIndex','endIndex','maxRecords','maxPackets','maxBytes','windowRecords','maxBufferedPackets','maxBufferedBytes','timeoutMs','signal'];for(const k of Reflect.ownKeys(input)){const d=Object.getOwnPropertyDescriptor(input,k)!;if(typeof k!=='string'||!allowed.includes(k)||!d.enumerable||!('value'in d))throw new AranetError('input');fields[k]=d.value;}const o=fields as AranetNotificationOptions;
  const start=integer(o.startIndex??1,1,65535),end=o.endIndex===undefined?undefined:integer(o.endIndex,start,65535),maxRecords=integer(o.maxRecords??4096,1,65535),maxPackets=integer(o.maxPackets??4096,1,65535),maxBytes=integer(o.maxBytes??1048576,4,67108864),window=integer(o.windowRecords??16,1,64),bufferPackets=integer(o.maxBufferedPackets??32,1,256),bufferBytes=integer(o.maxBufferedBytes??8192,4,131072),timeout=integer(o.timeoutMs??15000,1,120000);
  if(o.signal!==undefined&&!(o.signal instanceof AbortSignal)||end!==undefined&&end-start+1>maxRecords||!validParameter(parameter))throw new AranetError('input');aranetHistoryParameter(s.model,parameter);s.check();if(!s.enabled)throw new AranetError('unsupported');if(o.signal?.aborted)throw new AranetError('aborted');s.acquire();
  const began=performance.now();let expected=start,packets=0,bytes=0,total:number|undefined,interval:number|undefined,lastAge:number|undefined,failed=false,subscribed=false,callbackError:AranetError|undefined,rejectWait:((e:AranetError)=>void)|undefined;
  const abort=()=>{rejectWait?.(new AranetError('aborted'));void s.close();},check=()=>{if(o.signal?.aborted||s.signal.aborted)throw new AranetError('aborted');s.check();if(performance.now()-began>timeout)throw new AranetError('deadline');};
  o.signal?.addEventListener('abort',abort,{once:true});
  const pending=<T>(p:Promise<T>)=>new Promise<T>((resolve,reject)=>{let done=false;const finish=(e?:AranetError,v?:T)=>{if(done)return;done=true;clearTimeout(timer);s.signal.removeEventListener('abort',cancel);if(rejectWait===cancelWith)rejectWait=undefined;e?reject(e):resolve(v as T);},cancelWith=(e:AranetError)=>finish(e),cancel=()=>finish(new AranetError('aborted')),timer=setTimeout(()=>finish(new AranetError('deadline')),Math.max(0,timeout-(performance.now()-began)));rejectWait=cancelWith;s.signal.addEventListener('abort',cancel,{once:true});p.then(v=>finish(undefined,v),e=>finish(e instanceof AranetError?e:new AranetError('transport')));if(s.signal.aborted)cancel();});
  try{
    for(;;){check();const metadata=await pending(s.metadata());check();bytes+=metadata.raw.totalReadings.length+metadata.raw.interval.length+metadata.raw.age.length;if(bytes>maxBytes)throw new AranetError('capacity');
      if(total===undefined){total=metadata.totalReadings;interval=metadata.intervalSeconds;if(total>0&&(start>total||Math.min(end??total,total)-start+1>maxRecords))throw new AranetError('capacity');}
      else if(metadata.totalReadings!==total||metadata.intervalSeconds!==interval||lastAge!==undefined&&metadata.ageSeconds<lastAge)throw new AranetError('snapshot');lastAge=metadata.ageSeconds;
      const target=Math.min(end??total,total),windowEnd=Math.min(target,expected+window-1),frames:AranetNotificationFrame<P>[]=[],values:AranetHistoryValue<P>[]=[];
      if(total===0){const receivedTimeMs=s.clock();if(!Number.isFinite(receivedTimeMs))throw new AranetError('input');yield{protocol:'v1',source:s.source,receivedTimeMs,parameter,startIndex:expected,count:0,done:true,values,frames,metadata};return;}
      const queue:Uint8Array[]=[];let queuedBytes=0,queueError:AranetError|undefined,wake:(()=>void)|undefined;
      const receive=(raw:Uint8Array)=>{try{if(!(raw instanceof Uint8Array)||raw.length<4||raw.length>512)throw new AranetError('format');if(++packets>maxPackets||(bytes+=raw.length)>maxBytes||queue.length>=bufferPackets||queuedBytes+raw.length>bufferBytes)throw new AranetError('capacity');queue.push(raw.slice());queuedBytes+=raw.length;}catch(e){queueError=e instanceof AranetError?e:new AranetError('format');callbackError=queueError;void s.close();}wake?.();};
      await pending(s.write(aranetNotificationCommand(parameter,expected,windowEnd)));check();subscribed=true;await pending(s.subscribe(receive));check();
      let next=expected;
      while(next<=windowEnd){check();if(queueError)throw queueError;if(!queue.length){await pending(new Promise<void>(resolve=>{wake=resolve;}));wake=undefined;continue;}
        const raw=queue.shift()!;queuedBytes-=raw.length;const frame=decodeAranetNotification(parameter,raw);if(!frame.header.count||frame.header.startIndex!==next||next+frame.header.count-1>windowEnd)throw new AranetError('snapshot');frames.push(frame);values.push(...frame.values);next+=frame.header.count;
      }
      await pending(s.unsubscribe());subscribed=false;check();if(queueError)throw queueError;
      // A zero-count completion frame may follow the final samples;other queued values cannot be silently dropped.
      for(const raw of queue){const frame=decodeAranetNotification(parameter,raw);if(frame.header.count)throw new AranetError('snapshot');frames.push(frame);}queue.length=0;
      const receivedTimeMs=s.clock();if(!Number.isFinite(receivedTimeMs))throw new AranetError('input');const done=windowEnd>=target;
      yield{protocol:'v1',source:s.source,receivedTimeMs,parameter,startIndex:expected,count:values.length,done,values,frames,metadata};expected=windowEnd+1;if(done)return;
    }
  }catch(e){failed=true;void s.close();throw callbackError??(e instanceof AranetError?e:new AranetError('transport'));}
  finally{o.signal?.removeEventListener('abort',abort);if(subscribed){failed=true;void s.close();}s.release();if(failed)void s.close();}
}
