import { defineHealthDevice } from '../../api/index.js';
import type { createDexcomDataClient, DexcomWindow } from './cloud/dexcom.js';
import { configured, reading } from '../../api/configured.js';

/** Dexcom EGVs preserve device/display clocks, units, trend and out-of-range status. Values are not converted or used as treatment advice. */
export function dexcomDevice(client: ReturnType<typeof createDexcomDataClient>) {
  return defineHealthDevice({
    ...configured('dexcom', client),
    getGlucose: (window: DexcomWindow) => reading(client.egvs(window)),
    getEvents: (window: DexcomWindow) => reading(client.events(window)),
    getDevices: () => reading(client.devices()),
  });
}
