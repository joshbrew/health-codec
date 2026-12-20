import type {openHapticsReads,OpenHapticsParameter,OpenHapticsAccessor,OpenHapticsProfile,OpenHapticsReadReceipt,OpenHapticsErrorInfo} from 'health-codec/local/openhaptics';
type Count<P extends OpenHapticsParameter>=(typeof openHapticsReads)[P]['kind'] extends 'bytes'?0:(typeof openHapticsReads)[P]['lengths'][number];
type ForAccessor<R,A>=R extends {parameter:infer P;accessor:infer B}?A extends B?Extract<P,OpenHapticsParameter>:never:never;
/** Explicit native accessor and model-specific count. Byte strings use count0.
 * A3/6-slot layout must follow the selected physical model,not inferred DOF. */
export type OpenHapticsMonitorRead<P extends OpenHapticsParameter=OpenHapticsParameter>=P extends OpenHapticsParameter?Readonly<{parameter:P;accessor:OpenHapticsAccessor<P>;count:Count<P>}>:never;
export type OpenHapticsDefaultReads=readonly [Readonly<{parameter:'HD_CURRENT_POSITION';accessor:'hdGetDoublev';count:3}>];
export interface OpenHapticsOptions<R extends readonly OpenHapticsMonitorRead[]=OpenHapticsDefaultReads>{
 /** Explicit absolute stdlib Python3 executable;no pip packages. */readonly pythonExecutable:string;
 /** Explicit absolute path to our separately compiled monitor DLL/SO;never auto-built. */readonly bridgeLibraryPath:string;
 /** Explicit absolute vendor HDAPI DLL/SO;obtained separately. No library search or download. */readonly libraryPath:string;
 /** Reviewed header/target ABI,not a guessed runtime HD_VERSION string. */readonly profile:OpenHapticsProfile;
 /** Configuration name and exact original serial bytes. No default/first-device fallback. */readonly selection:Readonly<{configName:string;serialNumber:Uint8Array}>;
 /** Never starts the HD scheduler. Each request executes one native synchronous callback/frame.
  * Forces are disabled/read back at startup and before frames;no setter/calibration/output API. */readonly mode:'stopped-scheduler-monitor';
 /**1..49 unique selected native parameter formats. Defaults to current position,double,3. */readonly reads?:R;
 /** Default10000ms;100..300000. Timeout retires the process. */readonly timeoutMs?:number;
 /** Default2000ms;1..30000. Kill request never replaces actual-exit observation. */readonly closeTimeoutMs?:number;
 /** Default60000ms;1000..300000. No background polling/heartbeat. */readonly leaseMs?:number;
 readonly signal?:AbortSignal;
}
export interface OpenHapticsMetadata{
 readonly profile:OpenHapticsProfile;readonly longBytes:4|8;readonly deviceHandle:number;
 readonly serialNumber:Uint8Array;readonly sdkVersionString:Uint8Array;
 /** Raw HD_CALIBRATION_* status,without performing any calibration. */readonly calibrationStatus:number;
 readonly mode:'stopped-scheduler-monitor';readonly forceOffAcknowledged:true;readonly schedulerStarted:false;
 readonly reads:readonly OpenHapticsMonitorRead[];
}
export interface OpenHapticsCapturedError extends OpenHapticsErrorInfo{
 /**-1 denotes frame/startup/cleanup-wide;nonnegative indexes identify a getter in that batch. */readonly readIndex:number;
 /**0preflight,1force guard,2begin,3getter,4end,5schedule,6close force guard,7disable device. */readonly stage:number;
}
export interface OpenHapticsCloseReport{
 readonly forced:boolean;readonly processExited:true;readonly noHandleOpened:boolean;
 /** Native force-disable/readback acknowledgement,not independent physical acceptance. */readonly forceOffAcknowledged:boolean;
 /** hdDisableDevice completed with a fully drained empty error stack for that call. */readonly handleClosed:boolean;
 readonly errors:readonly OpenHapticsCapturedError[];readonly errorsComplete:boolean;
 /** Rejected native callback/frame proof is retained separately from cleanup acknowledgements. */
 readonly frameFailure?:Readonly<{nativeStatus:number;callbackCount:number;frameEntered:boolean;frameEnded:boolean;errors:readonly OpenHapticsCapturedError[];errorsComplete:boolean}>;
}
export class OpenHapticsHostError extends Error{
 constructor(code:OpenHapticsHostError['code']);
 readonly code:'input'|'aborted'|'ownership'|'backend-missing'|'backend-version'|'backend'|'device'|'metadata'|'format'|'capacity'|'deadline'|'busy'|'closed'|'not-ready'|'unsupported';
}
export interface OpenHapticsConnection<R extends readonly OpenHapticsMonitorRead[]=OpenHapticsDefaultReads>{
 readonly ready:Promise<OpenHapticsMetadata>;
 /** Resolves only after actual process exit;cleanup uncertainty remains in the report. */readonly closedPromise:Promise<OpenHapticsCloseReport>;
 readonly closed:boolean;
 metadata():OpenHapticsMetadata;
 /** Native formats/units and per-getter errors retained. No synthetic acquisition timestamp. */read<P extends R[number]['parameter']>(parameter:P):Promise<OpenHapticsReadReceipt<P>>;
 /** One coherent native begin/end frame for the selected batch,not a continuous servo stream. */readBatch<const P extends readonly R[number]['parameter'][]>(parameters:P):Promise<{readonly [I in keyof P]:OpenHapticsReadReceipt<P[I]>}>;
 /** Selected native getter handles;fixed buffers/accessors are pinned by reads at startup. */readonly api:{readonly [A in R[number]['accessor']]:<P extends ForAccessor<R[number],A>>(parameter:P)=>Promise<OpenHapticsReadReceipt<P>>};
 close():Promise<OpenHapticsCloseReport>;
 stats():Readonly<{pending:boolean;stderrBytes:number;processExited:boolean;receiveBufferBytes:number;leaseHeld:boolean;lastFailure:OpenHapticsHostError['code']|null}>;
}
/** Starts one explicitly configured isolated process. Importing never loads SDK/backend code. */
export function createOpenHaptics<const R extends readonly OpenHapticsMonitorRead[]=OpenHapticsDefaultReads>(options:OpenHapticsOptions<R>):OpenHapticsConnection<R>;
