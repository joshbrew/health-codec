import { createHealthApi } from "../dist/api/index.js";
import {
  philipsReportsDevice,
  connectPhilipsReports,
  createPhilipsCard,
  type PhilipsFixedReportSettings,
  type PhilipsReportSettings,
  type PhilipsHumidifier50,
  type PhilipsHumidifier60,
} from "../dist/files/philips-pap.js";
declare const bytes: Uint8Array;
const source = {
  targetUserId: "u",
  connectionId: "card",
  deviceId: "selected-pap",
  transport: "file",
};
const api = createHealthApi({
  old: philipsReportsDevice("summary", "f0v2", {
    source,
    open: () => ({ input: bytes }),
  }),
  newer: philipsReportsDevice("summary", "f0v4", {
    source,
    open: () => ({ input: bytes }),
  }),
  dorma: philipsReportsDevice("compliance", "f0v5", {
    source,
    open: () => ({ input: bytes }),
  }),
});
const old = api.device("old");
await old.start(undefined);
const r = await old.getProfile();
if (r.status === "ok" && r.data.profile) {
  const fv: 2 = r.raw.chunk!.header.familyVersion,
    version: 2 = r.raw.chunk!.header.fileVersion;
  for (const record of r.data.profile.records) {
    const pair: null = record.headerPairIndex;
    if (record.kind === "equipment-on") {
      const fixed: PhilipsFixedReportSettings<"f0v2"> = record.settings;
      const same: PhilipsReportSettings<"f0v2"> = fixed;
      const layout: "fixed" = same.layout,
        encoding: "f0v23" = same.encoding;
      const humidifier: PhilipsHumidifier50 = same.humidifier;
      const noDuration: null = same.autoTrialDurationRaw;
      // @ts-expect-error Fixed bytes have no fabricated TLV tag dictionary.
      same.byCode;
      void [layout, encoding, humidifier, noDuration];
    }
    void pair;
  }
  void [fv, version];
}
const newer = api.device("newer");
const n = await newer.getProfile();
if (n.status === "ok" && n.data.profile)
  for (const record of n.data.profile.records) {
    if (record.kind === "equipment-on") {
      const humidifier: PhilipsHumidifier60 = record.settings.humidifier;
      const byte: number = record.settings.autoTrialDurationRaw;
      const diameter: 15 | 22 | null =
        record.settings.menu.hoseDiameterMillimeters;
      void [humidifier, byte, diameter];
    }
  }
const dorma = api.device("dorma");
const d = await dorma.getProfile();
if (d.status === "ok" && d.data.profile)
  for (const record of d.data.profile.records) {
    if (record.kind === "equipment-on") {
      const absent: null = record.settings.menu;
      const duration: null = record.settings.autoTrialDurationDays;
      void [absent, duration];
    }
  }
// @ts-expect-error F0V5 has no selected summary route.
philipsReportsDevice("summary", "f0v5", {
  source,
  open: () => ({ input: bytes }),
});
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
const selected = createHealthApi({
  p: card.reportsDevice("P0/00000010.001", "summary", "f0v3"),
}).device("p");
const p = await selected.getProfile();
if (p.status === "ok" && p.raw.chunk) {
  const actual: 3 = p.raw.chunk.header.familyVersion;
  void actual;
}
// @ts-expect-error Reported settings do not create measured pressure APIs.
old.getPressure();
const native = connectPhilipsReports(
  "compliance",
  "f0v4",
  undefined,
  { source, open: () => ({ input: bytes }) },
  new AbortController().signal,
);
await native.ready;
const version: 2 | undefined = native.metadata().firstHeader?.fileVersion;
void version;
await native.close();
