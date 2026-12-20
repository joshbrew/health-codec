import { emotiBitDevice } from "health-codec/local/emotibit";
import { openEmotiBitUdpReceiver } from "health-codec-node/emotibit";
export function createDevices() {
  const q = new URL(import.meta.url).searchParams,
    localPort = Number(q.get("localPort")),
    remotePort = Number(q.get("remotePort"));
  return {
    sensor: {
      device: emotiBitDevice(["ppg", "eda", "events"], {
        source: {
          targetUserId: "fixture-owner",
          connectionId: "emotibit-fixture",
          deviceId: "selected-feed",
          transport: "udp",
        },
        openDatagrams: (signal) =>
          openEmotiBitUdpReceiver({
            localAddress: "127.0.0.1",
            localPort,
            remote: { address: "127.0.0.1", port: remotePort },
            signal,
            readTimeoutMs: null,
          }),
      }),
      setup: {},
    },
  };
}
