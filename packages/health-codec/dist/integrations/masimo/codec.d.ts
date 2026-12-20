import { type MasimoAscii1Options, type MasimoAscii1Packet, type MasimoDiagnostics } from './types.js';
export declare function masimoOptions(input: MasimoAscii1Options): {
    profile: "radical7-service-4649a";
    lineEnding: "crlf" | "lf";
    maxLineBytes: number;
};
/** Parse one selected service ASCII1 body. Strict ASCII; caller supplies framing separately.
 * Preserves unknown fields and masks. Does not decode proprietary alarm bits or manufacture UTC/PPG.
 */
export declare function decodeMasimoAscii1(body: Uint8Array, options: MasimoAscii1Options): MasimoAscii1Packet;
/** Fixed bounded record buffer. Stops exactly after a consumer returns false; retains no following records. */
export declare function createMasimoAscii1Decoder(input: MasimoAscii1Options): Readonly<{
    stats: () => MasimoDiagnostics;
    feed(bytes: Uint8Array, emit: (packet: MasimoAscii1Packet) => boolean | void): number;
}>;
