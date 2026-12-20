import {callbackDevice,type CallbackDeviceDefinition} from '../../api/callback.js';
import {healthReading} from '../../api/index.js';
import {metricKeys} from '../../api/local-utils.js';
import type {HealthMetric,HealthOperationContext,HealthPayload} from '../../api/types.js';
import {connectPupilCore,type PupilCoreClientOptions,type PupilCoreClient,type PupilCoreReader} from './client.js';
import {PupilCoreError,type PupilCoreKind,type PupilCoreMessage,type PupilCoreReply} from './models.js';
const families={gaze:['gaze'],pupil:['pupil'],fixation:['fixation'],blink:['blink'],surface:['surfaces.'],frame:['frame.'],annotation:['annotation'],log:['logging.'],notification:['notify.','delayed_notify.','remote_notify.'],unknown:[]} as const;
export type PupilCoreStream=Exclude<PupilCoreKind,'unknown'>;
export interface PupilCoreConnection {readonly client:PupilCoreClient;readonly closed:boolean;start(kind:PupilCoreStream):Promise<void>;stop():Promise<{readonly forced:boolean;readonly recordingMayContinue:true}>;close():Promise<void>;}
type Routes<M>={readonly [K in Extract<keyof M,HealthMetric>]:{readonly select:(message:PupilCoreMessage)=>PupilCoreMessage<Extract<M[K],PupilCoreKind>>|undefined;readonly start:(connection:PupilCoreConnection)=>Promise<void>;readonly stop:(connection:PupilCoreConnection)=>ReturnType<PupilCoreConnection['stop']>}};
export interface PupilCoreDeviceOptions extends Omit<PupilCoreClientOptions,'signal'> {readonly onIgnored?:(message:PupilCoreMessage)=>void;}
type AnnotationInput=Parameters<PupilCoreClient['annotate']>[0];
export type PupilCoreDeviceDefinition<M extends Partial<Record<HealthMetric,PupilCoreStream>>>=CallbackDeviceDefinition<Record<string,never>,PupilCoreConnection,PupilCoreMessage,Routes<M>>&{readonly commands:{readonly sendEvent:(input:AnnotationInput,context:HealthOperationContext<PupilCoreConnection>)=>Promise<HealthPayload<PupilCoreReply<string>,PupilCoreReply<string>>>}};
/** Familiar getters keep concrete native types. One active stream per handle; separate handles allow simultaneous gaze/pupil/video acquisition. */
export function pupilCoreDevice<const M extends Partial<Record<HealthMetric,PupilCoreStream>>>(mapping:M,input:PupilCoreDeviceOptions):PupilCoreDeviceDefinition<M>{const o={...input,source:{...input.source}},routes:Record<string,unknown>={};
  for(const metric of metricKeys(mapping)){const kind=mapping[metric as keyof M];if(typeof kind!=='string'||!Object.hasOwn(families,kind)||kind==='unknown')throw new PupilCoreError('input');routes[metric]={select:(m:PupilCoreMessage)=>m.kind===kind?m:undefined,start:(c:PupilCoreConnection)=>c.start(kind as PupilCoreStream),stop:(c:PupilCoreConnection)=>c.stop()};}
  const base=callbackDevice<Record<string,never>,PupilCoreConnection,PupilCoreMessage,Routes<M>>({id:'pupil-labs:core',transport:'pupil-core-zmq',bufferWhileIdle:false,maxBufferedReadings:1,maxBufferedBytes:(o.maxMessageBytes??16*1024**2)+1024,routes:routes as Routes<M>,retainedBytes:m=>m.raw.reduce((n,b)=>n+b.buffer.byteLength,1024),
    connect:async(_input,callbacks,signal)=>{const client=await connectPupilCore({...o,signal});let closed=false,opening=false,reader:PupilCoreReader|undefined,controller:AbortController|undefined;
      async function stop(){const active=reader;reader=undefined;controller?.abort();const result=active?await active.close():{forced:false};if(result.forced){closed=true;await client.close();}return{...result,recordingMayContinue:true as const};}
      async function close(){closed=true;await stop();await client.close();}
      const connection:PupilCoreConnection={client,get closed(){return closed||client.closed;},async start(kind){if(closed||client.closed)throw new PupilCoreError('closed');if(reader||opening)throw new PupilCoreError('busy');opening=true;controller=new AbortController();try{const active=await client.openStream(families[kind],{signal:controller.signal});if(closed){await active.close();throw new PupilCoreError('closed');}reader=active;
          void(async()=>{let ignored=0;try{while(reader===active&&!active.closed){const message=await active.read();if(reader!==active)break;if(message.kind!==kind){if(++ignored>256)throw new PupilCoreError('capacity');o.onIgnored?.(message);continue;}ignored=0;await callbacks.push(message);}}catch(e){if(reader===active&&!closed){await stop();callbacks.fail(e);}}})();
        }finally{opening=false;}},stop,close};return Object.freeze(connection);
    }});
  return Object.freeze({...base,commands:Object.freeze({sendEvent:async(input:AnnotationInput,context:HealthOperationContext<PupilCoreConnection>)=>healthReading(await context.session.client.annotate(input,{signal:context.signal}))})}) as PupilCoreDeviceDefinition<M>;
}

