import {
  viatomPf10Aw1Device,
  viatomPf10Aw1RecordingDevice,
} from "health-codec/local/viatom/pf10aw1";
import {
  pf10Peer,
  pf10Policy,
  pf10Parameters,
} from "../../../health-codec/tests/fixtures/viatom-pf10aw1.mjs";
export function createDevices() {
  let seeded = false;
  const p = pf10Peer({
      model: "PF-10BWS",
      respond: ({ command, emit }) => {
        if (command === 225 && !seeded) {
          seeded = true;
          emit(4, pf10Parameters());
          emit(5, Uint8Array.of(255, 128, 0, 1, 127));
          emit(6, Uint8Array.of(2, 1, 255, 255));
        }
      },
    }),
    f = pf10Peer({ model: "PF10AW-ME" });
  return {
    ox: {
      device: viatomPf10Aw1Device(
        { heartRate: true, ppg: true, events: true, profile: true },
        p.options,
      ),
      setup: {},
    },
    stored: {
      device: viatomPf10Aw1RecordingDevice(
        { oxygenSaturation: true, profile: true },
        {
          ...pf10Policy,
          source: f.options.source,
          native: { ...f.options, fileName: "rec-1" },
        },
      ),
      setup: {},
    },
  };
}
