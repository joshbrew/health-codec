/** Primary Zepp Open Platform documentation audited 2026-10-22. Preserve source seconds/ms, offsets, validity, native keys and vendor definitions. */
/** Expected native fields from the public Zepp example; examples do not establish complete requiredness. Unknown fields and null-only shapes remain explicit. */
export interface ZeppUserProfileApi {
    readonly [field: string]: unknown;
    readonly "userId"?: string | null;
    readonly "gender"?: number | null;
    readonly "birthday"?: string | null;
    readonly "nickName"?: string | null;
    readonly "avatar"?: string | null;
}
/** Expected native fields from the public Zepp example; examples do not establish complete requiredness. Unknown fields and null-only shapes remain explicit. */
export interface ZeppHeartrateDataPullItemsItem {
    readonly [field: string]: unknown;
    readonly "date"?: string | null;
    readonly "minute"?: number | null;
    readonly "lastSyncTime"?: number | null;
    readonly "heartRateData"?: number | null;
    readonly "timestamp"?: number | null;
    readonly "measureType"?: string | null;
}
/** Expected native fields from the public Zepp example; examples do not establish complete requiredness. Unknown fields and null-only shapes remain explicit. */
export interface ZeppHeartrateDataPull {
    readonly [field: string]: unknown;
    readonly "items"?: readonly ZeppHeartrateDataPullItemsItem[] | null;
}
/** Expected native fields from the public Zepp example; examples do not establish complete requiredness. Unknown fields and null-only shapes remain explicit. */
export interface ZeppBodyDataPullItemsItem {
    readonly [field: string]: unknown;
    readonly "weight"?: number | null;
    readonly "height"?: number | null;
    readonly "bmi"?: number | null;
    readonly "fatRate"?: number | null;
    readonly "bodyWaterRate"?: number | null;
    readonly "boneMass"?: number | null;
    readonly "metabolism"?: number | null;
    readonly "muscleRate"?: number | null;
    readonly "visceralFat"?: number | null;
    readonly "weightType"?: number | null;
    readonly "timestamp"?: number | null;
}
/** Expected native fields from the public Zepp example; examples do not establish complete requiredness. Unknown fields and null-only shapes remain explicit. */
export interface ZeppBodyDataPull {
    readonly [field: string]: unknown;
    readonly "items"?: readonly ZeppBodyDataPullItemsItem[] | null;
}
/** Expected native fields from the public Zepp example; examples do not establish complete requiredness. Unknown fields and null-only shapes remain explicit. */
export interface ZeppActivityDataLegacyItemsItem {
    readonly [field: string]: unknown;
    readonly "date"?: string | null;
    readonly "lastSyncTime"?: number | null;
    readonly "steps"?: number | null;
    readonly "distance"?: number | null;
    readonly "walkTime"?: number | null;
    readonly "runDistance"?: number | null;
    readonly "runTime"?: number | null;
    readonly "calories"?: number | null;
    readonly "runCalories"?: number | null;
    readonly "hour"?: number | null;
}
/** Expected native fields from the public Zepp example; examples do not establish complete requiredness. Unknown fields and null-only shapes remain explicit. */
export interface ZeppActivityDataLegacy {
    readonly [field: string]: unknown;
    readonly "items"?: readonly ZeppActivityDataLegacyItemsItem[] | null;
}
/** Expected native fields from the public Zepp example; examples do not establish complete requiredness. Unknown fields and null-only shapes remain explicit. */
export interface ZeppSleepDataLegacyItemsItem {
    readonly [field: string]: unknown;
    readonly "date"?: string | null;
    readonly "lastSyncTime"?: number | null;
    readonly "deepSleepTime"?: number | null;
    readonly "shallowSleepTime"?: number | null;
    readonly "wakeTime"?: number | null;
    readonly "sleepScore"?: number | null;
    readonly "rem"?: number | null;
    readonly "rhr"?: number | null;
    readonly "sleepHrv"?: number | null;
}
/** Expected native fields from the public Zepp example; examples do not establish complete requiredness. Unknown fields and null-only shapes remain explicit. */
export interface ZeppSleepDataLegacy {
    readonly [field: string]: unknown;
    readonly "items"?: readonly ZeppSleepDataLegacyItemsItem[] | null;
}
/** Expected native fields from the public Zepp example; examples do not establish complete requiredness. Unknown fields and null-only shapes remain explicit. */
export interface ZeppActivityEventsActivityFilesItem {
    readonly [field: string]: unknown;
    readonly "userId"?: string | null;
    readonly "summaryId"?: string | null;
    readonly "fileType"?: string | null;
    readonly "callbackURL"?: string | null;
    readonly "activityType"?: string | null;
    readonly "deviceName"?: string | null;
    readonly "startTimeInSeconds"?: number | null;
    readonly "activityId"?: number | string | null;
    readonly "manual"?: boolean | null;
}
/** Expected native fields from the public Zepp example; examples do not establish complete requiredness. Unknown fields and null-only shapes remain explicit. */
export interface ZeppActivityEvents {
    readonly [field: string]: unknown;
    readonly "activityFiles"?: readonly ZeppActivityEventsActivityFilesItem[] | null;
}
/** Expected native fields from the public Zepp example; examples do not establish complete requiredness. Unknown fields and null-only shapes remain explicit. */
export interface ZeppSleepEventsSleepsItemSleepLevelsMapDeepItem {
    readonly [field: string]: unknown;
    readonly "startTimeInSeconds"?: number | null;
    readonly "endTimeInSeconds"?: number | null;
}
/** Expected native fields from the public Zepp example; examples do not establish complete requiredness. Unknown fields and null-only shapes remain explicit. */
export interface ZeppSleepEventsSleepsItemSleepLevelsMapLightItem {
    readonly [field: string]: unknown;
    readonly "startTimeInSeconds"?: number | null;
    readonly "endTimeInSeconds"?: number | null;
}
/** Expected native fields from the public Zepp example; examples do not establish complete requiredness. Unknown fields and null-only shapes remain explicit. */
export interface ZeppSleepEventsSleepsItemSleepLevelsMapRemItem {
    readonly [field: string]: unknown;
    readonly "startTimeInSeconds"?: number | null;
    readonly "endTimeInSeconds"?: number | null;
}
/** Expected native fields from the public Zepp example; examples do not establish complete requiredness. Unknown fields and null-only shapes remain explicit. */
export interface ZeppSleepEventsSleepsItemSleepLevelsMapAwakeItem {
    readonly [field: string]: unknown;
    readonly "startTimeInSeconds"?: number | null;
    readonly "endTimeInSeconds"?: number | null;
}
/** Expected native fields from the public Zepp example; examples do not establish complete requiredness. Unknown fields and null-only shapes remain explicit. */
export interface ZeppSleepEventsSleepsItemSleepLevelsMap {
    readonly [field: string]: unknown;
    readonly "deep"?: readonly ZeppSleepEventsSleepsItemSleepLevelsMapDeepItem[] | null;
    readonly "light"?: readonly ZeppSleepEventsSleepsItemSleepLevelsMapLightItem[] | null;
    readonly "rem"?: readonly ZeppSleepEventsSleepsItemSleepLevelsMapRemItem[] | null;
    readonly "awake"?: readonly ZeppSleepEventsSleepsItemSleepLevelsMapAwakeItem[] | null;
}
/** Expected native fields from the public Zepp example; examples do not establish complete requiredness. Unknown fields and null-only shapes remain explicit. */
export interface ZeppSleepEventsSleepsItemOverallSleepScore {
    readonly [field: string]: unknown;
    readonly "value"?: number | null;
    readonly "qualifierKey"?: string | null;
}
/** Expected native fields from the public Zepp example; examples do not establish complete requiredness. Unknown fields and null-only shapes remain explicit. */
export interface ZeppSleepEventsSleepsItemNapsItem {
    readonly [field: string]: unknown;
    readonly "napDurationInSeconds"?: number | null;
    readonly "napStartTimeInSeconds"?: number | null;
    readonly "napValidation"?: string | null;
    readonly "napOffsetInSeconds"?: number | null;
}
/** Expected native fields from the public Zepp example; examples do not establish complete requiredness. Unknown fields and null-only shapes remain explicit. */
export interface ZeppSleepEventsSleepsItem {
    readonly [field: string]: unknown;
    readonly "userId"?: string | null;
    readonly "summaryId"?: string | null;
    readonly "calendarDate"?: string | null;
    readonly "startTimeInSeconds"?: number | null;
    readonly "startTimeOffsetInSeconds"?: number | null;
    readonly "durationInSeconds"?: number | null;
    readonly "totalNapDurationInSeconds"?: number | null;
    readonly "unmeasurableSleepInSeconds"?: number | null;
    readonly "deepSleepDurationInSeconds"?: number | null;
    readonly "lightSleepDurationInSeconds"?: number | null;
    readonly "remSleepInSeconds"?: number | null;
    readonly "awakeDurationInSeconds"?: number | null;
    readonly "sleepLevelsMap"?: ZeppSleepEventsSleepsItemSleepLevelsMap | null;
    readonly "validation"?: string | null;
    readonly "timeOffsetSleepRespiration"?: unknown | null;
    readonly "timeOffsetSleepSpo2"?: unknown | null;
    readonly "overallSleepScore"?: ZeppSleepEventsSleepsItemOverallSleepScore | null;
    readonly "sleepScores"?: unknown | null;
    readonly "naps"?: readonly ZeppSleepEventsSleepsItemNapsItem[] | null;
}
/** Expected native fields from the public Zepp example; examples do not establish complete requiredness. Unknown fields and null-only shapes remain explicit. */
export interface ZeppSleepEvents {
    readonly [field: string]: unknown;
    readonly "sleeps"?: readonly ZeppSleepEventsSleepsItem[] | null;
}
/** Expected native fields from the public Zepp example; examples do not establish complete requiredness. Unknown fields and null-only shapes remain explicit. */
export interface ZeppHrvEventsHrvItem {
    readonly [field: string]: unknown;
    readonly "userId"?: string | null;
    readonly "summaryId"?: string | null;
    readonly "calendarDate"?: string | null;
    readonly "startTimeInSeconds"?: number | null;
    readonly "durationInSeconds"?: unknown | null;
    readonly "startTimeOffsetInSeconds"?: number | null;
    readonly "lastNightAvg"?: number | null;
    readonly "hrvValues"?: unknown | null;
}
/** Expected native fields from the public Zepp example; examples do not establish complete requiredness. Unknown fields and null-only shapes remain explicit. */
export interface ZeppHrvEvents {
    readonly [field: string]: unknown;
    readonly "hrv"?: readonly ZeppHrvEventsHrvItem[] | null;
}
/** Expected native fields from the public Zepp example; examples do not establish complete requiredness. Unknown fields and null-only shapes remain explicit. */
export interface ZeppPulseOxEventsPulseOxItem {
    readonly [field: string]: unknown;
    readonly "userId"?: string | null;
    readonly "summaryId"?: string | null;
    readonly "calendarDate"?: string | null;
    readonly "startTimeInSeconds"?: number | null;
    readonly "startTimeOffsetInSeconds"?: number | null;
    readonly "durationInSeconds"?: number | null;
    readonly "timeOffsetPulseOxValues"?: Readonly<Record<string, number>> | null;
    readonly "onDemand"?: boolean | null;
}
/** Expected native fields from the public Zepp example; examples do not establish complete requiredness. Unknown fields and null-only shapes remain explicit. */
export interface ZeppPulseOxEvents {
    readonly [field: string]: unknown;
    readonly "pulseOx"?: readonly ZeppPulseOxEventsPulseOxItem[] | null;
}
/** Expected native fields from the public Zepp example; examples do not establish complete requiredness. Unknown fields and null-only shapes remain explicit. */
export interface ZeppSkinTempEventsSkinTempItem {
    readonly [field: string]: unknown;
    readonly "userId"?: string | null;
    readonly "summaryId"?: string | null;
    readonly "calendarDate"?: string | null;
    readonly "avgDeviationCelsius"?: number | null;
    readonly "durationInSeconds"?: number | null;
    readonly "startTimeInSeconds"?: number | null;
    readonly "startTimeOffsetInSeconds"?: number | null;
}
/** Expected native fields from the public Zepp example; examples do not establish complete requiredness. Unknown fields and null-only shapes remain explicit. */
export interface ZeppSkinTempEvents {
    readonly [field: string]: unknown;
    readonly "skinTemp"?: readonly ZeppSkinTempEventsSkinTempItem[] | null;
}
/** Expected native fields from the public Zepp example; examples do not establish complete requiredness. Unknown fields and null-only shapes remain explicit. */
export interface ZeppDailiesEventsDailiesItem {
    readonly [field: string]: unknown;
    readonly "userId"?: string | null;
    readonly "summaryId"?: string | null;
    readonly "calendarDate"?: string | null;
    readonly "startTimeInSeconds"?: number | null;
    readonly "startTimeOffsetInSeconds"?: number | null;
    readonly "durationInSeconds"?: number | null;
    readonly "steps"?: number | null;
    readonly "distanceInMeters"?: number | null;
    readonly "activeKilocalories"?: number | null;
    readonly "restingHeartRateInBeatsPerMinute"?: number | null;
    readonly "stepsGoal"?: number | null;
}
/** Expected native fields from the public Zepp example; examples do not establish complete requiredness. Unknown fields and null-only shapes remain explicit. */
export interface ZeppDailiesEvents {
    readonly [field: string]: unknown;
    readonly "dailies"?: readonly ZeppDailiesEventsDailiesItem[] | null;
}
/** Expected native fields from the public Zepp example; examples do not establish complete requiredness. Unknown fields and null-only shapes remain explicit. */
export interface ZeppBodyCompsEventsBodyCompsItem {
    readonly [field: string]: unknown;
    readonly "userId"?: string | null;
    readonly "summaryId"?: string | null;
    readonly "measurementTimeInSeconds"?: number | null;
    readonly "measurementTimeOffsetInSeconds"?: number | null;
    readonly "weightInGrams"?: number | null;
    readonly "bodyMassIndex"?: number | null;
    readonly "bodyFatInPercent"?: number | null;
    readonly "bodyWaterInPercent"?: number | null;
    readonly "boneMassInGrams"?: number | null;
    readonly "muscleMassInGrams"?: number | null;
}
/** Expected native fields from the public Zepp example; examples do not establish complete requiredness. Unknown fields and null-only shapes remain explicit. */
export interface ZeppBodyCompsEvents {
    readonly [field: string]: unknown;
    readonly "bodyComps"?: readonly ZeppBodyCompsEventsBodyCompsItem[] | null;
}
/** Expected native fields from the public Zepp example; examples do not establish complete requiredness. Unknown fields and null-only shapes remain explicit. */
export interface ZeppNutritionEventsNutritionItemNutritionItemsItemMeasurementUnit {
    readonly [field: string]: unknown;
    readonly "code"?: number | null;
    readonly "label"?: string | null;
}
/** Expected native fields from the public Zepp example; examples do not establish complete requiredness. Unknown fields and null-only shapes remain explicit. */
export interface ZeppNutritionEventsNutritionItemNutritionItemsItem {
    readonly [field: string]: unknown;
    readonly "recordId"?: string | null;
    readonly "startTimeInSeconds"?: number | null;
    readonly "foodName"?: string | null;
    readonly "energy"?: number | null;
    readonly "protein"?: number | null;
    readonly "carbohydrates"?: number | null;
    readonly "fat"?: number | null;
    readonly "fiber"?: number | null;
    readonly "measuredAmount"?: number | null;
    readonly "measurementUnit"?: ZeppNutritionEventsNutritionItemNutritionItemsItemMeasurementUnit | null;
}
/** Expected native fields from the public Zepp example; examples do not establish complete requiredness. Unknown fields and null-only shapes remain explicit. */
export interface ZeppNutritionEventsNutritionItem {
    readonly [field: string]: unknown;
    readonly "userId"?: string | null;
    readonly "summaryId"?: string | null;
    readonly "calendarDate"?: string | null;
    readonly "startTimeInSeconds"?: number | null;
    readonly "startTimeOffsetInSeconds"?: number | null;
    readonly "nutritionItems"?: readonly ZeppNutritionEventsNutritionItemNutritionItemsItem[] | null;
}
/** Expected native fields from the public Zepp example; examples do not establish complete requiredness. Unknown fields and null-only shapes remain explicit. */
export interface ZeppNutritionEvents {
    readonly [field: string]: unknown;
    readonly "nutrition"?: readonly ZeppNutritionEventsNutritionItem[] | null;
}
/** Expected native fields from the public Zepp example; examples do not establish complete requiredness. Unknown fields and null-only shapes remain explicit. */
export interface ZeppHybridChargeEventsHybridChargeItemLifeloadItemsItemCategory {
    readonly [field: string]: unknown;
    readonly "code"?: number | null;
    readonly "label"?: string | null;
}
/** Expected native fields from the public Zepp example; examples do not establish complete requiredness. Unknown fields and null-only shapes remain explicit. */
export interface ZeppHybridChargeEventsHybridChargeItemLifeloadItemsItemItem {
    readonly [field: string]: unknown;
    readonly "code"?: number | null;
    readonly "label"?: string | null;
}
/** Expected native fields from the public Zepp example; examples do not establish complete requiredness. Unknown fields and null-only shapes remain explicit. */
export interface ZeppHybridChargeEventsHybridChargeItemLifeloadItemsItemLifeload {
    readonly [field: string]: unknown;
    readonly "code"?: number | null;
    readonly "label"?: string | null;
}
/** Expected native fields from the public Zepp example; examples do not establish complete requiredness. Unknown fields and null-only shapes remain explicit. */
export interface ZeppHybridChargeEventsHybridChargeItemLifeloadItemsItem {
    readonly [field: string]: unknown;
    readonly "recordId"?: string | null;
    readonly "startTimeInSeconds"?: number | null;
    readonly "endTimeInSeconds"?: number | null;
    readonly "category"?: ZeppHybridChargeEventsHybridChargeItemLifeloadItemsItemCategory | null;
    readonly "item"?: ZeppHybridChargeEventsHybridChargeItemLifeloadItemsItemItem | null;
    readonly "lifeload"?: ZeppHybridChargeEventsHybridChargeItemLifeloadItemsItemLifeload | null;
}
/** Expected native fields from the public Zepp example; examples do not establish complete requiredness. Unknown fields and null-only shapes remain explicit. */
export interface ZeppHybridChargeEventsHybridChargeItem {
    readonly [field: string]: unknown;
    readonly "userId"?: string | null;
    readonly "summaryId"?: string | null;
    readonly "calendarDate"?: string | null;
    readonly "startTimeInSeconds"?: number | null;
    readonly "durationInSeconds"?: number | null;
    readonly "startTimeOffsetInSeconds"?: number | null;
    readonly "lifeloadItems"?: readonly ZeppHybridChargeEventsHybridChargeItemLifeloadItemsItem[] | null;
}
/** Expected native fields from the public Zepp example; examples do not establish complete requiredness. Unknown fields and null-only shapes remain explicit. */
export interface ZeppHybridChargeEvents {
    readonly [field: string]: unknown;
    readonly "hybridCharge"?: readonly ZeppHybridChargeEventsHybridChargeItem[] | null;
}
/** Expected native fields from the public Zepp example; examples do not establish complete requiredness. Unknown fields and null-only shapes remain explicit. */
export interface ZeppAuthorizationChangeEvents {
    readonly [field: string]: unknown;
    readonly "userId"?: string | null;
    readonly "eventType"?: string | null;
    readonly "changeType"?: string | null;
    readonly "eventTime"?: number | null;
}
export interface ZeppEventPayloads {
    readonly "activity-events": ZeppActivityEvents;
    readonly "sleep-events": ZeppSleepEvents;
    readonly "hrv-events": ZeppHrvEvents;
    readonly "pulseOx-events": ZeppPulseOxEvents;
    readonly "skinTemp-events": ZeppSkinTempEvents;
    readonly "dailies-events": ZeppDailiesEvents;
    readonly "bodyComps-events": ZeppBodyCompsEvents;
    readonly "nutrition-events": ZeppNutritionEvents;
    readonly "hybridCharge-events": ZeppHybridChargeEvents;
    readonly "authorization-change-events": ZeppAuthorizationChangeEvents;
}
export type ZeppEventKind = keyof ZeppEventPayloads;
export type ZeppParsedEvent<K extends ZeppEventKind = ZeppEventKind> = K extends unknown ? {
    readonly kind: K;
    readonly payload: ZeppEventPayloads[K];
    readonly rawText: string;
    readonly trust: 'unverified';
} : never;
