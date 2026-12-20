import { viatomOxyA5Device } from "health-codec/local/viatom/oxy-models";
import { oxyA5Peer } from "../../../health-codec/tests/fixtures/viatom-oxy-a5.mjs";
export function createDevices() {
  const p = oxyA5Peer({ model: "O2R WAVE" });
  return {
    ring: {
      device: viatomOxyA5Device(
        { ppg: "raw-optical", heartRate: true, profile: true, events: true },
        p.options,
      ),
      setup: {},
    },
  };
}
