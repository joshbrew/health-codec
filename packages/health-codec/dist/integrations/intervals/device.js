// src/integrations/intervals/device.ts
import { defineHealthDevice } from "../../api/index.js";
import { configured, reading } from "../../api/configured.js";
function intervalsDevice(client) {
  return defineHealthDevice({
    ...configured("intervals", client),
    getSleep: (query = {}) => reading(client.wellness.list(query)),
    getHeartRate: (query = {}) => reading(client.wellness.list(query)),
    getHrv: (query = {}) => reading(client.wellness.list(query)),
    getActivity: (query) => reading(client.activities.list(query)),
    getProfile: () => reading(client.athlete.get())
  });
}
export {
  intervalsDevice
};
