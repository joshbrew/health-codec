import { defineHealthDevice } from '../../api/index.js';
import type { createMyFitnessPalDataClient } from './cloud/myfitnesspal.js';
import { configured, reading } from '../../api/configured.js';

/** Existing approved MyFitnessPal clients only. Parameters retain the exact native field-selection and pagination contract. */
export function myFitnessPalDevice(client: ReturnType<typeof createMyFitnessPalDataClient>) {
  return defineHealthDevice({
    ...configured('myfitnesspal', client),
    getNutrition: (query: Parameters<typeof client.diary>[0]) => reading(client.diary(query)),
    getWeight: (query: Parameters<typeof client.measurements>[0]) => reading(client.measurements(query)),
    getHydration: (query: Parameters<typeof client.water>[0]) => reading(client.water(query)),
    getProfile: () => reading(client.user()),
  });
}
