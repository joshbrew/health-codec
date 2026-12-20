// src/integrations/xiaomi/heart-rate.ts
import { heartRateDevice } from "../../api/local.js";
import { healthAction } from "../../api/index.js";
var xiaomiHeartRateModels = Object.freeze([
  "smart-band-10",
  "smart-band-11",
  "smart-band-10-pro",
  "smart-band-10-pro-nfc",
  "smart-band-10-pro-ceramic",
  "watch-s4-41mm"
]);
var guidance = {
  "smart-band-10": "On Smart Band 10, open Settings > Share HR > Turn on, then select the actual broadcasting device.",
  "smart-band-11": "On Smart Band 11, open Settings > Share HR > On, then select the actual broadcasting device.",
  "smart-band-10-pro": "On Smart Band 10 Pro, open Settings > Workout settings > HR broadcast, then select the actual broadcasting device.",
  "smart-band-10-pro-nfc": "On Smart Band 10 Pro NFC, open Settings > Workout settings > HR broadcast, then select the actual broadcasting device.",
  "smart-band-10-pro-ceramic": "On Smart Band 10 Pro Ceramic Edition, open Workout > Workout settings > HR broadcast and enable it, then select the actual broadcasting device.",
  "watch-s4-41mm": "On Watch S4 41mm, enable HR broadcast in the watch settings, then select the actual broadcasting device."
};
function xiaomiHeartRateDevice(model, bounds = {}) {
  if (!xiaomiHeartRateModels.includes(model)) throw new TypeError("Select a documented Xiaomi HR broadcast model");
  const base = heartRateDevice(bounds);
  const allowed = /* @__PURE__ */ new Set(["targetUserId", "connectionId", "device", "bluetooth", "transport", "clock", "shutdownTimeoutMs", "signal", "broadcastEnabled"]);
  return Object.freeze({
    ...base,
    id: `xiaomi-heart-rate-${model}`,
    async setup(input, context) {
      if (!input || typeof input !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(input))) throw new TypeError("Use explicit Xiaomi heart-rate setup fields");
      const selected = {};
      for (const key of Reflect.ownKeys(input)) {
        const field = Object.getOwnPropertyDescriptor(input, key);
        if (typeof key !== "string" || !allowed.has(key) || !field.enumerable || !("value" in field)) throw new TypeError("Unsupported Xiaomi heart-rate setup field");
        selected[key] = field.value;
      }
      if (selected.broadcastEnabled !== void 0 && typeof selected.broadcastEnabled !== "boolean") throw new TypeError("Confirm HR broadcast with a boolean");
      if (selected.broadcastEnabled !== true) return healthAction({ kind: "bluetooth", description: guidance[model] });
      const { broadcastEnabled: _enabled, ...native } = selected;
      return base.setup(native, context);
    }
  });
}
export {
  xiaomiHeartRateDevice,
  xiaomiHeartRateModels
};
