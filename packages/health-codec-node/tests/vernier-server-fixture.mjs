import { goDirectDevice } from "health-codec/local/vernier";
import { Link, reference } from "./fixtures/vernier-source.mjs";
/** Complete synthetic byte source;the actual acquisition worker/authenticated HTTP/wire boundaries remain in use. */
export function createDevices(context) {
  return {
    board: {
      device: goDirectDevice(
        { activity: [0, 31], events: true },
        {
          source: context.source("board", "bluetooth"),
          expectedDeviceId: "selected",
          periodUs: 10000,
          openLink: () => {
            const link = new Link();
            link.afterStart = (l) => {
              l.emit(
                Uint8Array.from(
                  reference.measurements.find((v) => v.type === 7).raw,
                ),
              );
              l.emit(Uint8Array.of(0x20, 7, 0, 0, 12, 11, 12));
            };
            return link;
          },
        },
      ),
      setup: {},
    },
  };
}
