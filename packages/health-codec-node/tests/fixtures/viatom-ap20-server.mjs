import { viatomAp20Device } from "health-codec/local/viatom/ap20";
import {
  ap20Peer,
  ap20Parameters,
} from "../../../health-codec/tests/fixtures/viatom-ap20.mjs";
export function createDevices() {
  const p = ap20Peer({
    model: "AP-20-WPS",
    respond: (q) => {
      if (q.type === 240 && q.id === 1) {
        q.emit(15, 1, ap20Parameters());
        q.emit(15, 2, Uint8Array.of(255, 128, 0, 127, 1));
        q.emit(45, 2, Uint8Array.of(18, 255));
        q.emit(45, 1, Uint8Array.of(255, 255, 0, 128, 165));
        q.emit(45, 99, Uint8Array.of(255));
      }
    },
  });
  return {
    ap: {
      device: viatomAp20Device(
        {
          oxygenSaturation: true,
          ppg: true,
          respiration: true,
          events: true,
          profile: true,
        },
        p.options,
      ),
      setup: {},
    },
  };
}
