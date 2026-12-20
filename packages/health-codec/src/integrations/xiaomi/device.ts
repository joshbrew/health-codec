import { createHealthConnect, createHealthKit } from '../../local/health/client.js';
import { healthStoreDevice, healthStoreFields, healthStoreOptions, type HealthStoreDefinition, type HealthStoreProviderClient } from '../../api/health-store-profile.js';
import type { HealthProvider } from '../../local/health/types.js';
import type { XiaomiHealthMetric, XiaomiHealthOptions, XiaomiHealthProfile, XiaomiHealthRecords } from './types.js';

/** Publisher-scoped Xiaomi/Redmi phone history. Configure only observed native record mappings.
 * Generated getters preserve canonical typed pages, provenance, units, clocks and cursors; full native tools stay on .api.
 * Setup checks native availability/access and prompts only on request. No records, cloud login, polling, BLE or backend start implicitly.
 */
export function xiaomiHealthDevice<const P extends HealthProvider, const R extends XiaomiHealthRecords<P>>(
  input: XiaomiHealthOptions<P, R>,
): HealthStoreDefinition<HealthStoreProviderClient<P>, XiaomiHealthMetric<R>, R, XiaomiHealthProfile<P, R>> {
  const o = healthStoreOptions(input, ['records']);
  const allowed = {
    sleep: ['sleep'], heartRate: ['heartRate', 'restingHeartRate'], steps: ['steps'],
    oxygenSaturation: ['bloodOxygen'], activity: ['exercise', 'activeEnergy', 'distance', ...(o.provider === 'health-connect' ? ['totalEnergy'] : [])],
    weight: ['bodyMass'], bodyComposition: ['bodyFat', 'leanBodyMass'], respiration: ['respiratoryRate'],
    hrv: [o.provider === 'healthkit' ? 'hrvSdnn' : 'hrvRmssd'],
    temperature: ['bodyTemperature', 'basalBodyTemperature', ...(o.provider === 'health-connect' ? ['skinTemperature'] : [])],
  };
  const records = healthStoreFields(o.records, Object.keys(allowed));
  if (!Object.keys(records).length) throw new TypeError('Select observed Xiaomi publisher record types');
  for (const [key, value] of Object.entries(records)) {
    if (typeof value !== 'string' || !allowed[key as keyof typeof allowed].includes(value)) throw new TypeError('Invalid observed native record mapping');
  }
  const { records: _records, ...storeOptions } = o;
  const client = o.provider === 'healthkit' ? createHealthKit(storeOptions) : createHealthConnect(storeOptions);
  const metrics = Object.freeze([...new Set(Object.values(records))]) as readonly XiaomiHealthMetric<R>[];
  const selected = Object.freeze(records) as Readonly<R>;
  const profile: XiaomiHealthProfile<P, R> = Object.freeze({
    kind: 'shared-health-store-contract', brand: 'Xiaomi / Redmi', provider: o.provider as P,
    originAppIds: client.originAppIds, records: selected, metrics, mapping: 'host-observed-native-types',
    deviceIdentity: 'publisher-only', rawSignals: false, cloudLogin: false,
  });
  return healthStoreDevice(client as HealthStoreProviderClient<P>, {
    id: `xiaomi-${o.provider}`, metrics, defaults: metrics, routes: selected, profile,
  });
}
