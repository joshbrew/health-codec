import { defineHealthDevice } from '../../api/index.js';
import type {
  createPolarAccessLinkClient,
  PolarDateRange,
  PolarExerciseOptions,
} from './cloud/polar-accesslink.js';
import { configured, reading } from '../../api/configured.js';

/** Polar cloud history. Biosensing ECG/SpO2 require supported hardware and upstream access; no streaming or PPG is implied. */
export function polarAccessLinkDevice(client: ReturnType<typeof createPolarAccessLinkClient>) {
  return defineHealthDevice({
    ...configured('polar-accesslink', client),
    getSleep: () => reading(client.sleep()),
    getHeartRate: (range: PolarDateRange) => reading(client.continuousHeartRate(range)),
    getActivity: (query: PolarExerciseOptions = {}) => reading(client.exercises(query)),
    getSteps: (range: PolarDateRange = {}) => reading(client.activitySamples(range)),
    getEcg: (range?: PolarDateRange) => reading(client.ecg(range)),
    getTemperature: (range?: PolarDateRange) => reading(client.bodyTemperature(range)),
    getOxygenSaturation: (range?: PolarDateRange) => reading(client.spo2(range)),
    getProfile: () => reading(client.user()),
  });
}
