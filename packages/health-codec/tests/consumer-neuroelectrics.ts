import { createHealthApi } from "../dist/api/index.js";
import {
  neuroelectricsDevice,
  readNeuroelectricsInfo,
} from "../dist/local/neuroelectrics.js";
const info = readNeuroelectricsInfo("Number of EEG channels: 1\nEEG units: nV");
const board = createHealthApi({
  board: neuroelectricsDevice(
    { eeg: [{ label: "C3" }], accelerometer: { unit: "mm/s^2" }, info },
    { open: (file: File) => file.stream() },
  ),
}).device("board");
declare const file: File;
await board.start(file);
const eeg = await board.getEeg();
if (eeg.status === "ok") {
  const values: Float64Array = eeg.data.eeg.channels[0].values;
  const cells: readonly string[] = eeg.raw.rows[0].cells;
  const label: string = eeg.raw.layout.info!.montage[0].label;
  const events = board.api.events(eeg.raw);
  const code: string | number = events[0].code.value;
  void [values, cells, label, code];
}
const motion = await board.getAccelerometer();
if (motion.status === "ok") {
  const x: Float64Array = motion.data.accelerometer.x;
  void x;
}
for await (const event of board.stream("events"))
  if (event.status === "ok") {
    const n: string | number = event.data.events[0].code.value;
    void n;
  }
const eegOnly = createHealthApi({
  board: neuroelectricsDevice(
    { eeg: [{ label: "C3" }] },
    { open: (_input: Record<string, never>) => "1\t0\t1234" },
  ),
}).device("board");
// @ts-expect-error Motion requires an explicit native layout.
eegOnly.getAccelerometer();
// @ts-expect-error EEG does not imply PPG.
board.getPpg();
// @ts-expect-error One canonical native tools tree.
board.specific;
