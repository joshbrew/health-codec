import type {TeslasuitProcessOptions,TeslasuitProcessHost,TeslasuitProcessStats} from 'health-codec-node/teslasuit/process';
import type {TeslasuitOwnerStats} from 'health-codec-node/teslasuit/host';
import type {TeslasuitDeviceOptions,teslasuitDevice,TeslasuitStreams} from 'health-codec/local/teslasuit';
import type {HealthServerFactory} from 'health-codec-node/server';
export interface TeslasuitServerConfiguration<S extends TeslasuitStreams=TeslasuitStreams>{
 readonly backend:TeslasuitProcessOptions;
 /** Stable SDK/device ownership domain. Reuse across overlapping aliases/subjects within one service. Separate services need OS/host supervision. */
 readonly resourceId:string;
 /** Exact subject+target admission before child creation. Live service authorize() is still checked before every egress. */
 readonly audience:readonly {readonly subject:string;readonly targetUserId:string}[];
 readonly sourceId:string;
 readonly selection:TeslasuitDeviceOptions<TeslasuitProcessHost,S>['selection'];
 readonly expectedSdkVersion:TeslasuitDeviceOptions<TeslasuitProcessHost,S>['expectedSdkVersion'];readonly streams:S;
 readonly device?:Pick<TeslasuitDeviceOptions<TeslasuitProcessHost,S>,'decode'|'maxBufferedReadings'|'maxBufferedBytes'|'closeTimeoutMs'>;
}
type Definition<S extends TeslasuitStreams>=ReturnType<typeof teslasuitDevice<TeslasuitProcessHost,S>>;
export type TeslasuitServerDefinitions<S extends TeslasuitStreams=TeslasuitStreams>={
 suit:Omit<Definition<S>,'commands'>&{readonly commands:{readonly status:(...args:Parameters<Definition<S>['commands']['status']>)=>Promise<Awaited<ReturnType<Definition<S>['commands']['status']>>&{readonly process:TeslasuitProcessStats;readonly native:TeslasuitOwnerStats|null}>}};
};
/** Inert host-pinned read-only registry for existing HTTP/socket services. Setup/read requests cannot retarget SDK/code/identity,
 * broaden sensor selection or enable output. Only reserved status is exposed as a command;native pointers/tools stay in the SDK child.
 * Pass the returned resource/cleanup options intact to createHealthService/startHealthDemoWorker.
 */
export function teslasuitServerModule<const S extends TeslasuitStreams>(config:TeslasuitServerConfiguration<S>):{
 readonly moduleUrl:URL;readonly resourceKeys:Readonly<{suit:string}>;readonly cleanupTimeoutMs:number;
};
export const createDevices:HealthServerFactory;
