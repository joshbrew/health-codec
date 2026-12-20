import { viatomEcnDevice } from "health-codec/local/viatom/ecn";
import { ecnPeer } from "../../../health-codec/tests/fixtures/viatom-ecn.mjs";
export function createDevices() {
  const peer = ecnPeer();
  return {
    ecn: {
      device: viatomEcnDevice(
        { ecg: true, events: true, activity: true, profile: true },
        peer.options,
      ),
      setup: {},
    },
  };
}
