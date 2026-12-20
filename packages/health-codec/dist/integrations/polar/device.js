// src/integrations/polar/device.ts
import { defineHealthDevice } from "../../api/index.js";
import { configured, reading } from "../../api/configured.js";
function polarAccessLinkDevice(client) {
  return defineHealthDevice({
    ...configured("polar-accesslink", client),
    getSleep: () => reading(client.sleep()),
    getHeartRate: (range) => reading(client.continuousHeartRate(range)),
    getActivity: (query = {}) => reading(client.exercises(query)),
    getSteps: (range = {}) => reading(client.activitySamples(range)),
    getEcg: (range) => reading(client.ecg(range)),
    getTemperature: (range) => reading(client.bodyTemperature(range)),
    getOxygenSaturation: (range) => reading(client.spo2(range)),
    getProfile: () => reading(client.user())
  });
}
export {
  polarAccessLinkDevice
};
