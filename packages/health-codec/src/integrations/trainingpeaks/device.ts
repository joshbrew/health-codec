import { defineHealthDevice } from '../../api/index.js';
import type { createTrainingPeaksDataClient } from './cloud/trainingpeaks.js';
import { configured, reading } from '../../api/configured.js';

/** TrainingPeaks selected-athlete session; coach roster/host authorization and Premium restrictions remain enforced by the native client. */
export function trainingPeaksDevice(client: ReturnType<typeof createTrainingPeaksDataClient>) {
  return defineHealthDevice({
    ...configured('trainingpeaks', client),
    getActivity: (query: Parameters<typeof client.workouts.list>[0]) => reading(client.workouts.list(query)),
    getProfile: () => reading(client.profile()),
    getNutrition: (query: Parameters<typeof client.nutrition>[0]) => reading(client.nutrition(query)),
  });
}
