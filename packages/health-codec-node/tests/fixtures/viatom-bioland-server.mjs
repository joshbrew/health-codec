import {
  viatomBiolandDevice,
  createViatomBioland,
} from "health-codec/local/viatom/bioland";
import { pullDevice } from "health-codec/api/local";
import {
  biolandPeer,
  biolandClock,
  biolandGlucose,
} from "../../../health-codec/tests/fixtures/viatom-bioland.mjs";
export function createDevices() {
  const live = biolandPeer({
      respond: (q) => {
        if (q.command === 0) {
          q.emit(3, biolandGlucose(707));
          q.emit(5, Uint8Array.of(255));
          q.emit(2, Uint8Array.of(165, 5));
        }
      },
    }),
    request = biolandPeer({
      respond: (q) => {
        if (q.command === 3) {
          q.emit(5, Uint8Array.of(165));
          return { noReply: true };
        }
      },
    });
  return {
    live: {
      device: viatomBiolandDevice(
        { glucose: true, events: true, profile: true },
        { ...live.options, startupInfoClock: biolandClock },
      ),
      setup: {},
    },
    request: {
      device: pullDevice({
        id: "explicit-bioland",
        transport: "ble",
        connect: (_input, signal) =>
          createViatomBioland({ ...request.options, signal }),
        routes: {
          profile: {
            read: (c) => c.getGlucose(biolandClock),
            select: (r) => r,
          },
        },
      }),
      setup: {},
    },
  };
}
