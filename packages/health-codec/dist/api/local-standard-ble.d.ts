import { type LocalRoute } from './callback.js';
import type { LocalBufferOptions } from './local.js';
import { type WithoutCallbacks } from './local-utils.js';
import type { HealthMetric } from './types.js';
import type { StandardBleOptions, StandardBleConnection, StandardBleReading, StandardBleProfile } from '../local/standard/index.js';
export type StandardBleSetup = Omit<WithoutCallbacks<StandardBleOptions>, 'profiles'>;
type ReadingFor<P> = P extends StandardBleProfile<infer V> ? Omit<StandardBleReading, 'measurement'> & {
    readonly measurement: V;
} : never;
/** Register exact standard profiles under their host-selected metric labels. Native optional flags/units/status and mandatory feature reads remain intact.
 * Setup starts passive notifications. A normal getter/stream return leaves the connection alive; disconnect stops notifications.
 */
export declare function standardBleDevice<const Mapping extends Partial<Record<HealthMetric, StandardBleProfile>>>(mapping: Mapping, bounds?: LocalBufferOptions): import("./callback.js").CallbackDeviceDefinition<StandardBleSetup, StandardBleConnection, StandardBleReading, { [K in keyof Mapping]: LocalRoute<StandardBleConnection, StandardBleReading> & {
    select: (reading: StandardBleReading) => ReadingFor<Mapping[K]> | undefined;
}; }>;
export {};
