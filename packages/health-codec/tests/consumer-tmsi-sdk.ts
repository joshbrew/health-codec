import { createHealthApi } from "../dist/api/index.js";
import {
  tmsiSdkSourceDevice,
  snapshotTmsiSdkSampleData,
  type TmsiSdkConnection,
  type TmsiSdkMetadata,
  type TmsiSdkSignal,
} from "../dist/local/tmsi-sdk.js";
declare const native: TmsiSdkConnection & {
  getConfiguration(): Promise<{ readonly enabledChannels: readonly number[] }>;
};
const b = createHealthApi({
  b: tmsiSdkSourceDevice(
    { eeg: [0, 1], emg: [2] },
    { source: native.source, connect: () => native },
  ),
}).device("b");
async function hints() {
  await b.start({});
  const r = await b.getEeg();
  if (r.status === "ok") {
    const values: Float64Array = r.data.eeg.channels[0].values;
    const metric: "eeg" = r.data.eeg.metric;
    const state: number = r.data.eeg.stateRows[0].channelType;
    const cadence: number | null = r.data.eeg.sampleSetRateHz;
    const profile: Readonly<TmsiSdkMetadata> = r.raw.metadata;
    const signal: TmsiSdkSignal<"eeg"> = r.data.eeg;
    void [values, metric, state, cadence, profile, signal];
  }
  const config = await b.api.connection().getConfiguration();
  const ids: readonly number[] = config.enabledChannels;
  void ids;
  const profile = await b.getProfile();
  if (profile.status === "ok") {
    const m = profile.data.profile;
    if (m.model === "apex" && m.mode === "impedance") {
      const unit: string = m.channels[0].imaginaryUnit;
      void unit;
    }
    const chunk = await native.read();
    if (chunk) {
      const raw = snapshotTmsiSdkSampleData(chunk, m);
      if (raw.impedance?.model === "apex") {
        const im: Float64Array = raw.impedance.channels[0].imaginary;
        void im;
      }
    }
  }
  // @ts-expect-error Unselected generic getter is absent.
  await b.getEcg();
  // @ts-expect-error There is one native tools property.
  b.specific;
  // @ts-expect-error Source adapter does not invent a backend setter.
  b.api.connection().setSamplingRate(1000);
  // @ts-expect-error Empty setup cannot change serial/runtime/ownership.
  await b.start({ serialNumber: 3 });
}
void hints;
