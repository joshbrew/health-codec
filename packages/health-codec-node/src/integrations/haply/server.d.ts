import type {HaplyMonitoringOptions,HaplyEventsOptions,HaplyFamily} from 'health-codec/local/haply/connection';
import type {haplyDevice,haplyEventsDevice} from 'health-codec/local/haply/device';
import type {HealthServerFactory} from 'health-codec-node/server';
type LocalOnly='fetch'|'socketFactory'|'signal'|'onObservation';
type JsonOptions<T>=Omit<T,LocalOnly>&{readonly [K in LocalOnly]?:never};
/** Trusted host configuration. Native endpoints/selection/version/limits never come from remote requests. */
interface HaplyServerPolicy {
 /** At least one channel must be configured.1..64 unique exact subject+target pairs.
  * endpointAccess grants whole-endpoint inventory/raw responses,not participant-filtered data.
  * serviceWideEvents independently grants global event data about other sessions/devices.
  * Neither grant is inferred from account names,selected device IDs or the outer service allowlist. */
 readonly audience:readonly {readonly subject:string;readonly targetUserId:string;readonly endpointAccess?:boolean;readonly serviceWideEvents?:boolean}[];
 /** Optional application-exclusive leases in one service. Omit for independent concurrent monitoring.
  * Reuse a stable ID for aliases;shared aliases remain reserved until all handles release.
  * These IDs are not vendor,OS,distributed locks or evidence of physical controller ownership. */
 readonly resourceIds?:Readonly<Partial<Record<'device'|'events',string>>>;
}
export type HaplyServerConfiguration<F extends HaplyFamily=HaplyFamily>=HaplyServerPolicy&(
 {readonly device:JsonOptions<HaplyMonitoringOptions<F>>;readonly events?:JsonOptions<HaplyEventsOptions>}|
 {readonly device?:never;readonly events:JsonOptions<HaplyEventsOptions>});
/** Definitions for concrete remote getter/raw hints;the server still filters keys by its audience grants. */
export type HaplyServerDefinitions<F extends HaplyFamily='inverse3'>={readonly device:ReturnType<typeof haplyDevice<F>>;readonly events:ReturnType<typeof haplyEventsDevice>};
/** Pure construction only. Pass every returned option intact to the existing service/demo worker.
 * HTTP requires no optional backend;explicit socket hosting selects the existing WebSocket backend.
 * Native .api,arbitrary writers,fetch factories,callbacks and executable modules never cross this registry.
 * Cleanup budget exceeds the native socket-close limit;uncertain receipts remain visible to supervision.
 */
export function haplyServerModule<const F extends HaplyFamily>(input:HaplyServerConfiguration<F>):Readonly<{moduleUrl:URL;resourceKeys:Readonly<Partial<Record<'device'|'events',string>>>;cleanupTimeoutMs:number;timeoutMs:number}>;
export const createDevices:HealthServerFactory;
