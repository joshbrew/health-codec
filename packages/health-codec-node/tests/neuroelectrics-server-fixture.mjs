import {
  neuroelectricsDevice,
  readNeuroelectricsInfo,
} from "health-codec/local/neuroelectrics";
import {
  infoText,
  easyText,
  layout,
} from "./fixtures/neuroelectrics-source.mjs";
/** Original recording in the existing acquisition module worker. No native backend or filesystem path received from clients. */
export function createDevices() {
  return {
    board: {
      device: neuroelectricsDevice(
        { ...layout, info: readNeuroelectricsInfo(infoText) },
        { open: () => easyText, read: { batchSamples: 2 } },
      ),
      setup: {},
    },
  };
}
