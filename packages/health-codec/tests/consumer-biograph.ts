import { createHealthApi } from "../dist/api/index.js";
import { bioGraphDevice, type BioGraphRow } from "../dist/files/biograph.js";
const source = {
  targetUserId: "user",
  connectionId: "export",
  deviceId: "channel",
  transport: "file",
};
const board = createHealthApi({
  board: bioGraphDevice({
    source,
    metric: "ppg",
    unit: null,
    parser: { mode: "channel" },
    open: (file: File) => ({ input: file }),
  }),
}).device("board");
declare const file: File;
await board.start(file);
const r = await board.getPpg();
if (r.status === "ok") {
  const rows: readonly BioGraphRow[] = r.data.ppg.rows;
  const raw: readonly [string, string] = r.raw.rows[0].cells;
  const rate: number | null = r.data.ppg.sampleRateHz;
  void [rows, raw, rate];
}
const bytes: Uint8Array = await board.api.connection().readBytes(0, 10);
void bytes;
// @ts-expect-error An explicitly selected PPG export does not promise EEG data.
board.getEeg();
// @ts-expect-error No guessed hardware controls on an exported recording.
board.api.connection().startChannels();
// @ts-expect-error One canonical native API,no alias.
board.specific;
