import { createHealthApi } from "../dist/api/index.js";
import {
  createViatomPf10Aw1,
  viatomPf10Aw1Device,
  viatomPf10Aw1RecordingDevice,
  type ViatomPf10Aw1Options,
  type ViatomPf10Aw1RecordingOptions,
  type ViatomPf10Aw1Model,
} from "../dist/local/viatom/pf10aw1.js";
declare const options: ViatomPf10Aw1Options,
  policy: ViatomPf10Aw1RecordingOptions;
const d = createHealthApi({
  ox: viatomPf10Aw1Device(
    { heartRate: true, ppg: true, profile: true },
    options,
  ),
}).device("ox");
await d.start({});
const hr = await d.getHeartRate();
if (hr.status === "ok") {
  const values: Uint8Array = hr.data.heartRate.values;
  const valid: "not-specified" = hr.data.heartRate.parameters.validity;
  void [values, valid];
}
const profile = await d.getProfile();
if (profile.status === "ok") {
  const model: ViatomPf10Aw1Model = profile.data.profile.model;
  void model;
}
const n = d.api.connection(),
  config = await n.getConfig(),
  files = await n.listFiles(),
  identity = await n.getInfo();
const utc: number = config.data.sdkUtcSigned,
  language: number = config.data.languageRaw,
  family: "pf10aw1" = config.frame.family,
  command: number = config.frame.command,
  fileVersion: number = identity.data.fileVersion;
const name: string | null = files.data.entries[0].requestName;
void [utc, language, family, command, fileVersion, name];
const stored = createHealthApi({
  rec: viatomPf10Aw1RecordingDevice(
    { oxygenSaturation: true, profile: true },
    {
      ...policy,
      source: options.source,
      native: { ...options, fileName: "rec-1" },
    },
  ),
}).device("rec");
await stored.start({});
const oxygen = await stored.getOxygenSaturation();
if (oxygen.status === "ok") {
  const values: Uint8Array = oxygen.data.oxygenSaturation.values;
  void values;
}
const receipt = stored.api.connection().acquisition();
if (receipt) {
  const done: true = receipt.download.complete;
  const selected: "pf10aw1-sdk139" = receipt.metadata.profile;
  void [done, selected];
}
// @ts-expect-error Classic model has a different protocol.
createViatomPf10Aw1({ ...options, model: "PF-10AW1" });
// @ts-expect-error Explicit request-counter contract required.
createViatomPf10Aw1({ ...options, responseCounter: undefined });
// @ts-expect-error Selected getter hints only.
d.getOxygenSaturation();
// @ts-expect-error No invented shared alias.
d.specific;
// @ts-expect-error These stored files have no PPG waveform.
stored.getPpg();
viatomPf10Aw1RecordingDevice(
  { heartRate: true },
  {
    ...policy,
    // @ts-expect-error File edition pins are required.
    expectedMagic: undefined,
    source: options.source,
    bytes: new Uint8Array(),
  },
);
