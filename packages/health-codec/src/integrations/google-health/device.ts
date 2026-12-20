import { defineHealthDevice } from '../../api/index.js';
import type { createGoogleHealthDataClient, GoogleHealthQuery } from './cloud/google-health.js';
import { configured, reading } from '../../api/configured.js';

/** Google Health data points. list/reconcile/rollup and all native type-specific models remain available on specific. */
export function googleHealthDevice(client: ReturnType<typeof createGoogleHealthDataClient>) {
  return defineHealthDevice({
    ...configured('google-health', client),
    getSleep: (query: GoogleHealthQuery = {}) => reading(client.list('sleep', query)),
    getHeartRate: (query: GoogleHealthQuery = {}) => reading(client.list('heart-rate', query)),
    getHrv: (query: GoogleHealthQuery = {}) => reading(client.list('heart-rate-variability', query)),
    getSteps: (query: GoogleHealthQuery = {}) => reading(client.list('steps', query)),
    getActivity: (query: GoogleHealthQuery = {}) => reading(client.list('exercise', query)),
    getGlucose: (query: GoogleHealthQuery = {}) => reading(client.list('blood-glucose', query)),
    getWeight: (query: GoogleHealthQuery = {}) => reading(client.list('weight', query)),
    getNutrition: (query: GoogleHealthQuery = {}) => reading(client.list('nutrition-log', query)),
    getHydration: (query: GoogleHealthQuery = {}) => reading(client.list('hydration-log', query)),
    getProfile: () => reading(client.profile()),
    getDevices: () => reading(client.devices.list()),
  });
}
