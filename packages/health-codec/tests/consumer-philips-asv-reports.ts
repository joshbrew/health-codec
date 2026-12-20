import { createHealthApi } from "../dist/api/index.js";
import {
  philipsReportsDevice,
  connectPhilipsReports,
  createPhilipsCard,
  type PhilipsAsvFixedSettings,
  type PhilipsAsvTaggedSettings,
  type PhilipsReportSettings,
  type PhilipsHumidifier50,
  type PhilipsHumidifier60,
} from "../dist/files/philips-pap.js";
declare const bytes: Uint8Array;
const source = {
  targetUserId: "u",
  connectionId: "card",
  deviceId: "asv",
  transport: "file",
};
const options = { source, open: () => ({ input: bytes }) };
const api = createHealthApi({
  old: philipsReportsDevice("summary", "f5v0", options),
  newer: philipsReportsDevice("summary", "f5v2", options),
  ds: philipsReportsDevice("summary", "f5v3", options),
});
const old = api.device("old");
const r = await old.getProfile();
if (r.status === "ok" && r.data.profile) {
  const family: 5 = r.raw.chunk!.header.family;
  const version: 2 = r.raw.chunk!.header.fileVersion;
  for (const record of r.data.profile.records) {
    const pair: null = record.headerPairIndex;
    if (record.kind === "equipment-on") {
      const s: PhilipsAsvFixedSettings<"f5v0"> = record.settings;
      const same: PhilipsReportSettings<"f5v0"> = s;
      const gain: 0.1 = same.pressure.maximumPressure.gain;
      const humidifier: PhilipsHumidifier50 = same.humidifier;
      const absent: null = same.mode.mode;
      // @ts-expect-error Fixed ASV settings have no pseudo-TLV index.
      same.byCode;
      void [gain, humidifier, absent];
    }
    void pair;
  }
  void [family, version];
}
const n = await api.device("newer").getProfile();
if (n.status === "ok" && n.data.profile)
  for (const record of n.data.profile.records)
    if (record.kind === "equipment-on") {
      const gain: 0.125 = record.settings.pressure.epapMinimum.gain;
      const humidifier: PhilipsHumidifier60 = record.settings.humidifier;
      void [gain, humidifier];
    }
const ds = api.device("ds");
const d = await ds.getProfile();
if (d.status === "ok" && d.data.profile)
  for (const record of d.data.profile.records) {
    const pair: number = record.headerPairIndex;
    if (record.kind === "settings") {
      const s: PhilipsAsvTaggedSettings = record.settings;
      const mode: "asv" | null = s.mode.mode;
      for (const entry of s.entries)
        if (entry.value.kind === "asv-pressure") {
          const gain: 0.125 = entry.value.maximumPressure.gain;
          const inferred: null = entry.value.inferredIpapMaximum;
          void [gain, inferred];
        }
      void mode;
    }
    if (record.kind === "alarms")
      for (const entry of record.alarms.entries)
        if (entry.value.kind === "disconnect-alarm") {
          const seconds: number | null = entry.value.seconds;
          void seconds;
        }
    void pair;
  }
// @ts-expect-error ASV has no selected compliance format.
philipsReportsDevice("compliance", "f5v3", options);
// @ts-expect-error Reported settings are not measured pressure APIs.
old.getPressure();
const native = connectPhilipsReports(
  "summary",
  "f5v1",
  undefined,
  options,
  new AbortController().signal,
);
const family: 5 | undefined = native.metadata().firstHeader?.family;
void family;
const card = createPhilipsCard(
  [
    {
      path: "P0/00000010.001",
      size: bytes.length,
      open: () => ({ input: bytes }),
    },
  ],
  { source },
);
const c = createHealthApi({
  asv: card.reportsDevice("P0/00000010.001", "summary", "f5v3"),
}).device("asv");
const cr = await c.getProfile();
if (cr.status === "ok" && cr.raw.chunk) {
  const fv: 3 = cr.raw.chunk.header.familyVersion;
  void fv;
}
