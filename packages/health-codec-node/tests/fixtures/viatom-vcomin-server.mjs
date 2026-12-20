import { viatomVcominDevice } from "health-codec/local/viatom/vcomin";
import { vcominPeer } from "../../../health-codec/tests/fixtures/viatom-vcomin.mjs";
export function createDevices() {
  const p = vcominPeer(),
    subscribe = p.link.subscribe;
  p.link.subscribe = async (fn) => {
    await subscribe(fn);
    p.emit(20, 140, 99);
    p.emit(255, 0, 255);
    p.emit(0, 255, 0);
  };
  return {
    meter: {
      device: viatomVcominDevice(
        { heartRate: true, events: true, profile: true },
        p.options,
      ),
      setup: {},
    },
  };
}
