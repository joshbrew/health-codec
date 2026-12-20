import { type MentalabWireConfig, type MentalabWirePacket, type MentalabWireDiagnostics } from "./types.js";
export declare function mwObject(v: unknown): Record<string, unknown>;
export declare function mwInteger(n: unknown, min: number, max: number): number;
export declare function mwBytes(value: unknown): Uint8Array;
export declare function mentalabWireConfig(input: MentalabWireConfig): {
    profile: "explorepy-e0263d7";
    timestampBytes: 4 | 8;
    maxPayloadBytes: number;
};
export declare const mentalabExgLayouts: {
    readonly 62: readonly [8, 16, "little", 4.5];
    readonly 144: readonly [4, 33, "little", 2.4];
    readonly 146: readonly [8, 16, "little", 2.4];
    readonly 148: readonly [32, 4, "little", 2.4];
    readonly 150: readonly [8, 16, "little", 2.4];
    readonly 151: readonly [8, 1, "big", 2.4];
    readonly 152: readonly [32, 1, "big", 2.4];
    readonly 153: readonly [16, 1, "big", 2.4];
    readonly 208: readonly [4, 33, "little", 2.4];
    readonly 210: readonly [8, 16, "little", 2.4];
};
/** Bounds/header/trailer preflight without signal allocations. Source starts on a packet boundary;corruption is terminal,no silent resynchronization. */
export declare function mwFrameLength(input: Uint8Array, offset: number, c: ReturnType<typeof mentalabWireConfig>): number;
/** One independent packet representation for recordings,host feeds,and later radio/serial routes. All29 public native packet IDs and opaque future IDs retain exact bytes. */
export declare function decodeMentalabPacket(input: Uint8Array, options: MentalabWireConfig): MentalabWirePacket;
/** Fixed buffer bounded by one maximum frame. Linear append,one decode per frame,no concatenation growth or hidden input remainder. */
export declare function createMentalabPacketDecoder(options: MentalabWireConfig): Readonly<{
    stats: () => MentalabWireDiagnostics;
    finish(): void;
    feed(input: Uint8Array, emit: (packet: MentalabWirePacket) => boolean | void): number;
}>;
