// src/integrations/dexcom/device.ts
import { defineHealthDevice } from "../../api/index.js";
import { configured, reading } from "../../api/configured.js";
function dexcomDevice(client) {
  return defineHealthDevice({
    ...configured("dexcom", client),
    getGlucose: (window) => reading(client.egvs(window)),
    getEvents: (window) => reading(client.events(window)),
    getDevices: () => reading(client.devices())
  });
}
export {
  dexcomDevice
};
