import { createHealthConnect } from '../../local/health/client.js';
import { healthStoreDevice, healthStoreFields, healthStoreOptions, type HealthStoreDefinition } from '../../api/health-store-profile.js';
import type { OnePlusHealthOptions, OnePlusHealthRecords, OnePlusHealthMetric, OnePlusHealthProfile } from './types.js';

/** Observed OHealth history through canonical Health Connect, not direct vendor cloud/Bluetooth or watch SensorManager.
 * Only configured keys generate concrete native page/getter hints; original units, clocks, provenance and scoped cursors survive.
 * Setup checks availability/source filtering and read grants, with prompts only on explicit request. No data/poller/SDK starts implicitly.
 */
export function oneplusHealthDevice<const R extends OnePlusHealthRecords>(input: OnePlusHealthOptions<R>): HealthStoreDefinition<ReturnType<typeof createHealthConnect>, OnePlusHealthMetric<R>, R, OnePlusHealthProfile<R>> {
  const o = healthStoreOptions(input, ['records']);
  if (o.provider !== 'health-connect') throw new TypeError('OnePlus OHealth profile requires observed Android Health Connect records');
  const allowed = {
    sleep: ['sleep'], heartRate: ['heartRate', 'restingHeartRate'], steps: ['steps'], oxygenSaturation: ['bloodOxygen'],
    activity: ['exercise', 'activeEnergy', 'totalEnergy', 'distance'], weight: ['bodyMass'], bodyComposition: ['bodyFat', 'leanBodyMass'],
    respiration: ['respiratoryRate'], hrv: ['hrvRmssd'], temperature: ['bodyTemperature', 'basalBodyTemperature', 'skinTemperature'],
  };
  const records = healthStoreFields(o.records, Object.keys(allowed));
  if (!Object.keys(records).length) throw new TypeError('Select observed OHealth publisher record types');
  for (const [key, value] of Object.entries(records)) if (typeof value !== 'string' || !allowed[key as keyof typeof allowed].includes(value)) throw new TypeError('Invalid observed OHealth native record mapping');
  const { records: _records, ...storeOptions } = o, client = createHealthConnect(storeOptions);
  const metrics = Object.freeze([...new Set(Object.values(records))]) as readonly OnePlusHealthMetric<R>[], selected = Object.freeze(records) as Readonly<R>;
  const profile: OnePlusHealthProfile<R> = Object.freeze({ kind: 'shared-health-store-contract', brand: 'OnePlus / OHealth', provider: 'health-connect', originAppIds: client.originAppIds, records: selected, metrics, mapping: 'host-observed-native-types', deviceIdentity: 'publisher-only', rawSignals: false, cloudLogin: false });
  return healthStoreDevice(client, { id: 'oneplus-health-connect', metrics, defaults: metrics, routes: selected, profile });
}
