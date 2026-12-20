import {
  openIntellivueSession,
  intellivueDevice,
  type IntellivueActiveOptions,
} from "health-codec/clinical/intellivue";
import { createHealthApi } from "health-codec/api";
declare const options: IntellivueActiveOptions;
const definition = intellivueDevice(
  { heartRate: { kind: "numeric", physioIds: [0x4182] }, profile: true },
  {
    transport: "intellivue-udp",
    connect: (_input: Record<string, never>, signal: AbortSignal) =>
      openIntellivueSession({ ...options, signal }),
  },
);
const d = createHealthApi({ monitor: definition }).device("monitor");
void d.start({});
void d.getProfile().then((r) => {
  if (r.status === "ok" && r.data.profile.mode === "active-read-only") {
    const index: number = r.data.profile.initialDatagramIndex;
    void index;
  }
});
void d.getHeartRate().then((r) => {
  if (r.status === "ok") {
    const code: number = r.data.heartRate.records[0].value.physioId;
    void code;
  }
});
const native = d.api.connection();
const bytes: Uint8Array = native.initialCreate().frame.raw;
void bytes;
const accepted: boolean | undefined = native.association().extension?.waveforms;
void accepted;
void native.close().then((r) => {
  const confirmed: boolean = r.associationReleased;
  const stopped: false = r.nativeAcquisitionStopped;
  void confirmed;
  void stopped;
});
// @ts-expect-error Active setup requires the peer,source,negotiation,clock and explicit duplex opener.
void openIntellivueSession({ mode: "active-read-only" });
// @ts-expect-error A result clock does not accept a timestamp without its declared clock policy.
void openIntellivueSession({ ...options, resultClock: Date.now });
// @ts-expect-error Runtime sources do not have a compatibility alias.
d.specific;
