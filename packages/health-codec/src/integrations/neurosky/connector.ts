import {openThinkGearPort,type ThinkGearPortOptions} from './port-session.js';
import {ThinkGearError,type ThinkGearJsonFrame,type ThinkGearConnectorBatch,type ThinkGearCloseReport,type ThinkGearConnectorMessage,type ThinkGearObject} from './models.js';
import {createThinkGearJsonDecoder,validateThinkGearJson} from './json.js';
import {thinkGearInteger} from './codec.js';
import type {ThinkGearAuthorization,ThinkGearConnectorParams,ThinkGearConnectorMethod,ThinkGearConnectorResult} from './connector-contracts.js';
export interface ThinkGearConnectorOptions extends ThinkGearPortOptions {
  readonly authorization:ThinkGearAuthorization;
  readonly enableRawOutput?:boolean;readonly format?:'Json'|'EventListener';readonly maxMessageBytes?:number;
  readonly maxInterleavedMessages?:number;
}
export interface ThinkGearConnectorConnection {
  readonly closed:boolean;readonly format:'Json'|'EventListener';readonly authorizationMode:'required'|'legacy-no-auth';
  read():Promise<ThinkGearConnectorBatch>;
  /** One native request/reader at a time. No native request IDs exist; a timeout closes the socket rather than accepting a later ambiguous reply. Stop common consumption before calling native tools. */
  call<M extends ThinkGearConnectorMethod>(method:M,params:ThinkGearConnectorParams[M]):Promise<ThinkGearConnectorResult<M>>;
  stats():{readonly frames:number;readonly pendingBytes:number;readonly framingWhitespaceBytes:number;readonly recordingMayContinue:boolean};
  close():Promise<ThinkGearCloseReport>;
}
/** JSON TGSP only. Host owns the selected service/headset/person binding; the protocol has no verifiable per-sample identity or source timestamp. */
export async function connectThinkGearConnector(input:ThinkGearConnectorOptions):Promise<ThinkGearConnectorConnection>{
  const options={...input,authorization:{...input.authorization}},auth=options.authorization;
  if(typeof auth.appName!=='string'||!auth.appName.trim()||auth.appName.length>255||auth.mode!==undefined&&!['required','legacy-no-auth'].includes(auth.mode)||auth.mode!=='legacy-no-auth'&&(!('appKey'in auth)||typeof auth.appKey!=='string'||!/^[a-f0-9]{40}$/i.test(auth.appKey))||options.enableRawOutput!==undefined&&typeof options.enableRawOutput!=='boolean'||options.format!==undefined&&!['Json','EventListener'].includes(options.format))throw new ThinkGearError('input');
  const decoder=createThinkGearJsonDecoder(options),target=thinkGearInteger(options.batchSamples??32,1,2048),maxBytes=thinkGearInteger(options.maxBatchBytes??1048576,256,16777216),maxInterleaved=thinkGearInteger(options.maxInterleavedMessages??64,1,4096),encoder=new TextEncoder();
  let recording=false,format=options.format??'Json',sequence=0,index=0;
  const session=await openThinkGearPort(options,()=>decoder.stats().pendingBytes,()=>recording);
  const next=async()=>{const part=await session.take((bytes,receipt)=>{let value:{frame:ThinkGearJsonFrame;receipt:number}|undefined;const consumed=decoder.feed(bytes,frame=>{value={frame,receipt};return false;});return{consumed,value};});if(part.frame.native.rawEeg!==undefined||part.frame.native.rawEegMulti!==undefined)index++;return part;};
  const write=async(value:ThinkGearObject)=>{validateThinkGearJson(value);const bytes=encoder.encode(JSON.stringify(value)+'\r');if(bytes.length>65536)throw new ThinkGearError('capacity');await session.write(bytes);};
  const object=(v:unknown):v is ThinkGearObject=>!!v&&typeof v==='object'&&!Array.isArray(v);
  const number=(v:unknown)=>typeof v==='number'&&Number.isFinite(v),id=(v:unknown)=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0;
  const user=(v:unknown)=>object(v)&&typeof v.userName==='string'&&id(v.userId);
  const checked=(frame:ThinkGearJsonFrame)=>{if(frame.native.isAuthorized===false)throw new ThinkGearError('approval');return frame;};
  try{await session.run(async()=>{
    if(auth.mode!=='legacy-no-auth'){await write({appName:auth.appName,appKey:auth.appKey});const first=checked((await next()).frame);if(first.native.isAuthorized!==true)throw new ThinkGearError('format');}
    await write({enableRawOutput:options.enableRawOutput??false,format});
  });}catch(e){await session.close();throw e;}
  return Object.freeze({get closed(){return session.closed;},get format(){return format;},authorizationMode:auth.mode??'required',close:session.close,stats:()=>({...decoder.stats(),recordingMayContinue:recording}),
    read:()=>session.run(async()=>{
      const messages:ThinkGearJsonFrame[]=[];const firstReceivedRawIndex=index;let bytes=0,count=0,receivedTimeMs=0;
      while(messages.length<128&&count<target){const part=await next(),frame=checked(part.frame),n=frame.native;bytes+=frame.raw.length;if(bytes>maxBytes)throw new ThinkGearError('capacity');messages.push(frame);receivedTimeMs=part.receipt;const raw=n.rawEeg!==undefined||n.rawEegMulti!==undefined;if(raw)count++;
        if(!raw||Object.keys(n).some(k=>!['rawEeg','rawEegMulti'].includes(k)))break;
      }
      const result:ThinkGearConnectorBatch={protocol:'thinkgear-connector',source:session.source,sequence:sequence++,receivedTimeMs,authorizationMode:auth.mode??'required',messages,sampleRateHz:options.sampleRateHz,firstReceivedRawIndex,clock:'received-order-no-device-clock',lossDetection:'no-native-sample-counter'};return result;
    }),
    async call<M extends ThinkGearConnectorMethod>(method:M,params:ThinkGearConnectorParams[M]):Promise<ThinkGearConnectorResult<M>>{
      // Build/validate before taking the operation lease,so invalid arguments never send a partial command.
      validateThinkGearJson(params);if(!object(params))throw new ThinkGearError('input');const p=JSON.parse(JSON.stringify(params)) as ThinkGearObject;let command:ThinkGearObject,match:((value:ThinkGearConnectorMessage)=>boolean)|undefined,expected:string[]=[];
      const applicationName=auth.appName;
      if(method==='configure'){if(!['Json','EventListener'].includes(p.format as string)||p.enableRawOutput!==undefined&&typeof p.enableRawOutput!=='boolean'||recording)throw new ThinkGearError('input');expected=['format','enableRawOutput'];command={format:p.format,enableRawOutput:p.enableRawOutput};}
      else if(method==='startRecording'){if(recording)throw new ThinkGearError('busy');const record=p.record;if(!object(record)||Object.keys(record).some(k=>!['rawEeg','poorSignalLevel','eSense','eegPower','blinkStrength'].includes(k)||typeof record[k]!=='boolean'))throw new ThinkGearError('input');expected=['record'];command={startRecording:record,applicationName};}
      else if(method==='stopRecording'||method==='cancelRecording'){if(!recording)throw new ThinkGearError('ownership');command=method==='stopRecording'?{stopRecording:applicationName}:{cancelRecording:applicationName};match=v=>v.status===(method==='stopRecording'?'recordingStopped':'canceled');}
      else if(method==='recordEvent'){if(!recording)throw new ThinkGearError('ownership');const data=p.eventData;if(!['question','generic'].includes(p.eventType as string)||!object(data)||p.time!==undefined&&!number(p.time))throw new ThinkGearError('input');if(p.eventType==='question'&&(['question','answer','userAnswer'].some(k=>typeof data[k]!=='string')||typeof data.result!=='boolean'))throw new ThinkGearError('input');expected=['eventType','eventData','time'];command={eventType:p.eventType,eventData:data,time:p.time,applicationName};}
      else if(method==='getSessionIds'){command={getSessionIds:applicationName};match=v=>Object.hasOwn(v,'availableSessionIds');}
      else if(method==='getSession'){if(format!=='EventListener')throw new ThinkGearError('unsupported');if(!id(p.sessionId))throw new ThinkGearError('input');expected=['sessionId'];command={getSessionId:p.sessionId,applicationName};match=v=>v.sessionId===p.sessionId&&Object.hasOwn(v,'data');}
      else if(method==='getApplications'){command={getAppNames:null};match=v=>Object.hasOwn(v,'appNames');}
      else if(method==='getUsers'){command={getUsers:applicationName};match=v=>Object.hasOwn(v,'users');}
      else if(method==='setUser'||method==='deleteUser'){if(recording)throw new ThinkGearError('busy');if(typeof p.userName!=='string'||!p.userName.trim()||p.userName.length>255||p.userId!==undefined&&!id(p.userId)||method==='deleteUser'&&!id(p.userId))throw new ThinkGearError('input');expected=['userName','userId'];const value={userName:p.userName,...(p.userId!==undefined?{userId:p.userId}:{})};command=method==='setUser'?{setUser:value}:{deleteUser:value};match=v=>Object.hasOwn(v,method==='setUser'?'setUserSuccess':'deleteUserSuccess');}
      else throw new ThinkGearError('unsupported');
      if(Object.keys(p).some(k=>!expected.includes(k)))throw new ThinkGearError('ownership');
      return session.run(async()=>{
        if(method==='startRecording')recording=true;await write(command);if(method==='configure')format=p.format as typeof format;
        if(!match)return {sent:true,acknowledged:false} as ThinkGearConnectorResult<M>;
        const interleaved:ThinkGearJsonFrame[]=[];let bytes=0;
        for(;;){const frame=checked((await next()).frame),v=frame.native;if(!match(v)){bytes+=frame.raw.length;if(interleaved.length>=maxInterleaved||bytes>maxBytes)throw new ThinkGearError('capacity');interleaved.push(frame);continue;}
          if(method==='stopRecording'&&(!id(v.sessionId)||typeof v.filePath!=='string')||method==='getSessionIds'&&v.availableSessionIds!==null&&(!Array.isArray(v.availableSessionIds)||v.availableSessionIds.some(s=>!object(s)||!id(s.sessionId)||!number(s.timeStamp)))||method==='getApplications'&&v.appNames!==null&&(!Array.isArray(v.appNames)||v.appNames.some(s=>typeof s!=='string'))||method==='getUsers'&&(!Array.isArray(v.users)||v.users.some(u=>!user(u)))||method==='getSession'&&(!Array.isArray(v.data)||v.data.some(row=>!object(row))))throw new ThinkGearError('format');
          if(method==='setUser'||method==='deleteUser'){const u=method==='setUser'?v.setUserSuccess:v.deleteUserSuccess;if(!user(u)||u!.userName!==p.userName||p.userId!==undefined&&u!.userId!==p.userId)throw new ThinkGearError('ownership');}
          if(method==='stopRecording'||method==='cancelRecording')recording=false;
          return {acknowledged:true,reply:frame,interleaved} as unknown as ThinkGearConnectorResult<M>;
        }
      });
    },
  });
}
