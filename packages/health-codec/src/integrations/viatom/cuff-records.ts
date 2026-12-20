import { bp2Diagnosis } from "./bp2/recording.js";
import { validCheckmeCalendar } from "./checkme/calendar.js";
import type {
  ViatomLpBp2wUser,
  ViatomLpBp2wEcgRecord,
  ViatomLpBp2wBloodPressure,
} from "./lpbp2w/types.js";
/** Internal canonical reviewed cuff row primitives. Callers own container width/pins,bounds and raw snapshots.
 * LP-BP2W and BP3 reference these exact SDK base fields;family extensions stay in their own codecs.
 */
const utf8 = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
const view = (raw: Uint8Array) =>
  new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
function identity(raw: Uint8Array, at = 0) {
  const d = view(raw);
  return {
    raw,
    timeRawSeconds: d.getUint32(at, true),
    sdkSignedTimeSeconds: d.getInt32(at, true),
    uid: d.getUint32(at + 4, true),
    clockBasis: "native-seconds-unresolved" as const,
    uploadCodeRaw: raw[at + 9],
    uploaded: raw[at + 9] === 1,
  };
}
export function decodeViatomCuffEcgRow(
  raw: Uint8Array,
  at = 0,
): ViatomLpBp2wEcgRecord {
  const d = view(raw),
    resultRaw = d.getUint32(at + 14, true);
  return {
    ...identity(raw, at),
    kind: "ecg",
    codeRaw: raw[at + 8],
    recordingSecondsRaw: d.getUint32(at + 10, true),
    sdkRecordingSeconds: d.getInt32(at + 10, true),
    resultRaw,
    diagnosis: bp2Diagnosis(resultRaw),
    heartRate: d.getUint16(at + 18, true),
    qrsRaw: d.getUint16(at + 20, true),
    pvcsRaw: d.getUint16(at + 22, true),
    qtcRaw: d.getUint16(at + 24, true),
  };
}
export function decodeViatomCuffUser(raw: Uint8Array): ViatomLpBp2wUser {
  const d = view(raw),
    birthdayRaw = d.getUint32(74, true),
    year = Math.floor(birthdayRaw / 10000),
    month = Math.floor(birthdayRaw / 100) % 100,
    day = birthdayRaw % 100;
  const name = (at: number) => {
    let end = at + 32;
    while (end > at && raw[end - 1] === 0) end--;
    try {
      return utf8.decode(raw.subarray(at, end));
    } catch {
      return null;
    }
  };
  return {
    raw,
    recordBytes: raw.length,
    aid: d.getUint32(2, true),
    uid: d.getUint32(6, true),
    firstName: name(10),
    lastName: name(42),
    birthdayRaw,
    birthday:
      birthdayRaw >= 10000000 &&
      validCheckmeCalendar({
        year,
        month,
        day,
        hour: 0,
        minute: 0,
        second: 0,
      })
        ? `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`
        : null,
    heightRaw: d.getUint16(78, true),
    weightRaw: d.getUint16(80, true),
    heightSdkScaled: d.getUint16(78, true) / 10,
    weightSdkScaled: d.getUint16(80, true) / 10,
    genderRaw: raw[82],
    iconRaw: raw.slice(94),
  };
}
export function decodeViatomCuffBpRow(
  r: Uint8Array,
): ViatomLpBp2wBloodPressure {
  const d = view(r);
  return {
    ...identity(r),
    kind: "blood-pressure",
    measureModeRaw: r[8],
    intervalRaw: d.getUint16(10, true),
    statusCodeRaw: r[12],
    systolicRaw: d.getUint16(13, true),
    diastolicRaw: d.getUint16(15, true),
    meanRaw: d.getUint16(17, true),
    pulseRate: r[19],
    resultFlagsRaw: r[20],
    irregular: !!(r[20] & 1),
    movement: !!(r[20] & 2),
    code21Raw: r[21],
    pressureUnit: "native",
  };
}
