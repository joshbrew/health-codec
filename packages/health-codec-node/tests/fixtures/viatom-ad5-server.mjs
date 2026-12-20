import { viatomAd5Device } from "health-codec/local/viatom/ad5";
import { ad5Peer } from "../../../health-codec/tests/fixtures/viatom-ad5.mjs";
export function createDevices() {
  const p = ad5Peer();
  p.state.onWrite = async (bytes) => {
    if (bytes[1] === 253) {
      p.emit(123, 234, 42);
      p.emit(0, 255, 255);
    }
  };
  return {
    meter: {
      device: viatomAd5Device(
        { heartRate: true, events: true, profile: true },
        { ...p.options, startup: "realtime" },
      ),
      setup: {},
    },
  };
}
