import {
  viatomPc300Device,
  createViatomPc300,
} from "health-codec/local/viatom/pc300";
import { pullDevice } from "health-codec/api/local";
import {
  pc300Peer,
  pc300Ecg,
  pc300Oxygen,
} from "../../../health-codec/tests/fixtures/viatom-pc300.mjs";
export function createDevices() {
  const live = pc300Peer({
      model: "GM_300SNT-BLE",
      respond: (q) => {
        if (q.command === 255 && q.parameter === 4) {
          q.emit(50, 0, pc300Ecg());
          q.emit(67, 1, Uint8Array.of(255, 255, 100, 80, 79));
          q.emit(83, 0, pc300Oxygen());
          q.emit(82, 1, Uint8Array.of(255, 128, 0, 127, 1, 254, 253));
          q.emit(226, 1, Uint8Array.of(0, 1, 35));
          q.emit(114, 1, Uint8Array.of(0, 2, 188));
          q.emit(226, 3, Uint8Array.of(0, 255, 255));
        }
      },
    }),
    controls = pc300Peer();
  return {
    live: {
      device: viatomPc300Device(
        {
          ecg: true,
          bloodPressure: true,
          oxygenSaturation: true,
          ppg: true,
          glucose: true,
          temperature: true,
          events: true,
          profile: true,
        },
        live.options,
      ),
      setup: {},
    },
    controls: {
      device: pullDevice({
        id: "pc300-owner-requests",
        transport: "ble",
        connect: (_input, signal) =>
          createViatomPc300({ ...controls.options, signal }),
        routes: {
          profile: {
            read: async (c) => ({
              bp: await c.getBpMode(),
              temp: await c.getTempMode(),
              set: await c.setTempMode(17),
              start: await c.startEcg(),
              stop: await c.stopEcg(),
            }),
            select: (r) => r,
          },
        },
      }),
      setup: {},
    },
  };
}
