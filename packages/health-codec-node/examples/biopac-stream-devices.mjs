/** Edit the exact source graph layout,port and trusted addresses before use. No automatic acquisition/output commands. */
import { biopacDevice } from "health-codec-node/biopac";
export function createDevices() {
  const remoteAddress = process.env.BIOPAC_NDT_DEVICE_IP;
  if (!remoteAddress)
    throw new Error("Set the trusted BIOPAC_NDT_DEVICE_IP IPv4 source address");
  return {
    board: {
      device: biopacDevice(
        { ppg: [{ type: "analog", index: 0 }] },
        {
          transport: "tcp",
          localAddress: process.env.BIOPAC_NDT_LOCAL_IP ?? "127.0.0.1",
          remoteAddress,
          source: {
            targetUserId: "selected-owner",
            connectionId: "ndt-acquisition",
            deviceId: "selected-graph-source",
            transport: "biopac-ndt",
          },
          streams: [
            {
              id: "single",
              port: 15020,
              startIndex: 0,
              layout: {
                sampleRateHz: 1000,
                indexBasis: "base-frames",
                channels: [
                  {
                    channel: { type: "analog", index: 0 },
                    format: { type: "short", endian: "little" },
                    divider: 1,
                    label: "Host-configured PPG",
                  },
                ],
              },
            },
          ],
        },
      ),
      setup: {},
    },
  };
}
