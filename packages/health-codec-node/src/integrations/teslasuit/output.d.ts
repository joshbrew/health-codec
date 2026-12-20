import type {TsAsset,TsMapping2dBoneContent,TsForceFeedbackConfig,TsHapticParam} from 'health-codec/local/teslasuit';
import type {TeslasuitSdkConnection} from 'health-codec-node/teslasuit/host';
export type TeslasuitOutputFailure='input'|'owner'|'closed'|'ownership'|'quarantined'|'busy'|'profile'|'aborted'|'capacity';
export class TeslasuitOutputError extends Error{readonly code:TeslasuitOutputFailure;constructor(code:TeslasuitOutputFailure)}
/** Fixed native parameters. Values stay uint64 bigint in native SDK units;no amplitude/period/pulse-width/temperature conversion or clinical limit is inferred. */
export type TeslasuitTouchParam=Omit<TsHapticParam,'type'>&{readonly type:1|2|3|4};
export interface TeslasuitTouchProfile{readonly kind:'touch';readonly params:readonly TeslasuitTouchParam[];readonly channels:readonly TsMapping2dBoneContent[]}
export interface TeslasuitAssetProfile{
 readonly kind:'asset';readonly asset:TsAsset;
 /** Maximum authorized native asset duration. The actual queried duration must also fit the requested holdMs. */
 readonly maximumDurationMs:bigint;
}
export interface TeslasuitForceProfile{
 readonly kind:'force';
 /** Verified Glove product2 only. Unique native bones,finite float32 angles,hardness0..100 percent,lock directions1..3.
  * These are preconfigured host values,not application-supplied live actuator parameters. No calibration is performed.
  */
 readonly configs:readonly TsForceFeedbackConfig[];
}
export type TeslasuitOutputProfile=TeslasuitTouchProfile|TeslasuitAssetProfile|TeslasuitForceProfile;
export interface TeslasuitOutputPolicy<P extends Readonly<Record<string,TeslasuitOutputProfile>>>{
 /** Required deployment limit,1..2147483647ms. Software timer bound,not a medically safe duration recommendation. */
 readonly maxHoldMs:number;
 /** Required setup deadline,1..2147483647ms;expiration cancels pending creation/inspection before activation. */
 readonly maxStartMs:number;
 /** Up to128 fixed named profiles. Borrowed asset/channel handles must remain valid under this SDK lifetime. */
 readonly profiles:P;
}
export interface TeslasuitOutputRequest{readonly holdMs:number;readonly signal?:AbortSignal}
export interface TeslasuitOutputOperation{
 readonly name:string;readonly status:number|null;readonly completed:boolean;readonly accepted:boolean;readonly outputAvailable?:boolean;
 /** Untouched initialized uint64/bool output,including rejected duration0/MAX,loop flags and playable identifier0. */
 readonly outputValue?:bigint|boolean;
}
export interface TeslasuitOutputStop{readonly attempted:boolean;readonly identityVerified:boolean;readonly accepted:boolean;readonly status:number|null}
export type TeslasuitOutputNativeData=
 |{readonly params:readonly TeslasuitTouchParam[];readonly numberOfChannels:number;readonly durationMs:bigint}
 |{readonly durationMs:bigint}
 |{readonly configs:readonly TsForceFeedbackConfig[]};
export interface TeslasuitOutputReceipt{
 readonly cueId:bigint;readonly profile:string;readonly kind:TeslasuitOutputProfile['kind'];
 readonly result:'completed'|'cancelled'|'failed'|'unconfirmed';
 readonly reason:'hold-expired'|'manual'|'closed'|'aborted'|'start-deadline'|'native'|'identity'|'source';
 readonly activationAttempted:boolean;readonly activationAccepted:boolean;
 /** Original owned uint64 SDK playable identifier,including0;never a memory pointer. */
 readonly playableId:bigint|null;
 /** Local deadline armed immediately before activation dispatch;never extended by a late SDK acknowledgment. */
 readonly expiresMonotonicNs:bigint|null;readonly nativeData:TeslasuitOutputNativeData|null;
 readonly identityFailure:{readonly code:string;readonly getter?:string;readonly nativeStatus?:number}|null;
 readonly operations:readonly TeslasuitOutputOperation[];readonly stop:TeslasuitOutputStop;readonly remove:TeslasuitOutputStop|null;
 readonly quarantined:boolean;readonly vendorValidated:false;readonly physicalConfirmation:'not-reported';
}
export interface TeslasuitOutputStats{
 readonly closed:boolean;readonly quarantined:boolean;
 readonly active:{readonly cueId:bigint;readonly profile:string;readonly kind:TeslasuitOutputProfile['kind'];readonly phase:'preparing'|'activating'|'active'|'stopping';readonly expiresMonotonicNs:bigint|null}|null;
 readonly lastReceipt:TeslasuitOutputReceipt|null;
}
export interface TeslasuitOutputController<P extends Readonly<Record<string,TeslasuitOutputProfile>>>{
 /** One cue at a time,no positive queue. Resolves after scoped stop/remove attempts. No global mute/pause/power/multiplier/clear is touched.
  * Creation is non-playing;read initialized existence/loop/duration before play. Assets must be finite and unlooped.
  * Stop waits for a late positive call to settle,then targets only its owned playable or configured bones after identity verification.
  */
 run<K extends Extract<keyof P,string>>(profile:K,request:TeslasuitOutputRequest):Promise<TeslasuitOutputReceipt>;
 /** Priority cancellation of the current cue. Idle stop returns null and makes no native call/history update. */
 stop():Promise<TeslasuitOutputReceipt|null>;
 /** Fences positives and awaits current cleanup;also called automatically before owner device/SDK teardown. */
 close():Promise<TeslasuitOutputReceipt|null>;
 stats():TeslasuitOutputStats;
}
/** Inert optional controller for an actual createTeslasuitHost connection;uses its verified identity/status policies.
 * One controller per owner lifetime. Profiles are copied/validated;native buffers allocate lazily and remain retained until process exit.
 * Repeated cues reuse profile buffers. Raw SDK .api remains complete;borrowed channel/assets remain caller-owned.
 * Native failures,identity uncertainty or failed stops/removals quarantine further positives. No automatic reset or physical safety claim.
 * JS deadlines are not hard realtime;blocked/native-hung processes and disconnected hardware cannot certify physical cessation.
 */
export function createTeslasuitOutput<const P extends Readonly<Record<string,TeslasuitOutputProfile>>>(connection:TeslasuitSdkConnection,policy:TeslasuitOutputPolicy<P>):TeslasuitOutputController<P>;
