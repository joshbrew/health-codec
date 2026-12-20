import { createHealthApi } from "../dist/api/index.js";
import { neuroelectricsNedfDevice } from "../dist/files/neuroelectrics-nedf.js";
declare const source: {
  targetUserId: string;
  connectionId: string;
  deviceId: string;
  transport: string;
};
const board = createHealthApi({
  board: neuroelectricsNedfDevice({
    source,
    accelerometer: true,
    open: (file: File) => ({ input: file }),
    calibration: { unit: "uV", scale: 1, offset: 0 },
  }),
}).device("board");
declare const file: File;
await board.start(file);
const r = await board.getEeg();
if (r.status === "ok") {
  const raw: Int32Array = r.raw.block!.eeg[0].values;
  const markers: Uint32Array = r.raw.block!.markers;
  const stim: Int32Array | undefined =
    r.raw.block!.stimulation?.channels[0].values;
  const physical: Float64Array | undefined =
    r.data.eeg.physical?.channels[0].values;
  void [raw, markers, stim, physical];
}
const m = await board.getAccelerometer();
if (m.status === "ok") {
  const original: Int16Array = m.data.accelerometer.channels[0].values;
  void original;
}
const header = board.api.connection().metadata();
const start: bigint | null = header.startTimestampMs;
const bytes: Uint8Array = board.api.connection().headerBytes();
void [start, bytes];
const eegOnly = createHealthApi({
  board: neuroelectricsNedfDevice({
    source,
    open: (file: File) => ({ input: file }),
  }),
}).device("board");
// @ts-expect-error Motion requires explicit native capability selection.
eegOnly.getAccelerometer();
// @ts-expect-error Recorded stimulation data is not a hardware control API.
board.api.connection().startStimulation();
