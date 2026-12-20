import {
  decodeIntellivueDataExport,
  decodeIntellivueFloat,
  type IntellivueDataExportFrame,
} from "health-codec/clinical/intellivue";
declare const bytes: Uint8Array;
const r: IntellivueDataExportFrame = decodeIntellivueDataExport(bytes, {
  profile: "philips-data-export-2015-08",
  contextId: 2,
});
if (r.kind === "result" && r.command.kind === "action" && r.command.poll) {
  const ticks: number = r.command.poll.relativeTicks125us;
  for (const context of r.command.poll.contexts)
    for (const obs of context.observations)
      for (const a of obs.attributes) {
        if (a.kind === "numeric") {
          const value: number | null = a.value.value.value;
          const raw: Uint8Array = a.value.raw;
          const flags: boolean = a.value.state.unavailable;
          void [value, raw, flags];
        }
        if (a.kind === "wave") {
          const samples: Uint8Array = a.value.samples;
          void samples;
        }
      }
  void ticks;
}
const special: number | null = decodeIntellivueFloat(0x00800000).value;
void special;
// @ts-expect-error Explicit negotiated context required.
decodeIntellivueDataExport(bytes, { profile: "philips-data-export-2015-08" });
// @ts-expect-error Passive codec does not expose a monitor connection/start method.
r.start();
// @ts-expect-error No invented calibrated waveform numbers on raw frame.
r.samples;
