import {createSource,type SourceIdentity} from '../../core/index.js';
import {NeonError,type NeonReading,type NeonSensorName,type NeonConnectedSensor,type NeonStreamPort,type NeonClockAnchor,type NeonSampleMap} from './models.js';
import {createNeonClient,selectNeonSensor,type NeonClientOptions,type NeonClient} from './http.js';
import {decodeNeonRtp,decodeNeonRtcp,decodeNeonGaze,decodeNeonEyeEvent,decodeNeonImu,neonUnixNanoseconds,neonInteger} from './codec.js';
export interface NeonBatch<K extends NeonSensorName=NeonSensorName>{readonly sensor:K;readonly source:Readonly<SourceIdentity>;readonly sequence:number;readonly readings:readonly NeonReading<K>[];readonly retainedBytes:number;}
export interface NeonStopReport {readonly forced:boolean;readonly portClosed:boolean;/** This closes only the owned stream, not a global device recording. */readonly recordingMayContinue:true;}
export interface NeonSessionOptions extends NeonClientOptions {
  readonly source:SourceIdentity;readonly signal?:AbortSignal;
  readonly openStream:(sensor:NeonConnectedSensor,signal:AbortSignal)=>NeonStreamPort|Promise<NeonStreamPort>;
  readonly onBatch:(batch:NeonBatch)=>void|Promise<void>;readonly onError:(error:NeonError)=>void;
  readonly connectionType?:'DIRECT'|'WEBSOCKET';readonly batchPackets?:number;readonly maxBatchBytes?:number;
  readonly streamTimeoutMs?:number;readonly closeTimeoutMs?:number;
  /** Explicit NTP era0 (1900–2036) default; use1 after rollover. Receipt time is never used to guess the era. */readonly ntpEra?:number;
  readonly maxClockAgeMs?:number;
}
const leases=new WeakSet<object>();
export interface NeonConnection {readonly source:Readonly<SourceIdentity>;readonly client:NeonClient;readonly closed:boolean;start(sensor:NeonSensorName):Promise<void>;stop():Promise<NeonStopReport>;close():Promise<void>;}
/** One active sensor stream; lazy start and stop preserve a small predictable workflow without idle acquisitions. */
export async function connectNeon(options:NeonSessionOptions):Promise<NeonConnection> {
  const o={...options},source=createSource(o.source),client=createNeonClient(o),life=new AbortController();
  if(source.deviceId!==o.expectedDeviceId){client.close();throw new NeonError('ownership');}
  const timeout=neonInteger(o.streamTimeoutMs??15000,1,300000),closeTimeout=neonInteger(o.closeTimeoutMs??2000,1,30000),batchPackets=neonInteger(o.batchPackets??8,1,256),maxBytes=neonInteger(o.maxBatchBytes??262144,1024,16*1024**2),ntpEra=neonInteger(o.ntpEra??0,0,100),maxAge=neonInteger(o.maxClockAgeMs??30000,1,3600000);
  if(typeof o.openStream!=='function'||typeof o.onBatch!=='function'||typeof o.onError!=='function')throw new NeonError('input');
  let closed=false,opening=false,sequence=0;
  interface Active {port:NeonStreamPort;controller:AbortController;stopping:boolean;stop?:Promise<NeonStopReport>;}
  let active:Active|undefined;
  const cancelled=new Set<(error:NeonError)=>void>();
  function bound<T>(run:()=>T|Promise<T>,ms=timeout):Promise<T>{return new Promise((resolve,reject)=>{if(closed){reject(new NeonError('closed'));return;}let done=false;const finish=(error?:NeonError,value?:T)=>{if(done)return;done=true;clearTimeout(timer);cancelled.delete(cancel);error?reject(error):resolve(value as T);},cancel=(e:NeonError)=>finish(e),timer=setTimeout(()=>finish(new NeonError('deadline')),ms);cancelled.add(cancel);Promise.resolve().then(run).then(v=>finish(undefined,v),e=>finish(e instanceof NeonError?e:new NeonError('transport')));});}
  async function stop():Promise<NeonStopReport>{const state=active;if(!state)return{forced:false,portClosed:true,recordingMayContinue:true};if(state.stop)return state.stop;state.stopping=true;for(const cancel of [...cancelled])cancel(new NeonError('closed'));
    state.stop=(async()=>{let forced=true;try{let timer:ReturnType<typeof setTimeout>;const result=await Promise.race([Promise.resolve().then(()=>state.port.close()),new Promise<{forced:boolean}>(resolve=>{timer=setTimeout(()=>resolve({forced:true}),closeTimeout);})]).finally(()=>clearTimeout(timer!));forced=result.forced||!state.port.closed;}catch{}state.controller.abort();if(!forced)leases.delete(state.port);else{closed=true;client.close();life.abort();}if(active===state)active=undefined;return{forced,portClosed:state.port.closed,recordingMayContinue:true as const};})();return state.stop;
  }
  async function close(){if(!closed){closed=true;client.close();for(const cancel of [...cancelled])cancel(new NeonError('closed'));if(opening&&!active)life.abort();}o.signal?.removeEventListener('abort',abort);await stop();life.abort();}
  const abort=()=>{for(const cancel of [...cancelled])cancel(new NeonError('aborted'));void close();};o.signal?.addEventListener('abort',abort,{once:true});
  if(o.signal?.aborted){await close();throw new NeonError('aborted');}
  try{await client.getStatus({signal:life.signal});}catch(e){await close();throw e;}
  async function start(sensor:NeonSensorName){if(closed)throw new NeonError('closed');if(active||opening)throw new NeonError('busy');opening=true;
    try{
      const status=await client.getStatus({signal:life.signal}),descriptor=Object.freeze({...selectNeonSensor(status.data,sensor,o.connectionType)}),controller=new AbortController(),abortPort=()=>controller.abort();life.signal.addEventListener('abort',abortPort,{once:true});
      let port:NeonStreamPort;try{port=await bound(async()=>{const p=await o.openStream(descriptor,controller.signal);if(closed||controller.signal.aborted){await p.close().catch(()=>{});throw new NeonError('closed');}return p;});}catch(e){controller.abort();life.signal.removeEventListener('abort',abortPort);await close();throw e;}
      if(!port||typeof port.read!=='function'||typeof port.close!=='function'||leases.has(port)){controller.abort();life.signal.removeEventListener('abort',abortPort);await close();throw new NeonError('ownership');}
      leases.add(port);const state:Active={port,controller,stopping:false};active=state;
      if(port.closed||!port.descriptor||port.descriptor.sensor!==sensor||typeof port.descriptor.encoding!=='string'||!port.descriptor.encoding||typeof port.descriptor.sdp!=='string'||port.descriptor.sdp.length>262144||!Number.isInteger(port.descriptor.payloadType)||port.descriptor.payloadType<0||port.descriptor.payloadType>127||!Number.isSafeInteger(port.descriptor.clockRate)||port.descriptor.clockRate<1||port.descriptor.clockRate>1000000000){life.signal.removeEventListener('abort',abortPort);await stop();await close();throw new NeonError('ownership');}
      const streamDescriptor=Object.freeze({...port.descriptor});
      const pump=async()=>{let anchor:NeonClockAnchor|undefined,last:number|undefined,ssrc:number|undefined;try{
        while(active===state&&!controller.signal.aborted&&!state.stopping){const readings:NeonReading[]= [];let size=0;
          await bound(async()=>{let controls=0;while(readings.length<batchPackets){if(controller.signal.aborted)throw new NeonError('closed');const part=await port.read();if(controller.signal.aborted)throw new NeonError('closed');if(!Number.isFinite(part.receivedTimeMs))throw new NeonError('format');
              if(part.kind==='rtcp'){if(++controls>256)throw new NeonError('capacity');for(const report of decodeNeonRtcp(part.bytes))if(ssrc===undefined||report.ssrc===ssrc)anchor=Object.freeze({ssrc:report.ssrc,rtpTimestamp:report.rtpTimestamp,ntpSeconds:report.ntpSeconds,ntpFraction:report.ntpFraction,ntpEra,receivedTimeMs:part.receivedTimeMs});continue;}
              if(part.kind!=='rtp')throw new NeonError('format');const packet=decodeNeonRtp(part.bytes);if(packet.payloadType!==streamDescriptor.payloadType)throw new NeonError('format');if(ssrc===undefined)ssrc=packet.ssrc;else if(ssrc!==packet.ssrc)throw new NeonError('ownership');if(anchor?.ssrc!==ssrc)anchor=undefined;
              const delta=last===undefined?undefined:(packet.sequence-last+65536)%65536,sequenceStatus=delta===undefined?'first':delta===1?'next':delta===0||delta>=32768?'duplicate-or-reordered':'gap';if(delta===undefined||delta>0&&delta<32768)last=packet.sequence;
              const data:NeonSampleMap[NeonSensorName]=sensor==='gaze'?decodeNeonGaze(packet.payload):sensor==='imu'?decodeNeonImu(packet.payload):sensor==='eye_events'?decodeNeonEyeEvent(packet.payload):packet;
              size+=packet.raw.byteLength+1024;if(size>maxBytes)throw new NeonError('capacity');const currentAnchor=anchor&&part.receivedTimeMs-anchor.receivedTimeMs>=0&&part.receivedTimeMs-anchor.receivedTimeMs<=maxAge?anchor:undefined;
              readings.push({sensor,source,descriptor:streamDescriptor,data,packet,receivedTimeMs:part.receivedTimeMs,anchor:currentAnchor,timestampUnixNs:currentAnchor?neonUnixNanoseconds(packet,currentAnchor,streamDescriptor.clockRate):undefined,sequenceStatus,missingSequenceNumbers:sequenceStatus==='gap'?delta!-1:0});
          }});
          if(o.authorize)await bound(async()=>{try{await o.authorize!();}catch{throw new NeonError('ownership');}});
          if(!closed&&!controller.signal.aborted&&!state.stopping)await o.onBatch({sensor,source,sequence:sequence++,readings,retainedBytes:size});
        }
      }catch(e){if(!controller.signal.aborted&&!closed&&!state.stopping){const error=e instanceof NeonError?e:new NeonError('transport');await stop();try{o.onError(error);}catch{}}}finally{life.signal.removeEventListener('abort',abortPort);}};
      void pump();
    }finally{opening=false;}
  }
  return Object.freeze({source,client,start,stop,close,get closed(){return closed;}});
}
