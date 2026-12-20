// src/integrations/google-health/device.ts
import { defineHealthDevice } from "../../api/index.js";
import { configured, reading } from "../../api/configured.js";
function googleHealthDevice(client) {
  return defineHealthDevice({
    ...configured("google-health", client),
    getSleep: (query = {}) => reading(client.list("sleep", query)),
    getHeartRate: (query = {}) => reading(client.list("heart-rate", query)),
    getHrv: (query = {}) => reading(client.list("heart-rate-variability", query)),
    getSteps: (query = {}) => reading(client.list("steps", query)),
    getActivity: (query = {}) => reading(client.list("exercise", query)),
    getGlucose: (query = {}) => reading(client.list("blood-glucose", query)),
    getWeight: (query = {}) => reading(client.list("weight", query)),
    getNutrition: (query = {}) => reading(client.list("nutrition-log", query)),
    getHydration: (query = {}) => reading(client.list("hydration-log", query)),
    getProfile: () => reading(client.profile()),
    getDevices: () => reading(client.devices.list())
  });
}
export {
  googleHealthDevice
};
