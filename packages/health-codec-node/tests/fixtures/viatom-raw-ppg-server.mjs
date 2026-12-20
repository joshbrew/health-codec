import { viatomOxyModelDevice } from "health-codec/local/viatom/oxy-models";
import { rawPpgPeer } from "../../../health-codec/tests/fixtures/viatom-raw-ppg.mjs";
export function createDevices() {
  const p = rawPpgPeer();
  return {
    ring: {
      device: viatomOxyModelDevice(
        { ppg: "raw-optical", heartRate: true, profile: true },
        { ...p.options, waveform: false },
      ),
      setup: {},
    },
  };
}
