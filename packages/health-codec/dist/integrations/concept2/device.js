// src/integrations/concept2/device.ts
import { defineHealthDevice } from "../../api/index.js";
import { configured, reading } from "../../api/configured.js";
function concept2Device(client) {
  return defineHealthDevice({
    ...configured("concept2", client),
    getActivity: (query = {}) => reading(client.results(query)),
    getProfile: () => reading(client.user())
  });
}
export {
  concept2Device
};
