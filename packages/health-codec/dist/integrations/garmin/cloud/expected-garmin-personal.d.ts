/** Expected wire models generated from the previously audited primary schema.

 * Unknown fields remain unknown; integer tokens outside the safe range may be decimal strings.

 * Types document expected shapes; runtime parsers still enforce their own envelope/identity/size guards.

 * @see https://developerportal.garmin.com/developer-programs/connect-developer-api

 */
/** Native schema ActivitySummaryDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireActivitySummaryDTO = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "activityId"?: number | `${bigint}`;
    /** Native activityUUID field; preserve its source meaning. */
    readonly "activityUUID"?: (GarminPersonalWireUUID);
    /** Native activityName field; preserve its source meaning. */
    readonly "activityName"?: string;
    /** Native description field; preserve its source meaning. */
    readonly "description"?: string;
    /** Native int64 representation. */
    readonly "userProfileId"?: number | `${bigint}`;
    /** Native int64 representation. */
    readonly "parentId"?: number | `${bigint}`;
    /** Native parentName field; preserve its source meaning. */
    readonly "parentName"?: string;
    /** Native isMultiSportParent field; preserve its source meaning. */
    readonly "isMultiSportParent"?: boolean;
    /** Native activityTypeDTO field; preserve its source meaning. */
    readonly "activityTypeDTO"?: (GarminPersonalWireActivityTypeDTO);
    /** Native eventTypeDTO field; preserve its source meaning. */
    readonly "eventTypeDTO"?: (GarminPersonalWireEventTypeDTO);
    /** Native accessControlRuleDTO field; preserve its source meaning. */
    readonly "accessControlRuleDTO"?: (GarminPersonalWireAccessControlRuleDTO);
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timeZoneUnitDTO"?: (GarminPersonalWireTimeZoneUnitDTO);
    /** Native metadataDTO field; preserve its source meaning. */
    readonly "metadataDTO"?: (GarminPersonalWireMetadataDTO);
    /** Native summaryDTO field; preserve its source meaning. */
    readonly "summaryDTO"?: (GarminPersonalWireSummaryDTO);
    /** Native locationName field; preserve its source meaning. */
    readonly "locationName"?: string;
    /** Native diveInfo field; preserve its source meaning. */
    readonly "diveInfo"?: (GarminPersonalWireDiveInfoDTO);
    /** Native splitSummaries field; preserve its source meaning. */
    readonly "splitSummaries"?: readonly (GarminPersonalWireSplitSummaryDTO)[];
    /** Native videoGameInfo field; preserve its source meaning. */
    readonly "videoGameInfo"?: (GarminPersonalWireVideoGameInfoDTO);
    /** Native deviceDisplayUnitsDTO field; preserve its source meaning. */
    readonly "deviceDisplayUnitsDTO"?: (GarminPersonalWireDeviceDisplayUnitsDTO);
};
/** Native schema ActivityTypeDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireActivityTypeDTO = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "typeId"?: number | `${bigint}`;
    /** Native typeKey field; preserve its source meaning. */
    readonly "typeKey"?: string;
    /** Native int64 representation. */
    readonly "parentTypeId"?: number | `${bigint}`;
};
/** Native schema EventTypeDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireEventTypeDTO = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "typeId"?: number | `${bigint}`;
    /** Native typeKey field; preserve its source meaning. */
    readonly "typeKey"?: string;
};
/** Native schema AccessControlRuleDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireAccessControlRuleDTO = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "typeId"?: number | `${bigint}`;
    /** Native typeKey field; preserve its source meaning. */
    readonly "typeKey"?: string;
};
/** Native schema TimeZoneUnitDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireTimeZoneUnitDTO = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "unitId"?: number | `${bigint}`;
    /** Native unitKey field; preserve its source meaning. */
    readonly "unitKey"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timeZone"?: string;
};
/** Native schema MetadataDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireMetadataDTO = {
    readonly [field: string]: unknown;
    /** Native isOriginal field; preserve its source meaning. */
    readonly "isOriginal"?: boolean;
    /** Native fileFormat field; preserve its source meaning. */
    readonly "fileFormat"?: GarminPersonalWireApplicationFormatDTO;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "lastUpdateDate"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "uploadedDate"?: string;
    /** Native videoUrl field; preserve its source meaning. */
    readonly "videoUrl"?: string;
    /** Native userInfoDto field; preserve its source meaning. */
    readonly "userInfoDto"?: GarminPersonalWireUserInfoDto;
    /** Native childIds field; preserve its source meaning. */
    readonly "childIds"?: readonly (number | `${bigint}`)[];
    /** Native childActivityTypes field; preserve its source meaning. */
    readonly "childActivityTypes"?: readonly (string)[];
    /** Native sensors field; preserve its source meaning. */
    readonly "sensors"?: readonly (GarminPersonalWireSensorInfoDTO)[];
    /** Native activityImages field; preserve its source meaning. */
    readonly "activityImages"?: readonly (GarminPersonalWireActivityImageDTO)[];
    /** Native manufacturer field; preserve its source meaning. */
    readonly "manufacturer"?: string;
    /** Native int32 representation. */
    readonly "lapCount"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "eBikeMaxAssistModes"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "eBikeBatteryUsage"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "eBikeBatteryRemaining"?: number | `${bigint}`;
    /** Native eBikeAssistModeInfoDTOList field; preserve its source meaning. */
    readonly "eBikeAssistModeInfoDTOList"?: readonly (GarminPersonalWireEBikeAssistModeInfoDTO)[];
    /** Native hasRunPowerWindData field; preserve its source meaning. */
    readonly "hasRunPowerWindData"?: boolean;
    /** Native calendarEventInfo field; preserve its source meaning. */
    readonly "calendarEventInfo"?: GarminPersonalWireCalendarEventInfoDTO;
    /** Native isWheelchair field; preserve its source meaning. */
    readonly "isWheelchair"?: boolean;
    /** Native specializedWorkoutCategories field; preserve its source meaning. */
    readonly "specializedWorkoutCategories"?: readonly (string)[];
    /** Native hasMultiDayActivities field; preserve its source meaning. */
    readonly "hasMultiDayActivities"?: boolean;
    /** Native personalRecord field; preserve its source meaning. */
    readonly "personalRecord"?: boolean;
    /** Native gcj02 field; preserve its source meaning. */
    readonly "gcj02"?: boolean;
    /** Native runPowerWindDataEnabled field; preserve its source meaning. */
    readonly "runPowerWindDataEnabled"?: boolean;
    /** Native trimmed field; preserve its source meaning. */
    readonly "trimmed"?: boolean;
    /** Native manualActivity field; preserve its source meaning. */
    readonly "manualActivity"?: boolean;
    /** Native elevationCorrected field; preserve its source meaning. */
    readonly "elevationCorrected"?: boolean;
    /** Native autoCalcCalories field; preserve its source meaning. */
    readonly "autoCalcCalories"?: boolean;
    /** Native favorite field; preserve its source meaning. */
    readonly "favorite"?: boolean;
};
/** Native schema ApplicationFormatDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireApplicationFormatDTO = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "formatId"?: number | `${bigint}`;
    /** Native formatKey field; preserve its source meaning. */
    readonly "formatKey"?: string;
};
/** Native schema UserInfoDto. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireUserInfoDto = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "userProfilePk"?: number | `${bigint}`;
    /** Native displayname field; preserve its source meaning. */
    readonly "displayname"?: string;
    /** Native fullname field; preserve its source meaning. */
    readonly "fullname"?: string;
    /** Native profileImageUrlLarge field; preserve its source meaning. */
    readonly "profileImageUrlLarge"?: string;
    /** Native profileImageUrlMedium field; preserve its source meaning. */
    readonly "profileImageUrlMedium"?: string;
    /** Native profileImageUrlSmall field; preserve its source meaning. */
    readonly "profileImageUrlSmall"?: string;
};
/** Native schema UUID. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireUUID = {
    readonly [field: string]: unknown;
    /** Native uuid field; preserve its source meaning. */
    readonly "uuid"?: string;
};
/** Native schema SensorInfoDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireSensorInfoDTO = {
    readonly [field: string]: unknown;
    /** Native manufacturer field; preserve its source meaning. */
    readonly "manufacturer"?: string;
    /** Native int64 representation. */
    readonly "serialNumber"?: number | `${bigint}`;
    /** Native sku field; preserve its source meaning. */
    readonly "sku"?: string;
    /** Native int32 representation. */
    readonly "fitProductNumber"?: number | `${bigint}`;
    /** Native sourceType field; preserve its source meaning. */
    readonly "sourceType"?: string;
    /** Native antplusDeviceType field; preserve its source meaning. */
    readonly "antplusDeviceType"?: string;
    /** Native localDeviceType field; preserve its source meaning. */
    readonly "localDeviceType"?: string;
    /** Native bodyLocation field; preserve its source meaning. */
    readonly "bodyLocation"?: string;
    /** Native float representation. */
    readonly "softwareVersion"?: number;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "batteryStatus"?: string;
    /** Native bleDeviceType field; preserve its source meaning. */
    readonly "bleDeviceType"?: string;
    /** Native productName field; preserve its source meaning. */
    readonly "productName"?: string;
    /** Native int32 representation. */
    readonly "batteryLevel"?: number | `${bigint}`;
};
/** Native schema ActivityImageDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireActivityImageDTO = {
    readonly [field: string]: unknown;
    /** Native url field; preserve its source meaning. */
    readonly "url"?: string;
    /** Native smallUrl field; preserve its source meaning. */
    readonly "smallUrl"?: string;
    /** Native mediumUrl field; preserve its source meaning. */
    readonly "mediumUrl"?: string;
    /** Native int64 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "expirationTimestamp"?: number | `${bigint}`;
};
/** Native schema EBikeAssistModeInfoDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireEBikeAssistModeInfoDTO = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "ebikeAssistMode"?: number | `${bigint}`;
    /** Native ebikeAssistModeName field; preserve its source meaning. */
    readonly "ebikeAssistModeName"?: string;
};
/** Native schema CalendarEventInfoDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireCalendarEventInfoDTO = {
    readonly [field: string]: unknown;
    /** Native float representation. Documented units/context: second. */
    readonly "completionTargetValue"?: number;
    /** Documented units/context: second. */
    readonly "completionTargetUnitType"?: "distance" | "time" | (string & {});
    /** Native float representation. Documented units/context: second. */
    readonly "customGoalValue"?: number;
    /** Documented units/context: second. */
    readonly "customGoalUnitType"?: "distance" | "time" | (string & {});
};
/** Native schema SummaryDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireSummaryDTO = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startTimeLocal"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startTimeGMT"?: string;
    /** Native double representation. */
    readonly "startLatitude"?: number;
    /** Native double representation. */
    readonly "startLongitude"?: number;
    /** Native double representation. */
    readonly "distance"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "duration"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "movingDuration"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "elapsedDuration"?: number;
    /** Native double representation. */
    readonly "elevationGain"?: number;
    /** Native double representation. */
    readonly "elevationLoss"?: number;
    /** Native double representation. */
    readonly "maxElevation"?: number;
    /** Native double representation. */
    readonly "minElevation"?: number;
    /** Native double representation. */
    readonly "avgElevation"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "averageSpeed"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "averageMovingSpeed"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "maxSpeed"?: number;
    /** Native double representation. Documented units/context: kilocalorie. */
    readonly "calories"?: number;
    /** Native double representation. Documented units/context: kilocalorie. */
    readonly "bmrCalories"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "averageHR"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "maxHR"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "minHR"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "averageRunCadence"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "maxRunCadence"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "maxLapAvgRunCadence"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "averageBikeCadence"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "maxBikeCadence"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "averageSwimCadence"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "maxSwimCadence"?: number;
    /** Native double representation. */
    readonly "averageTemperature"?: number;
    /** Native double representation. */
    readonly "maxTemperature"?: number;
    /** Native double representation. */
    readonly "minTemperature"?: number;
    /** Native double representation. */
    readonly "averagePower"?: number;
    /** Native double representation. */
    readonly "maxPower"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "maxPowerTwentyMinutes"?: number;
    /** Native double representation. */
    readonly "minPower"?: number;
    /** Native double representation. */
    readonly "normalizedPower"?: number;
    /** Native double representation. */
    readonly "functionalThresholdPower"?: number;
    /** Native double representation. Documented units/context: kilocalorie. */
    readonly "totalWork"?: number;
    /** Native double representation. */
    readonly "leftBalance"?: number;
    /** Native double representation. */
    readonly "rightBalance"?: number;
    /** Native double representation. */
    readonly "leftTorqueEffectiveness"?: number;
    /** Native double representation. */
    readonly "rightTorqueEffectiveness"?: number;
    /** Native double representation. */
    readonly "leftPedalSmoothness"?: number;
    /** Native double representation. */
    readonly "rightPedalSmoothness"?: number;
    /** Native double representation. Documented units/context: millisecond. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "groundContactTime"?: number;
    /** Native double representation. */
    readonly "groundContactBalanceLeft"?: number;
    /** Native double representation. */
    readonly "strideLength"?: number;
    /** Native double representation. */
    readonly "verticalOscillation"?: number;
    /** Native double representation. */
    readonly "trainingEffect"?: number;
    /** Native double representation. */
    readonly "anaerobicTrainingEffect"?: number;
    /** Native aerobicTrainingEffectMessage field; preserve its source meaning. */
    readonly "aerobicTrainingEffectMessage"?: "MINOR_AEROBIC_BENEFIT_0" | "MAINTAINING_AEROBIC_FITNESS_1" | "IMPROVING_AEROBIC_FITNESS_2" | "HIGHLY_IMPROVING_AEROBIC_FITNESS_3" | "OVERREACHING_4" | "RECOVERY_5" | "MINOR_AEROBIC_BENEFIT_6" | "MAINTAINING_AEROBIC_BASE_7" | "IMPROVING_AEROBIC_BASE_8" | "IMPROVING_AEROBIC_ENDURANCE_9" | "HIGHLY_IMPROVING_AEROBIC_ENDURANCE_10" | "OVERREACHING_11" | "IMPROVING_LACTATE_THRESHOLD_12" | "HIGHLY_IMPROVING_LACTATE_THRESHOLD_13" | "OVERREACHING_14" | "IMPROVING_VO2_MAX_15" | "HIGHLY_IMPROVING_VO2_MAX_16" | "OVERREACHING_17" | "NO_AEROBIC_BENEFIT_18" | "MAINTAINING_LACTATE_THRESHOLD_19" | "MAINTAINING_VO2_MAX_20" | "MAINTAINING_TEMPO_21" | "IMPACTING_TEMPO_22" | "HIGHLY_IMPACTING_TEMPO_23" | "OVERREACHING_TEMPO_24" | (string & {});
    /** Native anaerobicTrainingEffectMessage field; preserve its source meaning. */
    readonly "anaerobicTrainingEffectMessage"?: "NO_ANAEROBIC_BENEFIT_0" | "MAINTAINING_ANAEROBIC_BASE_1" | "IMPROVING_ANAEROBIC_BASE_2" | "HIGHLY_IMPROVING_ANAEROBIC_CAPACITY_AND_POWER_3" | "OVERREACHING_4" | "MINOR_FAST_FORCE_BENEFIT_5" | "MAINTAINING_FAST_FORCE_PRODUCTION_6" | "MAINTAINING_ANAEROBIC_POWER_7" | "IMPROVING_ANAEROBIC_CAPACITY_AND_POWER_8" | "MINOR_FAST_FORCE_BENEFIT_9" | "MAINTAINING_ECONOMY_AND_ANAEROBIC_BASE_10" | "IMPROVING_ECONOMY_AND_ANAEROBIC_BASE_11" | "IMPROVING_ANAEROBIC_CAPACITY_AND_SPEED_12" | "HIGHLY_IMPROVING_ANAEROBIC_CAPACITY_AND_SPEED_13" | "HIGHLY_IMPROVING_ECONOMY_AND_ANAEROBIC_BASE_14" | "MINOR_ANAEROBIC_BENEFIT_15" | "OVERREACHING_SPEED_16" | (string & {});
    /** Native double representation. Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "trainingStressScore"?: number;
    /** Native double representation. Documented units/context: percent. */
    readonly "intensityFactor"?: number;
    /** Native double representation. */
    readonly "poolLength"?: number;
    /** Native int32 representation. */
    readonly "numberOfActiveLengths"?: number | `${bigint}`;
    /** Native unitOfPoolLength field; preserve its source meaning. */
    readonly "unitOfPoolLength"?: (GarminPersonalWireUnitDTO);
    /** Native int32 representation. */
    readonly "totalNumberOfStrokes"?: number | `${bigint}`;
    /** Native double representation. */
    readonly "averageStrokes"?: number;
    /** Native double representation. */
    readonly "minimumStrokes"?: number;
    /** Native double representation. */
    readonly "averageSWOLF"?: number;
    /** Native double representation. */
    readonly "minSWOLF"?: number;
    /** Native double representation. */
    readonly "strokeDistance"?: number;
    /** Native int32 representation. */
    readonly "standingCount"?: number | `${bigint}`;
    /** Native double representation. Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "seatedTime"?: number;
    /** Native double representation. Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "standingTime"?: number;
    /** Native double representation. */
    readonly "maxSeatedPower"?: number;
    /** Native double representation. */
    readonly "maxStandingPower"?: number;
    /** Native double representation. */
    readonly "averageSeatedPower"?: number;
    /** Native double representation. */
    readonly "averageStandingPower"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "maxSeatedCadence"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "maxStandingCadence"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "averageSeatedCadence"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "averageStandingCadence"?: number;
    /** Native double representation. */
    readonly "leftPowerPhaseStart"?: number;
    /** Native double representation. */
    readonly "leftPowerPhaseEnd"?: number;
    /** Native double representation. */
    readonly "leftPowerPhaseArcLength"?: number;
    /** Native double representation. */
    readonly "leftPowerPhaseArcCenter"?: number;
    /** Native double representation. */
    readonly "leftPowerPhasePeakStart"?: number;
    /** Native double representation. */
    readonly "leftPowerPhasePeakEnd"?: number;
    /** Native double representation. */
    readonly "leftPowerPhasePeakArcLength"?: number;
    /** Native double representation. */
    readonly "leftPowerPhasePeakArcCenter"?: number;
    /** Native double representation. */
    readonly "leftPlatformCenterOffset"?: number;
    /** Native double representation. */
    readonly "rightPowerPhaseStart"?: number;
    /** Native double representation. */
    readonly "rightPowerPhaseEnd"?: number;
    /** Native double representation. */
    readonly "rightPowerPhaseArcLength"?: number;
    /** Native double representation. */
    readonly "rightPowerPhaseArcCenter"?: number;
    /** Native double representation. */
    readonly "rightPowerPhasePeakStart"?: number;
    /** Native double representation. */
    readonly "rightPowerPhasePeakEnd"?: number;
    /** Native double representation. */
    readonly "rightPowerPhasePeakArcLength"?: number;
    /** Native double representation. */
    readonly "rightPowerPhasePeakArcCenter"?: number;
    /** Native double representation. */
    readonly "rightPlatformCenterOffset"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "lactateThresholdHeartRate"?: number;
    /** Native double representation. */
    readonly "averageGforce"?: number;
    /** Native double representation. */
    readonly "maxGforce"?: number;
    /** Native double representation. */
    readonly "verticalRatio"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "lactateThresholdSpeed"?: number;
    /** Native double representation. */
    readonly "directFunctionalThresholdPower"?: number;
    /** Native double representation. */
    readonly "distancePerStroke"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "strokeCadence"?: number;
    /** Native double representation. */
    readonly "averageStrokeDistance"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "averageStrokeCadence"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "maxStrokeCadence"?: number;
    /** Native int32 representation. */
    readonly "riderPosition"?: number | `${bigint}`;
    /** Native double representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startTimeGMTDoubleValue"?: number;
    /** Native int32 representation. */
    readonly "totalExerciseReps"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "totalReps"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "totalSets"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "activeSets"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "maxLapRepCount"?: number | `${bigint}`;
    /** Native double representation. */
    readonly "maxDepth"?: number;
    /** Native double representation. */
    readonly "averageDepth"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "surfaceInterval"?: number;
    /** Native double representation. */
    readonly "startCns"?: number;
    /** Native double representation. */
    readonly "endCns"?: number;
    /** Native double representation. */
    readonly "startN2"?: number;
    /** Native double representation. */
    readonly "endN2"?: number;
    /** Native double representation. Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "bottomTime"?: number;
    /** Native double representation. Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "maxBottomTime"?: number;
    /** Native diveAlert field; preserve its source meaning. */
    readonly "diveAlert"?: string;
    /** Native double representation. */
    readonly "endLatitude"?: number;
    /** Native double representation. */
    readonly "endLongitude"?: number;
    /** Native isDecoDive field; preserve its source meaning. */
    readonly "isDecoDive"?: boolean;
    /** Native double representation. */
    readonly "floorsClimbed"?: number;
    /** Native double representation. */
    readonly "floorsDescended"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "avgVerticalSpeed"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "maxVerticalSpeed"?: number;
    /** Native int32 representation. */
    readonly "perceivedWorkoutEffort"?: number | `${bigint}`;
    /** Native double representation. */
    readonly "flow"?: number;
    /** Native double representation. */
    readonly "grit"?: number;
    /** Native int32 representation. */
    readonly "jumpCount"?: number | `${bigint}`;
    /** Native double representation. Documented units/context: kilocalorie. */
    readonly "caloriesEstimated"?: number;
    /** Native double representation. Documented units/context: kilocalorie. */
    readonly "caloriesConsumed"?: number;
    /** Native double representation. */
    readonly "waterEstimated"?: number;
    /** Native double representation. */
    readonly "waterConsumed"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "minRespirationRate"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "maxRespirationRate"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "avgRespirationRate"?: number;
    /** Native trainingEffectLabel field; preserve its source meaning. */
    readonly "trainingEffectLabel"?: string;
    /** Native double representation. */
    readonly "activityTrainingLoad"?: number;
    /** Native double representation. */
    readonly "avgFlow"?: number;
    /** Native double representation. */
    readonly "avgGrit"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "minActivityLapDuration"?: number;
    /** Native double representation. */
    readonly "startStress"?: number;
    /** Native double representation. */
    readonly "endStress"?: number;
    /** Native double representation. */
    readonly "differenceStress"?: number;
    /** Native int32 representation. */
    readonly "directWorkoutFeel"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "directWorkoutRpe"?: number | `${bigint}`;
    /** Native int32 representation. Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "directWorkoutComplianceScore"?: number | `${bigint}`;
    /** Native double representation. Documented units/context: second. */
    readonly "targetDuration"?: number;
    /** Native double representation. */
    readonly "targetDistance"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "targetAverageSpeed"?: number;
    /** Native int32 representation. Documented units/context: minute. */
    readonly "moderateIntensityMinutes"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: minute. */
    readonly "vigorousIntensityMinutes"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "steps"?: number | `${bigint}`;
    /** Native double representation. Documented minimum: 0. Documented maximum: 100. */
    readonly "avgStress"?: number;
    /** Native double representation. Documented minimum: 0. Documented maximum: 100. */
    readonly "maxStress"?: number;
    /** Native int32 representation. Documented units/context: minute. */
    readonly "recoveryHeartRate"?: number | `${bigint}`;
    /** Native double representation. */
    readonly "beginPotentialStamina"?: number;
    /** Native double representation. */
    readonly "endPotentialStamina"?: number;
    /** Native double representation. */
    readonly "minAvailableStamina"?: number;
    /** Native double representation. Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "gainSolarActivityTime"?: number;
    /** Native double representation. Documented units/context: percent. */
    readonly "avgSolarChargePercent"?: number;
    /** Native double representation. Documented units/context: percent. */
    readonly "avgEbikeAssistLevelPercent"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "avgGradeAdjustedSpeed"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "avgWheelchairCadence"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "maxWheelchairCadence"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "avgJumpRopeCadence"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "maxJumpRopeCadence"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "avgElapsedDurationVerticalSpeed"?: number;
    /** Native double representation. */
    readonly "surfaceTypeUnpavedPercentage"?: number;
    /** Native int32 representation. */
    readonly "differenceBodyBattery"?: number | `${bigint}`;
    /** Native double representation. Documented minimum: 0. */
    readonly "beginPackWeight"?: number;
    /** Native double representation. */
    readonly "impactLoad"?: number;
    /** Native double representation. */
    readonly "stepSpeedLoss"?: number;
    /** Native double representation. */
    readonly "stepSpeedLossPercent"?: number;
    /** Native int32 representation. */
    readonly "diveCount"?: number | `${bigint}`;
    /** Native double representation. Documented units/context: second. */
    readonly "longestPoolApneaInterval"?: number;
    /** Native double representation. */
    readonly "avgForce"?: number;
    /** Native double representation. */
    readonly "maxForce"?: number;
    /** Native double representation. */
    readonly "normalizedForce"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "poolApneaBreathHoldDuration"?: number;
    /** Native int32 representation. */
    readonly "avgSpo2"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "minSpo2"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "maxSpo2"?: number | `${bigint}`;
    /** Native double representation. */
    readonly "carbonOffset"?: number;
    /** Native int32 representation. Documented units/context: kilocalorie. */
    readonly "packWeightCalories"?: number | `${bigint}`;
    /** Native decoDive field; preserve its source meaning. */
    readonly "decoDive"?: boolean;
};
/** Native schema UnitDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireUnitDTO = {
    readonly [field: string]: unknown;
    /** Documented units/context: kilogram. */
    readonly "unitKey"?: string;
};
/** Native schema DiveInfoDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireDiveInfoDTO = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "weight"?: number;
    /** Documented units/context: kilogram. */
    readonly "weightUnit"?: (GarminPersonalWireUnitDTO);
    /** Native exposureSuit field; preserve its source meaning. */
    readonly "exposureSuit"?: string;
    /** Native double representation. */
    readonly "suitThickness"?: number;
    /** Native double representation. */
    readonly "visibility"?: number;
    /** Native visibilityUnit field; preserve its source meaning. */
    readonly "visibilityUnit"?: (GarminPersonalWireUnitDTO);
    /** Native surfaceCondition field; preserve its source meaning. */
    readonly "surfaceCondition"?: string;
    /** Native current field; preserve its source meaning. */
    readonly "current"?: string;
    /** Native entryType field; preserve its source meaning. */
    readonly "entryType"?: string;
    /** Native equipments field; preserve its source meaning. */
    readonly "equipments"?: string;
    /** Native buddy field; preserve its source meaning. */
    readonly "buddy"?: string;
    /** Native diveSettings field; preserve its source meaning. */
    readonly "diveSettings"?: (GarminPersonalWireDiveSettingsDTO);
    /** Native diveGases field; preserve its source meaning. */
    readonly "diveGases"?: readonly (GarminPersonalWireDiveGasDTO)[];
    /** Native int64 representation. Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "totalSurfaceTime"?: number | `${bigint}`;
};
/** Native schema DiveSettingsDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireDiveSettingsDTO = {
    readonly [field: string]: unknown;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native int32 representation. */
    readonly "model"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "gfLow"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "gfHigh"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "waterType"?: number | `${bigint}`;
    /** Native float representation. Documented units/context: kilogram. */
    readonly "waterDensity"?: number;
    /** Native int32 representation. */
    readonly "ccrLowSetpointSwitchMode"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "ccrLowSetpoint"?: number;
    /** Native float representation. */
    readonly "ccrLowSetpointDepth"?: number;
    /** Native int32 representation. */
    readonly "ccrHighSetpointSwitchMode"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "ccrHighSetpoint"?: number;
    /** Native float representation. */
    readonly "ccrHighSetpointDepth"?: number;
};
/** Native schema DiveGasDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireDiveGasDTO = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "heliumContent"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "oxygenContent"?: number | `${bigint}`;
    /** Native int32 representation. Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "gasIndex"?: number | `${bigint}`;
    /** Native double representation. */
    readonly "volume"?: number;
    /** Native volumeUnit field; preserve its source meaning. */
    readonly "volumeUnit"?: (GarminPersonalWireUnitDTO);
    /** Native tankType field; preserve its source meaning. */
    readonly "tankType"?: string;
    /** Native double representation. */
    readonly "tankStartingPressure"?: number;
    /** Native tankStartingPressureUnit field; preserve its source meaning. */
    readonly "tankStartingPressureUnit"?: (GarminPersonalWireUnitDTO);
    /** Native double representation. */
    readonly "tankEndingPressure"?: number;
    /** Native tankEndingPressureUnit field; preserve its source meaning. */
    readonly "tankEndingPressureUnit"?: (GarminPersonalWireUnitDTO);
    /** Native double representation. */
    readonly "tankSize"?: number;
    /** Native tankSizeUnit field; preserve its source meaning. */
    readonly "tankSizeUnit"?: (GarminPersonalWireUnitDTO);
    /** Native double representation. */
    readonly "sacRate"?: number;
    /** Native int32 representation. */
    readonly "gasMode"?: number | `${bigint}`;
};
/** Native schema SplitSummaryDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireSplitSummaryDTO = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startTimeLocal"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startTimeGMT"?: string;
    /** Native double representation. */
    readonly "startLatitude"?: number;
    /** Native double representation. */
    readonly "startLongitude"?: number;
    /** Native double representation. */
    readonly "distance"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "duration"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "movingDuration"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "elapsedDuration"?: number;
    /** Native double representation. */
    readonly "elevationGain"?: number;
    /** Native double representation. */
    readonly "elevationLoss"?: number;
    /** Native double representation. */
    readonly "maxElevation"?: number;
    /** Native double representation. */
    readonly "minElevation"?: number;
    /** Native double representation. */
    readonly "avgElevation"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "averageSpeed"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "averageMovingSpeed"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "maxSpeed"?: number;
    /** Native double representation. Documented units/context: kilocalorie. */
    readonly "calories"?: number;
    /** Native double representation. Documented units/context: kilocalorie. */
    readonly "bmrCalories"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "averageHR"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "maxHR"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "minHR"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "averageRunCadence"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "maxRunCadence"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "maxLapAvgRunCadence"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "averageBikeCadence"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "maxBikeCadence"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "averageSwimCadence"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "maxSwimCadence"?: number;
    /** Native double representation. */
    readonly "averageTemperature"?: number;
    /** Native double representation. */
    readonly "maxTemperature"?: number;
    /** Native double representation. */
    readonly "minTemperature"?: number;
    /** Native double representation. */
    readonly "averagePower"?: number;
    /** Native double representation. */
    readonly "maxPower"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "maxPowerTwentyMinutes"?: number;
    /** Native double representation. */
    readonly "minPower"?: number;
    /** Native double representation. */
    readonly "normalizedPower"?: number;
    /** Native double representation. */
    readonly "functionalThresholdPower"?: number;
    /** Native double representation. Documented units/context: kilocalorie. */
    readonly "totalWork"?: number;
    /** Native double representation. */
    readonly "leftBalance"?: number;
    /** Native double representation. */
    readonly "rightBalance"?: number;
    /** Native double representation. */
    readonly "leftTorqueEffectiveness"?: number;
    /** Native double representation. */
    readonly "rightTorqueEffectiveness"?: number;
    /** Native double representation. */
    readonly "leftPedalSmoothness"?: number;
    /** Native double representation. */
    readonly "rightPedalSmoothness"?: number;
    /** Native double representation. Documented units/context: millisecond. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "groundContactTime"?: number;
    /** Native double representation. */
    readonly "groundContactBalanceLeft"?: number;
    /** Native double representation. */
    readonly "strideLength"?: number;
    /** Native double representation. */
    readonly "verticalOscillation"?: number;
    /** Native double representation. */
    readonly "trainingEffect"?: number;
    /** Native double representation. */
    readonly "anaerobicTrainingEffect"?: number;
    /** Native aerobicTrainingEffectMessage field; preserve its source meaning. */
    readonly "aerobicTrainingEffectMessage"?: "MINOR_AEROBIC_BENEFIT_0" | "MAINTAINING_AEROBIC_FITNESS_1" | "IMPROVING_AEROBIC_FITNESS_2" | "HIGHLY_IMPROVING_AEROBIC_FITNESS_3" | "OVERREACHING_4" | "RECOVERY_5" | "MINOR_AEROBIC_BENEFIT_6" | "MAINTAINING_AEROBIC_BASE_7" | "IMPROVING_AEROBIC_BASE_8" | "IMPROVING_AEROBIC_ENDURANCE_9" | "HIGHLY_IMPROVING_AEROBIC_ENDURANCE_10" | "OVERREACHING_11" | "IMPROVING_LACTATE_THRESHOLD_12" | "HIGHLY_IMPROVING_LACTATE_THRESHOLD_13" | "OVERREACHING_14" | "IMPROVING_VO2_MAX_15" | "HIGHLY_IMPROVING_VO2_MAX_16" | "OVERREACHING_17" | "NO_AEROBIC_BENEFIT_18" | "MAINTAINING_LACTATE_THRESHOLD_19" | "MAINTAINING_VO2_MAX_20" | "MAINTAINING_TEMPO_21" | "IMPACTING_TEMPO_22" | "HIGHLY_IMPACTING_TEMPO_23" | "OVERREACHING_TEMPO_24" | (string & {});
    /** Native anaerobicTrainingEffectMessage field; preserve its source meaning. */
    readonly "anaerobicTrainingEffectMessage"?: "NO_ANAEROBIC_BENEFIT_0" | "MAINTAINING_ANAEROBIC_BASE_1" | "IMPROVING_ANAEROBIC_BASE_2" | "HIGHLY_IMPROVING_ANAEROBIC_CAPACITY_AND_POWER_3" | "OVERREACHING_4" | "MINOR_FAST_FORCE_BENEFIT_5" | "MAINTAINING_FAST_FORCE_PRODUCTION_6" | "MAINTAINING_ANAEROBIC_POWER_7" | "IMPROVING_ANAEROBIC_CAPACITY_AND_POWER_8" | "MINOR_FAST_FORCE_BENEFIT_9" | "MAINTAINING_ECONOMY_AND_ANAEROBIC_BASE_10" | "IMPROVING_ECONOMY_AND_ANAEROBIC_BASE_11" | "IMPROVING_ANAEROBIC_CAPACITY_AND_SPEED_12" | "HIGHLY_IMPROVING_ANAEROBIC_CAPACITY_AND_SPEED_13" | "HIGHLY_IMPROVING_ECONOMY_AND_ANAEROBIC_BASE_14" | "MINOR_ANAEROBIC_BENEFIT_15" | "OVERREACHING_SPEED_16" | (string & {});
    /** Native double representation. Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "trainingStressScore"?: number;
    /** Native double representation. Documented units/context: percent. */
    readonly "intensityFactor"?: number;
    /** Native double representation. */
    readonly "poolLength"?: number;
    /** Native int32 representation. */
    readonly "numberOfActiveLengths"?: number | `${bigint}`;
    /** Native unitOfPoolLength field; preserve its source meaning. */
    readonly "unitOfPoolLength"?: (GarminPersonalWireUnitDTO);
    /** Native int32 representation. */
    readonly "totalNumberOfStrokes"?: number | `${bigint}`;
    /** Native double representation. */
    readonly "averageStrokes"?: number;
    /** Native double representation. */
    readonly "minimumStrokes"?: number;
    /** Native double representation. */
    readonly "averageSWOLF"?: number;
    /** Native double representation. */
    readonly "minSWOLF"?: number;
    /** Native double representation. */
    readonly "strokeDistance"?: number;
    /** Native int32 representation. */
    readonly "standingCount"?: number | `${bigint}`;
    /** Native double representation. Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "seatedTime"?: number;
    /** Native double representation. Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "standingTime"?: number;
    /** Native double representation. */
    readonly "maxSeatedPower"?: number;
    /** Native double representation. */
    readonly "maxStandingPower"?: number;
    /** Native double representation. */
    readonly "averageSeatedPower"?: number;
    /** Native double representation. */
    readonly "averageStandingPower"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "maxSeatedCadence"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "maxStandingCadence"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "averageSeatedCadence"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "averageStandingCadence"?: number;
    /** Native double representation. */
    readonly "leftPowerPhaseStart"?: number;
    /** Native double representation. */
    readonly "leftPowerPhaseEnd"?: number;
    /** Native double representation. */
    readonly "leftPowerPhaseArcLength"?: number;
    /** Native double representation. */
    readonly "leftPowerPhaseArcCenter"?: number;
    /** Native double representation. */
    readonly "leftPowerPhasePeakStart"?: number;
    /** Native double representation. */
    readonly "leftPowerPhasePeakEnd"?: number;
    /** Native double representation. */
    readonly "leftPowerPhasePeakArcLength"?: number;
    /** Native double representation. */
    readonly "leftPowerPhasePeakArcCenter"?: number;
    /** Native double representation. */
    readonly "leftPlatformCenterOffset"?: number;
    /** Native double representation. */
    readonly "rightPowerPhaseStart"?: number;
    /** Native double representation. */
    readonly "rightPowerPhaseEnd"?: number;
    /** Native double representation. */
    readonly "rightPowerPhaseArcLength"?: number;
    /** Native double representation. */
    readonly "rightPowerPhaseArcCenter"?: number;
    /** Native double representation. */
    readonly "rightPowerPhasePeakStart"?: number;
    /** Native double representation. */
    readonly "rightPowerPhasePeakEnd"?: number;
    /** Native double representation. */
    readonly "rightPowerPhasePeakArcLength"?: number;
    /** Native double representation. */
    readonly "rightPowerPhasePeakArcCenter"?: number;
    /** Native double representation. */
    readonly "rightPlatformCenterOffset"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "lactateThresholdHeartRate"?: number;
    /** Native double representation. */
    readonly "averageGforce"?: number;
    /** Native double representation. */
    readonly "maxGforce"?: number;
    /** Native double representation. */
    readonly "verticalRatio"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "lactateThresholdSpeed"?: number;
    /** Native double representation. */
    readonly "directFunctionalThresholdPower"?: number;
    /** Native double representation. */
    readonly "distancePerStroke"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "strokeCadence"?: number;
    /** Native double representation. */
    readonly "averageStrokeDistance"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "averageStrokeCadence"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "maxStrokeCadence"?: number;
    /** Native int32 representation. */
    readonly "riderPosition"?: number | `${bigint}`;
    /** Native double representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startTimeGMTDoubleValue"?: number;
    /** Native int32 representation. */
    readonly "totalExerciseReps"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "totalReps"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "totalSets"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "activeSets"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "maxLapRepCount"?: number | `${bigint}`;
    /** Native double representation. */
    readonly "maxDepth"?: number;
    /** Native double representation. */
    readonly "averageDepth"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "surfaceInterval"?: number;
    /** Native double representation. */
    readonly "startCns"?: number;
    /** Native double representation. */
    readonly "endCns"?: number;
    /** Native double representation. */
    readonly "startN2"?: number;
    /** Native double representation. */
    readonly "endN2"?: number;
    /** Native double representation. Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "bottomTime"?: number;
    /** Native double representation. Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "maxBottomTime"?: number;
    /** Native diveAlert field; preserve its source meaning. */
    readonly "diveAlert"?: string;
    /** Native double representation. */
    readonly "endLatitude"?: number;
    /** Native double representation. */
    readonly "endLongitude"?: number;
    /** Native isDecoDive field; preserve its source meaning. */
    readonly "isDecoDive"?: boolean;
    /** Native double representation. */
    readonly "floorsClimbed"?: number;
    /** Native double representation. */
    readonly "floorsDescended"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "avgVerticalSpeed"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "maxVerticalSpeed"?: number;
    /** Native int32 representation. */
    readonly "perceivedWorkoutEffort"?: number | `${bigint}`;
    /** Native double representation. */
    readonly "flow"?: number;
    /** Native double representation. */
    readonly "grit"?: number;
    /** Native int32 representation. */
    readonly "jumpCount"?: number | `${bigint}`;
    /** Native double representation. Documented units/context: kilocalorie. */
    readonly "caloriesEstimated"?: number;
    /** Native double representation. Documented units/context: kilocalorie. */
    readonly "caloriesConsumed"?: number;
    /** Native double representation. */
    readonly "waterEstimated"?: number;
    /** Native double representation. */
    readonly "waterConsumed"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "minRespirationRate"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "maxRespirationRate"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "avgRespirationRate"?: number;
    /** Native trainingEffectLabel field; preserve its source meaning. */
    readonly "trainingEffectLabel"?: string;
    /** Native double representation. */
    readonly "activityTrainingLoad"?: number;
    /** Native double representation. */
    readonly "avgFlow"?: number;
    /** Native double representation. */
    readonly "avgGrit"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "minActivityLapDuration"?: number;
    /** Native double representation. */
    readonly "startStress"?: number;
    /** Native double representation. */
    readonly "endStress"?: number;
    /** Native double representation. */
    readonly "differenceStress"?: number;
    /** Native int32 representation. */
    readonly "directWorkoutFeel"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "directWorkoutRpe"?: number | `${bigint}`;
    /** Native int32 representation. Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "directWorkoutComplianceScore"?: number | `${bigint}`;
    /** Native double representation. Documented units/context: second. */
    readonly "targetDuration"?: number;
    /** Native double representation. */
    readonly "targetDistance"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "targetAverageSpeed"?: number;
    /** Native int32 representation. Documented units/context: minute. */
    readonly "moderateIntensityMinutes"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: minute. */
    readonly "vigorousIntensityMinutes"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "steps"?: number | `${bigint}`;
    /** Native double representation. Documented minimum: 0. Documented maximum: 100. */
    readonly "avgStress"?: number;
    /** Native double representation. Documented minimum: 0. Documented maximum: 100. */
    readonly "maxStress"?: number;
    /** Native int32 representation. Documented units/context: minute. */
    readonly "recoveryHeartRate"?: number | `${bigint}`;
    /** Native double representation. */
    readonly "beginPotentialStamina"?: number;
    /** Native double representation. */
    readonly "endPotentialStamina"?: number;
    /** Native double representation. */
    readonly "minAvailableStamina"?: number;
    /** Native double representation. Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "gainSolarActivityTime"?: number;
    /** Native double representation. Documented units/context: percent. */
    readonly "avgSolarChargePercent"?: number;
    /** Native double representation. Documented units/context: percent. */
    readonly "avgEbikeAssistLevelPercent"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "avgGradeAdjustedSpeed"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "avgWheelchairCadence"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "maxWheelchairCadence"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "avgJumpRopeCadence"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "maxJumpRopeCadence"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "avgElapsedDurationVerticalSpeed"?: number;
    /** Native double representation. */
    readonly "surfaceTypeUnpavedPercentage"?: number;
    /** Native int32 representation. */
    readonly "differenceBodyBattery"?: number | `${bigint}`;
    /** Native double representation. Documented minimum: 0. */
    readonly "beginPackWeight"?: number;
    /** Native double representation. */
    readonly "impactLoad"?: number;
    /** Native double representation. */
    readonly "stepSpeedLoss"?: number;
    /** Native double representation. */
    readonly "stepSpeedLossPercent"?: number;
    /** Native int32 representation. */
    readonly "diveCount"?: number | `${bigint}`;
    /** Native double representation. Documented units/context: second. */
    readonly "longestPoolApneaInterval"?: number;
    /** Native double representation. */
    readonly "avgForce"?: number;
    /** Native double representation. */
    readonly "maxForce"?: number;
    /** Native double representation. */
    readonly "normalizedForce"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "poolApneaBreathHoldDuration"?: number;
    /** Native int32 representation. */
    readonly "avgSpo2"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "minSpo2"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "maxSpo2"?: number | `${bigint}`;
    /** Native double representation. */
    readonly "carbonOffset"?: number;
    /** Native int32 representation. Documented units/context: kilocalorie. */
    readonly "packWeightCalories"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "messageIndex"?: number | `${bigint}`;
    /** Native splitType field; preserve its source meaning. */
    readonly "splitType"?: "PACE_PRO_SPLIT" | "ASCENT_SPLIT" | "DESCENT_SPLIT" | "INTERVAL_ACTIVE" | "INTERVAL_REST" | "INTERVAL_WARMUP" | "INTERVAL_COOLDOWN" | "INTERVAL_RECOVERY" | "INTERVAL_OTHER" | "CLIMB_ACTIVE" | "CLIMB_REST" | "SURF_ACTIVE" | "RUN_ACTIVE" | "RUN_REST" | "WORKOUT_ROUND" | "LIVE_EVENT_SPLIT" | "POWER_GUIDANCE_SPLIT" | "RWD_RUN" | "RWD_WALK" | "CLIMB_PRO_CYCLING_CLIMB" | "CLIMB_PRO_CYCLING_CLIMB_SECTION" | "WINDSURF_ACTIVE" | "RWD_STAND" | "TRANSITION" | "SWIM_STRAIGHTNESS" | "ROUND_ACTIVE" | "ROUND_REST" | "SKI_LIFT_SPLIT" | "SKI_RUN_SPLIT" | "OBSTACLE" | "CYCLING_GROUP_RIDE" | "DIVE" | "DIVE_SECTION" | "SURFACE_TYPE_UNPAVED" | "DYNAMIC_APNEA_DIVE" | "DYNAMIC_APNEA_STA" | "DYNAMIC_APNEA_REST" | "MARKER_MILE" | "MARKER_KILOMETER" | "MARKER_HALF_MARATHON" | "MARKER_MANUAL" | "SURFACE_TYPE_PAVED" | "TIMING_GATE" | "TIMING_RUN" | "VIRTUAL_ACTIVITY_SECTION" | "DOWNHILL_RUN" | "DOWNHILL_LIFT" | "SKI_RUN_SPLIT_SECTION" | "PROVISIONAL_END" | "TRAIL_DIFFICULTY_SECTION" | "SHOT_TIMER_SET" | "SHOT_TIMER_SHOT" | "DYNAMIC_APNEA_BREATHEUP" | "DYNAMIC_APNEA_SURFACE" | "MARKER_5K" | "PACK_WEIGHT" | "INTERVAL_WALK" | "DANCE_ACTIVE" | "DANCE_REST" | (string & {});
    /** Native int32 representation. */
    readonly "noOfSplits"?: number | `${bigint}`;
    /** Native double representation. */
    readonly "averagePowerTarget"?: number;
    /** Native int32 representation. */
    readonly "numFalls"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "numClimbSends"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "numClimbsAttempted"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "numClimbsCompleted"?: number | `${bigint}`;
    /** Native double representation. */
    readonly "maxElevationGain"?: number;
    /** Native double representation. */
    readonly "averageElevationGain"?: number;
    /** Native int32 representation. */
    readonly "maxDistance"?: number | `${bigint}`;
    /** Native double representation. */
    readonly "maxDistanceWithPrecision"?: number;
    /** Native maxGradeValue field; preserve its source meaning. */
    readonly "maxGradeValue"?: (GarminPersonalWireGradeValueDTO);
    /** Native mode field; preserve its source meaning. */
    readonly "mode"?: "ADVANCED" | "SIMPLE" | (string & {});
    /** Native int32 representation. */
    readonly "gamesWon"?: number | `${bigint}`;
    /** Native int32 representation. Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "swimStraightnessScore"?: number | `${bigint}`;
    /** Native double representation. */
    readonly "swimStraightnessExtraDistance"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "weightedMeanBestFiveMaxSpeedOverTenSeconds"?: number;
    /** Native maxPisteDifficulty field; preserve its source meaning. */
    readonly "maxPisteDifficulty"?: "GREEN" | "BLUE" | "RED" | "BLACK" | "DOUBLE_BLACK" | (string & {});
    /** Native double representation. Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "avgReactionTime"?: number;
    /** Native double representation. Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "minReactionTime"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "avgStepFrequency"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "maxStepFrequency"?: number;
    /** Native double representation. Documented units/context: percent. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "gctAirTimeRatio"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "maxAcceleration"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "avgMaxAcceleration"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "avgMaxSpeed"?: number;
    /** Native double representation. Documented units/context: millisecond. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "minStanceTime"?: number;
    /** Native double representation. Documented units/context: millisecond. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "avgStanceTime"?: number;
    /** Native double representation. Documented units/context: percent. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "avgStanceTimePercent"?: number;
    /** Native double representation. */
    readonly "avgStepLength"?: number;
    /** Native double representation. */
    readonly "maxStepLength"?: number;
    /** Native double representation. */
    readonly "avgDistanceToMaxSpeed"?: number;
    /** Native int32 representation. */
    readonly "avgPackWeight"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "maxPackWeight"?: number | `${bigint}`;
    /** Native double representation. Documented units/context: second. */
    readonly "maxDuration"?: number;
    /** Native decoDive field; preserve its source meaning. */
    readonly "decoDive"?: boolean;
};
/** Native schema GradeValueDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireGradeValueDTO = {
    readonly [field: string]: unknown;
    /** Native valueKey field; preserve its source meaning. */
    readonly "valueKey"?: string;
    /** Native scale field; preserve its source meaning. */
    readonly "scale"?: "YDS" | "UIAA" | "FRENCH" | "BRITISH_ADJECTIVAL" | "BRITISH_TECHNICAL" | "EWBANK" | "BRAZILIAN" | "SAXON" | "VERMIN" | "FONT" | "DANKYU" | "YDS_PM" | (string & {});
};
/** Native schema VideoGameInfoDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireVideoGameInfoDTO = {
    readonly [field: string]: unknown;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native type field; preserve its source meaning. */
    readonly "type"?: "GENERIC_WIN_LOSS_RESULT" | "GENERIC_PLACEMENT_RESULT" | "SANDBOX" | "MATCH_PLAY" | "BATTLE_ROYALE" | (string & {});
};
/** Native schema DeviceDisplayUnitsDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireDeviceDisplayUnitsDTO = {
    readonly [field: string]: unknown;
    /** Native distanceDisplayMeasure field; preserve its source meaning. */
    readonly "distanceDisplayMeasure"?: string;
    /** Native elevationDisplayMeasure field; preserve its source meaning. */
    readonly "elevationDisplayMeasure"?: string;
    /** Native speedDisplayMeasure field; preserve its source meaning. */
    readonly "speedDisplayMeasure"?: string;
    /** Native verticalSpeedDisplayMeasure field; preserve its source meaning. */
    readonly "verticalSpeedDisplayMeasure"?: string;
};
/** Native schema ActivityWorkoutDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireActivityWorkoutDTO = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "index"?: number | `${bigint}`;
    /** Native workoutName field; preserve its source meaning. */
    readonly "workoutName"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timeCreated"?: string;
    /** Native sport field; preserve its source meaning. */
    readonly "sport"?: string;
    /** Native manufacturer field; preserve its source meaning. */
    readonly "manufacturer"?: string;
    /** Native int32 representation. */
    readonly "multisportSet"?: number | `${bigint}`;
    /** Native steps field; preserve its source meaning. */
    readonly "steps"?: readonly (GarminPersonalWireWorkoutStepDTO)[];
    /** Provider read-only field. */
    readonly "workoutPhrase"?: string;
};
/** Native schema WorkoutStepDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireWorkoutStepDTO = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "stepIndex"?: number | `${bigint}`;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native intensity field; preserve its source meaning. */
    readonly "intensity"?: string;
    /** Native durationType field; preserve its source meaning. */
    readonly "durationType"?: string;
    /** Native double representation. Documented units/context: second, bpm. */
    readonly "durationValue"?: number;
    /** Native targetType field; preserve its source meaning. */
    readonly "targetType"?: string;
    /** Native double representation. Documented units/context: second. */
    readonly "targetValue"?: number;
    /** Native double representation. Documented units/context: second, minute, bpm. */
    readonly "targetValueLow"?: number;
    /** Native double representation. Documented units/context: bpm. */
    readonly "targetValueHigh"?: number;
    /** Native notes field; preserve its source meaning. */
    readonly "notes"?: string;
    /** Native equipmentType field; preserve its source meaning. */
    readonly "equipmentType"?: string;
    /** Native exerciseCategory field; preserve its source meaning. */
    readonly "exerciseCategory"?: string;
    /** Native exerciseName field; preserve its source meaning. */
    readonly "exerciseName"?: string;
    /** Native double representation. Documented units/context: kilogram. */
    readonly "exerciseWeightValue"?: number;
    /** Documented units/context: kilogram. */
    readonly "weightDisplayUnit"?: string;
};
/** Native schema SummarizedActivityDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireSummarizedActivityDTO = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "activityId"?: number | `${bigint}`;
    /** Native activityName field; preserve its source meaning. */
    readonly "activityName"?: string;
    /** Native description field; preserve its source meaning. */
    readonly "description"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startTimeLocal"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startTimeGMT"?: string;
    /** Native activityType field; preserve its source meaning. */
    readonly "activityType"?: (GarminPersonalWireActivityTypeDTO);
    /** Native eventType field; preserve its source meaning. */
    readonly "eventType"?: (GarminPersonalWireEventTypeDTO);
    /** Native comments field; preserve its source meaning. */
    readonly "comments"?: readonly (GarminPersonalWireActivityCommentDTO)[];
    /** Native isFavorite field; preserve its source meaning. */
    readonly "isFavorite"?: boolean;
    /** Native isPR field; preserve its source meaning. */
    readonly "isPR"?: boolean;
    /** Native isAutoCalcCalories field; preserve its source meaning. */
    readonly "isAutoCalcCalories"?: boolean;
    /** Native isParent field; preserve its source meaning. */
    readonly "isParent"?: boolean;
    /** Native int64 representation. */
    readonly "parentId"?: number | `${bigint}`;
    /** Native double representation. */
    readonly "distance"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "duration"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "elapsedDuration"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "movingDuration"?: number;
    /** Native double representation. */
    readonly "elevationGain"?: number;
    /** Native double representation. */
    readonly "elevationLoss"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "averageSpeed"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "maxSpeed"?: number;
    /** Native double representation. */
    readonly "startLatitude"?: number;
    /** Native double representation. */
    readonly "startLongitude"?: number;
    /** Native hasPolyline field; preserve its source meaning. */
    readonly "hasPolyline"?: boolean;
    /** Native hasImages field; preserve its source meaning. */
    readonly "hasImages"?: boolean;
    /** Native int64 representation. */
    readonly "ownerId"?: number | `${bigint}`;
    /** Native ownerDisplayName field; preserve its source meaning. */
    readonly "ownerDisplayName"?: string;
    /** Native ownerFullName field; preserve its source meaning. */
    readonly "ownerFullName"?: string;
    /** Native ownerProfileImageUrlSmall field; preserve its source meaning. */
    readonly "ownerProfileImageUrlSmall"?: string;
    /** Native ownerProfileImageUrlMedium field; preserve its source meaning. */
    readonly "ownerProfileImageUrlMedium"?: string;
    /** Native ownerProfileImageUrlLarge field; preserve its source meaning. */
    readonly "ownerProfileImageUrlLarge"?: string;
    /** Native double representation. Documented units/context: kilocalorie. */
    readonly "calories"?: number;
    /** Native double representation. Documented units/context: kilocalorie. */
    readonly "bmrCalories"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "averageHR"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "maxHR"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "averageRunningCadenceInStepsPerMinute"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "maxRunningCadenceInStepsPerMinute"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "maxLapAvgRunCadence"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "averageBikingCadenceInRevPerMinute"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "maxBikingCadenceInRevPerMinute"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "averageSwimCadenceInStrokesPerMinute"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "maxSwimCadenceInStrokesPerMinute"?: number;
    /** Native double representation. */
    readonly "averageSwolf"?: number;
    /** Native int64 representation. */
    readonly "activeLengths"?: number | `${bigint}`;
    /** Native int64 representation. */
    readonly "steps"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "numberOfActivityLikes"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "numberOfActivityComments"?: number | `${bigint}`;
    /** Native likedByUser field; preserve its source meaning. */
    readonly "likedByUser"?: boolean;
    /** Native commentedByUser field; preserve its source meaning. */
    readonly "commentedByUser"?: boolean;
    /** Native activityLikeDisplayNames field; preserve its source meaning. */
    readonly "activityLikeDisplayNames"?: readonly (string)[];
    /** Native activityLikeFullNames field; preserve its source meaning. */
    readonly "activityLikeFullNames"?: readonly (string)[];
    /** Native activityLikeProfileImageUrls field; preserve its source meaning. */
    readonly "activityLikeProfileImageUrls"?: readonly (string)[];
    /** Native requestorRelationship field; preserve its source meaning. */
    readonly "requestorRelationship"?: string;
    /** Native privacy field; preserve its source meaning. */
    readonly "privacy"?: (GarminPersonalWireAccessControlRuleDTO);
    /** Native double representation. */
    readonly "poolLength"?: number;
    /** Native unitOfPoolLength field; preserve its source meaning. */
    readonly "unitOfPoolLength"?: (GarminPersonalWireUnitDTO);
    /** Native hasVideo field; preserve its source meaning. */
    readonly "hasVideo"?: boolean;
    /** Native videoUrl field; preserve its source meaning. */
    readonly "videoUrl"?: string;
    /** Native int64 representation. Documented units/context: millisecond. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "beginTimestamp"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "sportTypeId"?: number | `${bigint}`;
    /** Native double representation. */
    readonly "avgPower"?: number;
    /** Native double representation. */
    readonly "maxPower"?: number;
    /** Native double representation. */
    readonly "aerobicTrainingEffect"?: number;
    /** Native double representation. */
    readonly "anaerobicTrainingEffect"?: number;
    /** Native double representation. */
    readonly "strokes"?: number;
    /** Native double representation. */
    readonly "normPower"?: number;
    /** Native double representation. */
    readonly "leftBalance"?: number;
    /** Native double representation. */
    readonly "rightBalance"?: number;
    /** Native double representation. */
    readonly "avgLeftBalance"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "max20MinPower"?: number;
    /** Native double representation. */
    readonly "avgVerticalOscillation"?: number;
    /** Native double representation. Documented units/context: millisecond. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "avgGroundContactTime"?: number;
    /** Native double representation. */
    readonly "avgStrideLength"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "avgFractionalCadence"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "maxFractionalCadence"?: number;
    /** Native double representation. Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "trainingStressScore"?: number;
    /** Native double representation. */
    readonly "intensityFactor"?: number;
    /** Native double representation. */
    readonly "vO2MaxValue"?: number;
    /** Native double representation. */
    readonly "avgVerticalRatio"?: number;
    /** Native double representation. */
    readonly "avgGroundContactBalance"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "lactateThresholdBpm"?: number;
    /** Native double representation. Documented units/context: millisecond. */
    readonly "getlactateThresholdSpeed"?: number;
    /** Native double representation. */
    readonly "maxFtp"?: number;
    /** Native double representation. */
    readonly "avgStrokeDistance"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "avgStrokeCadence"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "maxStrokeCadence"?: number;
    /** Native double representation. */
    readonly "avgStrokes"?: number;
    /** Native double representation. */
    readonly "minStrokes"?: number;
    /** Native double representation. */
    readonly "minTemperature"?: number;
    /** Native double representation. */
    readonly "maxTemperature"?: number;
    /** Native double representation. */
    readonly "minElevation"?: number;
    /** Native double representation. */
    readonly "maxElevation"?: number;
    /** Native double representation. */
    readonly "avgElevation"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "avgDoubleCadence"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "maxDoubleCadence"?: number;
    /** Native isElevationCorrected field; preserve its source meaning. */
    readonly "isElevationCorrected"?: boolean;
    /** Native summarizedExerciseSets field; preserve its source meaning. */
    readonly "summarizedExerciseSets"?: readonly (GarminPersonalWireSummarizedExerciseSet)[];
    /** Native double representation. */
    readonly "maxDepth"?: number;
    /** Native double representation. */
    readonly "avgDepth"?: number;
    /** Native double representation. Documented units/context: millisecond. */
    readonly "surfaceInterval"?: number;
    /** Native double representation. */
    readonly "startN2"?: number;
    /** Native double representation. */
    readonly "endN2"?: number;
    /** Native double representation. */
    readonly "startCns"?: number;
    /** Native double representation. */
    readonly "endCns"?: number;
    /** Native isDecoDive field; preserve its source meaning. */
    readonly "isDecoDive"?: boolean;
    /** Native summarizedDiveInfo field; preserve its source meaning. */
    readonly "summarizedDiveInfo"?: (GarminPersonalWireSummarizedDiveInfoDTO);
    /** Native int32 representation. */
    readonly "diveCount"?: number | `${bigint}`;
    /** Native activityLikeAuthors field; preserve its source meaning. */
    readonly "activityLikeAuthors"?: readonly (GarminPersonalWireUserInfoDto)[];
    /** Native double representation. Documented units/context: second. */
    readonly "avgVerticalSpeed"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "maxVerticalSpeed"?: number;
    /** Native double representation. */
    readonly "floorsClimbed"?: number;
    /** Native double representation. */
    readonly "floorsDescended"?: number;
    /** Native manufacturer field; preserve its source meaning. */
    readonly "manufacturer"?: string;
    /** Native int64 representation. */
    readonly "diveNumber"?: number | `${bigint}`;
    /** Native locationName field; preserve its source meaning. */
    readonly "locationName"?: string;
    /** Native double representation. Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "bottomTime"?: number;
    /** Native int32 representation. */
    readonly "lapCount"?: number | `${bigint}`;
    /** Native double representation. */
    readonly "endLatitude"?: number;
    /** Native double representation. */
    readonly "endLongitude"?: number;
    /** Native double representation. */
    readonly "flow"?: number;
    /** Native double representation. */
    readonly "grit"?: number;
    /** Native int32 representation. */
    readonly "jumpCount"?: number | `${bigint}`;
    /** Native double representation. Documented units/context: kilojoule. */
    readonly "caloriesEstimated"?: number;
    /** Native double representation. Documented units/context: kilojoule. */
    readonly "caloriesConsumed"?: number;
    /** Native double representation. */
    readonly "waterEstimated"?: number;
    /** Native double representation. */
    readonly "waterConsumed"?: number;
    /** Native int32 representation. Documented units/context: second. */
    readonly "maxAvgPower_1"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: second. */
    readonly "maxAvgPower_2"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: second. */
    readonly "maxAvgPower_5"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: second. */
    readonly "maxAvgPower_10"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: second. */
    readonly "maxAvgPower_20"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: second. */
    readonly "maxAvgPower_30"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: second. */
    readonly "maxAvgPower_60"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: second. */
    readonly "maxAvgPower_120"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: second. */
    readonly "maxAvgPower_300"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: second. */
    readonly "maxAvgPower_600"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: second. */
    readonly "maxAvgPower_1200"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: second. */
    readonly "maxAvgPower_1800"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: second. */
    readonly "maxAvgPower_3600"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: second. */
    readonly "maxAvgPower_7200"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: second. */
    readonly "maxAvgPower_18000"?: number | `${bigint}`;
    /** Native excludeFromPowerCurveReports field; preserve its source meaning. */
    readonly "excludeFromPowerCurveReports"?: boolean;
    /** Native int32 representation. */
    readonly "totalSets"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "activeSets"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "totalReps"?: number | `${bigint}`;
    /** Native double representation. Documented units/context: minute. */
    readonly "minRespirationRate"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "maxRespirationRate"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "avgRespirationRate"?: number;
    /** Native trainingEffectLabel field; preserve its source meaning. */
    readonly "trainingEffectLabel"?: string;
    /** Native double representation. */
    readonly "activityTrainingLoad"?: number;
    /** Native double representation. */
    readonly "avgFlow"?: number;
    /** Native double representation. */
    readonly "avgGrit"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "minActivityLapDuration"?: number;
    /** Native double representation. */
    readonly "avgStress"?: number;
    /** Native double representation. */
    readonly "startStress"?: number;
    /** Native double representation. */
    readonly "endStress"?: number;
    /** Native double representation. */
    readonly "differenceStress"?: number;
    /** Native double representation. */
    readonly "maxStress"?: number;
    /** Native aerobicTrainingEffectMessage field; preserve its source meaning. */
    readonly "aerobicTrainingEffectMessage"?: string;
    /** Native anaerobicTrainingEffectMessage field; preserve its source meaning. */
    readonly "anaerobicTrainingEffectMessage"?: string;
    /** Native splitSummaries field; preserve its source meaning. */
    readonly "splitSummaries"?: readonly (GarminPersonalWireMinimalSplitSummaryDTO)[];
    /** Native isManualActivity field; preserve its source meaning. */
    readonly "isManualActivity"?: boolean;
    /** Native int32 representation. Documented units/context: minute. */
    readonly "moderateIntensityMinutes"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: minute. */
    readonly "vigorousIntensityMinutes"?: number | `${bigint}`;
    /** Native double representation. Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "maxBottomTime"?: number;
    /** Native hasSeedFirstbeatProfile field; preserve its source meaning. */
    readonly "hasSeedFirstbeatProfile"?: boolean;
    /** Native double representation. Documented units/context: second. */
    readonly "avgGradeAdjustedSpeed"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "avgWheelchairCadence"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "maxWheelchairCadence"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "avgJumpRopeCadence"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "maxJumpRopeCadence"?: number;
    /** Native gameName field; preserve its source meaning. */
    readonly "gameName"?: string;
    /** Native int32 representation. Documented minimum: -100. Documented maximum: 100. */
    readonly "differenceBodyBattery"?: number | `${bigint}`;
    /** Native gameType field; preserve its source meaning. */
    readonly "gameType"?: "GENERIC_WIN_LOSS_RESULT" | "GENERIC_PLACEMENT_RESULT" | "SANDBOX" | "MATCH_PLAY" | "BATTLE_ROYALE" | (string & {});
    /** Native double representation. */
    readonly "beginPackWeight"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "fastestSplit_1000"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "fastestSplit_1609"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "fastestSplit_5000"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "fastestSplit_10000"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "fastestSplit_21098"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "fastestSplit_42195"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "fastestSplit_40000"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "fastestSplit_100"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "fastestSplit_400"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "fastestSplit_750"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "fastestSplit_1500"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "fastestSplit_91"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "fastestSplit_457"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "fastestSplit_914"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "fastestSplit_1508"?: number;
    /** Native double representation. */
    readonly "impactLoad"?: number;
    /** Native double representation. */
    readonly "avgStepSpeedLoss"?: number;
    /** Native double representation. */
    readonly "avgStepSpeedLossPercent"?: number;
    /** Native double representation. Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "hrTimeInZone_1"?: number;
    /** Native double representation. Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "hrTimeInZone_2"?: number;
    /** Native double representation. Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "hrTimeInZone_3"?: number;
    /** Native double representation. Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "hrTimeInZone_4"?: number;
    /** Native double representation. Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "hrTimeInZone_5"?: number;
    /** Native double representation. Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "powerTimeInZone_1"?: number;
    /** Native double representation. Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "powerTimeInZone_2"?: number;
    /** Native double representation. Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "powerTimeInZone_3"?: number;
    /** Native double representation. Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "powerTimeInZone_4"?: number;
    /** Native double representation. Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "powerTimeInZone_5"?: number;
    /** Native double representation. Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "powerTimeInZone_6"?: number;
    /** Native double representation. Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "powerTimeInZone_7"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "longestPoolApneaInterval"?: number;
    /** Native double representation. */
    readonly "avgForce"?: number;
    /** Native double representation. */
    readonly "maxForce"?: number;
    /** Native double representation. */
    readonly "normalizedForce"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "poolApneaBreathHoldDuration"?: number;
    /** Native deviceDisplayUnitsDTO field; preserve its source meaning. */
    readonly "deviceDisplayUnitsDTO"?: (GarminPersonalWireDeviceDisplayUnitsDTO);
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "endTimeGMT"?: string;
    /** Native qualifyingDive field; preserve its source meaning. */
    readonly "qualifyingDive"?: boolean;
    /** Native multiDayActivityUUIDs field; preserve its source meaning. */
    readonly "multiDayActivityUUIDs"?: readonly (string)[];
    /** Native uuid representation. */
    readonly "activityUUID"?: string;
    /** Native double representation. */
    readonly "carbonOffset"?: number;
    /** Native int32 representation. Documented units/context: kilocalorie. */
    readonly "packWeightCalories"?: number | `${bigint}`;
    /** Native double representation. Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "standingTime"?: number;
    /** Native double representation. Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "seatedTime"?: number;
    /** Native double representation. */
    readonly "maxStandingPower"?: number;
    /** Native double representation. */
    readonly "maxSeatedPower"?: number;
    /** Native double representation. */
    readonly "avgStandingPower"?: number;
    /** Native double representation. */
    readonly "avgSeatedPower"?: number;
    /** Native parent field; preserve its source meaning. */
    readonly "parent"?: boolean;
    /** Native decoDive field; preserve its source meaning. */
    readonly "decoDive"?: boolean;
    /** Native elevationCorrected field; preserve its source meaning. */
    readonly "elevationCorrected"?: boolean;
    /** Native pr field; preserve its source meaning. */
    readonly "pr"?: boolean;
    /** Native manualActivity field; preserve its source meaning. */
    readonly "manualActivity"?: boolean;
    /** Native favorite field; preserve its source meaning. */
    readonly "favorite"?: boolean;
    /** Native autoCalcCalories field; preserve its source meaning. */
    readonly "autoCalcCalories"?: boolean;
};
/** Native schema ActivityCommentDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireActivityCommentDTO = {
    readonly [field: string]: unknown;
    /** Native conversationCommentUuid field; preserve its source meaning. */
    readonly "conversationCommentUuid"?: string;
    /** Native int64 representation. */
    readonly "conversationCommentPk"?: number | `${bigint}`;
    /** Native conversationUuid field; preserve its source meaning. */
    readonly "conversationUuid"?: string;
    /** Native int64 representation. */
    readonly "activityCommentPk"?: number | `${bigint}`;
    /** Native int64 representation. */
    readonly "authorSocProfilePk"?: number | `${bigint}`;
    /** Native authorDisplayName field; preserve its source meaning. */
    readonly "authorDisplayName"?: string;
    /** Native authorFullName field; preserve its source meaning. */
    readonly "authorFullName"?: string;
    /** Native int64 representation. */
    readonly "authorUserProfilePk"?: number | `${bigint}`;
    /** Native authorImageUrl field; preserve its source meaning. */
    readonly "authorImageUrl"?: string;
    /** Native body field; preserve its source meaning. */
    readonly "body"?: string;
    /** Native int64 representation. */
    readonly "activityId"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "activityCommentLikeCount"?: number | `${bigint}`;
    /** Native requestorCanEdit field; preserve its source meaning. */
    readonly "requestorCanEdit"?: boolean;
    /** Native requestorCanDelete field; preserve its source meaning. */
    readonly "requestorCanDelete"?: boolean;
    /** Native authorPro field; preserve its source meaning. */
    readonly "authorPro"?: boolean;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "createDate"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "lastUpdatedDate"?: string;
    /** Native activityCommentLikedByUser field; preserve its source meaning. */
    readonly "activityCommentLikedByUser"?: boolean;
    /** Native activityCommentLikeDisplayNames field; preserve its source meaning. */
    readonly "activityCommentLikeDisplayNames"?: readonly (string)[];
    /** Native activityCommentLikeFullNames field; preserve its source meaning. */
    readonly "activityCommentLikeFullNames"?: readonly (string)[];
    /** Native int64 representation. */
    readonly "groupPk"?: number | `${bigint}`;
    /** Native activityCommentLikeAuthors field; preserve its source meaning. */
    readonly "activityCommentLikeAuthors"?: readonly (GarminPersonalWireUserInfoDto)[];
};
/** Native schema SummarizedExerciseSet. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireSummarizedExerciseSet = {
    readonly [field: string]: unknown;
    /** Native category field; preserve its source meaning. */
    readonly "category"?: string;
    /** Native subCategory field; preserve its source meaning. */
    readonly "subCategory"?: string;
    /** Native int32 representation. */
    readonly "reps"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "volume"?: number | `${bigint}`;
    /** Native double representation. Documented units/context: millisecond. */
    readonly "duration"?: number;
    /** Native int32 representation. */
    readonly "sets"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "maxWeight"?: number | `${bigint}`;
    /** Native double representation. */
    readonly "peakPower"?: number;
    /** Native double representation. Documented units/context: millisecond. */
    readonly "concentricMeanVelocity"?: number;
};
/** Native schema SummarizedDiveInfoDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireSummarizedDiveInfoDTO = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "weight"?: number;
    /** Native weightUnit field; preserve its source meaning. */
    readonly "weightUnit"?: (GarminPersonalWireUnitDTO);
    /** Native double representation. */
    readonly "visibility"?: number;
    /** Native visibilityUnit field; preserve its source meaning. */
    readonly "visibilityUnit"?: (GarminPersonalWireUnitDTO);
    /** Native surfaceCondition field; preserve its source meaning. */
    readonly "surfaceCondition"?: string;
    /** Native current field; preserve its source meaning. */
    readonly "current"?: string;
    /** Native int32 representation. */
    readonly "waterType"?: number | `${bigint}`;
    /** Native float representation. Documented units/context: kilogram. */
    readonly "waterDensity"?: number;
    /** Native summarizedDiveGases field; preserve its source meaning. */
    readonly "summarizedDiveGases"?: readonly (GarminPersonalWireSummarizedDiveGasDTO)[];
    /** Native int64 representation. Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "totalSurfaceTime"?: number | `${bigint}`;
};
/** Native schema SummarizedDiveGasDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireSummarizedDiveGasDTO = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "heliumContent"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "oxygenContent"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "gasIndex"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "gasMode"?: number | `${bigint}`;
};
/** Native schema MinimalSplitSummaryDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireMinimalSplitSummaryDTO = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "noOfSplits"?: number | `${bigint}`;
    /** Native maxGradeValue field; preserve its source meaning. */
    readonly "maxGradeValue"?: (GarminPersonalWireGradeValueDTO);
    /** Native double representation. */
    readonly "totalAscent"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "duration"?: number;
    /** Native splitType field; preserve its source meaning. */
    readonly "splitType"?: "PACE_PRO_SPLIT" | "ASCENT_SPLIT" | "DESCENT_SPLIT" | "INTERVAL_ACTIVE" | "INTERVAL_REST" | "INTERVAL_WARMUP" | "INTERVAL_COOLDOWN" | "INTERVAL_RECOVERY" | "INTERVAL_OTHER" | "CLIMB_ACTIVE" | "CLIMB_REST" | "SURF_ACTIVE" | "RUN_ACTIVE" | "RUN_REST" | "WORKOUT_ROUND" | "LIVE_EVENT_SPLIT" | "POWER_GUIDANCE_SPLIT" | "RWD_RUN" | "RWD_WALK" | "CLIMB_PRO_CYCLING_CLIMB" | "CLIMB_PRO_CYCLING_CLIMB_SECTION" | "WINDSURF_ACTIVE" | "RWD_STAND" | "TRANSITION" | "SWIM_STRAIGHTNESS" | "ROUND_ACTIVE" | "ROUND_REST" | "SKI_LIFT_SPLIT" | "SKI_RUN_SPLIT" | "OBSTACLE" | "CYCLING_GROUP_RIDE" | "DIVE" | "DIVE_SECTION" | "SURFACE_TYPE_UNPAVED" | "DYNAMIC_APNEA_DIVE" | "DYNAMIC_APNEA_STA" | "DYNAMIC_APNEA_REST" | "MARKER_MILE" | "MARKER_KILOMETER" | "MARKER_HALF_MARATHON" | "MARKER_MANUAL" | "SURFACE_TYPE_PAVED" | "TIMING_GATE" | "TIMING_RUN" | "VIRTUAL_ACTIVITY_SECTION" | "DOWNHILL_RUN" | "DOWNHILL_LIFT" | "SKI_RUN_SPLIT_SECTION" | "PROVISIONAL_END" | "TRAIL_DIFFICULTY_SECTION" | "SHOT_TIMER_SET" | "SHOT_TIMER_SHOT" | "DYNAMIC_APNEA_BREATHEUP" | "DYNAMIC_APNEA_SURFACE" | "MARKER_5K" | "PACK_WEIGHT" | "INTERVAL_WALK" | "DANCE_ACTIVE" | "DANCE_REST" | (string & {});
    /** Native int32 representation. */
    readonly "numClimbSends"?: number | `${bigint}`;
    /** Native double representation. */
    readonly "maxElevationGain"?: number;
    /** Native double representation. */
    readonly "averageElevationGain"?: number;
    /** Native int32 representation. */
    readonly "maxDistance"?: number | `${bigint}`;
    /** Native double representation. */
    readonly "maxDistanceWithPrecision"?: number;
    /** Native double representation. */
    readonly "distance"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "averageSpeed"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "maxSpeed"?: number;
    /** Native mode field; preserve its source meaning. */
    readonly "mode"?: "ADVANCED" | "SIMPLE" | (string & {});
    /** Native int32 representation. */
    readonly "numFalls"?: number | `${bigint}`;
    /** Native double representation. */
    readonly "avgStress"?: number;
    /** Native double representation. */
    readonly "avgStressWin"?: number;
    /** Native double representation. */
    readonly "avgStressLoss"?: number;
    /** Native double representation. */
    readonly "avgStressDraw"?: number;
    /** Native int32 representation. */
    readonly "gamesWon"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "gamesNotWon"?: number | `${bigint}`;
    /** Native double representation. */
    readonly "gamesAverageWon"?: number;
    /** Native double representation. */
    readonly "elevationLoss"?: number;
    /** Native int32 representation. */
    readonly "maxPackWeight"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "avgPackWeight"?: number | `${bigint}`;
    /** Native double representation. Documented units/context: second. */
    readonly "maxDuration"?: number;
    /** Native double representation. Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "avgReactionTime"?: number;
    /** Native double representation. Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "minReactionTime"?: number;
    /** Native double representation. */
    readonly "avgDistanceToMaxSpeed"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "avgStepFrequency"?: number;
    /** Native double representation. */
    readonly "maxStepFrequency"?: number;
    /** Native double representation. */
    readonly "avgStepLength"?: number;
    /** Native double representation. */
    readonly "verticalRatio"?: number;
    /** Native double representation. */
    readonly "verticalOscillation"?: number;
    /** Native double representation. */
    readonly "avgGroundContactBalanceLeft"?: number;
    /** Native double representation. Documented units/context: millisecond. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "avgGroundContactTime"?: number;
    /** Native double representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "avgStanceTimePercent"?: number;
};
/** Native schema HeartRateZonesDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireHeartRateZonesDTO = {
    readonly [field: string]: unknown;
    /** Native trainingMethod field; preserve its source meaning. */
    readonly "trainingMethod"?: "HR_MAX" | "LACTATE_THRESHOLD" | "HR_RESERVE" | "CUSTOM" | (string & {});
    /** Native int32 representation. */
    readonly "restingHeartRateUsed"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "lactateThresholdHeartRateUsed"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "zone1Floor"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "zone2Floor"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "zone3Floor"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "zone4Floor"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "zone5Floor"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "maxHeartRateUsed"?: number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "restingHrAutoUpdateUsed"?: boolean;
    /** Native sport field; preserve its source meaning. */
    readonly "sport"?: "DEFAULT" | "RUNNING" | "CYCLING" | "SWIMMING" | "ROWING" | (string & {});
};
/** Native schema FitnessAgeDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireFitnessAgeDTO = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "chronologicalAge"?: number | `${bigint}`;
    /** Native double representation. */
    readonly "fitnessAge"?: number;
    /** Native double representation. */
    readonly "achievableFitnessAge"?: number;
    /** Native double representation. */
    readonly "previousFitnessAge"?: number;
    /** Documented units/context: minute. */
    readonly "components"?: {
        readonly [field: string]: GarminPersonalWireFitnessAgeComponent;
    };
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "lastUpdated"?: string;
    /** Native invalidReason field; preserve its source meaning. */
    readonly "invalidReason"?: "USER_EMPTY_AGE" | "USER_UNDER_AGE" | "USER_OVER_AGE" | "USER_PREGNANT" | (string & {});
};
/** Native schema FitnessAgeComponent. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireFitnessAgeComponent = {
    readonly [field: string]: unknown;
    /** Native value field; preserve its source meaning. */
    readonly "value"?: number;
    /** Native targetValue field; preserve its source meaning. */
    readonly "targetValue"?: number;
    /** Native improvementValue field; preserve its source meaning. */
    readonly "improvementValue"?: number;
    /** Native potentialAge field; preserve its source meaning. */
    readonly "potentialAge"?: number;
    /** Native priority field; preserve its source meaning. */
    readonly "priority"?: number;
    /** Native stale field; preserve its source meaning. */
    readonly "stale"?: boolean;
    /** Native staleInputs field; preserve its source meaning. */
    readonly "staleInputs"?: readonly (string)[];
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "lastMeasurementDate"?: string;
    /** Native int32 representation. Documented units/context: minute. */
    readonly "numOfWeeksForIm"?: number | `${bigint}`;
};
/** Native schema UserGoalsRangeDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireUserGoalsRangeDTO = {
    readonly [field: string]: unknown;
    /** Native userGoals field; preserve its source meaning. */
    readonly "userGoals"?: readonly (GarminPersonalWireUserGoalDTO)[];
    /** Native userGoalRanges field; preserve its source meaning. */
    readonly "userGoalRanges"?: readonly (GarminPersonalWireUserGoalHighLowRangeDTO)[];
};
/** Native schema UserGoalDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireUserGoalDTO = {
    readonly [field: string]: unknown;
    /** Native userGoalCategory field; preserve its source meaning. */
    readonly "userGoalCategory"?: "MY_AUTO" | "LEADER_AUTO" | "MANUAL" | "GROUP" | "MYFITNESSPAL" | "PREGNANCY" | (string & {});
    /** Native userGoalType field; preserve its source meaning. */
    readonly "userGoalType"?: "WEIGHT_GRAMS" | (string & {});
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startDate"?: (GarminPersonalWireConnectDate);
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "endDate"?: (GarminPersonalWireConnectDate);
    /** Native goalName field; preserve its source meaning. */
    readonly "goalName"?: string;
    /** Native double representation. */
    readonly "goalValue"?: number;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "updateDate"?: (GarminPersonalWireConnectDate);
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "createDate"?: (GarminPersonalWireConnectTimestamp);
    /** Native trackingPeriodType field; preserve its source meaning. */
    readonly "trackingPeriodType"?: "SEVEN_DAYS" | "THIRTY_DAYS" | "ONE_MONTH" | "ANNUAL" | "DAILY" | "OPEN" | "PERIODIC" | (string & {});
};
/** Native schema ConnectDate. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireConnectDate = {
    readonly [field: string]: unknown;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: string;
    /** Native date representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "localDate"?: string;
};
/** Native schema ConnectTimestamp. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireConnectTimestamp = {
    readonly [field: string]: unknown;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: string;
    /** Native date representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "localDate"?: string;
};
/** Native schema UserGoalHighLowRangeDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireUserGoalHighLowRangeDTO = {
    readonly [field: string]: unknown;
    /** Native userGoalCategory field; preserve its source meaning. */
    readonly "userGoalCategory"?: "MY_AUTO" | "LEADER_AUTO" | "MANUAL" | "GROUP" | "MYFITNESSPAL" | "PREGNANCY" | (string & {});
    /** Native userGoalType field; preserve its source meaning. */
    readonly "userGoalType"?: "WEIGHT_GRAMS" | (string & {});
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startDate"?: (GarminPersonalWireConnectDate);
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "endDate"?: (GarminPersonalWireConnectDate);
    /** Native double representation. */
    readonly "lowWeightGoalInGrams"?: number;
    /** Native double representation. */
    readonly "highWeightGoalInGrams"?: number;
    /** Native int32 representation. */
    readonly "weekNum"?: number | `${bigint}`;
    /** Native trackingPeriodType field; preserve its source meaning. */
    readonly "trackingPeriodType"?: "SEVEN_DAYS" | "THIRTY_DAYS" | "ONE_MONTH" | "ANNUAL" | "DAILY" | "OPEN" | "PERIODIC" | (string & {});
};
/** Native schema HrvChartDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireHrvChartDTO = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "userProfilePk"?: number | `${bigint}`;
    /** Native hrvSummary field; preserve its source meaning. */
    readonly "hrvSummary"?: GarminPersonalWireHrvSummaryDTO;
    /** Native hrvReadings field; preserve its source meaning. */
    readonly "hrvReadings"?: readonly (GarminPersonalWireHrvReadingDTO)[];
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startTimestampGMT": string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "endTimestampGMT": string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startTimestampLocal": string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "endTimestampLocal": string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sleepStartTimestampGMT"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sleepEndTimestampGMT"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sleepStartTimestampLocal"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sleepEndTimestampLocal"?: string;
};
/** Native schema HrvSummaryDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireHrvSummaryDTO = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "calendarDate"?: string;
    /** Native int32 representation. */
    readonly "weeklyAvg"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "lastNightAvg"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: minute. */
    readonly "lastNight5MinHigh"?: number | `${bigint}`;
    /** Native baseline field; preserve its source meaning. */
    readonly "baseline"?: GarminPersonalWireBaselineScoreDTO;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status"?: "NONE" | "POOR" | "LOW" | "UNBALANCED" | "BALANCED" | "INVALID" | (string & {});
    /** Native feedbackPhrase field; preserve its source meaning. */
    readonly "feedbackPhrase"?: "NONE" | "ONBOARDING_1" | "ONBOARDING_2" | "HRV_POOR_1" | "HRV_POOR_2" | "HRV_POOR_3" | "HRV_POOR_4" | "HRV_POOR_5" | "HRV_POOR_6" | "HRV_POOR_7" | "HRV_POOR_8" | "HRV_LOW_1" | "HRV_LOW_2" | "HRV_LOW_3" | "HRV_LOW_4" | "HRV_LOW_5" | "HRV_LOW_6" | "HRV_LOW_7" | "HRV_UNBALANCED_1" | "HRV_UNBALANCED_2" | "HRV_UNBALANCED_3" | "HRV_UNBALANCED_4" | "HRV_UNBALANCED_5" | "HRV_UNBALANCED_6" | "HRV_UNBALANCED_7" | "HRV_UNBALANCED_8" | "HRV_UNBALANCED_9" | "HRV_UNBALANCED_10" | "HRV_UNBALANCED_11" | "HRV_UNBALANCED_12" | "HRV_BALANCED_1" | "HRV_BALANCED_2" | "HRV_BALANCED_3" | "HRV_BALANCED_4" | "HRV_BALANCED_5" | "HRV_BALANCED_6" | "HRV_BALANCED_7" | "HRV_BALANCED_8" | "INVALID" | (string & {});
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "createTimeStamp": string;
};
/** Native schema BaselineScoreDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireBaselineScoreDTO = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "lowUpper"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "balancedLow"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "balancedUpper"?: number | `${bigint}`;
    /** Native float representation. */
    readonly "markerValue"?: number;
};
/** Native schema HrvReadingDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireHrvReadingDTO = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "hrvValue"?: number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "readingTimeGMT": string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "readingTimeLocal": string;
};
/** Native schema HrvDailySummaryDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireHrvDailySummaryDTO = {
    readonly [field: string]: unknown;
    /** Native hrvSummaries field; preserve its source meaning. */
    readonly "hrvSummaries"?: readonly (GarminPersonalWireHrvSummaryDTO)[];
    /** Native int64 representation. */
    readonly "userProfilePk"?: number | `${bigint}`;
};
/** Native schema DailyNutritionSummaryDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireDailyNutritionSummaryDTO = {
    readonly [field: string]: unknown;
    /** Native dailyNutritionContent field; preserve its source meaning. */
    readonly "dailyNutritionContent"?: GarminPersonalWireThinNutritionContentDTO;
    /** Native dailyNutritionGoals field; preserve its source meaning. */
    readonly "dailyNutritionGoals"?: GarminPersonalWireNutritionGoalsDTO;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "dayEndTime"?: GarminPersonalWireLocalTime;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "dayStartTime"?: GarminPersonalWireLocalTime;
    /** Native loggedFoodsWithServingSizes field; preserve its source meaning. */
    readonly "loggedFoodsWithServingSizes"?: readonly (GarminPersonalWireFoodDTO)[];
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "mealDate": string;
    /** Native mealDetails field; preserve its source meaning. */
    readonly "mealDetails"?: readonly (GarminPersonalWireMealDetailsDTO)[];
};
/** Native schema ThinNutritionContentDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireThinNutritionContentDTO = {
    readonly [field: string]: unknown;
    /** Native int32 representation. Documented units/context: kilocalorie. May be null. Documented minimum: 0. */
    readonly "calories"?: (number | `${bigint}`) | null;
    /** Native double representation. Documented minimum: 0. */
    readonly "caloriesPercentage"?: number;
    /** Native double representation. May be null. Documented minimum: 0. */
    readonly "carbs"?: (number) | null;
    /** Native double representation. May be null. Documented minimum: 0. */
    readonly "protein"?: (number) | null;
    /** Native double representation. May be null. Documented minimum: 0. */
    readonly "fat"?: (number) | null;
};
/** Native schema NutritionGoalsDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireNutritionGoalsDTO = {
    readonly [field: string]: unknown;
    /** Native int32 representation. Documented units/context: kilogram, kilocalorie. May be null. */
    readonly "adjustedCalories"?: (number | `${bigint}`) | null;
    /** Native double representation. May be null. */
    readonly "adjustedCarbs"?: (number) | null;
    /** Native double representation. May be null. */
    readonly "adjustedFat"?: (number) | null;
    /** Native double representation. May be null. */
    readonly "adjustedProtein"?: (number) | null;
    /** Native int32 representation. Documented units/context: kilogram, kilocalorie. */
    readonly "calories": number | `${bigint}`;
    /** Native double representation. */
    readonly "carbs": number;
    /** Native double representation. */
    readonly "fat": number;
    /** Native double representation. */
    readonly "protein": number;
};
/** Native schema LocalTime. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireLocalTime = ({
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "hour"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "minute"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "nano"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "second"?: number | `${bigint}`;
}) | null;
/** Native schema FoodDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireFoodDTO = {
    readonly [field: string]: unknown;
    /** Native foodImages field; preserve its source meaning. */
    readonly "foodImages"?: readonly (GarminPersonalWireFoodImageDTO)[];
    /** Native foodMetaData field; preserve its source meaning. */
    readonly "foodMetaData": GarminPersonalWireFoodMetadataDTO;
    /** Native isFavorite field; preserve its source meaning. */
    readonly "isFavorite"?: boolean;
    /** Native nutritionContents field; preserve its source meaning. */
    readonly "nutritionContents": readonly (GarminPersonalWireNutritionContentDTO)[];
};
/** Native schema FoodImageDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireFoodImageDTO = {
    readonly [field: string]: unknown;
    /** Native imageType field; preserve its source meaning. */
    readonly "imageType"?: string;
    /** Native imageUrl field; preserve its source meaning. */
    readonly "imageUrl"?: string;
};
/** Native schema FoodMetadataDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireFoodMetadataDTO = {
    readonly [field: string]: unknown;
    /** Native brandName field; preserve its source meaning. */
    readonly "brandName"?: string;
    /** Native customFoodType field; preserve its source meaning. */
    readonly "customFoodType"?: "FOOD" | "RECIPE" | "MEAL" | (string & {});
    /** Native foodId field; preserve its source meaning. */
    readonly "foodId"?: string;
    /** Deprecated upstream; retained for compatibility. */
    readonly "foodImageUrl"?: string;
    /** Native foodName field; preserve its source meaning. */
    readonly "foodName": string;
    /** Native foodType field; preserve its source meaning. */
    readonly "foodType"?: "GENERIC" | "BRAND" | (string & {});
    /** Native imageUuid field; preserve its source meaning. */
    readonly "imageUuid"?: string;
    /** Native languageCode field; preserve its source meaning. */
    readonly "languageCode": string;
    /** Native regionCode field; preserve its source meaning. */
    readonly "regionCode": string;
    /** Native source field; preserve its source meaning. */
    readonly "source"?: "GARMIN" | "FATSECRET" | (string & {});
};
/** Native schema NutritionContentDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireNutritionContentDTO = {
    readonly [field: string]: unknown;
    /** Native double representation. May be null. Documented minimum: 0. */
    readonly "addedSugars"?: (number) | null;
    /** Native double representation. Documented units/context: milligram. May be null. Documented minimum: 0. */
    readonly "calcium"?: (number) | null;
    /** Native int32 representation. Documented units/context: kilocalorie. May be null. Documented minimum: 0. */
    readonly "calories": (number | `${bigint}`) | null;
    /** Native double representation. May be null. */
    readonly "carbs"?: (number) | null;
    /** Native double representation. Documented units/context: milligram. May be null. Documented minimum: 0. */
    readonly "cholesterol"?: (number) | null;
    /** Native double representation. May be null. */
    readonly "fat"?: (number) | null;
    /** Native double representation. May be null. Documented minimum: 0. */
    readonly "fiber"?: (number) | null;
    /** Native double representation. Documented units/context: milligram. May be null. Documented minimum: 0. */
    readonly "iron"?: (number) | null;
    /** Native double representation. May be null. Documented minimum: 0. */
    readonly "monounsaturatedFat"?: (number) | null;
    /** Native double representation. Documented minimum: 0.001. */
    readonly "numberOfUnits": number;
    /** Native double representation. May be null. Documented minimum: 0. */
    readonly "polyunsaturatedFat"?: (number) | null;
    /** Native double representation. Documented units/context: milligram. May be null. Documented minimum: 0. */
    readonly "potassium"?: (number) | null;
    /** Native double representation. May be null. */
    readonly "protein"?: (number) | null;
    /** Native double representation. May be null. Documented minimum: 0. */
    readonly "saturatedFat"?: (number) | null;
    /** May be null. */
    readonly "servingId"?: (string) | null;
    /** Native servingUnit field; preserve its source meaning. */
    readonly "servingUnit": string;
    /** Native double representation. Documented units/context: milligram. May be null. Documented minimum: 0. */
    readonly "sodium"?: (number) | null;
    /** Native double representation. May be null. Documented minimum: 0. */
    readonly "sugar"?: (number) | null;
    /** Native double representation. May be null. Documented minimum: 0. */
    readonly "transFat"?: (number) | null;
    /** May be null. */
    readonly "unitHasServing"?: (boolean) | null;
    /** Native double representation. Documented units/context: microgram. May be null. Documented minimum: 0. */
    readonly "vitaminA"?: (number) | null;
    /** Native double representation. Documented units/context: milligram. May be null. Documented minimum: 0. */
    readonly "vitaminC"?: (number) | null;
    /** Native double representation. Documented units/context: microgram. May be null. Documented minimum: 0. */
    readonly "vitaminD"?: (number) | null;
};
/** Native schema MealDetailsDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireMealDetailsDTO = {
    readonly [field: string]: unknown;
    /** Native loggedFoods field; preserve its source meaning. */
    readonly "loggedFoods"?: readonly (GarminPersonalWireLoggedFoodDTO)[];
    /** Native meal field; preserve its source meaning. */
    readonly "meal": GarminPersonalWireMealDTO;
    /** Native mealNutritionContent field; preserve its source meaning. */
    readonly "mealNutritionContent": GarminPersonalWireThinNutritionContentDTO;
    /** Native mealNutritionGoals field; preserve its source meaning. */
    readonly "mealNutritionGoals"?: GarminPersonalWireNutritionGoalsDTO;
};
/** Native schema LoggedFoodDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireLoggedFoodDTO = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "customMealId"?: number | `${bigint}`;
    /** Native foodImages field; preserve its source meaning. */
    readonly "foodImages"?: readonly (GarminPersonalWireFoodImageDTO)[];
    /** Native foodInactive field; preserve its source meaning. */
    readonly "foodInactive"?: boolean;
    /** Native foodMetaData field; preserve its source meaning. */
    readonly "foodMetaData"?: GarminPersonalWireFoodMetadataDTO;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: string;
    /** Native isFavorite field; preserve its source meaning. */
    readonly "isFavorite"?: boolean;
    /** Native logCategory field; preserve its source meaning. */
    readonly "logCategory"?: "REGULAR_LOG" | "QUICK_ADD" | "IMAGE_RECOGNITION" | "BARCODE" | "UNKNOWN" | (string & {});
    /** Native logId field; preserve its source meaning. */
    readonly "logId"?: string;
    /** Native logSource field; preserve its source meaning. */
    readonly "logSource"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "logTimestamp"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "mealDateTimeWithOffset"?: string;
    /** Native int64 representation. */
    readonly "mealId"?: number | `${bigint}`;
    /** Native time representation. Documented units/context: hour. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "mealTime"?: string;
    /** Native nutritionContent field; preserve its source meaning. */
    readonly "nutritionContent": GarminPersonalWireNutritionContentDTO;
    /** Native double representation. */
    readonly "servingQty": number;
    /** Native type field; preserve its source meaning. */
    readonly "type": "FOOD" | "RECIPE" | "MEAL" | (string & {});
};
/** Native schema MealDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireMealDTO = ({
    readonly [field: string]: unknown;
    /** Provider read-only field. */
    readonly "defaultMealName"?: string;
    /** Native int32 representation. May be null. Provider read-only field. Documented minimum: 0. */
    readonly "displayOrder"?: (number | `${bigint}`) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "endTime"?: GarminPersonalWireLocalTime;
    /** Native goals field; preserve its source meaning. */
    readonly "goals"?: GarminPersonalWireNutritionGoalsDTO;
    /** Native int64 representation. May be null. */
    readonly "mealId"?: (number | `${bigint}`) | null;
    /** Native int32 representation. Documented minimum: 1. Documented maximum: 7. */
    readonly "mealIndex"?: number | `${bigint}`;
    /** Native mealName field; preserve its source meaning. */
    readonly "mealName": string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startTime"?: GarminPersonalWireLocalTime;
    /** May be null. */
    readonly "translated"?: (boolean) | null;
}) | null;
/** Native schema MenstrualCycleSummaryDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireMenstrualCycleSummaryDTO = {
    readonly [field: string]: unknown;
    /** Native analysis field; preserve its source meaning. */
    readonly "analysis"?: (GarminPersonalWireMenstrualCycleAnalysisDTO);
    /** Native int32 representation. */
    readonly "currentPhase"?: number | `${bigint}`;
    /** Native cycleType field; preserve its source meaning. */
    readonly "cycleType"?: string;
    /** Native int32 representation. */
    readonly "dayInCycle"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "daysUntilNextPhase"?: number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "deliveryDate"?: (GarminPersonalWireConnectDate);
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "dueDate"?: (GarminPersonalWireConnectDate);
    /** Native int32 representation. */
    readonly "educationContentMod"?: number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "endDate"?: (GarminPersonalWireConnectDate);
    /** Native feedbackPhrase field; preserve its source meaning. */
    readonly "feedbackPhrase"?: string;
    /** Native int32 representation. */
    readonly "fertileWindowStart"?: number | `${bigint}`;
    /** Native isSkinTempMct field; preserve its source meaning. */
    readonly "isSkinTempMct"?: boolean;
    /** Native int32 representation. */
    readonly "lengthOfCurrentPhase"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "lengthOfFertileWindow"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "lutealPhaseStart"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "numberOfWeek"?: number | `${bigint}`;
    /** Native overlapCycleList field; preserve its source meaning. */
    readonly "overlapCycleList"?: readonly (GarminPersonalWireOverlapCycle)[];
    /** Native int32 representation. */
    readonly "periodLength"?: number | `${bigint}`;
    /** Native predictedCycle field; preserve its source meaning. */
    readonly "predictedCycle"?: boolean;
    /** Native int32 representation. */
    readonly "predictedCycleLength"?: number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "predictedOvulationDate"?: (GarminPersonalWireConnectDate);
    /** Native pregnancyCycle field; preserve its source meaning. */
    readonly "pregnancyCycle"?: boolean;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startDate"?: (GarminPersonalWireConnectDate);
};
/** Native schema MenstrualCycleAnalysisDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireMenstrualCycleAnalysisDTO = {
    readonly [field: string]: unknown;
    /** Native cycleTypeAnalysis field; preserve its source meaning. */
    readonly "cycleTypeAnalysis"?: (GarminPersonalWireCycleTypeAnalysisDTO);
    /** Native perimenopauseDetected field; preserve its source meaning. */
    readonly "perimenopauseDetected"?: boolean;
};
/** Native schema CycleTypeAnalysisDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireCycleTypeAnalysisDTO = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "cycleLengthDeviationDays"?: number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "cycleStartDate"?: GarminPersonalWireConnectDate;
    /** Native cycleType field; preserve its source meaning. */
    readonly "cycleType"?: string;
    /** Native int32 representation. */
    readonly "cycleVariability"?: number | `${bigint}`;
    /** Native cycleVariabilityClassifier field; preserve its source meaning. */
    readonly "cycleVariabilityClassifier"?: string;
    /** Native int32 representation. */
    readonly "follicularLengthDeviationDays"?: number | `${bigint}`;
    /** Native hasAmenorrhea field; preserve its source meaning. */
    readonly "hasAmenorrhea"?: boolean;
    /** Native isAtypical field; preserve its source meaning. */
    readonly "isAtypical"?: boolean;
    /** Native int32 representation. */
    readonly "lutealLengthDeviationDays"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "medianCycleLength"?: number | `${bigint}`;
    /** Native medianCycleLengthClassifier field; preserve its source meaning. */
    readonly "medianCycleLengthClassifier"?: string;
    /** Native int32 representation. */
    readonly "periodLengthDeviationDays"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "prolongedPeriods"?: number | `${bigint}`;
    /** Native prolongedPeriodsClassifier field; preserve its source meaning. */
    readonly "prolongedPeriodsClassifier"?: string;
};
/** Native schema OverlapCycle. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireOverlapCycle = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "periodLength"?: number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startDate"?: GarminPersonalWireConnectDate;
};
/** Native schema DetailedMenstrualCycleDayDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireDetailedMenstrualCycleDayDTO = {
    readonly [field: string]: unknown;
    /** Native dayLog field; preserve its source meaning. */
    readonly "dayLog"?: (GarminPersonalWireDailyMenstrualCycleLogDTO);
    /** Native daySummary field; preserve its source meaning. */
    readonly "daySummary"?: (GarminPersonalWireMenstrualCycleSummaryDTO);
    /** Native weightGoals field; preserve its source meaning. */
    readonly "weightGoals"?: (GarminPersonalWireWeightGoalRangeDTO);
};
/** Native schema DailyMenstrualCycleLogDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireDailyMenstrualCycleLogDTO = {
    readonly [field: string]: unknown;
    /** Native babyMovements field; preserve its source meaning. */
    readonly "babyMovements"?: readonly (GarminPersonalWireBabyMovementDTO)[];
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "calendarDate"?: GarminPersonalWireConnectDate;
    /** Native discharge field; preserve its source meaning. */
    readonly "discharge"?: readonly (string)[];
    /** Native flow field; preserve its source meaning. */
    readonly "flow"?: string;
    /** Native hasBabyMovement field; preserve its source meaning. */
    readonly "hasBabyMovement"?: boolean;
    /** Native hasGlucoseLog field; preserve its source meaning. */
    readonly "hasGlucoseLog"?: boolean;
    /** Native moods field; preserve its source meaning. */
    readonly "moods"?: readonly (string)[];
    /** Native notes field; preserve its source meaning. */
    readonly "notes"?: string;
    /** Native ovulationDay field; preserve its source meaning. */
    readonly "ovulationDay"?: boolean;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "reportTimestamp"?: GarminPersonalWireConnectTimestamp;
    /** Native sexDrive field; preserve its source meaning. */
    readonly "sexDrive"?: string;
    /** Native sexualActivity field; preserve its source meaning. */
    readonly "sexualActivity"?: string;
    /** Native symptoms field; preserve its source meaning. */
    readonly "symptoms"?: readonly (string)[];
    /** Native int64 representation. */
    readonly "userProfilePk"?: number | `${bigint}`;
};
/** Native schema BabyMovementDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireBabyMovementDTO = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "count"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: second. */
    readonly "duration"?: number | `${bigint}`;
    /** Native movementType field; preserve its source meaning. */
    readonly "movementType"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startTimestamp"?: GarminPersonalWireConnectTimestamp;
};
/** Native schema WeightGoalRangeDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireWeightGoalRangeDTO = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "highWeightGoalInGrams"?: number;
    /** Native double representation. */
    readonly "lowWeightGoalInGrams"?: number;
    /** Native int32 representation. */
    readonly "weekNum"?: number | `${bigint}`;
};
/** Native schema DailySleepDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireDailySleepDTO = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "id"?: number | `${bigint}`;
    /** Native int64 representation. */
    readonly "userProfilePK"?: number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "calendarDate"?: string;
    /** Native int32 representation. Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sleepTimeSeconds"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: second. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "napTimeSeconds"?: number | `${bigint}`;
    /** Native sleepWindowConfirmed field; preserve its source meaning. */
    readonly "sleepWindowConfirmed"?: boolean;
    /** Native sleepWindowConfirmationType field; preserve its source meaning. */
    readonly "sleepWindowConfirmationType"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sleepStartTimestampGMT"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sleepEndTimestampGMT"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sleepStartTimestampLocal"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sleepEndTimestampLocal"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "autoSleepStartTimestampGMT"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "autoSleepEndTimestampGMT"?: string;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "sleepQualityTypePK"?: string;
    /** Native sleepResultTypePK field; preserve its source meaning. */
    readonly "sleepResultTypePK"?: string;
    /** Native int32 representation. Documented units/context: second. */
    readonly "unmeasurableSleepSeconds"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: second. */
    readonly "deepSleepSeconds"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: second. */
    readonly "lightSleepSeconds"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: second. */
    readonly "remSleepSeconds"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: second. */
    readonly "awakeSleepSeconds"?: number | `${bigint}`;
    /** Native deviceRemCapable field; preserve its source meaning. */
    readonly "deviceRemCapable"?: boolean;
    /** Native sleepFromDevice field; preserve its source meaning. */
    readonly "sleepFromDevice"?: boolean;
    /** Native double representation. */
    readonly "averageSpO2Value"?: number;
    /** Native int32 representation. */
    readonly "lowestSpO2Value"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "highestSpO2Value"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "numberOfEventsBelowThreshold"?: number | `${bigint}`;
    /** Native double representation. */
    readonly "averageSpO2HRSleep"?: number;
    /** Native int32 representation. */
    readonly "spo2Threshold"?: number | `${bigint}`;
    /** Native double representation. */
    readonly "averageRespirationValue"?: number;
    /** Native float representation. */
    readonly "lowestRespirationValue"?: number;
    /** Native float representation. */
    readonly "highestRespirationValue"?: number;
    /** Native int32 representation. */
    readonly "awakeCount"?: number | `${bigint}`;
    /** Native double representation. */
    readonly "avgSleepStress"?: number;
    /** Native ageGroup field; preserve its source meaning. */
    readonly "ageGroup"?: "TEEN" | "YOUNG_ADULT" | "ADULT" | "SENIOR" | "UNDEFINED" | (string & {});
    /** Native double representation. */
    readonly "avgHeartRate"?: number;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "sleepScoreFeedback"?: "NONE" | "POSITIVE_HIGHLY_RECOVERING" | "POSITIVE_OPTIMAL_STRUCTURE" | "POSITIVE_LONG_AND_RECOVERING" | "POSITIVE_LONG_AND_DEEP" | "POSITIVE_LONG_AND_REFRESHING" | "POSITIVE_LONG_AND_CONTINUOUS" | "POSITIVE_LONG_AND_CALM" | "POSITIVE_RECOVERING" | "POSITIVE_DEEP" | "POSITIVE_REFRESHING" | "POSITIVE_CONTINUOUS" | "POSITIVE_CALM" | "POSITIVE_SHORT_BUT_RECOVERING" | "POSITIVE_SHORT_BUT_DEEP" | "POSITIVE_SHORT_BUT_REFRESHING" | "POSITIVE_SHORT_BUT_CONTINUOUS" | "POSITIVE_SHORT_BUT_CALM" | "NEGATIVE_LONG_BUT_NOT_RESTORATIVE" | "NEGATIVE_LONG_BUT_LIGHT" | "NEGATIVE_LONG_BUT_NOT_REFRESHING" | "NEGATIVE_LONG_BUT_DISCONTINUOUS" | "NEGATIVE_LONG_BUT_RESTLESS" | "NEGATIVE_LONG_BUT_POOR_QUALITY" | "NEGATIVE_NOT_RESTORATIVE" | "NEGATIVE_LIGHT" | "NEGATIVE_NOT_REFRESHING" | "NEGATIVE_DISCONTINUOUS" | "NEGATIVE_RESTLESS" | "NEGATIVE_POOR_STRUCTURE" | "NEGATIVE_SHORT_AND_NONRECOVERING" | "NEGATIVE_SHORT_AND_POOR_STRUCTURE" | "NEGATIVE_SHORT_AND_POOR_QUALITY" | "NEGATIVE_LONG_BUT_NOT_ENOUGH_REM" | "NEGATIVE_LONG_BUT_TOO_MUCH_REM" | "NEGATIVE_NOT_ENOUGH_REM" | "NEGATIVE_TOO_MUCH_REM" | "INVALID" | (string & {});
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "sleepScoreInsight"?: "NONE" | "POSITIVE_ACCLIMATIZATION_IN_PROGRESS" | "POSITIVE_STRESSFUL_DAY" | "POSITIVE_RESTFUL_DAY" | "POSITIVE_RESTFUL_EVENING" | "POSITIVE_EXERCISE" | "POSITIVE_DAILY_ACTIVITY" | "POSITIVE_LATE_BED_TIME" | "NEGATIVE_ACCLIMATIZATION_IN_PROGRESS" | "NEGATIVE_VERY_STRENUOUS_EXERCISE" | "NEGATIVE_LATE_STRENUOUS_EXERCISE" | "NEGATIVE_STRENUOUS_EXERCISE" | "NEGATIVE_LATE_EXERCISE" | "NEGATIVE_HIGHLY_STRESSFUL_DAY" | "NEGATIVE_STRESSFUL_DAY" | "NEGATIVE_INACTIVE_DAY" | "NEGATIVE_LATE_BED_TIME" | "INVALID" | (string & {});
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "sleepScorePersonalizedInsight"?: "NOT_AVAILABLE" | "EVENT_DAY_POS_EXCELLENT_SLEEP" | "EVENT_DAY_POS_GOOD_SLEEP" | "EVENT_DAY_POS_FAIR_SLEEP_GOOD_DURATION" | "EVENT_DAY_POS_FAIR_SLEEP_NOTGOOD_DURATION" | "EVENT_DAY_POS_POOR_SLEEP" | "EVENT_DAY_NEG_GOOD_SLEEP" | "EVENT_DAY_NEG_FAIR_SLEEP_GOOD_DURATION" | "EVENT_DAY_NEG_FAIR_SLEEP_NOTGOOD_DURATION" | "EVENT_DAY_NEG_POOR_SLEEP" | "AFTER_EVENT_DAY_POS_EXCELLENT_OR_GOOD_SLEEP" | "AFTER_EVENT_DAY_POS_FAIR_SLEEP_GOOD_DURATION" | "AFTER_EVENT_DAY_POS_FAIR_SLEEP_NOTGOOD_DURATION" | "AFTER_EVENT_DAY_POS_POOR_SLEEP" | "AFTER_EVENT_DAY_NEG_GOOD_SLEEP" | "AFTER_EVENT_DAY_NEG_FAIR_SLEEP_GOOD_DURATION" | "AFTER_EVENT_DAY_NEG_FAIR_SLEEP_NOTGOOD_DURATION" | "AFTER_EVENT_DAY_NEG_POOR_SLEEP" | "HARD_EXERCISE_POS_EXCELLENT_OR_GOOD_SLEEP_STRENUOUS_CLOSE_BED" | "HARD_EXERCISE_POS_FAIR_SLEEP_HARD_TO_STRENUOUS_CLOSE_BED" | "HARD_EXERCISE_POS_EXCELLENT_OR_GOOD_SLEEP_STRENUOUS_DURING_DAY" | "HARD_EXERCISE_POS_EXCELLENT_OR_GOOD_SLEEP_HARD_TO_STRENUOUS_DURING_DAY_OUTDOOR" | "HARD_EXERCISE_POS_FAIR_SLEEP_HARD_TO_STRENUOUS_DURING_DAY_OUTDOOR" | "HARD_EXERCISE_POS_EXCELLENT_OR_GOOD_SLEEP_HARD_CLOSE_BED" | "HARD_EXERCISE_POS_EXCELLENT_OR_GOOD_SLEEP_HARD_DURING_DAY" | "HARD_EXERCISE_POS_FAIR_SLEEP_HARD_TO_STRENUOUS_DURING_DAY" | "HARD_EXERCISE_NEG_FAIR_OR_POOR_SLEEP_STRENUOUS" | "HARD_EXERCISE_NEG_FAIR_OR_POOR_SLEEP_HARD_CLOSE_BED" | "HARD_EXERCISE_NEG_FAIR_OR_POOR_SLEEP_HARD_DURING_DAY" | "MOD_EXERCISE_POS_EXCELLENT_OR_GOOD_SLEEP_RELAX_CLOSE_BED" | "MOD_EXERCISE_POS_EXCELLENT_OR_GOOD_SLEEP_ACTIVE_DAY" | "MOD_EXERCISE_POS_EXCELLENT_OR_GOOD_SLEEP_VIGOROUS_DURING_DAY_OUTDOOR" | "MOD_EXERCISE_POS_EXCELLENT_OR_GOOD_SLEEP_MODERATE_DURING_DAY_OUTDOOR" | "MOD_EXERCISE_POS_FAIR_SLEEP_MOD_TO_VIG_DURING_DAY_OUTDOOR" | "MOD_EXERCISE_POS_EXCELLENT_OR_GOOD_SLEEP_VIGOROUS_CLOSE_BED" | "MOD_EXERCISE_POS_EXCELLENT_OR_GOOD_SLEEP_MODERATE_CLOSE_BED" | "MOD_EXERCISE_POS_FAIR_SLEEP_MOD_TO_VIG_CLOSE_BED" | "MOD_EXERCISE_POS_EXCELLENT_OR_GOOD_SLEEP_VIGOROUS_DURING_DAY" | "MOD_EXERCISE_POS_EXCELLENT_OR_GOOD_SLEEP_MODERATE_DURING_DAY" | "MOD_EXERCISE_POS_FAIR_SLEEP_MOD_TO_VIG_DURING_DAY" | "MOD_EXERCISE_NEG_FAIR_SLEEP_VIGOROUS_CLOSE_BED" | "MOD_EXERCISE_NEG_POOR_SLEEP_VIGOROUS_CLOSE_BED" | "MOD_EXERCISE_NEG_FAIR_SLEEP_MODERATE_CLOSE_BED" | "MOD_EXERCISE_NEG_POOR_SLEEP_MODERATE_CLOSE_BED" | "MOD_EXERCISE_NEG_FAIR_OR_POOR_SLEEP_INACTIVITY" | "GENERAL_POS_EXCELLENT_OR_GOOD_SLEEP" | "GENERAL_POS_FAIR_OR_POOR_SLEEP" | "GENERAL_NEG_EXCELLENT_OR_GOOD_SLEEP" | "GENERAL_NEG_FAIR_OR_POOR_SLEEP" | "ALTITUDE_POS_EXCELLENT_OR_GOOD_SLEEP" | "ALTITUDE_POS_FAIR_SLEEP" | "ALTITUDE_NEG_GOOD_OR_FAIR_SLEEP" | "ALTITUDE_NEG_FAIR_SLEEP" | "ALTITUDE_NEG_POOR_SLEEP" | "JET_LAG_POS_EXCELLENT_SLEEP" | "JET_LAG_POS_GOOD_SLEEP" | "JET_LAG_NEG_GOOD_SLEEP_POOR_RECOVERY" | "JET_LAG_NEG_GOOD_SLEEP_UNBALANCED" | "JET_LAG_NEG_GOOD_SLEEP_RESTLESS_OR_INTERRUPTED" | "JET_LAG_POS_FAIR_SLEEP_GOOD_DURATION" | "JET_LAG_POS_FAIR_OR_POOR_SLEEP_NOTGOOD_DURATION" | "JET_LAG_NEG_FAIR_OR_POOR_SLEEP_GOOD_DURATION_POOR_RECOVERY" | "JET_LAG_NEG_FAIR_OR_POOR_SLEEP_GOOD_DURATION_UNBALANCED" | "JET_LAG_NEG_FAIR_OR_POOR_SLEEP_GOOD_DURATION_RESTLESS_OR_INTERRUPTED" | "JET_LAG_NEG_FAIR_OR_POOR_SLEEP_GOOD_DURATION_POOR_QUALITY" | "JET_LAG_NEG_FAIR_OR_POOR_SLEEP_NOTGOOD_DURATION_POOR_RECOVERY" | "JET_LAG_NEG_FAIR_OR_POOR_SLEEP_NOTGOOD_DURATION_UNBALANCED" | "JET_LAG_NEG_FAIR_OR_POOR_SLEEP_NOTGOOD_DURATION_RESTLESS_OR_INTERRUPTED" | "JET_LAG_NEG_FAIR_OR_POOR_SLEEP_NOTGOOD_DURATION_POOR_QUALITY" | "NAPPING_NEG_GOOD_SLEEP_GOOD_DURATION_INTERRUPTED" | "NAPPING_NEG_GOOD_SLEEP_GOOD_DURATION_RESTLESS" | "NAPPING_NEG_FAIR_SLEEP_GOOD_DURATION_UNBALANCED" | "NAPPING_NEG_FAIR_SLEEP_GOOD_DURATION_INTERRUPTED" | "NAPPING_NEG_FAIR_SLEEP_GOOD_DURATION_RESTLESS" | "NAPPING_NEG_FAIR_SLEEP_GOOD_DURATION_POOR_QUALITY" | "NAPPING_NEG_FAIR_SLEEP_NOTGOOD_DURATION_UNBALANCED" | "NAPPING_NEG_FAIR_SLEEP_NOTGOOD_DURATION_INTERRUPTED" | "NAPPING_NEG_FAIR_SLEEP_NOTGOOD_DURATION_RESTLESS" | "NAPPING_NEG_FAIR_SLEEP_NOTGOOD_DURATION_POOR_QUALITY" | "NAPPING_POS_POOR_SLEEP_NOTGOOD_DURATION" | "NAPPING_NEG_POOR_SLEEP_UNBALANCED" | "NAPPING_NEG_POOR_SLEEP_DISTURBED" | "NAPPING_NEG_POOR_SLEEP_POOR_QUALITY" | "PREGNANCY_1TRIM_POS_GOOD_OR_WORSE_SLEEP_GOOD_DURATION" | "PREGNANCY_1TRIM_NEG_GOOD_OR_WORSE_SLEEP_POOR_RECOVERY" | "PREGNANCY_1TRIM_NEG_GOOD_OR_WORSE_SLEEP_LOW_DEEP" | "PREGNANCY_1TRIM_NEG_GOOD_OR_WORSE_SLEEP_INTERRUPTED" | "PREGNANCY_1TRIM_NEG_GOOD_OR_WORSE_SLEEP_RESTLESS" | "PREGNANCY_1TRIM_NEG_GOOD_OR_WORSE_SLEEP_GOOD_DURATION_POOR_QUALITY" | "PREGNANCY_1TRIM_NEG_GOOD_OR_WORSE_SLEEP_NOTGOOD_DURATION_POOR_QUALITY" | "PREGNANCY_2TRIM_POS_GOOD_OR_WORSE_SLEEP_GOOD_DURATION" | "PREGNANCY_2TRIM_NEG_GOOD_OR_WORSE_SLEEP_POOR_RECOVERY" | "PREGNANCY_2TRIM_NEG_GOOD_OR_WORSE_SLEEP_LOW_DEEP" | "PREGNANCY_2TRIM_NEG_GOOD_OR_WORSE_SLEEP_LOW_REM" | "PREGNANCY_2TRIM_NEG_GOOD_OR_WORSE_SLEEP_INTERRUPTED" | "PREGNANCY_2TRIM_NEG_GOOD_OR_WORSE_SLEEP_RESTLESS" | "PREGNANCY_2TRIM_NEG_GOOD_OR_WORSE_SLEEP_GOOD_DURATION_POOR_QUALITY" | "PREGNANCY_2TRIM_NEG_GOOD_OR_WORSE_SLEEP_NOTGOOD_DURATION_POOR_QUALITY" | "PREGNANCY_3TRIM_POS_GOOD_OR_WORSE_SLEEP_GOOD_DURATION" | "PREGNANCY_3TRIM_NEG_GOOD_OR_WORSE_SLEEP_POOR_RECOVERY" | "PREGNANCY_3TRIM_NEG_GOOD_OR_WORSE_SLEEP_LOW_DEEP" | "PREGNANCY_3TRIM_NEG_GOOD_OR_WORSE_SLEEP_LOW_REM" | "PREGNANCY_3TRIM_NEG_GOOD_OR_WORSE_SLEEP_INTERRUPTED" | "PREGNANCY_3TRIM_NEG_GOOD_OR_WORSE_SLEEP_RESTLESS" | "PREGNANCY_3TRIM_NEG_GOOD_OR_WORSE_SLEEP_GOOD_DURATION_POOR_QUALITY" | "PREGNANCY_3TRIM_NEG_GOOD_OR_WORSE_SLEEP_NOTGOOD_DURATION_POOR_QUALITY" | "PREGNANCY_POSTP_POS_EXCELLENT_OR_WORSE_SLEEP_GOOD_RECOVERY" | "PREGNANCY_POSTP_POS_GOOD_OR_WORSE_SLEEP_HIGH_DEEP" | "PREGNANCY_POSTP_POS_GOOD_OR_WORSE_SLEEP_HIGH_REM" | "PREGNANCY_POSTP_NEG_GOOD_OR_WORSE_SLEEP_POOR_RECOVERY" | "PREGNANCY_POSTP_NEG_GOOD_OR_WORSE_SLEEP_HIGH_INTERRUPTED" | "PREGNANCY_POSTP_NEG_GOOD_OR_WORSE_SLEEP_GOOD_DURATION_POOR_QUALITY" | "PREGNANCY_POSTP_NEG_GOOD_OR_WORSE_SLEEP_NOTGOOD_DURATION_POOR_QUALITY" | "RHYTHM_POS_EXCELLENT_SLEEP_EXCELLENT_TIMING" | "RHYTHM_POS_EXCELLENT_SLEEP_GOOD_TIMING" | "RHYTHM_POS_GOOD_SLEEP_EXCELLENT_TIMING" | "RHYTHM_POS_GOOD_SLEEP_GOOD_TIMING" | "RHYTHM_POS_FAIR_OR_POOR_SLEEP_EXCELLENT_TIMING" | "RHYTHM_POS_FAIR_OR_POOR_SLEEP_GOOD_TIMING" | "RHYTHM_NEG_GOOD_SLEEP_REALLY_LATE_TIMING" | "RHYTHM_NEG_FAIR_SLEEP_REALLY_LATE_TIMING" | "RHYTHM_NEG_FAIR_SLEEP_LATE_TIMING" | "RHYTHM_NEG_POOR_SLEEP_REALLY_LATE_TIMING" | "RHYTHM_NEG_POOR_SLEEP_LATE_TIMING" | "STRESS_POS_EXCELLENT_OR_GOOD_SLEEP_VERY_RESTFUL_DAY" | "STRESS_POS_EXCELLENT_OR_GOOD_SLEEP_RESTFUL_DAY" | "STRESS_POS_FAIR_OR_POOR_SLEEP_RESTFUL_DAY" | "STRESS_POS_EXCELLENT_OR_GOOD_SLEEP_RESTFUL_EVENING" | "STRESS_POS_FAIR_OR_POOR_SLEEP_RESTFUL_EVENING" | "STRESS_POS_EXCELLENT_OR_GOOD_SLEEP_VERY_STRESSFUL_DAY" | "STRESS_NEG_GOOD_OR_FAIR_SLEEP_VERY_STRESSFUL_DAY" | "STRESS_NEG_POOR_SLEEP_VERY_STRESSFUL_DAY" | "STRESS_NEG_FAIR_OR_POOR_SLEEP_STRESSFUL_DAY_POOR_HISTORY" | "STRESS_NEG_FAIR_OR_POOR_SLEEP_STRESSFUL_DAY_INACTIVE" | "STRESS_NEG_GOOD_OR_WORSE_SLEEP_STRESSFUL_DAY" | "STRESS_NEG_GOOD_OR_FAIR_SLEEP_STRESSFUL_EVENING" | "STRESS_NEG_POOR_SLEEP_STRESSFUL_EVENING" | "INVALID" | (string & {});
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "sleepScores"?: {
        readonly [field: string]: GarminPersonalWireSleepScoreItem;
    };
    /** Native userNote field; preserve its source meaning. */
    readonly "userNote"?: string;
    /** Native kidSleepNote field; preserve its source meaning. */
    readonly "kidSleepNote"?: string;
    /** Native int32 representation. */
    readonly "sleepVersion"?: number | `${bigint}`;
    /** Native sleepNeed field; preserve its source meaning. */
    readonly "sleepNeed"?: (GarminPersonalWireSleepNeedDTO);
    /** Native nextSleepNeed field; preserve its source meaning. */
    readonly "nextSleepNeed"?: (GarminPersonalWireSleepNeedDTO);
    /** Native dailyNapDTOS field; preserve its source meaning. */
    readonly "dailyNapDTOS"?: readonly (GarminPersonalWireDailyNapDTO)[];
    /** Native breathingDisruptionSeverity field; preserve its source meaning. */
    readonly "breathingDisruptionSeverity"?: string;
    /** Native sleepAlignment field; preserve its source meaning. */
    readonly "sleepAlignment"?: (GarminPersonalWireSleepAlignmentDto);
};
/** Native schema SleepScoreItem. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireSleepScoreItem = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "value"?: number | `${bigint}`;
    /** Native qualifierKey field; preserve its source meaning. */
    readonly "qualifierKey"?: string;
    /** Native double representation. */
    readonly "optimalStart"?: number;
    /** Native double representation. */
    readonly "optimalEnd"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "idealStartInSeconds"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "idealEndInSeconds"?: number;
};
/** Native schema SleepNeedDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireSleepNeedDTO = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "userProfilePk"?: number | `${bigint}`;
    /** Native date representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "calendarDate"?: string;
    /** Native int64 representation. */
    readonly "deviceId"?: number | `${bigint}`;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timestampGmt"?: string;
    /** Native int32 representation. */
    readonly "baseline"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "actual"?: number | `${bigint}`;
    /** Native feedback field; preserve its source meaning. */
    readonly "feedback"?: string;
    /** Native trainingFeedback field; preserve its source meaning. */
    readonly "trainingFeedback"?: string;
    /** Native sleepHistoryAdjustment field; preserve its source meaning. */
    readonly "sleepHistoryAdjustment"?: string;
    /** Native hrvAdjustment field; preserve its source meaning. */
    readonly "hrvAdjustment"?: string;
    /** Native napAdjustment field; preserve its source meaning. */
    readonly "napAdjustment"?: string;
    /** Native displayedForTheDay field; preserve its source meaning. */
    readonly "displayedForTheDay"?: boolean;
    /** Native int32 representation. Documented units/context: minute. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "recommendedBedtimeStartMins"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: minute. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "recommendedBedtimeEndMins"?: number | `${bigint}`;
    /** Native preferredActivityTracker field; preserve its source meaning. */
    readonly "preferredActivityTracker"?: boolean;
};
/** Native schema DailyNapDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireDailyNapDTO = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "userProfilePK"?: number | `${bigint}`;
    /** Native int64 representation. */
    readonly "deviceId"?: number | `${bigint}`;
    /** Native date representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "calendarDate"?: string;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "napTimeSec"?: number | `${bigint}`;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "napStartTimestampGMT"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "napEndTimestampGMT"?: string;
    /** Native napFeedback field; preserve its source meaning. */
    readonly "napFeedback"?: string;
    /** Native int32 representation. */
    readonly "napSource"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: minute. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "napStartTimeOffset"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: minute. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "napEndTimeOffset"?: number | `${bigint}`;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "createTimestampGMT"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "updateTimestampGMT"?: string;
};
/** Native schema SleepAlignmentDto. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireSleepAlignmentDto = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "userId"?: number | `${bigint}`;
    /** Native date representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "calendarDate"?: string;
    /** Native int64 representation. */
    readonly "deviceId"?: number | `${bigint}`;
    /** Native isPreferredActivityTracker field; preserve its source meaning. */
    readonly "isPreferredActivityTracker"?: boolean;
    /** Native int32 representation. Documented units/context: minute. */
    readonly "sleepNeedBaselineMins"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: minute. */
    readonly "optimalSleepWindowStartMins"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: minute. */
    readonly "optimalSleepWindowEndMins"?: number | `${bigint}`;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status"?: string;
    /** Native int32 representation. Documented units/context: minute. */
    readonly "optimalSleepWindowMidpointMins"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: minute. */
    readonly "lastSleepMidpointMins"?: number | `${bigint}`;
};
/** Native schema UserSettingsDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireUserSettingsDTO = {
    readonly [field: string]: unknown;
    /** Native displayName field; preserve its source meaning. */
    readonly "displayName"?: string;
    /** Native preferredLocale field; preserve its source meaning. */
    readonly "preferredLocale"?: string;
    /** Native measurementSystem field; preserve its source meaning. */
    readonly "measurementSystem"?: string;
    /** Native firstDayOfWeek field; preserve its source meaning. */
    readonly "firstDayOfWeek"?: (GarminPersonalWireDayOfWeekDTO);
    /** Native numberFormat field; preserve its source meaning. */
    readonly "numberFormat"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timeFormat"?: (GarminPersonalWireUnitFormatDTO);
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "dateFormat"?: (GarminPersonalWireUnitFormatDTO);
    /** Native powerFormat field; preserve its source meaning. */
    readonly "powerFormat"?: (GarminPersonalWireUnitFormatDTO);
    /** Native heartRateFormat field; preserve its source meaning. */
    readonly "heartRateFormat"?: (GarminPersonalWireUnitFormatDTO);
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timeZone"?: string;
    /** Native hydrationMeasurementUnit field; preserve its source meaning. */
    readonly "hydrationMeasurementUnit"?: string;
    /** Native hydrationContainers field; preserve its source meaning. */
    readonly "hydrationContainers"?: readonly (GarminPersonalWireHydrationContainer)[];
    /** Native glucoseMeasurementUnit field; preserve its source meaning. */
    readonly "glucoseMeasurementUnit"?: string;
    /** Native golfDistanceUnit field; preserve its source meaning. */
    readonly "golfDistanceUnit"?: string;
    /** Native golfElevationUnit field; preserve its source meaning. */
    readonly "golfElevationUnit"?: string;
    /** Native golfSpeedUnit field; preserve its source meaning. */
    readonly "golfSpeedUnit"?: string;
    /** Native wheelchairModeEnabled field; preserve its source meaning. */
    readonly "wheelchairModeEnabled"?: boolean;
    /** Native availableTrainingDays field; preserve its source meaning. */
    readonly "availableTrainingDays"?: readonly ("MONDAY" | "TUESDAY" | "WEDNESDAY" | "THURSDAY" | "FRIDAY" | "SATURDAY" | "SUNDAY" | (string & {}))[];
    /** Native preferredLongTrainingDays field; preserve its source meaning. */
    readonly "preferredLongTrainingDays"?: readonly ("MONDAY" | "TUESDAY" | "WEDNESDAY" | "THURSDAY" | "FRIDAY" | "SATURDAY" | "SUNDAY" | (string & {}))[];
};
/** Native schema DayOfWeekDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireDayOfWeekDTO = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "dayId"?: number | `${bigint}`;
    /** Native dayName field; preserve its source meaning. */
    readonly "dayName"?: string;
    /** Native int32 representation. */
    readonly "sortOrder"?: number | `${bigint}`;
    /** Native isPossibleFirstDay field; preserve its source meaning. */
    readonly "isPossibleFirstDay"?: boolean;
};
/** Native schema UnitFormatDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireUnitFormatDTO = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "formatId"?: number | `${bigint}`;
    /** Native formatKey field; preserve its source meaning. */
    readonly "formatKey"?: string;
    /** Native int32 representation. */
    readonly "minFraction"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "maxFraction"?: number | `${bigint}`;
    /** Native groupingUsed field; preserve its source meaning. */
    readonly "groupingUsed"?: boolean;
    /** Native displayFormat field; preserve its source meaning. */
    readonly "displayFormat"?: string;
};
/** Native schema HydrationContainer. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireHydrationContainer = {
    readonly [field: string]: unknown;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native int32 representation. */
    readonly "volume"?: number | `${bigint}`;
    /** Native unit field; preserve its source meaning. */
    readonly "unit"?: string;
};
/** Native schema UserDailyHydrationDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireUserDailyHydrationDTO = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "userId"?: number | `${bigint}`;
    /** Native date representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "calendarDate"?: string;
    /** Native double representation. */
    readonly "valueInML"?: number;
    /** Native double representation. */
    readonly "goalInML"?: number;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "lastEntryTimestampLocal"?: string;
    /** Native double representation. */
    readonly "sweatLossInML"?: number;
    /** Native double representation. */
    readonly "activityIntakeInML"?: number;
};
/** Native schema StepsDailyStatDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireStepsDailyStatDTO = {
    readonly [field: string]: unknown;
    /** Native date representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "calendarDate"?: string;
    /** Native int32 representation. */
    readonly "totalSteps"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "totalDistance"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "stepGoal"?: number | `${bigint}`;
};
/** Native schema MultiValueWellnessChartItemDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireMultiValueWellnessChartItemDTO = {
    readonly [field: string]: unknown;
    /** Native date representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "calendarDate"?: string;
    /** Documented units/context: second. */
    readonly "values"?: {
        readonly [field: string]: number;
    };
};
/** Native schema UserDailySummaryDto. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireUserDailySummaryDto = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "userProfileId"?: number | `${bigint}`;
    /** Native displayName field; preserve its source meaning. */
    readonly "displayName"?: string;
    /** Native double representation. */
    readonly "totalKilocalories"?: number;
    /** Native double representation. */
    readonly "activeKilocalories"?: number;
    /** Native double representation. */
    readonly "bmrKilocalories"?: number;
    /** Native double representation. */
    readonly "consumedKilocalories"?: number;
    /** Native double representation. */
    readonly "remainingKilocalories"?: number;
    /** Native int32 representation. */
    readonly "totalSteps"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "netCalorieGoal"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "totalDistanceMeters"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "wellnessDistanceMeters"?: number | `${bigint}`;
    /** Native int64 representation. */
    readonly "userDailySummaryId"?: number | `${bigint}`;
    /** Native date representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "calendarDate"?: string;
    /** Native uuid field; preserve its source meaning. */
    readonly "uuid"?: string;
    /** Native int32 representation. */
    readonly "dailyStepGoal"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "dailyPushesGoal"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "totalPushDistance"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "totalPushes"?: number | `${bigint}`;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "wellnessStartTimeGmt"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "wellnessStartTimeLocal"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "wellnessEndTimeGmt"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "wellnessEndTimeLocal"?: string;
    /** Native int64 representation. Documented units/context: millisecond. */
    readonly "durationInMilliseconds"?: number | `${bigint}`;
    /** Native wellnessDescription field; preserve its source meaning. */
    readonly "wellnessDescription"?: string;
    /** Native int32 representation. Documented units/context: second. */
    readonly "highlyActiveSeconds"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: second. */
    readonly "activeSeconds"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: second. */
    readonly "sedentarySeconds"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: second. */
    readonly "sleepingSeconds"?: number | `${bigint}`;
    /** Native includesWellnessData field; preserve its source meaning. */
    readonly "includesWellnessData"?: boolean;
    /** Native includesActivityData field; preserve its source meaning. */
    readonly "includesActivityData"?: boolean;
    /** Native includesCalorieConsumedData field; preserve its source meaning. */
    readonly "includesCalorieConsumedData"?: boolean;
    /** Native int32 representation. Documented units/context: minute. */
    readonly "moderateIntensityMinutes"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: minute. */
    readonly "vigorousIntensityMinutes"?: number | `${bigint}`;
    /** Native double representation. */
    readonly "floorsAscendedInMeters"?: number;
    /** Native double representation. */
    readonly "floorsDescendedInMeters"?: number;
    /** Native double representation. */
    readonly "floorsAscended"?: number;
    /** Native double representation. */
    readonly "floorsDescended"?: number;
    /** Native int32 representation. Documented units/context: minute. */
    readonly "intensityMinutesGoal"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "userFloorsAscendedGoal"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "minHeartRate"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "maxHeartRate"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "restingHeartRate"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "lastSevenDaysAvgRestingHeartRate"?: number | `${bigint}`;
    /** Native source field; preserve its source meaning. */
    readonly "source"?: "GARMIN" | "FITBIT" | (string & {});
    /** Native int32 representation. */
    readonly "averageStressLevel"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "maxStressLevel"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: second. */
    readonly "stressDuration"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: second. */
    readonly "restStressDuration"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: second. */
    readonly "activityStressDuration"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: second. */
    readonly "uncategorizedStressDuration"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: second. */
    readonly "totalStressDuration"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: second. */
    readonly "lowStressDuration"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: second. */
    readonly "mediumStressDuration"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: second. */
    readonly "highStressDuration"?: number | `${bigint}`;
    /** Native double representation. */
    readonly "stressPercentage"?: number;
    /** Native double representation. */
    readonly "restStressPercentage"?: number;
    /** Native double representation. */
    readonly "activityStressPercentage"?: number;
    /** Native double representation. */
    readonly "uncategorizedStressPercentage"?: number;
    /** Native double representation. */
    readonly "lowStressPercentage"?: number;
    /** Native double representation. */
    readonly "mediumStressPercentage"?: number;
    /** Native double representation. */
    readonly "highStressPercentage"?: number;
    /** Native stressQualifier field; preserve its source meaning. */
    readonly "stressQualifier"?: "CALM" | "BALANCED" | "STRESSFUL" | "VERY_STRESSFUL" | "CALM_AWAKE" | "BALANCED_AWAKE" | "STRESSFUL_AWAKE" | "VERY_STRESSFUL_AWAKE" | "UNKNOWN" | (string & {});
    /** Native int32 representation. Documented units/context: second. */
    readonly "measurableAwakeDuration"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: second. */
    readonly "measurableAsleepDuration"?: number | `${bigint}`;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "lastSyncTimestampGMT"?: string;
    /** Native int32 representation. Documented units/context: minute. */
    readonly "minAvgHeartRate"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: minute. */
    readonly "maxAvgHeartRate"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "bodyBatteryChargedValue"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "bodyBatteryDrainedValue"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "bodyBatteryHighestValue"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "bodyBatteryLowestValue"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "bodyBatteryMostRecentValue"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "bodyBatteryDuringSleep"?: number | `${bigint}`;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "bodyBatteryAtWakeTime"?: number | `${bigint}`;
    /** Native double representation. */
    readonly "bodyBatteryVersion"?: number;
    /** Native int32 representation. */
    readonly "abnormalHeartRateAlertsCount"?: number | `${bigint}`;
    /** Native double representation. */
    readonly "averageSpo2"?: number;
    /** Native int32 representation. */
    readonly "lowestSpo2"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "latestSpo2"?: number | `${bigint}`;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "latestSpo2ReadingTimeGmt"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "latestSpo2ReadingTimeLocal"?: string;
    /** Native double representation. */
    readonly "averageMonitoringEnvironmentAltitude"?: number;
    /** Native bodyBatteryDynamicFeedbackEvent field; preserve its source meaning. */
    readonly "bodyBatteryDynamicFeedbackEvent"?: (GarminPersonalWireBodyBatteryDynamicFeedbackEventDTO);
    /** Native endOfDayBodyBatteryDynamicFeedbackEvent field; preserve its source meaning. */
    readonly "endOfDayBodyBatteryDynamicFeedbackEvent"?: (GarminPersonalWireBodyBatteryDynamicFeedbackEventDTO);
    /** Native bodyBatteryActivityEventList field; preserve its source meaning. */
    readonly "bodyBatteryActivityEventList"?: readonly (GarminPersonalWireBodyBatteryActivityEventDTO)[];
    /** Native isJetLagDay field; preserve its source meaning. */
    readonly "isJetLagDay"?: boolean;
    /** Native jetLagTripName field; preserve its source meaning. */
    readonly "jetLagTripName"?: string;
    /** Native double representation. */
    readonly "hydrationValueInML"?: number;
    /** Native double representation. */
    readonly "hydrationGoalInML"?: number;
    /** Native double representation. */
    readonly "avgWakingRespirationValue"?: number;
    /** Native double representation. */
    readonly "highestRespirationValue"?: number;
    /** Native double representation. */
    readonly "lowestRespirationValue"?: number;
    /** Native double representation. */
    readonly "latestRespirationValue"?: number;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "latestRespirationTimeGMT"?: string;
    /** Native int32 representation. */
    readonly "respirationAlgorithmVersion"?: number | `${bigint}`;
};
/** Native schema BodyBatteryDynamicFeedbackEventDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireBodyBatteryDynamicFeedbackEventDTO = {
    readonly [field: string]: unknown;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "eventTimestampGmt"?: string;
    /** Native bodyBatteryLevel field; preserve its source meaning. */
    readonly "bodyBatteryLevel"?: string;
    /** Native feedbackShortType field; preserve its source meaning. */
    readonly "feedbackShortType"?: string;
    /** Native feedbackLongType field; preserve its source meaning. */
    readonly "feedbackLongType"?: string;
};
/** Native schema BodyBatteryActivityEventDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireBodyBatteryActivityEventDTO = {
    readonly [field: string]: unknown;
    /** Native eventType field; preserve its source meaning. */
    readonly "eventType"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "eventStartTimeGmt"?: string;
    /** Native int32 representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timezoneOffset"?: number | `${bigint}`;
    /** Native int64 representation. */
    readonly "durationInMilliseconds"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "bodyBatteryImpact"?: number | `${bigint}`;
    /** Native feedbackType field; preserve its source meaning. */
    readonly "feedbackType"?: string;
    /** Native shortFeedback field; preserve its source meaning. */
    readonly "shortFeedback"?: string;
};
/** Native schema ApiDocumentListUserDailySummaryV2DTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireApiDocumentListUserDailySummaryV2DTO = {
    readonly [field: string]: unknown;
    /** Native data field; preserve its source meaning. */
    readonly "data"?: readonly (GarminPersonalWireUserDailySummaryV2DTO)[];
};
/** Native schema UserDailySummaryV2DTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireUserDailySummaryV2DTO = {
    readonly [field: string]: unknown;
    /** Native uuid representation. */
    readonly "uuid"?: string;
    /** Native int64 representation. */
    readonly "userProfilePk"?: number | `${bigint}`;
    /** Native date representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "calendarDate"?: string;
    /** Native source field; preserve its source meaning. */
    readonly "source"?: "garmin" | "fitbit" | (string & {});
    /** Native includesWellnessData field; preserve its source meaning. */
    readonly "includesWellnessData"?: boolean;
    /** Native includesActivityData field; preserve its source meaning. */
    readonly "includesActivityData"?: boolean;
    /** Native wellnessChronology field; preserve its source meaning. */
    readonly "wellnessChronology"?: GarminPersonalWireWellnessChronologyV2DTO;
    /** Native movement field; preserve its source meaning. */
    readonly "movement"?: GarminPersonalWireMovementV2DTO;
    /** Native calories field; preserve its source meaning. */
    readonly "calories"?: GarminPersonalWireCaloriesV2DTO;
    /** Native heartRate field; preserve its source meaning. */
    readonly "heartRate"?: GarminPersonalWireHeartRateV2DTO;
    /** Native intensityMinutes field; preserve its source meaning. */
    readonly "intensityMinutes"?: GarminPersonalWireIntensityMinutesV2DTO;
    /** Native stress field; preserve its source meaning. */
    readonly "stress"?: GarminPersonalWireStressV2DTO;
    /** Native bodyBattery field; preserve its source meaning. */
    readonly "bodyBattery"?: GarminPersonalWireBodyBatteryV2DTO;
    /** Native hydration field; preserve its source meaning. */
    readonly "hydration"?: GarminPersonalWireHydrationV2DTO;
    /** Native respiration field; preserve its source meaning. */
    readonly "respiration"?: GarminPersonalWireRespirationV2DTO;
    /** Native pulseOx field; preserve its source meaning. */
    readonly "pulseOx"?: GarminPersonalWirePulseOxV2DTO;
    /** Native jetLag field; preserve its source meaning. */
    readonly "jetLag"?: GarminPersonalWireJetLagV2DTO;
};
/** Native schema WellnessChronologyV2DTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireWellnessChronologyV2DTO = {
    readonly [field: string]: unknown;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startTimestampGmt"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startTimestampLocal"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "endTimestampGmt"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "endTimestampLocal"?: string;
    /** Native int32 representation. */
    readonly "totalDurationInMillis"?: number | `${bigint}`;
};
/** Native schema MovementV2DTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireMovementV2DTO = {
    readonly [field: string]: unknown;
    /** Native steps field; preserve its source meaning. */
    readonly "steps"?: GarminPersonalWireMovementValueV2DTO;
    /** Native pushes field; preserve its source meaning. */
    readonly "pushes"?: GarminPersonalWireMovementValueV2DTO;
    /** Native floorsAscended field; preserve its source meaning. */
    readonly "floorsAscended"?: GarminPersonalWireMovementValueV2DTO;
    /** Native floorsDescended field; preserve its source meaning. */
    readonly "floorsDescended"?: GarminPersonalWireMovementValueV2DTO;
};
/** Native schema MovementValueV2DTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireMovementValueV2DTO = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "goal"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "value"?: number | `${bigint}`;
    /** Native double representation. */
    readonly "distanceInMeters"?: number;
};
/** Native schema CaloriesV2DTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireCaloriesV2DTO = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "burnedResting"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "burnedActive"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "burnedTotal"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "consumedGoal"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "consumedValue"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "consumedRemaining"?: number | `${bigint}`;
};
/** Native schema HeartRateV2DTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireHeartRateV2DTO = {
    readonly [field: string]: unknown;
    /** Native int32 representation. Documented units/context: minute. */
    readonly "minValue"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: minute. */
    readonly "maxValue"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "restingValue"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "alertCount"?: number | `${bigint}`;
};
/** Native schema IntensityMinutesV2DTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireIntensityMinutesV2DTO = {
    readonly [field: string]: unknown;
    /** Native int32 representation. Documented units/context: minute. */
    readonly "goal"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: minute. */
    readonly "moderate"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: minute. */
    readonly "vigorous"?: number | `${bigint}`;
};
/** Native schema StressV2DTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireStressV2DTO = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "avgLevel"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "maxLevel"?: number | `${bigint}`;
    /** Native double representation. */
    readonly "restProportion"?: number;
    /** Native double representation. */
    readonly "activityProportion"?: number;
    /** Native double representation. */
    readonly "uncategorizedProportion"?: number;
    /** Native double representation. */
    readonly "lowStressProportion"?: number;
    /** Native double representation. */
    readonly "mediumStressProportion"?: number;
    /** Native double representation. */
    readonly "highStressProportion"?: number;
    /** Native qualifier field; preserve its source meaning. */
    readonly "qualifier"?: "calm" | "balanced" | "stressful" | "very_stressful" | "calm_awake" | "balanced_awake" | "stressful_awake" | "very_stressful_awake" | "unknown" | (string & {});
    /** Native int32 representation. */
    readonly "totalDurationInMillis"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "restDurationInMillis"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "activityDurationInMillis"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "uncategorizedDurationInMillis"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "lowStressDurationInMillis"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "mediumStressDurationInMillis"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "highStressDurationInMillis"?: number | `${bigint}`;
};
/** Native schema BodyBatteryV2DTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireBodyBatteryV2DTO = {
    readonly [field: string]: unknown;
    /** Native int32 representation. Documented minimum: 5. Documented maximum: 100. */
    readonly "minValue"?: number | `${bigint}`;
    /** Native int32 representation. Documented minimum: 5. Documented maximum: 100. */
    readonly "maxValue"?: number | `${bigint}`;
    /** Native int32 representation. Documented minimum: 5. Documented maximum: 100. */
    readonly "chargedValue"?: number | `${bigint}`;
    /** Native int32 representation. Documented minimum: 5. Documented maximum: 100. */
    readonly "drainedValue"?: number | `${bigint}`;
    /** Native int32 representation. Documented minimum: 5. Documented maximum: 100. */
    readonly "latestValue"?: number | `${bigint}`;
    /** Native int32 representation. Documented minimum: 5. Documented maximum: 100. */
    readonly "endOfDayValue"?: number | `${bigint}`;
    /** Native featureVersion field; preserve its source meaning. */
    readonly "featureVersion"?: string;
    /** Native dynamicFeedbackEvent field; preserve its source meaning. */
    readonly "dynamicFeedbackEvent"?: GarminPersonalWireBodyBatteryDynamicFeedbackEventDTO;
    /** Native endOfDayDynamicFeedbackEvent field; preserve its source meaning. */
    readonly "endOfDayDynamicFeedbackEvent"?: GarminPersonalWireBodyBatteryDynamicFeedbackEventDTO;
    /** Native activityEvents field; preserve its source meaning. */
    readonly "activityEvents"?: readonly (GarminPersonalWireBodyBatteryActivityEventV2DTO)[];
};
/** Native schema BodyBatteryActivityEventV2DTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireBodyBatteryActivityEventV2DTO = {
    readonly [field: string]: unknown;
    /** Native eventType field; preserve its source meaning. */
    readonly "eventType"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "eventStartTimeGmt"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "eventStartTimeLocal"?: string;
    /** Native int32 representation. */
    readonly "bodyBatteryImpact"?: number | `${bigint}`;
    /** Native feedbackType field; preserve its source meaning. */
    readonly "feedbackType"?: string;
    /** Native shortFeedback field; preserve its source meaning. */
    readonly "shortFeedback"?: string;
    /** Native int64 representation. */
    readonly "deviceId"?: number | `${bigint}`;
    /** Native activityName field; preserve its source meaning. */
    readonly "activityName"?: string;
    /** Native activityType field; preserve its source meaning. */
    readonly "activityType"?: string;
    /** Native int64 representation. */
    readonly "activityId"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "durationInMillis"?: number | `${bigint}`;
};
/** Native schema HydrationV2DTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireHydrationV2DTO = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "goalInMl"?: number | `${bigint}`;
    /** Native double representation. */
    readonly "goalInFractionalMl"?: number;
    /** Native double representation. */
    readonly "consumedInFractionalMl"?: number;
};
/** Native schema RespirationV2DTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireRespirationV2DTO = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "avgValue"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "maxValue"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "minValue"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "latestValue"?: number | `${bigint}`;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "latestTimestampGmt"?: string;
    /** Native int32 representation. */
    readonly "algorithmVersion"?: number | `${bigint}`;
};
/** Native schema PulseOxV2DTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWirePulseOxV2DTO = {
    readonly [field: string]: unknown;
    /** Native int32 representation. Documented minimum: 0. Documented maximum: 100. */
    readonly "avgValue"?: number | `${bigint}`;
    /** Native int32 representation. Documented minimum: 0. Documented maximum: 100. */
    readonly "minValue"?: number | `${bigint}`;
    /** Native int32 representation. Documented minimum: 0. Documented maximum: 100. */
    readonly "latestValue"?: number | `${bigint}`;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "latestTimestampGmt"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "latestTimestampLocal"?: string;
    /** Native double representation. */
    readonly "avgAltitudeInMeters"?: number;
};
/** Native schema JetLagV2DTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireJetLagV2DTO = {
    readonly [field: string]: unknown;
    /** Native tripName field; preserve its source meaning. */
    readonly "tripName"?: string;
};
/** Native schema DateWeightDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireDateWeightDTO = {
    readonly [field: string]: unknown;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "calendarDate"?: string;
    /** Native double representation. Documented units/context: kilogram. */
    readonly "weight"?: number;
    /** Native double representation. */
    readonly "bmi"?: number;
    /** Native double representation. */
    readonly "bodyFat"?: number;
    /** Native double representation. */
    readonly "bodyWater"?: number;
    /** Native int32 representation. */
    readonly "boneMass"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "muscleMass"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "physiqueRating"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "visceralFat"?: number | `${bigint}`;
    /** Native double representation. */
    readonly "metabolicAge"?: number;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timestampGMT"?: string;
    /** Native double representation. */
    readonly "weightDelta"?: number;
};
/** Native schema WeightRangeDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireWeightRangeDTO = {
    readonly [field: string]: unknown;
    /** Native dailyWeightSummaries field; preserve its source meaning. */
    readonly "dailyWeightSummaries"?: readonly (GarminPersonalWireDailyWeightSummary)[];
    /** Native totalAverage field; preserve its source meaning. */
    readonly "totalAverage"?: (GarminPersonalWireWeightAverageDTO);
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "previousDateWeight"?: (GarminPersonalWireDateWeightDTO);
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "nextDateWeight"?: (GarminPersonalWireDateWeightDTO);
};
/** Native schema DailyWeightSummary. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireDailyWeightSummary = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "summaryDate"?: string;
    /** Native int32 representation. */
    readonly "numOfWeightEntries"?: number | `${bigint}`;
    /** Native double representation. */
    readonly "minWeight"?: number;
    /** Native double representation. */
    readonly "maxWeight"?: number;
    /** Native latestWeight field; preserve its source meaning. */
    readonly "latestWeight"?: (GarminPersonalWireDateWeightDTO);
    /** Native allWeightMetrics field; preserve its source meaning. */
    readonly "allWeightMetrics"?: readonly (GarminPersonalWireDateWeightDTO)[];
};
/** Native schema WeightAverageDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireWeightAverageDTO = {
    readonly [field: string]: unknown;
    /** Native date-time representation. */
    readonly "from"?: string;
    /** Native date-time representation. */
    readonly "until"?: string;
    /** Native double representation. */
    readonly "weight"?: number;
    /** Native double representation. */
    readonly "bmi"?: number;
    /** Native double representation. */
    readonly "bodyFat"?: number;
    /** Native double representation. */
    readonly "bodyWater"?: number;
    /** Native int32 representation. */
    readonly "boneMass"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "muscleMass"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "physiqueRating"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "visceralFat"?: number | `${bigint}`;
    /** Native double representation. */
    readonly "metabolicAge"?: number;
};
/** Native schema BodyBatteryDailyReportDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireBodyBatteryDailyReportDTO = {
    readonly [field: string]: unknown;
    /** Native date representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: string;
    /** Native int32 representation. */
    readonly "charged"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "drained"?: number | `${bigint}`;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startTimestampGMT"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "endTimestampGMT"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startTimestampLocal"?: string;
    /** Native date-time representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "endTimestampLocal"?: string;
    /** Native bodyBatteryValuesArray field; preserve its source meaning. */
    readonly "bodyBatteryValuesArray"?: readonly (readonly ({
        readonly [field: string]: unknown;
    })[])[];
    /** Native bodyBatteryValueDescriptorDTOList field; preserve its source meaning. */
    readonly "bodyBatteryValueDescriptorDTOList"?: readonly (GarminPersonalWireBodyBatteryValueDescriptorDTO)[];
    /** Native bodyBatteryDynamicFeedbackEvent field; preserve its source meaning. */
    readonly "bodyBatteryDynamicFeedbackEvent"?: GarminPersonalWireBodyBatteryDynamicFeedbackEventDTO;
    /** Native bodyBatteryActivityEvent field; preserve its source meaning. */
    readonly "bodyBatteryActivityEvent"?: readonly (GarminPersonalWireBodyBatteryActivityEventDTO)[];
    /** Native endOfDayBodyBatteryDynamicFeedbackEvent field; preserve its source meaning. */
    readonly "endOfDayBodyBatteryDynamicFeedbackEvent"?: GarminPersonalWireBodyBatteryDynamicFeedbackEventDTO;
};
/** Native schema BodyBatteryValueDescriptorDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireBodyBatteryValueDescriptorDTO = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "bodyBatteryValueDescriptorIndex"?: number | `${bigint}`;
    /** Native bodyBatteryValueDescriptorKey field; preserve its source meaning. */
    readonly "bodyBatteryValueDescriptorKey"?: string;
};
/** Native schema DailySpO2AndAcclimationDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireDailySpO2AndAcclimationDTO = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "userProfilePK"?: number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "calendarDate"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startTimestampGMT"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "endTimestampGMT"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startTimestampLocal"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "endTimestampLocal"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sleepStartTimestampGMT"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sleepEndTimestampGMT"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sleepStartTimestampLocal"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sleepEndTimestampLocal"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "tomorrowSleepStartTimestampGMT"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "tomorrowSleepEndTimestampGMT"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "tomorrowSleepStartTimestampLocal"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "tomorrowSleepEndTimestampLocal"?: string;
    /** Native double representation. */
    readonly "averageSpO2"?: number;
    /** Native int32 representation. */
    readonly "lowestSpO2"?: number | `${bigint}`;
    /** Native double representation. */
    readonly "lastSevenDaysAvgSpO2"?: number;
    /** Native int32 representation. */
    readonly "latestSpO2"?: number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "latestSpO2TimestampGMT"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "latestSpO2TimestampLocal"?: string;
    /** Native double representation. */
    readonly "avgSleepSpO2"?: number;
    /** Native double representation. */
    readonly "avgTomorrowSleepSpO2"?: number;
    /** Native spO2SingleValuesDescriptorList field; preserve its source meaning. */
    readonly "spO2SingleValuesDescriptorList"?: readonly (GarminPersonalWireSPO2ValueDescriptorDTO)[];
    /** Native spO2SingleValues field; preserve its source meaning. */
    readonly "spO2SingleValues"?: readonly (readonly ({
        readonly [field: string]: unknown;
    })[])[];
    /** Native spO2HourlyAveragesDescriptorList field; preserve its source meaning. */
    readonly "spO2HourlyAveragesDescriptorList"?: readonly (GarminPersonalWireSPO2AcclimationValueDescriptorDTO)[];
    /** Native spO2HourlyAverages field; preserve its source meaning. */
    readonly "spO2HourlyAverages"?: readonly (readonly ({
        readonly [field: string]: unknown;
    })[])[];
    /** Native monitoringEnvironmentValuesDescriptorList field; preserve its source meaning. */
    readonly "monitoringEnvironmentValuesDescriptorList"?: readonly (GarminPersonalWireMonitoringEnvironmentValueDescriptorDTO)[];
    /** Native monitoringEnvironmentValues field; preserve its source meaning. */
    readonly "monitoringEnvironmentValues"?: readonly (readonly ({
        readonly [field: string]: unknown;
    })[])[];
};
/** Native schema SPO2ValueDescriptorDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireSPO2ValueDescriptorDTO = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "spo2ValueDescriptorIndex"?: number | `${bigint}`;
    /** Native spo2ValueDescriptorKey field; preserve its source meaning. */
    readonly "spo2ValueDescriptorKey"?: string;
};
/** Native schema SPO2AcclimationValueDescriptorDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireSPO2AcclimationValueDescriptorDTO = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "spo2ValueDescIndex"?: number | `${bigint}`;
    /** Native spo2ValueDescKey field; preserve its source meaning. */
    readonly "spo2ValueDescKey"?: string;
};
/** Native schema MonitoringEnvironmentValueDescriptorDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireMonitoringEnvironmentValueDescriptorDTO = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "monEnvValueDescIndex"?: number | `${bigint}`;
    /** Native monEnvValueDescKey field; preserve its source meaning. */
    readonly "monEnvValueDescKey"?: string;
};
/** Native schema DailyHeartRateDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireDailyHeartRateDTO = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "userProfilePK"?: number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "calendarDate"?: GarminPersonalWireConnectDate;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startTimestampGMT"?: GarminPersonalWireConnectTimestamp;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "endTimestampGMT"?: GarminPersonalWireConnectTimestamp;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startTimestampLocal"?: GarminPersonalWireConnectTimestamp;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "endTimestampLocal"?: GarminPersonalWireConnectTimestamp;
    /** Native int32 representation. */
    readonly "maxHeartRate"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "minHeartRate"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "restingHeartRate"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "lastSevenDaysAvgRestingHeartRate"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "abnormalHrThresholdValue"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "lowAbnormalHrThresholdValue"?: number | `${bigint}`;
    /** Native abnormalHRValuesArray field; preserve its source meaning. */
    readonly "abnormalHRValuesArray"?: readonly (readonly ({
        readonly [field: string]: unknown;
    })[])[];
    /** Native heartRateValueDescriptors field; preserve its source meaning. */
    readonly "heartRateValueDescriptors"?: readonly (GarminPersonalWireHeartRateValueDescriptorDTO)[];
    /** Native heartRateValues field; preserve its source meaning. */
    readonly "heartRateValues"?: readonly (readonly ({
        readonly [field: string]: unknown;
    })[])[];
};
/** Native schema HeartRateValueDescriptorDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireHeartRateValueDescriptorDTO = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "index"?: number | `${bigint}`;
    /** Native key field; preserve its source meaning. */
    readonly "key"?: string;
};
/** Native schema WellnessActivitySummaryDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireWellnessActivitySummaryDTO = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "userProfilePk"?: number | `${bigint}`;
    /** Native activityUuid field; preserve its source meaning. */
    readonly "activityUuid"?: (GarminPersonalWireGarminUUID);
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "calendarDate"?: (GarminPersonalWireConnectDate);
    /** Native int64 representation. */
    readonly "rulePK"?: number | `${bigint}`;
    /** Native activityName field; preserve its source meaning. */
    readonly "activityName"?: string;
    /** Native notes field; preserve its source meaning. */
    readonly "notes"?: string;
    /** Native wellnessActivityType field; preserve its source meaning. */
    readonly "wellnessActivityType"?: "UNKNOWN" | "HEALTH_MONITORING" | (string & {});
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startTimestampGMT"?: (GarminPersonalWireConnectTimestamp);
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "endTimestampGMT"?: (GarminPersonalWireConnectTimestamp);
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startTimestampLocal"?: (GarminPersonalWireConnectTimestamp);
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "endTimestampLocal"?: (GarminPersonalWireConnectTimestamp);
    /** Native summaryTypeDataList field; preserve its source meaning. */
    readonly "summaryTypeDataList"?: readonly (GarminPersonalWireSummaryTypeDataDTO)[];
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timeInZoneList"?: readonly (GarminPersonalWireTimeInZoneDTO)[];
    /** Native deviceMetaData field; preserve its source meaning. */
    readonly "deviceMetaData"?: (GarminPersonalWireDeviceMetaDataDTO);
};
/** Native schema SummaryTypeDataDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireSummaryTypeDataDTO = {
    readonly [field: string]: unknown;
    /** Native summaryType field; preserve its source meaning. */
    readonly "summaryType"?: "HEART_RATE" | "WRIST_HEART_RATE" | "STRESS" | "RESPIRATION" | "SPO2" | "RMSSD_HRV" | "SDRR_HRV" | (string & {});
    /** Native double representation. */
    readonly "minValue"?: number;
    /** Native double representation. */
    readonly "maxValue"?: number;
    /** Native double representation. */
    readonly "avgValue"?: number;
};
/** Native schema TimeInZoneDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireTimeInZoneDTO = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "zoneNumber"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: millisecond. */
    readonly "millisInZone"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "zoneLowBoundary"?: number | `${bigint}`;
};
/** Native schema DeviceMetaDataDTO. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireDeviceMetaDataDTO = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "deviceId"?: number | `${bigint}`;
    /** Native int64 representation. */
    readonly "deviceTypeId"?: number | `${bigint}`;
    /** Native int64 representation. */
    readonly "deviceVersionId"?: number | `${bigint}`;
    /** Native deviceVersion field; preserve its source meaning. */
    readonly "deviceVersion"?: string;
    /** Native deviceName field; preserve its source meaning. */
    readonly "deviceName"?: string;
};
/** Native schema GarminUUID. @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
export type GarminPersonalWireGarminUUID = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "leastSignificantBits"?: number | `${bigint}`;
    /** Native int64 representation. */
    readonly "mostSignificantBits"?: number | `${bigint}`;
    /** Native uuid representation. */
    readonly "baseUUID"?: string;
};
/** Complete named-schema catalog; selecting a key retains that specific native shape. */
export interface GarminPersonalWireModels {
    readonly "ActivitySummaryDTO": GarminPersonalWireActivitySummaryDTO;
    readonly "ActivityTypeDTO": GarminPersonalWireActivityTypeDTO;
    readonly "EventTypeDTO": GarminPersonalWireEventTypeDTO;
    readonly "AccessControlRuleDTO": GarminPersonalWireAccessControlRuleDTO;
    readonly "TimeZoneUnitDTO": GarminPersonalWireTimeZoneUnitDTO;
    readonly "MetadataDTO": GarminPersonalWireMetadataDTO;
    readonly "ApplicationFormatDTO": GarminPersonalWireApplicationFormatDTO;
    readonly "UserInfoDto": GarminPersonalWireUserInfoDto;
    readonly "UUID": GarminPersonalWireUUID;
    readonly "SensorInfoDTO": GarminPersonalWireSensorInfoDTO;
    readonly "ActivityImageDTO": GarminPersonalWireActivityImageDTO;
    readonly "EBikeAssistModeInfoDTO": GarminPersonalWireEBikeAssistModeInfoDTO;
    readonly "CalendarEventInfoDTO": GarminPersonalWireCalendarEventInfoDTO;
    readonly "SummaryDTO": GarminPersonalWireSummaryDTO;
    readonly "UnitDTO": GarminPersonalWireUnitDTO;
    readonly "DiveInfoDTO": GarminPersonalWireDiveInfoDTO;
    readonly "DiveSettingsDTO": GarminPersonalWireDiveSettingsDTO;
    readonly "DiveGasDTO": GarminPersonalWireDiveGasDTO;
    readonly "SplitSummaryDTO": GarminPersonalWireSplitSummaryDTO;
    readonly "GradeValueDTO": GarminPersonalWireGradeValueDTO;
    readonly "VideoGameInfoDTO": GarminPersonalWireVideoGameInfoDTO;
    readonly "DeviceDisplayUnitsDTO": GarminPersonalWireDeviceDisplayUnitsDTO;
    readonly "ActivityWorkoutDTO": GarminPersonalWireActivityWorkoutDTO;
    readonly "WorkoutStepDTO": GarminPersonalWireWorkoutStepDTO;
    readonly "SummarizedActivityDTO": GarminPersonalWireSummarizedActivityDTO;
    readonly "ActivityCommentDTO": GarminPersonalWireActivityCommentDTO;
    readonly "SummarizedExerciseSet": GarminPersonalWireSummarizedExerciseSet;
    readonly "SummarizedDiveInfoDTO": GarminPersonalWireSummarizedDiveInfoDTO;
    readonly "SummarizedDiveGasDTO": GarminPersonalWireSummarizedDiveGasDTO;
    readonly "MinimalSplitSummaryDTO": GarminPersonalWireMinimalSplitSummaryDTO;
    readonly "HeartRateZonesDTO": GarminPersonalWireHeartRateZonesDTO;
    readonly "FitnessAgeDTO": GarminPersonalWireFitnessAgeDTO;
    readonly "FitnessAgeComponent": GarminPersonalWireFitnessAgeComponent;
    readonly "UserGoalsRangeDTO": GarminPersonalWireUserGoalsRangeDTO;
    readonly "UserGoalDTO": GarminPersonalWireUserGoalDTO;
    readonly "ConnectDate": GarminPersonalWireConnectDate;
    readonly "ConnectTimestamp": GarminPersonalWireConnectTimestamp;
    readonly "UserGoalHighLowRangeDTO": GarminPersonalWireUserGoalHighLowRangeDTO;
    readonly "HrvChartDTO": GarminPersonalWireHrvChartDTO;
    readonly "HrvSummaryDTO": GarminPersonalWireHrvSummaryDTO;
    readonly "BaselineScoreDTO": GarminPersonalWireBaselineScoreDTO;
    readonly "HrvReadingDTO": GarminPersonalWireHrvReadingDTO;
    readonly "HrvDailySummaryDTO": GarminPersonalWireHrvDailySummaryDTO;
    readonly "DailyNutritionSummaryDTO": GarminPersonalWireDailyNutritionSummaryDTO;
    readonly "ThinNutritionContentDTO": GarminPersonalWireThinNutritionContentDTO;
    readonly "NutritionGoalsDTO": GarminPersonalWireNutritionGoalsDTO;
    readonly "LocalTime": GarminPersonalWireLocalTime;
    readonly "FoodDTO": GarminPersonalWireFoodDTO;
    readonly "FoodImageDTO": GarminPersonalWireFoodImageDTO;
    readonly "FoodMetadataDTO": GarminPersonalWireFoodMetadataDTO;
    readonly "NutritionContentDTO": GarminPersonalWireNutritionContentDTO;
    readonly "MealDetailsDTO": GarminPersonalWireMealDetailsDTO;
    readonly "LoggedFoodDTO": GarminPersonalWireLoggedFoodDTO;
    readonly "MealDTO": GarminPersonalWireMealDTO;
    readonly "MenstrualCycleSummaryDTO": GarminPersonalWireMenstrualCycleSummaryDTO;
    readonly "MenstrualCycleAnalysisDTO": GarminPersonalWireMenstrualCycleAnalysisDTO;
    readonly "CycleTypeAnalysisDTO": GarminPersonalWireCycleTypeAnalysisDTO;
    readonly "OverlapCycle": GarminPersonalWireOverlapCycle;
    readonly "DetailedMenstrualCycleDayDTO": GarminPersonalWireDetailedMenstrualCycleDayDTO;
    readonly "DailyMenstrualCycleLogDTO": GarminPersonalWireDailyMenstrualCycleLogDTO;
    readonly "BabyMovementDTO": GarminPersonalWireBabyMovementDTO;
    readonly "WeightGoalRangeDTO": GarminPersonalWireWeightGoalRangeDTO;
    readonly "DailySleepDTO": GarminPersonalWireDailySleepDTO;
    readonly "SleepScoreItem": GarminPersonalWireSleepScoreItem;
    readonly "SleepNeedDTO": GarminPersonalWireSleepNeedDTO;
    readonly "DailyNapDTO": GarminPersonalWireDailyNapDTO;
    readonly "SleepAlignmentDto": GarminPersonalWireSleepAlignmentDto;
    readonly "UserSettingsDTO": GarminPersonalWireUserSettingsDTO;
    readonly "DayOfWeekDTO": GarminPersonalWireDayOfWeekDTO;
    readonly "UnitFormatDTO": GarminPersonalWireUnitFormatDTO;
    readonly "HydrationContainer": GarminPersonalWireHydrationContainer;
    readonly "UserDailyHydrationDTO": GarminPersonalWireUserDailyHydrationDTO;
    readonly "StepsDailyStatDTO": GarminPersonalWireStepsDailyStatDTO;
    readonly "MultiValueWellnessChartItemDTO": GarminPersonalWireMultiValueWellnessChartItemDTO;
    readonly "UserDailySummaryDto": GarminPersonalWireUserDailySummaryDto;
    readonly "BodyBatteryDynamicFeedbackEventDTO": GarminPersonalWireBodyBatteryDynamicFeedbackEventDTO;
    readonly "BodyBatteryActivityEventDTO": GarminPersonalWireBodyBatteryActivityEventDTO;
    readonly "ApiDocumentListUserDailySummaryV2DTO": GarminPersonalWireApiDocumentListUserDailySummaryV2DTO;
    readonly "UserDailySummaryV2DTO": GarminPersonalWireUserDailySummaryV2DTO;
    readonly "WellnessChronologyV2DTO": GarminPersonalWireWellnessChronologyV2DTO;
    readonly "MovementV2DTO": GarminPersonalWireMovementV2DTO;
    readonly "MovementValueV2DTO": GarminPersonalWireMovementValueV2DTO;
    readonly "CaloriesV2DTO": GarminPersonalWireCaloriesV2DTO;
    readonly "HeartRateV2DTO": GarminPersonalWireHeartRateV2DTO;
    readonly "IntensityMinutesV2DTO": GarminPersonalWireIntensityMinutesV2DTO;
    readonly "StressV2DTO": GarminPersonalWireStressV2DTO;
    readonly "BodyBatteryV2DTO": GarminPersonalWireBodyBatteryV2DTO;
    readonly "BodyBatteryActivityEventV2DTO": GarminPersonalWireBodyBatteryActivityEventV2DTO;
    readonly "HydrationV2DTO": GarminPersonalWireHydrationV2DTO;
    readonly "RespirationV2DTO": GarminPersonalWireRespirationV2DTO;
    readonly "PulseOxV2DTO": GarminPersonalWirePulseOxV2DTO;
    readonly "JetLagV2DTO": GarminPersonalWireJetLagV2DTO;
    readonly "DateWeightDTO": GarminPersonalWireDateWeightDTO;
    readonly "WeightRangeDTO": GarminPersonalWireWeightRangeDTO;
    readonly "DailyWeightSummary": GarminPersonalWireDailyWeightSummary;
    readonly "WeightAverageDTO": GarminPersonalWireWeightAverageDTO;
    readonly "BodyBatteryDailyReportDTO": GarminPersonalWireBodyBatteryDailyReportDTO;
    readonly "BodyBatteryValueDescriptorDTO": GarminPersonalWireBodyBatteryValueDescriptorDTO;
    readonly "DailySpO2AndAcclimationDTO": GarminPersonalWireDailySpO2AndAcclimationDTO;
    readonly "SPO2ValueDescriptorDTO": GarminPersonalWireSPO2ValueDescriptorDTO;
    readonly "SPO2AcclimationValueDescriptorDTO": GarminPersonalWireSPO2AcclimationValueDescriptorDTO;
    readonly "MonitoringEnvironmentValueDescriptorDTO": GarminPersonalWireMonitoringEnvironmentValueDescriptorDTO;
    readonly "DailyHeartRateDTO": GarminPersonalWireDailyHeartRateDTO;
    readonly "HeartRateValueDescriptorDTO": GarminPersonalWireHeartRateValueDescriptorDTO;
    readonly "WellnessActivitySummaryDTO": GarminPersonalWireWellnessActivitySummaryDTO;
    readonly "SummaryTypeDataDTO": GarminPersonalWireSummaryTypeDataDTO;
    readonly "TimeInZoneDTO": GarminPersonalWireTimeInZoneDTO;
    readonly "DeviceMetaDataDTO": GarminPersonalWireDeviceMetaDataDTO;
    readonly "GarminUUID": GarminPersonalWireGarminUUID;
}
/** Published response shapes, including operations not implemented by this package. This catalog does not grant access or add callable routes. */
export interface GarminPersonalWireResponses {
    /** GET /activity-service/activity/{activityId}; preserve native fields. */
    readonly "GET /activity-service/activity/{activityId}": GarminPersonalWireActivitySummaryDTO;
    /** GET /activity-service/activity/{activityId}/workouts; preserve native fields. */
    readonly "GET /activity-service/activity/{activityId}/workouts": readonly (GarminPersonalWireActivityWorkoutDTO)[];
    /** GET /activitylist-service/activities/search/activities; preserve native fields. */
    readonly "GET /activitylist-service/activities/search/activities": readonly (GarminPersonalWireSummarizedActivityDTO)[];
    /** GET /biometric-service/heartRateZones/v2; preserve native fields. */
    readonly "GET /biometric-service/heartRateZones/v2": readonly (GarminPersonalWireHeartRateZonesDTO)[];
    /** GET /download-service/files/activity/{activityId}; preserve native fields. */
    readonly "GET /download-service/files/activity/{activityId}": unknown;
    /** GET /fitnessage-service/fitnessage/v2/{calendarDate}; preserve native fields. */
    readonly "GET /fitnessage-service/fitnessage/v2/{calendarDate}": readonly (GarminPersonalWireFitnessAgeDTO)[];
    /** GET /goal-service/goal/user/effective/weightgoal/{startDate}/{endDate}; preserve native fields. */
    readonly "GET /goal-service/goal/user/effective/weightgoal/{startDate}/{endDate}": GarminPersonalWireUserGoalsRangeDTO;
    /** GET /hrv-service/hrv/{calendarDate}; preserve native fields. */
    readonly "GET /hrv-service/hrv/{calendarDate}": GarminPersonalWireHrvChartDTO | null;
    /** GET /hrv-service/hrv/daily/{fromDate}/{toDate}; preserve native fields. */
    readonly "GET /hrv-service/hrv/daily/{fromDate}/{toDate}": GarminPersonalWireHrvDailySummaryDTO | null;
    /** GET /nutrition-service/food/logs/{date}; preserve native fields. */
    readonly "GET /nutrition-service/food/logs/{date}": GarminPersonalWireDailyNutritionSummaryDTO;
    /** GET /periodichealth-service/menstrualcycle/summary/{calendarDate}; preserve native fields. */
    readonly "GET /periodichealth-service/menstrualcycle/summary/{calendarDate}": GarminPersonalWireMenstrualCycleSummaryDTO;
    /** GET /periodichealth-service/menstrualcycle/dayview/{calendarDate}; preserve native fields. */
    readonly "GET /periodichealth-service/menstrualcycle/dayview/{calendarDate}": GarminPersonalWireDetailedMenstrualCycleDayDTO;
    /** GET /sleep-service/sleep/dailySleep; preserve native fields. */
    readonly "GET /sleep-service/sleep/dailySleep": GarminPersonalWireDailySleepDTO;
    /** GET /sleep-service/sleep/dailySleepSummariesByDate; preserve native fields. */
    readonly "GET /sleep-service/sleep/dailySleepSummariesByDate": readonly (GarminPersonalWireDailySleepDTO)[];
    /** GET /userprofile-service/userprofile/settings; preserve native fields. */
    readonly "GET /userprofile-service/userprofile/settings": GarminPersonalWireUserSettingsDTO;
    /** GET /usersummary-service/stats/hydration/daily/{startDate}/{endDate}; preserve native fields. */
    readonly "GET /usersummary-service/stats/hydration/daily/{startDate}/{endDate}": readonly (GarminPersonalWireUserDailyHydrationDTO)[];
    /** GET /usersummary-service/stats/steps/daily/{startDate}/{endDate}; preserve native fields. */
    readonly "GET /usersummary-service/stats/steps/daily/{startDate}/{endDate}": readonly (GarminPersonalWireStepsDailyStatDTO)[];
    /** GET /usersummary-service/stats/stress/daily/{startDate}/{endDate}; preserve native fields. */
    readonly "GET /usersummary-service/stats/stress/daily/{startDate}/{endDate}": readonly (GarminPersonalWireMultiValueWellnessChartItemDTO)[];
    /** GET /usersummary-service/usersummary/daily; preserve native fields. */
    readonly "GET /usersummary-service/usersummary/daily": GarminPersonalWireUserDailySummaryDto;
    /** GET /usersummary-service/v2/dailysummaries; preserve native fields. */
    readonly "GET /usersummary-service/v2/dailysummaries": GarminPersonalWireApiDocumentListUserDailySummaryV2DTO;
    /** GET /weight-service/weight/all/{startDate}/{endDate}; preserve native fields. */
    readonly "GET /weight-service/weight/all/{startDate}/{endDate}": readonly (GarminPersonalWireDateWeightDTO)[];
    /** GET /weight-service/weight/range/{startDate}/{endDate}; preserve native fields. */
    readonly "GET /weight-service/weight/range/{startDate}/{endDate}": GarminPersonalWireWeightRangeDTO;
    /** GET /wellness-service/wellness/bodyBattery/reports/daily; preserve native fields. */
    readonly "GET /wellness-service/wellness/bodyBattery/reports/daily": readonly (GarminPersonalWireBodyBatteryDailyReportDTO)[];
    /** GET /wellness-service/wellness/daily/spo2acclimation/{calendarDate}; preserve native fields. */
    readonly "GET /wellness-service/wellness/daily/spo2acclimation/{calendarDate}": GarminPersonalWireDailySpO2AndAcclimationDTO;
    /** GET /wellness-service/wellness/dailyHeartRate; preserve native fields. */
    readonly "GET /wellness-service/wellness/dailyHeartRate": GarminPersonalWireDailyHeartRateDTO;
    /** GET /wellnessactivity-service/activity/summary/range/{fromDate}/{untilDate}; preserve native fields. */
    readonly "GET /wellnessactivity-service/activity/summary/range/{fromDate}/{untilDate}": readonly (GarminPersonalWireWellnessActivitySummaryDTO)[];
}
/** Expected GET response indexed by the exact documented path template; no runtime route registration. */
export interface GarminPersonalWireGetResponses {
    /** @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
    readonly "/activity-service/activity/{activityId}": GarminPersonalWireResponses["GET /activity-service/activity/{activityId}"];
    /** @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
    readonly "/activity-service/activity/{activityId}/workouts": GarminPersonalWireResponses["GET /activity-service/activity/{activityId}/workouts"];
    /** @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
    readonly "/activitylist-service/activities/search/activities": GarminPersonalWireResponses["GET /activitylist-service/activities/search/activities"];
    /** @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
    readonly "/biometric-service/heartRateZones/v2": GarminPersonalWireResponses["GET /biometric-service/heartRateZones/v2"];
    /** @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
    readonly "/download-service/files/activity/{activityId}": GarminPersonalWireResponses["GET /download-service/files/activity/{activityId}"];
    /** @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
    readonly "/fitnessage-service/fitnessage/v2/{calendarDate}": GarminPersonalWireResponses["GET /fitnessage-service/fitnessage/v2/{calendarDate}"];
    /** @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
    readonly "/goal-service/goal/user/effective/weightgoal/{startDate}/{endDate}": GarminPersonalWireResponses["GET /goal-service/goal/user/effective/weightgoal/{startDate}/{endDate}"];
    /** @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
    readonly "/hrv-service/hrv/{calendarDate}": GarminPersonalWireResponses["GET /hrv-service/hrv/{calendarDate}"];
    /** @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
    readonly "/hrv-service/hrv/daily/{fromDate}/{toDate}": GarminPersonalWireResponses["GET /hrv-service/hrv/daily/{fromDate}/{toDate}"];
    /** @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
    readonly "/nutrition-service/food/logs/{date}": GarminPersonalWireResponses["GET /nutrition-service/food/logs/{date}"];
    /** @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
    readonly "/periodichealth-service/menstrualcycle/summary/{calendarDate}": GarminPersonalWireResponses["GET /periodichealth-service/menstrualcycle/summary/{calendarDate}"];
    /** @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
    readonly "/periodichealth-service/menstrualcycle/dayview/{calendarDate}": GarminPersonalWireResponses["GET /periodichealth-service/menstrualcycle/dayview/{calendarDate}"];
    /** @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
    readonly "/sleep-service/sleep/dailySleep": GarminPersonalWireResponses["GET /sleep-service/sleep/dailySleep"];
    /** @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
    readonly "/sleep-service/sleep/dailySleepSummariesByDate": GarminPersonalWireResponses["GET /sleep-service/sleep/dailySleepSummariesByDate"];
    /** @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
    readonly "/userprofile-service/userprofile/settings": GarminPersonalWireResponses["GET /userprofile-service/userprofile/settings"];
    /** @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
    readonly "/usersummary-service/stats/hydration/daily/{startDate}/{endDate}": GarminPersonalWireResponses["GET /usersummary-service/stats/hydration/daily/{startDate}/{endDate}"];
    /** @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
    readonly "/usersummary-service/stats/steps/daily/{startDate}/{endDate}": GarminPersonalWireResponses["GET /usersummary-service/stats/steps/daily/{startDate}/{endDate}"];
    /** @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
    readonly "/usersummary-service/stats/stress/daily/{startDate}/{endDate}": GarminPersonalWireResponses["GET /usersummary-service/stats/stress/daily/{startDate}/{endDate}"];
    /** @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
    readonly "/usersummary-service/usersummary/daily": GarminPersonalWireResponses["GET /usersummary-service/usersummary/daily"];
    /** @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
    readonly "/usersummary-service/v2/dailysummaries": GarminPersonalWireResponses["GET /usersummary-service/v2/dailysummaries"];
    /** @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
    readonly "/weight-service/weight/all/{startDate}/{endDate}": GarminPersonalWireResponses["GET /weight-service/weight/all/{startDate}/{endDate}"];
    /** @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
    readonly "/weight-service/weight/range/{startDate}/{endDate}": GarminPersonalWireResponses["GET /weight-service/weight/range/{startDate}/{endDate}"];
    /** @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
    readonly "/wellness-service/wellness/bodyBattery/reports/daily": GarminPersonalWireResponses["GET /wellness-service/wellness/bodyBattery/reports/daily"];
    /** @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
    readonly "/wellness-service/wellness/daily/spo2acclimation/{calendarDate}": GarminPersonalWireResponses["GET /wellness-service/wellness/daily/spo2acclimation/{calendarDate}"];
    /** @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
    readonly "/wellness-service/wellness/dailyHeartRate": GarminPersonalWireResponses["GET /wellness-service/wellness/dailyHeartRate"];
    /** @see https://developerportal.garmin.com/developer-programs/connect-developer-api */
    readonly "/wellnessactivity-service/activity/summary/range/{fromDate}/{untilDate}": GarminPersonalWireResponses["GET /wellnessactivity-service/activity/summary/range/{fromDate}/{untilDate}"];
}
