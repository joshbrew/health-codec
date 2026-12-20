import type {HealthOperationContext,HealthPayload,HealthSetupResult} from 'health-codec/api';
import type {LocalReadRequest} from 'health-codec/api/callback';
import type {UltraleapHapticsTimedControlPoint} from 'health-codec/local/ultraleap-haptics';
import type {UltraleapHapticsOptions,UltraleapHapticsConnection,UltraleapHapticsMetadata,UltraleapHapticsHistory,UltraleapHapticsCloseReport} from 'health-codec-node/ultraleap-haptics';

export interface UltraleapHapticsActivity{
 /** Oldest-first rendered/mock control points,including explicit empty history.
  * Native geometry,intensity and double time are unchanged. These are commands,
  * not acoustic pressure,imaging,physiology or independently measured output. */
 readonly points:readonly UltraleapHapticsTimedControlPoint[];
}
export interface UltraleapHapticsObservation{
 /** Common observation counter from1,not a device clock. */readonly sequence:number;
 readonly metric:'activity';readonly activity:UltraleapHapticsActivity;
 /** Original typed native history,including method,requested/written counts,
  * native-call sequence and one owned raw buffer. Direct native calls can make
  * its sequence differ from the common counter. Peek repeats remain visible. */
 readonly reading:UltraleapHapticsHistory;
}
export type UltraleapHapticsDeviceOptions=UltraleapHapticsOptions&{
 /** Awaited once per requested batch,including empty history. No callback for
  * setup/profile/status/direct native calls and no automatic drain or prefetch.
  * Throwing retires the source. Observe signal to cancel your own async work.
  * Typed arrays remain mutable;copy before editing. No full-payload callback copy. */
 readonly onObservation?:(value:UltraleapHapticsObservation,context:{readonly signal:AbortSignal})=>void|Promise<void>;
};
export class UltraleapHapticsDeviceError extends Error{
 constructor(code:UltraleapHapticsDeviceError['code']);readonly code:'input'|'closed'|'aborted'|'not-ready'|'capacity'|'callback'|'source'|'cleanup';
}
export interface UltraleapHapticsCommonSession{
 readonly closed:boolean;close():Promise<UltraleapHapticsCloseReport>;
}
export interface UltraleapHapticsDeviceStatus{
 readonly closed:boolean;readonly profile:UltraleapHapticsOptions['profile'];readonly historyMode:UltraleapHapticsOptions['historyMode'];
 readonly selection:UltraleapHapticsOptions['selection'];readonly observations:number;readonly callbacks:number;readonly lastFailure:string|null;
 readonly cleanup:UltraleapHapticsCloseReport|null;readonly native:ReturnType<UltraleapHapticsConnection['stats']>;
}
export interface UltraleapHapticsDeviceDefinition{
 readonly id:'ultraleap-haptics';readonly transport:'native';
 /** Host-pinned SDK/interpreter,byte identity,mock policy,read mode and limits.
  * Only a startup signal is accepted;it detaches at readiness. Factory signal
  * controls the full lifetime. No history read,resize,clear or emission at setup. */
 readonly setup:(input:{readonly signal?:AbortSignal}|undefined,context:HealthOperationContext)=>Promise<HealthSetupResult<UltraleapHapticsCommonSession>>;
 readonly disconnect:(context:HealthOperationContext<UltraleapHapticsCommonSession>)=>Promise<void>;
 /** One bounded native peek/consume read using the pinned history mode/capacity.
  * No deduplication,inferred source clock or empty-batch suppression. */
 readonly getActivity:(request:LocalReadRequest|undefined,context:HealthOperationContext<UltraleapHapticsCommonSession>)=>Promise<HealthPayload<UltraleapHapticsActivity,UltraleapHapticsObservation>>;
 /** Owned startup metadata;no native I/O,history replay or observer call. */
 readonly getProfile:(request:Record<string,never>|undefined,context:HealthOperationContext<UltraleapHapticsCommonSession>)=>HealthPayload<UltraleapHapticsMetadata>;
 readonly streams:{readonly activity:(request:LocalReadRequest|undefined,context:HealthOperationContext<UltraleapHapticsCommonSession>)=>AsyncGenerator<HealthPayload<UltraleapHapticsActivity,UltraleapHapticsObservation>>};
 readonly commands:{
  /** Cached lifecycle/counters/native stats/cleanup;no SDK polling. Available
   * while callback/stream credit is held and after unsolicited owner exit. */
  readonly status:(request:Record<string,never>|undefined,context:HealthOperationContext<UltraleapHapticsCommonSession>)=>UltraleapHapticsDeviceStatus;
 };
 readonly reservedCommands:readonly ['status'];
 readonly api:{
  /** Full selected native connection and its 20 typed .api methods. Explicit
   * history mutation stays available here. Direct calls bypass common observers
   * and reader credit;do not interleave with active common readers. */
  connection():UltraleapHapticsConnection;
  stats():Readonly<{pulls:number;emptyPulls:number;ignored:number;delivered:number}>;
  /** Owned snapshot of original native cleanup/failure;physical stop is never inferred. */
  readonly lastCloseResult:UltraleapHapticsCloseReport|undefined;readonly lastFailure:string|null;
 };
}
/** Canonical inert common factory. Only start/setup loads the explicitly provided
 * optional SDK4 backend. STRATOS SDK2 and managed emission are separate routes. */
export function ultraleapHapticsDevice(options:UltraleapHapticsDeviceOptions):UltraleapHapticsDeviceDefinition;
