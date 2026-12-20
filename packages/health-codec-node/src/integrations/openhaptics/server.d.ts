import type {OpenHapticsDeviceOptions,OpenHapticsDeviceDefinition} from 'health-codec-node/openhaptics/device';
import type {OpenHapticsMonitorRead,OpenHapticsDefaultReads} from 'health-codec-node/openhaptics';
import type {HealthServerFactory} from 'health-codec-node/server';
type LocalOnly='signal'|'onObservation';
export interface OpenHapticsServerConfiguration<R extends readonly OpenHapticsMonitorRead[]=OpenHapticsDefaultReads>{
 /** Trusted host-only canonical-wire data. Keep serial bytes as Uint8Array;
  * no callback,signal,module loader or SDK setter can be configured remotely. */
 readonly device:Omit<OpenHapticsDeviceOptions<R>,LocalOnly>&{readonly [K in LocalOnly]?:never};
 /**1..64 unique exact authenticated subject+target pairs. Also limit the outer
  * service grant to permitted device IDs. A serial is not patient attribution,
  * sharing permission or consent;your application supplies those relationships. */
 readonly audience:readonly {readonly subject:string;readonly targetUserId:string}[];
}
/** Exact selected metric/native receipt hints on browser/Node remote handles;
 * the native .api remains available only inside the local SDK worker. */
export type OpenHapticsServerDefinitions<R extends readonly OpenHapticsMonitorRead[]=OpenHapticsDefaultReads>={readonly device:OpenHapticsDeviceDefinition<R>};
/** Pass all returned fields intact to the existing service/demo worker. The
 * mandatory SHA256(serial bytes) resource key excludes competing sessions in
 * this service,including path/configuration aliases. Failed native force-off /
 * device-disable / process cleanup retains quarantine after process death.
 * This is not an OS/distributed lock or physical acceptance. HTTP needs no
 * optional backend;sockets explicitly select the existing optional ws backend. */
export function openHapticsServerModule<const R extends readonly OpenHapticsMonitorRead[]=OpenHapticsDefaultReads>(input:OpenHapticsServerConfiguration<R>):Readonly<{moduleUrl:URL;resourceKeys:Readonly<{device:string}>;cleanupTimeoutMs:number;timeoutMs:number}>;
export const createDevices:HealthServerFactory;
