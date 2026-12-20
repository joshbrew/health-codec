import {
  openMrdFile,
  connectMrd,
  mrdFileDevice,
  mrdTcpDevice,
} from "health-codec-node/mrd";
import type { MrdRecording } from "health-codec/clinical/mrd";
import { createHealthApi } from "health-codec/api";
const recording: MrdRecording = await openMrdFile({
  path: "C:/authorized/sample.mrd",
  format: "binary",
});
for await (const row of recording.messages) {
  if (row.kind === "data" && row.data.kind === "acquisition") {
    const frequency: bigint | null =
      row.data.value.head.acquisitionCenterFrequency;
    const samples: Float32Array = row.data.value.data.data;
    const dims: readonly [bigint, bigint] = row.data.value.data.shape;
    void [frequency, samples, dims];
  }
}
const api = createHealthApi({ scan: mrdFileDevice(), network: mrdTcpDevice() });
await api.start("scan", {
  path: "C:/authorized/sample.ndjson",
  format: "ndjson",
});
const scan = api.device("scan");
scan.api.connection()?.stats();
await scan.getImaging();
await connectMrd({
  host: "127.0.0.1",
  port: 9002,
  format: "binary",
  protocol: "MrdNoiseCovariance",
});
// @ts-expect-error Explicit wire format is required.
openMrdFile({ path: "C:/authorized/sample.mrd" });
// @ts-expect-error No implicit conversion to legacy clocks or arbitrary SDK mode.
connectMrd({ host: "127.0.0.1", port: 9002, format: "legacy" });
