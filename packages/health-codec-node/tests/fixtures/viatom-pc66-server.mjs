import { viatomPc66Device } from "health-codec/local/viatom/pc66";
import { pc66Peer } from "../../../health-codec/tests/fixtures/viatom-pc66.mjs";
import { pcParameters } from "../../../health-codec/tests/fixtures/viatom-pc60.mjs";
export function createDevices() {
  let seeded = false;
  const p = pc66Peer({
    model: "PC66B-VE",
    respond: ({ type, id, emit }) => {
      if (type === 240 && id === 1 && !seeded) {
        seeded = true;
        emit(15, 1, pcParameters(65535));
        emit(15, 1, pcParameters(79));
        emit(15, 2, Uint8Array.of(255, 128, 127, 0, 3, 165));
        emit(15, 33, Uint8Array.of(3, 2, 1, 0));
      }
    },
  });
  return {
    oximeter: {
      device: viatomPc66Device(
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
