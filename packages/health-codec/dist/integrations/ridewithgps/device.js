// src/integrations/ridewithgps/device.ts
import { defineHealthDevice } from "../../api/index.js";
import { configured, reading } from "../../api/configured.js";
function rideWithGpsDevice(client) {
  return defineHealthDevice({
    ...configured("ridewithgps", client),
    getActivity: (query = {}) => reading(client.trips.list(query)),
    getEvents: (query = {}) => reading(client.events.list(query)),
    getProfile: () => reading(client.user())
  });
}
export {
  rideWithGpsDevice
};
