import { viatomFe60Device } from "health-codec/local/viatom/oxy-fe60";
import { fe60Peer } from "../../../health-codec/tests/fixtures/viatom-oxy-fe60.mjs";
import { rawPpgPayload } from "../../../health-codec/tests/fixtures/viatom-raw-ppg.mjs";
export function createDevices() {
  const p = fe60Peer({
    model: "O2R WAVE",
    respond: ({ command }) => (command === 28 ? rawPpgPayload() : undefined),
  });
  return {
    ring: {
      device: viatomFe60Device(
        { ppg: "raw-optical", heartRate: true, profile: true },
        p.options,
      ),
      setup: {},
    },
  };
}
