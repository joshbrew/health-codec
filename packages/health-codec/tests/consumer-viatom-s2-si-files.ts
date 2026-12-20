import { createHealthApi } from "../dist/api/index.js";
import {
  createViatomS2File,
  viatomS2RecordingDevice,
  viatomS2SleepRecordingDevice,
  type ViatomS2FileOptions,
} from "../dist/local/viatom/oxy-s2.js";
import {
  createViatomSiFile,
  viatomSiRecordingDevice,
  type ViatomSiFileOptions,
} from "../dist/local/viatom/oxy-si.js";
declare const modern: Extract<ViatomS2FileOptions, { wireFamily: "oxy2" }>;
declare const classic: Extract<ViatomS2FileOptions, { wireFamily: "oxy" }>;
declare const si: ViatomSiFileOptions<"Si PO2">;
declare const bytes: Uint8Array;
const files = createViatomSiFile(si);
await files.ready;
const m = files.metadata(),
  label: "Si PO2" = m.model,
  id: 130 = m.sdkModelId,
  wire: "oxy" = m.family;
const json = await files.getInfo(),
  serial: string | number | undefined = json.SN;
void [label, id, wire, serial];
const sleepPolicy = {
  profile: "oxy-s2-sleep-stored-sdk139",
  layout: "trailer88",
  expectedVersion: 7,
  expectedType: 3,
  expectedDeviceModel: 199,
  expectedChannelType: 5,
  expectedChannelBytes: 4,
  checksum: "preserve",
} as const;
const sleep = createHealthApi({
  sleep: viatomS2SleepRecordingDevice(
    { sleep: true, profile: true },
    {
      ...sleepPolicy,
      source: modern.source,
      native: { ...modern, fileName: "20260102030405" },
    },
  ),
}).device("sleep");
await sleep.start({});
const h = await sleep.getProfile();
if (h.status === "ok") {
  const label: "BBSM S2" = h.data.profile.model,
    id: 65 = h.data.profile.sdkModelId;
  void [label, id];
}
const s = await sleep.getSleep();
if (s.status === "ok") {
  const status: Uint8Array = s.data.sleep.samples.sleepStatusRaw;
  void status;
  if (s.raw.kind === "oxy-sleep-data") {
    const raw: Uint8Array = s.raw.block.data.raw;
    void raw;
  }
}
const stored = createHealthApi({
  d: viatomSiRecordingDevice(
    { heartRate: true, profile: true },
    {
      profile: "oxy-si-classic40-stored-sdk139",
      model: "Si PO2",
      expectedVersion: 3,
      source: si.source,
      bytes,
    },
  ),
}).device("d");
await stored.start({});
const p = await stored.getProfile();
if (p.status === "ok") {
  const label: "Si PO2" = p.data.profile.model,
    id: 130 = p.data.profile.sdkModelId,
    family: "oxy" = p.data.profile.recording.family;
  void [label, id, family];
}
const r = await stored.getHeartRate();
if (r.status === "ok") {
  const values: Uint16Array = r.data.heartRate.values;
  void values;
}
stored.api.connection().acquisition();
stored.api.connection().readBlock();
// @ts-expect-error No sleep timeline is invented from classic Oxy40 rows.
stored.getSleep();
// @ts-expect-error Si file channel uses classic JSON INFO,not binary box INFO.
createViatomSiFile({ ...si, expectedInfoPayload: bytes });
// @ts-expect-error Si file route cannot select E8FB.
createViatomSiFile({ ...si, wireFamily: "oxy2" });
viatomS2SleepRecordingDevice(
  { sleep: true },
  {
    ...sleepPolicy,
    source: classic.source,
    // @ts-expect-error S2 classic files have a different body/workflow.
    native: { ...classic, fileName: "capture" },
  },
);
viatomS2RecordingDevice(
  // @ts-expect-error Classic stored policy cannot advertise getSleep.
  { sleep: true },
  {
    profile: "oxy-s2-classic40-stored-sdk139",
    expectedVersion: 3,
    source: classic.source,
    bytes,
  },
);
const s2 = createViatomS2File(modern);
const model: "BBSM S2" = s2.metadata().model;
void model;

const binary = await s2.getInfo(),
  binarySerial: string = binary.serial,
  modernWire: "oxy2" = s2.metadata().family;
void [binarySerial, modernWire];
