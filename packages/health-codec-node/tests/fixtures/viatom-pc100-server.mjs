import {
  viatomPc100Device,
  createViatomPc100,
} from "health-codec/local/viatom/pc100";
import { pullDevice } from "health-codec/api/local";
import {
  pc100Peer,
  pc100Oxygen,
  pc100Bp,
} from "../../../health-codec/tests/fixtures/viatom-pc100.mjs";
export function createDevices() {
  const live = pc100Peer({
      respond: (q) => {
        if (q.command === 81) {
          q.emit(67, 1, pc100Bp());
          q.emit(83, 0, pc100Oxygen());
          q.emit(82, 0, Uint8Array.of(255, 128, 0, 127, 1, 254, 253));
          q.emit(226, 0, Uint8Array.of(255, 255, 255));
        }
      },
    }),
    controls = pc100Peer();
  return {
    live: {
      device: viatomPc100Device(
        {
          bloodPressure: true,
          oxygenSaturation: true,
          ppg: true,
          events: true,
          profile: true,
        },
        live.options,
      ),
      setup: {},
    },
    controls: {
      device: pullDevice({
        id: "pc100-owner-controls",
        transport: "ble",
        connect: (_input, signal) =>
          createViatomPc100({ ...controls.options, signal }),
        routes: {
          profile: {
            read: async (c) => ({
              unit: await c.getBpUnit(),
              start: await c.startBloodPressure(),
              stop: await c.stopBloodPressure(),
            }),
            select: (r) => r,
          },
        },
      }),
      setup: {},
    },
  };
}
