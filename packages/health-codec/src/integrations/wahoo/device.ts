import { defineHealthDevice } from '../../api/index.js';
import type { createWahooDataClient } from './cloud/wahoo.js';
import { configured, reading } from '../../api/configured.js';

/** Wahoo own-account workouts; native file hooks and plan/power-zone methods remain on specific. */
export function wahooDevice(client: ReturnType<typeof createWahooDataClient>) {
  return defineHealthDevice({
    ...configured('wahoo', client),
    getActivity: (query: Parameters<typeof client.workouts>[0] = {}) => reading(client.workouts(query)),
    getProfile: () => reading(client.user()),
  });
}
