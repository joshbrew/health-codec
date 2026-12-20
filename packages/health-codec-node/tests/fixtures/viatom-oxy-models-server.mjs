import { viatomOxyModelDevice } from "health-codec/local/viatom/oxy-models";
import { oxyModelPeer } from "../../../health-codec/tests/fixtures/viatom-oxy-models.mjs";
export function createDevices() {
  const p = oxyModelPeer({ model: "O2NCI" });
  return {
    ring: {
      device: viatomOxyModelDevice(
        { oxygenSaturation: true, heartRate: true, ppg: true, profile: true },
        p.options,
      ),
      setup: {},
    },
  };
}
