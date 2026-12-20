import { createHealthApi } from "../dist/api/index.js";
import {
  philipsEventsDevice,
  connectPhilipsEvents,
  philipsEvents,
  createPhilipsCard,
  type PhilipsEventBatch,
  type PhilipsVentilatorIntervalStatistics,
  type PhilipsVentilatorTimedEventValue,
} from "../dist/files/philips-pap.js";
import type { HealthEvent } from "../dist/api/types.js";
declare const bytes: Uint8Array;
const source = {
  targetUserId: "u",
  connectionId: "card",
  deviceId: "vent",
  transport: "file",
};
const options = { source, open: () => ({ input: bytes }) };
const api = createHealthApi({
  old: philipsEventsDevice("f3v0", options),
  sixty: philipsEventsDevice("f3v3", options),
  ds: philipsEventsDevice("f3v6", {
    ...options,
    expected: { sessionId: 123 } as const,
  }),
});
const r = await api.device("old").getEvents();
if (r.status === "ok") {
  const empty: readonly [] = r.raw.eventBatch!.events;
  const header: 1 | undefined = r.raw.chunk?.header.headerType;
  const layout: "interval-v2" | undefined = r.raw.chunk?.header.layout;
  for (const record of r.data.events.raw) {
    const code: null = record.code;
    const length: 16 = record.length;
    const noOnset: null = record.timing.onsetSeconds;
    const noSum: null = record.timing.knownDeltaSumSeconds;
    const interval: 120 = record.interval.nominalDurationSeconds;
    const stats: PhilipsVentilatorIntervalStatistics<"f3v0"> = record.value;
    const gain: 0.1 = stats.ipapAverage.gain;
    const absent: null = stats.unintentionalLeak;
    const alarm: boolean = stats.alarms.apnea;
    const reserved: number = stats.reservedByte12;
    // @ts-expect-error An interval count is not a timed-breath record.
    const impossible: "timed-breath" = record.value.kind;
    void [
      code,
      length,
      noOnset,
      noSum,
      interval,
      gain,
      absent,
      alarm,
      reserved,
      impossible,
    ];
  }
  void [empty, header, layout];
}
const n = await api.device("sixty").getProfile();
if (n.status === "ok" && n.data.profile) {
  const batch: PhilipsEventBatch<"f3v3"> = n.data.profile;
  const clock: "native-chunk-nominal-intervals" = batch.timeline.clock;
  const noSum: null = batch.timeline.knownDeltaSumSeconds;
  for (const record of batch.records) {
    const apnea: null = record.value.alarms.apnea;
    const leak: "L/min" = record.value.unintentionalLeak.unit;
    const reserved: null = record.value.reservedByte12;
    void [apnea, leak, reserved];
  }
  void [clock, noSum];
}
const d = await api.device("ds").getEvents();
if (d.status === "ok") {
  const events: readonly HealthEvent[] = d.data.events.data.events;
  const header: 0 | undefined = d.raw.chunk?.header.headerType;
  const family: 3 | undefined = d.raw.chunk?.header.family;
  const generation: 6 | undefined = d.raw.chunk?.header.familyVersion;
  const session: 123 | undefined = d.raw.chunk?.header.sessionId;
  for (const record of d.data.events.raw) {
    const code: number = record.code;
    const pair: number = record.headerPairIndex;
    if (record.value.kind === "ventilator-statistics") {
      const gain: 0.125 = record.value.ipapAverage.gain;
      const unknown: number = record.value.flowCandidateDigital;
      void [gain, unknown];
    }
    if (record.value.kind === "alarm") {
      const name: "apnea" | "low-minute-ventilation" = record.value.name;
      void name;
    }
    if (record.value.kind === "timed-breath") {
      const duration: number = record.value.durationMilliseconds;
      void duration;
    }
    void [code, pair];
  }
  void [events, header, family, generation, session];
}
// @ts-expect-error Event statistics are not an acquired-pressure waveform getter.
api.device("old").getPressure();
const native = connectPhilipsEvents(
  "f3v3",
  undefined,
  options,
  new AbortController().signal,
);
await native.ready;
const layout: "interval-v2" | undefined = native.metadata().firstHeader?.layout;
const projected = philipsEvents(await native.read());
for (const record of projected.raw) {
  const code: null = record.code;
  void code;
}
await native.close();
const card = createPhilipsCard(
  [
    {
      path: "P0/00000010.002",
      size: bytes.length,
      open: () => ({ input: bytes }),
    },
  ],
  { source },
);
const c = createHealthApi({
  vent: card.eventsDevice("P0/00000010.002", "f3v0"),
}).device("vent");
const fromCard = await c.getProfile();
if (fromCard.status === "ok" && fromCard.data.profile) {
  const noSum: null = fromCard.data.profile.timeline.knownDeltaSumSeconds;
  void noSum;
}
declare const value: PhilipsVentilatorTimedEventValue;
if (value.kind === "ventilator-statistics") {
  const gain: 0.125 = value.epapAverage.gain;
  void gain;
}
void layout;
