import { openSnirfFile, snirfDevice } from "health-codec-node/snirf";
import { createHealthApi } from "health-codec/api";
import * as h5 from "h5wasm/node";
import { createSnirfHdf5Backend } from "health-codec/files/snirf";
await h5.ready;
createSnirfHdf5Backend(h5, "/host/approved.snirf");
const head = createHealthApi({
  head: snirfDevice({ subject: "/nirs1", batchRows: 128 }),
}).device("head");
await head.setup({ path: "/host/approved.snirf", maxFileBytes: 123456 });
const r = await head.getNirs({ count: 10 });
if (r.status === "ok") {
  const kind: "snirf" = r.data.nirs.format;
  void kind;
}
const native = head.api.connection();
await native?.readAux("/nirs1", "/nirs1/aux1");
const record = await openSnirfFile({ path: "/host/approved.snirf" });
const original = await record.readDataset("/nirs1/probe/wavelengths");
void original;
// @ts-expect-error A host-owned path is required;remote URLs are not a file setup.
head.setup({ url: "https://example.invalid/data.snirf" });
