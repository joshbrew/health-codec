import { createHealthApi } from "../dist/api/index.js";
import {
  philipsReportsDevice,
  connectPhilipsReports,
  createPhilipsCard,
  philipsReportSettingCodes,
  type PhilipsReportBatch,
  type PhilipsReportSettings,
  type PhilipsSettingValue,
} from "../dist/files/philips-pap.js";
declare const bytes: Uint8Array;
const source = {
  targetUserId: "u",
  connectionId: "card",
  deviceId: "selected-pap",
  transport: "file",
};
const api = createHealthApi({
  pap: philipsReportsDevice("summary", "f0v6", {
    source,
    expected: { sessionId: 123 } as const,
    open: () => ({ input: bytes }),
  }),
});
const pap = api.device("pap");
await pap.start(undefined);
const reading = await pap.getProfile();
if (reading.status === "ok" && reading.data.profile) {
  const report: PhilipsReportBatch<"summary", "f0v6"> = reading.data.profile;
  const family: 0 = reading.raw.chunk!.header.family;
  const generation: 6 = reading.raw.chunk!.header.familyVersion;
  const version: 3 = reading.raw.chunk!.header.fileVersion;
  const extension: 1 = reading.raw.chunk!.header.extension;
  const session: 123 = reading.raw.chunk!.header.sessionId;
  const duration: null = report.timeline.verifiedSessionDurationSeconds;
  for (const record of report.records) {
    if (record.kind === "settings") {
      const settings: PhilipsReportSettings<"f0v6"> = record.settings;
      const positions: readonly number[] | undefined =
        settings.byCode[philipsReportSettingCodes.flexMode];
      for (const setting of settings.entries) {
        const value: PhilipsSettingValue = setting.value;
        if (value.kind === "bilevel-pressure") {
          const unit: "cmH2O" = value.pressureSupport.unit;
          const gain: 0.1 = value.pressureSupport.gain;
          const scalar: number = value.pressureSupport.value;
          void [unit, gain, scalar];
        }
        if (value.kind === "ez-start") {
          const unknown: null = value.enabled;
          const note: "ambiguous-in-reference" = value.interpretation;
          void [unknown, note];
        }
        if (value.kind === "humidifier") {
          const present: boolean | null = value.humidifier.present;
          const raw: Uint8Array = value.humidifier.raw;
          void [present, raw];
        }
      }
      void positions;
    }
    if ("deltaSeconds" in record) {
      const offset: number | null = record.relativeSeconds;
      const delta: number = record.deltaSeconds;
      void [offset, delta];
    }
  }
  void [family, generation, version, extension, session, duration];
}
// @ts-expect-error Reported settings are not measured mask-pressure signals.
pap.getPressure();
// @ts-expect-error These records do not infer sleep.
pap.getSleep();
// @ts-expect-error Clinical event decoding is a separate selected adapter.
pap.getEvents();
// @ts-expect-error Canonical native tools only.
pap.specific;
const native = connectPhilipsReports(
  "compliance",
  "f0v6",
  undefined,
  { source, open: () => ({ input: bytes }) },
  new AbortController().signal,
);
await native.ready;
const ext: 0 | undefined = native.metadata().firstHeader?.extension;
const card = createPhilipsCard(
  [
    {
      path: "P0/00000010.000",
      size: bytes.length,
      open: () => ({ input: bytes }),
    },
  ],
  { source },
);
const common = createHealthApi({
  compliance: card.reportsDevice("P0/00000010.000", "compliance", "f0v6"),
}).device("compliance");
const result = await common.getProfile();
if (result.status === "ok" && result.data.profile) {
  const kind: "compliance" = result.data.profile.format;
  void kind;
}
// @ts-expect-error Usage-only F0V5 does not expose a summary decoder.
philipsReportsDevice("summary", "f0v5", {
  source,
  open: () => ({ input: bytes }),
});
void ext;
await native.close();
