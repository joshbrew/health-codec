// src/integrations/biostrap/device.ts
import { defineHealthDevice } from "../../api/index.js";
import { configured, reading } from "../../api/configured.js";
function biostrapDevice(client) {
  return defineHealthDevice({
    ...configured("biostrap", client),
    getSleep: (query) => reading(client.sleep.sessions(query.date)),
    getHeartRate: (query) => reading(client.biometrics(query.lastTimestamp, query.limit)),
    getHrv: (query) => reading(client.biometrics(query.lastTimestamp, query.limit)),
    getActivity: (query) => reading(client.activities(query.lastTimestamp, query.limit)),
    getDevices: () => reading(client.devices())
  });
}
export {
  biostrapDevice
};
