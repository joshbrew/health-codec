import type { ViatomCheckmeCalendar } from "../checkme/calendar.js";
export type ViatomS3StoredLayout = "header80" | "trailer88";
interface Policy<P extends string> {
    readonly profile: P;
    readonly expectedVersion: number;
    /** Header byte1 is operation mode in header80 and file type in trailer88;pin it explicitly. */
    readonly expectedType: number;
    readonly maxBytes?: number;
    readonly maxSamples?: number;
}
/** One authoritative reader with explicit native layout selection;no magic/filename fallback. */
export type ViatomS3RecordOptions<P extends string = "oxy-s3-stored-sdk139"> = Policy<P> & ({
    readonly layout: "header80";
    readonly expectedDeviceModel?: never;
    readonly expectedChannelType?: never;
    readonly expectedChannelBytes?: never;
    readonly checksum?: never;
} | {
    readonly layout: "trailer88";
    readonly expectedDeviceModel: number;
    readonly expectedChannelType: number;
    readonly expectedChannelBytes: number;
    /** No S3 file checksum algorithm established;explicitly accept preservation only. */ readonly checksum: "preserve";
});
/** Raw vendor summary,not recomputed scores,clinical stages or normalized duration units. */
export interface ViatomS3StoredSummary {
    readonly asleepTimeRaw: number;
    readonly averageSpo2Raw: number;
    readonly minimumSpo2Raw: number;
    readonly drops3Raw: number;
    readonly drops4Raw: number;
    readonly asleepPercentRaw: number;
    readonly durationBelow90Raw: number;
    readonly dropsBelow90Raw: number;
    readonly oxygenScoreRaw: number;
    readonly stepsRaw: number;
    readonly averageHeartRateRaw: number;
    readonly startTimestampRaw: number;
    readonly endTimestampRaw: number;
    readonly awakeDurationRaw: number;
    readonly deepDurationRaw: number;
    readonly lightDurationRaw: number;
    readonly totalDurationRaw: number;
    readonly wakeCountRaw: number;
    readonly interpretation: "vendor-summary";
}
export interface ViatomS3RecordMetadata<P extends string = "oxy-s3-stored-sdk139", N extends string = "BBSM S3", I extends number = 199> {
    readonly profile: P;
    readonly model: N;
    readonly sdkModelId: I;
    readonly layout: ViatomS3StoredLayout;
    readonly version: number;
    readonly type: number;
    readonly bytes: number;
    readonly samples: number;
    readonly rowBytes: 4;
    readonly header: Uint8Array;
    readonly trailer: Uint8Array | null;
    readonly summary: ViatomS3StoredSummary;
    /** Header80 calendar is raw civil data including a validity flag;never converted with host timezone. */
    readonly calendar: ViatomCheckmeCalendar | null;
    readonly sourceTimeRaw: number | null;
    readonly clockBasis: "native-calendar-or-word-unresolved";
    readonly sampleRateHz: null;
    readonly durationRaw: number;
    /** Declared full byte size for header80;declared row count for trailer88. Checked against complete input. */
    readonly declaredSizeRaw: number;
    readonly intervalRaw: number | null;
    readonly deviceModelRaw: number | null;
    readonly channelTypeRaw: number | null;
    readonly channelBytesRaw: number | null;
    readonly checksumRaw: number | null;
    readonly magicRaw: number | null;
    readonly integrity: "unverified";
}
export interface ViatomS3StoredSamples {
    readonly raw: Uint8Array;
    readonly startSample: number;
    readonly spo2: Uint8Array;
    readonly pulseRate: Uint8Array;
    /** Full source packed byte retained before SDK low6*2 motion projection and reminder bits. */
    readonly motionFlagsRaw: Uint8Array;
    readonly motionSdk: Uint8Array;
    readonly remindHeartRate: Uint8Array;
    readonly remindSpo2: Uint8Array;
    readonly sleepFlagsRaw: Uint8Array;
    readonly quietRaw: Uint8Array;
    /** High nibble only;no numeric-code-to-clinical-stage mapping established. */
    readonly sleepStatusRaw: Uint8Array;
    readonly clockBasis: "sample-index";
    readonly validity: "not-specified";
}
export interface ViatomS3RecordBlock {
    readonly start: number;
    readonly count: number;
    readonly done: boolean;
    readonly data: ViatomS3StoredSamples;
}
export interface ViatomS3Recording<P extends string = "oxy-s3-stored-sdk139", N extends string = "BBSM S3", I extends number = 199> {
    readonly closed: boolean;
    metadata(): ViatomS3RecordMetadata<P, N, I>;
    bytes(): Uint8Array;
    /** One finite cursor;default256,max4096 rows;EOF returns an empty done block. */
    readBlock(samples?: number): ViatomS3RecordBlock;
    close(): void;
}
export {};
