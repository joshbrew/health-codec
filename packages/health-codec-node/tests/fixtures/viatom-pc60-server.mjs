import { viatomPc60Device } from "health-codec/local/viatom/pc60";
import {
  pcPeer,
  pcParameters,
} from "../../../health-codec/tests/fixtures/viatom-pc60.mjs";
export function createDevices() {
  let seeded = false;
  const p = pcPeer({
    respond: ({ type, id, emit }) => {
      if (type === 240 && id === 1 && !seeded) {
        seeded = true;
        emit(15, 1, pcParameters(65535));
        emit(15, 1, pcParameters(77));
        emit(15, 2, Uint8Array.of(0, 128, 255, 127, 3, 165));
        emit(15, 33, Uint8Array.of(3, 2, 1, 0));
      }
    },
  });
  return {
    oximeter: {
      device: viatomPc60Device(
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
