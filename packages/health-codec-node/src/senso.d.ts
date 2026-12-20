import type {SensoProtocol,SensoHand,SensoFrame,SensoDecoderStats,SensoFinger} from 'health-codec/local/senso';
export type SensoConnectionFailure='input'|'unsupported'|'busy'|'aborted'|'deadline'|'identity'|'scope'|'format'|'capacity'|'truncated'|'transport'|'closed'|'quarantined'|'stale';
/** Explicit host admission for older-driver output only. Limits describe software dispatch,not physical certification. */
export interface SensoDriverOutputPolicy{
 /** Required positive duration cap1..65536ms. No infinite/repeating output or positive retry. */readonly maxDurationMs:number;
 /** Required integer strength cap1..10. */readonly maxStrength:number;
 /** Required host-decode pose age cap1..300000ms. Stale/no pose rejects starts;active output stops at this deadline unless a consumed pose renews it. */readonly maxSourceAgeMs:number;
 /** Bound for pending-start settlement and each zero-strength write,default1000ms,1..5000ms. Shutdown grace adds twice this bound. */readonly stopTimeoutMs?:number;
}
export interface SensoVibrationRequest{readonly motor:SensoFinger;/** Integer1..host maxDurationMs. */readonly durationMs:number;/** Integer1..host maxStrength. Zero is reserved for stopVibration. */readonly strength:number;}
export interface SensoVibrationReceipt extends SensoVibrationRequest{readonly bytes:number;readonly writtenTimeMs:number;readonly acknowledgement:'local-tcp-write-only';}
export type SensoStopReceipt={readonly stopped:false;readonly reason:'manual'|'duration'|'stale'|'close';readonly acknowledgement:'local-tcp-write-only'}|{readonly stopped:true;readonly motor:SensoFinger;readonly reason:'manual'|'duration'|'stale'|'close';readonly bytes:number;readonly writtenTimeMs:number;readonly acknowledgement:'local-tcp-write-only'};
export interface SensoOutputStatus{readonly enabled:boolean;readonly closed:boolean;readonly active:(SensoVibrationRequest&{readonly startedMonotonicNs:bigint})|null;readonly latestPoseMonotonicNs:bigint|null;readonly attempted:number;readonly stops:number;readonly uncertain:boolean;readonly lastStop:SensoStopReceipt|null;}
export class SensoConnectionError extends Error {readonly code:SensoConnectionFailure;/** Present when a spawned worker failed startup. */readonly closeResult?:SensoConnectionClose;constructor(code:SensoConnectionFailure);}
export interface SensoConnectionSource {
 /** Host-assigned actor/routing labels,not network authentication or device identity. */readonly targetUserId:string;readonly connectionId:string;readonly deviceId:string;
}
export interface SensoSelection {
 /** Actual MAC string;comparison ignores case,original packet identity remains unedited. */readonly mac:string;
 readonly hand:SensoHand;
 /** Exact source version required on every selected packet when specified. Omit for sources that do not publish it consistently. */readonly version?:string;
}
export interface SensoRemote {/** Unicast IP literal,including normalized IPv4-mapped addresses. No DNS,TLS,discovery or default port. */readonly address:string;readonly port:number;}
interface Base<P extends SensoProtocol> {
 /** Driver only. Omission keeps acquisition read-only;SDK global orientation/configuration are never dispatched. */readonly output?:P extends 'driver'?SensoDriverOutputPolicy:never;
 readonly protocol:P;readonly remote:SensoRemote;readonly selection:SensoSelection;readonly source:SensoConnectionSource;readonly signal?:AbortSignal;
 /** Explicitly admits unknown packet types from the whole peer after selected identity is verified.
  * Marked endpoint-metadata,never selected-device evidence. Requires separate audience admission in a remote deployment. Defaultfalse.
  */readonly endpointMetadata?:boolean;
 /** Defaults10s each,range1..300000ms. Source identity must arrive before open resolves. */readonly connectTimeoutMs?:number;readonly identityTimeoutMs?:number;
 /** Pending application read only,default15s. Worker enforces this independently of the caller. */readonly readTimeoutMs?:number;
 /** Default5s of active TCP input demand for an incomplete frame;trickle input does not renew it.
  * Intentionally paused consumer time does not consume this frame budget. */readonly frameTimeoutMs?:number;
 /** Default5s local query write bound;no correlated device response is implied. */readonly writeTimeoutMs?:number;
 /** Reserved/coalesced status deadline,default2s. */readonly statusTimeoutMs?:number;
 /** Graceful socket/worker close default2s,100..30000ms;termination fallback adds at most1s. */readonly closeTimeoutMs?:number;
 /** TCP default1MiB/max16MiB;UDP default/max65507. Minimum32. */readonly maxFrameBytes?:number;
 /** Strict JSON defaults65536 values/depth32,max1M/128. */readonly maxValues?:number;readonly maxDepth?:number;
 /** TCP native read default16KiB,32..1MiB,<=maxBufferedBytes. */readonly maxChunkBytes?:number;
 /** TCP native readable cap default1MiB,64KiB..16MiB. OS buffers/native overshoot are separate. */readonly maxBufferedBytes?:number;
 /** TCP max decoded frames/chunk;defaultmin(1024,maxQueuedReadings),<=maxQueuedReadings. */readonly maxFramesPerChunk?:number;
 /** Worker queue default1024,max16384;overflow closes visibly,never evicts. */readonly maxQueuedReadings?:number;
 /** Exact queued original wire bytes,default1MiB,max16MiB. JSON tree/UTF8 text heap has separate value/depth bounds. */readonly maxQueuedWireBytes?:number;
 /** Additional UDP native queue bounds,default256 datagrams/1MiB,max4096/16MiB. */readonly maxRawDatagrams?:number;readonly maxRawBytes?:number;
}
/** Older Data Provider has a reviewed TCP client contract only. UDP belongs to DK3's published JSON route. */
export type SensoConnectionOptions<P extends SensoProtocol=SensoProtocol>=P extends SensoProtocol?Base<P>&(P extends 'driver'?{readonly transport:'tcp';readonly local?:never;readonly keepalive?:never}:
 |{readonly transport:'tcp';readonly local?:never;readonly keepalive?:never}
 |{readonly transport:'udp';readonly local:{readonly address:string;/** Explicit local bind;0 requires keepalive for peer registration. */readonly port:number};
   /** Explicit opt-in DK3 ping:one initial write,then non-overlapping20..300000ms ticks. No configure/connect/output is sent. */readonly keepalive?:{readonly intervalMs:number}}):never;
interface Observation {
 /** One-based host retained-observation sequence,not a native sensor counter. Gaps can reflect excluded pre-readiness metadata. */readonly sequence:number;
 readonly source:SensoConnectionSource;
 /** Host wall-clock receipt:UDP socket callback,TCP completing chunk consumption. Never a device acquisition timestamp. */readonly receivedTimeMs:number;
 /** process.hrtime.bigint at worker decode. May follow a queued UDP receipt;not the hardware or source ts clock. */readonly decodedMonotonicNs:bigint;
}
/** Scope narrows the native frame:whole-endpoint metadata never masquerades as a selected-device sample. */
export type SensoObservation<P extends SensoProtocol=SensoProtocol>=Observation&(
 |{readonly scope:'device';readonly frame:Exclude<SensoFrame<P>,{readonly kind:'unknown'}>}
 |{readonly scope:'endpoint-metadata';readonly frame:Extract<SensoFrame<P>,{readonly kind:'unknown'}>}
);
export interface SensoNativeStats {
 readonly output:SensoOutputStatus;
 readonly receivedPackets:number;readonly selected:number;readonly endpointMetadata:number;readonly foreignDevices:number;readonly unscopedExcluded:number;
 readonly delivered:number;readonly queries:number;readonly keepalives:number;readonly keepaliveSkipped:number;
 readonly queuedReadings:number;readonly queuedWireBytes:number;readonly workerThreadId:number;readonly verified:boolean;readonly closing:boolean;
 readonly decoder:SensoDecoderStats|null;
 readonly udp:{readonly received:number;readonly delivered:number;readonly rejectedPeers:number;readonly bufferedDatagrams:number;readonly bufferedBytes:number}|null;
 readonly tcpReadableBytes:number;readonly endpoint:SensoConnectionEndpoint|null;
}
export interface SensoConnectionEndpoint{readonly remote:SensoRemote;readonly local:{readonly address:string;readonly port:number};}
export interface SensoConnectionClose{
 /** Null when a missing/malformed terminal receipt cannot establish worker output cleanup. Uncertainty retains quarantine. */readonly output:SensoOutputStatus|null;
 readonly reason:SensoConnectionFailure|'eof';readonly forced:boolean;readonly socketClosed:boolean;readonly workerExited:boolean;readonly workerTerminated:boolean;readonly stats:SensoNativeStats|null;
}
export interface SensoQueryReceipt{readonly type:'ping'|'adapters'|'scan';readonly bytes:number;readonly writtenTimeMs:number;readonly acknowledgement:'local-tcp-write-only'|'local-udp-send-only';}
export interface SensoConnectionStats{
 readonly workerThreadId:number;readonly workerExited:boolean;readonly closed:boolean;readonly delivered:number;readonly pendingReads:number;readonly pendingQueries:number;readonly native:SensoNativeStats|null;
}
export interface SensoConnection<P extends SensoProtocol=SensoProtocol> extends AsyncIterable<SensoObservation<P>>{
 readonly protocol:P;readonly transport:'tcp'|'udp';readonly source:SensoConnectionSource;readonly selection:SensoSelection;readonly endpoint:SensoConnectionEndpoint;
 /** Original MAC case and hand/version observed in the first admitted selected packet. */readonly observed:{readonly mac:string;readonly hand:SensoHand;readonly version?:string};
 readonly closed:boolean;readonly closedPromise:Promise<SensoConnectionClose>;
 /** Exactly one reader. Clean TCP EOF returnsnull;abort/deadline/parse/identity/overflow closes the owner. */read(signal?:AbortSignal):Promise<SensoObservation<P>|null>;
 /** One explicit DK3 query alongside a read. Scan/adapters require endpointMetadata;driver accepts none.
  * No orientation,configure,connect/disconnect,arbitrary bytes or module selection is dispatched by this owner.
  */sendQuery(query:P extends 'dk3'?{readonly type:'ping'|'adapters'|'scan'}:never,signal?:AbortSignal):Promise<SensoQueryReceipt>;
 /** Older driver only,requires a host output policy and a fresh admitted position packet. Target is always the pinned MAC.
  * One active named finger effect;worker timers stop at finite duration or pose-age expiry even while the parent is busy.
  * Local write receipt only,no native/physical acknowledgement. No overlap,background acquisition or positive retry.
  */readonly vibrate:P extends 'driver'?(request:SensoVibrationRequest,signal?:AbortSignal)=>Promise<SensoVibrationReceipt>:never;
 /** Driver only. Reserved zero-strength stop for this owner's active finger;does not broadcast or stop unowned effects.
  * Orders after any in-flight positive write. Failed/late writes keep uncertainty/quarantine even after later cleanup.
  */readonly stopVibration:P extends 'driver'?(signal?:AbortSignal)=>Promise<SensoStopReceipt>:never;
 /** Reserved coalesced cached-native snapshot crosses a waiting read;no SDK query/poll occurs. */inspect():Promise<SensoNativeStats|null>;
 stats():SensoConnectionStats;
 /** Idempotent,interrupts operations and waits for socket close plus observed worker exit. Uncertain cleanup retains the resource lease. */close():Promise<SensoConnectionClose>;
}
/** Opens one builtin-only Node worker;returns only after MAC/hand/optional version has been observed and the first frame retained.
 * Reuses canonical TCP/UDP socket owners. Passive externally configured source;optional UDP ping is explicit.
 * One per-transport/endpoint/MAC reservation in this module realm until checked close,not an OS lock or cryptographic peer identity.
 * Other MACs are filtered;selected hand/version changes fail. Unknown packets stay excluded unless endpointMetadata is explicit.
 * Await processing inside for-await;iterator break closes. Imports start no worker/socket and load no optional backend.
 */
export function connectSenso<const O extends SensoConnectionOptions>(options:O):Promise<SensoConnection<O['protocol']>>;
