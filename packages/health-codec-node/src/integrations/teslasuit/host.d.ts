import type {TeslasuitSdkBinding} from 'health-codec-node/teslasuit/sdk';
import type {TeslasuitStreamLimits,TeslasuitStreamDiagnostic,TeslasuitNativeStreamStats,TeslasuitStreamsClose} from 'health-codec-node/teslasuit/streams';
import type {TeslasuitOutputReceipt,TeslasuitOutputStats} from 'health-codec-node/teslasuit/output';
import type {TeslasuitHost,TeslasuitConnection,TeslasuitDescriptor,TeslasuitNativeClose,TeslasuitEvent,TsDeviceHandle} from 'health-codec/local/teslasuit';
export type TeslasuitHostFailure='input'|'binding'|'aborted'|'ownership'|'version'|'initialization'|'registration'|'enumeration'|'capacity'|'identity'|'format'|'source'|'device-event'|'closed';
export class TeslasuitHostError extends Error{
 readonly code:TeslasuitHostFailure;readonly getter?:string;readonly nativeStatus?:number;readonly closeResult?:TeslasuitSdkClose;
 constructor(code:TeslasuitHostFailure,getter?:string,nativeStatus?:number);
}
export type TeslasuitHostDiagnostic=TeslasuitStreamDiagnostic|{readonly code:'identity'|'consumer'|'output-close'|'stream-close'|'handle-close'|'sdk-close'};
export interface TeslasuitHostOptions{
 /** Actual codes proving this call created an exclusively owned SDK session. Do not include AlreadyInitialized.
  * Web names do not establish universal numbers;the synthetic peer uses0. Failed/unrecognized initialization is
  * quarantined without uninitializing a potentially external owner's session.
  */
 readonly exclusiveInitializationStatuses:readonly number[];
 readonly initializedOutputStatuses:readonly number[];readonly successfulCommandStatuses:readonly number[];
 /** Optional absolute SDK data-directory path,UTF8<=4096bytes. Its bounded immutable C input stays retained until process exit. */
 readonly dataDirectory?:string;
 readonly selection?:{
  readonly mocapSensorIndexes?:readonly number[];readonly skeletonBoneIndexes?:readonly number[];readonly biomechanicalIndexes?:readonly number[];
  readonly forceJointIndexes?:readonly number[];
  /** Explicit complete native channel identifier list per EMG node;no zero-based channel numbering is guessed. */
  readonly emgChannelIndexesByNode?:Readonly<Record<number,readonly number[]>>;
 };
 /** Native bounds only. Larger common frames also require core decode.maxArrayLength/maxBytes and maxBufferedBytes. */
 readonly streamLimits?:TeslasuitStreamLimits;
 /** Fixed enumeration capacity;default64,max4096. A larger native count rejects rather than selecting from a truncated list. */
 readonly maxDevices?:number;
 /** Maximum bytes excluding NUL for UTF8 native name/serial;default256,max65536. No implicit unbounded char* decoding. */
 readonly maxStringBytes?:number;
 /** Includes an awaited attach-event delivery;default8,max256. Selected terminal events bypass this lane. */
 readonly maxQueuedDeviceEvents?:number;
 /** One awaited/coalesced application diagnostic handler;no native addresses. */
 readonly onDiagnostic?:(diagnostic:TeslasuitHostDiagnostic)=>void|Promise<void>;
}
export interface TeslasuitOwnerOperation{
 readonly name:string;readonly completed:boolean;
 /** Present only for native TsStatusCode-returning operations;product/side enum values are never labeled statuses. */
 readonly status?:number;
}
export interface TeslasuitSdkClose extends TeslasuitNativeClose{
 readonly callbacksDrained:false;readonly deviceEventCallbackReleased:false;readonly forced:true;
 readonly owner:{
  readonly vendorValidated:false;readonly initializationStatus:number|null;readonly initializationOwned:boolean;
  readonly eventCallbackRetained:boolean;readonly stream:TeslasuitStreamsClose|null;readonly operations:readonly TeslasuitOwnerOperation[];
  readonly lastDeviceEvent:{readonly event:number}|null;readonly terminalEvent:{readonly event:number}|null;
  readonly output:TeslasuitOutputReceipt|null;
 };
}
export interface TeslasuitOwnerStats{
 readonly deviceEvents:number;readonly foreignDeviceEvents:number;readonly lateDeviceEvents:number;readonly droppedDeviceEvents:number;
 readonly forwarded:number;readonly diagnosticFailures:number;readonly phase:'opening'|'running'|'closing'|'closed';
 readonly initializationStatus:number|null;readonly lastDeviceEvent:{readonly event:number}|null;readonly terminalEvent:{readonly event:number}|null;
 readonly stream:TeslasuitNativeStreamStats|null;readonly output:TeslasuitOutputStats|null;readonly identityChecks:number;readonly lastDiagnostic:TeslasuitHostDiagnostic|null;readonly operations:readonly TeslasuitOwnerOperation[];
}
export interface TeslasuitSdkConnection extends TeslasuitConnection{
 readonly descriptor:TeslasuitDescriptor&{readonly vendorValidated:false};
 /** Local raw handle for the complete original native .api. Throws after closing;never serialize through a gateway. */
 readonly handle:TsDeviceHandle;stats():TeslasuitOwnerStats;close():Promise<TeslasuitSdkClose>;
}
/** Coordinator delivery time stays monotonic across lanes;this field retains the original callback receipt clock. */
export type TeslasuitOwnerEvent=TeslasuitEvent&{readonly callbackReceivedMonotonicNs:bigint};
export type TeslasuitSdkHost=TeslasuitHost<TeslasuitSdkConnection,TeslasuitSdkBinding['api'],TeslasuitOwnerEvent>;
/** Inert adapter for the existing canonical teslasuitDevice({host,...}). Native work begins only in host.open.
 * Requires the explicit estimated SDK binding in a dedicated forked Node process. One SDK owner per process lifetime:
 * exact four-component version,exclusive initialization,global event registration,bounded complete enumeration,
 * exact UUID/product/side/optional serial,post-open enumeration and selected native streams.
 * All SDK lifecycle calls are asynchronous. Close fences callbacks,awaits startup/stops,closes the owned handle and
 * uninitializes only a proven-owned initialization. Void close/shutdown completion is software evidence,not physical
 * confirmation or verified quiescence. Registered callbacks and the SDK lease remain quarantined until process exit.
 * Parent IPC disconnect also closes the owner. No reconnection,calibration,BIA excitation,filter configuration or automatic output occurs.
 * An explicitly selected optional output controller is stopped before the owned device/SDK is closed.
 */
export function createTeslasuitHost(sdk:TeslasuitSdkBinding,options:TeslasuitHostOptions):TeslasuitSdkHost;
