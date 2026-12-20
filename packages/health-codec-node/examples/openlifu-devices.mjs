import { openLifuDevice } from "health-codec/local/openlifu";
import { openTcpPort } from "health-codec-node/ports";
/** Trusted host module for startHealthDemoWorker. Select an authorized UART-over-TCP bridge.
 * This is not a claim that Open-LIFU firmware exposes TCP. Configure the external bridge's UART to921600/8N1.
 * A direct Node serial implementation can instead supply the same ready/read/write/close port interface.
 * No remote request is allowed to choose endpoint,owner,component,selector or control operations. */
export function createDevices(context) {
  const component = process.env.HEALTH_CODEC_OPENLIFU_COMPONENT ?? "console",
    host = process.env.HEALTH_CODEC_OPENLIFU_HOST ?? "127.0.0.1",
    port = Number(process.env.HEALTH_CODEC_OPENLIFU_PORT);
  if (component !== "console" && component !== "transmitter")
    throw Error("Choose console or transmitter");
  return {
    openlifu: {
      setup: {},
      device: openLifuDevice(
        {
          component,
          source: context.source("configured-openlifu-" + component, "tcp"),
          openPort: (signal) =>
            openTcpPort({ host, port, signal, readTimeoutMs: null }),
        },
        {
          temperature: component === "console" ? "primary" : "core",
          profile: "version",
        },
      ),
    },
  };
}
