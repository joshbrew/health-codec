import {callbackDevice,type CallbackDeviceDefinition} from '../../api/callback.js';
import {healthReading} from '../../api/index.js';
import type {HealthMetric,HealthOperationContext,HealthPayload} from '../../api/types.js';
import {metricKeys} from '../../api/local-utils.js';
import {connectNeon,type NeonSessionOptions,type NeonConnection,type NeonBatch} from './session.js';
import {NeonError,type NeonSensorName,type NeonNativeMethods,type NeonNativeResponse} from './models.js';
type Setup=Pick<NeonSessionOptions,'source'>;
type RouteMap<M>={readonly [K in Extract<keyof M,HealthMetric>]:{readonly select:(batch:NeonBatch)=>NeonBatch<Extract<M[K],NeonSensorName>>|undefined;readonly start:(c:NeonConnection)=>Promise<void>;readonly stop:(c:NeonConnection)=>ReturnType<NeonConnection['stop']>}};
/** Selected familiar getters keep the exact native sensor shape; video/audio remain encoded RTP packets with SDP codec metadata. */
export function neonDevice<const M extends Partial<Record<HealthMetric,NeonSensorName>>>(mapping:M,options:Omit<NeonSessionOptions,'signal'|'onBatch'|'onError'|'source'>&Partial<Setup>):NeonDeviceDefinition<M> {
  const o={...options,source:options.source?{...options.source}:undefined},routes:Record<string,unknown>={};
  for(const metric of metricKeys(mapping)){const sensor=mapping[metric as keyof M];if(!['gaze','imu','world','eyes','eye_events','audio'].includes(sensor as string))throw new NeonError('input');routes[metric]={select:(b:NeonBatch)=>b.sensor===sensor?b:undefined,start:(c:NeonConnection)=>c.start(sensor as NeonSensorName),stop:(c:NeonConnection)=>c.stop()};}
  const base=callbackDevice<Partial<Setup>,NeonConnection,NeonBatch,RouteMap<M>>({id:'pupil-labs:neon',transport:'neon-network',bufferWhileIdle:false,maxBufferedReadings:1,maxBufferedBytes:options.maxBatchBytes??262144,routes:routes as RouteMap<M>,retainedBytes:b=>b.retainedBytes,
    connect:async(input,callbacks,signal)=>{if(o.source&&input.source&&Object.keys(o.source).some(k=>o.source![k as keyof Setup['source']]!==input.source![k as keyof Setup['source']]))throw new NeonError('ownership');const source=o.source??input.source;if(!source)throw new NeonError('input');return connectNeon({...o,source,signal,onBatch:callbacks.push,onError:callbacks.fail});}});
  return Object.freeze({...base,commands:Object.freeze({sendEvent:async(input:{readonly name:string;readonly timestamp?:bigint},context:HealthOperationContext<NeonConnection>)=>healthReading(await context.session.client.call('sendEvent',input,{signal:context.signal}))})}) as NeonDeviceDefinition<M>;
}
type EventResponse=NeonNativeResponse<NeonNativeMethods['sendEvent']['output']>;
export type NeonDeviceDefinition<M extends Partial<Record<HealthMetric,NeonSensorName>>>=CallbackDeviceDefinition<Partial<Setup>,NeonConnection,NeonBatch,RouteMap<M>>&{readonly commands:{readonly sendEvent:(input:NeonNativeMethods['sendEvent']['input'],context:HealthOperationContext<NeonConnection>)=>Promise<HealthPayload<EventResponse,EventResponse>>}};
