import { createServer } from "node:net";
import { once } from "node:events";
import { sysmexCs2500Device } from "health-codec/clinical/sysmex-cs2500";
import { acceptTcpPort } from "../src/ports.mjs";
/** Trusted synthetic IPU-listener registration. Remote clients cannot replace peer,
 * listener,owner,source profile or persistence policy. No SDK/backend is installed. */
export function createDevices(context) {
  const params = new URL(import.meta.url).searchParams,
    port = Number(params.get("port"));
  return {
    lab: {
      device: sysmexCs2500Device({
        ...(params.has("profile") ? { profile: params.get("profile") } : {}),
        source: context.source("configured-cs2500", "tcp"),
        mode: "receiver",
        timeoutMs: 3000,
        closeTimeoutMs: 1000,
        openPort: async (signal) => {
          const server = createServer({ pauseOnConnect: true });
          try {
            server.listen(port, "127.0.0.1");
            await once(server, "listening");
            return await acceptTcpPort(server, {
              peerAddress: "127.0.0.1",
              signal,
              timeoutMs: 3000,
              readTimeoutMs: null,
            });
          } finally {
            server.close();
          }
        },
        acceptFrame: async () => true, // Explicit synthetic memory receipt;not clinical/durable acceptance.
      }),
      setup: {},
    },
  };
}
