// src/index.ts
import { registerPlugin } from "@capacitor/core";
function createCapacitorHealthBridge() {
  return registerPlugin("HealthCodecHealth", { web: () => import("./web.js").then((m) => new m.HealthCodecHealthWeb()) });
}
export {
  createCapacitorHealthBridge
};
