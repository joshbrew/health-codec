import type { ViatomCheckmeCalendar } from "./checkme/calendar.js";
/** Exact bytes plus strict nullable UTF8 and a replacement-decoded view. */
export interface ViatomSdkText {
  readonly raw: Uint8Array;
  readonly value: string | null;
  /** TextDecoder replacement view; malformed-byte replacement grouping may differ on vendor Android runtimes. Raw is authoritative. */
  readonly sdk: string;
  readonly replacementBasis: "web-textdecoder";
}
export interface ViatomSdkInfo38 {
  readonly kind: "info";
  readonly raw: Uint8Array;
  readonly hardwareVersionRaw: number;
  /** Java signed-byte-to-char source projection,not UTF8. */ readonly sdkHardwareVersion: string;
  /** Four unsigned bytes, rendered in reverse wire order (4.3.2.1). */
  readonly softwareVersion: string;
  readonly bootloaderVersion: string;
  /** Eight UTF8 bytes without trimming; do not infer enabled features from a partial/unknown branch. */
  readonly branchCode: ViatomSdkText;
  readonly fileVersionRaw: number;
  readonly deviceTypeRaw: number;
  readonly protocolVersion: string;
  /** Source bytes22/23 promote signed Java bytes to UInt without masking. */ readonly sdkProtocolVersion: string;
  /** Original seven-byte civil fields and independent Gregorian validity; no host timezone or UTC conversion. */
  readonly calendar: ViatomCheckmeCalendar;
  readonly clockBasis: "device-local-civil-unspecified-zone";
  readonly protocolMaxLengthRaw: number;
  readonly serialLengthRaw: number;
  /** Source declared length capped at 18; may still exceed available body bytes. */
  readonly sdkSerialLength: number;
  /** Source caps the declared serial length at 18, independently of body truncation. */
  readonly serialLengthCapped: boolean;
  /** Body ended before the capped length; partial bytes remain available instead of padding. */
  readonly serialTruncated: boolean;
  /** Available capped UTF8 serial bytes; source edge trim removes U+0000..U+0020 only. Not authenticated identity. */
  readonly serial: ViatomSdkText;
  readonly reservedRaw: Uint8Array;
  readonly extensions: Uint8Array;
}

import { checkmeCalendar } from "./checkme/calendar.js";
import { viatomSdkSignedByteText } from "./sdk-text.js";
const strict = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }),
  sdk = new TextDecoder("utf-8", { ignoreBOM: true }),
  trim = (s: string) => s.replace(/^[\u0000-\u0020]+|[\u0000-\u0020]+$/g, "");
export function viatomSdkText(
  input: Uint8Array,
  trimEdges = false,
): ViatomSdkText {
  const raw = input.slice();
  let value: string | null = null;
  try {
    value = strict.decode(raw);
    if (trimEdges) value = trim(value);
  } catch {}
  const source = sdk.decode(raw);
  return {
    raw,
    value,
    sdk: trimEdges ? trim(source) : source,
    replacementBasis: "web-textdecoder",
  };
}
export const viatomSdkVersion = (raw: Uint8Array, start: number) =>
  Array.from(raw.slice(start, start + 4))
    .reverse()
    .join(".");

/** Internal reader of an owned, validated body; callers enforce the complete 38-byte prefix. */
export function readViatomSdkInfo38(raw: Uint8Array): ViatomSdkInfo38 {
  const d = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
  const serialLengthRaw = raw[37],
    sdkSerialLength = Math.min(serialLengthRaw, 18),
    end = Math.min(raw.length, 38 + sdkSerialLength);
  return {
    kind: "info",
    raw,
    hardwareVersionRaw: raw[0],
    sdkHardwareVersion: viatomSdkSignedByteText(raw.subarray(0, 1)),
    softwareVersion: viatomSdkVersion(raw, 1),
    bootloaderVersion: viatomSdkVersion(raw, 5),
    branchCode: viatomSdkText(raw.subarray(9, 17)),
    fileVersionRaw: raw[17],
    deviceTypeRaw: d.getUint16(20, true),
    protocolVersion: raw[22] + "." + raw[23],
    sdkProtocolVersion:
      (((raw[22] << 24) >> 24) >>> 0) + "." + (((raw[23] << 24) >> 24) >>> 0),
    calendar: checkmeCalendar(raw.subarray(24, 31)),
    clockBasis: "device-local-civil-unspecified-zone",
    protocolMaxLengthRaw: d.getUint16(31, true),
    serialLengthRaw,
    sdkSerialLength,
    serialLengthCapped: serialLengthRaw > 18,
    serialTruncated: 38 + sdkSerialLength > raw.length,
    serial: viatomSdkText(raw.subarray(38, end), true),
    reservedRaw: Uint8Array.of(raw[18], raw[19], ...raw.subarray(33, 37)),
    extensions: raw.slice(end),
  };
}
/** UTF16 storage charge for dynamically produced INFO text. */
export function viatomSdkInfoStringBytes(d: ViatomSdkInfo38) {
  return (
    2 *
    [
      d.sdkHardwareVersion,
      d.softwareVersion,
      d.bootloaderVersion,
      d.protocolVersion,
      d.sdkProtocolVersion,
      d.branchCode.value ?? "",
      d.branchCode.sdk,
      d.serial.value ?? "",
      d.serial.sdk,
    ].reduce((n, s) => n + s.length, 0)
  );
}
