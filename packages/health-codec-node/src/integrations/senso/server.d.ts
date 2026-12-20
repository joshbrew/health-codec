import type{SensoProtocol}from'health-codec/local/senso';
import type{SensoCommonOptions}from'health-codec-node/senso/device';
import type{HealthServerFactory}from'health-codec-node/server';
/** JSON-only host configuration. Endpoints,identity,queue bounds and control limits are fixed before requests arrive. */
export interface SensoServerConfiguration<P extends SensoProtocol=SensoProtocol>{
 /** Optional stable host ownership ID for aliases that reach the same glove through different endpoints/transports.
  * Otherwise derived from canonical transport/peer/MAC. Reuse in all overlapping registrations in the same service.
  * This is not a cross-service/process or physical hardware lock. */readonly resourceId?:string;
 readonly device:P extends SensoProtocol?Omit<SensoCommonOptions<P>,'source'|'signal'|'onObservation'>&{readonly source?:never;readonly signal?:never;readonly onObservation?:never}:never;
 /** Exact subject+target pairs,1..64,no duplicates. Neither permission is inferred from account/device IDs.
  * Permission true also requires the corresponding host device option. Missing/false keeps the session read-only/scoped.
  */readonly audience:readonly{readonly subject:string;readonly targetUserId:string;/** Admit unknown whole-endpoint packets only when host endpointMetadata is enabled. */readonly endpointMetadata?:boolean;/** Driver only;exposes both finite vibrate and reserved own-stop with the pinned host policy. */readonly output?:boolean}[];
}
/** Independent optional registry for the existing framework-neutral service and HTTP/socket worker.
 * Inert validation/snapshot only;starts no server,worker,socket or optional backend. Source labels come from authenticated context.
 * Pass moduleUrl,resourceKeys and cleanupTimeoutMs together. Canonical transport/normalized peer/MAC keys prevent overlapping
 * session ownership across subjects/targets in one service. Grace includes native socket/output bounds and termination slack.
 * Remote setup cannot retarget,grant controls,change callbacks or broaden metadata. Native .api stays host-only.
 * Exact source raw bytes/clocks survive canonical wire. No persistent sharing/store/upload is started implicitly.
 */
export function sensoServerModule<const P extends SensoProtocol>(config:SensoServerConfiguration<P>):Readonly<{moduleUrl:URL;resourceKeys:Readonly<{glove:string}>;cleanupTimeoutMs:number}>;
export const createDevices:HealthServerFactory;
