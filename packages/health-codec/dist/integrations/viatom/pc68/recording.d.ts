import { type SourceIdentity } from "../../../core/index.js";
export interface ViatomPc68RecordingProfile {
    readonly profile: "pc68-sdk139-byte-pairs";
    readonly source: SourceIdentity;
    readonly records: number;
    readonly requestedIndex: number | null;
    readonly association: "caller-selected-index-or-file";
    readonly clockBasis: "record-index";
    readonly cadence: "not-established";
    readonly validity: "not-specified";
}
export interface ViatomPc68RecordingBlock {
    readonly source: SourceIdentity;
    readonly start: number;
    readonly count: number;
    readonly done: boolean;
    readonly oxygenSaturation: Uint8Array;
    readonly pulseRate: Uint8Array;
    readonly raw: Uint8Array;
}
export interface ViatomPc68Recording {
    readonly closed: boolean;
    profile(): ViatomPc68RecordingProfile;
    readBlock(records?: number): ViatomPc68RecordingBlock;
    bytes(): Uint8Array;
    close(): void;
}
/** Reviewed stored payload is interleaved unsigned SpO2/pulse byte pairs. No header sniffing,guessed cadence or UTC. */
export declare function openViatomPc68Recording(input: Uint8Array, options: {
    readonly source: SourceIdentity;
    readonly requestedIndex?: number;
    readonly maxBytes?: number;
}): ViatomPc68Recording;
