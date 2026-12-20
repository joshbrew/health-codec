import { type HealthStoreDefinition, type HealthStoreProviderClient } from '../../api/health-store-profile.js';
import type { HealthProvider } from '../../local/health/types.js';
import type { XiaomiHealthMetric, XiaomiHealthOptions, XiaomiHealthProfile, XiaomiHealthRecords } from './types.js';
/** Publisher-scoped Xiaomi/Redmi phone history. Configure only observed native record mappings.
 * Generated getters preserve canonical typed pages, provenance, units, clocks and cursors; full native tools stay on .api.
 * Setup checks native availability/access and prompts only on request. No records, cloud login, polling, BLE or backend start implicitly.
 */
export declare function xiaomiHealthDevice<const P extends HealthProvider, const R extends XiaomiHealthRecords<P>>(input: XiaomiHealthOptions<P, R>): HealthStoreDefinition<HealthStoreProviderClient<P>, XiaomiHealthMetric<R>, R, XiaomiHealthProfile<P, R>>;
