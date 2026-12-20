import {
  decodeDatexRecord,
  createDatexFramer,
  datexSpecialValue,
  type DatexWaveform,
  type DatexSpecialValue,
} from "health-codec/clinical/datex";
declare const bytes: Uint8Array;
const r = decodeDatexRecord(bytes, { profile: "datex-dri-40byte" });
for (const item of r.subrecords) {
  if (item.kind === "waveform") {
    const w: DatexWaveform = item;
    const samples: Int16Array = w.samples;
    const status: number = w.status;
    void [samples, status];
  } else {
    const raw: Uint8Array = item.raw;
    void raw;
  }
}
const f = createDatexFramer({
  profile: "datex-dri-40byte",
  maxFramesPerPush: 8,
});
const checksum: number | undefined = f.push(bytes)[0]?.checksum;
void checksum;
const special: DatexSpecialValue | undefined = datexSpecialValue(-32767);
void special;
// @ts-expect-error The decoder requires an explicit reviewed profile.
decodeDatexRecord(bytes, {});
// @ts-expect-error No arbitrary startup/network fields or writes on the passive framer.
createDatexFramer({ profile: "datex-dri-40byte", peer: "host" });
// @ts-expect-error Unknown/physiological records do not promise waveform arrays.
const samples: Int16Array = r.subrecords[0].samples;
