import type { TelemedRfFormat, TelemedRfOptions, TelemedRfNativeHeader, TelemedRfFrameHeader, TelemedRfFrame, TelemedRfTimestampUnit } from "./rf-types.js";
export declare const rfOptionKeys: string[];
export declare function rfOptions(input?: TelemedRfOptions): Readonly<{
    maxFileBytes: number;
    maxFrameBytes: number;
    maxHeaderBytes: number;
    maxFrames: number;
    timeoutMs: number;
    closeTimeoutMs: number;
    signal: AbortSignal | undefined;
    format: "auto" | TelemedRfFormat;
    rowTimestampUnit: TelemedRfTimestampUnit;
}>;
export declare function rfFormat(bytes: Uint8Array, selection: "auto" | TelemedRfFormat): TelemedRfFormat;
export declare function rfLayout(bytes: Uint8Array, format: TelemedRfFormat, o: ReturnType<typeof rfOptions>): {
    format: TelemedRfFormat;
    native: TelemedRfNativeHeader;
    fixed: number;
    timed: boolean;
    planes: 1 | 2;
    headerBytes: number;
    payloadBytes: number;
    recordBytes: number;
};
export declare function rfHeader(raw: Uint8Array, l: ReturnType<typeof rfLayout>, unit: TelemedRfTimestampUnit): TelemedRfFrameHeader;
/** Decode exactly one complete per-record native header,excluding file signature. Native words remain unchanged. */
export declare function decodeTelemedRfHeader(input: Uint8Array, format: TelemedRfFormat, options?: Omit<TelemedRfOptions, "format">): TelemedRfFrameHeader;
export declare function rfFrame(raw: Uint8Array, l: ReturnType<typeof rfLayout>, index: number, offset: number, unit: TelemedRfTimestampUnit): TelemedRfFrame;
