import { defineHealthDevice } from '../../api/index.js';
import type { WhoopQuery, createWhoopDataClient } from './cloud/whoop.js';
import { configured, reading } from '../../api/configured.js';

/** WHOOP native collections. HR/HRV getters return recovery summaries (including native HRV/resting HR), not live waveform samples. */
export function whoopDevice(client: ReturnType<typeof createWhoopDataClient>) {
  return defineHealthDevice({
    ...configured('whoop', client),
    getSleep: (query: WhoopQuery = {}) => reading(client.list('sleep', query)),
    getActivity: (query: WhoopQuery = {}) => reading(client.list('workouts', query)),
    getHeartRate: (query: WhoopQuery = {}) => reading(client.list('recoveries', query)),
    getHrv: (query: WhoopQuery = {}) => reading(client.list('recoveries', query)),
    getProfile: () => reading(client.profile()),
    getWeight: () => reading(client.bodyMeasurements()),
  });
}
