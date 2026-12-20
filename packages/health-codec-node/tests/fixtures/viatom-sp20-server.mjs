import { viatomSp20Device } from "health-codec/local/viatom/sp20";
import {
  sp20Peer,
  sp20Parameters,
} from "../../../health-codec/tests/fixtures/viatom-sp20.mjs";
export function createDevices() {
  let seeded = false;
  const p = sp20Peer({
    model: "SP-20-WPS",
    respond: ({ type, id, emit }) => {
      if (type === 240 && id === 1 && !seeded) {
        seeded = true;
        emit(15, 1, sp20Parameters());
        emit(15, 1, sp20Parameters(79));
        emit(15, 2, Uint8Array.of(255, 128, 0, 1, 127));
        emit(60, 1, Uint8Array.of(5, 0x12, 0x34));
        emit(15, 77, Uint8Array.of(0, 255));
      }
    },
  });
  return {
    oximeter: {
      device: viatomSp20Device(
        {
          oxygenSaturation: true,
          heartRate: true,
          ppg: true,
          temperature: true,
          events: true,
          profile: true,
        },
        p.options,
      ),
      setup: {},
    },
  };
}
