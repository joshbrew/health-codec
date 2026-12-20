// src/integrations/whoop/device.ts
import { defineHealthDevice } from "../../api/index.js";
import { configured, reading } from "../../api/configured.js";
function whoopDevice(client) {
  return defineHealthDevice({
    ...configured("whoop", client),
    getSleep: (query = {}) => reading(client.list("sleep", query)),
    getActivity: (query = {}) => reading(client.list("workouts", query)),
    getHeartRate: (query = {}) => reading(client.list("recoveries", query)),
    getHrv: (query = {}) => reading(client.list("recoveries", query)),
    getProfile: () => reading(client.profile()),
    getWeight: () => reading(client.bodyMeasurements())
  });
}
export {
  whoopDevice
};
