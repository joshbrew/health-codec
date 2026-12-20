import type { UltraleapHapticsDeviceDefinition, UltraleapHapticsDeviceOptions } from 'health-codec-node/ultraleap-haptics/device';
import type { HealthServerFactory } from 'health-codec-node/server';

export interface UltraleapHapticsServerConfiguration {
  /** Host-only SDK paths, device or mock identity and lifecycle limits. Remote reads preserve SDK history. */
  readonly device: Omit<UltraleapHapticsDeviceOptions, 'historyMode' | 'signal' | 'onObservation'> & {
    readonly historyMode: 'peek';
    readonly signal?: never;
    readonly onObservation?: never;
  };
  /** Stable host resource identity. Use the same ID for all aliases of one physical device within a service. */
  readonly resourceId: string;
  /** 1–64 unique pairs, matched against the authenticated subject and target. The service must also grant the device. */
  readonly audience: readonly { readonly subject: string; readonly targetUserId: string }[];
}

/** Type parameter for the core remote client. Activity, profile, streams and status retain concrete SDK result types. */
export type UltraleapHapticsServerDefinitions = {
  readonly device: UltraleapHapticsDeviceDefinition;
};

/** Inert registry for the shared authenticated HTTP/socket service. The service reserves its mandatory resource key until confirmed cleanup. */
export function ultraleapHapticsServerModule(input: UltraleapHapticsServerConfiguration): Readonly<{
  moduleUrl: URL;
  resourceKeys: Readonly<{ device: string }>;
  cleanupTimeoutMs: number;
  timeoutMs: number;
}>;

export const createDevices: HealthServerFactory;
