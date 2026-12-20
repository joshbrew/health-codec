import type {ForceDimensionRead,ForceDimensionReadReceipt,ForceDimensionStatus17} from 'health-codec/local/force-dimension';
/** Only the21 selected DHD reads;DRD synchronized-loop reads require a different native controller. */
export type ForceDimensionMonitorRead=Extract<ForceDimensionRead,`dhd${string}`>;
export type ForceDimensionDefaultReads=readonly ['dhdGetPosition','dhdGetStatus'];
export interface ForceDimensionSelection {
 /** SDK enumeration index,not an opened handle ID. Portable0..127 subset. */ readonly index:number;
 /** Required exact unsigned16-bit device serial pin. A changed index must never silently retarget. */ readonly serialNumber:number;
 /** Optional exact native DHD_DEVICE_* numeric pin. */ readonly systemType?:number;
}
export interface ForceDimensionOptions<Ops extends readonly ForceDimensionMonitorRead[]=ForceDimensionDefaultReads> {
 /** Explicit absolute stdlib Python3 executable. Launched isolated,no pip dependencies. */ readonly pythonExecutable:string;
 /** Explicit absolute64-bit SDK3.17.7 library path;Windows uses stdcall. No path search/download. */ readonly libraryPath:string;
 /** Explicit compatible trusted host program for testing/custom deployment. Never remote setup. */ readonly bridgePath?:string;
 readonly selection:ForceDimensionSelection;
 /** Startup intentionally disables forces into BRAKE and verifies status;no force/position command is exposed. */ readonly mode:'brake-monitor';
 /** Select only the desired native reads,1..21 unique. Default position+status. */ readonly operations?:Ops;
 /** One native request,including startup;default10000ms,100..300000. A timeout terminates this session. */ readonly timeoutMs?:number;
 /** Grace before killing the process;default2000ms,1..30000. Actual exit is still awaited. */ readonly closeTimeoutMs?:number;
 /** Native idle lease;default60000ms,1000..300000. No heartbeat/polling is synthesized. */ readonly leaseMs?:number;
 readonly signal?:AbortSignal;
}
export interface ForceDimensionMetadata {
 readonly sdkVersion:readonly [number,number,number,number];
 /** Exact vendor string bytes;not decoded/replaced by the library. */ readonly sdkVersionString:Uint8Array;
 readonly deviceId:number;readonly deviceCount:number;readonly availableCount:number;
 readonly serialNumber:number;readonly systemType:number;readonly systemName:Uint8Array;
 /** Native SDK boolean observations;not independent physical capability acceptance. */
 readonly capabilities:Readonly<{base:boolean;wrist:boolean;activeWrist:boolean;gripper:boolean;activeGripper:boolean;leftHanded:boolean}>;
 readonly status:ForceDimensionStatus17;readonly startupStopResult:0;readonly operations:readonly ForceDimensionMonitorRead[];readonly mode:'brake-monitor';
}
export interface ForceDimensionNativeError {readonly code:number;readonly message:Uint8Array;}
export interface ForceDimensionCloseReport {
 readonly forced:boolean;
 readonly noHandleOpened:boolean;
 /** Actual child exit observed,or OS confirmed no child was created;not merely kill requested. */ readonly processExited:true;
 /** Native dhdStop returned0;does not assert independent physical stop acceptance. */ readonly stopAcknowledged:boolean;
 readonly handleClosed:boolean;readonly stopResult?:number;readonly closeResult?:number;
 readonly stopError?:ForceDimensionNativeError;readonly closeError?:ForceDimensionNativeError;
}
export class ForceDimensionHostError extends Error {
 constructor(code:ForceDimensionHostError['code'],nativeStatus?:number);
 readonly code:'input'|'aborted'|'ownership'|'backend-missing'|'backend-version'|'backend'|'device'|'metadata'|'format'|'capacity'|'deadline'|'busy'|'closed'|'not-ready'|'unsupported';
 /** Native SDK last-error enum captured after a failed startup call,when available. */ readonly nativeStatus?:number;
}
/** Native-named monitoring tools with fixed device selection;no default-ID arguments. */
export interface ForceDimensionMonitorApi {
 /** Native Cartesian px/py/pz in meters. A TIMEGUARD return is marked cached. */
 dhdGetPosition():Promise<ForceDimensionReadReceipt<'dhdGetPosition'>>;
 /** Applied fx/fy/fz in N;not an independent measured contact-force sensor. */
 dhdGetForce():Promise<ForceDimensionReadReceipt<'dhdGetForce'>>;
 /** Applied fx/fy/fz in N and tx/ty/tz in N.m. */
 dhdGetForceAndTorque():Promise<ForceDimensionReadReceipt<'dhdGetForceAndTorque'>>;
 /** Applied force/torque plus native gripper field f in N. */
 dhdGetForceAndTorqueAndGripperForce():Promise<ForceDimensionReadReceipt<'dhdGetForceAndTorqueAndGripperForce'>>;
 /** Native wrist-joint oa/ob/og in radians,not generic Euler angles. */
 dhdGetOrientationRad():Promise<ForceDimensionReadReceipt<'dhdGetOrientationRad'>>;
 /** Native wrist-joint oa/ob/og in degrees,not generic Euler angles. */
 dhdGetOrientationDeg():Promise<ForceDimensionReadReceipt<'dhdGetOrientationDeg'>>;
 /** Cartesian meters plus native wrist-joint radians. Native device axes preserved. */
 dhdGetPositionAndOrientationRad():Promise<ForceDimensionReadReceipt<'dhdGetPositionAndOrientationRad'>>;
 /** Cartesian meters plus native wrist-joint degrees. Native device axes preserved. */
 dhdGetPositionAndOrientationDeg():Promise<ForceDimensionReadReceipt<'dhdGetPositionAndOrientationDeg'>>;
 /** Native3x3 matrix rows. Identity may mean orientation unsupported. */
 dhdGetOrientationFrame():Promise<ForceDimensionReadReceipt<'dhdGetOrientationFrame'>>;
 /** Native Cartesian meters plus3x3 matrix rows,without axis conversion. */
 dhdGetPositionAndOrientationFrame():Promise<ForceDimensionReadReceipt<'dhdGetPositionAndOrientationFrame'>>;
 /** Native gripper angle a in radians. Manual documents0-only success for this variant. */
 dhdGetGripperAngleRad():Promise<ForceDimensionReadReceipt<'dhdGetGripperAngleRad'>>;
 /** Native gripper angle a in degrees. Manual includes TIMEGUARD success here. */
 dhdGetGripperAngleDeg():Promise<ForceDimensionReadReceipt<'dhdGetGripperAngleDeg'>>;
 /** Native gripper gap g in meters. */
 dhdGetGripperGap():Promise<ForceDimensionReadReceipt<'dhdGetGripperGap'>>;
 /** SDK estimated vx/vy/vz in m/s;requires enough position updates within its window. */
 dhdGetLinearVelocity():Promise<ForceDimensionReadReceipt<'dhdGetLinearVelocity'>>;
 /** SDK estimated wx/wy/wz in rad/s;unavailable estimates remain errors. */
 dhdGetAngularVelocityRad():Promise<ForceDimensionReadReceipt<'dhdGetAngularVelocityRad'>>;
 /** SDK estimated wx/wy/wz in deg/s;no estimator configuration is changed. */
 dhdGetAngularVelocityDeg():Promise<ForceDimensionReadReceipt<'dhdGetAngularVelocityDeg'>>;
 /** SDK gripper velocity vg in m/s;requires sufficient recent position updates. */
 dhdGetGripperLinearVelocity():Promise<ForceDimensionReadReceipt<'dhdGetGripperLinearVelocity'>>;
 /** SDK gripper angular velocity wg in rad/s. */
 dhdGetGripperAngularVelocityRad():Promise<ForceDimensionReadReceipt<'dhdGetGripperAngularVelocityRad'>>;
 /** SDK gripper angular velocity wg in deg/s. */
 dhdGetGripperAngularVelocityDeg():Promise<ForceDimensionReadReceipt<'dhdGetGripperAngularVelocityDeg'>>;
 /** All17 native integer slots,including non-boolean FORCE_OFF_CAUSE at index14. */
 dhdGetStatus():Promise<ForceDimensionReadReceipt<'dhdGetStatus'>>;
 /** Native unsigned16-bit serial sn;follows the header width rather than the prose typo. */
 dhdGetSerialNumber():Promise<ForceDimensionReadReceipt<'dhdGetSerialNumber'>>;
}
export interface ForceDimensionConnection<Ops extends readonly ForceDimensionMonitorRead[]=ForceDimensionDefaultReads> {
 readonly ready:Promise<ForceDimensionMetadata>;
 /** Resolves after actual child exit or confirmed failure to create one,including idle lease/unsolicited failure.
  * Native cleanup acknowledgements remain distinct from process termination. */
 readonly closedPromise:Promise<ForceDimensionCloseReport>;
 /** Named native read tools pinned to this opened device. No C pointers/default IDs or actuator methods. */
 readonly api:Readonly<Pick<ForceDimensionMonitorApi,Ops[number]>>;
 readonly closed:boolean;
 metadata():ForceDimensionMetadata;
 read<O extends Ops[number]>(operation:O):Promise<ForceDimensionReadReceipt<O>>;
 /** One IPC request,multiple sequential native reads. Not a simultaneous acquisition snapshot. */
 readBatch<const R extends readonly Ops[number][]>(operations:R):Promise<{readonly [I in keyof R]:ForceDimensionReadReceipt<R[I]>}>;
 /** Native stop and close attempted independently. Lease released only at actual process exit.
  * forced/failed receipts remain unconfirmed even when the process is gone. */
 close():Promise<ForceDimensionCloseReport>;
 stats():Readonly<{pending:boolean;stderrBytes:number;processExited:boolean;receiveBufferBytes:number;leaseHeld:boolean;lastFailure:ForceDimensionHostError['code']|null}>;
}
/** Explicitly starts one isolated native process. No import-time SDK/native work. */
export function createForceDimension<const Ops extends readonly ForceDimensionMonitorRead[]=ForceDimensionDefaultReads>(options:ForceDimensionOptions<Ops>):ForceDimensionConnection<Ops>;
