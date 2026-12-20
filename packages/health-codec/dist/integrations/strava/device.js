// src/integrations/strava/device.ts
import { defineHealthDevice } from "../../api/index.js";
import { configured, reading } from "../../api/configured.js";
function stravaDevice(client) {
  return defineHealthDevice({
    ...configured("strava", client),
    getActivity: (query = {}) => reading(client.activities(query)),
    getProfile: () => reading(client.athlete())
  });
}
export {
  stravaDevice
};
