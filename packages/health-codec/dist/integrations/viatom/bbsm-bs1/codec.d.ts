import type { ViatomBs1Frame, ViatomBs1Data, ViatomBs1Battery, ViatomBs1QueryData } from "./types.js";
/** Single finite query policy shared by encoder, dispatcher and native session. */
export declare const bs1Queries: Readonly<{
    readonly "file-list": Readonly<{
        command: 241;
        kind: "file-list";
        minimum: 1;
        packageTypeOne: false;
    }>;
    readonly info: Readonly<{
        command: 225;
        kind: "info";
        minimum: 38;
        packageTypeOne: false;
    }>;
    readonly battery: Readonly<{
        command: 228;
        kind: "battery";
        minimum: 4;
        packageTypeOne: true;
    }>;
    readonly config: Readonly<{
        command: 0;
        kind: "config";
        minimum: 12;
        packageTypeOne: true;
    }>;
    readonly realtime: Readonly<{
        command: 2;
        kind: "realtime";
        minimum: 20;
        packageTypeOne: false;
    }>;
}>;
/** BS1 source handler scans A5 only, despite shared SDK DTO support for other containers. */
export declare function createViatomBs1Decoder(maxPayloadBytes?: number): {
    readonly bufferedBytes: number;
    reset(): void;
    finish(): {
        frames: number;
    };
    push(input: Uint8Array): readonly import("../a5-readonly.js").ViatomA5ReadonlyFrame<"bbsm-bs1">[];
};
/** Five empty read-only queries. No arbitrary command/body, clock sync, reset, configuration setter or authentication. */
export declare function encodeViatomBs1Query(query: keyof ViatomBs1QueryData, counter?: number): Uint8Array<ArrayBufferLike>;
/** Canonical four-byte BS1 battery body; complete bytes and unknown suffix retained. */
export declare function decodeViatomBs1Battery(input: Uint8Array): ViatomBs1Battery;
/** Explicit plaintext A5 boundary, with source-specific status rules; owned raw body is authoritative. */
export declare function decodeViatomBs1Data(frame: ViatomBs1Frame, maxFiles?: number): ViatomBs1Data;
