import { noninDevice } from "health-codec/local/nonin";
import { openTcpPort } from "health-codec-node/ports";
/** Synthetic trusted registration: clients cannot retarget the device/IP/user/protocol through HTTP. */
export function createDevices() {
  const port = Number(new URL(import.meta.url).searchParams.get("port"));
  return {
    pulse: {
      device: noninDevice(7, {
        source: {
          targetUserId: "fixture-owner",
          connectionId: "nonin-tcp-fixture",
          deviceId: "explicit-oem3",
          transport: "tcp",
        },
        openPort: () =>
          openTcpPort({ host: "127.0.0.1", port, readTimeoutMs: null }),
      }),
      setup: {},
    },
  };
}
