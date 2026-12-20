import { type MoticonHeader, type MoticonBatch, type MoticonUdpLayout } from "./types.js";
export declare function moticonBound(n: number, min: number, max: number): number;
export declare function moticonNumber(s: string, line?: number): number;
/** Original metadata is a list, avoiding duplicate loss or special-property interpretation. Start timestamp/local time remain strings. */
export declare function moticonTextHeader(lines: readonly string[], clockId: string, maxColumns?: number): MoticonHeader;
/** UDP contains only whitespace-delimited numbers. Schema identity is host-declared, not authenticated by the sender. */
export declare function moticonUdpHeader(layout: MoticonUdpLayout): MoticonHeader;
export declare function moticonRows(header: MoticonHeader, rawRows: readonly string[], rowStart: number, done: boolean, udp?: boolean): MoticonBatch;
export declare function decodeMoticonUdp(bytes: Uint8Array, layout: MoticonUdpLayout): MoticonBatch;
/** Internal feed path reuses its immutable checked header rather than rebuilding it for every datagram. */
export declare function decodeMoticonUdpBatch(bytes: Uint8Array, header: MoticonHeader): MoticonBatch;
