import { createHealthApi } from "../src/api/index.js";
import { nirsitSnirfDevice } from "../src/files/obelab.js";
import type {
  SnirfRecording,
  SnirfDataBlock,
  SnirfAuxBlock,
  SnirfStimBlock,
} from "../src/files/snirf.js";
declare const recording: SnirfRecording;
const head = createHealthApi({
  head: nirsitSnirfDevice({
    expected: {
      subjectId: "native-owner",
      metaDataTags: { Manufacturer: "observed-value" },
    },
    open: async (_input: { sourceId: string }, _life) => recording,
  }),
}).device("head");
await head.start({ sourceId: "permitted-source" });
const r = await head.getNirs({ start: 1, count: 2 });
if (r.status === "ok") {
  const b: SnirfDataBlock = r.raw;
  const data: Float32Array | Float64Array = r.data.nirs.samples.values;
  void [b, data];
}
const aux: SnirfAuxBlock = await head.api
  .connection()!
  .readAux("/nirs1", "/nirs1/aux1");
const stim: SnirfStimBlock = await head.api
  .connection()!
  .readStim("/nirs1", "/nirs1/stim1");
void [aux, stim];
// @ts-expect-error File input is independent from native radio setup.
await head.start({ serialPort: "COM1" });
// @ts-expect-error No invented native acquisition controls.
head.api.connection()!.startLaser();
