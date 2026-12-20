/** Trusted host registration;remote setup data cannot override URL,channel mapping or mutation policy. */
import {
  biopacSnapshotDevice,
  createBiopacClient,
} from "health-codec/local/biopac";
export function createDevices() {
  const url = process.env.BIOPAC_NDT_URL;
  if (!url) throw new Error("Set the trusted BIOPAC_NDT_URL /RPC2 endpoint");
  return {
    board: {
      device: biopacSnapshotDevice(
        {
          ppg: [
            { type: "analog", index: 0, label: "Host-configured PPG channel" },
          ],
        },
        {
          connect: (_input, signal) => {
            if (signal.aborted) throw new Error("Setup aborted");
            return createBiopacClient({ url });
          },
        },
      ),
      setup: {},
    },
  };
}
