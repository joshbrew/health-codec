import { emotiBitWifiDevice } from "health-codec-node/emotibit";
export function createDevices() {
  const q = new URL(import.meta.url).searchParams;
  return {
    sensor: {
      device: emotiBitWifiDevice(["ppg", "eda", "events"], {
        source: {
          targetUserId: "fixture-owner",
          connectionId: "emotibit-direct",
          deviceId: "selected-device",
          transport: "wifi",
        },
        wifi: {
          localAddress: "127.0.0.1",
          device: {
            address: "127.0.0.2",
            deviceId: "DEV-1",
            advertisingPort: Number(q.get("advertisingPort")),
          },
          startupMode: "normal",
        },
      }),
      setup: {},
      commands: ["setPower"],
    },
  };
}
