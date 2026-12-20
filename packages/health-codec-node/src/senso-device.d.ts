import type{SensoProtocol}from'health-codec/local/senso';
import type{SensoConnectionOptions,SensoConnection,SensoObservation,SensoConnectionClose,SensoNativeStats,SensoConnectionSource,SensoSelection,SensoVibrationRequest,SensoVibrationReceipt,SensoStopReceipt}from'health-codec-node/senso';
import type{HealthOperationContext,HealthPayload,HealthSetupResult}from'health-codec/api';
import type{LocalReadRequest}from'health-codec/api/callback';
export class SensoDeviceError extends Error{readonly code:'input'|'closed'|'aborted'|'identity'|'capacity'|'callback'|'source';constructor(code:SensoDeviceError['code']);}
type Kind<P extends SensoProtocol>=P extends'driver'?'position'|'gesture':'position'|'raw_data'|'state';
type Observation<P extends SensoProtocol,K extends Kind<P>>=SensoObservation<P>&{readonly scope:'device';readonly frame:Extract<SensoObservation<P>['frame'],{readonly kind:K}>};
type Activity<P extends SensoProtocol>=Extract<SensoObservation<P>['frame'],{readonly kind:'position'|'raw_data'|'gesture'}>['packet'];
export interface SensoProfile<P extends SensoProtocol>{readonly protocol:P;readonly transport:'tcp'|'udp';readonly source:SensoConnectionSource;readonly selection:SensoSelection;readonly observed:SensoConnection<P>['observed'];readonly endpoint:SensoConnection<P>['endpoint'];readonly cacheEnabled:boolean;readonly lastState:P extends'dk3'?Observation<P,Extract<'state',Kind<P>>>|null:null;}
export type SensoCommonOptions<P extends SensoProtocol=SensoProtocol>=SensoConnectionOptions<P>&{
 /** Called only as common data is consumed,never from a socket callback or before setup completes. Awaited once per observation.
  * Throwing closes the source;observe the signal for cooperative cancellation. No parallel callback queue/prefetch is introduced. */
 readonly onObservation?:(observation:SensoObservation<P>,context:{readonly signal:AbortSignal})=>void|Promise<void>;
 /** Bounded latest-by-kind observations,not history;default2MiB,32bytes..32MiB. false disables sample retention.
  * Endpoint metadata is never cached. .raw.bytes is owned but mutable;copy it yourself before editing a cached view. */
 readonly cache?:false|{readonly maxWireBytes?:number};
 /** Max unrelated consumed frames per requested activity,default64,max4096. */readonly maxSkippedReadings?:number;
};
export interface SensoCommonSession{readonly closed:boolean;close():Promise<SensoConnectionClose>;}
export interface SensoDeviceStatus<P extends SensoProtocol>{readonly closed:boolean;readonly ended:boolean;readonly lastFailure:string|null;readonly cleanup:SensoConnectionClose|null;readonly source:SensoConnectionSource;readonly selection:SensoSelection;readonly observed:SensoConnection<P>['observed'];readonly cache:{readonly enabled:boolean;readonly wireBytes:number;readonly kinds:readonly Kind<P>[];readonly observed:number;readonly callbacks:number;readonly cacheReplacements:number};readonly native:SensoNativeStats|null;}
export interface SensoDeviceDefinition<P extends SensoProtocol>{
 readonly id:'senso';readonly transport:'native';
 readonly setup:(input:{readonly signal?:AbortSignal}|undefined,context:HealthOperationContext)=>Promise<HealthSetupResult<SensoCommonSession>>;
 readonly disconnect:(context:HealthOperationContext<SensoCommonSession>)=>Promise<void>;
 /** All admitted observations,including separately scoped endpoint metadata when explicitly enabled. */
 readonly getEvents:(request:LocalReadRequest|undefined,context:HealthOperationContext<SensoCommonSession>)=>Promise<HealthPayload<SensoObservation<P>,SensoObservation<P>>>;
 /** Original pose/raw IMU/gesture packet. State/endpoint metadata are skipped;no calibrated units are invented. */
 readonly getActivity:(request:LocalReadRequest|undefined,context:HealthOperationContext<SensoCommonSession>)=>Promise<HealthPayload<Activity<P>,SensoObservation<P>>>;
 /** Cached verified identity plus the latest consumed native state when enabled;no network query or native read. */
 readonly getProfile:(request:Record<string,never>|undefined,context:HealthOperationContext<SensoCommonSession>)=>HealthPayload<SensoProfile<P>>;
 readonly streams:{readonly events:(request:LocalReadRequest|undefined,context:HealthOperationContext<SensoCommonSession>)=>AsyncGenerator<HealthPayload<SensoObservation<P>,SensoObservation<P>>>;readonly activity:(request:LocalReadRequest|undefined,context:HealthOperationContext<SensoCommonSession>)=>AsyncGenerator<HealthPayload<Activity<P>,SensoObservation<P>>>;};
 readonly commands:{readonly status:(request:Record<string,never>|undefined,context:HealthOperationContext<SensoCommonSession>)=>Promise<SensoDeviceStatus<P>>}&(P extends'driver'?{
  /** Pinned host limits and fresh selected pose required. Local TCP dispatch only;worker owns finite stop. */readonly vibrate:(request:SensoVibrationRequest,context:HealthOperationContext<SensoCommonSession>)=>Promise<SensoVibrationReceipt>;
  /** Reserved own-effect stop crosses a held read/callback and permits no target override. */readonly stopVibration:(request:Record<string,never>|undefined,context:HealthOperationContext<SensoCommonSession>)=>Promise<SensoStopReceipt>;
 }:{});readonly reservedCommands:P extends'driver'?readonly['status','stopVibration']:readonly['status'];
 readonly api:{
  /** Complete original typed connection. Do not mix its read()/iteration with common reads;all readers share one native credit. */connection():SensoConnection<P>;
  /** Latest consumed selected observation of a native kind,or null. No query/poll/read/history and no unscoped metadata cache. */currentNative<K extends Kind<P>>(kind:K):Observation<P,K>|null;
  /** Original reserved native snapshot,independent of a waiting ordinary read. */inspect():Promise<SensoNativeStats|null>;
  stats():Readonly<{pulls:number;emptyPulls:number;ignored:number;delivered:number}>;
  readonly lastCloseResult:SensoConnectionClose|undefined;readonly lastFailure:string|null;
 };
}
/** Inert canonical common factory;backend/options are pinned at construction. Uses the shared pull engine,no background cache drain.
 * Few-line createHealthApi registration supplies profile/events/activity,credit streams,reserved status and complete native .api.
 * Startup primes exactly one verified observation for profile/read reuse. Remote setup cannot replace connection/identity/source policy.
 * Finite driver controls require an explicit construction-time output policy;DK3 stop/timing remains source-gated.
 */
export function sensoDevice<const P extends SensoProtocol>(options:SensoCommonOptions<P>):SensoDeviceDefinition<P>;
