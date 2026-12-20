/** Expected wire models generated from the previously audited primary schema.

 * Unknown fields remain unknown; integer tokens outside the safe range may be decimal strings.

 * Types document expected shapes; runtime parsers still enforce their own envelope/identity/size guards.

 * @see https://developers.google.com/health/reference/rest

 */
/** Native schema CoreBodyTemperature. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireCoreBodyTemperature = {
    readonly [field: string]: unknown;
    /** Native measurementLocation field; preserve its source meaning. */
    readonly "measurementLocation"?: "MEASUREMENT_LOCATION_UNSPECIFIED" | "OTHER" | "ARMPIT" | "BODY" | "EAR" | "FINGER" | "GASTRO_INTESTINAL" | "MOUTH" | "RECTUM" | "TOE" | "EAR_DRUM" | "TEMPORAL_ARTERY" | "FOREHEAD" | "URINARY_BLADDER" | "NASAL" | "NASOPHARYNGEAL" | "WRIST" | "VAGINA" | (string & {});
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sampleTime"?: GoogleHealthBetaWireObservationSampleTime;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: string;
    /** Native double representation. */
    readonly "temperatureCelsius"?: number;
};
/** Native schema MobilityMetrics. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireMobilityMetrics = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "avgVerticalOscillationMillimeters"?: string;
    /** Native double representation. */
    readonly "avgCadenceStepsPerMinute"?: number;
    /** Native google-duration representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "avgGroundContactTimeDuration"?: string;
    /** Native double representation. */
    readonly "avgVerticalRatio"?: number;
    /** Native int64 representation. */
    readonly "avgStrideLengthMillimeters"?: string;
};
/** Native schema DailyRollUpDataPointsResponse. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireDailyRollUpDataPointsResponse = {
    readonly [field: string]: unknown;
    /** Native rollupDataPoints field; preserve its source meaning. */
    readonly "rollupDataPoints"?: readonly (GoogleHealthBetaWireDailyRollupDataPoint)[];
    /** Native nextPageToken field; preserve its source meaning. */
    readonly "nextPageToken"?: string;
};
/** Native schema Serving. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireServing = {
    readonly [field: string]: unknown;
    /** Provider read-only field. */
    readonly "foodMeasurementUnitDisplayName"?: string;
    /** Native double representation. */
    readonly "amount"?: number;
    /** Native foodMeasurementUnit field; preserve its source meaning. */
    readonly "foodMeasurementUnit"?: string;
};
/** Native schema SleepSummary. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireSleepSummary = {
    readonly [field: string]: unknown;
    /** Native int64 representation. Documented units/context: minute. Provider read-only field. */
    readonly "minutesAwake"?: string;
    /** Native int64 representation. Provider read-only field. */
    readonly "minutesInSleepPeriod"?: string;
    /** Native int64 representation. Documented units/context: minute. Provider read-only field. */
    readonly "minutesToFallAsleep"?: string;
    /** Native int64 representation. Documented units/context: minute. Provider read-only field. */
    readonly "minutesAsleep"?: string;
    /** Native int64 representation. Documented units/context: minute. Provider read-only field. */
    readonly "minutesAfterWakeUp"?: string;
    /** Provider read-only field. */
    readonly "stagesSummary"?: readonly (GoogleHealthBetaWireStageSummary)[];
};
/** Native schema MedicalDeviceInfo. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireMedicalDeviceInfo = {
    readonly [field: string]: unknown;
    /** Provider read-only field. */
    readonly "featureVersion"?: string;
    /** Provider read-only field. */
    readonly "firmwareVersion"?: string;
    /** Provider read-only field. */
    readonly "deviceModel"?: string;
    /** Provider read-only field. */
    readonly "serviceVersion"?: string;
    /** Provider read-only field. */
    readonly "algorithmVersion"?: string;
};
/** Native schema DateTime. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireDateTime = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "month"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: minute, hour. */
    readonly "minutes"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "year"?: number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timeZone"?: GoogleHealthBetaWireTimeZone;
    /** Native int32 representation. Documented units/context: nanosecond, second. */
    readonly "nanos"?: number | `${bigint}`;
    /** Native google-duration representation. Documented units/context: second, hour. */
    readonly "utcOffset"?: string;
    /** Native int32 representation. */
    readonly "day"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: hour. */
    readonly "hours"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: second, minute. */
    readonly "seconds"?: number | `${bigint}`;
};
/** Native schema SedentaryPeriodRollupValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireSedentaryPeriodRollupValue = {
    readonly [field: string]: unknown;
    /** Native google-duration representation. */
    readonly "durationSum"?: string;
};
/** Native schema SleepStage. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireSleepStage = {
    readonly [field: string]: unknown;
    /** Native google-duration representation. */
    readonly "startUtcOffset"?: string;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. Provider read-only field. */
    readonly "updateTime"?: string;
    /** Native google-duration representation. */
    readonly "endUtcOffset"?: string;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startTime"?: string;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. Provider read-only field. */
    readonly "createTime"?: string;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "endTime"?: string;
    /** Native type field; preserve its source meaning. */
    readonly "type"?: "SLEEP_STAGE_TYPE_UNSPECIFIED" | "AWAKE" | "LIGHT" | "DEEP" | "REM" | "ASLEEP" | "RESTLESS" | (string & {});
};
/** Native schema ActiveMinutesByActivityLevel. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireActiveMinutesByActivityLevel = {
    readonly [field: string]: unknown;
    /** Native activityLevel field; preserve its source meaning. */
    readonly "activityLevel"?: "ACTIVITY_LEVEL_UNSPECIFIED" | "LIGHT" | "MODERATE" | "VIGOROUS" | (string & {});
    /** Native int64 representation. Documented units/context: minute. */
    readonly "activeMinutes"?: string;
};
/** Native schema MenstrualPeriod. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireMenstrualPeriod = {
    readonly [field: string]: unknown;
    /** Native interval field; preserve its source meaning. */
    readonly "interval"?: GoogleHealthBetaWireObservationTimeInterval;
    /** Native notes field; preserve its source meaning. */
    readonly "notes"?: string;
};
/** Native schema CreateSubscriptionPayload. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireCreateSubscriptionPayload = {
    readonly [field: string]: unknown;
    /** Native dataTypes field; preserve its source meaning. */
    readonly "dataTypes"?: readonly (string)[];
    /** Native user field; preserve its source meaning. */
    readonly "user"?: string;
};
/** Native schema BodyFatRollupValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireBodyFatRollupValue = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "bodyFatPercentageAvg"?: number;
};
/** Native schema FoodMeasurementUnit. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireFoodMeasurementUnit = {
    readonly [field: string]: unknown;
    /** Native pluralDisplayName field; preserve its source meaning. */
    readonly "pluralDisplayName"?: string;
    /** Native displayName field; preserve its source meaning. */
    readonly "displayName"?: string;
};
/** Native schema Date. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireDate = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "day"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "year"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "month"?: number | `${bigint}`;
};
/** Native schema DailyVO2Max. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireDailyVO2Max = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "vo2Max"?: number;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: GoogleHealthBetaWireDate;
    /** Native cardioFitnessLevel field; preserve its source meaning. */
    readonly "cardioFitnessLevel"?: "CARDIO_FITNESS_LEVEL_UNSPECIFIED" | "POOR" | "FAIR" | "AVERAGE" | "GOOD" | "VERY_GOOD" | "EXCELLENT" | (string & {});
    /** Native estimated field; preserve its source meaning. */
    readonly "estimated"?: boolean;
    /** Native double representation. */
    readonly "vo2MaxCovariance"?: number;
};
/** Native schema SwimLengthsDataRollupValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireSwimLengthsDataRollupValue = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "strokeCountSum"?: string;
};
/** Native schema ObservationTimeInterval. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireObservationTimeInterval = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. Provider read-only field. */
    readonly "civilStartTime"?: GoogleHealthBetaWireCivilDateTime;
    /** Native google-duration representation. */
    readonly "startUtcOffset"?: string;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startTime"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. Provider read-only field. */
    readonly "civilEndTime"?: GoogleHealthBetaWireCivilDateTime;
    /** Native google-duration representation. */
    readonly "endUtcOffset"?: string;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "endTime"?: string;
};
/** Native schema OxygenSaturation. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireOxygenSaturation = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sampleTime"?: GoogleHealthBetaWireObservationSampleTime;
    /** Native double representation. */
    readonly "percentage"?: number;
};
/** Native schema HeartRateMetadata. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireHeartRateMetadata = {
    readonly [field: string]: unknown;
    /** Native sensorLocation field; preserve its source meaning. */
    readonly "sensorLocation"?: "SENSOR_LOCATION_UNSPECIFIED" | "CHEST" | "WRIST" | "FINGER" | "HAND" | "EAR_LOBE" | "FOOT" | (string & {});
    /** Native motionContext field; preserve its source meaning. */
    readonly "motionContext"?: "MOTION_CONTEXT_UNSPECIFIED" | "ACTIVE" | "SEDENTARY" | (string & {});
};
/** Native schema SubscriberConfig. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireSubscriberConfig = {
    readonly [field: string]: unknown;
    /** Native subscriptionCreatePolicy field; preserve its source meaning. */
    readonly "subscriptionCreatePolicy"?: "SUBSCRIPTION_CREATE_POLICY_UNSPECIFIED" | "AUTOMATIC" | "MANUAL" | (string & {});
    /** Native dataTypes field; preserve its source meaning. */
    readonly "dataTypes"?: readonly (string)[];
};
/** Native schema CaloriesInHeartRateZoneRollupValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireCaloriesInHeartRateZoneRollupValue = {
    readonly [field: string]: unknown;
    /** Native caloriesInHeartRateZones field; preserve its source meaning. */
    readonly "caloriesInHeartRateZones"?: readonly (GoogleHealthBetaWireCaloriesInHeartRateZoneValue)[];
};
/** Native schema BasalEnergyBurned. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireBasalEnergyBurned = {
    readonly [field: string]: unknown;
    /** Native double representation. Documented units/context: kilocalorie. */
    readonly "kcal"?: number;
    /** Native interval field; preserve its source meaning. */
    readonly "interval"?: GoogleHealthBetaWireObservationTimeInterval;
};
/** Native schema ManifestParams. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireManifestParams = {
    readonly [field: string]: unknown;
    /** Native passcode field; preserve its source meaning. */
    readonly "passcode"?: string;
    /** Native int32 representation. */
    readonly "embeddedLengthMax"?: number | `${bigint}`;
    /** Native recipient field; preserve its source meaning. */
    readonly "recipient"?: string;
};
/** Native schema TotalCaloriesRollupValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireTotalCaloriesRollupValue = {
    readonly [field: string]: unknown;
    /** Native double representation. Documented units/context: kilocalorie. */
    readonly "kcalSum"?: number;
};
/** Native schema DailyRestingHeartRate. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireDailyRestingHeartRate = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: GoogleHealthBetaWireDate;
    /** Native int64 representation. Documented units/context: minute. */
    readonly "beatsPerMinute"?: string;
    /** Native dailyRestingHeartRateMetadata field; preserve its source meaning. */
    readonly "dailyRestingHeartRateMetadata"?: GoogleHealthBetaWireDailyRestingHeartRateMetadata;
};
/** Native schema HeartRateVariabilityPersonalRangeRollupValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireHeartRateVariabilityPersonalRangeRollupValue = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "averageHeartRateVariabilityMillisecondsMin"?: number;
    /** Native double representation. */
    readonly "averageHeartRateVariabilityMillisecondsMax"?: number;
};
/** Native schema GoogleDevicesandservicesHealthV4betaDataType. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireGoogleDevicesandservicesHealthV4betaDataType = {
    readonly [field: string]: unknown;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
};
/** Native schema IrregularRhythmNotification. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireIrregularRhythmNotification = {
    readonly [field: string]: unknown;
    /** Native interval field; preserve its source meaning. */
    readonly "interval"?: GoogleHealthBetaWireSessionTimeInterval;
    /** Native alertWindows field; preserve its source meaning. */
    readonly "alertWindows"?: readonly (GoogleHealthBetaWireAlertWindow)[];
    /** Provider read-only field. */
    readonly "medicalDeviceInfo"?: GoogleHealthBetaWireMedicalDeviceInfo;
};
/** Native schema Sleep. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireSleep = {
    readonly [field: string]: unknown;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. Provider read-only field. */
    readonly "updateTime"?: string;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. Provider read-only field. */
    readonly "createTime"?: string;
    /** Native interval field; preserve its source meaning. */
    readonly "interval"?: GoogleHealthBetaWireSessionTimeInterval;
    /** Native stages field; preserve its source meaning. */
    readonly "stages"?: readonly (GoogleHealthBetaWireSleepStage)[];
    /** Provider read-only field. */
    readonly "summary"?: GoogleHealthBetaWireSleepSummary;
    /** Native type field; preserve its source meaning. */
    readonly "type"?: "SLEEP_TYPE_UNSPECIFIED" | "CLASSIC" | "STAGES" | (string & {});
    /** Native metadata field; preserve its source meaning. */
    readonly "metadata"?: GoogleHealthBetaWireSleepMetadata;
    /** Native outOfBedSegments field; preserve its source meaning. */
    readonly "outOfBedSegments"?: readonly (GoogleHealthBetaWireOutOfBedSegment)[];
    /** Provider read-only field. */
    readonly "shortAwakenings"?: readonly (GoogleHealthBetaWireSleepStage)[];
};
/** Native schema GoogleDevicesandservicesHealthV4betaUser. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireGoogleDevicesandservicesHealthV4betaUser = {
    readonly [field: string]: unknown;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
};
/** Native schema DailyRollupDataPoint. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireDailyRollupDataPoint = {
    readonly [field: string]: unknown;
    /** Native altitude field; preserve its source meaning. */
    readonly "altitude"?: GoogleHealthBetaWireAltitudeRollupValue;
    /** Native heartRate field; preserve its source meaning. */
    readonly "heartRate"?: GoogleHealthBetaWireHeartRateRollupValue;
    /** Native nutritionLog field; preserve its source meaning. */
    readonly "nutritionLog"?: GoogleHealthBetaWireNutritionLogRollupValue;
    /** Native steps field; preserve its source meaning. */
    readonly "steps"?: GoogleHealthBetaWireStepsRollupValue;
    /** Documented units/context: minute. */
    readonly "activeZoneMinutes"?: GoogleHealthBetaWireActiveZoneMinutesRollupValue;
    /** Native caloriesInHeartRateZone field; preserve its source meaning. */
    readonly "caloriesInHeartRateZone"?: GoogleHealthBetaWireCaloriesInHeartRateZoneRollupValue;
    /** Native runVo2Max field; preserve its source meaning. */
    readonly "runVo2Max"?: GoogleHealthBetaWireRunVO2MaxRollupValue;
    /** Native hydrationLog field; preserve its source meaning. */
    readonly "hydrationLog"?: GoogleHealthBetaWireHydrationLogRollupValue;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "civilEndTime"?: GoogleHealthBetaWireCivilDateTime;
    /** Native floors field; preserve its source meaning. */
    readonly "floors"?: GoogleHealthBetaWireFloorsRollupValue;
    /** Native sedentaryPeriod field; preserve its source meaning. */
    readonly "sedentaryPeriod"?: GoogleHealthBetaWireSedentaryPeriodRollupValue;
    /** Native restingHeartRatePersonalRange field; preserve its source meaning. */
    readonly "restingHeartRatePersonalRange"?: GoogleHealthBetaWireRestingHeartRatePersonalRangeRollupValue;
    /** Native activeEnergyBurned field; preserve its source meaning. */
    readonly "activeEnergyBurned"?: GoogleHealthBetaWireActiveEnergyBurnedRollupValue;
    /** Native weight field; preserve its source meaning. */
    readonly "weight"?: GoogleHealthBetaWireWeightRollupValue;
    /** Native bodyFat field; preserve its source meaning. */
    readonly "bodyFat"?: GoogleHealthBetaWireBodyFatRollupValue;
    /** Native swimLengthsData field; preserve its source meaning. */
    readonly "swimLengthsData"?: GoogleHealthBetaWireSwimLengthsDataRollupValue;
    /** Native heartRateVariabilityPersonalRange field; preserve its source meaning. */
    readonly "heartRateVariabilityPersonalRange"?: GoogleHealthBetaWireHeartRateVariabilityPersonalRangeRollupValue;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "civilStartTime"?: GoogleHealthBetaWireCivilDateTime;
    /** Native distance field; preserve its source meaning. */
    readonly "distance"?: GoogleHealthBetaWireDistanceRollupValue;
    /** Native bloodGlucose field; preserve its source meaning. */
    readonly "bloodGlucose"?: GoogleHealthBetaWireBloodGlucoseRollupValue;
    /** Native totalCalories field; preserve its source meaning. */
    readonly "totalCalories"?: GoogleHealthBetaWireTotalCaloriesRollupValue;
    /** Documented units/context: minute. */
    readonly "activeMinutes"?: GoogleHealthBetaWireActiveMinutesRollupValue;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timeInHeartRateZone"?: GoogleHealthBetaWireTimeInHeartRateZoneRollupValue;
    /** Native coreBodyTemperature field; preserve its source meaning. */
    readonly "coreBodyTemperature"?: GoogleHealthBetaWireCoreBodyTemperatureRollupValue;
    /** Native activityLevel field; preserve its source meaning. */
    readonly "activityLevel"?: GoogleHealthBetaWireActivityLevelRollupValue;
};
/** Native schema WeightQuantityRollup. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireWeightQuantityRollup = {
    readonly [field: string]: unknown;
    /** Native userProvidedUnitLast field; preserve its source meaning. */
    readonly "userProvidedUnitLast"?: "WEIGHT_UNIT_UNSPECIFIED" | "GRAM" | "KILOGRAM" | "OUNCE" | "POUND" | "STONE" | "MILLIGRAM" | "MICROGRAM" | "NANOGRAM" | (string & {});
    /** Native double representation. */
    readonly "gramsSum"?: number;
};
/** Native schema TimeInHeartRateZone. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireTimeInHeartRateZone = {
    readonly [field: string]: unknown;
    /** Native interval field; preserve its source meaning. */
    readonly "interval"?: GoogleHealthBetaWireObservationTimeInterval;
    /** Native heartRateZoneType field; preserve its source meaning. */
    readonly "heartRateZoneType"?: "HEART_RATE_ZONE_TYPE_UNSPECIFIED" | "LIGHT" | "MODERATE" | "VIGOROUS" | "PEAK" | (string & {});
};
/** Native schema Subscription. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireSubscription = {
    readonly [field: string]: unknown;
    /** Native user field; preserve its source meaning. */
    readonly "user"?: string;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native dataTypes field; preserve its source meaning. */
    readonly "dataTypes"?: readonly (string)[];
};
/** Native schema TimeInHeartRateZoneValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireTimeInHeartRateZoneValue = {
    readonly [field: string]: unknown;
    /** Native heartRateZone field; preserve its source meaning. */
    readonly "heartRateZone"?: "HEART_RATE_ZONE_TYPE_UNSPECIFIED" | "LIGHT" | "MODERATE" | "VIGOROUS" | "PEAK" | (string & {});
    /** Native google-duration representation. */
    readonly "duration"?: string;
};
/** Native schema Symptoms. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireSymptoms = {
    readonly [field: string]: unknown;
    /** Native symptoms field; preserve its source meaning. */
    readonly "symptoms"?: readonly ("SYMPTOM_VALUE_UNSPECIFIED" | "CRAMPS" | "HEADACHE" | "TENDER_BREASTS" | "ACNE" | "SICK" | "BLOATED" | "HOT_FLASHES" | "PMS" | "COUGH" | "FEVER" | "DIFFICULTY_BREATHING" | "BACK_PAIN" | "SHAKINESS" | "HUNGER" | "SWEATING" | "ANXIETY" | "THIRST" | "FREQUENT_URINATION" | "BLURRED_VISION" | "OTHER" | "SEX_DRIVE_HIGH" | "SEX_DRIVE_MEDIUM" | "SEX_DRIVE_LOW" | "HEART_PALPITATIONS" | "FAINTING" | "CHEST_PAIN" | "FATIGUE" | "CONFUSION" | "DIZZINESS" | "ABDOMINAL_PAIN" | "BLADDER_LEAKS" | "BLEEDING_GUMS" | "BRAIN_FOG" | "BURNING_MOUTH" | "CONSTIPATION" | "CRAVINGS" | "DECREASED_APPETITE" | "DIARRHEA" | "DRAWING_PAIN" | "DRY_EYES" | "DRY_HAIR" | "DRY_SKIN" | "EXHAUSTION" | "FEEL_GOOD" | "FOOD_AVERSIONS" | "HAIR_LOSS" | "HEARTBURN" | "HYPERPIGMENTATION" | "INCREASED_APPETITE" | "INCREASED_APPETITE_V2" | "INSOMNIA" | "JOINT_PAIN" | "LEG_CRAMPS" | "MILKY_NIPPLE_DISCHARGE" | "NAUSEA" | "NIGHT_SWEATS" | "NORMAL_DIGESTION" | "NORMAL_STOOL" | "PERINEUM_PAIN" | "SLEEPINESS" | "STRETCH_MARKS" | "SWELLING" | "VAGINAL_DRYNESS" | "VAGINAL_ITCHING" | "VOMITING" | (string & {}))[];
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sampleTime"?: GoogleHealthBetaWireObservationSampleTime;
};
/** Native schema RollUpDataPointsRequest. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireRollUpDataPointsRequest = {
    readonly [field: string]: unknown;
    /** Native pageToken field; preserve its source meaning. */
    readonly "pageToken"?: string;
    /** Native google-duration representation. Documented units/context: second. */
    readonly "windowSize"?: string;
    /** Native int32 representation. */
    readonly "pageSize"?: number | `${bigint}`;
    /** Documented units/context: minute. */
    readonly "range"?: GoogleHealthBetaWireInterval;
    /** Native dataSourceFamily field; preserve its source meaning. */
    readonly "dataSourceFamily"?: string;
};
/** Native schema Interval. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireInterval = {
    readonly [field: string]: unknown;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startTime"?: string;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "endTime"?: string;
};
/** Native schema SkinTemperatureSensors. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireSkinTemperatureSensors = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sampleTime"?: GoogleHealthBetaWireObservationSampleTime;
    /** Native sensorData field; preserve its source meaning. */
    readonly "sensorData"?: readonly (GoogleHealthBetaWireSensorData)[];
};
/** Native schema ExerciseMetadata. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireExerciseMetadata = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "poolLengthMillimeters"?: string;
    /** Native hasGps field; preserve its source meaning. */
    readonly "hasGps"?: boolean;
};
/** Native schema DistanceRollupValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireDistanceRollupValue = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "millimetersSum"?: string;
};
/** Native schema EnergyQuantity. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireEnergyQuantity = {
    readonly [field: string]: unknown;
    /** Native userProvidedUnit field; preserve its source meaning. */
    readonly "userProvidedUnit"?: "ENERGY_UNIT_UNSPECIFIED" | "JOULE" | "KILOJOULE" | "KILOCALORIE" | "SMALL_CALORIE" | "CALORIE" | (string & {});
    /** Native double representation. Documented units/context: kilocalorie. */
    readonly "kcal"?: number;
};
/** Native schema ActiveMinutesRollupValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireActiveMinutesRollupValue = {
    readonly [field: string]: unknown;
    /** Documented units/context: minute. */
    readonly "activeMinutesRollupByActivityLevel"?: readonly (GoogleHealthBetaWireActiveMinutesRollupByActivityLevel)[];
};
/** Native schema SedentaryPeriod. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireSedentaryPeriod = {
    readonly [field: string]: unknown;
    /** Native interval field; preserve its source meaning. */
    readonly "interval"?: GoogleHealthBetaWireObservationTimeInterval;
};
/** Native schema ActivityLevelRollupByActivityLevelType. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireActivityLevelRollupByActivityLevelType = {
    readonly [field: string]: unknown;
    /** Native activityLevelType field; preserve its source meaning. */
    readonly "activityLevelType"?: "ACTIVITY_LEVEL_TYPE_UNSPECIFIED" | "SEDENTARY" | "LIGHTLY_ACTIVE" | "MODERATELY_ACTIVE" | "VERY_ACTIVE" | (string & {});
    /** Native google-duration representation. */
    readonly "totalDuration"?: string;
};
/** Native schema ActivityLevel. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireActivityLevel = {
    readonly [field: string]: unknown;
    /** Native interval field; preserve its source meaning. */
    readonly "interval"?: GoogleHealthBetaWireObservationTimeInterval;
    /** Native activityLevelType field; preserve its source meaning. */
    readonly "activityLevelType"?: "ACTIVITY_LEVEL_TYPE_UNSPECIFIED" | "SEDENTARY" | "LIGHTLY_ACTIVE" | "MODERATELY_ACTIVE" | "VERY_ACTIVE" | (string & {});
};
/** Native schema ObservationSampleTime. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireObservationSampleTime = {
    readonly [field: string]: unknown;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "physicalTime"?: string;
    /** Native google-duration representation. */
    readonly "utcOffset"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. Provider read-only field. */
    readonly "civilTime"?: GoogleHealthBetaWireCivilDateTime;
};
/** Native schema ReconcileDataPointsResponse. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireReconcileDataPointsResponse = {
    readonly [field: string]: unknown;
    /** Native dataPoints field; preserve its source meaning. */
    readonly "dataPoints"?: readonly (GoogleHealthBetaWireReconciledDataPoint)[];
    /** Native nextPageToken field; preserve its source meaning. */
    readonly "nextPageToken"?: string;
};
/** Native schema TimeZone. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireTimeZone = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: string;
    /** Native version field; preserve its source meaning. */
    readonly "version"?: string;
};
/** Native schema Electrocardiogram. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireElectrocardiogram = {
    readonly [field: string]: unknown;
    /** Native int32 representation. Documented units/context: millivolt. */
    readonly "millivoltsScalingFactor"?: number | `${bigint}`;
    /** Native resultClassification field; preserve its source meaning. */
    readonly "resultClassification"?: "RESULT_CLASSIFICATION_UNSPECIFIED" | "NORMAL_SINUS_RHYTHM" | "ATRIAL_FIBRILLATION" | "INCONCLUSIVE" | "INCONCLUSIVE_HIGH_HEART_RATE" | "INCONCLUSIVE_LOW_HEART_RATE" | "UNREADABLE" | "NOT_ANALYZED" | (string & {});
    /** Native int32 representation. */
    readonly "leadNumber"?: number | `${bigint}`;
    /** Native waveformSamples field; preserve its source meaning. */
    readonly "waveformSamples"?: readonly (number | `${bigint}`)[];
    /** Provider read-only field. */
    readonly "medicalDeviceInfo"?: GoogleHealthBetaWireMedicalDeviceInfo;
    /** Native interval field; preserve its source meaning. */
    readonly "interval"?: GoogleHealthBetaWireSessionTimeInterval;
    /** Native int64 representation. Documented units/context: minute. */
    readonly "beatsPerMinuteAvg"?: string;
    /** Native int32 representation. */
    readonly "samplingFrequencyHertz"?: number | `${bigint}`;
};
/** Native schema ListDataPointsResponse. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireListDataPointsResponse = {
    readonly [field: string]: unknown;
    /** Native nextPageToken field; preserve its source meaning. */
    readonly "nextPageToken"?: string;
    /** Native dataPoints field; preserve its source meaning. */
    readonly "dataPoints"?: readonly (GoogleHealthBetaWireDataPoint)[];
};
/** Native schema EnergyQuantityRollup. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireEnergyQuantityRollup = {
    readonly [field: string]: unknown;
    /** Native userProvidedUnitLast field; preserve its source meaning. */
    readonly "userProvidedUnitLast"?: "ENERGY_UNIT_UNSPECIFIED" | "JOULE" | "KILOJOULE" | "KILOCALORIE" | "SMALL_CALORIE" | "CALORIE" | (string & {});
    /** Native double representation. Documented units/context: kilocalorie. */
    readonly "kcalSum"?: number;
};
/** Native schema ListSubscriptionsResponse. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireListSubscriptionsResponse = {
    readonly [field: string]: unknown;
    /** Native nextPageToken field; preserve its source meaning. */
    readonly "nextPageToken"?: string;
    /** Native subscriptions field; preserve its source meaning. */
    readonly "subscriptions"?: readonly (GoogleHealthBetaWireSubscription)[];
};
/** Native schema Operation. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireOperation = {
    readonly [field: string]: unknown;
    /** Native metadata field; preserve its source meaning. */
    readonly "metadata"?: {
        readonly [field: string]: unknown;
    };
    /** Native error field; preserve its source meaning. */
    readonly "error"?: GoogleHealthBetaWireStatus;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native done field; preserve its source meaning. */
    readonly "done"?: boolean;
    /** Native response field; preserve its source meaning. */
    readonly "response"?: {
        readonly [field: string]: unknown;
    };
};
/** Native schema BloodGlucose. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireBloodGlucose = {
    readonly [field: string]: unknown;
    /** Native mealType field; preserve its source meaning. */
    readonly "mealType"?: "MEAL_TYPE_UNSPECIFIED" | "BREAKFAST" | "LUNCH" | "DINNER" | "SNACK" | (string & {});
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sampleTime"?: GoogleHealthBetaWireObservationSampleTime;
    /** Native notes field; preserve its source meaning. */
    readonly "notes"?: string;
    /** Native measurementTiming field; preserve its source meaning. */
    readonly "measurementTiming"?: "MEASUREMENT_TIMING_UNSPECIFIED" | "AFTER_MEAL" | "BEFORE_MEAL" | "FASTING" | "GENERAL" | "BEFORE_BED" | "OVER_NIGHT" | (string & {});
    /** Native specimen field; preserve its source meaning. */
    readonly "specimen"?: "SPECIMEN_UNSPECIFIED" | "CAPILLARY_BLOOD" | "INTERSTITIAL_FLUID" | "PLASMA" | "SERUM" | "TEARS" | "WHOLE_BLOOD" | (string & {});
    /** Native double representation. */
    readonly "bloodGlucoseMilligramsPerDeciliter"?: number;
    /** Native measurementSource field; preserve its source meaning. */
    readonly "measurementSource"?: "MEASUREMENT_SOURCE_UNSPECIFIED" | "SELF_MONITORING_BLOOD_GLUCOSE" | "CONTINUOUS_GLUCOSE_MONITORING" | "LAB_TEST" | (string & {});
};
/** Native schema DailyOxygenSaturation. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireDailyOxygenSaturation = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "lowerBoundPercentage"?: number;
    /** Native double representation. */
    readonly "upperBoundPercentage"?: number;
    /** Native double representation. */
    readonly "standardDeviationPercentage"?: number;
    /** Native double representation. */
    readonly "averagePercentage"?: number;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: GoogleHealthBetaWireDate;
};
/** Native schema Height. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireHeight = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sampleTime"?: GoogleHealthBetaWireObservationSampleTime;
    /** Native int64 representation. */
    readonly "heightMillimeters"?: string;
};
/** Native schema TimeInHeartRateZoneRollupValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireTimeInHeartRateZoneRollupValue = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timeInHeartRateZones"?: readonly (GoogleHealthBetaWireTimeInHeartRateZoneValue)[];
};
/** Native schema StepsRollupValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireStepsRollupValue = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "countSum"?: string;
};
/** Native schema Empty. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireEmpty = {
    readonly [field: string]: unknown;
};
/** Native schema SensorData. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireSensorData = {
    readonly [field: string]: unknown;
    /** Native metadata field; preserve its source meaning. */
    readonly "metadata"?: GoogleHealthBetaWireSensorMetadata;
    /** Native double representation. */
    readonly "temperatureCelsius"?: number;
};
/** Native schema WeightRollupValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireWeightRollupValue = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "weightGramsAvg"?: number;
};
/** Native schema Steps. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireSteps = {
    readonly [field: string]: unknown;
    /** Native interval field; preserve its source meaning. */
    readonly "interval"?: GoogleHealthBetaWireObservationTimeInterval;
    /** Native int64 representation. */
    readonly "count"?: string;
};
/** Native schema GoogleDevicesandservicesHealthV4DataType. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireGoogleDevicesandservicesHealthV4DataType = {
    readonly [field: string]: unknown;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
};
/** Native schema ActiveZoneMinutesRollupValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireActiveZoneMinutesRollupValue = {
    readonly [field: string]: unknown;
    /** Native int64 representation. Documented units/context: minute. */
    readonly "sumInPeakHeartZone"?: string;
    /** Native int64 representation. Documented units/context: minute. */
    readonly "sumInFatBurnHeartZone"?: string;
    /** Native int64 representation. Documented units/context: minute. */
    readonly "sumInCardioHeartZone"?: string;
};
/** Native schema ActivityLevelRollupValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireActivityLevelRollupValue = {
    readonly [field: string]: unknown;
    /** Native activityLevelRollupsByActivityLevelType field; preserve its source meaning. */
    readonly "activityLevelRollupsByActivityLevelType"?: readonly (GoogleHealthBetaWireActivityLevelRollupByActivityLevelType)[];
};
/** Native schema FoodServing. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireFoodServing = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "amount"?: number;
    /** Provider read-only field. */
    readonly "foodMeasurementUnitDisplayNamePlural"?: string;
    /** Native foodMeasurementUnit field; preserve its source meaning. */
    readonly "foodMeasurementUnit"?: string;
    /** Provider read-only field. */
    readonly "foodMeasurementUnitDisplayName"?: string;
    /** Native double representation. */
    readonly "multiplier"?: number;
};
/** Native schema BloodGlucoseRollupValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireBloodGlucoseRollupValue = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "bloodGlucoseMilligramsPerDeciliterAvg"?: number;
};
/** Native schema DailyHeartRateZones. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireDailyHeartRateZones = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: GoogleHealthBetaWireDate;
    /** Native heartRateZones field; preserve its source meaning. */
    readonly "heartRateZones"?: readonly (GoogleHealthBetaWireHeartRateZone)[];
};
/** Native schema DataPoint. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireDataPoint = {
    readonly [field: string]: unknown;
    /** Native foodMeasurementUnit field; preserve its source meaning. */
    readonly "foodMeasurementUnit"?: GoogleHealthBetaWireFoodMeasurementUnit;
    /** Native runVo2Max field; preserve its source meaning. */
    readonly "runVo2Max"?: GoogleHealthBetaWireRunVO2Max;
    /** Native heartRateVariability field; preserve its source meaning. */
    readonly "heartRateVariability"?: GoogleHealthBetaWireHeartRateVariability;
    /** Native dailyRespiratoryRate field; preserve its source meaning. */
    readonly "dailyRespiratoryRate"?: GoogleHealthBetaWireDailyRespiratoryRate;
    /** Native dailySleepTemperatureDerivations field; preserve its source meaning. */
    readonly "dailySleepTemperatureDerivations"?: GoogleHealthBetaWireDailySleepTemperatureDerivations;
    /** Native electrocardiogram field; preserve its source meaning. */
    readonly "electrocardiogram"?: GoogleHealthBetaWireElectrocardiogram;
    /** Native weight field; preserve its source meaning. */
    readonly "weight"?: GoogleHealthBetaWireWeight;
    /** Native symptoms field; preserve its source meaning. */
    readonly "symptoms"?: GoogleHealthBetaWireSymptoms;
    /** Native nutritionLog field; preserve its source meaning. */
    readonly "nutritionLog"?: GoogleHealthBetaWireNutritionLog;
    /** Native dailyRestingHeartRate field; preserve its source meaning. */
    readonly "dailyRestingHeartRate"?: GoogleHealthBetaWireDailyRestingHeartRate;
    /** Native distance field; preserve its source meaning. */
    readonly "distance"?: GoogleHealthBetaWireDistance;
    /** Native floors field; preserve its source meaning. */
    readonly "floors"?: GoogleHealthBetaWireFloors;
    /** Native ovulationTest field; preserve its source meaning. */
    readonly "ovulationTest"?: GoogleHealthBetaWireOvulationTest;
    /** Native dailyHeartRateZones field; preserve its source meaning. */
    readonly "dailyHeartRateZones"?: GoogleHealthBetaWireDailyHeartRateZones;
    /** Native moods field; preserve its source meaning. */
    readonly "moods"?: GoogleHealthBetaWireMoods;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native swimLengthsData field; preserve its source meaning. */
    readonly "swimLengthsData"?: GoogleHealthBetaWireSwimLengthsData;
    /** Native food field; preserve its source meaning. */
    readonly "food"?: GoogleHealthBetaWireFood;
    /** Native heartRate field; preserve its source meaning. */
    readonly "heartRate"?: GoogleHealthBetaWireHeartRate;
    /** Native menstrualPeriod field; preserve its source meaning. */
    readonly "menstrualPeriod"?: GoogleHealthBetaWireMenstrualPeriod;
    /** Native activeEnergyBurned field; preserve its source meaning. */
    readonly "activeEnergyBurned"?: GoogleHealthBetaWireActiveEnergyBurned;
    /** Native hydrationLog field; preserve its source meaning. */
    readonly "hydrationLog"?: GoogleHealthBetaWireHydrationLog;
    /** Native dataSource field; preserve its source meaning. */
    readonly "dataSource"?: GoogleHealthBetaWireDataSource;
    /** Native steps field; preserve its source meaning. */
    readonly "steps"?: GoogleHealthBetaWireSteps;
    /** Native irregularRhythmNotification field; preserve its source meaning. */
    readonly "irregularRhythmNotification"?: GoogleHealthBetaWireIrregularRhythmNotification;
    /** Native bodyFat field; preserve its source meaning. */
    readonly "bodyFat"?: GoogleHealthBetaWireBodyFat;
    /** Native dailyOxygenSaturation field; preserve its source meaning. */
    readonly "dailyOxygenSaturation"?: GoogleHealthBetaWireDailyOxygenSaturation;
    /** Native sedentaryPeriod field; preserve its source meaning. */
    readonly "sedentaryPeriod"?: GoogleHealthBetaWireSedentaryPeriod;
    /** Native skinTemperatureSensors field; preserve its source meaning. */
    readonly "skinTemperatureSensors"?: GoogleHealthBetaWireSkinTemperatureSensors;
    /** Native basalEnergyBurned field; preserve its source meaning. */
    readonly "basalEnergyBurned"?: GoogleHealthBetaWireBasalEnergyBurned;
    /** Documented units/context: minute. */
    readonly "activeMinutes"?: GoogleHealthBetaWireActiveMinutes;
    /** Documented units/context: minute. */
    readonly "activeZoneMinutes"?: GoogleHealthBetaWireActiveZoneMinutes;
    /** Native respiratoryRateSleepSummary field; preserve its source meaning. */
    readonly "respiratoryRateSleepSummary"?: GoogleHealthBetaWireRespiratoryRateSleepSummary;
    /** Native sleep field; preserve its source meaning. */
    readonly "sleep"?: GoogleHealthBetaWireSleep;
    /** Native dailyHeartRateVariability field; preserve its source meaning. */
    readonly "dailyHeartRateVariability"?: GoogleHealthBetaWireDailyHeartRateVariability;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timeInHeartRateZone"?: GoogleHealthBetaWireTimeInHeartRateZone;
    /** Native coreBodyTemperature field; preserve its source meaning. */
    readonly "coreBodyTemperature"?: GoogleHealthBetaWireCoreBodyTemperature;
    /** Native height field; preserve its source meaning. */
    readonly "height"?: GoogleHealthBetaWireHeight;
    /** Native bloodGlucose field; preserve its source meaning. */
    readonly "bloodGlucose"?: GoogleHealthBetaWireBloodGlucose;
    /** Native dailyVo2Max field; preserve its source meaning. */
    readonly "dailyVo2Max"?: GoogleHealthBetaWireDailyVO2Max;
    /** Native exercise field; preserve its source meaning. */
    readonly "exercise"?: GoogleHealthBetaWireExercise;
    /** Native oxygenSaturation field; preserve its source meaning. */
    readonly "oxygenSaturation"?: GoogleHealthBetaWireOxygenSaturation;
    /** Native activityLevel field; preserve its source meaning. */
    readonly "activityLevel"?: GoogleHealthBetaWireActivityLevel;
    /** Native vo2Max field; preserve its source meaning. */
    readonly "vo2Max"?: GoogleHealthBetaWireVO2Max;
    /** Native altitude field; preserve its source meaning. */
    readonly "altitude"?: GoogleHealthBetaWireAltitude;
};
/** Native schema RollupDataPoint. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireRollupDataPoint = {
    readonly [field: string]: unknown;
    /** Native caloriesInHeartRateZone field; preserve its source meaning. */
    readonly "caloriesInHeartRateZone"?: GoogleHealthBetaWireCaloriesInHeartRateZoneRollupValue;
    /** Native sedentaryPeriod field; preserve its source meaning. */
    readonly "sedentaryPeriod"?: GoogleHealthBetaWireSedentaryPeriodRollupValue;
    /** Native altitude field; preserve its source meaning. */
    readonly "altitude"?: GoogleHealthBetaWireAltitudeRollupValue;
    /** Native activeEnergyBurned field; preserve its source meaning. */
    readonly "activeEnergyBurned"?: GoogleHealthBetaWireActiveEnergyBurnedRollupValue;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "endTime"?: string;
    /** Native runVo2Max field; preserve its source meaning. */
    readonly "runVo2Max"?: GoogleHealthBetaWireRunVO2MaxRollupValue;
    /** Native hydrationLog field; preserve its source meaning. */
    readonly "hydrationLog"?: GoogleHealthBetaWireHydrationLogRollupValue;
    /** Native bloodGlucose field; preserve its source meaning. */
    readonly "bloodGlucose"?: GoogleHealthBetaWireBloodGlucoseRollupValue;
    /** Documented units/context: minute. */
    readonly "activeZoneMinutes"?: GoogleHealthBetaWireActiveZoneMinutesRollupValue;
    /** Native weight field; preserve its source meaning. */
    readonly "weight"?: GoogleHealthBetaWireWeightRollupValue;
    /** Native activityLevel field; preserve its source meaning. */
    readonly "activityLevel"?: GoogleHealthBetaWireActivityLevelRollupValue;
    /** Native distance field; preserve its source meaning. */
    readonly "distance"?: GoogleHealthBetaWireDistanceRollupValue;
    /** Native bodyFat field; preserve its source meaning. */
    readonly "bodyFat"?: GoogleHealthBetaWireBodyFatRollupValue;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timeInHeartRateZone"?: GoogleHealthBetaWireTimeInHeartRateZoneRollupValue;
    /** Native coreBodyTemperature field; preserve its source meaning. */
    readonly "coreBodyTemperature"?: GoogleHealthBetaWireCoreBodyTemperatureRollupValue;
    /** Native totalCalories field; preserve its source meaning. */
    readonly "totalCalories"?: GoogleHealthBetaWireTotalCaloriesRollupValue;
    /** Documented units/context: minute. */
    readonly "activeMinutes"?: GoogleHealthBetaWireActiveMinutesRollupValue;
    /** Native floors field; preserve its source meaning. */
    readonly "floors"?: GoogleHealthBetaWireFloorsRollupValue;
    /** Native heartRate field; preserve its source meaning. */
    readonly "heartRate"?: GoogleHealthBetaWireHeartRateRollupValue;
    /** Native steps field; preserve its source meaning. */
    readonly "steps"?: GoogleHealthBetaWireStepsRollupValue;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startTime"?: string;
    /** Native nutritionLog field; preserve its source meaning. */
    readonly "nutritionLog"?: GoogleHealthBetaWireNutritionLogRollupValue;
    /** Native swimLengthsData field; preserve its source meaning. */
    readonly "swimLengthsData"?: GoogleHealthBetaWireSwimLengthsDataRollupValue;
};
/** Native schema VolumeQuantityRollup. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireVolumeQuantityRollup = {
    readonly [field: string]: unknown;
    /** Native userProvidedUnitLast field; preserve its source meaning. */
    readonly "userProvidedUnitLast"?: "VOLUME_UNIT_UNSPECIFIED" | "CUP_IMPERIAL" | "CUP_US" | "FLUID_OUNCE_IMPERIAL" | "FLUID_OUNCE_US" | "LITER" | "MILLILITER" | "PINT_IMPERIAL" | "PINT_US" | (string & {});
    /** Native double representation. */
    readonly "millilitersSum"?: number;
};
/** Native schema SwimLengthsData. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireSwimLengthsData = {
    readonly [field: string]: unknown;
    /** Native interval field; preserve its source meaning. */
    readonly "interval"?: GoogleHealthBetaWireObservationTimeInterval;
    /** Native int64 representation. */
    readonly "strokeCount"?: string;
    /** Native swimStrokeType field; preserve its source meaning. */
    readonly "swimStrokeType"?: "SWIM_STROKE_TYPE_UNSPECIFIED" | "FREESTYLE" | "BACKSTROKE" | "BREASTSTROKE" | "BUTTERFLY" | (string & {});
};
/** Native schema SessionTimeInterval. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireSessionTimeInterval = {
    readonly [field: string]: unknown;
    /** Native google-duration representation. */
    readonly "endUtcOffset"?: string;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "endTime"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. Provider read-only field. */
    readonly "civilEndTime"?: GoogleHealthBetaWireCivilDateTime;
    /** Preserve the source clock/offset; no UTC or sampling inference. Provider read-only field. */
    readonly "civilStartTime"?: GoogleHealthBetaWireCivilDateTime;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startTime"?: string;
    /** Native google-duration representation. */
    readonly "startUtcOffset"?: string;
};
/** Native schema Altitude. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireAltitude = {
    readonly [field: string]: unknown;
    /** Native interval field; preserve its source meaning. */
    readonly "interval"?: GoogleHealthBetaWireObservationTimeInterval;
    /** Native int64 representation. */
    readonly "gainMillimeters"?: string;
};
/** Native schema RunVO2Max. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireRunVO2Max = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "runVo2Max"?: number;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sampleTime"?: GoogleHealthBetaWireObservationSampleTime;
};
/** Native schema ActiveZoneMinutes. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireActiveZoneMinutes = {
    readonly [field: string]: unknown;
    /** Documented units/context: minute. */
    readonly "heartRateZone"?: "HEART_RATE_ZONE_UNSPECIFIED" | "FAT_BURN" | "CARDIO" | "PEAK" | (string & {});
    /** Native int64 representation. Documented units/context: minute. */
    readonly "activeZoneMinutes"?: string;
    /** Native interval field; preserve its source meaning. */
    readonly "interval"?: GoogleHealthBetaWireObservationTimeInterval;
};
/** Native schema DailyHeartRateVariability. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireDailyHeartRateVariability = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "deepSleepRootMeanSquareOfSuccessiveDifferencesMilliseconds"?: number;
    /** Native double representation. */
    readonly "averageHeartRateVariabilityMilliseconds"?: number;
    /** Native double representation. */
    readonly "entropy"?: number;
    /** Native int64 representation. */
    readonly "nonRemHeartRateBeatsPerMinute"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: GoogleHealthBetaWireDate;
};
/** Native schema ListPairedDevicesResponse. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireListPairedDevicesResponse = {
    readonly [field: string]: unknown;
    /** Native nextPageToken field; preserve its source meaning. */
    readonly "nextPageToken"?: string;
    /** Native pairedDevices field; preserve its source meaning. */
    readonly "pairedDevices"?: readonly (GoogleHealthBetaWirePairedDevice)[];
};
/** Native schema Exercise. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireExercise = {
    readonly [field: string]: unknown;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. Provider read-only field. */
    readonly "createTime"?: string;
    /** Native displayName field; preserve its source meaning. */
    readonly "displayName"?: string;
    /** Native exerciseMetadata field; preserve its source meaning. */
    readonly "exerciseMetadata"?: GoogleHealthBetaWireExerciseMetadata;
    /** Native splits field; preserve its source meaning. */
    readonly "splits"?: readonly (GoogleHealthBetaWireSplitSummary)[];
    /** Native notes field; preserve its source meaning. */
    readonly "notes"?: string;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. Provider read-only field. */
    readonly "updateTime"?: string;
    /** Native splitSummaries field; preserve its source meaning. */
    readonly "splitSummaries"?: readonly (GoogleHealthBetaWireSplitSummary)[];
    /** Native metricsSummary field; preserve its source meaning. */
    readonly "metricsSummary"?: GoogleHealthBetaWireMetricsSummary;
    /** Native interval field; preserve its source meaning. */
    readonly "interval"?: GoogleHealthBetaWireSessionTimeInterval;
    /** Native google-duration representation. */
    readonly "activeDuration"?: string;
    /** Native exerciseType field; preserve its source meaning. */
    readonly "exerciseType"?: "EXERCISE_TYPE_UNSPECIFIED" | "AEROBIC_WORKOUT" | "ARCHERY" | "ASSAULT_BIKE" | "BACKPACKING" | "BADMINTON" | "BALLET" | "BALLROOM_DANCE" | "BARRE_CLASS" | "BASEBALL" | "BASKETBALL" | "BIKING" | "BILLIARDS" | "BODY_WEIGHT" | "BOOTCAMP" | "BOWLING" | "BOXING" | "BREAKDANCING" | "CALISTHENICS" | "CANOEING" | "CARDIO_SCULPT" | "CARDIO_WORKOUT" | "CARPENTRY" | "CHEERLEADING" | "CIRCUIT_TRAINING" | "CLEANING" | "CLIMBING" | "CORE_TRAINING" | "CRICKET" | "CROQUET" | "CROSS_COUNTRY_SKI" | "CROSS_TRAINING" | "CROSSFIT" | "CURLING" | "DANCING" | "DIVING" | "ELECTRIC_BIKE" | "ELECTRIC_SCOOTER" | "ELLIPTICAL" | "EQUESTRIAN_SPORTS" | "EXERCISE_CLASS" | "FENCING" | "FIELD_HOCKEY" | "FISHING" | "FITNESS_GAMING" | "FOILING" | "FOOTBALL_AMERICAN" | "FOOTBALL_AUSTRALIAN" | "FREE_WEIGHTS" | "FRISBEE_PLAYING_GENERAL" | "FUNCTIONAL_STRENGTH_TRAINING" | "GARDENING" | "GOLF" | "GYMNASTICS" | "HANDBALL" | "HAND_CYCLING" | "HIIT" | "HIKING" | "HIP_HOP" | "HOCKEY" | "HOEING" | "HOUSEHOLD_CHORES" | "HUNTING" | "ICE_SKATING" | "INCLINE_RUN" | "INCLINE_WALK" | "INDOOR_CLIMBING" | "INTERVAL_WORKOUT" | "JAZZ_DANCE" | "JIU_JITSU" | "JUMPING_ROPE" | "KARATE" | "KAYAKING" | "KICKBOXING" | "KITESURFING" | "LACROSSE" | "MARTIAL_ARTS" | "MEDITATE" | "MODERN_DANCE" | "MOTOCROSS" | "MOTORCYCLE" | "MOUNTAIN_BIKE" | "MOWING_LAWN" | "MUAY_THAI" | "MULTISPORT" | "MUSICAL_PERFORMANCE" | "NORDIC_WALKING" | "ORIENTEERING" | "OTHER" | "OUTDOOR_BIKE" | "OUTDOOR_WORKOUT" | "PADDLEBOARDING" | "PADEL" | "PAINTING" | "PARAGLIDING" | "PARKOUR" | "PICKELBALL" | "PILATES" | "POLO" | "POWERLIFTING" | "POWER_WALKING" | "RACKET_SPORTS" | "RACQUETBALL" | "RESISTANCE_BANDS" | "ROCK_CLIMBING" | "ROLLERBLADING" | "ROLLER_SKATING" | "ROWING" | "ROWING_MACHINE" | "RUCKING" | "RUGBY" | "RUNNING" | "SAILING" | "SCOOTERING" | "SCUBA_DIVING" | "SHOOTING" | "SHOVELING" | "SKATEBOARDING" | "SKATING" | "SKIING" | "SKYDIVING" | "SNORKELING" | "SNOWBOARDING" | "SNOWMOBILING" | "SNOWSHOEING" | "SNOW_SPORT" | "SOCCER" | "SOFTBALL" | "SPEED_SKATING" | "SPINNING" | "SPORT" | "SQUASH" | "STAIRCLIMBER" | "STATIONARY_BIKE" | "STEP_TRAINING" | "STRENGTH_TRAINING" | "STRETCHING" | "STROLLER_WALK" | "SURFING" | "SWIMMING" | "SWIMMING_OPEN_WATER" | "SWIMMING_POOL" | "SYNCHRONIZED_SWIMMING" | "TABATA_WORKOUT" | "TABLE_TENNIS" | "TAEKWONDO" | "TAI_CHI" | "TANGO" | "TENNIS" | "TRACK_AND_FIELD" | "TRAIL_RUN" | "TRAMPOLINE" | "TREADMILL" | "TREADMILL_WALK" | "TRX" | "ULTIMATE_FRISBEE" | "UNICYCLING" | "VOLLEYBALL" | "VOLLEYBALL_BEACH" | "WAKEBOARDING" | "WALKING" | "WALK_WITH_WEIGHTS" | "WATER_AEROBICS" | "WATER_JOGGING" | "WATER_POLO" | "WATER_SKIING" | "WATER_SPORT" | "WATER_VOLLEYBALL" | "WEEDING" | "WEIGHTLIFTING" | "WEIGHT_MACHINES" | "WEIGHTS" | "WHEELCHAIR" | "WINDSURFING" | "WORKOUT" | "WRESTLING" | "YOGA" | "YOGA_BIKRAM" | "YOGA_HATHA" | "YOGA_POWER" | "YOGA_VINYASA" | "ZUMBA" | (string & {});
    /** Native exerciseEvents field; preserve its source meaning. */
    readonly "exerciseEvents"?: readonly (GoogleHealthBetaWireExerciseEvent)[];
};
/** Native schema SensorMetadata. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireSensorMetadata = {
    readonly [field: string]: unknown;
    /** Native measurementState field; preserve its source meaning. */
    readonly "measurementState"?: "MEASUREMENT_STATE_UNSPECIFIED" | "OTHER" | "AT_REST" | "SLEEP" | (string & {});
    /** Native sensorType field; preserve its source meaning. */
    readonly "sensorType"?: "SENSOR_TYPE_UNSPECIFIED" | "SKIN_TEMPERATURE_SENSOR" | "INTERNAL_DEVICE_TEMPERATURE_SENSOR" | (string & {});
    /** Native measurementLocation field; preserve its source meaning. */
    readonly "measurementLocation"?: "MEASUREMENT_LOCATION_UNSPECIFIED" | "OTHER" | "FINGER" | "TOE" | "WRIST" | (string & {});
};
/** Native schema RollUpDataPointsResponse. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireRollUpDataPointsResponse = {
    readonly [field: string]: unknown;
    /** Native rollupDataPoints field; preserve its source meaning. */
    readonly "rollupDataPoints"?: readonly (GoogleHealthBetaWireRollupDataPoint)[];
    /** Native nextPageToken field; preserve its source meaning. */
    readonly "nextPageToken"?: string;
};
/** Native schema DataSource. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireDataSource = {
    readonly [field: string]: unknown;
    /** Provider read-only field. */
    readonly "platform"?: "PLATFORM_UNSPECIFIED" | "FITBIT" | "HEALTH_CONNECT" | "HEALTH_KIT" | "FIT" | "FITBIT_WEB_API" | "NEST" | "GOOGLE_WEB_API" | "GOOGLE_PARTNER_INTEGRATION" | (string & {});
    /** Native device field; preserve its source meaning. */
    readonly "device"?: GoogleHealthBetaWireDevice;
    /** Provider read-only field. */
    readonly "application"?: GoogleHealthBetaWireApplication;
    /** Native recordingMethod field; preserve its source meaning. */
    readonly "recordingMethod"?: "RECORDING_METHOD_UNSPECIFIED" | "MANUAL" | "PASSIVELY_MEASURED" | "DERIVED" | "ACTIVELY_MEASURED" | "UNKNOWN" | (string & {});
};
/** Native schema ExerciseEvent. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireExerciseEvent = {
    readonly [field: string]: unknown;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "eventTime"?: string;
    /** Native exerciseEventType field; preserve its source meaning. */
    readonly "exerciseEventType"?: "EXERCISE_EVENT_TYPE_UNSPECIFIED" | "START" | "STOP" | "PAUSE" | "RESUME" | "AUTO_PAUSE" | "AUTO_RESUME" | (string & {});
    /** Native google-duration representation. */
    readonly "eventUtcOffset"?: string;
};
/** Native schema RespiratoryRateSleepSummaryStatistics. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireRespiratoryRateSleepSummaryStatistics = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "signalToNoise"?: number;
    /** Native double representation. */
    readonly "standardDeviation"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "breathsPerMinute"?: number;
};
/** Native schema NutrientQuantity. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireNutrientQuantity = {
    readonly [field: string]: unknown;
    /** Native quantity field; preserve its source meaning. */
    readonly "quantity"?: GoogleHealthBetaWireWeightQuantity;
    /** Native nutrient field; preserve its source meaning. */
    readonly "nutrient"?: "NUTRIENT_UNSPECIFIED" | "BIOTIN" | "CAFFEINE" | "CALCIUM" | "CHLORIDE" | "CARBOHYDRATES" | "CHOLESTEROL" | "CHROMIUM" | "COPPER" | "DIETARY_FIBER" | "FOLIC_ACID" | "IODINE" | "IRON" | "MAGNESIUM" | "MANGANESE" | "MOLYBDENUM" | "MONOUNSATURATED_FAT" | "NIACIN" | "PANTOTHENIC_ACID" | "PHOSPHORUS" | "POLYUNSATURATED_FAT" | "POTASSIUM" | "PROTEIN" | "RIBOFLAVIN" | "SATURATED_FAT" | "SELENIUM" | "SODIUM" | "SUGAR" | "THIAMIN" | "TRANS_FAT" | "UNSATURATED_FAT" | "VITAMIN_A" | "VITAMIN_B12" | "VITAMIN_B6" | "VITAMIN_C" | "VITAMIN_D" | "VITAMIN_E" | "VITAMIN_K" | "ZINC" | "FOLATE" | (string & {});
};
/** Native schema NutrientQuantityRollup. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireNutrientQuantityRollup = {
    readonly [field: string]: unknown;
    /** Native quantity field; preserve its source meaning. */
    readonly "quantity"?: GoogleHealthBetaWireWeightQuantityRollup;
    /** Native nutrient field; preserve its source meaning. */
    readonly "nutrient"?: "NUTRIENT_UNSPECIFIED" | "BIOTIN" | "CAFFEINE" | "CALCIUM" | "CHLORIDE" | "CARBOHYDRATES" | "CHOLESTEROL" | "CHROMIUM" | "COPPER" | "DIETARY_FIBER" | "FOLIC_ACID" | "IODINE" | "IRON" | "MAGNESIUM" | "MANGANESE" | "MOLYBDENUM" | "MONOUNSATURATED_FAT" | "NIACIN" | "PANTOTHENIC_ACID" | "PHOSPHORUS" | "POLYUNSATURATED_FAT" | "POTASSIUM" | "PROTEIN" | "RIBOFLAVIN" | "SATURATED_FAT" | "SELENIUM" | "SODIUM" | "SUGAR" | "THIAMIN" | "TRANS_FAT" | "UNSATURATED_FAT" | "VITAMIN_A" | "VITAMIN_B12" | "VITAMIN_B6" | "VITAMIN_C" | "VITAMIN_D" | "VITAMIN_E" | "VITAMIN_K" | "ZINC" | "FOLATE" | (string & {});
};
/** Native schema ActiveMinutesRollupByActivityLevel. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireActiveMinutesRollupByActivityLevel = {
    readonly [field: string]: unknown;
    /** Native activityLevel field; preserve its source meaning. */
    readonly "activityLevel"?: "ACTIVITY_LEVEL_UNSPECIFIED" | "LIGHT" | "MODERATE" | "VIGOROUS" | (string & {});
    /** Native int64 representation. Documented units/context: minute. */
    readonly "activeMinutesSum"?: string;
};
/** Native schema CaloriesInHeartRateZoneValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireCaloriesInHeartRateZoneValue = {
    readonly [field: string]: unknown;
    /** Native double representation. Documented units/context: kilocalorie. */
    readonly "kcal"?: number;
    /** Native heartRateZone field; preserve its source meaning. */
    readonly "heartRateZone"?: "HEART_RATE_ZONE_TYPE_UNSPECIFIED" | "LIGHT" | "MODERATE" | "VIGOROUS" | "PEAK" | (string & {});
};
/** Native schema RespiratoryRateSleepSummary. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireRespiratoryRateSleepSummary = {
    readonly [field: string]: unknown;
    /** Native lightSleepStats field; preserve its source meaning. */
    readonly "lightSleepStats"?: GoogleHealthBetaWireRespiratoryRateSleepSummaryStatistics;
    /** Native deepSleepStats field; preserve its source meaning. */
    readonly "deepSleepStats"?: GoogleHealthBetaWireRespiratoryRateSleepSummaryStatistics;
    /** Native fullSleepStats field; preserve its source meaning. */
    readonly "fullSleepStats"?: GoogleHealthBetaWireRespiratoryRateSleepSummaryStatistics;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sampleTime"?: GoogleHealthBetaWireObservationSampleTime;
    /** Native remSleepStats field; preserve its source meaning. */
    readonly "remSleepStats"?: GoogleHealthBetaWireRespiratoryRateSleepSummaryStatistics;
};
/** Native schema ListSubscribersResponse. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireListSubscribersResponse = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "totalSize"?: number | `${bigint}`;
    /** Native nextPageToken field; preserve its source meaning. */
    readonly "nextPageToken"?: string;
    /** Native subscribers field; preserve its source meaning. */
    readonly "subscribers"?: readonly (GoogleHealthBetaWireSubscriber)[];
};
/** Native schema HeartRate. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireHeartRate = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sampleTime"?: GoogleHealthBetaWireObservationSampleTime;
    /** Native int64 representation. Documented units/context: minute. */
    readonly "beatsPerMinute"?: string;
    /** Native metadata field; preserve its source meaning. */
    readonly "metadata"?: GoogleHealthBetaWireHeartRateMetadata;
};
/** Native schema BatchDeleteDataPointsRequest. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireBatchDeleteDataPointsRequest = {
    readonly [field: string]: unknown;
    /** Native names field; preserve its source meaning. */
    readonly "names"?: readonly (string)[];
};
/** Native schema StageSummary. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireStageSummary = {
    readonly [field: string]: unknown;
    /** Native int64 representation. Provider read-only field. */
    readonly "count"?: string;
    /** Native int64 representation. Documented units/context: minute. Provider read-only field. */
    readonly "minutes"?: string;
    /** Provider read-only field. */
    readonly "type"?: "SLEEP_STAGE_TYPE_UNSPECIFIED" | "AWAKE" | "LIGHT" | "DEEP" | "REM" | "ASLEEP" | "RESTLESS" | (string & {});
};
/** Native schema CoreBodyTemperatureRollupValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireCoreBodyTemperatureRollupValue = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "temperatureCelsiusAvg"?: number;
    /** Native double representation. */
    readonly "temperatureCelsiusMin"?: number;
    /** Native double representation. */
    readonly "temperatureCelsiusMax"?: number;
};
/** Native schema AlertWindow. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireAlertWindow = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. Provider read-only field. */
    readonly "civilEndTime"?: GoogleHealthBetaWireCivilDateTime;
    /** Native google-duration representation. */
    readonly "endUtcOffset"?: string;
    /** Native heartBeats field; preserve its source meaning. */
    readonly "heartBeats"?: readonly (GoogleHealthBetaWireHeartBeat)[];
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "endTime"?: string;
    /** Native google-duration representation. */
    readonly "startUtcOffset"?: string;
    /** Native positive field; preserve its source meaning. */
    readonly "positive"?: boolean;
    /** Preserve the source clock/offset; no UTC or sampling inference. Provider read-only field. */
    readonly "civilStartTime"?: GoogleHealthBetaWireCivilDateTime;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startTime"?: string;
};
/** Native schema SplitSummary. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireSplitSummary = {
    readonly [field: string]: unknown;
    /** Native google-duration representation. */
    readonly "startUtcOffset"?: string;
    /** Native google-duration representation. Provider read-only field. */
    readonly "activeDuration"?: string;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "endTime"?: string;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startTime"?: string;
    /** Native splitType field; preserve its source meaning. */
    readonly "splitType"?: "SPLIT_TYPE_UNSPECIFIED" | "MANUAL" | "DURATION" | "DISTANCE" | "CALORIES" | (string & {});
    /** Native metricsSummary field; preserve its source meaning. */
    readonly "metricsSummary"?: GoogleHealthBetaWireMetricsSummary;
    /** Native google-duration representation. */
    readonly "endUtcOffset"?: string;
};
/** Native schema HeartRateVariability. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireHeartRateVariability = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "standardDeviationMilliseconds"?: number;
    /** Native metadata field; preserve its source meaning. */
    readonly "metadata"?: GoogleHealthBetaWireHeartRateVariabilityMetadata;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sampleTime"?: GoogleHealthBetaWireObservationSampleTime;
    /** Native double representation. */
    readonly "rootMeanSquareOfSuccessiveDifferencesMilliseconds"?: number;
};
/** Native schema Subscriber. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireSubscriber = {
    readonly [field: string]: unknown;
    /** Native endpointUri field; preserve its source meaning. */
    readonly "endpointUri"?: string;
    /** Native endpointAuthorization field; preserve its source meaning. */
    readonly "endpointAuthorization"?: GoogleHealthBetaWireEndpointAuthorization;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. Provider read-only field. */
    readonly "updateTime"?: string;
    /** Provider read-only field. */
    readonly "state"?: "STATE_UNSPECIFIED" | "UNVERIFIED" | "ACTIVE" | "INACTIVE" | (string & {});
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. Provider read-only field. */
    readonly "createTime"?: string;
    /** Native subscriberConfigs field; preserve its source meaning. */
    readonly "subscriberConfigs"?: readonly (GoogleHealthBetaWireSubscriberConfig)[];
};
/** Native schema Moods. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireMoods = {
    readonly [field: string]: unknown;
    /** Native valences field; preserve its source meaning. */
    readonly "valences"?: readonly ("VALENCE_UNSPECIFIED" | "UNPLEASANT" | "BASELINE" | "PLEASANT" | (string & {}))[];
    /** Native moods field; preserve its source meaning. */
    readonly "moods"?: readonly ("MOOD_UNSPECIFIED" | "AMAZED" | "AMUSED" | "ANGRY" | "ANNOYED" | "ANXIOUS" | "HAPPY" | "CONTENT" | "SAD" | "WORRIED" | "FRUSTRATED" | "EXCITED" | "CALM" | "STRESSED" | "ASHAMED" | "BRAVE" | "CONFIDENT" | "DISAPPOINTED" | "DISCOURAGED" | "DISGUSTED" | "DRAINED" | "EMBARRASSED" | "GRATEFUL" | "GUILTY" | "HOPEFUL" | "HOPELESS" | "INDIFFERENT" | "IRRITATED" | "JEALOUS" | "JOYFUL" | "LONELY" | "OVERWHELMED" | "PASSIONATE" | "PEACEFUL" | "PROUD" | "RELIEVED" | "SATISFIED" | "SCARED" | "SURPRISED" | "ENERGIZED" | "FATIGUED" | "VERY_CALM" | "VERY_STRESSED" | "NEUTRAL" | "AFRAID" | "HURTING" | "BORED" | "BITTER" | "ENVIOUS" | "CONFUSED" | "CURIOUS" | "AWESTRUCK" | "INSPIRED" | "LONGING" | "ACCOMPLISHED" | "LOVING" | "COMPASSIONATE" | "DEPRESSED" | "GOOD" | "LOW_ENERGY" | "OBSESSIVE_THOUGHTS" | "PANIC" | "PLAYFUL" | "PLEASED" | "SENSITIVE" | "SLEEPY" | "SWINGS" | "UNHAPPY" | "VERY_SELF_CRITICAL" | (string & {}))[];
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sampleTime"?: GoogleHealthBetaWireObservationSampleTime;
};
/** Native schema OvulationTest. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireOvulationTest = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sampleTime"?: GoogleHealthBetaWireObservationSampleTime;
    /** Native result field; preserve its source meaning. */
    readonly "result"?: "OVULATION_TEST_RESULT_UNSPECIFIED" | "NEGATIVE" | "LUTEINIZING_HORMONE_SURGE" | "ESTROGEN_SURGE" | "POSITIVE" | "INDETERMINATE" | (string & {});
};
/** Native schema HttpResponse. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireHttpResponse = {
    readonly [field: string]: unknown;
    /** Native int32 representation. Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status"?: number | `${bigint}`;
    /** Native headers field; preserve its source meaning. */
    readonly "headers"?: readonly (GoogleHealthBetaWireHttpHeader)[];
    /** Native byte representation. */
    readonly "body"?: string;
    /** Native reason field; preserve its source meaning. */
    readonly "reason"?: string;
};
/** Native schema WeightQuantity. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireWeightQuantity = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "grams"?: number;
    /** Native userProvidedUnit field; preserve its source meaning. */
    readonly "userProvidedUnit"?: "WEIGHT_UNIT_UNSPECIFIED" | "GRAM" | "KILOGRAM" | "OUNCE" | "POUND" | "STONE" | "MILLIGRAM" | "MICROGRAM" | "NANOGRAM" | (string & {});
};
/** Native schema Floors. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireFloors = {
    readonly [field: string]: unknown;
    /** Native interval field; preserve its source meaning. */
    readonly "interval"?: GoogleHealthBetaWireObservationTimeInterval;
    /** Native int64 representation. */
    readonly "count"?: string;
};
/** Native schema BodyFat. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireBodyFat = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sampleTime"?: GoogleHealthBetaWireObservationSampleTime;
    /** Native double representation. */
    readonly "percentage"?: number;
};
/** Native schema CivilDateTime. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireCivilDateTime = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: GoogleHealthBetaWireDate;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "time"?: GoogleHealthBetaWireTimeOfDay;
};
/** Native schema DailyRespiratoryRate. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireDailyRespiratoryRate = {
    readonly [field: string]: unknown;
    /** Native double representation. Documented units/context: minute. */
    readonly "breathsPerMinute"?: number;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: GoogleHealthBetaWireDate;
};
/** Native schema DailyRollUpDataPointsRequest. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireDailyRollUpDataPointsRequest = {
    readonly [field: string]: unknown;
    /** Native pageToken field; preserve its source meaning. */
    readonly "pageToken"?: string;
    /** Native int32 representation. */
    readonly "pageSize"?: number | `${bigint}`;
    /** Documented units/context: minute. */
    readonly "range"?: GoogleHealthBetaWireCivilTimeInterval;
    /** Native int32 representation. */
    readonly "windowSizeDays"?: number | `${bigint}`;
    /** Native dataSourceFamily field; preserve its source meaning. */
    readonly "dataSourceFamily"?: string;
};
/** Native schema Food. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireFood = {
    readonly [field: string]: unknown;
    /** Native description field; preserve its source meaning. */
    readonly "description"?: string;
    /** Native brand field; preserve its source meaning. */
    readonly "brand"?: string;
    /** Native totalFat field; preserve its source meaning. */
    readonly "totalFat"?: GoogleHealthBetaWireWeightQuantity;
    /** Native defaultServing field; preserve its source meaning. */
    readonly "defaultServing"?: GoogleHealthBetaWireFoodServing;
    /** Native energyAvg field; preserve its source meaning. */
    readonly "energyAvg"?: GoogleHealthBetaWireEnergyQuantity;
    /** Native totalCarbohydrate field; preserve its source meaning. */
    readonly "totalCarbohydrate"?: GoogleHealthBetaWireWeightQuantity;
    /** Native energyMin field; preserve its source meaning. */
    readonly "energyMin"?: GoogleHealthBetaWireEnergyQuantity;
    /** Native servings field; preserve its source meaning. */
    readonly "servings"?: readonly (GoogleHealthBetaWireFoodServing)[];
    /** Native energyFromFat field; preserve its source meaning. */
    readonly "energyFromFat"?: GoogleHealthBetaWireEnergyQuantity;
    /** Native displayName field; preserve its source meaning. */
    readonly "displayName"?: string;
    /** Native energyMax field; preserve its source meaning. */
    readonly "energyMax"?: GoogleHealthBetaWireEnergyQuantity;
    /** Native nutrients field; preserve its source meaning. */
    readonly "nutrients"?: readonly (GoogleHealthBetaWireNutrientQuantity)[];
    /** Native accessLevel field; preserve its source meaning. */
    readonly "accessLevel"?: "FOOD_ACCESS_LEVEL_UNSPECIFIED" | "FOOD_ACCESS_LEVEL_PUBLIC" | "FOOD_ACCESS_LEVEL_PRIVATE" | (string & {});
    /** Native languageCode field; preserve its source meaning. */
    readonly "languageCode"?: string;
    /** Native mealType field; preserve its source meaning. */
    readonly "mealType"?: "MEAL_TYPE_UNSPECIFIED" | "BEFORE_BREAKFAST" | "BREAKFAST" | "BEFORE_LUNCH" | "LUNCH" | "BEFORE_DINNER" | "DINNER" | "AFTER_DINNER" | "SNACK" | "ANYTIME" | (string & {});
};
/** Native schema HydrationLog. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireHydrationLog = {
    readonly [field: string]: unknown;
    /** Native interval field; preserve its source meaning. */
    readonly "interval"?: GoogleHealthBetaWireSessionTimeInterval;
    /** Native amountConsumed field; preserve its source meaning. */
    readonly "amountConsumed"?: GoogleHealthBetaWireVolumeQuantity;
};
/** Native schema HeartRateZone. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireHeartRateZone = {
    readonly [field: string]: unknown;
    /** Native heartRateZoneType field; preserve its source meaning. */
    readonly "heartRateZoneType"?: "HEART_RATE_ZONE_TYPE_UNSPECIFIED" | "LIGHT" | "MODERATE" | "VIGOROUS" | "PEAK" | (string & {});
    /** Native int64 representation. Documented units/context: minute. */
    readonly "minBeatsPerMinute"?: string;
    /** Native int64 representation. Documented units/context: minute. */
    readonly "maxBeatsPerMinute"?: string;
};
/** Native schema Device. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireDevice = {
    readonly [field: string]: unknown;
    /** Native displayName field; preserve its source meaning. */
    readonly "displayName"?: string;
    /** Native manufacturer field; preserve its source meaning. */
    readonly "manufacturer"?: string;
    /** Native formFactor field; preserve its source meaning. */
    readonly "formFactor"?: "FORM_FACTOR_UNSPECIFIED" | "FITNESS_BAND" | "WATCH" | "PHONE" | "RING" | "CHEST_STRAP" | "SCALE" | "TABLET" | "HEAD_MOUNTED" | "SMART_DISPLAY" | (string & {});
};
/** Native schema DailySleepTemperatureDerivations. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireDailySleepTemperatureDerivations = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "baselineTemperatureCelsius"?: number;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: GoogleHealthBetaWireDate;
    /** Native double representation. */
    readonly "relativeNightlyStddev30dCelsius"?: number;
    /** Native double representation. */
    readonly "nightlyTemperatureCelsius"?: number;
};
/** Native schema Weight. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireWeight = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "weightGrams"?: number;
    /** Native notes field; preserve its source meaning. */
    readonly "notes"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sampleTime"?: GoogleHealthBetaWireObservationSampleTime;
};
/** Native schema NutritionLog. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireNutritionLog = {
    readonly [field: string]: unknown;
    /** Native interval field; preserve its source meaning. */
    readonly "interval"?: GoogleHealthBetaWireSessionTimeInterval;
    /** Native mealType field; preserve its source meaning. */
    readonly "mealType"?: "MEAL_TYPE_UNSPECIFIED" | "BEFORE_BREAKFAST" | "BREAKFAST" | "BEFORE_LUNCH" | "LUNCH" | "BEFORE_DINNER" | "DINNER" | "AFTER_DINNER" | "SNACK" | "ANYTIME" | (string & {});
    /** Documented units/context: kilocalorie. */
    readonly "energy"?: GoogleHealthBetaWireEnergyQuantity;
    /** Native food field; preserve its source meaning. */
    readonly "food"?: string;
    /** Native foodDisplayName field; preserve its source meaning. */
    readonly "foodDisplayName"?: string;
    /** Native serving field; preserve its source meaning. */
    readonly "serving"?: GoogleHealthBetaWireServing;
    /** Native totalCarbohydrate field; preserve its source meaning. */
    readonly "totalCarbohydrate"?: GoogleHealthBetaWireWeightQuantity;
    /** Native nutrients field; preserve its source meaning. */
    readonly "nutrients"?: readonly (GoogleHealthBetaWireNutrientQuantity)[];
    /** Documented units/context: kilocalorie. */
    readonly "energyFromFat"?: GoogleHealthBetaWireEnergyQuantity;
    /** Native totalFat field; preserve its source meaning. */
    readonly "totalFat"?: GoogleHealthBetaWireWeightQuantity;
};
/** Native schema RunVO2MaxRollupValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireRunVO2MaxRollupValue = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "rateAvg"?: number;
    /** Native double representation. */
    readonly "rateMin"?: number;
    /** Native double representation. */
    readonly "rateMax"?: number;
};
/** Native schema GoogleDevicesandservicesHealthV4User. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireGoogleDevicesandservicesHealthV4User = {
    readonly [field: string]: unknown;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
};
/** Native schema SleepMetadata. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireSleepMetadata = {
    readonly [field: string]: unknown;
    /** Source-defined status/quality/score; not a cross-device clinical scale. Provider read-only field. */
    readonly "stagesStatus"?: "STAGES_STATE_UNSPECIFIED" | "REJECTED_COVERAGE" | "REJECTED_MAX_GAP" | "REJECTED_START_GAP" | "REJECTED_END_GAP" | "REJECTED_NAP" | "REJECTED_SERVER" | "TIMEOUT" | "SUCCEEDED" | "PROCESSING_INTERNAL_ERROR" | (string & {});
    /** Native externalId field; preserve its source meaning. */
    readonly "externalId"?: string;
    /** Provider read-only field. */
    readonly "manuallyEdited"?: boolean;
    /** Provider read-only field. */
    readonly "processed"?: boolean;
    /** Provider read-only field. */
    readonly "nap"?: boolean;
    /** Provider read-only field. */
    readonly "mainSleep"?: boolean;
};
/** Native schema Identity. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireIdentity = {
    readonly [field: string]: unknown;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Provider read-only field. */
    readonly "legacyUserId"?: string;
    /** Provider read-only field. */
    readonly "healthUserId"?: string;
};
/** Native schema Profile. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireProfile = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "age"?: number | `${bigint}`;
    /** Native int32 representation. Provider read-only field. */
    readonly "autoWalkingStrideLengthMm"?: number | `${bigint}`;
    /** Native int32 representation. Provider read-only field. */
    readonly "autoRunningStrideLengthMm"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "userConfiguredRunningStrideLengthMm"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "userConfiguredWalkingStrideLengthMm"?: number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. Provider read-only field. */
    readonly "membershipStartDate"?: GoogleHealthBetaWireDate;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
};
/** Native schema GoogleDevicesandservicesHealthV4WebhookNotificationCloudLog. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireGoogleDevicesandservicesHealthV4WebhookNotificationCloudLog = {
    readonly [field: string]: unknown;
    /** Native httpResponse field; preserve its source meaning. */
    readonly "httpResponse"?: GoogleHealthBetaWireHttpResponse;
};
/** Native schema Status. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireStatus = {
    readonly [field: string]: unknown;
    /** Native message field; preserve its source meaning. */
    readonly "message"?: string;
    /** Native details field; preserve its source meaning. */
    readonly "details"?: readonly ({
        readonly [field: string]: unknown;
    })[];
    /** Native int32 representation. */
    readonly "code"?: number | `${bigint}`;
};
/** Native schema Settings. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireSettings = {
    readonly [field: string]: unknown;
    /** Native distanceUnit field; preserve its source meaning. */
    readonly "distanceUnit"?: "DISTANCE_UNIT_UNSPECIFIED" | "DISTANCE_UNIT_MILES" | "DISTANCE_UNIT_KILOMETERS" | (string & {});
    /** Native strideLengthWalkingType field; preserve its source meaning. */
    readonly "strideLengthWalkingType"?: "STRIDE_LENGTH_TYPE_UNSPECIFIED" | "STRIDE_LENGTH_TYPE_DEFAULT" | "STRIDE_LENGTH_TYPE_MANUAL" | "STRIDE_LENGTH_TYPE_AUTO" | (string & {});
    /** Native autoStrideEnabled field; preserve its source meaning. */
    readonly "autoStrideEnabled"?: boolean;
    /** Native google-duration representation. */
    readonly "utcOffset"?: string;
    /** Native strideLengthRunningType field; preserve its source meaning. */
    readonly "strideLengthRunningType"?: "STRIDE_LENGTH_TYPE_UNSPECIFIED" | "STRIDE_LENGTH_TYPE_DEFAULT" | "STRIDE_LENGTH_TYPE_MANUAL" | "STRIDE_LENGTH_TYPE_AUTO" | (string & {});
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timeZone"?: string;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native glucoseUnit field; preserve its source meaning. */
    readonly "glucoseUnit"?: "GLUCOSE_UNIT_UNSPECIFIED" | "GLUCOSE_UNIT_MG_DL" | "GLUCOSE_UNIT_MMOL_L" | (string & {});
    /** Native weightUnit field; preserve its source meaning. */
    readonly "weightUnit"?: "WEIGHT_UNIT_UNSPECIFIED" | "WEIGHT_UNIT_POUNDS" | "WEIGHT_UNIT_STONE" | "WEIGHT_UNIT_KILOGRAMS" | (string & {});
    /** Provider read-only field. */
    readonly "foodLanguageCode"?: string;
    /** Native temperatureUnit field; preserve its source meaning. */
    readonly "temperatureUnit"?: "TEMPERATURE_UNIT_UNSPECIFIED" | "TEMPERATURE_UNIT_CELSIUS" | "TEMPERATURE_UNIT_FAHRENHEIT" | (string & {});
    /** Native languageLocale field; preserve its source meaning. */
    readonly "languageLocale"?: string;
    /** Native swimUnit field; preserve its source meaning. */
    readonly "swimUnit"?: "SWIM_UNIT_UNSPECIFIED" | "SWIM_UNIT_METERS" | "SWIM_UNIT_YARDS" | (string & {});
    /** Native waterUnit field; preserve its source meaning. */
    readonly "waterUnit"?: "WATER_UNIT_UNSPECIFIED" | "WATER_UNIT_ML" | "WATER_UNIT_FL_OZ" | "WATER_UNIT_CUP" | (string & {});
    /** Native heightUnit field; preserve its source meaning. */
    readonly "heightUnit"?: "HEIGHT_UNIT_UNSPECIFIED" | "HEIGHT_UNIT_INCHES" | "HEIGHT_UNIT_CENTIMETERS" | (string & {});
};
/** Native schema NutritionLogRollupValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireNutritionLogRollupValue = {
    readonly [field: string]: unknown;
    /** Native energy field; preserve its source meaning. */
    readonly "energy"?: GoogleHealthBetaWireEnergyQuantityRollup;
    /** Native energyFromFat field; preserve its source meaning. */
    readonly "energyFromFat"?: GoogleHealthBetaWireEnergyQuantityRollup;
    /** Native nutrients field; preserve its source meaning. */
    readonly "nutrients"?: readonly (GoogleHealthBetaWireNutrientQuantityRollup)[];
    /** Native totalCarbohydrate field; preserve its source meaning. */
    readonly "totalCarbohydrate"?: GoogleHealthBetaWireWeightQuantityRollup;
    /** Native totalFat field; preserve its source meaning. */
    readonly "totalFat"?: GoogleHealthBetaWireWeightQuantityRollup;
};
/** Native schema DailyRestingHeartRateMetadata. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireDailyRestingHeartRateMetadata = {
    readonly [field: string]: unknown;
    /** Native calculationMethod field; preserve its source meaning. */
    readonly "calculationMethod"?: "CALCULATION_METHOD_UNSPECIFIED" | "WITH_SLEEP" | "ONLY_WITH_AWAKE_DATA" | (string & {});
};
/** Native schema ReconciledDataPoint. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireReconciledDataPoint = {
    readonly [field: string]: unknown;
    /** Native dailyHeartRateZones field; preserve its source meaning. */
    readonly "dailyHeartRateZones"?: GoogleHealthBetaWireDailyHeartRateZones;
    /** Native heartRateVariability field; preserve its source meaning. */
    readonly "heartRateVariability"?: GoogleHealthBetaWireHeartRateVariability;
    /** Native dailyRespiratoryRate field; preserve its source meaning. */
    readonly "dailyRespiratoryRate"?: GoogleHealthBetaWireDailyRespiratoryRate;
    /** Native bloodGlucose field; preserve its source meaning. */
    readonly "bloodGlucose"?: GoogleHealthBetaWireBloodGlucose;
    /** Native exercise field; preserve its source meaning. */
    readonly "exercise"?: GoogleHealthBetaWireExercise;
    /** Native altitude field; preserve its source meaning. */
    readonly "altitude"?: GoogleHealthBetaWireAltitude;
    /** Native dailyHeartRateVariability field; preserve its source meaning. */
    readonly "dailyHeartRateVariability"?: GoogleHealthBetaWireDailyHeartRateVariability;
    /** Native sleep field; preserve its source meaning. */
    readonly "sleep"?: GoogleHealthBetaWireSleep;
    /** Native runVo2Max field; preserve its source meaning. */
    readonly "runVo2Max"?: GoogleHealthBetaWireRunVO2Max;
    /** Native dailyRestingHeartRate field; preserve its source meaning. */
    readonly "dailyRestingHeartRate"?: GoogleHealthBetaWireDailyRestingHeartRate;
    /** Native floors field; preserve its source meaning. */
    readonly "floors"?: GoogleHealthBetaWireFloors;
    /** Documented units/context: minute. */
    readonly "activeMinutes"?: GoogleHealthBetaWireActiveMinutes;
    /** Native heartRate field; preserve its source meaning. */
    readonly "heartRate"?: GoogleHealthBetaWireHeartRate;
    /** Native activityLevel field; preserve its source meaning. */
    readonly "activityLevel"?: GoogleHealthBetaWireActivityLevel;
    /** Native sedentaryPeriod field; preserve its source meaning. */
    readonly "sedentaryPeriod"?: GoogleHealthBetaWireSedentaryPeriod;
    /** Native weight field; preserve its source meaning. */
    readonly "weight"?: GoogleHealthBetaWireWeight;
    /** Native vo2Max field; preserve its source meaning. */
    readonly "vo2Max"?: GoogleHealthBetaWireVO2Max;
    /** Documented units/context: minute. */
    readonly "activeZoneMinutes"?: GoogleHealthBetaWireActiveZoneMinutes;
    /** Native height field; preserve its source meaning. */
    readonly "height"?: GoogleHealthBetaWireHeight;
    /** Native bodyFat field; preserve its source meaning. */
    readonly "bodyFat"?: GoogleHealthBetaWireBodyFat;
    /** Native hydrationLog field; preserve its source meaning. */
    readonly "hydrationLog"?: GoogleHealthBetaWireHydrationLog;
    /** Native swimLengthsData field; preserve its source meaning. */
    readonly "swimLengthsData"?: GoogleHealthBetaWireSwimLengthsData;
    /** Native steps field; preserve its source meaning. */
    readonly "steps"?: GoogleHealthBetaWireSteps;
    /** Native dataPointName field; preserve its source meaning. */
    readonly "dataPointName"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timeInHeartRateZone"?: GoogleHealthBetaWireTimeInHeartRateZone;
    /** Native coreBodyTemperature field; preserve its source meaning. */
    readonly "coreBodyTemperature"?: GoogleHealthBetaWireCoreBodyTemperature;
    /** Native respiratoryRateSleepSummary field; preserve its source meaning. */
    readonly "respiratoryRateSleepSummary"?: GoogleHealthBetaWireRespiratoryRateSleepSummary;
    /** Native oxygenSaturation field; preserve its source meaning. */
    readonly "oxygenSaturation"?: GoogleHealthBetaWireOxygenSaturation;
    /** Native nutritionLog field; preserve its source meaning. */
    readonly "nutritionLog"?: GoogleHealthBetaWireNutritionLog;
    /** Native dailyVo2Max field; preserve its source meaning. */
    readonly "dailyVo2Max"?: GoogleHealthBetaWireDailyVO2Max;
    /** Native skinTemperatureSensors field; preserve its source meaning. */
    readonly "skinTemperatureSensors"?: GoogleHealthBetaWireSkinTemperatureSensors;
    /** Native distance field; preserve its source meaning. */
    readonly "distance"?: GoogleHealthBetaWireDistance;
    /** Native activeEnergyBurned field; preserve its source meaning. */
    readonly "activeEnergyBurned"?: GoogleHealthBetaWireActiveEnergyBurned;
    /** Native basalEnergyBurned field; preserve its source meaning. */
    readonly "basalEnergyBurned"?: GoogleHealthBetaWireBasalEnergyBurned;
    /** Native dailyOxygenSaturation field; preserve its source meaning. */
    readonly "dailyOxygenSaturation"?: GoogleHealthBetaWireDailyOxygenSaturation;
    /** Native dailySleepTemperatureDerivations field; preserve its source meaning. */
    readonly "dailySleepTemperatureDerivations"?: GoogleHealthBetaWireDailySleepTemperatureDerivations;
};
/** Native schema TimeInHeartRateZones. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireTimeInHeartRateZones = {
    readonly [field: string]: unknown;
    /** Native google-duration representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "vigorousTime"?: string;
    /** Native google-duration representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "lightTime"?: string;
    /** Native google-duration representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "peakTime"?: string;
    /** Native google-duration representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "moderateTime"?: string;
};
/** Native schema RestingHeartRatePersonalRangeRollupValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireRestingHeartRatePersonalRangeRollupValue = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "beatsPerMinuteMin"?: number;
    /** Native double representation. */
    readonly "beatsPerMinuteMax"?: number;
};
/** Native schema CivilTimeInterval. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireCivilTimeInterval = {
    readonly [field: string]: unknown;
    /** Native start field; preserve its source meaning. */
    readonly "start"?: GoogleHealthBetaWireCivilDateTime;
    /** Native end field; preserve its source meaning. */
    readonly "end"?: GoogleHealthBetaWireCivilDateTime;
};
/** Native schema ActiveMinutes. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireActiveMinutes = {
    readonly [field: string]: unknown;
    /** Native interval field; preserve its source meaning. */
    readonly "interval"?: GoogleHealthBetaWireObservationTimeInterval;
    /** Documented units/context: minute. */
    readonly "activeMinutesByActivityLevel"?: readonly (GoogleHealthBetaWireActiveMinutesByActivityLevel)[];
};
/** Native schema IrnProfile. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireIrnProfile = {
    readonly [field: string]: unknown;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. Provider read-only field. */
    readonly "updateTime"?: string;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "onboardingStatus"?: boolean;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "enrollmentStatus"?: boolean;
};
/** Native schema GoogleDevicesandservicesHealthV4betaWebhookNotificationCloudLog. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireGoogleDevicesandservicesHealthV4betaWebhookNotificationCloudLog = {
    readonly [field: string]: unknown;
    /** Native httpResponse field; preserve its source meaning. */
    readonly "httpResponse"?: GoogleHealthBetaWireHttpResponse;
};
/** Native schema OutOfBedSegment. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireOutOfBedSegment = {
    readonly [field: string]: unknown;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startTime"?: string;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "endTime"?: string;
    /** Native google-duration representation. */
    readonly "startUtcOffset"?: string;
    /** Native google-duration representation. */
    readonly "endUtcOffset"?: string;
};
/** Native schema CreateSubscriberPayload. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireCreateSubscriberPayload = {
    readonly [field: string]: unknown;
    /** Native endpointUri field; preserve its source meaning. */
    readonly "endpointUri"?: string;
    /** Native endpointAuthorization field; preserve its source meaning. */
    readonly "endpointAuthorization"?: GoogleHealthBetaWireEndpointAuthorization;
    /** Native subscriberConfigs field; preserve its source meaning. */
    readonly "subscriberConfigs"?: readonly (GoogleHealthBetaWireSubscriberConfig)[];
};
/** Native schema VO2Max. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireVO2Max = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "vo2Max"?: number;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sampleTime"?: GoogleHealthBetaWireObservationSampleTime;
    /** Native measurementMethod field; preserve its source meaning. */
    readonly "measurementMethod"?: "MEASUREMENT_METHOD_UNSPECIFIED" | "FITBIT_RUN" | "GOOGLE_DEMOGRAPHIC" | "COOPER_TEST" | "HEART_RATE_RATIO" | "METABOLIC_CART" | "MULTISTAGE_FITNESS_TEST" | "ROCKPORT_FITNESS_TEST" | "MAX_EXERCISE" | "PREDICTION_SUB_MAX_EXERCISE" | "PREDICTION_NON_EXERCISE" | "OTHER" | (string & {});
};
/** Native schema HeartBeat. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireHeartBeat = {
    readonly [field: string]: unknown;
    /** Native int32 representation. Documented units/context: millisecond, minute. */
    readonly "beatsPerMinute"?: number | `${bigint}`;
    /** Native google-duration representation. */
    readonly "utcOffset"?: string;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "physicalTime"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. Provider read-only field. */
    readonly "civilTime"?: GoogleHealthBetaWireCivilDateTime;
};
/** Native schema HeartRateRollupValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireHeartRateRollupValue = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "beatsPerMinuteAvg"?: number;
    /** Native double representation. */
    readonly "beatsPerMinuteMax"?: number;
    /** Native double representation. */
    readonly "beatsPerMinuteMin"?: number;
};
/** Native schema FloorsRollupValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireFloorsRollupValue = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "countSum"?: string;
};
/** Native schema ActiveEnergyBurned. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireActiveEnergyBurned = {
    readonly [field: string]: unknown;
    /** Native double representation. Documented units/context: kilocalorie. */
    readonly "kcal"?: number;
    /** Native interval field; preserve its source meaning. */
    readonly "interval"?: GoogleHealthBetaWireObservationTimeInterval;
};
/** Native schema PairedDevice. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWirePairedDevice = {
    readonly [field: string]: unknown;
    /** Provider read-only field. */
    readonly "macAddress"?: string;
    /** Documented units/context: minute. Provider read-only field. */
    readonly "features"?: readonly (string)[];
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native int32 representation. Provider read-only field. */
    readonly "batteryLevel"?: number | `${bigint}`;
    /** Provider read-only field. */
    readonly "deviceType"?: "DEVICE_TYPE_UNSPECIFIED" | "TRACKER" | "SCALE" | (string & {});
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. Provider read-only field. */
    readonly "lastSyncTime"?: string;
    /** Source-defined status/quality/score; not a cross-device clinical scale. Provider read-only field. */
    readonly "batteryStatus"?: string;
    /** Provider read-only field. */
    readonly "deviceVersion"?: string;
};
/** Native schema ExportExerciseTcxResponse. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireExportExerciseTcxResponse = {
    readonly [field: string]: unknown;
    /** Native tcxData field; preserve its source meaning. */
    readonly "tcxData"?: string;
};
/** Native schema HeartRateVariabilityMetadata. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireHeartRateVariabilityMetadata = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "lowFrequencyPower"?: number;
    /** Native double representation. */
    readonly "highFrequencyPower"?: number;
};
/** Native schema Application. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireApplication = {
    readonly [field: string]: unknown;
    /** Provider read-only field. */
    readonly "googleWebClientId"?: string;
    /** Provider read-only field. */
    readonly "webClientId"?: string;
    /** Provider read-only field. */
    readonly "packageName"?: string;
};
/** Native schema VolumeQuantity. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireVolumeQuantity = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "milliliters"?: number;
    /** Native userProvidedUnit field; preserve its source meaning. */
    readonly "userProvidedUnit"?: "VOLUME_UNIT_UNSPECIFIED" | "CUP_IMPERIAL" | "CUP_US" | "FLUID_OUNCE_IMPERIAL" | "FLUID_OUNCE_US" | "LITER" | "MILLILITER" | "PINT_IMPERIAL" | "PINT_US" | (string & {});
};
/** Native schema HttpBody. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireHttpBody = {
    readonly [field: string]: unknown;
    /** Native contentType field; preserve its source meaning. */
    readonly "contentType"?: string;
    /** Native extensions field; preserve its source meaning. */
    readonly "extensions"?: readonly ({
        readonly [field: string]: unknown;
    })[];
    /** Native byte representation. */
    readonly "data"?: string;
};
/** Native schema HttpHeader. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireHttpHeader = {
    readonly [field: string]: unknown;
    /** Native key field; preserve its source meaning. */
    readonly "key"?: string;
    /** Native value field; preserve its source meaning. */
    readonly "value"?: string;
};
/** Native schema Distance. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireDistance = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "millimeters"?: string;
    /** Native interval field; preserve its source meaning. */
    readonly "interval"?: GoogleHealthBetaWireObservationTimeInterval;
};
/** Native schema EndpointAuthorization. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireEndpointAuthorization = {
    readonly [field: string]: unknown;
    /** Native secret field; preserve its source meaning. */
    readonly "secret"?: string;
    /** Provider read-only field. */
    readonly "secretSet"?: boolean;
};
/** Native schema HydrationLogRollupValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireHydrationLogRollupValue = {
    readonly [field: string]: unknown;
    /** Native amountConsumed field; preserve its source meaning. */
    readonly "amountConsumed"?: GoogleHealthBetaWireVolumeQuantityRollup;
};
/** Native schema MetricsSummary. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireMetricsSummary = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "caloriesKcal"?: number;
    /** Native mobilityMetrics field; preserve its source meaning. */
    readonly "mobilityMetrics"?: GoogleHealthBetaWireMobilityMetrics;
    /** Native int64 representation. Documented units/context: minute. */
    readonly "activeZoneMinutes"?: string;
    /** Native double representation. Documented units/context: second. */
    readonly "averageSpeedMillimetersPerSecond"?: number;
    /** Native heartRateZoneDurations field; preserve its source meaning. */
    readonly "heartRateZoneDurations"?: GoogleHealthBetaWireTimeInHeartRateZones;
    /** Native double representation. */
    readonly "distanceMillimeters"?: number;
    /** Native int64 representation. */
    readonly "steps"?: string;
    /** Native double representation. */
    readonly "runVo2Max"?: number;
    /** Native int64 representation. */
    readonly "averageHeartRateBeatsPerMinute"?: string;
    /** Native double representation. Documented units/context: second. */
    readonly "averagePaceSecondsPerMeter"?: number;
    /** Native double representation. */
    readonly "totalSwimLengths"?: number;
    /** Native double representation. */
    readonly "elevationGainMillimeters"?: number;
};
/** Native schema ActiveEnergyBurnedRollupValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireActiveEnergyBurnedRollupValue = {
    readonly [field: string]: unknown;
    /** Native double representation. Documented units/context: kilocalorie. Provider read-only field. */
    readonly "kcalSum"?: number;
};
/** Native schema TimeOfDay. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireTimeOfDay = {
    readonly [field: string]: unknown;
    /** Native int32 representation. Documented units/context: hour. */
    readonly "hours"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: second, minute. */
    readonly "seconds"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: nanosecond, second. */
    readonly "nanos"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: minute, hour. */
    readonly "minutes"?: number | `${bigint}`;
};
/** Native schema AltitudeRollupValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthBetaWireAltitudeRollupValue = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "gainMillimetersSum"?: string;
};
/** Complete named-schema catalog; selecting a key retains that specific native shape. */
export interface GoogleHealthBetaWireModels {
    readonly "CoreBodyTemperature": GoogleHealthBetaWireCoreBodyTemperature;
    readonly "MobilityMetrics": GoogleHealthBetaWireMobilityMetrics;
    readonly "DailyRollUpDataPointsResponse": GoogleHealthBetaWireDailyRollUpDataPointsResponse;
    readonly "Serving": GoogleHealthBetaWireServing;
    readonly "SleepSummary": GoogleHealthBetaWireSleepSummary;
    readonly "MedicalDeviceInfo": GoogleHealthBetaWireMedicalDeviceInfo;
    readonly "DateTime": GoogleHealthBetaWireDateTime;
    readonly "SedentaryPeriodRollupValue": GoogleHealthBetaWireSedentaryPeriodRollupValue;
    readonly "SleepStage": GoogleHealthBetaWireSleepStage;
    readonly "ActiveMinutesByActivityLevel": GoogleHealthBetaWireActiveMinutesByActivityLevel;
    readonly "MenstrualPeriod": GoogleHealthBetaWireMenstrualPeriod;
    readonly "CreateSubscriptionPayload": GoogleHealthBetaWireCreateSubscriptionPayload;
    readonly "BodyFatRollupValue": GoogleHealthBetaWireBodyFatRollupValue;
    readonly "FoodMeasurementUnit": GoogleHealthBetaWireFoodMeasurementUnit;
    readonly "Date": GoogleHealthBetaWireDate;
    readonly "DailyVO2Max": GoogleHealthBetaWireDailyVO2Max;
    readonly "SwimLengthsDataRollupValue": GoogleHealthBetaWireSwimLengthsDataRollupValue;
    readonly "ObservationTimeInterval": GoogleHealthBetaWireObservationTimeInterval;
    readonly "OxygenSaturation": GoogleHealthBetaWireOxygenSaturation;
    readonly "HeartRateMetadata": GoogleHealthBetaWireHeartRateMetadata;
    readonly "SubscriberConfig": GoogleHealthBetaWireSubscriberConfig;
    readonly "CaloriesInHeartRateZoneRollupValue": GoogleHealthBetaWireCaloriesInHeartRateZoneRollupValue;
    readonly "BasalEnergyBurned": GoogleHealthBetaWireBasalEnergyBurned;
    readonly "ManifestParams": GoogleHealthBetaWireManifestParams;
    readonly "TotalCaloriesRollupValue": GoogleHealthBetaWireTotalCaloriesRollupValue;
    readonly "DailyRestingHeartRate": GoogleHealthBetaWireDailyRestingHeartRate;
    readonly "HeartRateVariabilityPersonalRangeRollupValue": GoogleHealthBetaWireHeartRateVariabilityPersonalRangeRollupValue;
    readonly "GoogleDevicesandservicesHealthV4betaDataType": GoogleHealthBetaWireGoogleDevicesandservicesHealthV4betaDataType;
    readonly "IrregularRhythmNotification": GoogleHealthBetaWireIrregularRhythmNotification;
    readonly "Sleep": GoogleHealthBetaWireSleep;
    readonly "GoogleDevicesandservicesHealthV4betaUser": GoogleHealthBetaWireGoogleDevicesandservicesHealthV4betaUser;
    readonly "DailyRollupDataPoint": GoogleHealthBetaWireDailyRollupDataPoint;
    readonly "WeightQuantityRollup": GoogleHealthBetaWireWeightQuantityRollup;
    readonly "TimeInHeartRateZone": GoogleHealthBetaWireTimeInHeartRateZone;
    readonly "Subscription": GoogleHealthBetaWireSubscription;
    readonly "TimeInHeartRateZoneValue": GoogleHealthBetaWireTimeInHeartRateZoneValue;
    readonly "Symptoms": GoogleHealthBetaWireSymptoms;
    readonly "RollUpDataPointsRequest": GoogleHealthBetaWireRollUpDataPointsRequest;
    readonly "Interval": GoogleHealthBetaWireInterval;
    readonly "SkinTemperatureSensors": GoogleHealthBetaWireSkinTemperatureSensors;
    readonly "ExerciseMetadata": GoogleHealthBetaWireExerciseMetadata;
    readonly "DistanceRollupValue": GoogleHealthBetaWireDistanceRollupValue;
    readonly "EnergyQuantity": GoogleHealthBetaWireEnergyQuantity;
    readonly "ActiveMinutesRollupValue": GoogleHealthBetaWireActiveMinutesRollupValue;
    readonly "SedentaryPeriod": GoogleHealthBetaWireSedentaryPeriod;
    readonly "ActivityLevelRollupByActivityLevelType": GoogleHealthBetaWireActivityLevelRollupByActivityLevelType;
    readonly "ActivityLevel": GoogleHealthBetaWireActivityLevel;
    readonly "ObservationSampleTime": GoogleHealthBetaWireObservationSampleTime;
    readonly "ReconcileDataPointsResponse": GoogleHealthBetaWireReconcileDataPointsResponse;
    readonly "TimeZone": GoogleHealthBetaWireTimeZone;
    readonly "Electrocardiogram": GoogleHealthBetaWireElectrocardiogram;
    readonly "ListDataPointsResponse": GoogleHealthBetaWireListDataPointsResponse;
    readonly "EnergyQuantityRollup": GoogleHealthBetaWireEnergyQuantityRollup;
    readonly "ListSubscriptionsResponse": GoogleHealthBetaWireListSubscriptionsResponse;
    readonly "Operation": GoogleHealthBetaWireOperation;
    readonly "BloodGlucose": GoogleHealthBetaWireBloodGlucose;
    readonly "DailyOxygenSaturation": GoogleHealthBetaWireDailyOxygenSaturation;
    readonly "Height": GoogleHealthBetaWireHeight;
    readonly "TimeInHeartRateZoneRollupValue": GoogleHealthBetaWireTimeInHeartRateZoneRollupValue;
    readonly "StepsRollupValue": GoogleHealthBetaWireStepsRollupValue;
    readonly "Empty": GoogleHealthBetaWireEmpty;
    readonly "SensorData": GoogleHealthBetaWireSensorData;
    readonly "WeightRollupValue": GoogleHealthBetaWireWeightRollupValue;
    readonly "Steps": GoogleHealthBetaWireSteps;
    readonly "GoogleDevicesandservicesHealthV4DataType": GoogleHealthBetaWireGoogleDevicesandservicesHealthV4DataType;
    readonly "ActiveZoneMinutesRollupValue": GoogleHealthBetaWireActiveZoneMinutesRollupValue;
    readonly "ActivityLevelRollupValue": GoogleHealthBetaWireActivityLevelRollupValue;
    readonly "FoodServing": GoogleHealthBetaWireFoodServing;
    readonly "BloodGlucoseRollupValue": GoogleHealthBetaWireBloodGlucoseRollupValue;
    readonly "DailyHeartRateZones": GoogleHealthBetaWireDailyHeartRateZones;
    readonly "DataPoint": GoogleHealthBetaWireDataPoint;
    readonly "RollupDataPoint": GoogleHealthBetaWireRollupDataPoint;
    readonly "VolumeQuantityRollup": GoogleHealthBetaWireVolumeQuantityRollup;
    readonly "SwimLengthsData": GoogleHealthBetaWireSwimLengthsData;
    readonly "SessionTimeInterval": GoogleHealthBetaWireSessionTimeInterval;
    readonly "Altitude": GoogleHealthBetaWireAltitude;
    readonly "RunVO2Max": GoogleHealthBetaWireRunVO2Max;
    readonly "ActiveZoneMinutes": GoogleHealthBetaWireActiveZoneMinutes;
    readonly "DailyHeartRateVariability": GoogleHealthBetaWireDailyHeartRateVariability;
    readonly "ListPairedDevicesResponse": GoogleHealthBetaWireListPairedDevicesResponse;
    readonly "Exercise": GoogleHealthBetaWireExercise;
    readonly "SensorMetadata": GoogleHealthBetaWireSensorMetadata;
    readonly "RollUpDataPointsResponse": GoogleHealthBetaWireRollUpDataPointsResponse;
    readonly "DataSource": GoogleHealthBetaWireDataSource;
    readonly "ExerciseEvent": GoogleHealthBetaWireExerciseEvent;
    readonly "RespiratoryRateSleepSummaryStatistics": GoogleHealthBetaWireRespiratoryRateSleepSummaryStatistics;
    readonly "NutrientQuantity": GoogleHealthBetaWireNutrientQuantity;
    readonly "NutrientQuantityRollup": GoogleHealthBetaWireNutrientQuantityRollup;
    readonly "ActiveMinutesRollupByActivityLevel": GoogleHealthBetaWireActiveMinutesRollupByActivityLevel;
    readonly "CaloriesInHeartRateZoneValue": GoogleHealthBetaWireCaloriesInHeartRateZoneValue;
    readonly "RespiratoryRateSleepSummary": GoogleHealthBetaWireRespiratoryRateSleepSummary;
    readonly "ListSubscribersResponse": GoogleHealthBetaWireListSubscribersResponse;
    readonly "HeartRate": GoogleHealthBetaWireHeartRate;
    readonly "BatchDeleteDataPointsRequest": GoogleHealthBetaWireBatchDeleteDataPointsRequest;
    readonly "StageSummary": GoogleHealthBetaWireStageSummary;
    readonly "CoreBodyTemperatureRollupValue": GoogleHealthBetaWireCoreBodyTemperatureRollupValue;
    readonly "AlertWindow": GoogleHealthBetaWireAlertWindow;
    readonly "SplitSummary": GoogleHealthBetaWireSplitSummary;
    readonly "HeartRateVariability": GoogleHealthBetaWireHeartRateVariability;
    readonly "Subscriber": GoogleHealthBetaWireSubscriber;
    readonly "Moods": GoogleHealthBetaWireMoods;
    readonly "OvulationTest": GoogleHealthBetaWireOvulationTest;
    readonly "HttpResponse": GoogleHealthBetaWireHttpResponse;
    readonly "WeightQuantity": GoogleHealthBetaWireWeightQuantity;
    readonly "Floors": GoogleHealthBetaWireFloors;
    readonly "BodyFat": GoogleHealthBetaWireBodyFat;
    readonly "CivilDateTime": GoogleHealthBetaWireCivilDateTime;
    readonly "DailyRespiratoryRate": GoogleHealthBetaWireDailyRespiratoryRate;
    readonly "DailyRollUpDataPointsRequest": GoogleHealthBetaWireDailyRollUpDataPointsRequest;
    readonly "Food": GoogleHealthBetaWireFood;
    readonly "HydrationLog": GoogleHealthBetaWireHydrationLog;
    readonly "HeartRateZone": GoogleHealthBetaWireHeartRateZone;
    readonly "Device": GoogleHealthBetaWireDevice;
    readonly "DailySleepTemperatureDerivations": GoogleHealthBetaWireDailySleepTemperatureDerivations;
    readonly "Weight": GoogleHealthBetaWireWeight;
    readonly "NutritionLog": GoogleHealthBetaWireNutritionLog;
    readonly "RunVO2MaxRollupValue": GoogleHealthBetaWireRunVO2MaxRollupValue;
    readonly "GoogleDevicesandservicesHealthV4User": GoogleHealthBetaWireGoogleDevicesandservicesHealthV4User;
    readonly "SleepMetadata": GoogleHealthBetaWireSleepMetadata;
    readonly "Identity": GoogleHealthBetaWireIdentity;
    readonly "Profile": GoogleHealthBetaWireProfile;
    readonly "GoogleDevicesandservicesHealthV4WebhookNotificationCloudLog": GoogleHealthBetaWireGoogleDevicesandservicesHealthV4WebhookNotificationCloudLog;
    readonly "Status": GoogleHealthBetaWireStatus;
    readonly "Settings": GoogleHealthBetaWireSettings;
    readonly "NutritionLogRollupValue": GoogleHealthBetaWireNutritionLogRollupValue;
    readonly "DailyRestingHeartRateMetadata": GoogleHealthBetaWireDailyRestingHeartRateMetadata;
    readonly "ReconciledDataPoint": GoogleHealthBetaWireReconciledDataPoint;
    readonly "TimeInHeartRateZones": GoogleHealthBetaWireTimeInHeartRateZones;
    readonly "RestingHeartRatePersonalRangeRollupValue": GoogleHealthBetaWireRestingHeartRatePersonalRangeRollupValue;
    readonly "CivilTimeInterval": GoogleHealthBetaWireCivilTimeInterval;
    readonly "ActiveMinutes": GoogleHealthBetaWireActiveMinutes;
    readonly "IrnProfile": GoogleHealthBetaWireIrnProfile;
    readonly "GoogleDevicesandservicesHealthV4betaWebhookNotificationCloudLog": GoogleHealthBetaWireGoogleDevicesandservicesHealthV4betaWebhookNotificationCloudLog;
    readonly "OutOfBedSegment": GoogleHealthBetaWireOutOfBedSegment;
    readonly "CreateSubscriberPayload": GoogleHealthBetaWireCreateSubscriberPayload;
    readonly "VO2Max": GoogleHealthBetaWireVO2Max;
    readonly "HeartBeat": GoogleHealthBetaWireHeartBeat;
    readonly "HeartRateRollupValue": GoogleHealthBetaWireHeartRateRollupValue;
    readonly "FloorsRollupValue": GoogleHealthBetaWireFloorsRollupValue;
    readonly "ActiveEnergyBurned": GoogleHealthBetaWireActiveEnergyBurned;
    readonly "PairedDevice": GoogleHealthBetaWirePairedDevice;
    readonly "ExportExerciseTcxResponse": GoogleHealthBetaWireExportExerciseTcxResponse;
    readonly "HeartRateVariabilityMetadata": GoogleHealthBetaWireHeartRateVariabilityMetadata;
    readonly "Application": GoogleHealthBetaWireApplication;
    readonly "VolumeQuantity": GoogleHealthBetaWireVolumeQuantity;
    readonly "HttpBody": GoogleHealthBetaWireHttpBody;
    readonly "HttpHeader": GoogleHealthBetaWireHttpHeader;
    readonly "Distance": GoogleHealthBetaWireDistance;
    readonly "EndpointAuthorization": GoogleHealthBetaWireEndpointAuthorization;
    readonly "HydrationLogRollupValue": GoogleHealthBetaWireHydrationLogRollupValue;
    readonly "MetricsSummary": GoogleHealthBetaWireMetricsSummary;
    readonly "ActiveEnergyBurnedRollupValue": GoogleHealthBetaWireActiveEnergyBurnedRollupValue;
    readonly "TimeOfDay": GoogleHealthBetaWireTimeOfDay;
    readonly "AltitudeRollupValue": GoogleHealthBetaWireAltitudeRollupValue;
}
/** Published response shapes, including operations not implemented by this package. This catalog does not grant access or add callable routes. */
export interface GoogleHealthBetaWireResponses {
    /** GET v4beta/{+name}; preserve native fields. */
    readonly "health.users.getSettings": GoogleHealthBetaWireSettings;
    /** GET v4beta/{+name}; preserve native fields. */
    readonly "health.users.getProfile": GoogleHealthBetaWireProfile;
    /** PATCH v4beta/{+name}; preserve native fields. */
    readonly "health.users.updateSettings": GoogleHealthBetaWireSettings;
    /** PATCH v4beta/{+name}; preserve native fields. */
    readonly "health.users.updateProfile": GoogleHealthBetaWireProfile;
    /** GET v4beta/{+name}; preserve native fields. */
    readonly "health.users.getIrnProfile": GoogleHealthBetaWireIrnProfile;
    /** GET v4beta/{+name}; preserve native fields. */
    readonly "health.users.getIdentity": GoogleHealthBetaWireIdentity;
    /** GET v4beta/{+name}; preserve native fields. */
    readonly "health.users.pairedDevices.get": GoogleHealthBetaWirePairedDevice;
    /** GET v4beta/{+parent}/pairedDevices; preserve native fields. */
    readonly "health.users.pairedDevices.list": GoogleHealthBetaWireListPairedDevicesResponse;
    /** GET v4beta/{+parent}/dataPoints:reconcile; preserve native fields. */
    readonly "health.users.dataTypes.dataPoints.reconcile": GoogleHealthBetaWireReconcileDataPointsResponse;
    /** POST v4beta/{+parent}/dataPoints:rollUp; preserve native fields. */
    readonly "health.users.dataTypes.dataPoints.rollUp": GoogleHealthBetaWireRollUpDataPointsResponse;
    /** GET v4beta/{+name}:exportExerciseTcx; preserve native fields. */
    readonly "health.users.dataTypes.dataPoints.exportExerciseTcx": GoogleHealthBetaWireExportExerciseTcxResponse;
    /** PATCH v4beta/{+name}; preserve native fields. */
    readonly "health.users.dataTypes.dataPoints.patch": GoogleHealthBetaWireOperation;
    /** GET v4beta/{+parent}/dataPoints; preserve native fields. */
    readonly "health.users.dataTypes.dataPoints.list": GoogleHealthBetaWireListDataPointsResponse;
    /** POST v4beta/{+parent}/dataPoints:dailyRollUp; preserve native fields. */
    readonly "health.users.dataTypes.dataPoints.dailyRollUp": GoogleHealthBetaWireDailyRollUpDataPointsResponse;
    /** POST v4beta/{+parent}/dataPoints; preserve native fields. */
    readonly "health.users.dataTypes.dataPoints.create": GoogleHealthBetaWireOperation;
    /** POST v4beta/{+parent}/dataPoints:batchDelete; preserve native fields. */
    readonly "health.users.dataTypes.dataPoints.batchDelete": GoogleHealthBetaWireOperation;
    /** GET v4beta/{+name}; preserve native fields. */
    readonly "health.users.dataTypes.dataPoints.get": GoogleHealthBetaWireDataPoint;
    /** GET v4beta/{+parent}/subscribers; preserve native fields. */
    readonly "health.projects.subscribers.list": GoogleHealthBetaWireListSubscribersResponse;
    /** PATCH v4beta/{+name}; preserve native fields. */
    readonly "health.projects.subscribers.patch": GoogleHealthBetaWireOperation;
    /** POST v4beta/{+parent}/subscribers; preserve native fields. */
    readonly "health.projects.subscribers.create": GoogleHealthBetaWireOperation;
    /** DELETE v4beta/{+name}; preserve native fields. */
    readonly "health.projects.subscribers.delete": GoogleHealthBetaWireOperation;
    /** POST v4beta/{+parent}/subscriptions; preserve native fields. */
    readonly "health.projects.subscribers.subscriptions.create": GoogleHealthBetaWireSubscription;
    /** DELETE v4beta/{+name}; preserve native fields. */
    readonly "health.projects.subscribers.subscriptions.delete": GoogleHealthBetaWireEmpty;
    /** GET v4beta/{+parent}/subscriptions; preserve native fields. */
    readonly "health.projects.subscribers.subscriptions.list": GoogleHealthBetaWireListSubscriptionsResponse;
    /** PATCH v4beta/{+name}; preserve native fields. */
    readonly "health.projects.subscribers.subscriptions.patch": GoogleHealthBetaWireSubscription;
    /** POST v4beta/shl/m/{externalShlId}; preserve native fields. */
    readonly "health.shl.m.getShlManifest": GoogleHealthBetaWireHttpBody;
    /** GET v4beta/shl/r/{externalShlId}/{resourceToken}; preserve native fields. */
    readonly "health.shl.r.get": GoogleHealthBetaWireHttpBody;
}
/** Expected GET response indexed by the exact documented path template; no runtime route registration. */
export interface GoogleHealthBetaWireGetResponses {
    /** @see https://developers.google.com/health/reference/rest */
    readonly "v4beta/{+name}": GoogleHealthBetaWireResponses["health.users.getSettings" | "health.users.getProfile" | "health.users.getIrnProfile" | "health.users.getIdentity" | "health.users.pairedDevices.get" | "health.users.dataTypes.dataPoints.get"];
    /** @see https://developers.google.com/health/reference/rest */
    readonly "v4beta/{+parent}/pairedDevices": GoogleHealthBetaWireResponses["health.users.pairedDevices.list"];
    /** @see https://developers.google.com/health/reference/rest */
    readonly "v4beta/{+parent}/dataPoints:reconcile": GoogleHealthBetaWireResponses["health.users.dataTypes.dataPoints.reconcile"];
    /** @see https://developers.google.com/health/reference/rest */
    readonly "v4beta/{+name}:exportExerciseTcx": GoogleHealthBetaWireResponses["health.users.dataTypes.dataPoints.exportExerciseTcx"];
    /** @see https://developers.google.com/health/reference/rest */
    readonly "v4beta/{+parent}/dataPoints": GoogleHealthBetaWireResponses["health.users.dataTypes.dataPoints.list"];
    /** @see https://developers.google.com/health/reference/rest */
    readonly "v4beta/{+parent}/subscribers": GoogleHealthBetaWireResponses["health.projects.subscribers.list"];
    /** @see https://developers.google.com/health/reference/rest */
    readonly "v4beta/{+parent}/subscriptions": GoogleHealthBetaWireResponses["health.projects.subscribers.subscriptions.list"];
    /** @see https://developers.google.com/health/reference/rest */
    readonly "v4beta/shl/r/{externalShlId}/{resourceToken}": GoogleHealthBetaWireResponses["health.shl.r.get"];
}
