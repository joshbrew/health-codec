import { createHealthApi } from "../dist/api/index.js";
import {
  philipsEventsDevice,
  connectPhilipsEvents,
  philipsEvents,
  createPhilipsCard,
  type PhilipsEventBatch,
  type PhilipsEventProfile,
} from "../dist/files/philips-pap.js";
import type { HealthEvent, HealthEventBatch } from "../dist/api/types.js";
declare const bytes: Uint8Array;
const source = {
  targetUserId: "u",
  connectionId: "card",
  deviceId: "selected-pap",
  transport: "file",
};
const pap = createHealthApi({
  events: philipsEventsDevice("f0v6", {
    source,
    expected: { sessionId: 123 } as const,
    open: () => ({ input: bytes }),
  }),
}).device("events");
await pap.start(undefined);
const r = await pap.getEvents();
if (r.status === "ok") {
  const events: readonly HealthEvent[] = r.data.events.data.events;
  const done: boolean = r.data.events.done;
  const sourceOwner: string = r.raw.source.targetUserId;
  if (r.raw.chunk) {
    const version: 3 = r.raw.chunk.header.fileVersion;
    const family: 0 = r.raw.chunk.header.family;
    const generation: 6 = r.raw.chunk.header.familyVersion;
    const ext: 2 = r.raw.chunk.header.extension;
    const session: 123 = r.raw.chunk.header.sessionId;
    void [version, family, generation, ext, session];
  }
  for (const record of r.data.events.raw) {
    if (record.value.kind === "periodic-breathing") {
      const duration: number = record.value.durationSeconds;
      void duration;
    }
    if (record.value.kind === "pressure-pulse") {
      const duration: null = record.value.durationSeconds;
      void duration;
    }
    if (record.value.kind === "clock-adjustment-candidate") {
      const word: number = record.value.candidateSignedSeconds;
      void word;
    }
    const nullable: number | null = record.timing.onsetSeconds;
    void nullable;
  }
  void [events, done, sourceOwner];
}
const profile = await pap.getProfile();
if (profile.status === "ok" && profile.data.profile) {
  const native: PhilipsEventBatch<"f0v6"> = profile.data.profile;
  void native;
}
// @ts-expect-error Vendor pressure-adjustment records are not acquired pressure waveforms.
pap.getPressure();
// @ts-expect-error Native event flags do not infer sleep.
pap.getSleep();
// @ts-expect-error Canonical native tools only.
pap.specific;
const c = connectPhilipsEvents(
  "f0v2",
  undefined,
  { source, open: () => ({ input: bytes }) },
  new AbortController().signal,
);
await c.ready;
const version: 2 | undefined = c.metadata().firstHeader?.fileVersion;
const generation: 2 | undefined = c.metadata().firstHeader?.familyVersion;
const native = await c.read();
const projected: HealthEventBatch = philipsEvents(native);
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
const d = createHealthApi({
  pap: card.eventsDevice("P0/00000010.002", "f0v4"),
}).device("pap");
const cardEvents = await d.getEvents();
if (cardEvents.status === "ok" && cardEvents.raw.chunk) {
  const fv: 4 = cardEvents.raw.chunk.header.familyVersion;
  void fv;
}
// @ts-expect-error Ambiguous actual F0V3 events do not silently alias F0V2.
const unsupported: PhilipsEventProfile = "f0v3";
void [version, generation, projected, unsupported];
await c.close();
