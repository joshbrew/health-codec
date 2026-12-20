import { bioGraphFileDevice } from "health-codec-node/procomp/biograph";
import { appendFile } from "node:fs/promises";
const params = new URL(import.meta.url).searchParams;
export function createDevices(context) {
  const entry = (id, mode, metric) => ({
    setup: {},
    device: bioGraphFileDevice({
      path: params.get(mode),
      source: context.source(id, "file"),
      metric,
      unit: null,
      blockRows: 2,
      parser: { mode, chunkBytes: 8 },
    }),
    onReading: async (reading) => {
      if (reading.status === "ok")
        await appendFile(
          params.get("log"),
          JSON.stringify({
            owner: context.targetUserId,
            id,
            rows: reading.raw.rows.map((row) => row.cells),
          }) + "\n",
        );
    },
  });
  return {
    channel: entry("channel", "channel", "ppg"),
    interval: entry("interval", "interval", "hrv"),
  };
}
