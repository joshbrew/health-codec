import { callbackDevice, type LocalCallbacks, type LocalRoute } from './callback.js';
import type { LocalBufferOptions } from './local.js';
import { metricKeys, type WithoutCallbacks } from './local-utils.js';
import type { HealthMetric } from './types.js';

import { connectStandardBle } from '../local/standard/client.js';
import type {
  StandardBleOptions,
  StandardBleConnection,
  StandardBleReading,
  StandardBleProfile,
} from '../local/standard/index.js';

export type StandardBleSetup = Omit<WithoutCallbacks<StandardBleOptions>, 'profiles'>;
type ReadingFor<P> =
  P extends StandardBleProfile<infer V>
    ? Omit<StandardBleReading, 'measurement'> & { readonly measurement: V }
    : never;
/** Register exact standard profiles under their host-selected metric labels. Native optional flags/units/status and mandatory feature reads remain intact.
 * Setup starts passive notifications. A normal getter/stream return leaves the connection alive; disconnect stops notifications.
 */
export function standardBleDevice<const Mapping extends Partial<Record<HealthMetric, StandardBleProfile>>>(
  mapping: Mapping,
  bounds: LocalBufferOptions = {},
) {
  const keys = metricKeys(mapping),
    profiles = keys.map((key) => mapping[key]!);
  if (
    profiles.some((p) => !p || typeof p.decode !== 'function') ||
    new Set(profiles.map((p) => p.id)).size !== profiles.length
  )
    throw new TypeError('Declare unique standard BLE profiles');
  const routes = Object.fromEntries(
    keys.map((metric, index) => [
      metric,
      {
        select: (reading: StandardBleReading) =>
          reading.profileId === profiles[index]!.id ? reading : undefined,
      },
    ]),
  ) as {
    [K in keyof Mapping]: LocalRoute<StandardBleConnection, StandardBleReading> & {
      select: (reading: StandardBleReading) => ReadingFor<Mapping[K]> | undefined;
    };
  };
  return callbackDevice({
    id: 'standard-ble',
    transport: 'bluetooth',
    ...bounds,
    connect: (input: StandardBleSetup, events: LocalCallbacks<StandardBleReading>, signal: AbortSignal) =>
      connectStandardBle({
        ...input,
        profiles,
        signal,
        onMeasurement: events.push,
        onError: events.fail,
        onDisconnect: () => events.fail(),
      }),
    // Existing standard measurements are fixed bounded scalar structures (no retained waveform buffers).
    retainedBytes: () => 4096,
    routes,
  });
}
