// src/integrations/snirf/scoped-device.ts
import {
  snirfDevice,
  scopeSnirfRecording,
  validateSnirfSelection,
  SnirfError
} from "./snirf.js";
function scopedSnirfDevice(options) {
  const selection = validateSnirfSelection({
    expected: options.expected,
    ...options.subject === void 0 ? {} : { subject: options.subject }
  }), open = options.open;
  if (typeof open !== "function") throw new SnirfError("input");
  return snirfDevice({
    ...options,
    open: async (input, signal) => scopeSnirfRecording(await open(input, signal), selection)
  });
}

// src/integrations/artinis/snirf.ts
function artinisSnirfDevice(options) {
  return scopedSnirfDevice(options);
}
export {
  artinisSnirfDevice
};
