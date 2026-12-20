import type { CloudContext } from "../../../cloud/types.js";
export type OmronUsMetric = "bloodpressure" | "activity" | "weight";
export type OmronInteger = number | `${bigint}`;
export type OmronNumeric = number | `${number}`;
export interface OmronRecordBase {
    readonly [field: string]: unknown;
    readonly id: OmronInteger;
    /** Provider date/time string;examples omit a zone. Never inferred as UTC. */ readonly dateTime?: string;
    readonly dateTimeLocal?: string;
    /** Examples use offset seconds or clock strings;preserved rather than guessed/reformatted. */ readonly dateTimeUtcOffset?: string;
    /** "manual" denotes an app-entered reading,not a device measurement. */ readonly deviceType?: string;
}
/** Native US pressure record. Consult unit fields;AFib zero values are preserved,not converted to missing readings. */
export interface OmronBloodPressure extends OmronRecordBase {
    readonly systolic: OmronNumeric;
    readonly diastolic: OmronNumeric;
    readonly bloodPressureUnits?: string;
    readonly pulse: OmronNumeric;
    readonly pulseUnits?: string;
    /** Device/provider flag;zero measurements accompanying true remain zero,not silently removed. */ readonly possibleAfib?: boolean;
}
/** Native hour-of-day bucket in the record's source clock;not a UTC timestamp. */
export interface OmronHourlyActivity {
    readonly [field: string]: unknown;
    readonly hour?: string;
    readonly steps?: OmronInteger;
    readonly aerobicSteps?: OmronInteger;
    readonly calories?: OmronNumeric;
    readonly distance?: OmronNumeric;
}
/** Daily aggregate,possibly replaced by a later upload. Upsert by native identity;do not sum repeated daily snapshots. */
export interface OmronActivity extends OmronRecordBase {
    readonly steps?: OmronInteger;
    readonly aerobicSteps?: OmronInteger;
    readonly calories?: OmronNumeric;
    readonly caloriesUnits?: string;
    readonly dailyDistance?: OmronNumeric;
    readonly distanceUnits?: string;
    readonly hourlyActivityData?: readonly OmronHourlyActivity[];
}
/** Native weight/body-composition record. Negative sentinels and numeric strings remain unchanged;weightPref supplies source units. */
export interface OmronWeight extends OmronRecordBase {
    readonly idExt?: OmronInteger;
    readonly weight: OmronNumeric;
    readonly weightPref?: string;
    readonly restingMetabolism?: OmronNumeric;
    readonly visceralFatLevel?: OmronNumeric;
    readonly skeletalMusclePercentage?: OmronNumeric;
    readonly bodyFatPercentage?: OmronNumeric;
    readonly bmiValue?: OmronNumeric;
}
export interface OmronRecords {
    readonly bloodpressure: OmronBloodPressure;
    readonly activity: OmronActivity;
    readonly weight: OmronWeight;
}
export type OmronPaginationKey = OmronInteger | null;
export interface OmronMeasurementResponse<K extends OmronUsMetric = OmronUsMetric> {
    readonly [field: string]: unknown;
    readonly status: 0;
    readonly result: {
        readonly [field: string]: unknown;
        readonly bloodPressure?: readonly OmronBloodPressure[];
        readonly activity?: readonly OmronActivity[];
        readonly weight?: readonly OmronWeight[];
        readonly paginationKey?: {
            readonly [field: string]: unknown;
            readonly bloodpressurePaginationKey?: OmronPaginationKey;
            readonly activityPaginationKey?: OmronPaginationKey;
            readonly weightPaginationKey?: OmronPaginationKey;
        };
        /** Preserved only;new integrations use explicit pagination keys,not a since-date fallback. */ readonly truncated?: boolean;
        readonly measurementCount?: number;
    };
}
export interface OmronMeasurementQuery<K extends OmronUsMetric = OmronUsMetric> {
    readonly type: K;
    /** Inclusive provider start-date input as YYYY-MM-DD;no inferred timezone conversion. */ readonly since?: string;
    /** Local resource bound1..1000;not a claim about the provider's plan quota. */ readonly limit?: number;
    readonly sortOrder?: "asc" | "desc";
    readonly includeHourlyActivity?: boolean;
    readonly paginationKey?: OmronPaginationKey;
}
/** One account-bound native page. Literal type narrows records;raw preserves the complete parsed provider envelope. */
export interface OmronMeasurementPage<K extends OmronUsMetric> {
    readonly providerUserId: string;
    readonly type: K;
    readonly records: readonly OmronRecords[K][];
    readonly nextKey: OmronPaginationKey;
    readonly raw: OmronMeasurementResponse<K>;
}
export interface OmronUsDataOptions {
    readonly environment: "sandbox" | "production";
    readonly request: CloudContext["request"];
    readonly accessToken: string;
    /** Host-verified token subject. This client does not treat a decoded JWT or webhook id as authentication. */ readonly providerUserId: string;
    /** Required host authorization/notification gate,run before every page. Never call this API on a periodic polling timer. */
    readonly authorizeRead: (request: {
        readonly providerUserId: string;
        readonly type: OmronUsMetric;
    }) => void | Promise<void>;
}
export interface OmronTokenResponse {
    readonly [field: string]: unknown;
    readonly access_token: string;
    readonly refresh_token: string;
    readonly id_token?: string;
    readonly success?: boolean;
    /** Public examples use camel case;OAuth field descriptions also name the snake-case fields. All native fields are preserved. */
    readonly expiresIn?: number;
    readonly expires_in?: number;
    readonly tokenType?: string;
    readonly token_type?: string;
}
export interface OmronNotification {
    readonly id: string;
    readonly timestamp: number | string;
    readonly type: OmronUsMetric;
}
