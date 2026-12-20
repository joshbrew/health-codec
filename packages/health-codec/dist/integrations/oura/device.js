// src/integrations/oura/device.ts
import { defineHealthDevice } from "../../api/index.js";
import { configured, reading } from "../../api/configured.js";
function ouraDevice(client) {
  return defineHealthDevice({
    ...configured("oura", client),
    getSleep: (query = {}) => reading(client.list("sleep", query)),
    getHeartRate: (query = {}) => reading(client.list("heart-rate", query)),
    getActivity: (query = {}) => reading(client.list("daily-activity", query)),
    getOxygenSaturation: (query = {}) => reading(client.list("daily-spo2", query)),
    getProfile: () => reading(client.personalInfo()),
    getDevices: (query = {}) => reading(client.list("ring-configuration", query))
  });
}
export {
  ouraDevice
};
