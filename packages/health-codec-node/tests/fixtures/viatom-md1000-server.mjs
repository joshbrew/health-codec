import { viatomMd1000Device } from "health-codec/local/viatom/md1000";
import { md1000Peer } from "../../../health-codec/tests/fixtures/viatom-md1000.mjs";
export function createDevices() {
  const p = md1000Peer();
  p.state.onWrite = async (bytes) => {
    if (bytes[1] === 253) {
      p.emit(123, 234, 42);
      p.emit(0, 255, 255);
    }
  };
  return {
    meter: {
      device: viatomMd1000Device(
        { heartRate: true, events: true, profile: true },
        { ...p.options, startup: "realtime" },
      ),
      setup: {},
    },
  };
}
