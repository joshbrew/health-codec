import {callbackDevice,type LocalCallbacks,type CallbackDeviceDefinition} from '../../api/callback.js';
import {healthAction} from '../../api/index.js';
import {metricKeys} from '../../api/local-utils.js';
import type {HealthMetric,HealthOperationContext,HealthSetupAction} from '../../api/types.js';
import {connectCortex,type CortexDeviceOptions,type CortexConnection,type CortexCloseReport,type CortexStopReport} from './client.js';
import {CortexError,CortexWorkflowError,cortexStreams,type CortexStream} from './models.js';
import type {CortexBatch} from './streams.js';
type Setup=Partial<Pick<CortexDeviceOptions,'source'|'headsetId'|'expectedUser'|'expectedApplicationId'|'credentials'|'initialToken'>>;
type RouteValue=CortexStream|readonly CortexStream[];
type Kind<T>=T extends CortexStream?T:T extends readonly CortexStream[]?T[number]:never;
export type CortexDeviceConnection=Omit<CortexConnection,'close'>&{close():Promise<void>;readonly lastCloseReport:CortexCloseReport|undefined};
type MetricRoutes<Mapping extends Partial<Record<HealthMetric,RouteValue>>>={ [K in Extract<keyof Mapping,HealthMetric>]:{select:(r:CortexBatch)=>CortexBatch<Kind<Mapping[K]>>|undefined;start:(c:CortexDeviceConnection)=>Promise<void>;stop:(c:CortexDeviceConnection)=>Promise<CortexStopReport|undefined>} };
export type CortexDeviceDefinition<Mapping extends Partial<Record<HealthMetric,RouteValue>>>=Omit<CallbackDeviceDefinition<Setup,CortexDeviceConnection,CortexBatch,MetricRoutes<Mapping>>,'setup'>&{
  setup(input:Setup,context:HealthOperationContext):Promise<{readonly status:'ready';readonly session:CortexDeviceConnection}|{readonly status:'action-required';readonly action:HealthSetupAction}>;
};
/** Typed familiar getters with exact stream-specific batches. Host pins user/headset/credentials; Launcher approval remains an explicit setup action.
 * The selected .api.connection() keeps scoped native methods plus the full typed RPC client. No recording/training/export occurs automatically.
 */
export function emotivDevice<const Mapping extends Partial<Record<HealthMetric,RouteValue>>>(mapping:Mapping,options:Omit<CortexDeviceOptions,'onBatch'|'onWarning'|'onError'|'signal'|'source'|'headsetId'|'expectedUser'|'credentials'> & Setup={}):CortexDeviceDefinition<Mapping>{
  options={...options};const selected:Partial<Record<HealthMetric,RouteValue>>=mapping,keys=metricKeys(mapping),names=Object.fromEntries(keys.map(key=>{const input=selected[key],list=typeof input==='string'?[input]:input?[...input]:[];if(!list.length||new Set(list).size!==list.length||list.some(v=>!cortexStreams.includes(v)))throw new CortexError('input');return[key,Object.freeze(list)];}));
  type C=CortexDeviceConnection;
  type Routes=MetricRoutes<Mapping>;
  const active=new WeakSet<C>();
  const routes=Object.fromEntries(keys.map(key=>[key,{select:(r:CortexBatch)=>names[key].includes(r.kind)?r:undefined,start:async(c:C)=>{await c.subscribe(names[key]);active.add(c);},stop:async(c:C)=>{if(active.has(c)){const result=await c.unsubscribe(names[key]);active.delete(c);return result;}}}])) as unknown as Routes;
  const base=callbackDevice<Setup,C,CortexBatch,Routes>({id:'emotiv-cortex',transport:'cortex-wss',bufferWhileIdle:false,maxBufferedReadings:options.maxBufferedBatches,maxBufferedBytes:options.maxBufferedBytes,routes,
    retainedBytes:b=>b.frames.reduce((sum,text)=>sum+text.length*2+512,0)+1024,
    async connect(input:Setup,callbacks:LocalCallbacks<CortexBatch>,signal:AbortSignal):Promise<C>{
      for(const key of ['headsetId','expectedUser','expectedApplicationId'] as const)if(options[key]!==undefined&&input[key]!==undefined&&options[key]!==input[key])throw new CortexError('identity');
      if(options.source&&input.source&&['targetUserId','connectionId','deviceId','transport'].some(k=>options.source![k as keyof typeof options.source]!==input.source![k as keyof typeof input.source]))throw new CortexError('identity');
      const source=options.source??input.source,headsetId=options.headsetId??input.headsetId,expectedUser=options.expectedUser??input.expectedUser,credentials=options.credentials??input.credentials;if(!source||!headsetId||!expectedUser||!credentials)throw new CortexError('input');
      const connection=await connectCortex({...options,source,headsetId,expectedUser,expectedApplicationId:options.expectedApplicationId??input.expectedApplicationId,credentials,initialToken:options.initialToken??input.initialToken,signal,onBatch:callbacks.push,onError:callbacks.fail});let lastCloseReport:CortexCloseReport|undefined;
      return Object.freeze(Object.defineProperties({}, {...Object.getOwnPropertyDescriptors(connection),close:{value:async()=>{lastCloseReport=await connection.close();}},lastCloseReport:{get:()=>lastCloseReport}})) as C;
    },
  });
  return Object.freeze({...base,async setup(input:Setup,context:HealthOperationContext){try{return await base.setup(input,context);}catch(error){if(!(error instanceof CortexWorkflowError))throw error;return healthAction({kind:error.action==='login'?'login':error.action==='headset'?'bridge':'native-permission',description:{login:'Sign in to the expected account in EMOTIV Launcher.',approval:'Approve this application in EMOTIV Launcher, then start again.',eula:'Accept the EMOTIV license agreement in Launcher, then start again.',headset:'Connect the exact selected headset in EMOTIV Launcher, then start again.',license:'This stream requires an appropriate license and explicit session activation.'}[error.action]});}}});
}
