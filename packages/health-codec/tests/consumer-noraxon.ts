import { createHealthApi } from "../dist/api/index.js";
import {
  noraxonDevice,
  createNoraxonClient,
  openNoraxon,
  type NoraxonMapping,
  type NoraxonOpenOptions,
  type NoraxonJson,
} from "../dist/local/noraxon.js";
declare const options: NoraxonOpenOptions;
const board = createHealthApi({
  b: noraxonDevice(
    {
      emg: [{ index: 0, id: "EMG-1", type: "real.emg" }],
      activity: [{ index: 1, id: "knee", type: "real.angle" }],
    },
    options,
  ),
}).device("b");
await board.start({});
const result = await board.getEmg();
if (result.status === "ok") {
  const values: Float64Array = result.data.emg.channels[0].values;
  const sampleCount: number | null = result.data.emg.channels[0].sampleCount;
  const nativeText: string = result.raw.samples.raw.text;
  const nativeJson: NoraxonJson = result.raw.samples.raw.json;
  const source: string = result.raw.source.targetUserId;
  void [values, sampleCount, nativeText, nativeJson, source];
}
await board.getActivity();
// @ts-expect-error No EEG mapping, so no EEG getter.
board.getEeg();
const client = createNoraxonClient({ url: "http://localhost:9220" });
// @ts-expect-error Global controls are opt in.
client.enableAll();
const controlled = createNoraxonClient({
  url: "http://localhost:9220",
  allowControl: true,
});
const native = await controlled.enableAll();
const json: NoraxonJson = native.raw.json;
void json;
const connection = await openNoraxon(options);
const reading = await connection.read();
if (reading) reading.channels[0].timing?.samplePeriodUs;
declare const dynamic: NoraxonMapping;
const uncertain = createHealthApi({
  b: noraxonDevice(dynamic, options),
}).device("b");
// @ts-expect-error An optional mapping cannot promise a getter.
uncertain.getEmg();
noraxonDevice(
  // @ts-expect-error Unknown vector dimensions cannot be inferred.
  { emg: [{ index: 0, id: "a", type: "quaternion.vendor" }] },
  options,
);
