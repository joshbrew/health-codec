import { viatomVtm20fDevice } from "health-codec/local/viatom/vtm20f";
import {
  vtm20fPeer,
  vtm20fFrame,
} from "../../../health-codec/tests/fixtures/viatom-vtm20f.mjs";
export function createDevices() {
  const p = vtm20fPeer(),
    subscribe = p.link.subscribe;
  p.link.subscribe = async (fn) => {
    await subscribe(fn);
    p.emitParameters();
    p.emitWave();
    p.emitParameters(0, 0, 0, 0);
    p.emitWave(128, 0, 3, 0);
    p.emitRaw(vtm20fFrame(99, Uint8Array.of(42)));
  };
  return {
    meter: {
      device: viatomVtm20fDevice(
        {
          oxygenSaturation: true,
          heartRate: true,
          ppg: true,
          events: true,
          profile: true,
        },
        p.options,
      ),
      setup: {},
    },
  };
}
