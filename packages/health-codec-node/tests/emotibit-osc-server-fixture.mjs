import { emotiBitOscUdpDevice } from "health-codec-node/emotibit";
import { decodeEmotiBitInfoJson } from "health-codec/local/emotibit";
import { infoFixture } from "./emotibit-osc-fixture.mjs";
export function createDevices() {
  const q = new URL(import.meta.url).searchParams;
  return {
    sensor: {
      device: emotiBitOscUdpDevice(["ppg", "eda", "accelerometer"], {
        source: {
          targetUserId: "fixture-owner",
          connectionId: "osc-fixture",
          deviceId: "selected-relay",
          transport: "osc",
        },
        info: decodeEmotiBitInfoJson(
          new TextEncoder().encode(JSON.stringify(infoFixture())),
        ),
        udp: {
          localAddress: "127.0.0.1",
          localPort: Number(q.get("localPort")),
          remote: { address: "127.0.0.1", port: Number(q.get("remotePort")) },
        },
      }),
      setup: {},
    },
  };
}
