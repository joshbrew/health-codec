import {
  viatomAoj20aDevice,
  createViatomAoj20a,
} from "health-codec/local/viatom/aoj20a";
import { pullDevice } from "health-codec/api/local";
import {
  aojPeer,
  aojTemperature,
} from "../../../health-codec/tests/fixtures/viatom-aoj20a.mjs";
export function createDevices() {
  const live = aojPeer({
      respond: (q, push) => {
        if (q.command === 213) {
          push(193, aojTemperature);
          push(206, Uint8Array.of(229));
        }
      },
    }),
    history = aojPeer();
  return {
    live: {
      device: viatomAoj20aDevice(
        { temperature: true, events: true, profile: true },
        live.options,
      ),
      setup: {},
    },
    history: {
      device: pullDevice({
        id: "aoj-history",
        transport: "ble",
        connect: (_input, signal) =>
          createViatomAoj20a({ ...history.options, signal }),
        routes: { profile: { read: (c) => c.readHistory(), select: (r) => r } },
      }),
      setup: {},
    },
  };
}
