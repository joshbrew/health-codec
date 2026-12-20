import type {ForceDimensionDeviceOptions,ForceDimensionDeviceDefinition} from 'health-codec-node/force-dimension/device';
import type {ForceDimensionMonitorRead,ForceDimensionDefaultReads} from 'health-codec-node/force-dimension';
import type {HealthServerFactory} from 'health-codec-node/server';
type LocalOnly='signal'|'onObservation';
export interface ForceDimensionServerConfiguration<Ops extends readonly ForceDimensionMonitorRead[]=ForceDimensionDefaultReads> {
 /** Trusted host-only JSON configuration. Absolute interpreter/SDK/custom bridge
  * paths are never accepted from a remote setup request. No runtime callback,
  * signal,factory,module loader or actuator mode can be selected here. */
 readonly device:Omit<ForceDimensionDeviceOptions<Ops>,LocalOnly>&{readonly [K in LocalOnly]?:never};
 /** 1..64 unique exact authenticated subject+target pairs. Matching a serial does
  * not identify a patient/owner or grant sharing. Also restrict the outer service
  * grant to device IDs this principal may access. Native SDK access is exclusive. */
 readonly audience:readonly {readonly subject:string;readonly targetUserId:string}[];
}
/** Concrete remote getters/raw hints. Native .api stays local to the SDK worker. */
export type ForceDimensionServerDefinitions<Ops extends readonly ForceDimensionMonitorRead[]=ForceDimensionDefaultReads>={readonly device:ForceDimensionDeviceDefinition<Ops>};
/** Pass every returned option intact to the existing health service/demo worker.
 * The mandatory derived serial key reserves the selected device across sessions
 * in this service;unacknowledged stop/close retains quarantine after worker exit.
 * It is not an OS/distributed lock or proof of physical stop. HTTP needs no
 * optional backend;socket hosting explicitly selects the existing ws backend.
 */
export function forceDimensionServerModule<const Ops extends readonly ForceDimensionMonitorRead[]=ForceDimensionDefaultReads>(input:ForceDimensionServerConfiguration<Ops>):Readonly<{moduleUrl:URL;resourceKeys:Readonly<{device:string}>;cleanupTimeoutMs:number;timeoutMs:number}>;
export const createDevices:HealthServerFactory;
