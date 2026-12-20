import { type HealthStoreDefinition, type HealthStoreProviderClient } from '../../api/health-store-profile.js';
import type { HealthProvider } from '../../local/health/types.js';
import type { OppoHealthOptions, OppoHealthRecords, OppoHealthMetric, OppoHealthProfile } from './types.js';
/** Observed OPPO/OHealth/HeyTap Health phone history. Explicit publisher/native-kind selection controls concrete getters.
 * Canonical native pages,clocks,units,source provenance and cursor/permission/cancellation rules survive;full native tools stay on .api.
 * Model/region/app pairing and read/write direction are separate from native store observation. No data,account,SDK,poller or radio starts implicitly.
 */
export declare function oppoHealthDevice<const P extends HealthProvider, const R extends OppoHealthRecords<P>>(input: OppoHealthOptions<P, R>): HealthStoreDefinition<HealthStoreProviderClient<P>, OppoHealthMetric<R>, R, OppoHealthProfile<P, R>>;
