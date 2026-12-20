import {
  decodeIntellivueDataExport,
  createIntellivueTransactionTracker,
  intellivueMetadataDefinitions,
  type IntellivueAlarm,
} from "health-codec/clinical/intellivue";
declare const bytes: Uint8Array;
const f = decodeIntellivueDataExport(bytes, {
  profile: "philips-data-export-2015-08",
  contextId: 2,
});
if (f.kind === "result" && f.command.kind === "get-result")
  for (const a of f.command.attributes) {
    if (a.kind === "alarm-list") {
      const alarm: IntellivueAlarm = a.alarms[0];
      if (alarm.info.decoded.kind === "string") {
        const s: string = alarm.info.decoded.label.text;
        const raw: Uint8Array = alarm.info.payload;
        void [s, raw];
      }
    }
    if (a.kind === "system-model") {
      const label: string | null = a.manufacturer.ascii;
      void label;
    }
    if (a.kind === "patient-measurement") {
      const n: number | null = a.value.value;
      void n;
    }
  }
const t = createIntellivueTransactionTracker({
  maxTransactions: 2,
  maxFramesPerTransaction: 16,
});
const r = t.push(f);
if (r.kind === "complete") {
  const raw: Uint8Array = r.transaction.frames[0].raw;
  void raw;
} else {
  const count: number = r.retainedFrames;
  void count;
}
const field: "NOM_ATTR_DEV_AL_COND" =
  intellivueMetadataDefinitions[0x0916].name;
void field;
// @ts-expect-error Passive tracker does not own a transport or issue a poll.
t.poll();
declare const alarm: IntellivueAlarm;
if (alarm.info.decoded.kind === "general") {
  // @ts-expect-error Native alarm priority is not an invented clinical severity string.
  const invalid: string = alarm.info.decoded.priority;
  void invalid;
}
