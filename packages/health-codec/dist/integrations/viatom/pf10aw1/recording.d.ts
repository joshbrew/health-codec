export interface ViatomPf10Aw1RecordingOptions {
    readonly profile: "pf10aw1-sdk139-oxy10-48";
    /** Authorized expected file fields,not guessed defaults or SDK registry-model IDs. */
    readonly expectedVersion: number;
    readonly expectedFileType: number;
    readonly expectedDeviceModel: number;
    readonly expectedMagic: number;
    /** No reviewed checksum algorithm;retain the u32 source value without claiming validation. */ readonly checksum: "preserve";
    readonly maxBytes?: number;
}
export interface ViatomPf10Aw1RecordingProfile {
    readonly profile: "pf10aw1-sdk139-oxy10-48";
    readonly fileVersion: number;
    readonly fileType: number;
    readonly deviceModel: number;
    readonly header: Uint8Array;
    readonly reservedHeader2To7: Uint8Array;
    readonly trailer: Uint8Array;
    readonly checksumRaw: number;
    readonly checksumValidation: "not-established";
    readonly magicRaw: number;
    /** Device-encoded seconds are unchanged. No current-host-timezone subtraction or UTC assertion. */ readonly startSecondsRaw: number;
    /** SDK stores an int and uses it in end-time arithmetic. It is not assumed equal to decoded body pairs. */ readonly declaredSizeRaw: number;
    readonly sdkDeclaredSizeSigned: number;
    readonly intervalRaw: number;
    readonly channelTypeRaw: number;
    readonly channelBytesRaw: number;
    readonly reservedTrailer19To47: Uint8Array;
    readonly records: number;
    readonly declaredSizeMatchesRecords: boolean;
    readonly clockBasis: "record-index";
    readonly cadence: "not-established";
    readonly validity: "not-specified";
}
export interface ViatomPf10Aw1RecordingBlock {
    readonly start: number;
    readonly count: number;
    readonly done: boolean;
    readonly oxygenSaturation: Uint8Array;
    readonly pulseRate: Uint8Array;
    readonly raw: Uint8Array;
}
export interface ViatomPf10Aw1Recording {
    readonly closed: boolean;
    profile(): ViatomPf10Aw1RecordingProfile;
    /** Shared finite correlated SpO2/pulse cursor,default512/hard16384 pairs. EOF stays finite. */ readBlock(records?: number): ViatomPf10Aw1RecordingBlock;
    bytes(): Uint8Array;
    close(): void;
}
export declare function pf10Aw1RecordingPolicy(o: ViatomPf10Aw1RecordingOptions): {
    profile: "pf10aw1-sdk139-oxy10-48";
    expectedVersion: number;
    expectedFileType: number;
    expectedDeviceModel: number;
    expectedMagic: number;
    checksum: "preserve";
    maxBytes: number;
};
/** Explicit10-byte header + unsigned SpO2/pulse pairs +48-byte trailer. All native/reserved fields retained.
 * File field pins select this reviewed edition;frame CRC is not a whole-file checksum proof.
 */
export declare function openViatomPf10Aw1Recording(input: Uint8Array, options: ViatomPf10Aw1RecordingOptions): ViatomPf10Aw1Recording;
