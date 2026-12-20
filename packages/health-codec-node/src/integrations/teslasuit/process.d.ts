import type {TeslasuitSdkOptions} from 'health-codec-node/teslasuit/sdk';
import type {TeslasuitHostOptions,TeslasuitOwnerStats,TeslasuitSdkClose,TeslasuitOwnerEvent} from 'health-codec-node/teslasuit/host';
import type {TeslasuitHost,TeslasuitConnection,TeslasuitDescriptor,TeslasuitNativeClose} from 'health-codec/local/teslasuit';
export interface TeslasuitProcessOptions{
 readonly sdk:TeslasuitSdkOptions;
 /** Serializable fixed SDK-owner configuration. Application callbacks and output policies do not cross this boundary. */
 readonly host:Omit<TeslasuitHostOptions,'onDiagnostic'>;
 /** Default30s,max300s. */readonly startupTimeoutMs?:number;
 /** Default5s,range100ms..30s;timeout kills the child and retains ownership uncertainty. */readonly closeTimeoutMs?:number;
 /** Coalesced reserved status request deadline,default2s,max30s. */readonly statusTimeoutMs?:number;
 /** Maximum canonical wire bytes per message,default4MiB,max32MiB. */readonly maxMessageBytes?:number;
 /** Queued+inflight wire bytes in the child,default8MiB,max64MiB. */readonly maxPendingBytes?:number;
 /** Child copied-wire queue+inflight cap,default4,max64. SDK-native copier has its independent bounds. */readonly maxPendingReadings?:number;
}
export interface TeslasuitProcessClose extends TeslasuitNativeClose{
 readonly process:{
  readonly runId:string;readonly exited:boolean;readonly exitCode:number|null;readonly exitSignal:string|null;
  /** Software callback lifetime is over because the child actually exited. Does not certify SDK quiescence or physical stop. */
  readonly softwareCallbacksClosedByProcessExit:boolean;readonly vendorValidated:false;
  /** Original SDK owner receipt,including its unverified callback flags;never rewritten as vendor validation. */
  readonly native:TeslasuitSdkClose|null;readonly stats:TeslasuitOwnerStats|null;
 };
}
export interface TeslasuitProcessStats{
 readonly opened:number;readonly delivered:number;readonly terminalEvents:number;readonly stdoutBytes:number;readonly stderrBytes:number;
 readonly owned:boolean;readonly lastFailure:string|null;
}
export interface TeslasuitProcessApi{
 readonly transport:'forked-sdk';stats():TeslasuitProcessStats;
 /** One coalesced request independent of data delivery credit;after exit returns the cached final snapshot. No native query/poll occurs. */
 inspect():Promise<TeslasuitOwnerStats|null>;
 readonly lastCloseResult:TeslasuitProcessClose|undefined;
}
export interface TeslasuitProcessConnection extends TeslasuitConnection{
 readonly descriptor:TeslasuitDescriptor&{readonly vendorValidated:false};stats():TeslasuitProcessStats;
 inspect():Promise<TeslasuitOwnerStats|null>;close():Promise<TeslasuitProcessClose>;
}
export type TeslasuitProcessHost=TeslasuitHost<TeslasuitProcessConnection,TeslasuitProcessApi,TeslasuitOwnerEvent>;
export class TeslasuitProcessError extends Error{
 readonly code:'input'|'closed'|'aborted'|'ownership'|'source'|'format'|'capacity'|'deadline'|'backend-missing'|'hash'|'platform'|'identity'|'version'|'initialization';
 readonly closeResult?:TeslasuitProcessClose;constructor(code:TeslasuitProcessError['code']);
}
/** Inert host for canonical teslasuitDevice({host,...}),usable in a main process or normal server worker.
 * Open forks the fixed package runner and pins SDK path/hash/ABI,owner policy and exact request. Canonical health-wire
 * bytes preserve bigint/typed arrays/IEEE values. One ordinary frame is in flight;terminal events bypass its credit.
 * Stock child exposes no raw API,output controller,provider-module selection or generic native command RPC.
 * Clean software release requires an identity-matching owner receipt,successful owned stops/handle/SDK calls AND observed
 * exit0 without signal. Original SDK callback uncertainty remains nested;process exit ends its software callback lifetime.
 * Missing/malformed/forced/late evidence retains quarantine. Physical/vendor validation is never inferred.
 */
export function createTeslasuitProcessHost(config:TeslasuitProcessOptions):TeslasuitProcessHost;
