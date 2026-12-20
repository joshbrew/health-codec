import { ViatomError } from "../types.js";
import { viatomBound, viatomBytes } from "../codec.js";
import { createViatomBytePairCursor } from "../byte-pair-cursor.js";
export interface ViatomPf10Aw1RecordingOptions {
  readonly profile: "pf10aw1-sdk139-oxy10-48";
  /** Authorized expected file fields,not guessed defaults or SDK registry-model IDs. */
  readonly expectedVersion: number;
  readonly expectedFileType: number;
  readonly expectedDeviceModel: number;
  readonly expectedMagic: number;
  /** No reviewed checksum algorithm;retain the u32 source value without claiming validation. */ readonly checksum: "preserve";
  readonly maxBytes?: number;
}
export interface ViatomPf10Aw1RecordingProfile {
  readonly profile: "pf10aw1-sdk139-oxy10-48";
  readonly fileVersion: number;
  readonly fileType: number;
  readonly deviceModel: number;
  readonly header: Uint8Array;
  readonly reservedHeader2To7: Uint8Array;
  readonly trailer: Uint8Array;
  readonly checksumRaw: number;
  readonly checksumValidation: "not-established";
  readonly magicRaw: number;
  /** Device-encoded seconds are unchanged. No current-host-timezone subtraction or UTC assertion. */ readonly startSecondsRaw: number;
  /** SDK stores an int and uses it in end-time arithmetic. It is not assumed equal to decoded body pairs. */ readonly declaredSizeRaw: number;
  readonly sdkDeclaredSizeSigned: number;
  readonly intervalRaw: number;
  readonly channelTypeRaw: number;
  readonly channelBytesRaw: number;
  readonly reservedTrailer19To47: Uint8Array;
  readonly records: number;
  readonly declaredSizeMatchesRecords: boolean;
  readonly clockBasis: "record-index";
  readonly cadence: "not-established";
  readonly validity: "not-specified";
}
export interface ViatomPf10Aw1RecordingBlock {
  readonly start: number;
  readonly count: number;
  readonly done: boolean;
  readonly oxygenSaturation: Uint8Array;
  readonly pulseRate: Uint8Array;
  readonly raw: Uint8Array;
}
export interface ViatomPf10Aw1Recording {
  readonly closed: boolean;
  profile(): ViatomPf10Aw1RecordingProfile;
  /** Shared finite correlated SpO2/pulse cursor,default512/hard16384 pairs. EOF stays finite. */ readBlock(
    records?: number,
  ): ViatomPf10Aw1RecordingBlock;
  bytes(): Uint8Array;
  close(): void;
}
export function pf10Aw1RecordingPolicy(o: ViatomPf10Aw1RecordingOptions) {
  if (
    !o ||
    o.profile !== "pf10aw1-sdk139-oxy10-48" ||
    o.checksum !== "preserve"
  )
    throw new ViatomError("input");
  viatomBound(o.expectedVersion, 0, 255);
  viatomBound(o.expectedFileType, 0, 255);
  viatomBound(o.expectedDeviceModel, 0, 65535);
  viatomBound(o.expectedMagic, 0, 4294967295);
  return { ...o, maxBytes: viatomBound(o.maxBytes ?? 4194304, 58, 67108864) };
}
/** Explicit10-byte header + unsigned SpO2/pulse pairs +48-byte trailer. All native/reserved fields retained.
 * File field pins select this reviewed edition;frame CRC is not a whole-file checksum proof.
 */
export function openViatomPf10Aw1Recording(
  input: Uint8Array,
  options: ViatomPf10Aw1RecordingOptions,
): ViatomPf10Aw1Recording {
  const p = pf10Aw1RecordingPolicy(options),
    raw = viatomBytes(input, 58, p.maxBytes);
  if ((raw.length - 58) % 2) throw new ViatomError("format");
  const t = raw.length - 48,
    d = new DataView(raw.buffer, raw.byteOffset, raw.byteLength),
    u32 = (n: number) => d.getUint32(n, true),
    records = (raw.length - 58) / 2;
  if (
    raw[0] !== p.expectedVersion ||
    raw[1] !== p.expectedFileType ||
    d.getUint16(8, true) !== p.expectedDeviceModel ||
    u32(t + 4) !== p.expectedMagic
  )
    throw new ViatomError("ownership");
  const metadata: ViatomPf10Aw1RecordingProfile = {
    profile: p.profile,
    fileVersion: raw[0],
    fileType: raw[1],
    deviceModel: d.getUint16(8, true),
    header: raw.slice(0, 10),
    reservedHeader2To7: raw.slice(2, 8),
    trailer: raw.slice(t),
    checksumRaw: u32(t),
    checksumValidation: "not-established",
    magicRaw: u32(t + 4),
    startSecondsRaw: u32(t + 8),
    declaredSizeRaw: u32(t + 12),
    sdkDeclaredSizeSigned: d.getInt32(t + 12, true),
    intervalRaw: raw[t + 16],
    channelTypeRaw: raw[t + 17],
    channelBytesRaw: raw[t + 18],
    reservedTrailer19To47: raw.slice(t + 19),
    records,
    declaredSizeMatchesRecords: u32(t + 12) === records,
    clockBasis: "record-index",
    cadence: "not-established",
    validity: "not-specified",
  };
  const cursor = createViatomBytePairCursor(raw.subarray(10, t));
  let bytes: Uint8Array | undefined = raw;
  const check = () => {
    if (!bytes) throw new ViatomError("closed");
  };
  return {
    get closed() {
      return !bytes;
    },
    profile() {
      check();
      return structuredClone(metadata);
    },
    readBlock(records = 512) {
      check();
      return cursor.read(records);
    },
    bytes() {
      check();
      return bytes!.slice();
    },
    close() {
      cursor.close();
      bytes = undefined;
    },
  };
}
