import {
  movisensDevice,
  movisensCharacteristics,
} from "health-codec/local/movisens";
/** Synthetic complete plaintext attributes;the actual HTTP/worker/wire layers remain in use. No hardware/security claim. */
export function createDevices(context) {
  return {
    board: {
      device: movisensDevice(
        { heartRate: "hrMeanBuffered", hrv: "rmssd", events: "tapMarker" },
        {
          protocol: "docs-1.15",
          source: context.source("board", "bluetooth"),
          expectedDeviceId: "synthetic-attributes",
          bufferedHistory: "resume-same-set",
          openLink: () => {
            let closed = false;
            return {
              id: "synthetic-attributes",
              security: "unprotected",
              maxWriteBytes: 20,
              get closed() {
                return closed;
              },
              read: async () => Uint8Array.of(72, 0),
              write: async () => {},
              async subscribe(a, _mode, receive) {
                /* First aggregate callbacks are delivered during subscription;native queue is bounded. */
                const key = Object.keys(movisensCharacteristics).find(
                  (k) => movisensCharacteristics[k].uuid === a.uuid,
                );
                if (key === "hrMeanBuffered")
                  receive(Uint8Array.of(4, 3, 2, 1, 2, 72, 0, 73, 0));
                if (key === "rmssd") receive(Uint8Array.of(31, 0));
                if (key === "tapMarker") receive(Uint8Array.of(4, 3, 2, 1));
              },
              close() {
                closed = true;
                return { forced: false };
              },
            };
          },
        },
      ),
      setup: {},
    },
  };
}
