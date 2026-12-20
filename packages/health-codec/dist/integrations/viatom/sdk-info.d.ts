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
export declare function viatomSdkText(input: Uint8Array, trimEdges?: boolean): ViatomSdkText;
export declare const viatomSdkVersion: (raw: Uint8Array, start: number) => string;
/** Internal reader of an owned, validated body; callers enforce the complete 38-byte prefix. */
export declare function readViatomSdkInfo38(raw: Uint8Array): ViatomSdkInfo38;
/** UTF16 storage charge for dynamically produced INFO text. */
export declare function viatomSdkInfoStringBytes(d: ViatomSdkInfo38): number;
