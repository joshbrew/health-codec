import { openLifuDevice } from "health-codec/local/openlifu";
import { openTcpPort } from "health-codec-node/ports";
/** Trusted selected serial-gateway endpoint. Remote callers cannot replace it or native selectors. */
export function createDevices(context) {
  const port = Number(new URL(import.meta.url).searchParams.get("port"));
  return {
    console: {
      setup: {},
      device: openLifuDevice(
        {
          component: "console",
          source: context.source("synthetic-openlifu-console", "tcp"),
          openPort: (signal) =>
            openTcpPort({
              host: "127.0.0.1",
              port,
              signal,
              readTimeoutMs: null,
            }),
          timeoutMs: 3000,
          closeTimeoutMs: 1000,
        },
        { temperature: "primary", profile: "version" },
      ),
    },
  };
}
