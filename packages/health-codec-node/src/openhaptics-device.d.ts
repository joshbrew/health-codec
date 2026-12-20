import type {HealthOperationContext,HealthPayload,HealthSetupResult} from 'health-codec/api';
import type {LocalReadRequest} from 'health-codec/api/callback';
import type {OpenHapticsParameter,OpenHapticsReadReceipt} from 'health-codec/local/openhaptics';
import type {OpenHapticsOptions,OpenHapticsMonitorRead,OpenHapticsDefaultReads,OpenHapticsConnection,OpenHapticsMetadata,OpenHapticsCloseReport} from 'health-codec-node/openhaptics';
type ForceParameter='HD_CURRENT_FORCE';
type TorqueParameter='HD_CURRENT_TORQUE'|'HD_CURRENT_JOINT_TORQUE'|'HD_CURRENT_GIMBAL_TORQUE';
type Selected<R extends readonly OpenHapticsMonitorRead[],P>=Extract<R[number]['parameter'],P>;
/** Original parameter names and native success/error/incomplete discriminants. */
export type OpenHapticsReadings<P extends OpenHapticsParameter>={readonly [K in P]:OpenHapticsReadReceipt<K>};
export interface OpenHapticsObservation<P extends OpenHapticsParameter=OpenHapticsParameter>{
 /** Local delivery counter,not a hardware sample/acquisition clock. */readonly sequence:number;
 readonly metric:'activity'|'force'|'torque';readonly readings:OpenHapticsReadings<P>;
}
/** Activity contains every selected parameter in one coherent native frame.
 * Force/torque callbacks contain only the corresponding selected native subset. */
export type OpenHapticsObserved<R extends readonly OpenHapticsMonitorRead[]>=
 |(OpenHapticsObservation<R[number]['parameter']>&{readonly metric:'activity'})
 |([Selected<R,ForceParameter>] extends [never]?never:OpenHapticsObservation<Selected<R,ForceParameter>>&{readonly metric:'force'})
 |([Selected<R,TorqueParameter>] extends [never]?never:OpenHapticsObservation<Selected<R,TorqueParameter>>&{readonly metric:'torque'});
export type OpenHapticsDeviceOptions<R extends readonly OpenHapticsMonitorRead[]=OpenHapticsDefaultReads>=OpenHapticsOptions<R>&{
 /** Awaited exactly once per requested common batch,including native error/incomplete
  * receipts. No priming,prefetch or independent callback queue. Observe signal for
  * cooperative cancellation;throwing retires this session. Parameter map/observation
  * are readonly;owned receipt buffers may be mutable,so copy before editing them. */
 readonly onObservation?:(value:OpenHapticsObserved<R>,context:{readonly signal:AbortSignal})=>void|Promise<void>;
};
export class OpenHapticsDeviceError extends Error{
 constructor(code:OpenHapticsDeviceError['code']);
 readonly code:'input'|'closed'|'aborted'|'not-ready'|'capacity'|'callback'|'source'|'cleanup';
}
export interface OpenHapticsCommonSession{readonly closed:boolean;close():Promise<OpenHapticsCloseReport>;}
export interface OpenHapticsDeviceStatus{
 readonly closed:boolean;readonly selection:OpenHapticsOptions['selection'];readonly reads:readonly OpenHapticsMonitorRead[];
 readonly observations:number;readonly callbacks:number;readonly lastFailure:string|null;
 readonly cleanup:OpenHapticsCloseReport|null;readonly native:ReturnType<OpenHapticsConnection['stats']>;
}
type Read<P extends OpenHapticsParameter>=(request:LocalReadRequest|undefined,context:HealthOperationContext<OpenHapticsCommonSession>)=>Promise<HealthPayload<OpenHapticsReadings<P>,OpenHapticsObservation<P>>>;
type Stream<P extends OpenHapticsParameter>=(request:LocalReadRequest|undefined,context:HealthOperationContext<OpenHapticsCommonSession>)=>AsyncGenerator<HealthPayload<OpenHapticsReadings<P>,OpenHapticsObservation<P>>>;
type OptionalForce<R extends readonly OpenHapticsMonitorRead[]>=[Selected<R,ForceParameter>] extends [never]?{}:{
 /** Native commanded fx/fy/fz in N,not an independent measured contact load.
  * Failed/incomplete buffers remain in raw and are not promoted to values. */readonly getForce:Read<Selected<R,ForceParameter>>;
};
type OptionalTorque<R extends readonly OpenHapticsMonitorRead[]>=[Selected<R,TorqueParameter>] extends [never]?{}:{
 /** Selected Cartesian/joint/gimbal command vectors. Read tables report mNm;
  * conflicting write units are not normalized or converted. */readonly getTorque:Read<Selected<R,TorqueParameter>>;
};
export type OpenHapticsDeviceDefinition<R extends readonly OpenHapticsMonitorRead[]=OpenHapticsDefaultReads>=OptionalForce<R>&OptionalTorque<R>&{
 readonly id:'openhaptics';readonly transport:'native';
 /** Host-pinned backend/configuration/serial/mode/accessors/counts. Setup signal
  * cancels startup only and is detached at readiness. */readonly setup:(input:{readonly signal?:AbortSignal}|undefined,context:HealthOperationContext)=>Promise<HealthSetupResult<OpenHapticsCommonSession>>;
 readonly disconnect:(context:HealthOperationContext<OpenHapticsCommonSession>)=>Promise<void>;
 /** Every selected native parameter in one demand-driven begin/end frame. */readonly getActivity:Read<R[number]['parameter']>;
 /** Owned startup identity/version/calibration snapshot;no new native frame/callback. */readonly getProfile:(request:Record<string,never>|undefined,context:HealthOperationContext<OpenHapticsCommonSession>)=>HealthPayload<OpenHapticsMetadata>;
 readonly streams:{readonly activity:Stream<R[number]['parameter']>}&([Selected<R,ForceParameter>] extends [never]?{}:{readonly force:Stream<Selected<R,ForceParameter>>})&([Selected<R,TorqueParameter>] extends [never]?{}:{readonly torque:Stream<Selected<R,TorqueParameter>>});
 readonly commands:{
  /** Lifecycle/counter status only. Works across held consumer/callback credit;
   * no native polling. Returned selection/cleanup snapshots cannot retarget the host. */readonly status:(request:Record<string,never>|undefined,context:HealthOperationContext<OpenHapticsCommonSession>)=>OpenHapticsDeviceStatus;
 };
 readonly reservedCommands:readonly ['status'];
 readonly api:{
  /** Full selected native connection and its native-named .api getters. Direct reads
   * share one IPC credit;do not interleave them with common stream/callback consumers. */connection():OpenHapticsConnection<R>;
  stats():Readonly<{pulls:number;emptyPulls:number;ignored:number;delivered:number}>;
  /** Owned copy of original startup/read/disconnect/unsolicited-exit cleanup evidence. */readonly lastCloseResult:OpenHapticsCloseReport|undefined;
  readonly lastFailure:string|null;
 };
};
/** Inert canonical factory. Includes only the selected native monitoring backend;
 * SDK/Python are not loaded/spawned until common start/setup. */
export function openHapticsDevice<const R extends readonly OpenHapticsMonitorRead[]=OpenHapticsDefaultReads>(options:OpenHapticsDeviceOptions<R>):OpenHapticsDeviceDefinition<R>;
