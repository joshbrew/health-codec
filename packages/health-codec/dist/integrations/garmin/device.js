// src/integrations/garmin/device.ts
import { defineHealthDevice } from "../../api/index.js";
import { configured, reading } from "../../api/configured.js";
function garminPersonalDevice(client) {
  return defineHealthDevice({
    ...configured("garmin-personal", client),
    getSleep: (query) => reading(client.read("sleep", {}, query)),
    getHeartRate: (query) => reading(client.read("heart-rate", {}, query)),
    getHrv: (query) => reading(client.read("hrv", query)),
    getActivity: (query = {}) => reading(client.read("activities", {}, query)),
    getProfile: () => reading(client.read("settings")),
    getNutrition: (query) => reading(client.read("nutrition", query))
  });
}
export {
  garminPersonalDevice
};
