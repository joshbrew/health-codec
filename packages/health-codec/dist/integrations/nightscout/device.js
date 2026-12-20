// src/integrations/nightscout/device.ts
import { defineHealthDevice } from "../../api/index.js";
import { configured, reading } from "../../api/configured.js";
function nightscoutDevice(client) {
  return defineHealthDevice({
    ...configured("nightscout", client),
    getGlucose: (query = {}) => reading(client.search("entries", query)),
    getEvents: (query = {}) => reading(client.search("treatments", query)),
    getProfile: (query = {}) => reading(client.search("profile", query)),
    getDevices: (query = {}) => reading(client.search("devicestatus", query))
  });
}
export {
  nightscoutDevice
};
