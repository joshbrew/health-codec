import { createServer, isIP } from "node:net";
import { once } from "node:events";
import { sysmexCnDevice } from "health-codec/clinical/sysmex-cn";
import { acceptTcpPort } from "health-codec-node/ports";
/** Trusted worker registration for a selected IPU client. This example explicitly ACKs
 * memory receipt only. Replace acceptFrame with your awaited host journal/capacity policy
 * for a deployment. No order sender,patient binding,discovery or persistence is installed. */
export function createDevices(context) {
  const model = process.env.HEALTH_CODEC_LAB_MODEL,
    host = process.env.HEALTH_CODEC_LAB_BIND,
    peerAddress = process.env.HEALTH_CODEC_LAB_PEER,
    port = Number(process.env.HEALTH_CODEC_LAB_PORT);
  if (
    !["CN-3000", "CN-6000", "CN-3500", "CN-6500"].includes(model) ||
    !isIP(host ?? "") ||
    !isIP(peerAddress ?? "") ||
    !Number.isSafeInteger(port) ||
    port < 1 ||
    port > 65535
  )
    throw Error(
      "Configure the trusted laboratory model,bind IP,port and IPU peer IP",
    );
  return {
    lab: {
      device: sysmexCnDevice({
        model,
        source: context.source(
          "configured-" + model.toLowerCase().replace("-", ""),
          "tcp",
        ),
        mode: "receiver",
        timeoutMs: 30000,
        openPort: async (signal) => {
          const listener = createServer({ pauseOnConnect: true });
          try {
            listener.listen(port, host);
            await once(listener, "listening");
            return await acceptTcpPort(listener, {
              peerAddress,
              signal,
              timeoutMs: 30000,
              readTimeoutMs: null,
            });
          } finally {
            listener.close();
          } // Stops new connections;the adopted socket remains owned by the device.
        },
        acceptFrame: async () => true, // Explicit synthetic/demo memory receipt;replace here for durable acceptance.
      }),
      setup: {},
    },
  };
}
