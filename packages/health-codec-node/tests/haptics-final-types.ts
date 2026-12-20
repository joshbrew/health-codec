import{hapticsOwnership}from'health-codec/local/haptics-lifecycle';import type{HealthService}from'health-codec-node/server';
const ownership=hapticsOwnership(),leases:number=ownership.unreleasedLeases;
// @ts-expect-error ownership telemetry is immutable and cannot acknowledge a native close
ownership.unreleasedLeases=0;
declare const service:HealthService;const count:number=service.stats().quarantinedResources;
// @ts-expect-error quarantines have no timer-based reset or network-selectable bypass
service.clearQuarantine('device');
void[leases,count];
