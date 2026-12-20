import { type ViatomOptions, type ViatomConnection, type ViatomMetadata, type ViatomFamily, type ViatomClassicIdentity } from "./types.js";
type Base<P extends string, N extends string> = Omit<ViatomOptions, "source" | "signal" | "family" | "expectedSerial" | "expectedInfo" | "expectedInfoPayload" | "hid" | "waveform" | "fileAccess"> & {
    readonly profile: P;
    readonly model: N;
};
export type ViatomOxyFileSetup<P extends string, N extends string, W extends ViatomFamily = ViatomFamily> = Base<P, N> & Extract<{
    readonly wireFamily: "oxy";
    readonly expectedInfo: ViatomClassicIdentity;
    readonly expectedInfoPayload?: never;
    readonly fileAccess?: never;
} | {
    readonly wireFamily: "oxy2";
    readonly expectedInfo?: never;
    readonly expectedInfoPayload: Uint8Array;
    readonly fileAccess: {
        readonly mode: "host-prepared-plaintext";
        readonly maxChunkBytes: number;
    };
}, {
    readonly wireFamily: W;
}>;
export type ViatomOxyFileOptions<P extends string, N extends string, W extends ViatomFamily = ViatomFamily> = ViatomOxyFileSetup<P, N, W> & Pick<ViatomOptions, "source" | "signal">;
export interface ViatomOxyFilePolicy<P extends string, N extends string, I extends number, PF extends string, R extends string> {
    readonly profile: P;
    readonly model: N;
    readonly sdkModelId: I;
    readonly productFamily: PF;
    readonly wires: readonly ViatomFamily[];
    readonly recordingProfile: (wire: ViatomFamily) => R;
}
export interface ViatomOxyFileMetadata<P extends string, N extends string, I extends number, PF extends string, R extends string, W extends ViatomFamily = ViatomFamily> extends ViatomMetadata<W> {
    readonly profile: P;
    readonly model: N;
    readonly sdkModelId: I;
    readonly productFamily: PF;
    readonly radio: "classic14839" | "e8fb";
    readonly recordingProfile: R;
}
export interface ViatomOxyFileConnection<M extends ViatomMetadata<ViatomFamily>, W extends ViatomFamily = ViatomFamily> extends Pick<ViatomConnection<W>, "ready" | "closed" | "getInfo" | "getBattery" | "listFiles" | "readFile" | "stats" | "close"> {
    metadata(): M;
}
export declare function snapshotOxyFile<P extends string, N extends string, I extends number, PF extends string, R extends string, W extends ViatomFamily>(input: ViatomOxyFileOptions<P, N, W>, policy: ViatomOxyFilePolicy<P, N, I, PF, R>): ViatomOxyFileOptions<P, N, W>;
/** One canonical readonly selected Oxy product file binding;product policies own model,wire and body identity. */
export declare function createOxyFile<P extends string, N extends string, I extends number, PF extends string, R extends string, W extends ViatomFamily>(input: ViatomOxyFileOptions<P, N, W>, policy: ViatomOxyFilePolicy<P, N, I, PF, R>): ViatomOxyFileConnection<ViatomOxyFileMetadata<P, N, I, PF, R, W>, W>;
export {};
