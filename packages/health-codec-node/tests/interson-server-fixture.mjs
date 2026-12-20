import { createServer } from "node:net";
import { intersonRfDevice } from "health-codec/local/interson";
import { connectIntersonOpenIgtLink } from "../src/interson.mjs";
import { intersonWire } from "./interson-wire-fixture.mjs";
export function createDevices() {
  return {
    scan: {
      setup: {},
      device: intersonRfDevice({
        format: "simpli-array-sdk2-rf",
        maxNativeBytes: 1048576,
        open: async (_setup, signal) => {
          const wire = intersonWire({ endian: "big" }),
            sockets = new Set(),
            server = createServer((s) => {
              sockets.add(s);
              s.on("error", () => {});
              s.once("close", () => sockets.delete(s));
              s.end(wire);
            });
          await new Promise((r) => server.listen(0, "127.0.0.1", r));
          let source;
          const stop = async () => {
            for (const s of sockets) s.destroy();
            await new Promise((r) => server.close(r));
          };
          try {
            source = await connectIntersonOpenIgtLink({
              format: "simpli-array-sdk2-rf",
              deviceName: "SelectedRF",
              host: "127.0.0.1",
              port: server.address().port,
              signal,
            });
          } catch (e) {
            await stop();
            throw e;
          }
          return {
            ...source,
            close: async () => {
              try {
                return await source.close();
              } finally {
                await stop();
              }
            },
          };
        },
      }),
    },
  };
}
