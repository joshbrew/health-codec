import { defineHealthDevice } from '../../api/index.js';
import type { createSuuntoDataClient, SuuntoWorkoutQuery } from './cloud/suunto.js';
import { configured, reading } from '../../api/configured.js';

/** Suunto bounded 24/7 samples; from/to are UTC query milliseconds. Native timestamp/entryData fields remain authoritative. */
export function suuntoDevice(client: ReturnType<typeof createSuuntoDataClient>) {
  return defineHealthDevice({
    ...configured('suunto', client),
    getSleep: (query: { readonly fromMs: number; readonly toMs: number }) =>
      reading(client.samples.sleep(query.fromMs, query.toMs)),
    getHeartRate: (query: { readonly fromMs: number; readonly toMs: number }) =>
      reading(client.samples.activity(query.fromMs, query.toMs)),
    getActivity: (query: SuuntoWorkoutQuery = {}) => reading(client.workouts.list(query)),
  });
}
