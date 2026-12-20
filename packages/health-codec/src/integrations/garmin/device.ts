import { defineHealthDevice } from '../../api/index.js';
import type { createGarminPersonalClient, GarminQuery } from './cloud/garmin-personal.js';
import { configured, reading } from '../../api/configured.js';

/** Garmin Personal documented reads. Native day labels and raw value arrays remain untouched; no business feed entitlement is inferred. */
export function garminPersonalDevice(client: ReturnType<typeof createGarminPersonalClient>) {
  return defineHealthDevice({
    ...configured('garmin-personal', client),
    getSleep: (query: { readonly date: string }) => reading(client.read('sleep', {}, query)),
    getHeartRate: (query: { readonly date: string }) => reading(client.read('heart-rate', {}, query)),
    getHrv: (query: { readonly calendarDate: string }) => reading(client.read('hrv', query)),
    getActivity: (query: GarminQuery = {}) => reading(client.read('activities', {}, query)),
    getProfile: () => reading(client.read('settings')),
    getNutrition: (query: { readonly date: string }) => reading(client.read('nutrition', query)),
  });
}
