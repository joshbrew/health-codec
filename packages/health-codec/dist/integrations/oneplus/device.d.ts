import { createHealthConnect } from '../../local/health/client.js';
import { type HealthStoreDefinition } from '../../api/health-store-profile.js';
import type { OnePlusHealthOptions, OnePlusHealthRecords, OnePlusHealthMetric, OnePlusHealthProfile } from './types.js';
/** Observed OHealth history through canonical Health Connect, not direct vendor cloud/Bluetooth or watch SensorManager.
 * Only configured keys generate concrete native page/getter hints; original units, clocks, provenance and scoped cursors survive.
 * Setup checks availability/source filtering and read grants, with prompts only on explicit request. No data/poller/SDK starts implicitly.
 */
export declare function oneplusHealthDevice<const R extends OnePlusHealthRecords>(input: OnePlusHealthOptions<R>): HealthStoreDefinition<ReturnType<typeof createHealthConnect>, OnePlusHealthMetric<R>, R, OnePlusHealthProfile<R>>;
