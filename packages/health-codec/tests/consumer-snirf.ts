import { openSnirf, snirfDevice } from "health-codec/files/snirf";
import type {
  SnirfBackend,
  SnirfNumeric,
  SnirfMeasurement,
} from "health-codec/files/snirf";
import { createHealthApi } from "health-codec/api";
declare const backend: SnirfBackend;
const recording = await openSnirf(backend);
const block = await recording.readData("/nirs", "/nirs/data1", {
  count: 32,
  timeEncoding: "start-step",
});
const values: SnirfNumeric = block.samples.values;
const measurement: SnirfMeasurement = block.measurements[0];
const clockUnit: string = block.time.unit;
const head = createHealthApi({
  head: snirfDevice({ open: async (input: { file: string }) => recording }),
}).device("head");
const result = await head.getNirs({ count: 32 });
if (result.status === "ok") {
  const rows: number = result.data.nirs.samples.shape[0];
  void rows;
}
head.api.connection()?.readStim("/nirs", "/nirs/stim1");
// @ts-expect-error Device setup retains its required host-specific file input.
head.setup({});
// @ts-expect-error No generated oxyhemoglobin concentration field exists on a raw matrix.
block.samples.oxyHemoglobin;
const badTime = {
  // @ts-expect-error Only explicit,auto or standard start-step time encoding is accepted.
  timeEncoding: "sample-rate",
} satisfies Parameters<typeof recording.readData>[2];
void [values, measurement, clockUnit, badTime];
