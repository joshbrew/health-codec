import type {HealthOperationContext,HealthPayload,HealthSetupResult} from 'health-codec/api';
import type {LocalReadRequest} from 'health-codec/api/callback';
import type {NovintFalconFrame} from 'health-codec/local/novint-falcon';
import type {NovintFalconOptions,NovintFalconConnection,NovintFalconLibusbConnection,NovintFalconMetadata,NovintFalconUsbMetadata,NovintFalconReading,NovintFalconUsbReading,NovintFalconCloseReport,NovintFalconUsbCloseReport} from 'health-codec-node/novint-falcon';

export type NovintFalconBackend=NovintFalconOptions['backend'];
export type NovintFalconNativeConnection<B extends NovintFalconBackend>=B extends 'libusb-1.0'?NovintFalconLibusbConnection:NovintFalconConnection;
export type NovintFalconDeviceProfile<B extends NovintFalconBackend>=B extends 'libusb-1.0'?NovintFalconUsbMetadata:NovintFalconMetadata;
export type NovintFalconNativeReading<B extends NovintFalconBackend>=B extends 'libusb-1.0'?NovintFalconUsbReading:NovintFalconReading;
export type NovintFalconCleanup<B extends NovintFalconBackend>=B extends 'libusb-1.0'?NovintFalconUsbCloseReport:NovintFalconCloseReport;
export interface NovintFalconActivity{
 /** Every validated16-byte response in this exchange. Native signed counts,
  * grip/homing bits and original raw bytes;no axis,physical unit or sample time inferred. */readonly frames:readonly NovintFalconFrame[];
}
export type NovintFalconObservation<B extends NovintFalconBackend=NovintFalconBackend>=B extends NovintFalconBackend?{
 /** Common delivery counter starting1. Native startup exchange is retained in profile;
  * the first common request normally reads native exchange2. Neither is a source clock. */readonly sequence:number;
 readonly metric:'activity';readonly backend:B;readonly activity:NovintFalconActivity;
 /** Original native reading,including D2XX chunks or USB transfer/status boundaries. */readonly reading:NovintFalconNativeReading<B>;
}:never;
export type NovintFalconDeviceOptions<B extends NovintFalconBackend=NovintFalconBackend>=Extract<NovintFalconOptions,{backend:B}>&{readonly backend:B;
 /** Awaited once per requested common batch,not once per packet. No callback on
  * profile/status/startup;no prefetch or callback queue. Throwing retires the source.
  * Observe signal for cancellation. Original owned byte buffers remain mutable;
  * copy before editing them. The adapter introduces no full-payload callback copy. */
 readonly onObservation?:(value:NovintFalconObservation<B>,context:{readonly signal:AbortSignal})=>void|Promise<void>;
};
export class NovintFalconDeviceError extends Error{
 constructor(code:NovintFalconDeviceError['code']);readonly code:'input'|'closed'|'aborted'|'not-ready'|'capacity'|'callback'|'source'|'cleanup';
}
export interface NovintFalconCommonSession<B extends NovintFalconBackend>{readonly closed:boolean;close():Promise<NovintFalconCleanup<B>>;}
export interface NovintFalconDeviceStatus<B extends NovintFalconBackend>{
 readonly closed:boolean;readonly backend:B;readonly selection:Extract<NovintFalconOptions,{backend:B}>['selection'];
 readonly observations:number;readonly callbacks:number;readonly lastFailure:string|null;
 readonly cleanup:NovintFalconCleanup<B>|null;readonly native:ReturnType<NovintFalconConnection['stats']>;
}
export interface NovintFalconDeviceDefinition<B extends NovintFalconBackend=NovintFalconBackend>{
 readonly id:'novint-falcon';readonly transport:'native';
 /** Host-pinned backend,identity,paths,firmware and monitoring limits. Only a startup
  * signal is accepted here;it detaches at readiness. Factory signal owns the full session. */
 readonly setup:(input:{readonly signal?:AbortSignal}|undefined,context:HealthOperationContext)=>Promise<HealthSetupResult<NovintFalconCommonSession<B>>>;
 readonly disconnect:(context:HealthOperationContext<NovintFalconCommonSession<B>>)=>Promise<void>;
 /** One explicit zero-command exchange. Returns every packet,never calibrated position
  * or measured force. Response errors retire the owner instead of returning stale data. */
 readonly getActivity:(request:LocalReadRequest|undefined,context:HealthOperationContext<NovintFalconCommonSession<B>>)=>Promise<HealthPayload<NovintFalconActivity,NovintFalconObservation<B>>>;
 /** Owned startup metadata and its original liveness exchange;no additional native I/O,
  * data replay or callback. USB and D2XX profile formats stay distinct. */
 readonly getProfile:(request:Record<string,never>|undefined,context:HealthOperationContext<NovintFalconCommonSession<B>>)=>HealthPayload<NovintFalconDeviceProfile<B>>;
 readonly streams:{readonly activity:(request:LocalReadRequest|undefined,context:HealthOperationContext<NovintFalconCommonSession<B>>)=>AsyncGenerator<HealthPayload<NovintFalconActivity,NovintFalconObservation<B>>>};
 readonly commands:{
  /** No native polling. Remains available while a callback or consumer holds read
   * credit,including cleanup diagnostics after unsolicited native exit. */
  readonly status:(request:Record<string,never>|undefined,context:HealthOperationContext<NovintFalconCommonSession<B>>)=>NovintFalconDeviceStatus<B>;
 };
 readonly reservedCommands:readonly ['status'];
 readonly api:{
  /** Full selected native tools with backend-specific .api hints. Direct native
   * reads bypass common observations;do not interleave with active common readers. */
  connection():NovintFalconNativeConnection<B>;
  stats():Readonly<{pulls:number;emptyPulls:number;ignored:number;delivered:number}>;
  /** Owned snapshot of original native startup/read/disconnect/unsolicited-exit receipt. */
  readonly lastCloseResult:NovintFalconCleanup<B>|undefined;readonly lastFailure:string|null;
 };
}
/** Inert canonical common factory. Registers only the chosen backend;no native process,
 * library,driver or firmware is started until createHealthApi.start/setup. */
export function novintFalconDevice<const B extends NovintFalconBackend>(options:NovintFalconDeviceOptions<B>):NovintFalconDeviceDefinition<B>;
