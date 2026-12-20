import { viatomPoctorDevice } from "health-codec/local/viatom/poctor";
import { poctorPeer } from "../../../health-codec/tests/fixtures/viatom-poctor.mjs";
export function createDevices() {
  const p = poctorPeer(),
    subscribe = p.link.subscribe;
  p.link.subscribe = async (fn) => {
    await subscribe(fn);
    p.emit(0, 123);
    p.emit(1, 456);
    p.emit(3, 234);
    p.emitRaw(new TextEncoder().encode("0,0\r\n"));
    p.emitRaw(Uint8Array.of(255, 44, 48, 13, 10));
  };
  return {
    meter: {
      device: viatomPoctorDevice(
        { glucose: true, events: true, profile: true },
        p.options,
      ),
      setup: {},
    },
  };
}
