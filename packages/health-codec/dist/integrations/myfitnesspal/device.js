// src/integrations/myfitnesspal/device.ts
import { defineHealthDevice } from "../../api/index.js";
import { configured, reading } from "../../api/configured.js";
function myFitnessPalDevice(client) {
  return defineHealthDevice({
    ...configured("myfitnesspal", client),
    getNutrition: (query) => reading(client.diary(query)),
    getWeight: (query) => reading(client.measurements(query)),
    getHydration: (query) => reading(client.water(query)),
    getProfile: () => reading(client.user())
  });
}
export {
  myFitnessPalDevice
};
