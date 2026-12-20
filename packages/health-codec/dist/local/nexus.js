// src/integrations/nexus/device.ts
import {
  edfDevice
} from "../files/edf-device.js";
function nexusEdfDevice(mapping, options) {
  return edfDevice(mapping, {
    ...options,
    format: "edf",
    id: "nexus:biotrace-edf"
  });
}

// src/local/nexus.ts
import {
  edfEvents,
  edfWaveform
} from "../files/edf-device.js";
export {
  edfEvents,
  edfWaveform,
  nexusEdfDevice
};
