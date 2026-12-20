import { defineHealthDevice } from '../../api/index.js';
import type { createStravaClient, StravaActivitiesOptions } from './cloud/strava.js';
import { configured, reading } from '../../api/configured.js';

/** Strava transient own-athlete reads retain its existing no-persistence and ownership boundaries. */
export function stravaDevice(client: ReturnType<typeof createStravaClient>) {
  return defineHealthDevice({
    ...configured('strava', client),
    getActivity: (query: StravaActivitiesOptions = {}) => reading(client.activities(query)),
    getProfile: () => reading(client.athlete()),
  });
}
