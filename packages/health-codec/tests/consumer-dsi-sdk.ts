import { createHealthApi } from "../dist/api/index.js";
import {
  dsiSdkSourceDevice,
  type DsiSdkConnection,
  type DsiSdkMetadata,
} from "../dist/local/dsi-sdk.js";
declare const connection: DsiSdkConnection & {
  nativeState(): Promise<{ raw: number }>;
};
const definition = dsiSdkSourceDevice(
  { eeg: [0], emg: [1] },
  { source: connection.source, connect: () => connection },
);
// @ts-expect-error Unselected getter absent from concrete definition.
definition.getEcg;
const b = createHealthApi({ b: definition }).device("b");
async function hints() {
  await b.start({});
  const r = await b.getEeg();
  if (r.status === "ok") {
    const v: Float64Array = r.data.eeg.channels[0].values;
    const m: Readonly<DsiSdkMetadata> = r.raw.metadata;
    const bytes: Uint8Array | null = m.sources[0].name.bytes;
    const time: Float64Array = r.data.eeg.packetTimes;
    void [v, m, bytes, time];
  }
  const raw: number = (await b.api.connection().nativeState()).raw;
  void raw;
  // @ts-expect-error One canonical native tools property.
  b.specific;
  // @ts-expect-error No guessed runtime setter.
  b.api.connection().setSamplingRate(300);
  // @ts-expect-error Native runtime pins cannot be passed in empty setup.
  await b.start({ port: "another" });
}
void hints;
async function rawHints() {
  const r = await b.getEeg();
  if (r.status === "ok") {
    const sourceValues: Float64Array = r.raw.sourceRows[0];
    void sourceValues;
    // @ts-expect-error Signal raw does not contain the profile-only envelope.
    r.raw.profile;
  }
  const p = await b.getProfile();
  if (p.status === "ok") {
    // @ts-expect-error Profile raw contains no invented signal samples.
    p.raw.sourceRows;
  }
}
void rawHints;
