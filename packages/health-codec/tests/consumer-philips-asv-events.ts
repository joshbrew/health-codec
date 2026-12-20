import { createHealthApi } from "../dist/api/index.js";
import {
  philipsEventsDevice,
  connectPhilipsEvents,
  philipsEvents,
  createPhilipsCard,
  type PhilipsAsvEventValue,
  type PhilipsAsvStatistics,
  type PhilipsEventBatch,
} from "../dist/files/philips-pap.js";
import type { HealthEvent } from "../dist/api/types.js";
declare const bytes: Uint8Array;
const source = {
  targetUserId: "u",
  connectionId: "card",
  deviceId: "asv",
  transport: "file",
};
const options = { source, open: () => ({ input: bytes }) };
const api = createHealthApi({
  old: philipsEventsDevice("f5v0", options),
  newer: philipsEventsDevice("f5v2", options),
  ds: philipsEventsDevice("f5v3", {
    ...options,
    expected: { sessionId: 123 } as const,
  }),
});
const old = api.device("old");
const r = await old.getEvents();
if (r.status === "ok") {
  const events: readonly HealthEvent[] = r.data.events.data.events;
  const family: 5 | undefined = r.raw.chunk?.header.family;
  for (const record of r.data.events.raw) {
    const pair: null = record.headerPairIndex;
    if (record.value.kind === "asv-statistics") {
      const stats: PhilipsAsvStatistics<"f5v0"> = record.value;
      const gain: 0.1 = stats.ipapAverage.gain;
      const absent: null = stats.unintentionalLeak;
      const tidalGain: 10 = stats.tidalVolume.gain;
      const units: "mL" = stats.tidalVolume.unit;
      void [gain, absent, tidalGain, units];
    }
    if (record.value.kind === "legacy-humidifier") {
      const layout: "series50" = record.value.humidifier.layout;
      void layout;
    }
    void pair;
  }
  void [family, events];
}
const n = await api.device("newer").getEvents();
if (n.status === "ok")
  for (const record of n.data.events.raw) {
    if (record.value.kind === "asv-statistics") {
      const gain: 0.125 = record.value.ipapAverage.gain;
      const leakUnit: "L/min" = record.value.unintentionalLeak.unit;
      void [gain, leakUnit];
    }
    if (record.value.kind === "timed-breath") {
      const gain: 0.1 = record.value.durationGain;
      const milliseconds: number = record.value.durationMilliseconds;
      void [gain, milliseconds];
    }
  }
const ds = await api.device("ds").getProfile();
if (ds.status === "ok" && ds.data.profile) {
  const native: PhilipsEventBatch<"f5v3"> = ds.data.profile;
  const generation: 3 | undefined = ds.raw.chunk?.header.familyVersion;
  const session: 123 | undefined = ds.raw.chunk?.header.sessionId;
  for (const record of native.records) {
    const pair: number = record.headerPairIndex;
    if (record.value.kind === "pressure-adjustment-candidate") {
      const unresolved: "unresolved" = record.value.interpretation;
      void unresolved;
    }
    void pair;
  }
  void [generation, session];
}
const unsupportedPulse: PhilipsAsvEventValue<"f5v0"> = {
  // @ts-expect-error There is no F5V0 active pressure-pulse record.
  kind: "pressure-pulse",
  digital: 1,
  durationSeconds: null,
};
const unsupportedLeak: PhilipsAsvEventValue<"f5v2"> = {
  // @ts-expect-error F5V2 has no active large-leak event record.
  kind: "large-leak",
  durationWord: 1,
  durationMultiplier: 2,
  durationSeconds: 2,
  lagSeconds: 1,
};
// @ts-expect-error Event statistics do not create an acquired pressure waveform getter.
old.getPressure();
const native = connectPhilipsEvents(
  "f5v1",
  undefined,
  options,
  new AbortController().signal,
);
const family: 5 | undefined = native.metadata().firstHeader?.family;
const reading = await native.read();
const common = philipsEvents(reading);
for (const record of common.raw)
  if (record.value.kind === "epap-adjustment") {
    const gain: 0.1 = record.value.pressure.gain;
    void gain;
  }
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
const fromCard = createHealthApi({
  asv: card.eventsDevice("P0/00000010.002", "f5v3"),
}).device("asv");
const c = await fromCard.getEvents();
if (c.status === "ok")
  for (const record of c.data.events.raw)
    if (record.value.kind === "asv-statistics") {
      const gain: 0.125 = record.value.ipapAverage.gain;
      void gain;
    }
void [unsupportedPulse, unsupportedLeak, family];
