import { createServer } from "node:http";
import {
  createBiopacClient,
  biopacSnapshotDevice,
} from "health-codec/local/biopac";
import { fixtureXml } from "./fixtures/biopac-source.mjs";
export function createDevices() {
  return {
    board: {
      device: biopacSnapshotDevice(
        {
          ppg: [
            {
              type: "analog",
              index: 0,
              label: "fixture finger",
              unit: "native-unit",
            },
          ],
          heartRate: [
            {
              type: "calc",
              index: 2,
              label: "fixture calculation",
              unit: "bpm",
            },
          ],
        },
        {
          connect: async () => {
            const server = createServer(async (req, res) => {
              try {
                if (req.url !== "/RPC2" || req.method !== "POST") throw Error();
                let body = "";
                for await (const bytes of req) {
                  body += bytes.toString("utf8");
                  if (body.length > 65536) throw Error();
                }
                res.writeHead(200, {
                  "content-type": "text/xml",
                  connection: "close",
                });
                res.end(fixtureXml(body));
              } catch {
                res.writeHead(400);
                res.end();
              }
            });
            await new Promise((resolve, reject) => {
              server.once("error", reject);
              server.listen(0, "127.0.0.1", resolve);
            });
            const c = createBiopacClient({
              url: `http://127.0.0.1:${server.address().port}/RPC2`,
              dataIntervalMs: 0,
            });
            let closing;
            return Object.freeze({
              ...c,
              get closed() {
                return c.closed;
              },
              get lastFailure() {
                return c.lastFailure;
              },
              close: () =>
                (closing ??= c.close().finally(
                  () =>
                    new Promise((resolve) => {
                      server.close(resolve);
                      server.closeAllConnections();
                    }),
                )),
            });
          },
        },
      ),
      setup: {},
    },
  };
}
