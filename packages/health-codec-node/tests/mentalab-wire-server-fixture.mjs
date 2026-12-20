import {
  mentalabRecordingDevice,
  mentalabWireDevice,
} from "health-codec/local/mentalab/wire";
import {
  source,
  config,
  exg,
  frame,
  port,
} from "../../health-codec/tests/fixtures/mentalab-wire.mjs";
export function createDevices() {
  return {
    recording: {
      device: mentalabRecordingDevice(
        { exgPacketId: 151, eeg: [0, 7] },
        {
          ...config,
          source: {
            ...source,
            targetUserId: "fixture-owner",
            transport: "file",
          },
          bytes: exg(),
        },
      ),
      setup: {},
    },
    host: {
      device: mentalabWireDevice(
        { events: true },
        {
          ...config,
          source: { ...source, targetUserId: "fixture-owner" },
          openPort: () =>
            port([
              frame(194, Uint8Array.of(255, 255), 8, 18446744073709551615n),
            ]),
        },
      ),
      setup: {},
    },
  };
}
