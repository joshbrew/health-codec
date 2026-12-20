import{wearDevice,type WearClient}from '../wear-os/device.js';
import type{WearStartOptions,WearSamsungUserProfile,WearSweatBatch,WearCadenceInput,WearRunningSession}from '../wear-os/native/index.js';
import type{HealthOperationContext,HealthPayload}from '../../api/types.js';
export type SamsungRunningSetup=Omit<WearStartOptions,'streams'|'samsungUserProfile'> & {readonly samsungUserProfile:WearSamsungUserProfile};
/** Explicit running-only sweat prediction. The host owns its exercise/cadence source;this factory
 * selects one native tracker,preserves mL/STATUS/clocks,and supplies typed request/response commands.
 * Finish keeps the result listener alive. Read getActivity(),then disconnect;disconnect alone aborts.
 */
export function samsungRunningDevice(client:WearClient,options:{emptyPollMs?:number;maxEmptyPollMs?:number;maxSkippedReadings?:number}={}){
 const base=wearDevice(client,{activity:['samsung.sweat-loss']} as const,{emptyPollMs:1000,maxEmptyPollMs:1000,...options});
 type Connection=ReturnType<typeof base.api.connection>;
 const exercise=(context:HealthOperationContext)=>{
  const e=(context.session as Connection).exercise;if(!e)throw new Error('Samsung running session required');return e;
 };
 const api=Object.freeze({connection(){const connection=base.api.connection();if(!connection.exercise)throw new Error('Samsung running session required');return connection as Connection&{readonly exercise:WearRunningSession};},stats:base.api.stats,get lastCloseResult(){return base.api.lastCloseResult;}});
 return Object.freeze({
  ...base,id:'samsung-running',api,
  streams:Object.freeze({async *activity(query:Parameters<typeof base.streams.activity>[0],context:Parameters<typeof base.streams.activity>[1]){for await(const value of base.streams.activity(query,context))yield value as HealthPayload<WearSweatBatch,WearSweatBatch>;}}),
  setup(input:SamsungRunningSetup,context:HealthOperationContext){
   if(Object.hasOwn(input,'streams'))throw new TypeError('Samsung running selects its own exclusive tracker');
   return base.setup({...input,streams:['samsung.sweat-loss']},context);
  },
  async getActivity(query:Parameters<typeof base.getActivity>[0],context:Parameters<typeof base.getActivity>[1]):Promise<HealthPayload<WearSweatBatch,WearSweatBatch>>{
   // The canonical native decoder validates this profile's channel key/unit/status before delivery.
   return await base.getActivity(query,context) as HealthPayload<WearSweatBatch,WearSweatBatch>;
  },
  commands:Object.freeze({
   beginRunning(_input:undefined,context:HealthOperationContext){return exercise(context).beginRunning({signal:context.signal});},
   feedCadence(input:Omit<WearCadenceInput,'signal'>,context:HealthOperationContext){return exercise(context).feedCadence({...input,signal:context.signal});},
   finishRunning(_input:undefined,context:HealthOperationContext){return exercise(context).finishRunning({signal:context.signal});},
   retryExercise(_input:undefined,context:HealthOperationContext){return exercise(context).retry({signal:context.signal});},
  }),
 });
}
