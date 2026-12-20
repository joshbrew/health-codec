import { createHealthApi } from "health-codec/api";
import {
  bioGraphFileDevice,
  type BioGraphFileOptions,
} from "health-codec-node/procomp/biograph";
import { exposeHealthDevice } from "health-codec-node/server";
declare const options: BioGraphFileOptions<"ppg">;
const definition = bioGraphFileDevice(options),
  board = createHealthApi({ board: definition }).device("board");
await board.start({});
const r = await board.getPpg();
if (r.status === "ok") {
  const cells: readonly [string, string] = r.raw.rows[0].cells;
  const unit: string | null = r.data.ppg.unit;
  const rate: number | null = r.data.ppg.sampleRateHz;
  void [cells, unit, rate];
}
const data: Uint8Array = await board.api.connection().readBytes(0, 5);
void data;
exposeHealthDevice(
  definition,
  {},
  {
    onReading: async (reading) => {
      if (reading.status === "ok") {
        const raw: readonly [string, string] = reading.raw.rows[0].cells;
        void raw;
      }
    },
  },
);
// @ts-expect-error File path is selected by the host,not remote/runtime setup.
await board.start({ path: "another" });
// @ts-expect-error Only the explicitly selected PPG metric is promised.
board.getEeg();
// @ts-expect-error A file route cannot issue hardware commands.
board.api.connection().startChannels();
// @ts-expect-error One canonical native tools property.
board.specific;
