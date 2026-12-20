import { viatomOxy2ModelDevice } from "health-codec/local/viatom/oxy2-models";
import { oxy2ModelPeer } from "../../../health-codec/tests/fixtures/viatom-oxy2-models.mjs";
import { rawPpgPayload } from "../../../health-codec/tests/fixtures/viatom-raw-ppg.mjs";
export function createDevices() {
  const p = oxy2ModelPeer({
    model: "O2RMed S",
    respond: ({ command }) => (command === 5 ? rawPpgPayload() : undefined),
  });
  return {
    ring: {
      device: viatomOxy2ModelDevice(
        { ppg: "raw-optical", heartRate: true, profile: true },
        p.options,
      ),
      setup: {},
    },
  };
}
