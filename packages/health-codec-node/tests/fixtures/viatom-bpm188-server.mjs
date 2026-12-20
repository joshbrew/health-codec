import {
  viatomBpm188Device,
  viatomBpm188HistoryDevice,
} from "health-codec/local/viatom/bpm188";
import {
  bpmPeer,
  bpmRecord,
} from "../../../health-codec/tests/fixtures/viatom-bpm188.mjs";
export function createDevices() {
  let seeded = false;
  const p = bpmPeer({
      respond: ({ command, emit }) => {
        if (command === 3 && !seeded) {
          seeded = true;
          emit(0, Uint8Array.of(123));
          emit(0x1c, bpmRecord());
          emit(0x1c, bpmRecord({ uid: 1, sys: 511 }));
          emit(0x1c, bpmRecord({ uid: 1, pulse: 77 }));
          emit(0xb2, Uint8Array.of(6));
        }
      },
    }),
    h = bpmPeer();
  return {
    live: {
      device: viatomBpm188Device(
        {
          pressure: true,
          bloodPressure: true,
          heartRate: true,
          events: true,
          profile: true,
        },
        { ...p.options, deviceUserId: 1 },
      ),
      setup: {},
    },
    history: {
      device: viatomBpm188HistoryDevice(
        { bloodPressure: true, heartRate: true, profile: true },
        { ...h.options, deviceUserId: 1, batchRecords: 1 },
      ),
      setup: {},
    },
  };
}
