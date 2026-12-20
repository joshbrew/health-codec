import type { HaptxRosBackendOptions, createHaptxRosHost } from 'health-codec-node/haptx';
import type { HaptxRosBinding, HaptxRosDeviceOptions, haptxRosDevice } from 'health-codec/local/haptx';
import type { HealthServerFactory } from 'health-codec-node/server';
export interface HaptxRosServerConfiguration<B extends readonly HaptxRosBinding[] = readonly HaptxRosBinding[]> {
  /** Trusted host only;explicit domain is required for deterministic in-service resource exclusion. */
  readonly host: HaptxRosBackendOptions & { readonly domainId: number };
  readonly sourceId: string;
  readonly bindings: B;
  readonly device?: Pick<HaptxRosDeviceOptions<ReturnType<typeof createHaptxRosHost>, B>, 'decode' | 'maxBufferedReadings' | 'maxBufferedBytes' | 'closeTimeoutMs'>;
}
/** Remote schema retains selected messages and middleware types;native .api stays local. */
export type HaptxRosServerDefinitions<B extends readonly HaptxRosBinding[] = readonly HaptxRosBinding[]> = {
  glove: ReturnType<typeof haptxRosDevice<ReturnType<typeof createHaptxRosHost>, B>>;
};
/** Inert module/resource/budget snapshot. Pass intact to one service;quarantine is scoped to that service instance. */
export function haptxRosServerModule<const B extends readonly HaptxRosBinding[]>(config: HaptxRosServerConfiguration<B>): {
  readonly moduleUrl: URL;
  readonly resourceKeys: Readonly<{ glove: string }>;
  readonly cleanupTimeoutMs: number;
  readonly timeoutMs: number;
};
export const createDevices: HealthServerFactory;
