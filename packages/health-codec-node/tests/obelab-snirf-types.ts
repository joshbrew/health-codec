import { createHealthApi } from "health-codec/api";
import { nirsitSnirfDevice } from "health-codec-node/obelab/snirf";
const head = createHealthApi({
  head: nirsitSnirfDevice({
    path: "host-authorized",
    subject: "/nirs1",
    expected: { subjectId: "native-owner" },
    batchRows: 128,
  }),
}).device("head");
await head.start({});
const r = await head.getNirs();
if (r.status === "ok") {
  const values: Float32Array | Float64Array = r.raw.samples.values;
  const unit: string = r.data.nirs.time.unit;
  void [values, unit];
}
await head.api.connection()!.readDataset("/nirs1/extension/exactCounter");
// @ts-expect-error Filesystem/native owner pins cannot be replaced at runtime.
await head.start({ path: "other", expected: { subjectId: "other" } });
// @ts-expect-error No invented device controls.
head.api.connection()!.calibrateSensor();
