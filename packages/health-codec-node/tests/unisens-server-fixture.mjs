import { fileURLToPath } from "node:url";
import { unisensDirectoryDevice } from "health-codec-node/unisens";
export function createDevices(context) {
  const path = fileURLToPath(
    new URL(new URL(import.meta.url).searchParams.get("directory")),
  );
  return {
    recording: {
      device: unisensDirectoryDevice(
        {
          ecg: { id: "signal_int16_LITTLE.bin", dataType: "int16" },
          heartRate: { id: "values.csv", dataType: "int64" },
          events: { id: "events.xml" },
        },
        {
          path,
          source: context.source("recording", "file"),
          parser: { rowsPerBlock: 1 },
        },
      ),
      setup: {},
    },
  };
}
