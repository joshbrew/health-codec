import {
  dsiSdkDevice,
  createDsiSdk,
  type DsiSdkNativeOptions,
  type DsiSdkNativeClose,
} from "health-codec-node/dsi/sdk";
import { createHealthApi } from "health-codec/api";
declare const options: DsiSdkNativeOptions;
const d = dsiSdkDevice({ eeg: [0], emg: [1] }, options);
// @ts-expect-error Literal selection exposes only supplied getters.
d.getEcg;
const b = createHealthApi({ b: d }).device("b");
async function hints() {
  await b.start({});
  const r = await b.getEeg();
  if (r.status === "ok") {
    const values: Float64Array = r.data.eeg.channels[0].values;
    const raw: Float64Array = r.raw.sourceRows[0];
    const text: string | null = r.raw.metadata.channels[0].expression.utf8;
    void [values, raw, text];
  }
  const status = await b.api.connection().getStatus();
  const count: bigint = status.overflowedSamples;
  void count;
  // @ts-expect-error No unimplemented device setter is fabricated.
  b.api.connection().configureAdc(1000);
  const native = createDsiSdk(options);
  const report: DsiSdkNativeClose = await native.close();
  const bytes: Uint8Array | undefined = report.errors?.[0].bytes;
  void bytes;
}
void hints;
