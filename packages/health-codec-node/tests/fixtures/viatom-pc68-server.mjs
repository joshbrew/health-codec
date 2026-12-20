import {
  viatomPc68Device,
  viatomPc68RecordingDevice,
} from "health-codec/local/viatom/pc68";
import {
  pc68Peer,
  pc68Parameters,
  pc68Heartbeat,
} from "../../../health-codec/tests/fixtures/viatom-pc68.mjs";
export function createDevices() {
  let seeded = false;
  const p = pc68Peer({
      respond: ({ type, id, emit }) => {
        if (type === 240 && id === 1 && !seeded) {
          seeded = true;
          emit(15, 1, pc68Parameters());
          emit(15, 1, pc68Parameters(78));
          emit(15, 2, Uint8Array.of(255, 128, 127, 0, 3, 165));
          emit(15, 0, pc68Heartbeat());
        }
      },
    }),
    f = pc68Peer();
  return {
    live: {
      device: viatomPc68Device(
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
    stored: {
      device: viatomPc68RecordingDevice(
        { oxygenSaturation: true, heartRate: true, profile: true },
        {
          native: {
            ...f.options,
            fileIndex: 0,
            streams: { parameters: false, wave: false },
          },
          batchRecords: 1,
        },
      ),
      setup: {},
    },
  };
}
