import type {TeslasuitSdkBinding} from 'health-codec-node/teslasuit/sdk';
import type {TsDeviceHandle,TeslasuitStreams,TeslasuitStream,TeslasuitStreamData,TeslasuitSubsystem} from 'health-codec/local/teslasuit';
export type TeslasuitStreamFailure='binding'|'input'|'aborted'|'ownership'|'capacity'|'format'|'selection'|'identity'|'unavailable'|'closed'|'registration'|'start'|'delivery';
export interface TeslasuitStreamDiagnostic{readonly code:TeslasuitStreamFailure;readonly getter?:string;readonly nativeStatus?:number}
export class TeslasuitStreamError extends Error{
 readonly code:TeslasuitStreamFailure;readonly getter?:string;readonly nativeStatus?:number;readonly closeResult?:TeslasuitStreamsClose;
 constructor(code:TeslasuitStreamFailure,getter?:string,nativeStatus?:number);
}
export type TeslasuitNativeFrame<S extends TeslasuitStreams=TeslasuitStreams>={readonly [K in Extract<keyof S,TeslasuitStream>]:{
 readonly kind:K;readonly data:TeslasuitStreamData[K];readonly sequence:number;
 /** Host callback receipt time in nanoseconds;all native timestamps remain untouched inside data. */
 readonly receivedMonotonicNs:bigint;readonly nativeCalls:number;
}}[Extract<keyof S,TeslasuitStream>];
interface Selection{
 readonly mocapSensorIndexes?:readonly number[];readonly skeletonBoneIndexes?:readonly number[];
 readonly biomechanicalIndexes?:readonly number[];readonly forceJointIndexes?:readonly number[];
 /** Explicit full native channel identifier list per EMG node. No zero-based channel numbering is inferred.
  * Each observed node must have a list whose length matches its actual native channel count.
  */
 readonly emgChannelIndexesByNode?:Readonly<Record<number,readonly number[]>>;
}
type RequiredSelection<S extends TeslasuitStreams>=Selection
 &(Extract<keyof S,'mocapSensors'> extends never?{}:{readonly mocapSensorIndexes:readonly number[]})
 &(Extract<keyof S,'mocapSkeleton'> extends never?{}:{readonly skeletonBoneIndexes:readonly number[];readonly biomechanicalIndexes:readonly number[]})
 &(Extract<keyof S,'forcePositions'> extends never?{}:{readonly forceJointIndexes:readonly number[]})
 &(Extract<keyof S,'emg'> extends never?{}:{readonly emgChannelIndexesByNode:Readonly<Record<number,readonly number[]>>});
type SelectionOption<S extends TeslasuitStreams>=Extract<keyof S,'mocapSensors'|'mocapSkeleton'|'forcePositions'|'emg'> extends never?{readonly selection?:RequiredSelection<S>}:{readonly selection:RequiredSelection<S>};
export interface TeslasuitStreamLimits{
 /** One reusable native arena per session;default4MiB,range256B–64MiB. */readonly maxFrameBytes?:number;
 /** Each native count/allocation;default65536,maximum1048576. */readonly maxElements?:number;
 /** Maximum native getter calls per callback;default1024,maximum16384. */readonly maxNativeCalls?:number;
 /** Includes the currently awaited application callback;default8,maximum256. Drop new frames when full. */readonly maxQueuedFrames?:number;
 /** Admission charge is native arena bytes used+256+64 per getter;not a claim about exact JS heap size. Default16MiB,max256MiB. */readonly maxQueuedBytes?:number;
}
export type TeslasuitNativeStreamsOptions<S extends TeslasuitStreams>=SelectionOption<S>&{
 /** Borrowed,already-open native handle in the same dedicated SDK child. Initialization/device identity remains caller-owned. */
 readonly device:TsDeviceHandle;readonly streams:S;
 /** Explicit actual SDK statuses that guarantee fully initialized getter outputs. Good-family membership alone is insufficient. */
 readonly initializedOutputStatuses:readonly number[];
 /** Explicit actual successful callback-registration/start/stop statuses. A successful command is not physical confirmation. */
 readonly successfulCommandStatuses:readonly number[];
 readonly limits?:TeslasuitStreamLimits;readonly signal?:AbortSignal;
 /** Called after the native callback returns;one at a time with awaited delivery credit. No native addresses escape. */
 readonly onFrame:(frame:TeslasuitNativeFrame<S>)=>void|Promise<void>;
 /** Coalesced diagnostics on the event loop,never inside the native callback. Must finish promptly. */
 readonly onError?:(diagnostic:TeslasuitStreamDiagnostic)=>void|Promise<void>;
};
export interface TeslasuitStreamCommand{
 readonly group:TeslasuitSubsystem;readonly action:'start'|'stop';readonly status:number|null;readonly accepted:boolean;
}
export interface TeslasuitStreamsClose{
 readonly vendorValidated:false;readonly callbacksDrained:false;readonly callbacksRetained:number;
 readonly deviceHandleClosed:false;readonly sdkReleased:false;readonly forced:true;
 /** Close does not await the application callback,so it can be called from onFrame without deadlocking. */
 readonly deliveryInFlight:boolean;readonly stops:readonly TeslasuitStreamCommand[];readonly commands:readonly TeslasuitStreamCommand[];
}
export interface TeslasuitNativeStreamStats{
 readonly callbacks:number;readonly delivered:number;readonly droppedCapacity:number;readonly droppedReentrant:number;
 readonly rejectedIdentity:number;readonly copyFailures:number;readonly deliveryFailures:number;readonly lateCallbacks:number;readonly diagnosticFailures:number;
 readonly phase:'opening'|'running'|'closing'|'closed';readonly queuedFrames:number;readonly inFlight:boolean;
 readonly chargedBytes:number;readonly sequence:number;readonly lastDiagnostic:TeslasuitStreamDiagnostic|null;readonly retainedCallbacks:number;
}
export interface TeslasuitNativeStreamSession{
 readonly api:TeslasuitSdkBinding['api'];readonly closed:boolean;stats():TeslasuitNativeStreamStats;
 /** Idempotent:await in-progress startup,then stop each attempted owned producer exactly once.
  * Attached producers are never stopped;BIA can only attach. Trampolines/handle lease remain retained until process exit.
  * This receipt is deliberately not a confirmed TeslasuitNativeClose for the core common host.
  */
 close():Promise<TeslasuitStreamsClose>;
}
/** Explicit experimental nine-family copier over an already loaded SDK and caller-owned initialized/open handle.
 * Async registration/start/stop leave the JS loop available for native callback threads. Getter copies are synchronous
 * within each callback,using one bounded reused native arena and an independently bounded awaited application queue.
 * No SDK initialize/open/close/uninitialize,device-event registration,calibration,BIA excitation or actuator output occurs.
 * A handle can have one bridge per SDK process;uncertain callback lifetime keeps its lease quarantined after close.
 */
export function startTeslasuitStreams<const S extends TeslasuitStreams>(sdk:TeslasuitSdkBinding,options:TeslasuitNativeStreamsOptions<S>):Promise<TeslasuitNativeStreamSession>;
