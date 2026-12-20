import { createHealthApi } from "health-codec/api";
import {
  intellivueDevice,
  openIntellivueFeed,
  type IntellivueFeedOptions,
  type IntellivueNumeric,
  type IntellivueWave,
} from "health-codec/clinical/intellivue";
declare const options: IntellivueFeedOptions;
const d = createHealthApi({
  m: intellivueDevice(
    {
      heartRate: { kind: "numeric", physioIds: [0x4182] },
      ecg: { kind: "wave", physioIds: [0x102] },
      events: { kind: "attributes", attributeIds: [0x0902] },
      profile: true,
      activity: true,
    },
    {
      connect: async (input: { capture: "authorized" }, signal) => {
        void input;
        const s = await openIntellivueFeed({ ...options, signal });
        return {
          ...s,
          get closed() {
            return s.closed;
          },
          nativeLabel: () => "host-specific" as const,
        };
      },
    },
  ),
}).device("m");
await d.start({ capture: "authorized" });
const hr = await d.getHeartRate();
if (hr.status === "ok") {
  const v: IntellivueNumeric = hr.data.heartRate.records[0].value;
  const time: number = hr.raw.receivedTimeMs;
  void [v, time];
}
const ecg = await d.getEcg();
if (ecg.status === "ok") {
  const w: IntellivueWave = ecg.data.ecg.records[0].value;
  const raw: Uint8Array = w.samples;
  void raw;
}
const events = await d.getEvents();
if (events.status === "ok") {
  const a = events.data.events.records[0].value;
  if (a.kind === "alarm-list") {
    const priority = a.alarms[0].info.decoded;
    if (priority.kind === "general") {
      const n: number = priority.priority;
      void n;
    }
  }
}
const label: "host-specific" = d.api.connection().nativeLabel();
void label;
// @ts-expect-error No unconfigured sleep getter.
d.getSleep();
// @ts-expect-error Configured connector setup type is retained.
await d.start({ capture: "arbitrary" });
// @ts-expect-error No transport writes on passive session.
d.api.connection().write(new Uint8Array());
// @ts-expect-error One canonical native surface.
d.specific;
