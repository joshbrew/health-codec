import type {HealthOperationContext,HealthPayload,HealthSetupResult} from 'health-codec/api';
import type {LocalReadRequest} from 'health-codec/api/callback';
import type {ForceDimensionReadReceipt} from 'health-codec/local/force-dimension';
import type {ForceDimensionOptions,ForceDimensionMonitorRead,ForceDimensionDefaultReads,ForceDimensionConnection,ForceDimensionMetadata,ForceDimensionCloseReport} from 'health-codec-node/force-dimension';
type ForceRead=Extract<ForceDimensionMonitorRead,'dhdGetForce'|'dhdGetForceAndTorque'|'dhdGetForceAndTorqueAndGripperForce'>;
type TorqueRead=Exclude<ForceRead,'dhdGetForce'>;
type Selected<Ops extends readonly ForceDimensionMonitorRead[],M> = Extract<Ops[number],M>;
/** Native return discriminants/outputs stay keyed by the original native call name. */
export type ForceDimensionReadings<Op extends ForceDimensionMonitorRead>={readonly [O in Op]:ForceDimensionReadReceipt<O>};
export interface ForceDimensionObservation<Op extends ForceDimensionMonitorRead=ForceDimensionMonitorRead> {
 /** Local delivery counter,not an acquisition/sample clock. */ readonly sequence:number;
 readonly metric:'activity'|'force'|'torque';
 readonly readings:ForceDimensionReadings<Op>;
}
/** Activity contains every selected native reader. Force/torque observations contain
 * the corresponding selected native call subset;each return keeps its native discriminant. */
export type ForceDimensionObserved<Ops extends readonly ForceDimensionMonitorRead[]> =
 |(ForceDimensionObservation<Ops[number]>&{readonly metric:'activity'})
 |([Selected<Ops,ForceRead>] extends [never]?never:ForceDimensionObservation<Selected<Ops,ForceRead>>&{readonly metric:'force'})
 |([Selected<Ops,TorqueRead>] extends [never]?never:ForceDimensionObservation<Selected<Ops,TorqueRead>>&{readonly metric:'torque'});
export type ForceDimensionDeviceOptions<Ops extends readonly ForceDimensionMonitorRead[]=ForceDimensionDefaultReads> = ForceDimensionOptions<Ops>&{
 /** Awaited once per requested native batch,including SDK error receipts. No setup
  * sample,cache,prefetch or parallel callback queue. Throwing retires the source;
  * observe signal for cooperative cancellation. Counter/receipt map are readonly;
  * contained native values are owned but mutable,so copy before editing them. */
 readonly onObservation?:(observation:ForceDimensionObserved<Ops>,context:{readonly signal:AbortSignal})=>void|Promise<void>;
};
export class ForceDimensionDeviceError extends Error {
 readonly code:'input'|'closed'|'aborted'|'not-ready'|'capacity'|'callback'|'source'|'cleanup';
 constructor(code:ForceDimensionDeviceError['code']);
}
export interface ForceDimensionCommonSession {readonly closed:boolean;close():Promise<ForceDimensionCloseReport>;}
export interface ForceDimensionDeviceStatus {
 readonly closed:boolean;readonly selection:ForceDimensionOptions['selection'];readonly operations:readonly ForceDimensionMonitorRead[];
 readonly observations:number;readonly callbacks:number;readonly lastFailure:string|null;
 readonly cleanup:ForceDimensionCloseReport|null;readonly native:ReturnType<ForceDimensionConnection['stats']>;
}
type Read<Op extends ForceDimensionMonitorRead>=(request:LocalReadRequest|undefined,context:HealthOperationContext<ForceDimensionCommonSession>)=>Promise<HealthPayload<ForceDimensionReadings<Op>,ForceDimensionObservation<Op>>>;
type Stream<Op extends ForceDimensionMonitorRead>=(request:LocalReadRequest|undefined,context:HealthOperationContext<ForceDimensionCommonSession>)=>AsyncGenerator<HealthPayload<ForceDimensionReadings<Op>,ForceDimensionObservation<Op>>>;
type OptionalForce<Ops extends readonly ForceDimensionMonitorRead[]>=[Selected<Ops,ForceRead>] extends [never]?{}:{
 /** Applied SDK force feedback,not independent measured contact force. Native failed/cached return status remains visible. */
 readonly getForce:Read<Selected<Ops,ForceRead>>;
};
type OptionalTorque<Ops extends readonly ForceDimensionMonitorRead[]>=[Selected<Ops,TorqueRead>] extends [never]?{}:{
 /** Applied SDK torque in native combined force/torque receipts;all original fields remain available. */
 readonly getTorque:Read<Selected<Ops,TorqueRead>>;
};
export type ForceDimensionDeviceDefinition<Ops extends readonly ForceDimensionMonitorRead[]=ForceDimensionDefaultReads> = OptionalForce<Ops>&OptionalTorque<Ops>&{
 readonly id:'force-dimension';readonly transport:'native';
 /** Host-only executable/SDK/identity/mode/readers cannot be replaced by setup. A setup
  * signal cancels startup only;its listener is detached at readiness. */
 readonly setup:(input:{readonly signal?:AbortSignal}|undefined,context:HealthOperationContext)=>Promise<HealthSetupResult<ForceDimensionCommonSession>>;
 readonly disconnect:(context:HealthOperationContext<ForceDimensionCommonSession>)=>Promise<void>;
 /** One demand-driven sequential native batch across the selected readers. No simultaneous-sample claim. */
 readonly getActivity:Read<Ops[number]>;
 /** Startup identity/capability/status snapshot. No live query,prefetch or callback. */
 readonly getProfile:(request:Record<string,never>|undefined,context:HealthOperationContext<ForceDimensionCommonSession>)=>HealthPayload<ForceDimensionMetadata>;
 readonly streams:{readonly activity:Stream<Ops[number]>}&([Selected<Ops,ForceRead>] extends [never]?{}:{readonly force:Stream<Selected<Ops,ForceRead>>})&([Selected<Ops,TorqueRead>] extends [never]?{}:{readonly torque:Stream<Selected<Ops,TorqueRead>>});
 readonly commands:{
  /** Read-only local lifecycle/counter status. Crosses held consumer/callback credit without native polling. */
  readonly status:(request:Record<string,never>|undefined,context:HealthOperationContext<ForceDimensionCommonSession>)=>ForceDimensionDeviceStatus;
 };
 readonly reservedCommands:readonly ['status'];
 readonly api:{
  /** Complete exact native connection and its selected .api tools. Native reads share
   * one IPC credit;do not interleave direct native reads with common consumers. */
  connection():ForceDimensionConnection<Ops>;
  stats():Readonly<{pulls:number;emptyPulls:number;ignored:number;delivered:number}>;
  /** Original receipt after startup failure,read abort,disconnect or unsolicited native exit. */
  readonly lastCloseResult:ForceDimensionCloseReport|undefined;
  readonly lastFailure:string|null;
 };
};
/** Inert canonical common factory. Selected native readers determine typed activity,
 * applied-force/torque getters and streams. No SDK/Python spawn until start/setup.
 */
export function forceDimensionDevice<const Ops extends readonly ForceDimensionMonitorRead[]=ForceDimensionDefaultReads>(options:ForceDimensionDeviceOptions<Ops>):ForceDimensionDeviceDefinition<Ops>;
