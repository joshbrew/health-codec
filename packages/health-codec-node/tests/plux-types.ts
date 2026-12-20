import {
  connectPlux,
  pluxDevice,
  pluxEvents,
  type PluxNodeOptions,
  type PluxSensor,
  type PluxControlReceipt,
} from "health-codec-node/plux";
import { createHealthApi } from "health-codec/api";
declare const native: PluxNodeOptions;
const c = await connectPlux(native);
const sensors: ReadonlyMap<number, PluxSensor> = await c.getSensors();
await c.start({
  baseFreq: 1000,
  sources: [
    { port: 3, freqDivisor: 2 },
    { port: 9, chMask: 3 },
  ],
});
const raw = await c.read();
const samples: Uint16Array = raw.samples;
const sequence: bigint = raw.sequences[0];
void [sensors, samples, sequence];
const d = createHealthApi({
  p: pluxDevice(
    {
      eeg: [{ port: 3, channel: 0 }],
      nirs: [
        { port: 9, channel: 0 },
        { port: 9, channel: 1 },
      ],
      events: true,
    },
    {
      ...native,
      source: {
        targetUserId: "u",
        connectionId: "c",
        deviceId: "p",
        transport: "native",
      },
      acquisition: {
        baseFreq: 1000,
        sources: [{ port: 3 }, { port: 9, chMask: 3 }],
      },
    },
  ),
}).device("p");
await d.start({});
const eeg = await d.getEeg();
if (eeg.status === "ok") {
  const v: Uint16Array = eeg.data.eeg.channels[0].values;
  const fresh: Uint8Array = eeg.data.eeg.channels[0].updated;
  void [v, fresh];
}
const memory = await c.getSessions();
const exact: number | bigint = memory[0].nFrames;
void exact;
const outputReceipt: PluxControlReceipt<"setDOut"> = await c.setDOut(true);
const requestedState: boolean = outputReceipt.request.state;
const calendar = await c.getTime();
await c.setTime(calendar);
await c.addSchedule({
  startTime: 1,
  baseFreq: 0.125,
  sources: [{ port: 3 }],
  nSessions: 1,
  repeatPeriod: 0,
});
await c.deleteSchedule(1);
await c.stopSessionAcq();
await c.deleteAllSchedules();
await c.deleteAllSessions();
const resetReceipt = await c.reset();
const returned: true = resetReceipt.sdkReturned;
void [requestedState, returned, resetReceipt.close.processExited];
await d.command("setDOut", { state: true });
await d.command("stop");
const nativeRead = await d.command("read", { maxFrames: 4 });
if (nativeRead.status === "ok") {
  const nativeSamples: Uint16Array = nativeRead.data.samples;
  void nativeSamples;
}
await d.command("setTime", calendar);
await d.command("addSchedule", {
  startTime: 1,
  baseFreq: 1000,
  sources: [{ port: 3 }],
});
await d.command("deleteSchedule", { startTime: 1 });
await d.command("deleteAllSchedules");
await d.command("deleteAllSessions", { signal: new AbortController().signal });
await d.command("stopSessionAcq");
await d.command("start");
await d.command("reset");
// @ts-expect-error Digital output is a boolean,not a numeric byte or string.
c.setDOut(1);
c.addSchedule({
  startTime: 1,
  baseFreq: 1000,
  sources: [{ port: 3 }],
  // @ts-expect-error Only the canonical SDK1.10 schedule fields are accepted.
  nRepeats: 0,
});
c.addSchedule({
  startTime: 1,
  baseFreq: 1000,
  sources: [{ port: 3 }],
  // @ts-expect-error Unsupported repeated recording is not advertised.
  nSessions: 2,
});
await d.command("describe");
await d.command("getBattery");
// @ts-expect-error Setup is pinned;native selectors cannot be changed per participant request.
d.start({ path: "other" });
// @ts-expect-error No cloud login exists on this native SDK handle.
c.login();
// @ts-expect-error Unverified parameter payload dispatch remains unavailable.
d.command("setParameter", { port: 9, index: 3, data: new Uint8Array(2) });
// @ts-expect-error ADC widths remain8 or16.
c.start({ baseFreq: 1000, sources: [{ port: 1, nBits: 24 }] });
const events = pluxEvents(raw, {
  targetUserId: "u",
  connectionId: "c",
  deviceId: "p",
  transport: "native",
});
void events;
const selectedSession = (await c.getSessions())[0];
const prepared = await c.startReplay(selectedSession, { initialFrame: 5n });
const expectedFrame: bigint = prepared.initialFrame;
const historical = await c.read();
if (historical.replay) {
  const notices = historical.liveEvents;
  const offset: number | null = historical.replay.startTime.utcOffsetSeconds;
  const clock: "stored-session-frame-sequence-no-utc" = historical.clock;
  void [notices, offset, clock];
}
const storedDevice = pluxDevice(
  { eeg: [{ port: 3, channel: 0 }], events: true },
  {
    ...native,
    deviceClass: "MemoryDev",
    source: {
      targetUserId: "u",
      connectionId: "stored",
      deviceId: "p",
      transport: "native",
    },
    replay: { session: selectedSession, initialFrame: 0 },
  },
);
void [storedDevice, expectedFrame];
pluxDevice(
  { eeg: [{ port: 3, channel: 0 }] },
  // @ts-expect-error A replay and live acquisition cannot share one setup.
  {
    ...native,
    source: {
      targetUserId: "u",
      connectionId: "c",
      deviceId: "d",
      transport: "native",
    },
    acquisition: { baseFreq: 1000, sources: [{ port: 3 }] },
    replay: { session: selectedSession },
  },
);
pluxDevice(
  { eeg: [{ port: 3, channel: 0 }] },
  // @ts-expect-error A stored replay requires MemoryDev.
  {
    ...native,
    deviceClass: "SignalsDev",
    source: {
      targetUserId: "u",
      connectionId: "c",
      deviceId: "d",
      transport: "native",
    },
    replay: { session: selectedSession },
  },
);
for (const event of raw.events) {
  if (event.recognized && event.nativeType === "DigInUpdate") {
    const state: boolean = event.state;
    const channel: number = event.channel;
    void [state, channel];
  }
}
const described = await d.command("describe");
if (described.status === "ok") {
  const nativeSensors: ReadonlyMap<number, PluxSensor> = described.data.sensors;
  void nativeSensors;
}
