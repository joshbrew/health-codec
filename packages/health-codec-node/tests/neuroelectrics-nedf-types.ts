import { createHealthApi } from "health-codec/api";
import {
  neuroelectricsNedfFileDevice,
  type NeuroelectricsNedfFileOptions,
} from "health-codec-node/neuroelectrics/nedf";
declare const options: NeuroelectricsNedfFileOptions<true>;
const board = createHealthApi({
  board: neuroelectricsNedfFileDevice(options),
}).device("board");
await board.start({});
const eeg = await board.getEeg();
if (eeg.status === "ok") {
  const counts: Int32Array = eeg.data.eeg.channels[0].values;
  const words: Uint32Array = eeg.raw.block!.markers;
  void [counts, words];
}
await board.getAccelerometer();
const meta = board.api.connection().metadata();
const version: "1.2" | "1.4" = meta.version;
void version;
// @ts-expect-error Runtime paths remain host-owned.
await board.start({ path: "other" });
// @ts-expect-error Raw word parsing has no stimulation control.
board.api.connection().setCurrent(1);
