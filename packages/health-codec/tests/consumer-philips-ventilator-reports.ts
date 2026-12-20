import { createHealthApi } from "../dist/api/index.js";
import {
  philipsReportsDevice,
  connectPhilipsReports,
  createPhilipsCard,
  type PhilipsVentilatorFixedSettings,
  type PhilipsVentilatorTaggedSettings,
  type PhilipsReportSettings,
  type PhilipsVentilatorHumidifier3,
  type PhilipsHumidifier50,
  type PhilipsReportProfileFor,
} from "../dist/files/philips-pap.js";
declare const bytes: Uint8Array;
const source = {
  targetUserId: "u",
  connectionId: "card",
  deviceId: "vent",
  transport: "file",
};
const options = { source, open: () => ({ input: bytes }) };
const api = createHealthApi({
  old: philipsReportsDevice("summary", "f3v0", options),
  sixty: philipsReportsDevice("summary", "f3v3", options),
  ds: philipsReportsDevice("summary", "f3v6", options),
});
const old = api.device("old");
const r = await old.getProfile();
if (r.status === "ok" && r.data.profile) {
  const family: 3 | undefined = r.raw.chunk?.header.family;
  const fileVersion: 2 | undefined = r.raw.chunk?.header.fileVersion;
  const clock: "native-chunk-reported-relative-seconds" =
    r.data.profile.timeline.clock;
  const noSum: null = r.data.profile.timeline.knownDeltaSumSeconds;
  const last: number | null = r.data.profile.timeline.reportedLastWord16;
  for (const record of r.data.profile.records) {
    const pair: null = record.headerPairIndex;
    if (record.kind === "equipment-on") {
      const s: PhilipsVentilatorFixedSettings<"f3v0"> = record.settings;
      const same: PhilipsReportSettings<"f3v0"> = s;
      const prefix: number = same.insertedPrefixByte;
      const gain: 0.1 = same.pressure.epapSlot.gain;
      const humidity: PhilipsHumidifier50 = same.humidifier;
      const menu: null = same.menu;
      // @ts-expect-error Fixed F3 has no synthetic TLV dictionary.
      same.byCode;
      void [prefix, gain, humidity, menu];
    }
    if (record.kind === "mask-on") {
      const raw: number = record.reportedWord16;
      const candidate: number = record.word24Candidate;
      // @ts-expect-error Reported absolute words are not deltas.
      record.deltaSeconds;
      void [raw, candidate];
    }
    void pair;
  }
  void [family, fileVersion, clock, noSum, last];
}
const n = await api.device("sixty").getProfile();
if (n.status === "ok" && n.data.profile)
  for (const record of n.data.profile.records)
    if (record.kind === "equipment-on") {
      const humidity: PhilipsVentilatorHumidifier3 = record.settings.humidifier;
      const prefix: null = record.settings.insertedPrefixByte;
      const level: 1 | null = record.settings.menu.resistanceLevel;
      const interpretation: "unresolved" =
        record.settings.alarms.interpretation;
      const seconds: null = record.settings.alarms.apneaSeconds;
      void [humidity, prefix, level, interpretation, seconds];
    }
const ds = await api.device("ds").getProfile();
if (ds.status === "ok" && ds.data.profile) {
  const clock: "native-chunk-relative-delta-seconds" =
    ds.data.profile.timeline.clock;
  const sum: number = ds.data.profile.timeline.knownDeltaSumSeconds;
  for (const record of ds.data.profile.records) {
    const pair: number = record.headerPairIndex;
    if (record.kind === "settings") {
      const s: PhilipsVentilatorTaggedSettings = record.settings;
      for (const entry of s.entries)
        if (entry.value.kind === "pressure") {
          const gain: 0.125 = entry.value.pressure.gain;
          void gain;
        }
    }
    if (record.kind === "mask-on") {
      const delta: number = record.deltaSeconds;
      void delta;
    }
    void pair;
  }
  void [clock, sum];
}
// @ts-expect-error No selected F3 compliance format.
const bad: PhilipsReportProfileFor<"compliance"> = "f3v6";
// @ts-expect-error Reported settings do not provide an acquired pressure getter.
old.getPressure();
const native = connectPhilipsReports(
  "summary",
  "f3v3",
  undefined,
  options,
  new AbortController().signal,
);
await native.ready;
const family: 3 | undefined = native.metadata().firstHeader?.family;
await native.close();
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
  vent: card.reportsDevice("P0/00000010.001", "summary", "f3v6"),
}).device("vent");
const cardReading = await c.getProfile();
if (cardReading.status === "ok" && cardReading.raw.chunk) {
  const v: 6 = cardReading.raw.chunk.header.familyVersion;
  void v;
}
void [bad, family];
