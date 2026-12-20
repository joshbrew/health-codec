import { ViatomError } from "../types.js";
import { viatomBound, viatomBytes } from "../codec.js";
import { pc80Words } from "./words.js";
export const viatomPc80ScpBytes = 9796;
export type ViatomPc80RecordCalibration =
  "native-counts" | "documented-centered-1/330" | "header-centered-nanovolts";
export interface ViatomPc80RecordOptions {
  readonly profile: "pc80b-scp-fixed-9796-v1";
  /** Explicit reviewed manufacturer raw16LE/low12 profile;no generic Huffman/differential inference. */
  readonly waveCodec: "raw12le-centered2048";
  /** Defaultrequire:CRC16/CCITT-FALSE over file/sections excluding their own first2 bytes. preserve is explicit forensic inspection only. */
  readonly checksum?: "require" | "preserve";
  readonly calibration?: ViatomPc80RecordCalibration;
}
export interface ViatomPc80ScpCheck {
  readonly stored: number;
  readonly calculated: number;
  readonly matches: boolean;
}
export interface ViatomPc80ScpSection {
  readonly id: number;
  readonly offset: number;
  readonly length: number;
  readonly version: number;
  readonly protocolVersion: number;
  readonly reserved: Uint8Array;
  readonly header: Uint8Array;
  readonly crc: ViatomPc80ScpCheck;
}
export interface ViatomPc80RecordHeader {
  readonly profile: "pc80b-scp-fixed-9796-v1";
  readonly bytes: 9796;
  readonly samples: 4500;
  readonly channels: 1;
  readonly integrity: {
    readonly policy: "require" | "preserve";
    readonly verified: boolean;
    readonly file: ViatomPc80ScpCheck;
  };
  readonly sections: readonly ViatomPc80ScpSection[];
  /** Exact6 directory entries;positions are native1-based file positions,not zero-based offsets. */
  readonly directory: readonly {
    readonly id: number;
    readonly length: number;
    readonly position: number;
  }[];
  /** Civil fields from manufacturer-specific section1 offsets;no UTC/timezone conversion. */
  readonly calendar: {
    readonly year: number;
    readonly month: number;
    readonly day: number;
    readonly hour: number;
    readonly minute: number;
    readonly second: number;
    readonly valid: boolean;
  };
  readonly amplitudeNanovoltsPerUnit: number;
  readonly sampleIntervalMicroseconds: number;
  readonly nominalSampleRateHz: 150;
  readonly clockBasis: "sample-index";
  readonly differenceCode: 0;
  readonly bimodalCode: 0;
  readonly leadBytes: 9000;
  readonly summary: {
    readonly heartRate: number;
    readonly gainCode: number;
    readonly resultCode: number;
    readonly filterMode: number;
  };
  readonly calibration: ViatomPc80RecordCalibration;
}
export interface ViatomPc80RecordBlock {
  readonly start: number;
  readonly count: number;
  readonly done: boolean;
  readonly wave: {
    readonly rawWords: Uint16Array;
    readonly values: Uint16Array;
    readonly millivolts: Float64Array | null;
    readonly raw: Uint8Array;
    readonly unit: "native-count";
    readonly calibration: ViatomPc80RecordCalibration;
    readonly scaleMillivoltsPerCount: number | null;
    readonly sampleIntervalMicroseconds: number;
    readonly clockBasis: "sample-index";
  };
}
export interface ViatomPc80Recording {
  readonly closed: boolean;
  metadata(): ViatomPc80RecordHeader;
  bytes(): Uint8Array;
  /** Complete original selected section,including its header/CRC. */
  section(id: 0 | 1 | 2 | 3 | 6 | 9): Uint8Array;
  /** Sequential finite cursor,default256,max4096 samples. No decoded history or implicit seek. */
  readBlock(count?: number): ViatomPc80RecordBlock;
  close(): { readonly forced: false };
}
/** CRC16/CCITT-FALSE,poly1021/initFFFF/no xor/reflection;input excludes the stored CRC. */
export function viatomPc80ScpCrc16(input: Uint8Array): number {
  if (!(input instanceof Uint8Array)) throw new ViatomError("input");
  let crc = 65535;
  for (const b of input) {
    crc ^= b << 8;
    for (let bit = 0; bit < 8; bit++)
      crc = (crc & 32768 ? (crc << 1) ^ 0x1021 : crc << 1) & 65535;
  }
  return crc;
}
const layout = [
  [0, 76],
  [1, 32],
  [2, 30],
  [3, 28],
  [6, 9024],
  [9, 600],
] as const;
/** Strict original fixed manufacturer SCP profile,not a universal SCP decoder. CRCs,declared lengths/directory,one lead and raw-wave flags are checked. */
export function openViatomPc80Recording(
  input: Uint8Array,
  options: ViatomPc80RecordOptions,
): ViatomPc80Recording {
  if (
    !options ||
    options.profile !== "pc80b-scp-fixed-9796-v1" ||
    options.waveCodec !== "raw12le-centered2048"
  )
    throw new ViatomError("input");
  const policy = options.checksum ?? "require",
    calibration = options.calibration ?? "native-counts";
  if (
    !["require", "preserve"].includes(policy) ||
    ![
      "native-counts",
      "documented-centered-1/330",
      "header-centered-nanovolts",
    ].includes(calibration)
  )
    throw new ViatomError("input");
  let bytes: Uint8Array | undefined = viatomBytes(input, 9796, 9796);
  const d = new DataView(bytes.buffer),
    u16 = (p: number) => d.getUint16(p, true),
    u32 = (p: number) => d.getUint32(p, true);
  if (u32(2) !== 9796) throw new ViatomError("format");
  const file = {
    stored: u16(0),
    calculated: viatomPc80ScpCrc16(bytes.subarray(2)),
    matches: false,
  };
  file.matches = file.stored === file.calculated;
  const sections: ViatomPc80ScpSection[] = [];
  let offset = 6;
  for (const [id, length] of layout) {
    if (u16(offset + 2) !== id || u32(offset + 4) !== length)
      throw new ViatomError("format");
    const stored = u16(offset),
      calculated = viatomPc80ScpCrc16(
        bytes.subarray(offset + 2, offset + length),
      );
    sections.push({
      id,
      offset,
      length,
      version: bytes[offset + 8],
      protocolVersion: bytes[offset + 9],
      reserved: bytes.slice(offset + 10, offset + 16),
      header: bytes.slice(offset, offset + 16),
      crc: { stored, calculated, matches: stored === calculated },
    });
    offset += length;
  }
  if (
    !bytes.subarray(16, 22).every((b, i) => b === [83, 67, 80, 69, 67, 71][i])
  )
    throw new ViatomError("format");
  const directory = layout.map((row, i) => {
    const p = 22 + 10 * i,
      id = u16(p),
      length = u32(p + 2),
      position = u32(p + 6),
      section = sections[i];
    if (id !== row[0] || length !== row[1] || position !== section.offset + 1)
      throw new ViatomError("format");
    return { id, length, position };
  });
  const s1 = sections[1].offset,
    s3 = sections[3].offset,
    s6 = sections[4].offset,
    s9 = sections[5].offset;
  if (
    bytes[s3 + 16] !== 1 ||
    bytes[s6 + 20] !== 0 ||
    bytes[s6 + 21] !== 0 ||
    u16(s6 + 22) !== 9000
  )
    throw new ViatomError("unsupported");
  const amplitude = u16(s6 + 16),
    interval = u16(s6 + 18);
  if (!amplitude || !interval) throw new ViatomError("format");
  const year = u16(s1 + 19),
    month = bytes[s1 + 21],
    day = bytes[s1 + 22],
    hour = bytes[s1 + 26],
    minute = bytes[s1 + 27],
    second = bytes[s1 + 28],
    date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(hour, minute, second, 0);
  const valid =
    year >= 1 &&
    year <= 9999 &&
    month >= 1 &&
    month <= 12 &&
    day >= 1 &&
    day <= 31 &&
    hour <= 23 &&
    minute <= 59 &&
    second <= 59 &&
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day;
  const verified = file.matches && sections.every((s) => s.crc.matches);
  if (policy === "require" && !verified) throw new ViatomError("format");
  const header: ViatomPc80RecordHeader = {
    profile: options.profile,
    bytes: 9796,
    samples: 4500,
    channels: 1,
    integrity: { policy, verified, file },
    sections,
    directory,
    calendar: { year, month, day, hour, minute, second, valid },
    amplitudeNanovoltsPerUnit: amplitude,
    sampleIntervalMicroseconds: interval,
    nominalSampleRateHz: 150,
    clockBasis: "sample-index",
    differenceCode: 0,
    bimodalCode: 0,
    leadBytes: 9000,
    summary: {
      heartRate: u16(s9 + 19),
      gainCode: bytes[s9 + 24],
      resultCode: bytes[s9 + 28],
      filterMode: bytes[s9 + 87],
    },
    calibration,
  };
  const scale =
    calibration === "native-counts"
      ? null
      : calibration === "documented-centered-1/330"
        ? 1 / 330
        : amplitude / 1000000;
  let cursor = 0;
  const check = () => {
    if (!bytes) throw new ViatomError("closed");
  };
  return {
    get closed() {
      return !bytes;
    },
    metadata() {
      check();
      return structuredClone(header);
    },
    bytes() {
      check();
      return bytes!.slice();
    },
    section(id) {
      check();
      const s = sections.find((s) => s.id === id);
      if (!s) throw new ViatomError("input");
      return bytes!.slice(s.offset, s.offset + s.length);
    },
    readBlock(count = 256) {
      check();
      count = Math.min(viatomBound(count, 1, 4096), 4500 - cursor);
      const start = cursor;
      cursor += count;
      return {
        start,
        count,
        done: cursor === 4500,
        wave: {
          ...pc80Words(
            bytes!.subarray(s6 + 24 + start * 2, s6 + 24 + cursor * 2),
            scale,
            calibration === "documented-centered-1/330" ? 330 : undefined,
          ),
          unit: "native-count",
          calibration,
          scaleMillivoltsPerCount: scale,
          sampleIntervalMicroseconds: interval,
          clockBasis: "sample-index",
        },
      };
    },
    close() {
      bytes = undefined;
      return { forced: false };
    },
  };
}
