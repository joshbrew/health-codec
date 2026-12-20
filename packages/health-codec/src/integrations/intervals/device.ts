import { defineHealthDevice } from '../../api/index.js';
import type { createIntervalsDataClient } from './cloud/intervals.js';
import { configured, reading } from '../../api/configured.js';

/** Intervals wellness is a source summary containing sleep/HRV/weight metrics; the entire native record remains available for each alias. */
export function intervalsDevice(client: ReturnType<typeof createIntervalsDataClient>) {
  return defineHealthDevice({
    ...configured('intervals', client),
    getSleep: (query: Parameters<typeof client.wellness.list>[0] = {}) =>
      reading(client.wellness.list(query)),
    getHeartRate: (query: Parameters<typeof client.wellness.list>[0] = {}) =>
      reading(client.wellness.list(query)),
    getHrv: (query: Parameters<typeof client.wellness.list>[0] = {}) => reading(client.wellness.list(query)),
    getActivity: (query: Parameters<typeof client.activities.list>[0]) =>
      reading(client.activities.list(query)),
    getProfile: () => reading(client.athlete.get()),
  });
}
