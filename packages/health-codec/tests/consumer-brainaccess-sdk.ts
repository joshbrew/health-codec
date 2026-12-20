import { createHealthApi } from "../dist/api/index.js";
import {
  brainAccessSdkSourceDevice,
  type BrainAccessSdkConnection,
  type BrainAccessSdkMetadata,
  type BrainAccessSdkFloatValues,
} from "../dist/local/brainaccess-sdk.js";
declare const c: BrainAccessSdkConnection & {
  diagnostics(): { native: string };
};
declare const source: BrainAccessSdkConnection["source"];
const device = brainAccessSdkSourceDevice(
  { eeg: [1, 2], gyroscope: true },
  { source, connect: () => c },
);
const b = createHealthApi({ board: device }).device("board");
async function hints() {
  await b.start({});
  const r = await b.getEeg();
  if (r.status === "ok") {
    const values: BrainAccessSdkFloatValues = r.data.eeg.channels[0].values;
    const receipt: bigint = r.data.eeg.receivedTimeNs;
    const counter: Uint32Array | BigUint64Array | null =
      r.data.eeg.sampleNumbers;
    const profile: Readonly<BrainAccessSdkMetadata> = r.raw.metadata;
    void [values, receipt, counter, profile];
  }
  const g = await b.getGyroscope();
  if (g.status === "ok") {
    const unit: "device-native" = g.data.gyroscope.unit;
    void unit;
  }
  const native: string = b.api.connection().diagnostics().native;
  void native;
  // @ts-expect-error Unselected sensor has no concrete common getter.
  await b.getAccelerometer();
  // @ts-expect-error No native setters are invented by a source adapter.
  await b.api.connection().setSampleRate(500);
  // @ts-expect-error Setup cannot change the pinned source or runtime.
  await b.start({ deviceName: "other" });
}
void hints;
