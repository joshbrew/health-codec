import { type MentalabWireOptions, type MentalabWireConnection } from "./types.js";
export declare function mwSource(v: unknown): Readonly<import("../../../core/source.js").SourceIdentity>;
export declare function mwWireConfig(v: Record<string, unknown>): {
    profile: "explorepy-e0263d7";
    timestampBytes: 4 | 8;
    maxPayloadBytes: number;
};
/** Passive owned host-byte acquisition. No radio chooser,serial writes,SDK/publisher launch,device configuration,reconnect,or background decoding. */
export declare function connectMentalabWire(input: MentalabWireOptions): Promise<MentalabWireConnection>;
