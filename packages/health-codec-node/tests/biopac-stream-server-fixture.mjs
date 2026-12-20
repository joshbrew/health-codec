import { createConnection } from "node:net";
import { biopacDevice } from "health-codec-node/biopac";
import { layout, frames, source } from "./fixtures/biopac-binary-source.mjs";
export function createDevices() {
  const d = biopacDevice(
    {
      ppg: [{ type: "analog", index: 0 }],
      emg: [{ type: "analog", index: 1 }],
    },
    {
      transport: "tcp",
      localAddress: "127.0.0.1",
      remoteAddress: "127.0.0.1",
      source: source(),
      streams: [{ id: "single", port: 0, layout: layout(), startIndex: 0 }],
    },
  );
  return {
    board: {
      device: {
        ...d,
        setup: async (input, context) => {
          const ready = await d.setup(input, context);
          const c = ready.session;
          const peer = createConnection({
            host: "127.0.0.1",
            port: c.addresses[0].port,
          });
          peer.on("error", () => {});
          await new Promise((r, j) => {
            peer.once("connect", r);
            peer.once("error", j);
          });
          peer.write(frames());
          return ready;
        },
      },
      setup: {},
    },
  };
}
