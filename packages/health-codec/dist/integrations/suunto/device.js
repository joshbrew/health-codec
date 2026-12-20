// src/integrations/suunto/device.ts
import { defineHealthDevice } from "../../api/index.js";
import { configured, reading } from "../../api/configured.js";
function suuntoDevice(client) {
  return defineHealthDevice({
    ...configured("suunto", client),
    getSleep: (query) => reading(client.samples.sleep(query.fromMs, query.toMs)),
    getHeartRate: (query) => reading(client.samples.activity(query.fromMs, query.toMs)),
    getActivity: (query = {}) => reading(client.workouts.list(query))
  });
}
export {
  suuntoDevice
};
