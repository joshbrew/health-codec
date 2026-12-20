/** Expected native fields audited against Huawei Health Service Kit REST data model on 2026-10-23.
 * Unknown server extensions remain unknown. These declarations do not claim full runtime schema validation.
 * Long values use exact decimal strings outside the safe integer range; original native time units are retained.
 * @see https://developer.huawei.com/consumer/en/doc/HMSCore-References/data-model-0000001054556973
 */
export type HuaweiLong = number | string;
export interface HuaweiActivityRecord {
    readonly [extension: string]: unknown;
    readonly appInfo: HuaweiAppInfo;
    readonly id: string;
    /** Native milliseconds; returned without conversion. */
    readonly modifyTime: HuaweiLong;
    readonly name: string;
    /** Native milliseconds; returned without conversion. */
    readonly startTime: HuaweiLong;
    /** Native milliseconds; returned without conversion. */
    readonly endTime: HuaweiLong;
    readonly timeZone: string;
    /** Native milliseconds; returned without conversion. */
    readonly activeTime?: HuaweiLong;
    readonly activitySummary: HuaweiActivitySummary;
    readonly activityType: number;
    readonly deviceInfo?: HuaweiDeviceInfo;
    readonly cursor?: string;
    readonly desc?: string;
    readonly subDataRelation?: readonly HuaweiSamplePointRelation[];
    readonly details?: readonly HuaweiSampleSet[];
    readonly metadata?: string;
    readonly sourceType?: number;
    readonly abnormal?: number;
    readonly duplicate?: number;
}
export interface HuaweiActivitySummary {
    readonly [extension: string]: unknown;
    readonly dataSummary?: readonly HuaweiSamplePoint[];
    readonly paceSummary?: HuaweiPaceSummary;
    readonly activityFeature?: HuaweiSamplePoint;
    readonly sectionSummary?: readonly HuaweiSampleSection[];
    readonly performanceSummary?: HuaweiPerformanceSummary;
}
export interface HuaweiPaceSummary {
    readonly [extension: string]: unknown;
    readonly avgPace: number;
    readonly bestPace: number;
    readonly paceMap?: Readonly<Record<string, number>>;
    readonly partTimeMap?: Readonly<Record<string, number>>;
}
export interface HuaweiPerformanceSummary {
    readonly [extension: string]: unknown;
    readonly aerobicTrainingStress?: number;
    readonly anaerobicTrainingStress?: number;
    /** Unconverted native time; the endpoint defines its unit. */
    readonly recoveryTime?: number;
    readonly vo2Max?: number;
    readonly loadPeak?: number;
    readonly paceZoneStatistics?: Readonly<Record<string, number>>;
    readonly heartRateZoneStatistics?: Readonly<Record<string, number>>;
    readonly runningAbility?: number;
    readonly aerobicLoadPeak?: number;
    readonly anaerobicLoadPeak?: number;
}
export interface HuaweiAppInfo {
    readonly [extension: string]: unknown;
    readonly appName?: string;
    readonly appPackageName?: string;
    readonly appVersion?: string;
    readonly clientId?: string;
    readonly desc?: string;
}
export interface HuaweiDataCollector {
    readonly [extension: string]: unknown;
    readonly appInfo: HuaweiAppInfo;
    readonly collectorDataType: HuaweiDataType;
    readonly collectorType: string;
    readonly collectorId?: string;
    readonly collectorName?: string;
    readonly deviceInfo?: HuaweiDeviceInfo;
    readonly name?: string;
    /** Unconverted native time; the endpoint defines its unit. */
    readonly lastUpdateTime?: HuaweiLong;
}
export interface HuaweiDataType {
    readonly [extension: string]: unknown;
    readonly field: readonly HuaweiDataTypeField[];
    readonly name: string;
}
export interface HuaweiDataTypeField {
    readonly [extension: string]: unknown;
    readonly format: string;
    readonly name: string;
    readonly desc?: string;
    readonly optional?: boolean;
}
export interface HuaweiDelAuthRecord {
    readonly [extension: string]: unknown;
    readonly clientId: string;
    /** Native milliseconds; returned without conversion. */
    readonly deauthorizedTime: HuaweiLong;
    readonly packageName: string;
}
export interface HuaweiDeviceInfo {
    readonly [extension: string]: unknown;
    readonly devType: string;
    readonly manufacturer: string;
    readonly modelNum: string;
    readonly uniqueId: string;
    readonly version?: string;
    readonly prodId?: string;
    readonly devId?: string;
    readonly deviceCode?: HuaweiLong;
    readonly bindStatus?: number;
}
export interface HuaweiGroup {
    readonly [extension: string]: unknown;
    readonly sampleSet: readonly HuaweiSampleSet[];
    /** Native milliseconds; returned without conversion. */
    readonly endTime?: HuaweiLong;
    /** Native milliseconds; returned without conversion. */
    readonly startTime?: HuaweiLong;
}
export interface HuaweiGroupByTime {
    readonly [extension: string]: unknown;
    readonly duration?: HuaweiLong;
    readonly groupPeriod?: HuaweiGroupByTimeGroupPeriod;
}
export interface HuaweiGroupByTimeGroupPeriod {
    readonly [extension: string]: unknown;
    readonly timeZone: string;
    readonly unit: string;
    readonly value: number;
}
export interface HuaweiPolymerizeWith {
    readonly [extension: string]: unknown;
    readonly dataCollectorId?: string;
    readonly dataTypeName?: string;
}
export interface HuaweiSampleConfig {
    readonly [extension: string]: unknown;
    readonly type: string;
    readonly id: string;
    readonly scopeApp?: string;
    readonly scopeDeviceType?: string;
    readonly configData?: string;
    /** Unconverted native time; the endpoint defines its unit. */
    readonly modifyTime?: HuaweiLong;
}
export interface HuaweiSamplePoint {
    readonly [extension: string]: unknown;
    readonly dataTypeName: string;
    /** Native nanoseconds; returned without conversion. */
    readonly endTime: HuaweiLong;
    /** Native nanoseconds; returned without conversion. */
    readonly startTime: HuaweiLong;
    readonly value: readonly HuaweiSamplePointValue[];
    /** Native milliseconds; returned without conversion. */
    readonly modifyTime?: HuaweiLong;
    readonly originalDataCollectorId?: string;
    readonly metadata?: string;
}
export interface HuaweiSamplePointValue {
    readonly [extension: string]: unknown;
    readonly fieldName: string;
    readonly floatValue?: number;
    readonly integerValue?: number;
    readonly longValue?: HuaweiLong;
    readonly mapValue?: readonly HuaweiSamplePointMap[];
    readonly stringValue?: string;
}
export interface HuaweiSamplePointMap {
    readonly [extension: string]: unknown;
    readonly key: string;
    readonly value: HuaweiSamplePointMapVal;
}
export interface HuaweiSamplePointMapVal {
    readonly [extension: string]: unknown;
    readonly floatValue?: number;
    readonly integerValue?: number;
    readonly longValue?: HuaweiLong;
    readonly stringValue?: string;
}
export interface HuaweiSampleSection {
    readonly [extension: string]: unknown;
    readonly sectionNum: number;
    /** Native seconds; returned without conversion. */
    readonly sectionTime: HuaweiLong;
    /** Native milliseconds; returned without conversion. */
    readonly startTime: HuaweiLong;
    /** Native milliseconds; returned without conversion. */
    readonly endTime: HuaweiLong;
    readonly sectionDataList: readonly HuaweiSamplePoint[];
}
export interface HuaweiSampleSet {
    readonly [extension: string]: unknown;
    readonly dataCollectorId: string;
    /** Native nanoseconds; returned without conversion. */
    readonly endTime: HuaweiLong;
    readonly samplePoints: readonly HuaweiSamplePoint[];
    /** Native nanoseconds; returned without conversion. */
    readonly startTime: HuaweiLong;
    readonly timeZone: string;
    readonly cursor?: string;
}
export interface HuaweiScopeLangItem {
    readonly [extension: string]: unknown;
    readonly url2Desc: Readonly<Record<string, string>>;
    /** Unconverted native time; the endpoint defines its unit. */
    readonly authTime: string;
    /** The reference table says Long; deployed response shape needs account acceptance. */
    readonly appName: HuaweiLong;
    readonly appIconPath: string;
}
export interface HuaweiSubscription {
    readonly [extension: string]: unknown;
    readonly appId: string;
    readonly eventType: string;
    readonly type: string;
    readonly subType: string;
    readonly subscriptionMode: number;
    readonly subscriberId: string;
    readonly subscriptionId: string;
    readonly openId: string;
    /** Registration examples also contain JSON null and the literal string null. */
    readonly goalInfo?: HuaweiGoalInfo | null | "null";
}
export interface HuaweiEventType {
    readonly [extension: string]: unknown;
    readonly type: string;
    readonly subType: string;
    readonly eventType: string;
    readonly goalInfo?: HuaweiGoalInfo;
}
export interface HuaweiEvent {
    readonly [extension: string]: unknown;
    readonly eventId?: string;
    readonly name: string;
    /** Unconverted native time; the endpoint defines its unit. */
    readonly holdingTime: HuaweiLong;
    readonly timeZone: string;
    readonly city: string;
    readonly type: number;
    readonly subType: number;
    readonly totalDistance: number;
    readonly userChosenGroupType: number;
    readonly userChosenDistance?: number;
    /** Unconverted native time; the endpoint defines its unit. */
    readonly modifyTime?: HuaweiLong;
    /** Unconverted native time; the endpoint defines its unit. */
    readonly createTime?: HuaweiLong;
    readonly appInfo: HuaweiAppInfo;
}
export interface HuaweiGoalInfo {
    readonly [extension: string]: unknown;
    /** Native milliseconds; returned without conversion. */
    readonly createTime?: HuaweiLong;
    readonly startDay: number;
    readonly recurrence: HuaweiRecurrence;
    readonly goals: readonly HuaweiGoal[];
}
export interface HuaweiRecurrence {
    readonly [extension: string]: unknown;
    readonly count: number;
    readonly unit: number;
    readonly expectedAchievedCount?: number;
}
export interface HuaweiGoal {
    readonly [extension: string]: unknown;
    readonly goalType: number;
    readonly metricGoal?: HuaweiMetricGoal;
    readonly durationGoal?: HuaweiDurationGoal;
    readonly frequencyGoal?: HuaweiFrequencyGoal;
}
export interface HuaweiMetricGoal {
    readonly [extension: string]: unknown;
    readonly value: number;
    readonly fieldName: string;
    readonly dataType: string;
    readonly healthRecordType?: string;
    readonly activityTypes?: readonly number[];
}
export interface HuaweiDurationGoal {
    readonly [extension: string]: unknown;
    readonly duration: HuaweiLong;
    readonly dataType: string;
    readonly healthRecordType?: string;
    readonly activityTypes?: readonly number[];
}
export interface HuaweiFrequencyGoal {
    readonly [extension: string]: unknown;
    readonly frequency: number;
    readonly dataType: string;
    readonly healthRecordType?: string;
    readonly activityTypes?: readonly number[];
}
export interface HuaweiAchieveRecord {
    readonly [extension: string]: unknown;
    readonly openId: string;
    readonly appId: string;
    readonly subscriptionId: string;
    readonly periodIndex: number;
    readonly periodStartDay: number;
    readonly periodEndDay: number;
    readonly goalAchieve: readonly HuaweiGoalAchieve[];
}
export interface HuaweiGoalAchieve {
    readonly [extension: string]: unknown;
    readonly goalType: number;
    readonly metricGoal?: HuaweiMetricGoal;
    readonly durationGoal?: HuaweiDurationGoal;
    readonly achievedResult: string;
    readonly achievedFlag: boolean;
}
export interface HuaweiMetaData {
    readonly [extension: string]: unknown;
    readonly metaKey: string;
    readonly metaValue: string;
}
export interface HuaweiHealthRecord {
    readonly [extension: string]: unknown;
    readonly id?: string;
    readonly dataTypeName: string;
    /** Native nanoseconds; returned without conversion. */
    readonly endTime: HuaweiLong;
    /** Native nanoseconds; returned without conversion. */
    readonly startTime: HuaweiLong;
    readonly value: readonly HuaweiSamplePointValue[];
    /** Native milliseconds; returned without conversion. */
    readonly modifyTime?: HuaweiLong;
    readonly originalDataCollectorId?: string;
    readonly metadata?: string;
    readonly subDataRelation?: readonly HuaweiSamplePointRelation[];
    readonly subData?: Readonly<Record<string, HuaweiSampleSet>>;
}
export interface HuaweiHealthRecords {
    readonly [extension: string]: unknown;
    readonly healthRecords: readonly HuaweiHealthRecord[];
    readonly timeZone: string;
    readonly cursor?: string;
}
export interface HuaweiSamplePointRelation {
    readonly [extension: string]: unknown;
    readonly dataTypeName: string;
    /** Native nanoseconds; returned without conversion. */
    readonly endTime: HuaweiLong;
    /** Native nanoseconds; returned without conversion. */
    readonly startTime: HuaweiLong;
    readonly dataCollectorId: string;
}
export interface HuaweiDeviceBindResp {
    readonly [extension: string]: unknown;
    readonly deviceCode: HuaweiLong;
    readonly dataCollectors: readonly HuaweiDataCollector[];
}
export interface HuaweiWorkout {
    readonly [extension: string]: unknown;
    readonly workoutId?: string;
    readonly name: string;
    readonly description?: string;
    /** Unconverted native time; the endpoint defines its unit. */
    readonly createTime?: HuaweiLong;
    /** Unconverted native time; the endpoint defines its unit. */
    readonly modifyTime?: HuaweiLong;
    readonly actionCombine: readonly HuaweiActionCombine[];
}
export interface HuaweiActionCombine {
    readonly [extension: string]: unknown;
    readonly repeatTimes: number;
    readonly actionList: readonly HuaweiRunAction[];
}
export interface HuaweiRunAction {
    readonly [extension: string]: unknown;
    readonly name: string;
    readonly describe?: string;
    readonly target?: HuaweiTarget;
    readonly strength?: HuaweiStrength;
}
export interface HuaweiTarget {
    readonly [extension: string]: unknown;
    readonly name: string;
    readonly value: number;
}
export interface HuaweiStrength {
    readonly [extension: string]: unknown;
    readonly name: string;
    readonly valueH: number;
    readonly valueL: number;
}
export interface HuaweiHealthTrend {
    readonly [extension: string]: unknown;
    readonly dataType: string;
    readonly item: string;
    readonly trendPeriod: number;
    readonly startDate: number;
    readonly endDate: number;
    readonly statistical: boolean;
    readonly daysNeed?: number;
    readonly trendConclusion?: number;
    readonly trendResult?: number;
    readonly trendSplitPosition?: HuaweiLong;
    readonly format?: number;
    readonly frontValue?: string;
    readonly backValue?: string;
    readonly diffValue?: string;
    readonly trendDescText?: string;
    readonly statValues?: readonly HuaweiPeriodStatistic[];
}
export interface HuaweiPeriodStatistic {
    readonly [extension: string]: unknown;
    readonly startDate: number;
    readonly avgValue?: string;
    readonly minValue?: string;
    readonly maxValue?: string;
    readonly valueQuality?: number;
}
export interface HuaweiAthleticPerformance {
    readonly [extension: string]: unknown;
    readonly runningAbility: number;
    readonly condition: number;
    readonly fitness: number;
    readonly fatigue: number;
}
export interface HuaweiPredictedTimes {
    readonly [extension: string]: unknown;
    readonly km1: number;
    readonly km3: number;
    readonly km5: number;
    readonly km10: number;
    readonly halfMarathon: number;
    readonly marathon: number;
}
export interface HuaweiSportReports {
    readonly [extension: string]: unknown;
    readonly activityType?: string;
    readonly personalBest?: readonly HuaweiBestSportReports[];
    readonly accumulate?: readonly HuaweiAccumulatedSportReports[];
}
export interface HuaweiAccumulatedSportReports {
    readonly [extension: string]: unknown;
    readonly name?: string;
    readonly value?: number;
    readonly startDate?: HuaweiLong;
    readonly endDate?: HuaweiLong;
}
export interface HuaweiBestSportReports {
    readonly [extension: string]: unknown;
    readonly name?: string;
    readonly value?: number;
    /** Unconverted native time; the endpoint defines its unit. */
    readonly startTime?: HuaweiLong;
    /** Unconverted native time; the endpoint defines its unit. */
    readonly endTime?: HuaweiLong;
    readonly recordDay?: HuaweiLong;
}
