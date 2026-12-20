// src/integrations/trainingpeaks/device.ts
import { defineHealthDevice } from "../../api/index.js";
import { configured, reading } from "../../api/configured.js";
function trainingPeaksDevice(client) {
  return defineHealthDevice({
    ...configured("trainingpeaks", client),
    getActivity: (query) => reading(client.workouts.list(query)),
    getProfile: () => reading(client.profile()),
    getNutrition: (query) => reading(client.nutrition(query))
  });
}
export {
  trainingPeaksDevice
};
