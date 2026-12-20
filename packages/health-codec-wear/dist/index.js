// src/index.ts
import { registerPlugin } from "@capacitor/core";
function createCapacitorWearBridge() {
  const native = registerPlugin("HealthCodecWear");
  return { nodes: () => native.nodes(), exchange: ({ nodeId, request }) => native.exchange({ nodeId, request }) };
}
export {
  createCapacitorWearBridge
};
