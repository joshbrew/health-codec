import type {NovintFalconBackend,NovintFalconDeviceOptions,NovintFalconDeviceDefinition} from 'health-codec-node/novint-falcon/device';
import type {HealthServerFactory} from 'health-codec-node/server';
type LocalOnly='signal'|'onObservation';
export interface NovintFalconServerConfiguration<B extends NovintFalconBackend=NovintFalconBackend>{
 /** Trusted host-only canonical-wire configuration. The backend literal preserves
  * native selection/raw/cleanup hints. No executable callbacks or lifetime signal. */
 readonly device:Omit<NovintFalconDeviceOptions<B>,LocalOnly>&{readonly [K in LocalOnly]?:never};
 /** Stable host-defined physical Falcon identity,1..256 valid UTF8 characters.
  * Reuse it across FTDI/USB,paths,addresses and serial aliases for the same hardware.
  * It is not a patient identifier,consent grant or automatically inferred identity. */
 readonly resourceId:string;
 /**1..64 unique exact authenticated subject+target pairs. The outer service grant
  * must also permit device. Sharing/attribution/consent belong to host policy. */
 readonly audience:readonly {readonly subject:string;readonly targetUserId:string}[];
}
/** Typed remote results and capabilities;native .api remains local to the owner. */
export type NovintFalconServerDefinitions<B extends NovintFalconBackend=NovintFalconBackend>={readonly device:NovintFalconDeviceDefinition<B>};
/** Inert registry for the existing service/demo worker. The trusted module URL
 * carries a required SHA256(resourceId) alias:omitting resourceKeys still reserves
 * it,conflicting overrides reject,and registry/config drift fails before setup.
 * Cleanup uncertainty remains quarantined after child exit. Service-local only;
 * no distributed/OS lock,physical stop acknowledgement or automatic backend setup.
 * HTTP needs no optional transport backend;sockets explicitly opt into ws. */
export function novintFalconServerModule<const B extends NovintFalconBackend>(input:NovintFalconServerConfiguration<B>):Readonly<{moduleUrl:URL;resourceKeys:Readonly<{device:string}>;cleanupTimeoutMs:number;timeoutMs:number}>;
export const createDevices:HealthServerFactory;
