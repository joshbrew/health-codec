import { createHealthApi } from "../dist/api/index.js";
import {
  viatomLpBp2wDevice,
  viatomLpBp2wIndexDevice,
  viatomLpBp2wRecordingDevice,
  decodeViatomLpBp2wIndex,
  type ViatomLpBp2wNativeOptions,
} from "../dist/local/viatom/lpbp2w.js";
declare const options: ViatomLpBp2wNativeOptions;
declare const bytes: Uint8Array;
const policy = {
  profile: "lpbp2w-sdk139-stored",
  expectedVersion: 1,
  expectedType: 2,
} as const;
const live = createHealthApi({
  d: viatomLpBp2wDevice({ ecg: true, profile: true }, options),
}).device("d");
await live.start({});
const e = await live.getEcg();
if (e.status === "ok") {
  const v: Int16Array = e.data.ecg.values;
  if (e.raw.kind === "lpbp2w-live") {
    const p: "lpbp2w-sdk139-rt" = e.raw.data.profile;
    void p;
  }
  void v;
}
const volume: 0 | 1 | 2 | 3 | null = (await live.api.connection().getConfig())
  .data.volume;
const users = await live.api
  .connection()
  .readIndex({ ...policy, kind: "users" });
const name: string | null = users.data.records[0].firstName;
// @ts-expect-error User records do not have systolic data.
users.data.records[0].systolicRaw;
const nativeEcg = decodeViatomLpBp2wIndex(bytes, { ...policy, kind: "ecg" });
const pvc: number = nativeEcg.records[0].pvcsRaw;
// @ts-expect-error ECG summary records are not user profiles.
nativeEcg.records[0].firstName;
const bp = createHealthApi({
  d: viatomLpBp2wIndexDevice(
    { bloodPressure: true, heartRate: true, profile: true },
    {
      ...policy,
      kind: "blood-pressure",
      expectedUid: 1,
      source: options.source,
      bytes,
    },
  ),
}).device("d");
await bp.start({});
const pressure = await bp.getBloodPressure();
if (pressure.status === "ok") {
  const s: number = pressure.data.bloodPressure.records[0].systolicRaw;
  if (pressure.raw.kind === "records") {
    const uid: number = pressure.raw.block.records[0].uid;
    void uid;
  }
  void s;
}
// @ts-expect-error BP index has no waveform getter.
bp.getEcg();
const hr = createHealthApi({
  d: viatomLpBp2wIndexDevice(
    { heartRate: true },
    { ...policy, kind: "ecg", expectedUid: 1, source: options.source, bytes },
  ),
}).device("d");
// @ts-expect-error ECG index has no blood pressure getter.
hr.getBloodPressure();
viatomLpBp2wIndexDevice(
  // @ts-expect-error Cannot map BP onto an ECG index.
  { bloodPressure: true },
  { ...policy, kind: "ecg", expectedUid: 1, source: options.source, bytes },
);
const stored = createHealthApi({
  d: viatomLpBp2wRecordingDevice(
    { ecg: true, profile: true, heartRate: true },
    { ...policy, expectedUid: 1, source: options.source, bytes },
  ),
}).device("d");
await stored.start({});
const meta = await stored.getProfile();
if (meta.status === "ok") {
  const rate: 125 = meta.data.profile.sampleRateHz;
  const uid: number = meta.data.profile.summary.uid;
  void [rate, uid];
}
// @ts-expect-error Native clock/branch identity is required;BP2W cannot be silently substituted.
viatomLpBp2wDevice({ ecg: true }, { ...options, profile: "bp2w-sdk139-rt" });
// @ts-expect-error One canonical native tools property.
stored.specific;
void [volume, name, pvc];
