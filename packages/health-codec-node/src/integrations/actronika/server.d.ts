import type {ActronikaDeviceOptions,ActronikaHost,actronikaDevice} from 'health-codec/local/actronika';
import type {HealthServerFactory} from 'health-codec-node/server';
export interface ActronikaServerConfiguration {
  /** Trusted absolute file URL exporting createActronikaHost(context). Never accepted from a remote request.
   * The provider constructs an inert host;SDK/FFI/native acquisition belongs in its explicit open workflow.
   */
  readonly providerModule:string;
  /** Stable host-owned SDK/device resource key. Reuse it across overlapping provider aliases/subjects within one service. */
  readonly resourceId:string;
  readonly sourceId:string;
  readonly selection:ActronikaDeviceOptions<ActronikaHost>['selection'];
  readonly device?:Pick<ActronikaDeviceOptions<ActronikaHost>,'decode'|'maxBufferedReadings'|'maxBufferedBytes'|'closeTimeoutMs'>;
  /** Omit to disable SDK-global log acquisition/forwarding. Every audience needs explicit subject AND target-user authorization.
   * Enabling this permits the SDK-wide log stream,not just logs originating at this vest. Remove device access in the service's
   * live authorize callback to revoke a session;the service rechecks authorization before egress. No log history is cached.
   */
  readonly sdkGlobalLogAudience?:readonly {readonly subject:string;readonly targetUserId:string}[];
}
/** Native tools stay local. Concrete provider profile/event/receipt hints can be supplied as H by a type-only remote schema. */
export type ActronikaServerDefinitions<H extends ActronikaHost=ActronikaHost,L extends boolean=false>={
  vest:ReturnType<typeof actronikaDevice<H,L>>;
};
/** Pin setup,SDK-wide log audience,read-only status allowlist,resource key and cleanup budget. Pass the result intact to the service. */
export function actronikaServerModule(config:ActronikaServerConfiguration):{
  readonly moduleUrl:URL;
  readonly resourceKeys:Readonly<{vest:string}>;
  readonly cleanupTimeoutMs:number;
};
export const createDevices:HealthServerFactory;
