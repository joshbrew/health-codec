// src/integrations/wahoo/device.ts
import { defineHealthDevice } from "../../api/index.js";
import { configured, reading } from "../../api/configured.js";
function wahooDevice(client) {
  return defineHealthDevice({
    ...configured("wahoo", client),
    getActivity: (query = {}) => reading(client.workouts(query)),
    getProfile: () => reading(client.user())
  });
}
export {
  wahooDevice
};
