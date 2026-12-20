import { viatomEcnStreamDevice } from "health-codec/local/viatom/ecn";
import {
  ecnStreamPeer,
  ecnLive,
  ecnState,
} from "../../../health-codec/tests/fixtures/viatom-ecn.mjs";
export function createDevices() {
  const peer = ecnStreamPeer({
    respond: (q) => {
      if (q.command === 3) return ecnState().slice(0, 4);
      if (q.command === 1) {
        peer.push(6, ecnLive());
        peer.push(8, ecnLive(0, 0));
        return new Uint8Array();
      }
    },
  });
  return {
    ecn: {
      device: viatomEcnStreamDevice(
        { ecg: true, activity: true, events: true, profile: true },
        { ...peer.options, startup: { realtime: true } },
      ),
      setup: {},
    },
  };
}
