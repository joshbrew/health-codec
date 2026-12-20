import { createSource } from "../../../core/index.js";
import { openCommandGatt, type CommandGattLink } from "../../../transports/bluetooth/command-gatt.js";
import { ViatomError } from "../types.js";
import { viatomBound, viatomBytes } from "../codec.js";
import { viatomLinkOwners as owners } from "../ownership.js";
import { createViatomPc80Decoder, decodeViatomPc80Packet, encodeViatomPc80Request } from "./codec.js";
import { pc80RecordingTransfer } from "./transfer.js";
import type { ViatomPc80Frame, ViatomPc80Packet } from "./types.js";
import type { ViatomPc80NativeOptions, ViatomPc80NativeFeed, ViatomPc80Calendar,
  ViatomPc80NativeClose, ViatomPc80NativeMetadata, ViatomPc80TimeWrite } from "./native-types.js";

export const viatomPc80Gatt = Object.freeze({
  service:"0000fff0-0000-1000-8000-00805f9b34fb",command:"0000fff2-0000-1000-8000-00805f9b34fb",
  response:"0000fff1-0000-1000-8000-00805f9b34fb",maxWriteBytes:20,maxNotifyBytes:16384,
});
/** Native clock payload is binary second/minute/hour/day/month/yearLE/weekday,not the seven-byte BCD result calendar. */
export function encodeViatomPc80Time(input: ViatomPc80Calendar): Uint8Array {
  if(!input||typeof input!=="object")throw new ViatomError("input");
  const c={...input};
  for(const [n,min,max]of [[c.year,1,9999],[c.month,1,12],[c.day,1,31],[c.hour,0,23],[c.minute,0,59],[c.second,0,59],[c.weekday,1,7]])viatomBound(n,min,max);
  const d=new Date(0);d.setUTCFullYear(c.year,c.month-1,c.day);d.setUTCHours(c.hour,c.minute,c.second,0);
  if(d.getUTCFullYear()!==c.year||d.getUTCMonth()!==c.month-1||d.getUTCDate()!==c.day||d.getUTCDay()+1!==c.weekday)throw new ViatomError("input");
  return Uint8Array.of(c.second,c.minute,c.hour,c.day,c.month,c.year&255,c.year>>>8,c.weekday);
}
/** Direct selected PC80 communication with explicit continuous or opt-in verified fixed SCP transfer. No scan,measurement control,automatic clock sync or retries. */
export function createViatomPc80(input: ViatomPc80NativeOptions): ViatomPc80NativeFeed {
  if(!input||input.session!=="native"||input.profile!=="pc80b-150hz-v1"||typeof input.expectedDeviceId!=="string"||!input.expectedDeviceId||input.expectedDeviceId.length>256||
    [input.device,input.openLink].filter(Boolean).length!==1||(input.heartbeatMs!==undefined&&input.heartbeatMs!==false&&input.heartbeatMs!==1000)||
    (input.timeSync!==undefined&&typeof input.timeSync!=="function"))throw new ViatomError("input");
  const infoPin=viatomBytes(input.expectedInfoBytes,6,8),serialPin=viatomBytes(input.expectedSerialBytes,12,12);
  if(![6,8].includes(infoPin.length))throw new ViatomError("input");
  const o={...input,source:createSource({...input.source,deviceId:input.expectedDeviceId})},
    deviceType=viatomBound(o.expectedDeviceType,0,255),filter=o.expectedFilterMode===undefined?undefined:viatomBound(o.expectedFilterMode,0,1),
    timeout=viatomBound(o.timeoutMs??5000,1,300000),closeTimeout=viatomBound(o.closeTimeoutMs??2000,1,30000),
    maxFrames=viatomBound(o.maxBufferedFrames??8,1,64),maxWrites=viatomBound(o.maxPendingWrites??16,1,64),
    decoder=createViatomPc80Decoder(),life=new AbortController(),pending=new Set<Promise<unknown>>();
  if(o.signal?.aborted)throw new ViatomError("aborted");
  let link:CommandGattLink|undefined,owned=false,closed=false,closing:Promise<ViatomPc80NativeClose>|undefined,
    failure:ViatomError|undefined,info:ViatomPc80NativeMetadata["info"]=null,transfer:ViatomPc80NativeMetadata["transfer"]=null,
    serialVerified=false,mode:ViatomPc80NativeMetadata["transferMode"]="unknown",receivedFrames=0,deliveredFrames=0,writes=0,transferAcks=0,dataAcks=0,rejectedTransfers=0,
    heartbeatWrites=0,timeWrites=0,discardedFrames=0,discardedPartialBytes=0,timePending=false,
    heartbeat:ReturnType<typeof setInterval>|undefined,tail:Promise<void>=Promise.resolve();
  const queue:{bytes:Uint8Array;receivedTimeMs:number}[]=[];
  let request:{command:number;resolve:(f:ViatomPc80Frame)=>void;reject:(e:ViatomError)=>void}|undefined;
  const normalized=(e:unknown)=>e instanceof ViatomError?e:new ViatomError("transport");
  const check=()=>{if(closed||life.signal.aborted)throw failure??new ViatomError(o.signal?.aborted?"aborted":"closed");};
  function track<T>(p:Promise<T>):Promise<T>{pending.add(p);void p.finally(()=>pending.delete(p)).catch(()=>{});return p;}
  async function bounded<T>(fn:()=>T|Promise<T>):Promise<T>{
    check();let timer:ReturnType<typeof setTimeout>|undefined,abort:(()=>void)|undefined;
    try{return await Promise.race([track(Promise.resolve().then(()=>{check();return fn();})),new Promise<T>((_,reject)=>{
      timer=setTimeout(()=>reject(new ViatomError("deadline")),timeout);
      abort=()=>reject(failure??new ViatomError(o.signal?.aborted?"aborted":"closed"));life.signal.addEventListener("abort",abort,{once:true});
    })]);}finally{clearTimeout(timer);if(abort)life.signal.removeEventListener("abort",abort);}
  }
  function fail(e?:unknown){failure??=normalized(e);request?.reject(failure);void close();}
  function write(command:number,payload:Uint8Array):Promise<void>{
    check();if(writes>=maxWrites)throw new ViatomError("capacity");writes++;
    const raw=encodeViatomPc80Request(command,payload),job=tail.then(async()=>{
      check();await bounded(async()=>{const limit=Math.min(20,link!.maxWriteBytes);
        for(let p=0;p<raw.length;p+=limit){check();await track(link!.write(raw.slice(p,p+limit)));}
      });
      if(command===0xff)heartbeatWrites++;
    });
    tail=job.catch(()=>{});return job.catch(e=>{fail(e);throw normalized(e);}).finally(()=>{writes--;});
  }
  async function exchange(command:number,payload:Uint8Array):Promise<ViatomPc80Frame>{
    check();if(request)throw new ViatomError("busy");
    let resolve!:(f:ViatomPc80Frame)=>void,reject!:(e:ViatomError)=>void;
    const reply=new Promise<ViatomPc80Frame>((a,b)=>{resolve=a;reject=b;});void reply.catch(()=>{});
    const slot={command,resolve,reject};request=slot;
    try{return await bounded(async()=>{
      await write(command,payload);return reply;
    });}catch(e){fail(e);throw failure??normalized(e);}finally{if(request===slot)request=undefined;}
  }
  const same=(a:Uint8Array,b:Uint8Array)=>a.length===b.length&&a.every((n,i)=>n===b[i]);
  function publish(frame:ViatomPc80Frame,time:number){
    if(queue.length>=maxFrames)throw new ViatomError("capacity");
    queue.push({bytes:frame.raw.slice(),receivedTimeMs:time});
  }
  async function clockWrite(calendar:ViatomPc80Calendar):Promise<ViatomPc80TimeWrite>{
    check();if(!info||!serialVerified)throw new ViatomError("ownership");
    const c={...calendar},payload=encodeViatomPc80Time(c),raw=encodeViatomPc80Request(0x33,payload);
    await write(0x33,payload);timeWrites++;return {calendar:c,raw,acknowledgement:"transport-write-only"};
  }
  function startHeartbeat(){
    if(o.heartbeatMs!==1000||heartbeat!==undefined||mode!=="continuous")return;
    heartbeat=setInterval(()=>{if(closed||request)return;void sendHeartbeat().catch(fail);},1000);
  }
  const recording=o.recording?pc80RecordingTransfer({...o.recording},{check,fail,bounded,track,
    ack:async sequence=>{await write(0xaa,Uint8Array.of(sequence,0));dataAcks++;}}):undefined;
  function receive(bytes:Uint8Array){
    if(closed)return;const receivedTimeMs=Date.now();
    try{for(const frame of decoder.push(bytes)){
      receivedFrames++;
      const packet=decodeViatomPc80Packet(frame,{transferMode:mode});
      if(packet.kind==="info"){
        if(!same(packet.raw,infoPin))throw new ViatomError("ownership");
        info=structuredClone(packet);publish(frame,receivedTimeMs);
      }else if(packet.kind==="transfer"){
        if(!info||!same(packet.serialBytes,serialPin)||packet.deviceType!==deviceType||(filter!==undefined&&packet.filterMode!==filter))throw new ViatomError("ownership");
        if(recording&&["receiving","finishing"].includes(recording.progress().phase))throw new ViatomError("busy");
        if(packet.transferMode==="recording"&&!recording){
          rejectedTransfers++;void write(0x55,Uint8Array.of(2)).then(()=>fail(new ViatomError("unsupported"))).catch(fail);continue;
        }
        if(packet.transferMode==="recording"){recording!.start(frame);clearInterval(heartbeat);heartbeat=undefined;}
        publish(frame,receivedTimeMs);transfer=structuredClone(packet);serialVerified=true;
        mode=packet.transferMode;
        void write(0x55,Uint8Array.of(0)).then(()=>{transferAcks++;startHeartbeat();}).catch(fail);
      }else if(frame.command===0x33){
        publish(frame,receivedTimeMs);
        if(!info||!serialVerified||!o.timeSync)throw new ViatomError("access-required");
        if(timePending)throw new ViatomError("busy");timePending=true;
        void bounded(()=>o.timeSync!(structuredClone(frame),life.signal)).then(clockWrite).catch(fail).finally(()=>{timePending=false;});
      }else if(packet.kind==="record-chunk"){
        if(!info||!serialVerified||!recording)throw new ViatomError("ownership");recording.push(frame,receivedTimeMs);
      }else if(packet.kind==="continuous"){
        if(!info||!serialVerified)throw new ViatomError("ownership");
        publish(frame,receivedTimeMs);
        void write(0xaa,Uint8Array.of(packet.sequence,0)).then(()=>{dataAcks++;}).catch(fail);
      }else if(packet.kind==="fast"||packet.kind==="continuous-end"){
        if(!info||!serialVerified)throw new ViatomError("ownership");publish(frame,receivedTimeMs);
      }else{
        if(frame.command===0xaa)throw new ViatomError("ownership");
        publish(frame,receivedTimeMs);
      }
      if(request?.command===frame.command){const r=request;request=undefined;r.resolve(frame);}
    }}catch(e){fail(e);}
  }
  function close():Promise<ViatomPc80NativeClose>{
    if(closing)return closing;closed=true;clearInterval(heartbeat);heartbeat=undefined;
    o.signal?.removeEventListener("abort",abort);request?.reject(failure??new ViatomError(o.signal?.aborted?"aborted":"closed"));request=undefined;
    recording?.close(failure??new ViatomError(o.signal?.aborted?"aborted":"closed"));
    discardedFrames+=queue.length;discardedPartialBytes=decoder.stats().pendingBytes;queue.length=0;
    closing=new Promise(resolve=>{
      let done=false;
      const finish=(forced:boolean,linkClosed:boolean)=>{if(done)return;done=true;clearTimeout(timer);resolve({forced,linkClosed,nativeAcquisitionStopped:false});},
        timer=setTimeout(()=>{life.abort();finish(true,false);},closeTimeout);
      void Promise.resolve().then(async()=>{
        life.abort();let forced=false,linkClosed=false;
        if(owned&&link){try{const r=await link.close();forced=r.forced;linkClosed=!forced&&link.closed;}catch{forced=true;}}
        await Promise.allSettled([...pending]);
        if(owned&&link&&!linkClosed)forced=true;
        if(!done&&owned&&linkClosed)owners.delete(link!);
        finish(forced,linkClosed);
      }).catch(()=>finish(true,false));
    });return closing;
  }
  const abort=()=>{void close();};o.signal?.addEventListener("abort",abort,{once:true});
  const ready=(async()=>{
    link=await bounded(async()=>{
      const candidate=await(o.openLink?o.openLink(life.signal,fail):openCommandGatt({device:o.device,expectedDeviceId:o.expectedDeviceId,protocol:viatomPc80Gatt,Error:ViatomError},life.signal,fail));
      if(closed){if(!owners.has(candidate))await candidate.close();throw new ViatomError("closed");}return candidate;
    });
    if(!link||link.closed||owners.has(link))throw new ViatomError("ownership");
    owners.add(link);owned=true;
    if(link.id!==o.expectedDeviceId)throw new ViatomError("ownership");viatomBound(link.maxWriteBytes,1,512);
    await bounded(()=>link!.ready);await bounded(()=>link!.subscribe(receive));
    await exchange(0x11,new Uint8Array(6));check();
  })().catch(e=>{fail(e);throw failure??normalized(e);});void ready.catch(()=>{});
  async function getInfo(){await ready;const frame=await exchange(0x11,new Uint8Array(6));return decodeViatomPc80Packet(frame) as Extract<ViatomPc80Packet,{kind:"info"}>;}
  async function sendHeartbeat(){await ready;const frame=await exchange(0xff,Uint8Array.of(0));return decodeViatomPc80Packet(frame) as Extract<ViatomPc80Packet,{kind:"battery"}>;}
  return {
    id:o.expectedDeviceId,ready,get closed(){return closed||!!link?.closed;},
    async read(signal){await ready;check();if(signal.aborted)throw new ViatomError("aborted");const next=queue.shift();if(next)deliveredFrames++;return next??null;},
    getInfo,sendHeartbeat,async syncTime(calendar){await ready;return clockWrite(calendar);},
    async readRecording(options={}){await ready;check();if(!recording)throw new ViatomError("access-required");return recording.read(options.signal);},
    nativeMetadata(){return structuredClone({profile:o.profile,deviceId:o.expectedDeviceId,info,transfer,infoVerified:info!==null,serialVerified,transferMode:mode,recording:recording?.progress()??null,heartbeatEnabled:heartbeat!==undefined,nativeAckOwner:"health-codec",readyScope:"info-verified",failureCode:failure?.code??null});},
    nativeStats(){return {receivedFrames,deliveredFrames,bufferedFrames:queue.length,pendingBytes:decoder.stats().pendingBytes,pendingWrites:writes,
      transferAcks,dataAcks,rejectedTransfers,heartbeatWrites,timeWrites,discardedFrames,discardedPartialBytes};},
    close,
  };
}
