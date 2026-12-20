import type { CloudContext } from '../../../cloud/types.js';
export type IHealthNumeric = number | `${number}`;
/** Native epoch seconds or source text. Formatted measurement/start/end fields coexist without replacing source timestamps. */
export type IHealthTime = number | string;
export type IHealthLocale = 'default' | 'en_US' | 'en_UK' | 'user';
export interface IHealthRecord {
    readonly [field: string]: unknown;
    readonly DataID: string | number;
    readonly MDate?: IHealthTime;
    readonly LastChangeTime?: IHealthTime;
    /** Provider spelling/source values retained;app-entered data is not relabeled as hardware acquisition. */ readonly DataSource?: string;
    readonly TimeZone?: string;
    readonly time_zone?: string | number;
    readonly measurement_time?: string;
    /** Native -1 location sentinels remain -1. */ readonly Lat?: IHealthNumeric;
    readonly Lon?: IHealthNumeric;
    readonly Note?: string;
}
/** HP=systolic,LP=diastolic. Units live on the page's BPUnit;no conversion is inferred. */
export interface IHealthBloodPressure extends IHealthRecord {
    readonly HP?: IHealthNumeric;
    readonly LP?: IHealthNumeric;
    readonly HR?: IHealthNumeric;
    readonly BPL?: IHealthNumeric; /** -1:no data,0:no,1:yes;provider flag,not an inferred diagnosis. */
    readonly IsArr?: IHealthNumeric;
}
/** Vendor spelling MuscaleValue is canonical. Composition values retain the provider's declared units/semantics. */
export interface IHealthWeight extends IHealthRecord {
    readonly BMI?: IHealthNumeric;
    readonly BoneValue?: IHealthNumeric;
    readonly DCI?: IHealthNumeric;
    readonly FatValue?: IHealthNumeric;
    readonly MuscaleValue?: IHealthNumeric;
    readonly WaterValue?: IHealthNumeric;
    readonly WeightValue?: IHealthNumeric;
    readonly VFR?: IHealthNumeric;
}
export interface IHealthGlucose extends IHealthRecord {
    readonly BG?: IHealthNumeric;
    readonly DinnerSituation?: IHealthNumeric;
    readonly DrugSituation?: IHealthNumeric;
    readonly Carbs?: IHealthNumeric; /** Public tables do not specify item schemas;preserved without fabricated medication types. */
    readonly MedicineList?: unknown;
    readonly InsulinList?: unknown;
}
export interface IHealthOxygen extends IHealthRecord {
    readonly BO?: IHealthNumeric;
    readonly HR?: IHealthNumeric;
}
export interface IHealthActivity extends IHealthRecord {
    readonly Calories?: IHealthNumeric;
    readonly DistanceTraveled?: IHealthNumeric;
    readonly Steps?: IHealthNumeric;
}
export interface IHealthSleep extends IHealthRecord {
    readonly Awaken?: IHealthNumeric;
    readonly EndTime?: IHealthTime;
    readonly FallSleep?: IHealthNumeric;
    readonly HoursSlept?: IHealthNumeric;
    readonly SleepEfficiency?: IHealthNumeric;
    readonly StartTime?: IHealthTime;
    readonly start_time?: string;
    readonly end_time?: string;
}
export interface IHealthFood extends IHealthRecord {
    readonly Amount?: IHealthNumeric;
    readonly Calories?: IHealthNumeric;
    readonly FoodKind?: string | number;
    readonly FoodName?: string;
}
export interface IHealthSport extends IHealthRecord {
    readonly Calories?: IHealthNumeric;
    readonly SportEndTime?: IHealthTime;
    readonly SportName?: string;
    readonly SportStartTime?: IHealthTime;
    readonly start_time?: string;
    readonly end_time?: string;
}
export interface IHealthTemperature extends IHealthRecord {
    readonly Result?: IHealthNumeric;
}
export interface IHealthHeartRate extends IHealthRecord {
    readonly HeartRate?: IHealthNumeric;
}
export interface IHealthRecords {
    readonly bloodPressure: IHealthBloodPressure;
    readonly weight: IHealthWeight;
    readonly glucose: IHealthGlucose;
    readonly oxygenSaturation: IHealthOxygen;
    readonly activity: IHealthActivity;
    readonly sleep: IHealthSleep;
    readonly food: IHealthFood;
    readonly sport: IHealthSport;
    readonly temperature: IHealthTemperature;
    readonly heartRate: IHealthHeartRate;
}
export type IHealthMetric = keyof IHealthRecords;
export type IHealthApiName = 'OpenApiBP' | 'OpenApiWeight' | 'OpenApiBG' | 'OpenApiSpO2' | 'OpenApiActivity' | 'OpenApiSleep' | 'OpenApiFood' | 'OpenApiSport' | 'OpenApiT' | 'OpenApiHR' | 'OpenApiUserInfo';
export interface IHealthProfile {
    readonly [field: string]: unknown;
    readonly userid: string;
    readonly HeightUnit?: number | string;
    readonly WeightUnit?: number | string;
    readonly dateofbirth?: IHealthTime;
    readonly gender?: string;
    readonly height?: IHealthNumeric;
    readonly logo?: string;
    readonly nickname?: string;
    readonly weight?: IHealthNumeric;
}
export interface IHealthListFields {
    readonly bloodPressure: 'BPDataList';
    readonly weight: 'WeightDataList';
    readonly glucose: 'BGDataList';
    readonly oxygenSaturation: 'BODataList';
    readonly activity: 'ARDataList';
    readonly sleep: 'SRDataList';
    readonly food: 'FoodDataList';
    readonly sport: 'SPORTDataList';
    readonly temperature: 'TemperatureDataList';
    readonly heartRate: 'HeartRateDataList';
}
/** Source envelope with credential-bearing fields/URL parameters removed;record fields and unit codes otherwise remain native. */
export type IHealthMeasurementResponse<M extends IHealthMetric> = {
    readonly [K in IHealthListFields[M]]: readonly IHealthRecords[M][];
} & {
    readonly [field: string]: unknown;
    readonly CurrentRecordCount?: number;
    readonly PageLength?: number;
    readonly PageNumber?: number;
    readonly RecordCount?: number;
    readonly NextPageUrl?: string | null;
    readonly PrevPageUrl?: string | null;
    readonly BPUnit?: number | string;
    readonly WeightUnit?: number | string;
    readonly BGUnit?: number | string;
    readonly DistanceUnit?: number | string;
    readonly FoodUnit?: number | string;
    readonly TemperatureUnit?: number | string;
};
export interface IHealthQuery {
    /** Unix seconds,not milliseconds;omit only to accept the provider's bounded default history. */ readonly startTime?: number;
    readonly endTime?: number;
    /** One-based native page index. */ readonly pageIndex?: number;
    /** Local bound1..1000,default100;not a statement of the account's provider quota/page maximum. */ readonly count?: number;
    readonly locale?: IHealthLocale;
}
export interface IHealthPage<M extends IHealthMetric> {
    readonly providerUserId: string;
    readonly metric: M;
    readonly records: readonly IHealthRecords[M][];
    readonly nextPageIndex: number | null;
    readonly raw: IHealthMeasurementResponse<M>;
}
export interface IHealthDataOptions {
    readonly clientId: string;
    readonly clientSecret: string;
    readonly redirectUri: string;
    readonly sc: string;
    /** Per-API assigned values;do not reuse one API's SV for another API. */ readonly sv: Readonly<Partial<Record<IHealthApiName, string>>>;
    readonly accessToken: string;
    readonly providerUserId: string;
    readonly apiNames: readonly IHealthApiName[];
    readonly request: CloudContext['request'];
    /** Required host principal/account/consent/quota gate before each data/profile request. No scheduler or account selection is inferred. */
    readonly authorizeRead: (input: {
        readonly providerUserId: string;
        readonly apiName: IHealthApiName;
    }) => void | Promise<void>;
}
export interface IHealthTokenResponse {
    readonly [field: string]: unknown;
    readonly APIName: string;
    readonly AccessToken: string;
    readonly RefreshToken: string;
    readonly Expires: number;
    readonly UserID?: string;
    readonly client_para?: string;
    readonly token_type?: string;
}
export type IHealthAuthorizationGrant = IHealthTokenResponse & {
    readonly UserID: string;
};
export interface IHealthUnbindingResponse {
    readonly [field: string]: unknown;
    readonly BackValue?: unknown;
    readonly Error?: string;
    readonly ErrorCode?: number | string;
    readonly ErrorDescription?: string;
    readonly Client_Para?: unknown;
}
export interface IHealthNotification {
    readonly [field: string]: unknown;
    readonly CollectionType: 'bp' | 'weight' | 'glucose' | 'spo2' | 'activity' | 'sleep' | 'food' | 'sport' | 'temperature' | 'heartrate' | 'userinfo';
    readonly MDate: string;
    readonly UserID: string;
    readonly SubscriptionId: string;
}
