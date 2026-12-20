export declare const viatomPc80ScpBytes = 9796;
export type ViatomPc80RecordCalibration = "native-counts" | "documented-centered-1/330" | "header-centered-nanovolts";
export interface ViatomPc80RecordOptions {
    readonly profile: "pc80b-scp-fixed-9796-v1";
    /** Explicit reviewed manufacturer raw16LE/low12 profile;no generic Huffman/differential inference. */
    readonly waveCodec: "raw12le-centered2048";
    /** Defaultrequire:CRC16/CCITT-FALSE over file/sections excluding their own first2 bytes. preserve is explicit forensic inspection only. */
    readonly checksum?: "require" | "preserve";
    readonly calibration?: ViatomPc80RecordCalibration;
}
export interface ViatomPc80ScpCheck {
    readonly stored: number;
    readonly calculated: number;
    readonly matches: boolean;
}
export interface ViatomPc80ScpSection {
    readonly id: number;
    readonly offset: number;
    readonly length: number;
    readonly version: number;
    readonly protocolVersion: number;
    readonly reserved: Uint8Array;
    readonly header: Uint8Array;
    readonly crc: ViatomPc80ScpCheck;
}
export interface ViatomPc80RecordHeader {
    readonly profile: "pc80b-scp-fixed-9796-v1";
    readonly bytes: 9796;
    readonly samples: 4500;
    readonly channels: 1;
    readonly integrity: {
        readonly policy: "require" | "preserve";
        readonly verified: boolean;
        readonly file: ViatomPc80ScpCheck;
    };
    readonly sections: readonly ViatomPc80ScpSection[];
    /** Exact6 directory entries;positions are native1-based file positions,not zero-based offsets. */
    readonly directory: readonly {
        readonly id: number;
        readonly length: number;
        readonly position: number;
    }[];
    /** Civil fields from manufacturer-specific section1 offsets;no UTC/timezone conversion. */
    readonly calendar: {
        readonly year: number;
        readonly month: number;
        readonly day: number;
        readonly hour: number;
        readonly minute: number;
        readonly second: number;
        readonly valid: boolean;
    };
    readonly amplitudeNanovoltsPerUnit: number;
    readonly sampleIntervalMicroseconds: number;
    readonly nominalSampleRateHz: 150;
    readonly clockBasis: "sample-index";
    readonly differenceCode: 0;
    readonly bimodalCode: 0;
    readonly leadBytes: 9000;
    readonly summary: {
        readonly heartRate: number;
        readonly gainCode: number;
        readonly resultCode: number;
        readonly filterMode: number;
    };
    readonly calibration: ViatomPc80RecordCalibration;
}
export interface ViatomPc80RecordBlock {
    readonly start: number;
    readonly count: number;
    readonly done: boolean;
    readonly wave: {
        readonly rawWords: Uint16Array;
        readonly values: Uint16Array;
        readonly millivolts: Float64Array | null;
        readonly raw: Uint8Array;
        readonly unit: "native-count";
        readonly calibration: ViatomPc80RecordCalibration;
        readonly scaleMillivoltsPerCount: number | null;
        readonly sampleIntervalMicroseconds: number;
        readonly clockBasis: "sample-index";
    };
}
export interface ViatomPc80Recording {
    readonly closed: boolean;
    metadata(): ViatomPc80RecordHeader;
    bytes(): Uint8Array;
    /** Complete original selected section,including its header/CRC. */
    section(id: 0 | 1 | 2 | 3 | 6 | 9): Uint8Array;
    /** Sequential finite cursor,default256,max4096 samples. No decoded history or implicit seek. */
    readBlock(count?: number): ViatomPc80RecordBlock;
    close(): {
        readonly forced: false;
    };
}
/** CRC16/CCITT-FALSE,poly1021/initFFFF/no xor/reflection;input excludes the stored CRC. */
export declare function viatomPc80ScpCrc16(input: Uint8Array): number;
/** Strict original fixed manufacturer SCP profile,not a universal SCP decoder. CRCs,declared lengths/directory,one lead and raw-wave flags are checked. */
export declare function openViatomPc80Recording(input: Uint8Array, options: ViatomPc80RecordOptions): ViatomPc80Recording;
