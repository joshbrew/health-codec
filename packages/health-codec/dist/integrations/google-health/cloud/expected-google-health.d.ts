/** Expected wire models generated from the previously audited primary schema.

 * Unknown fields remain unknown; integer tokens outside the safe range may be decimal strings.

 * Types document expected shapes; runtime parsers still enforce their own envelope/identity/size guards.

 * @see https://developers.google.com/health/reference/rest

 */
/** Native schema ActivityLevelRollupValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireActivityLevelRollupValue = {
    readonly [field: string]: unknown;
    /** Native activityLevelRollupsByActivityLevelType field; preserve its source meaning. */
    readonly "activityLevelRollupsByActivityLevelType"?: readonly (GoogleHealthWireActivityLevelRollupByActivityLevelType)[];
};
/** Native schema DailyRollupDataPoint. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireDailyRollupDataPoint = {
    readonly [field: string]: unknown;
    /** Native bodyFat field; preserve its source meaning. */
    readonly "bodyFat"?: GoogleHealthWireBodyFatRollupValue;
    /** Native nutritionLog field; preserve its source meaning. */
    readonly "nutritionLog"?: GoogleHealthWireNutritionLogRollupValue;
    /** Native heartRateVariabilityPersonalRange field; preserve its source meaning. */
    readonly "heartRateVariabilityPersonalRange"?: GoogleHealthWireHeartRateVariabilityPersonalRangeRollupValue;
    /** Native swimLengthsData field; preserve its source meaning. */
    readonly "swimLengthsData"?: GoogleHealthWireSwimLengthsDataRollupValue;
    /** Native hydrationLog field; preserve its source meaning. */
    readonly "hydrationLog"?: GoogleHealthWireHydrationLogRollupValue;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "civilEndTime"?: GoogleHealthWireCivilDateTime;
    /** Documented units/context: minute. */
    readonly "activeZoneMinutes"?: GoogleHealthWireActiveZoneMinutesRollupValue;
    /** Native distance field; preserve its source meaning. */
    readonly "distance"?: GoogleHealthWireDistanceRollupValue;
    /** Native restingHeartRatePersonalRange field; preserve its source meaning. */
    readonly "restingHeartRatePersonalRange"?: GoogleHealthWireRestingHeartRatePersonalRangeRollupValue;
    /** Native caloriesInHeartRateZone field; preserve its source meaning. */
    readonly "caloriesInHeartRateZone"?: GoogleHealthWireCaloriesInHeartRateZoneRollupValue;
    /** Native weight field; preserve its source meaning. */
    readonly "weight"?: GoogleHealthWireWeightRollupValue;
    /** Native runVo2Max field; preserve its source meaning. */
    readonly "runVo2Max"?: GoogleHealthWireRunVO2MaxRollupValue;
    /** Native floors field; preserve its source meaning. */
    readonly "floors"?: GoogleHealthWireFloorsRollupValue;
    /** Native altitude field; preserve its source meaning. */
    readonly "altitude"?: GoogleHealthWireAltitudeRollupValue;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "civilStartTime"?: GoogleHealthWireCivilDateTime;
    /** Native sedentaryPeriod field; preserve its source meaning. */
    readonly "sedentaryPeriod"?: GoogleHealthWireSedentaryPeriodRollupValue;
    /** Native activeEnergyBurned field; preserve its source meaning. */
    readonly "activeEnergyBurned"?: GoogleHealthWireActiveEnergyBurnedRollupValue;
    /** Documented units/context: minute. */
    readonly "activeMinutes"?: GoogleHealthWireActiveMinutesRollupValue;
    /** Native heartRate field; preserve its source meaning. */
    readonly "heartRate"?: GoogleHealthWireHeartRateRollupValue;
    /** Native totalCalories field; preserve its source meaning. */
    readonly "totalCalories"?: GoogleHealthWireTotalCaloriesRollupValue;
    /** Native bloodGlucose field; preserve its source meaning. */
    readonly "bloodGlucose"?: GoogleHealthWireBloodGlucoseRollupValue;
    /** Native steps field; preserve its source meaning. */
    readonly "steps"?: GoogleHealthWireStepsRollupValue;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timeInHeartRateZone"?: GoogleHealthWireTimeInHeartRateZoneRollupValue;
    /** Native coreBodyTemperature field; preserve its source meaning. */
    readonly "coreBodyTemperature"?: GoogleHealthWireCoreBodyTemperatureRollupValue;
    /** Native activityLevel field; preserve its source meaning. */
    readonly "activityLevel"?: GoogleHealthWireActivityLevelRollupValue;
};
/** Native schema EnergyQuantity. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireEnergyQuantity = {
    readonly [field: string]: unknown;
    /** Native userProvidedUnit field; preserve its source meaning. */
    readonly "userProvidedUnit"?: "ENERGY_UNIT_UNSPECIFIED" | "JOULE" | "KILOJOULE" | "KILOCALORIE" | "SMALL_CALORIE" | "CALORIE" | (string & {});
    /** Native double representation. Documented units/context: kilocalorie. */
    readonly "kcal"?: number;
};
/** Native schema Altitude. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireAltitude = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "gainMillimeters"?: string;
    /** Native interval field; preserve its source meaning. */
    readonly "interval"?: GoogleHealthWireObservationTimeInterval;
};
/** Native schema Exercise. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireExercise = {
    readonly [field: string]: unknown;
    /** Native splitSummaries field; preserve its source meaning. */
    readonly "splitSummaries"?: readonly (GoogleHealthWireSplitSummary)[];
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. Provider read-only field. */
    readonly "createTime"?: string;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. Provider read-only field. */
    readonly "updateTime"?: string;
    /** Native exerciseType field; preserve its source meaning. */
    readonly "exerciseType"?: "EXERCISE_TYPE_UNSPECIFIED" | "AEROBIC_WORKOUT" | "ARCHERY" | "ASSAULT_BIKE" | "BACKPACKING" | "BADMINTON" | "BALLET" | "BALLROOM_DANCE" | "BARRE_CLASS" | "BASEBALL" | "BASKETBALL" | "BIKING" | "BILLIARDS" | "BODY_WEIGHT" | "BOOTCAMP" | "BOWLING" | "BOXING" | "BREAKDANCING" | "CALISTHENICS" | "CANOEING" | "CARDIO_SCULPT" | "CARDIO_WORKOUT" | "CARPENTRY" | "CHEERLEADING" | "CIRCUIT_TRAINING" | "CLEANING" | "CLIMBING" | "CORE_TRAINING" | "CRICKET" | "CROQUET" | "CROSS_COUNTRY_SKI" | "CROSS_TRAINING" | "CROSSFIT" | "CURLING" | "DANCING" | "DIVING" | "ELECTRIC_BIKE" | "ELECTRIC_SCOOTER" | "ELLIPTICAL" | "EQUESTRIAN_SPORTS" | "EXERCISE_CLASS" | "FENCING" | "FIELD_HOCKEY" | "FISHING" | "FITNESS_GAMING" | "FOILING" | "FOOTBALL_AMERICAN" | "FOOTBALL_AUSTRALIAN" | "FREE_WEIGHTS" | "FRISBEE_PLAYING_GENERAL" | "FUNCTIONAL_STRENGTH_TRAINING" | "GARDENING" | "GOLF" | "GYMNASTICS" | "HANDBALL" | "HAND_CYCLING" | "HIIT" | "HIKING" | "HIP_HOP" | "HOCKEY" | "HOEING" | "HOUSEHOLD_CHORES" | "HUNTING" | "ICE_SKATING" | "INCLINE_RUN" | "INCLINE_WALK" | "INDOOR_CLIMBING" | "INTERVAL_WORKOUT" | "JAZZ_DANCE" | "JIU_JITSU" | "JUMPING_ROPE" | "KARATE" | "KAYAKING" | "KICKBOXING" | "KITESURFING" | "LACROSSE" | "MARTIAL_ARTS" | "MEDITATE" | "MODERN_DANCE" | "MOTOCROSS" | "MOTORCYCLE" | "MOUNTAIN_BIKE" | "MOWING_LAWN" | "MUAY_THAI" | "MULTISPORT" | "MUSICAL_PERFORMANCE" | "NORDIC_WALKING" | "ORIENTEERING" | "OTHER" | "OUTDOOR_BIKE" | "OUTDOOR_WORKOUT" | "PADDLEBOARDING" | "PADEL" | "PAINTING" | "PARAGLIDING" | "PARKOUR" | "PICKELBALL" | "PILATES" | "POLO" | "POWERLIFTING" | "POWER_WALKING" | "RACKET_SPORTS" | "RACQUETBALL" | "RESISTANCE_BANDS" | "ROCK_CLIMBING" | "ROLLERBLADING" | "ROLLER_SKATING" | "ROWING" | "ROWING_MACHINE" | "RUCKING" | "RUGBY" | "RUNNING" | "SAILING" | "SCOOTERING" | "SCUBA_DIVING" | "SHOOTING" | "SHOVELING" | "SKATEBOARDING" | "SKATING" | "SKIING" | "SKYDIVING" | "SNORKELING" | "SNOWBOARDING" | "SNOWMOBILING" | "SNOWSHOEING" | "SNOW_SPORT" | "SOCCER" | "SOFTBALL" | "SPEED_SKATING" | "SPINNING" | "SPORT" | "SQUASH" | "STAIRCLIMBER" | "STATIONARY_BIKE" | "STEP_TRAINING" | "STRENGTH_TRAINING" | "STRETCHING" | "STROLLER_WALK" | "SURFING" | "SWIMMING" | "SWIMMING_OPEN_WATER" | "SWIMMING_POOL" | "SYNCHRONIZED_SWIMMING" | "TABATA_WORKOUT" | "TABLE_TENNIS" | "TAEKWONDO" | "TAI_CHI" | "TANGO" | "TENNIS" | "TRACK_AND_FIELD" | "TRAIL_RUN" | "TRAMPOLINE" | "TREADMILL" | "TREADMILL_WALK" | "TRX" | "ULTIMATE_FRISBEE" | "UNICYCLING" | "VOLLEYBALL" | "VOLLEYBALL_BEACH" | "WAKEBOARDING" | "WALKING" | "WALK_WITH_WEIGHTS" | "WATER_AEROBICS" | "WATER_JOGGING" | "WATER_POLO" | "WATER_SKIING" | "WATER_SPORT" | "WATER_VOLLEYBALL" | "WEEDING" | "WEIGHTLIFTING" | "WEIGHT_MACHINES" | "WEIGHTS" | "WHEELCHAIR" | "WINDSURFING" | "WORKOUT" | "WRESTLING" | "YOGA" | "YOGA_BIKRAM" | "YOGA_HATHA" | "YOGA_POWER" | "YOGA_VINYASA" | "ZUMBA" | (string & {});
    /** Native interval field; preserve its source meaning. */
    readonly "interval"?: GoogleHealthWireSessionTimeInterval;
    /** Native exerciseEvents field; preserve its source meaning. */
    readonly "exerciseEvents"?: readonly (GoogleHealthWireExerciseEvent)[];
    /** Native google-duration representation. */
    readonly "activeDuration"?: string;
    /** Native splits field; preserve its source meaning. */
    readonly "splits"?: readonly (GoogleHealthWireSplitSummary)[];
    /** Native notes field; preserve its source meaning. */
    readonly "notes"?: string;
    /** Native displayName field; preserve its source meaning. */
    readonly "displayName"?: string;
    /** Native exerciseMetadata field; preserve its source meaning. */
    readonly "exerciseMetadata"?: GoogleHealthWireExerciseMetadata;
    /** Native metricsSummary field; preserve its source meaning. */
    readonly "metricsSummary"?: GoogleHealthWireMetricsSummary;
};
/** Native schema VO2Max. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireVO2Max = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sampleTime"?: GoogleHealthWireObservationSampleTime;
    /** Native measurementMethod field; preserve its source meaning. */
    readonly "measurementMethod"?: "MEASUREMENT_METHOD_UNSPECIFIED" | "FITBIT_RUN" | "GOOGLE_DEMOGRAPHIC" | "COOPER_TEST" | "HEART_RATE_RATIO" | "METABOLIC_CART" | "MULTISTAGE_FITNESS_TEST" | "ROCKPORT_FITNESS_TEST" | "MAX_EXERCISE" | "PREDICTION_SUB_MAX_EXERCISE" | "PREDICTION_NON_EXERCISE" | "OTHER" | (string & {});
    /** Native double representation. */
    readonly "vo2Max"?: number;
};
/** Native schema Profile. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireProfile = {
    readonly [field: string]: unknown;
    /** Native int32 representation. Provider read-only field. */
    readonly "autoRunningStrideLengthMm"?: number | `${bigint}`;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native int32 representation. Provider read-only field. */
    readonly "autoWalkingStrideLengthMm"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "userConfiguredRunningStrideLengthMm"?: number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. Provider read-only field. */
    readonly "membershipStartDate"?: GoogleHealthWireDate;
    /** Native int32 representation. */
    readonly "userConfiguredWalkingStrideLengthMm"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "age"?: number | `${bigint}`;
};
/** Native schema NutrientQuantity. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireNutrientQuantity = {
    readonly [field: string]: unknown;
    /** Native quantity field; preserve its source meaning. */
    readonly "quantity"?: GoogleHealthWireWeightQuantity;
    /** Native nutrient field; preserve its source meaning. */
    readonly "nutrient"?: "NUTRIENT_UNSPECIFIED" | "BIOTIN" | "CAFFEINE" | "CALCIUM" | "CHLORIDE" | "CARBOHYDRATES" | "CHOLESTEROL" | "CHROMIUM" | "COPPER" | "DIETARY_FIBER" | "FOLIC_ACID" | "IODINE" | "IRON" | "MAGNESIUM" | "MANGANESE" | "MOLYBDENUM" | "MONOUNSATURATED_FAT" | "NIACIN" | "PANTOTHENIC_ACID" | "PHOSPHORUS" | "POLYUNSATURATED_FAT" | "POTASSIUM" | "PROTEIN" | "RIBOFLAVIN" | "SATURATED_FAT" | "SELENIUM" | "SODIUM" | "SUGAR" | "THIAMIN" | "TRANS_FAT" | "UNSATURATED_FAT" | "VITAMIN_A" | "VITAMIN_B12" | "VITAMIN_B6" | "VITAMIN_C" | "VITAMIN_D" | "VITAMIN_E" | "VITAMIN_K" | "ZINC" | "FOLATE" | (string & {});
};
/** Native schema NutritionLogRollupValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireNutritionLogRollupValue = {
    readonly [field: string]: unknown;
    /** Native totalFat field; preserve its source meaning. */
    readonly "totalFat"?: GoogleHealthWireWeightQuantityRollup;
    /** Native totalCarbohydrate field; preserve its source meaning. */
    readonly "totalCarbohydrate"?: GoogleHealthWireWeightQuantityRollup;
    /** Native energy field; preserve its source meaning. */
    readonly "energy"?: GoogleHealthWireEnergyQuantityRollup;
    /** Native energyFromFat field; preserve its source meaning. */
    readonly "energyFromFat"?: GoogleHealthWireEnergyQuantityRollup;
    /** Native nutrients field; preserve its source meaning. */
    readonly "nutrients"?: readonly (GoogleHealthWireNutrientQuantityRollup)[];
};
/** Native schema Date. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireDate = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "day"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "year"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "month"?: number | `${bigint}`;
};
/** Native schema DailyRollUpDataPointsRequest. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireDailyRollUpDataPointsRequest = {
    readonly [field: string]: unknown;
    /** Native dataSourceFamily field; preserve its source meaning. */
    readonly "dataSourceFamily"?: string;
    /** Native pageToken field; preserve its source meaning. */
    readonly "pageToken"?: string;
    /** Native int32 representation. */
    readonly "windowSizeDays"?: number | `${bigint}`;
    /** Documented units/context: minute. */
    readonly "range"?: GoogleHealthWireCivilTimeInterval;
    /** Native int32 representation. */
    readonly "pageSize"?: number | `${bigint}`;
};
/** Native schema AlertWindow. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireAlertWindow = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. Provider read-only field. */
    readonly "civilEndTime"?: GoogleHealthWireCivilDateTime;
    /** Preserve the source clock/offset; no UTC or sampling inference. Provider read-only field. */
    readonly "civilStartTime"?: GoogleHealthWireCivilDateTime;
    /** Native google-duration representation. */
    readonly "endUtcOffset"?: string;
    /** Native heartBeats field; preserve its source meaning. */
    readonly "heartBeats"?: readonly (GoogleHealthWireHeartBeat)[];
    /** Native positive field; preserve its source meaning. */
    readonly "positive"?: boolean;
    /** Native google-duration representation. */
    readonly "startUtcOffset"?: string;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "endTime"?: string;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startTime"?: string;
};
/** Native schema ListSubscriptionsResponse. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireListSubscriptionsResponse = {
    readonly [field: string]: unknown;
    /** Native nextPageToken field; preserve its source meaning. */
    readonly "nextPageToken"?: string;
    /** Native subscriptions field; preserve its source meaning. */
    readonly "subscriptions"?: readonly (GoogleHealthWireSubscription)[];
};
/** Native schema ActiveEnergyBurnedRollupValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireActiveEnergyBurnedRollupValue = {
    readonly [field: string]: unknown;
    /** Native double representation. Documented units/context: kilocalorie. Provider read-only field. */
    readonly "kcalSum"?: number;
};
/** Native schema WeightQuantityRollup. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireWeightQuantityRollup = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "gramsSum"?: number;
    /** Native userProvidedUnitLast field; preserve its source meaning. */
    readonly "userProvidedUnitLast"?: "WEIGHT_UNIT_UNSPECIFIED" | "GRAM" | "KILOGRAM" | "OUNCE" | "POUND" | "STONE" | "MILLIGRAM" | "MICROGRAM" | "NANOGRAM" | (string & {});
};
/** Native schema HeartRate. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireHeartRate = {
    readonly [field: string]: unknown;
    /** Native int64 representation. Documented units/context: minute. */
    readonly "beatsPerMinute"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sampleTime"?: GoogleHealthWireObservationSampleTime;
    /** Native metadata field; preserve its source meaning. */
    readonly "metadata"?: GoogleHealthWireHeartRateMetadata;
};
/** Native schema PairedDevice. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWirePairedDevice = {
    readonly [field: string]: unknown;
    /** Native int32 representation. Provider read-only field. */
    readonly "batteryLevel"?: number | `${bigint}`;
    /** Provider read-only field. */
    readonly "macAddress"?: string;
    /** Documented units/context: minute. Provider read-only field. */
    readonly "features"?: readonly (string)[];
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Source-defined status/quality/score; not a cross-device clinical scale. Provider read-only field. */
    readonly "batteryStatus"?: string;
    /** Provider read-only field. */
    readonly "deviceType"?: "DEVICE_TYPE_UNSPECIFIED" | "TRACKER" | "SCALE" | (string & {});
    /** Provider read-only field. */
    readonly "deviceVersion"?: string;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. Provider read-only field. */
    readonly "lastSyncTime"?: string;
};
/** Native schema SedentaryPeriod. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireSedentaryPeriod = {
    readonly [field: string]: unknown;
    /** Native interval field; preserve its source meaning. */
    readonly "interval"?: GoogleHealthWireObservationTimeInterval;
};
/** Native schema RespiratoryRateSleepSummaryStatistics. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireRespiratoryRateSleepSummaryStatistics = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "signalToNoise"?: number;
    /** Native double representation. */
    readonly "standardDeviation"?: number;
    /** Native double representation. Documented units/context: minute. */
    readonly "breathsPerMinute"?: number;
};
/** Native schema ActiveMinutesRollupValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireActiveMinutesRollupValue = {
    readonly [field: string]: unknown;
    /** Documented units/context: minute. */
    readonly "activeMinutesRollupByActivityLevel"?: readonly (GoogleHealthWireActiveMinutesRollupByActivityLevel)[];
};
/** Native schema Sleep. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireSleep = {
    readonly [field: string]: unknown;
    /** Native interval field; preserve its source meaning. */
    readonly "interval"?: GoogleHealthWireSessionTimeInterval;
    /** Native type field; preserve its source meaning. */
    readonly "type"?: "SLEEP_TYPE_UNSPECIFIED" | "CLASSIC" | "STAGES" | (string & {});
    /** Native stages field; preserve its source meaning. */
    readonly "stages"?: readonly (GoogleHealthWireSleepStage)[];
    /** Provider read-only field. */
    readonly "shortAwakenings"?: readonly (GoogleHealthWireSleepStage)[];
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. Provider read-only field. */
    readonly "createTime"?: string;
    /** Provider read-only field. */
    readonly "summary"?: GoogleHealthWireSleepSummary;
    /** Native outOfBedSegments field; preserve its source meaning. */
    readonly "outOfBedSegments"?: readonly (GoogleHealthWireOutOfBedSegment)[];
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. Provider read-only field. */
    readonly "updateTime"?: string;
    /** Native metadata field; preserve its source meaning. */
    readonly "metadata"?: GoogleHealthWireSleepMetadata;
};
/** Native schema SleepMetadata. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireSleepMetadata = {
    readonly [field: string]: unknown;
    /** Provider read-only field. */
    readonly "nap"?: boolean;
    /** Provider read-only field. */
    readonly "mainSleep"?: boolean;
    /** Provider read-only field. */
    readonly "manuallyEdited"?: boolean;
    /** Native externalId field; preserve its source meaning. */
    readonly "externalId"?: string;
    /** Source-defined status/quality/score; not a cross-device clinical scale. Provider read-only field. */
    readonly "stagesStatus"?: "STAGES_STATE_UNSPECIFIED" | "REJECTED_COVERAGE" | "REJECTED_MAX_GAP" | "REJECTED_START_GAP" | "REJECTED_END_GAP" | "REJECTED_NAP" | "REJECTED_SERVER" | "TIMEOUT" | "SUCCEEDED" | "PROCESSING_INTERNAL_ERROR" | (string & {});
    /** Provider read-only field. */
    readonly "processed"?: boolean;
};
/** Native schema SwimLengthsData. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireSwimLengthsData = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "strokeCount"?: string;
    /** Native interval field; preserve its source meaning. */
    readonly "interval"?: GoogleHealthWireObservationTimeInterval;
    /** Native swimStrokeType field; preserve its source meaning. */
    readonly "swimStrokeType"?: "SWIM_STROKE_TYPE_UNSPECIFIED" | "FREESTYLE" | "BACKSTROKE" | "BREASTSTROKE" | "BUTTERFLY" | (string & {});
};
/** Native schema ListDataPointsResponse. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireListDataPointsResponse = {
    readonly [field: string]: unknown;
    /** Native dataPoints field; preserve its source meaning. */
    readonly "dataPoints"?: readonly (GoogleHealthWireDataPoint)[];
    /** Native nextPageToken field; preserve its source meaning. */
    readonly "nextPageToken"?: string;
};
/** Native schema Weight. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireWeight = {
    readonly [field: string]: unknown;
    /** Native notes field; preserve its source meaning. */
    readonly "notes"?: string;
    /** Native double representation. */
    readonly "weightGrams"?: number;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sampleTime"?: GoogleHealthWireObservationSampleTime;
};
/** Native schema CaloriesInHeartRateZoneRollupValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireCaloriesInHeartRateZoneRollupValue = {
    readonly [field: string]: unknown;
    /** Native caloriesInHeartRateZones field; preserve its source meaning. */
    readonly "caloriesInHeartRateZones"?: readonly (GoogleHealthWireCaloriesInHeartRateZoneValue)[];
};
/** Native schema CreateSubscriberPayload. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireCreateSubscriberPayload = {
    readonly [field: string]: unknown;
    /** Native endpointAuthorization field; preserve its source meaning. */
    readonly "endpointAuthorization"?: GoogleHealthWireEndpointAuthorization;
    /** Native subscriberConfigs field; preserve its source meaning. */
    readonly "subscriberConfigs"?: readonly (GoogleHealthWireSubscriberConfig)[];
    /** Native endpointUri field; preserve its source meaning. */
    readonly "endpointUri"?: string;
};
/** Native schema BatchDeleteDataPointsRequest. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireBatchDeleteDataPointsRequest = {
    readonly [field: string]: unknown;
    /** Native names field; preserve its source meaning. */
    readonly "names"?: readonly (string)[];
};
/** Native schema ActiveMinutes. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireActiveMinutes = {
    readonly [field: string]: unknown;
    /** Documented units/context: minute. */
    readonly "activeMinutesByActivityLevel"?: readonly (GoogleHealthWireActiveMinutesByActivityLevel)[];
    /** Native interval field; preserve its source meaning. */
    readonly "interval"?: GoogleHealthWireObservationTimeInterval;
};
/** Native schema NutritionLog. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireNutritionLog = {
    readonly [field: string]: unknown;
    /** Documented units/context: kilocalorie. */
    readonly "energyFromFat"?: GoogleHealthWireEnergyQuantity;
    /** Native totalFat field; preserve its source meaning. */
    readonly "totalFat"?: GoogleHealthWireWeightQuantity;
    /** Native foodDisplayName field; preserve its source meaning. */
    readonly "foodDisplayName"?: string;
    /** Native totalCarbohydrate field; preserve its source meaning. */
    readonly "totalCarbohydrate"?: GoogleHealthWireWeightQuantity;
    /** Native serving field; preserve its source meaning. */
    readonly "serving"?: GoogleHealthWireServing;
    /** Native nutrients field; preserve its source meaning. */
    readonly "nutrients"?: readonly (GoogleHealthWireNutrientQuantity)[];
    /** Documented units/context: kilocalorie. */
    readonly "energy"?: GoogleHealthWireEnergyQuantity;
    /** Native food field; preserve its source meaning. */
    readonly "food"?: string;
    /** Native interval field; preserve its source meaning. */
    readonly "interval"?: GoogleHealthWireSessionTimeInterval;
    /** Native mealType field; preserve its source meaning. */
    readonly "mealType"?: "MEAL_TYPE_UNSPECIFIED" | "BEFORE_BREAKFAST" | "BREAKFAST" | "BEFORE_LUNCH" | "LUNCH" | "BEFORE_DINNER" | "DINNER" | "AFTER_DINNER" | "SNACK" | "ANYTIME" | (string & {});
};
/** Native schema HydrationLogRollupValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireHydrationLogRollupValue = {
    readonly [field: string]: unknown;
    /** Native amountConsumed field; preserve its source meaning. */
    readonly "amountConsumed"?: GoogleHealthWireVolumeQuantityRollup;
};
/** Native schema CaloriesInHeartRateZoneValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireCaloriesInHeartRateZoneValue = {
    readonly [field: string]: unknown;
    /** Native double representation. Documented units/context: kilocalorie. */
    readonly "kcal"?: number;
    /** Native heartRateZone field; preserve its source meaning. */
    readonly "heartRateZone"?: "HEART_RATE_ZONE_TYPE_UNSPECIFIED" | "LIGHT" | "MODERATE" | "VIGOROUS" | "PEAK" | (string & {});
};
/** Native schema DailyHeartRateVariability. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireDailyHeartRateVariability = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "entropy"?: number;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: GoogleHealthWireDate;
    /** Native double representation. */
    readonly "averageHeartRateVariabilityMilliseconds"?: number;
    /** Native double representation. */
    readonly "deepSleepRootMeanSquareOfSuccessiveDifferencesMilliseconds"?: number;
    /** Native int64 representation. */
    readonly "nonRemHeartRateBeatsPerMinute"?: string;
};
/** Native schema ListPairedDevicesResponse. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireListPairedDevicesResponse = {
    readonly [field: string]: unknown;
    /** Native pairedDevices field; preserve its source meaning. */
    readonly "pairedDevices"?: readonly (GoogleHealthWirePairedDevice)[];
    /** Native nextPageToken field; preserve its source meaning. */
    readonly "nextPageToken"?: string;
};
/** Native schema RollupDataPoint. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireRollupDataPoint = {
    readonly [field: string]: unknown;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "endTime"?: string;
    /** Native weight field; preserve its source meaning. */
    readonly "weight"?: GoogleHealthWireWeightRollupValue;
    /** Native nutritionLog field; preserve its source meaning. */
    readonly "nutritionLog"?: GoogleHealthWireNutritionLogRollupValue;
    /** Native runVo2Max field; preserve its source meaning. */
    readonly "runVo2Max"?: GoogleHealthWireRunVO2MaxRollupValue;
    /** Native caloriesInHeartRateZone field; preserve its source meaning. */
    readonly "caloriesInHeartRateZone"?: GoogleHealthWireCaloriesInHeartRateZoneRollupValue;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timeInHeartRateZone"?: GoogleHealthWireTimeInHeartRateZoneRollupValue;
    /** Native coreBodyTemperature field; preserve its source meaning. */
    readonly "coreBodyTemperature"?: GoogleHealthWireCoreBodyTemperatureRollupValue;
    /** Native altitude field; preserve its source meaning. */
    readonly "altitude"?: GoogleHealthWireAltitudeRollupValue;
    /** Native floors field; preserve its source meaning. */
    readonly "floors"?: GoogleHealthWireFloorsRollupValue;
    /** Native swimLengthsData field; preserve its source meaning. */
    readonly "swimLengthsData"?: GoogleHealthWireSwimLengthsDataRollupValue;
    /** Native steps field; preserve its source meaning. */
    readonly "steps"?: GoogleHealthWireStepsRollupValue;
    /** Documented units/context: minute. */
    readonly "activeMinutes"?: GoogleHealthWireActiveMinutesRollupValue;
    /** Native heartRate field; preserve its source meaning. */
    readonly "heartRate"?: GoogleHealthWireHeartRateRollupValue;
    /** Native hydrationLog field; preserve its source meaning. */
    readonly "hydrationLog"?: GoogleHealthWireHydrationLogRollupValue;
    /** Native bloodGlucose field; preserve its source meaning. */
    readonly "bloodGlucose"?: GoogleHealthWireBloodGlucoseRollupValue;
    /** Native sedentaryPeriod field; preserve its source meaning. */
    readonly "sedentaryPeriod"?: GoogleHealthWireSedentaryPeriodRollupValue;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startTime"?: string;
    /** Native totalCalories field; preserve its source meaning. */
    readonly "totalCalories"?: GoogleHealthWireTotalCaloriesRollupValue;
    /** Documented units/context: minute. */
    readonly "activeZoneMinutes"?: GoogleHealthWireActiveZoneMinutesRollupValue;
    /** Native distance field; preserve its source meaning. */
    readonly "distance"?: GoogleHealthWireDistanceRollupValue;
    /** Native bodyFat field; preserve its source meaning. */
    readonly "bodyFat"?: GoogleHealthWireBodyFatRollupValue;
    /** Native activeEnergyBurned field; preserve its source meaning. */
    readonly "activeEnergyBurned"?: GoogleHealthWireActiveEnergyBurnedRollupValue;
    /** Native activityLevel field; preserve its source meaning. */
    readonly "activityLevel"?: GoogleHealthWireActivityLevelRollupValue;
};
/** Native schema TimeZone. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireTimeZone = {
    readonly [field: string]: unknown;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: string;
    /** Native version field; preserve its source meaning. */
    readonly "version"?: string;
};
/** Native schema Status. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireStatus = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "code"?: number | `${bigint}`;
    /** Native message field; preserve its source meaning. */
    readonly "message"?: string;
    /** Native details field; preserve its source meaning. */
    readonly "details"?: readonly ({
        readonly [field: string]: unknown;
    })[];
};
/** Native schema DailyRestingHeartRateMetadata. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireDailyRestingHeartRateMetadata = {
    readonly [field: string]: unknown;
    /** Native calculationMethod field; preserve its source meaning. */
    readonly "calculationMethod"?: "CALCULATION_METHOD_UNSPECIFIED" | "WITH_SLEEP" | "ONLY_WITH_AWAKE_DATA" | (string & {});
};
/** Native schema Symptoms. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireSymptoms = {
    readonly [field: string]: unknown;
    /** Native symptoms field; preserve its source meaning. */
    readonly "symptoms"?: readonly ("SYMPTOM_VALUE_UNSPECIFIED" | "CRAMPS" | "HEADACHE" | "TENDER_BREASTS" | "ACNE" | "SICK" | "BLOATED" | "HOT_FLASHES" | "PMS" | "COUGH" | "FEVER" | "DIFFICULTY_BREATHING" | "BACK_PAIN" | "SHAKINESS" | "HUNGER" | "SWEATING" | "ANXIETY" | "THIRST" | "FREQUENT_URINATION" | "BLURRED_VISION" | "OTHER" | "SEX_DRIVE_HIGH" | "SEX_DRIVE_MEDIUM" | "SEX_DRIVE_LOW" | "HEART_PALPITATIONS" | "FAINTING" | "CHEST_PAIN" | "FATIGUE" | "CONFUSION" | "DIZZINESS" | "ABDOMINAL_PAIN" | "BLADDER_LEAKS" | "BLEEDING_GUMS" | "BRAIN_FOG" | "BURNING_MOUTH" | "CONSTIPATION" | "CRAVINGS" | "DECREASED_APPETITE" | "DIARRHEA" | "DRAWING_PAIN" | "DRY_EYES" | "DRY_HAIR" | "DRY_SKIN" | "EXHAUSTION" | "FEEL_GOOD" | "FOOD_AVERSIONS" | "HAIR_LOSS" | "HEARTBURN" | "HYPERPIGMENTATION" | "INCREASED_APPETITE" | "INCREASED_APPETITE_V2" | "INSOMNIA" | "JOINT_PAIN" | "LEG_CRAMPS" | "MILKY_NIPPLE_DISCHARGE" | "NAUSEA" | "NIGHT_SWEATS" | "NORMAL_DIGESTION" | "NORMAL_STOOL" | "PERINEUM_PAIN" | "SLEEPINESS" | "STRETCH_MARKS" | "SWELLING" | "VAGINAL_DRYNESS" | "VAGINAL_ITCHING" | "VOMITING" | (string & {}))[];
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sampleTime"?: GoogleHealthWireObservationSampleTime;
};
/** Native schema HydrationLog. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireHydrationLog = {
    readonly [field: string]: unknown;
    /** Native interval field; preserve its source meaning. */
    readonly "interval"?: GoogleHealthWireSessionTimeInterval;
    /** Native amountConsumed field; preserve its source meaning. */
    readonly "amountConsumed"?: GoogleHealthWireVolumeQuantity;
};
/** Native schema Interval. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireInterval = {
    readonly [field: string]: unknown;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startTime"?: string;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "endTime"?: string;
};
/** Native schema Floors. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireFloors = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "count"?: string;
    /** Native interval field; preserve its source meaning. */
    readonly "interval"?: GoogleHealthWireObservationTimeInterval;
};
/** Native schema CreateSubscriptionPayload. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireCreateSubscriptionPayload = {
    readonly [field: string]: unknown;
    /** Native dataTypes field; preserve its source meaning. */
    readonly "dataTypes"?: readonly (string)[];
    /** Native user field; preserve its source meaning. */
    readonly "user"?: string;
};
/** Native schema TotalCaloriesRollupValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireTotalCaloriesRollupValue = {
    readonly [field: string]: unknown;
    /** Native double representation. Documented units/context: kilocalorie. */
    readonly "kcalSum"?: number;
};
/** Native schema OvulationTest. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireOvulationTest = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sampleTime"?: GoogleHealthWireObservationSampleTime;
    /** Native result field; preserve its source meaning. */
    readonly "result"?: "OVULATION_TEST_RESULT_UNSPECIFIED" | "NEGATIVE" | "LUTEINIZING_HORMONE_SURGE" | "ESTROGEN_SURGE" | "POSITIVE" | "INDETERMINATE" | (string & {});
};
/** Native schema AltitudeRollupValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireAltitudeRollupValue = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "gainMillimetersSum"?: string;
};
/** Native schema Empty. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireEmpty = {
    readonly [field: string]: unknown;
};
/** Native schema MenstrualPeriod. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireMenstrualPeriod = {
    readonly [field: string]: unknown;
    /** Native interval field; preserve its source meaning. */
    readonly "interval"?: GoogleHealthWireObservationTimeInterval;
    /** Native notes field; preserve its source meaning. */
    readonly "notes"?: string;
};
/** Native schema HeartRateZone. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireHeartRateZone = {
    readonly [field: string]: unknown;
    /** Native heartRateZoneType field; preserve its source meaning. */
    readonly "heartRateZoneType"?: "HEART_RATE_ZONE_TYPE_UNSPECIFIED" | "LIGHT" | "MODERATE" | "VIGOROUS" | "PEAK" | (string & {});
    /** Native int64 representation. Documented units/context: minute. */
    readonly "minBeatsPerMinute"?: string;
    /** Native int64 representation. Documented units/context: minute. */
    readonly "maxBeatsPerMinute"?: string;
};
/** Native schema HeartRateVariabilityMetadata. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireHeartRateVariabilityMetadata = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "highFrequencyPower"?: number;
    /** Native double representation. */
    readonly "lowFrequencyPower"?: number;
};
/** Native schema BodyFatRollupValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireBodyFatRollupValue = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "bodyFatPercentageAvg"?: number;
};
/** Native schema HttpResponse. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireHttpResponse = {
    readonly [field: string]: unknown;
    /** Native int32 representation. Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "status"?: number | `${bigint}`;
    /** Native headers field; preserve its source meaning. */
    readonly "headers"?: readonly (GoogleHealthWireHttpHeader)[];
    /** Native byte representation. */
    readonly "body"?: string;
    /** Native reason field; preserve its source meaning. */
    readonly "reason"?: string;
};
/** Native schema Device. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireDevice = {
    readonly [field: string]: unknown;
    /** Native formFactor field; preserve its source meaning. */
    readonly "formFactor"?: "FORM_FACTOR_UNSPECIFIED" | "FITNESS_BAND" | "WATCH" | "PHONE" | "RING" | "CHEST_STRAP" | "SCALE" | "TABLET" | "HEAD_MOUNTED" | "SMART_DISPLAY" | (string & {});
    /** Native displayName field; preserve its source meaning. */
    readonly "displayName"?: string;
    /** Native manufacturer field; preserve its source meaning. */
    readonly "manufacturer"?: string;
};
/** Native schema EndpointAuthorization. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireEndpointAuthorization = {
    readonly [field: string]: unknown;
    /** Native secret field; preserve its source meaning. */
    readonly "secret"?: string;
    /** Provider read-only field. */
    readonly "secretSet"?: boolean;
};
/** Native schema MobilityMetrics. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireMobilityMetrics = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "avgVerticalOscillationMillimeters"?: string;
    /** Native double representation. */
    readonly "avgCadenceStepsPerMinute"?: number;
    /** Native int64 representation. */
    readonly "avgStrideLengthMillimeters"?: string;
    /** Native double representation. */
    readonly "avgVerticalRatio"?: number;
    /** Native google-duration representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "avgGroundContactTimeDuration"?: string;
};
/** Native schema VolumeQuantityRollup. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireVolumeQuantityRollup = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "millilitersSum"?: number;
    /** Native userProvidedUnitLast field; preserve its source meaning. */
    readonly "userProvidedUnitLast"?: "VOLUME_UNIT_UNSPECIFIED" | "CUP_IMPERIAL" | "CUP_US" | "FLUID_OUNCE_IMPERIAL" | "FLUID_OUNCE_US" | "LITER" | "MILLILITER" | "PINT_IMPERIAL" | "PINT_US" | (string & {});
};
/** Native schema ListSubscribersResponse. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireListSubscribersResponse = {
    readonly [field: string]: unknown;
    /** Native nextPageToken field; preserve its source meaning. */
    readonly "nextPageToken"?: string;
    /** Native int32 representation. */
    readonly "totalSize"?: number | `${bigint}`;
    /** Native subscribers field; preserve its source meaning. */
    readonly "subscribers"?: readonly (GoogleHealthWireSubscriber)[];
};
/** Native schema HeartRateVariabilityPersonalRangeRollupValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireHeartRateVariabilityPersonalRangeRollupValue = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "averageHeartRateVariabilityMillisecondsMin"?: number;
    /** Native double representation. */
    readonly "averageHeartRateVariabilityMillisecondsMax"?: number;
};
/** Native schema GoogleDevicesandservicesHealthV4betaDataType. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireGoogleDevicesandservicesHealthV4betaDataType = {
    readonly [field: string]: unknown;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
};
/** Native schema TimeInHeartRateZoneValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireTimeInHeartRateZoneValue = {
    readonly [field: string]: unknown;
    /** Native google-duration representation. */
    readonly "duration"?: string;
    /** Native heartRateZone field; preserve its source meaning. */
    readonly "heartRateZone"?: "HEART_RATE_ZONE_TYPE_UNSPECIFIED" | "LIGHT" | "MODERATE" | "VIGOROUS" | "PEAK" | (string & {});
};
/** Native schema FloorsRollupValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireFloorsRollupValue = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "countSum"?: string;
};
/** Native schema CivilDateTime. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireCivilDateTime = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: GoogleHealthWireDate;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "time"?: GoogleHealthWireTimeOfDay;
};
/** Native schema EnergyQuantityRollup. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireEnergyQuantityRollup = {
    readonly [field: string]: unknown;
    /** Native double representation. Documented units/context: kilocalorie. */
    readonly "kcalSum"?: number;
    /** Native userProvidedUnitLast field; preserve its source meaning. */
    readonly "userProvidedUnitLast"?: "ENERGY_UNIT_UNSPECIFIED" | "JOULE" | "KILOJOULE" | "KILOCALORIE" | "SMALL_CALORIE" | "CALORIE" | (string & {});
};
/** Native schema ManifestParams. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireManifestParams = {
    readonly [field: string]: unknown;
    /** Native int32 representation. */
    readonly "embeddedLengthMax"?: number | `${bigint}`;
    /** Native passcode field; preserve its source meaning. */
    readonly "passcode"?: string;
    /** Native recipient field; preserve its source meaning. */
    readonly "recipient"?: string;
};
/** Native schema StageSummary. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireStageSummary = {
    readonly [field: string]: unknown;
    /** Provider read-only field. */
    readonly "type"?: "SLEEP_STAGE_TYPE_UNSPECIFIED" | "AWAKE" | "LIGHT" | "DEEP" | "REM" | "ASLEEP" | "RESTLESS" | (string & {});
    /** Native int64 representation. Provider read-only field. */
    readonly "count"?: string;
    /** Native int64 representation. Documented units/context: minute. Provider read-only field. */
    readonly "minutes"?: string;
};
/** Native schema Steps. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireSteps = {
    readonly [field: string]: unknown;
    /** Native interval field; preserve its source meaning. */
    readonly "interval"?: GoogleHealthWireObservationTimeInterval;
    /** Native int64 representation. */
    readonly "count"?: string;
};
/** Native schema RestingHeartRatePersonalRangeRollupValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireRestingHeartRatePersonalRangeRollupValue = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "beatsPerMinuteMin"?: number;
    /** Native double representation. */
    readonly "beatsPerMinuteMax"?: number;
};
/** Native schema SplitSummary. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireSplitSummary = {
    readonly [field: string]: unknown;
    /** Native google-duration representation. Provider read-only field. */
    readonly "activeDuration"?: string;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startTime"?: string;
    /** Native splitType field; preserve its source meaning. */
    readonly "splitType"?: "SPLIT_TYPE_UNSPECIFIED" | "MANUAL" | "DURATION" | "DISTANCE" | "CALORIES" | (string & {});
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "endTime"?: string;
    /** Native google-duration representation. */
    readonly "startUtcOffset"?: string;
    /** Native metricsSummary field; preserve its source meaning. */
    readonly "metricsSummary"?: GoogleHealthWireMetricsSummary;
    /** Native google-duration representation. */
    readonly "endUtcOffset"?: string;
};
/** Native schema CoreBodyTemperatureRollupValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireCoreBodyTemperatureRollupValue = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "temperatureCelsiusMax"?: number;
    /** Native double representation. */
    readonly "temperatureCelsiusAvg"?: number;
    /** Native double representation. */
    readonly "temperatureCelsiusMin"?: number;
};
/** Native schema CivilTimeInterval. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireCivilTimeInterval = {
    readonly [field: string]: unknown;
    /** Native start field; preserve its source meaning. */
    readonly "start"?: GoogleHealthWireCivilDateTime;
    /** Native end field; preserve its source meaning. */
    readonly "end"?: GoogleHealthWireCivilDateTime;
};
/** Native schema BodyFat. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireBodyFat = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sampleTime"?: GoogleHealthWireObservationSampleTime;
    /** Native double representation. */
    readonly "percentage"?: number;
};
/** Native schema ExerciseEvent. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireExerciseEvent = {
    readonly [field: string]: unknown;
    /** Native exerciseEventType field; preserve its source meaning. */
    readonly "exerciseEventType"?: "EXERCISE_EVENT_TYPE_UNSPECIFIED" | "START" | "STOP" | "PAUSE" | "RESUME" | "AUTO_PAUSE" | "AUTO_RESUME" | (string & {});
    /** Native google-duration representation. */
    readonly "eventUtcOffset"?: string;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "eventTime"?: string;
};
/** Native schema RespiratoryRateSleepSummary. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireRespiratoryRateSleepSummary = {
    readonly [field: string]: unknown;
    /** Native remSleepStats field; preserve its source meaning. */
    readonly "remSleepStats"?: GoogleHealthWireRespiratoryRateSleepSummaryStatistics;
    /** Native fullSleepStats field; preserve its source meaning. */
    readonly "fullSleepStats"?: GoogleHealthWireRespiratoryRateSleepSummaryStatistics;
    /** Native deepSleepStats field; preserve its source meaning. */
    readonly "deepSleepStats"?: GoogleHealthWireRespiratoryRateSleepSummaryStatistics;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sampleTime"?: GoogleHealthWireObservationSampleTime;
    /** Native lightSleepStats field; preserve its source meaning. */
    readonly "lightSleepStats"?: GoogleHealthWireRespiratoryRateSleepSummaryStatistics;
};
/** Native schema HeartBeat. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireHeartBeat = {
    readonly [field: string]: unknown;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "physicalTime"?: string;
    /** Native google-duration representation. */
    readonly "utcOffset"?: string;
    /** Native int32 representation. Documented units/context: millisecond, minute. */
    readonly "beatsPerMinute"?: number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. Provider read-only field. */
    readonly "civilTime"?: GoogleHealthWireCivilDateTime;
};
/** Native schema DateTime. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireDateTime = {
    readonly [field: string]: unknown;
    /** Native int32 representation. Documented units/context: nanosecond, second. */
    readonly "nanos"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: minute, hour. */
    readonly "minutes"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: hour. */
    readonly "hours"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "year"?: number | `${bigint}`;
    /** Native google-duration representation. Documented units/context: second, hour. */
    readonly "utcOffset"?: string;
    /** Native int32 representation. */
    readonly "day"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "month"?: number | `${bigint}`;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timeZone"?: GoogleHealthWireTimeZone;
    /** Native int32 representation. Documented units/context: second, minute. */
    readonly "seconds"?: number | `${bigint}`;
};
/** Native schema ReconciledDataPoint. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireReconciledDataPoint = {
    readonly [field: string]: unknown;
    /** Native floors field; preserve its source meaning. */
    readonly "floors"?: GoogleHealthWireFloors;
    /** Native dailyHeartRateZones field; preserve its source meaning. */
    readonly "dailyHeartRateZones"?: GoogleHealthWireDailyHeartRateZones;
    /** Native dailyVo2Max field; preserve its source meaning. */
    readonly "dailyVo2Max"?: GoogleHealthWireDailyVO2Max;
    /** Native steps field; preserve its source meaning. */
    readonly "steps"?: GoogleHealthWireSteps;
    /** Native activeEnergyBurned field; preserve its source meaning. */
    readonly "activeEnergyBurned"?: GoogleHealthWireActiveEnergyBurned;
    /** Native weight field; preserve its source meaning. */
    readonly "weight"?: GoogleHealthWireWeight;
    /** Native dailyRestingHeartRate field; preserve its source meaning. */
    readonly "dailyRestingHeartRate"?: GoogleHealthWireDailyRestingHeartRate;
    /** Documented units/context: minute. */
    readonly "activeZoneMinutes"?: GoogleHealthWireActiveZoneMinutes;
    /** Native exercise field; preserve its source meaning. */
    readonly "exercise"?: GoogleHealthWireExercise;
    /** Native basalEnergyBurned field; preserve its source meaning. */
    readonly "basalEnergyBurned"?: GoogleHealthWireBasalEnergyBurned;
    /** Native altitude field; preserve its source meaning. */
    readonly "altitude"?: GoogleHealthWireAltitude;
    /** Native activityLevel field; preserve its source meaning. */
    readonly "activityLevel"?: GoogleHealthWireActivityLevel;
    /** Documented units/context: minute. */
    readonly "activeMinutes"?: GoogleHealthWireActiveMinutes;
    /** Native bodyFat field; preserve its source meaning. */
    readonly "bodyFat"?: GoogleHealthWireBodyFat;
    /** Native bloodGlucose field; preserve its source meaning. */
    readonly "bloodGlucose"?: GoogleHealthWireBloodGlucose;
    /** Native swimLengthsData field; preserve its source meaning. */
    readonly "swimLengthsData"?: GoogleHealthWireSwimLengthsData;
    /** Native oxygenSaturation field; preserve its source meaning. */
    readonly "oxygenSaturation"?: GoogleHealthWireOxygenSaturation;
    /** Native sedentaryPeriod field; preserve its source meaning. */
    readonly "sedentaryPeriod"?: GoogleHealthWireSedentaryPeriod;
    /** Native dataPointName field; preserve its source meaning. */
    readonly "dataPointName"?: string;
    /** Native distance field; preserve its source meaning. */
    readonly "distance"?: GoogleHealthWireDistance;
    /** Native dailyOxygenSaturation field; preserve its source meaning. */
    readonly "dailyOxygenSaturation"?: GoogleHealthWireDailyOxygenSaturation;
    /** Native heartRateVariability field; preserve its source meaning. */
    readonly "heartRateVariability"?: GoogleHealthWireHeartRateVariability;
    /** Native dailyRespiratoryRate field; preserve its source meaning. */
    readonly "dailyRespiratoryRate"?: GoogleHealthWireDailyRespiratoryRate;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timeInHeartRateZone"?: GoogleHealthWireTimeInHeartRateZone;
    /** Native coreBodyTemperature field; preserve its source meaning. */
    readonly "coreBodyTemperature"?: GoogleHealthWireCoreBodyTemperature;
    /** Native runVo2Max field; preserve its source meaning. */
    readonly "runVo2Max"?: GoogleHealthWireRunVO2Max;
    /** Native sleep field; preserve its source meaning. */
    readonly "sleep"?: GoogleHealthWireSleep;
    /** Native nutritionLog field; preserve its source meaning. */
    readonly "nutritionLog"?: GoogleHealthWireNutritionLog;
    /** Native vo2Max field; preserve its source meaning. */
    readonly "vo2Max"?: GoogleHealthWireVO2Max;
    /** Native dailyHeartRateVariability field; preserve its source meaning. */
    readonly "dailyHeartRateVariability"?: GoogleHealthWireDailyHeartRateVariability;
    /** Native height field; preserve its source meaning. */
    readonly "height"?: GoogleHealthWireHeight;
    /** Native dailySleepTemperatureDerivations field; preserve its source meaning. */
    readonly "dailySleepTemperatureDerivations"?: GoogleHealthWireDailySleepTemperatureDerivations;
    /** Native respiratoryRateSleepSummary field; preserve its source meaning. */
    readonly "respiratoryRateSleepSummary"?: GoogleHealthWireRespiratoryRateSleepSummary;
    /** Native heartRate field; preserve its source meaning. */
    readonly "heartRate"?: GoogleHealthWireHeartRate;
    /** Native hydrationLog field; preserve its source meaning. */
    readonly "hydrationLog"?: GoogleHealthWireHydrationLog;
};
/** Native schema TimeOfDay. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireTimeOfDay = {
    readonly [field: string]: unknown;
    /** Native int32 representation. Documented units/context: hour. */
    readonly "hours"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: nanosecond, second. */
    readonly "nanos"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: minute, hour. */
    readonly "minutes"?: number | `${bigint}`;
    /** Native int32 representation. Documented units/context: second, minute. */
    readonly "seconds"?: number | `${bigint}`;
};
/** Native schema Application. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireApplication = {
    readonly [field: string]: unknown;
    /** Provider read-only field. */
    readonly "googleWebClientId"?: string;
    /** Provider read-only field. */
    readonly "packageName"?: string;
    /** Provider read-only field. */
    readonly "webClientId"?: string;
};
/** Native schema SleepStage. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireSleepStage = {
    readonly [field: string]: unknown;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startTime"?: string;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "endTime"?: string;
    /** Native type field; preserve its source meaning. */
    readonly "type"?: "SLEEP_STAGE_TYPE_UNSPECIFIED" | "AWAKE" | "LIGHT" | "DEEP" | "REM" | "ASLEEP" | "RESTLESS" | (string & {});
    /** Native google-duration representation. */
    readonly "endUtcOffset"?: string;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. Provider read-only field. */
    readonly "createTime"?: string;
    /** Native google-duration representation. */
    readonly "startUtcOffset"?: string;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. Provider read-only field. */
    readonly "updateTime"?: string;
};
/** Native schema DailySleepTemperatureDerivations. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireDailySleepTemperatureDerivations = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "baselineTemperatureCelsius"?: number;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: GoogleHealthWireDate;
    /** Native double representation. */
    readonly "nightlyTemperatureCelsius"?: number;
    /** Native double representation. */
    readonly "relativeNightlyStddev30dCelsius"?: number;
};
/** Native schema Distance. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireDistance = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "millimeters"?: string;
    /** Native interval field; preserve its source meaning. */
    readonly "interval"?: GoogleHealthWireObservationTimeInterval;
};
/** Native schema DailyRestingHeartRate. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireDailyRestingHeartRate = {
    readonly [field: string]: unknown;
    /** Native dailyRestingHeartRateMetadata field; preserve its source meaning. */
    readonly "dailyRestingHeartRateMetadata"?: GoogleHealthWireDailyRestingHeartRateMetadata;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: GoogleHealthWireDate;
    /** Native int64 representation. Documented units/context: minute. */
    readonly "beatsPerMinute"?: string;
};
/** Native schema SubscriberConfig. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireSubscriberConfig = {
    readonly [field: string]: unknown;
    /** Native subscriptionCreatePolicy field; preserve its source meaning. */
    readonly "subscriptionCreatePolicy"?: "SUBSCRIPTION_CREATE_POLICY_UNSPECIFIED" | "AUTOMATIC" | "MANUAL" | (string & {});
    /** Native dataTypes field; preserve its source meaning. */
    readonly "dataTypes"?: readonly (string)[];
};
/** Native schema HttpHeader. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireHttpHeader = {
    readonly [field: string]: unknown;
    /** Native key field; preserve its source meaning. */
    readonly "key"?: string;
    /** Native value field; preserve its source meaning. */
    readonly "value"?: string;
};
/** Native schema ActivityLevelRollupByActivityLevelType. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireActivityLevelRollupByActivityLevelType = {
    readonly [field: string]: unknown;
    /** Native activityLevelType field; preserve its source meaning. */
    readonly "activityLevelType"?: "ACTIVITY_LEVEL_TYPE_UNSPECIFIED" | "SEDENTARY" | "LIGHTLY_ACTIVE" | "MODERATELY_ACTIVE" | "VERY_ACTIVE" | (string & {});
    /** Native google-duration representation. */
    readonly "totalDuration"?: string;
};
/** Native schema OxygenSaturation. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireOxygenSaturation = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sampleTime"?: GoogleHealthWireObservationSampleTime;
    /** Native double representation. */
    readonly "percentage"?: number;
};
/** Native schema HttpBody. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireHttpBody = {
    readonly [field: string]: unknown;
    /** Native byte representation. */
    readonly "data"?: string;
    /** Native extensions field; preserve its source meaning. */
    readonly "extensions"?: readonly ({
        readonly [field: string]: unknown;
    })[];
    /** Native contentType field; preserve its source meaning. */
    readonly "contentType"?: string;
};
/** Native schema GoogleDevicesandservicesHealthV4WebhookNotificationCloudLog. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireGoogleDevicesandservicesHealthV4WebhookNotificationCloudLog = {
    readonly [field: string]: unknown;
    /** Native httpResponse field; preserve its source meaning. */
    readonly "httpResponse"?: GoogleHealthWireHttpResponse;
};
/** Native schema TimeInHeartRateZone. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireTimeInHeartRateZone = {
    readonly [field: string]: unknown;
    /** Native interval field; preserve its source meaning. */
    readonly "interval"?: GoogleHealthWireObservationTimeInterval;
    /** Native heartRateZoneType field; preserve its source meaning. */
    readonly "heartRateZoneType"?: "HEART_RATE_ZONE_TYPE_UNSPECIFIED" | "LIGHT" | "MODERATE" | "VIGOROUS" | "PEAK" | (string & {});
};
/** Native schema GoogleDevicesandservicesHealthV4betaUser. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireGoogleDevicesandservicesHealthV4betaUser = {
    readonly [field: string]: unknown;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
};
/** Native schema DailyRespiratoryRate. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireDailyRespiratoryRate = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: GoogleHealthWireDate;
    /** Native double representation. Documented units/context: minute. */
    readonly "breathsPerMinute"?: number;
};
/** Native schema DailyVO2Max. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireDailyVO2Max = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "vo2Max"?: number;
    /** Native estimated field; preserve its source meaning. */
    readonly "estimated"?: boolean;
    /** Native cardioFitnessLevel field; preserve its source meaning. */
    readonly "cardioFitnessLevel"?: "CARDIO_FITNESS_LEVEL_UNSPECIFIED" | "POOR" | "FAIR" | "AVERAGE" | "GOOD" | "VERY_GOOD" | "EXCELLENT" | (string & {});
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: GoogleHealthWireDate;
    /** Native double representation. */
    readonly "vo2MaxCovariance"?: number;
};
/** Native schema FoodMeasurementUnit. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireFoodMeasurementUnit = {
    readonly [field: string]: unknown;
    /** Native displayName field; preserve its source meaning. */
    readonly "displayName"?: string;
    /** Native pluralDisplayName field; preserve its source meaning. */
    readonly "pluralDisplayName"?: string;
};
/** Native schema BloodGlucoseRollupValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireBloodGlucoseRollupValue = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "bloodGlucoseMilligramsPerDeciliterAvg"?: number;
};
/** Native schema BloodGlucose. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireBloodGlucose = {
    readonly [field: string]: unknown;
    /** Native mealType field; preserve its source meaning. */
    readonly "mealType"?: "MEAL_TYPE_UNSPECIFIED" | "BREAKFAST" | "LUNCH" | "DINNER" | "SNACK" | (string & {});
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sampleTime"?: GoogleHealthWireObservationSampleTime;
    /** Native measurementTiming field; preserve its source meaning. */
    readonly "measurementTiming"?: "MEASUREMENT_TIMING_UNSPECIFIED" | "AFTER_MEAL" | "BEFORE_MEAL" | "FASTING" | "GENERAL" | "BEFORE_BED" | "OVER_NIGHT" | (string & {});
    /** Native double representation. */
    readonly "bloodGlucoseMilligramsPerDeciliter"?: number;
    /** Native specimen field; preserve its source meaning. */
    readonly "specimen"?: "SPECIMEN_UNSPECIFIED" | "CAPILLARY_BLOOD" | "INTERSTITIAL_FLUID" | "PLASMA" | "SERUM" | "TEARS" | "WHOLE_BLOOD" | (string & {});
    /** Native notes field; preserve its source meaning. */
    readonly "notes"?: string;
    /** Native measurementSource field; preserve its source meaning. */
    readonly "measurementSource"?: "MEASUREMENT_SOURCE_UNSPECIFIED" | "SELF_MONITORING_BLOOD_GLUCOSE" | "CONTINUOUS_GLUCOSE_MONITORING" | "LAB_TEST" | (string & {});
};
/** Native schema ExerciseMetadata. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireExerciseMetadata = {
    readonly [field: string]: unknown;
    /** Native hasGps field; preserve its source meaning. */
    readonly "hasGps"?: boolean;
    /** Native int64 representation. */
    readonly "poolLengthMillimeters"?: string;
};
/** Native schema Food. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireFood = {
    readonly [field: string]: unknown;
    /** Native energyMax field; preserve its source meaning. */
    readonly "energyMax"?: GoogleHealthWireEnergyQuantity;
    /** Native description field; preserve its source meaning. */
    readonly "description"?: string;
    /** Native nutrients field; preserve its source meaning. */
    readonly "nutrients"?: readonly (GoogleHealthWireNutrientQuantity)[];
    /** Native totalCarbohydrate field; preserve its source meaning. */
    readonly "totalCarbohydrate"?: GoogleHealthWireWeightQuantity;
    /** Native languageCode field; preserve its source meaning. */
    readonly "languageCode"?: string;
    /** Native brand field; preserve its source meaning. */
    readonly "brand"?: string;
    /** Native displayName field; preserve its source meaning. */
    readonly "displayName"?: string;
    /** Native energyMin field; preserve its source meaning. */
    readonly "energyMin"?: GoogleHealthWireEnergyQuantity;
    /** Native energyAvg field; preserve its source meaning. */
    readonly "energyAvg"?: GoogleHealthWireEnergyQuantity;
    /** Native mealType field; preserve its source meaning. */
    readonly "mealType"?: "MEAL_TYPE_UNSPECIFIED" | "BEFORE_BREAKFAST" | "BREAKFAST" | "BEFORE_LUNCH" | "LUNCH" | "BEFORE_DINNER" | "DINNER" | "AFTER_DINNER" | "SNACK" | "ANYTIME" | (string & {});
    /** Native totalFat field; preserve its source meaning. */
    readonly "totalFat"?: GoogleHealthWireWeightQuantity;
    /** Native servings field; preserve its source meaning. */
    readonly "servings"?: readonly (GoogleHealthWireFoodServing)[];
    /** Native accessLevel field; preserve its source meaning. */
    readonly "accessLevel"?: "FOOD_ACCESS_LEVEL_UNSPECIFIED" | "FOOD_ACCESS_LEVEL_PUBLIC" | "FOOD_ACCESS_LEVEL_PRIVATE" | (string & {});
    /** Native energyFromFat field; preserve its source meaning. */
    readonly "energyFromFat"?: GoogleHealthWireEnergyQuantity;
    /** Native defaultServing field; preserve its source meaning. */
    readonly "defaultServing"?: GoogleHealthWireFoodServing;
};
/** Native schema TimeInHeartRateZoneRollupValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireTimeInHeartRateZoneRollupValue = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timeInHeartRateZones"?: readonly (GoogleHealthWireTimeInHeartRateZoneValue)[];
};
/** Native schema BasalEnergyBurned. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireBasalEnergyBurned = {
    readonly [field: string]: unknown;
    /** Native double representation. Documented units/context: kilocalorie. */
    readonly "kcal"?: number;
    /** Native interval field; preserve its source meaning. */
    readonly "interval"?: GoogleHealthWireObservationTimeInterval;
};
/** Native schema ActivityLevel. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireActivityLevel = {
    readonly [field: string]: unknown;
    /** Native activityLevelType field; preserve its source meaning. */
    readonly "activityLevelType"?: "ACTIVITY_LEVEL_TYPE_UNSPECIFIED" | "SEDENTARY" | "LIGHTLY_ACTIVE" | "MODERATELY_ACTIVE" | "VERY_ACTIVE" | (string & {});
    /** Native interval field; preserve its source meaning. */
    readonly "interval"?: GoogleHealthWireObservationTimeInterval;
};
/** Native schema HeartRateMetadata. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireHeartRateMetadata = {
    readonly [field: string]: unknown;
    /** Native motionContext field; preserve its source meaning. */
    readonly "motionContext"?: "MOTION_CONTEXT_UNSPECIFIED" | "ACTIVE" | "SEDENTARY" | (string & {});
    /** Native sensorLocation field; preserve its source meaning. */
    readonly "sensorLocation"?: "SENSOR_LOCATION_UNSPECIFIED" | "CHEST" | "WRIST" | "FINGER" | "HAND" | "EAR_LOBE" | "FOOT" | (string & {});
};
/** Native schema ActiveMinutesByActivityLevel. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireActiveMinutesByActivityLevel = {
    readonly [field: string]: unknown;
    /** Native int64 representation. Documented units/context: minute. */
    readonly "activeMinutes"?: string;
    /** Native activityLevel field; preserve its source meaning. */
    readonly "activityLevel"?: "ACTIVITY_LEVEL_UNSPECIFIED" | "LIGHT" | "MODERATE" | "VIGOROUS" | (string & {});
};
/** Native schema CoreBodyTemperature. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireCoreBodyTemperature = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "temperatureCelsius"?: number;
    /** Native id field; preserve its source meaning. */
    readonly "id"?: string;
    /** Native measurementLocation field; preserve its source meaning. */
    readonly "measurementLocation"?: "MEASUREMENT_LOCATION_UNSPECIFIED" | "OTHER" | "ARMPIT" | "BODY" | "EAR" | "FINGER" | "GASTRO_INTESTINAL" | "MOUTH" | "RECTUM" | "TOE" | "EAR_DRUM" | "TEMPORAL_ARTERY" | "FOREHEAD" | "URINARY_BLADDER" | "NASAL" | "NASOPHARYNGEAL" | "WRIST" | "VAGINA" | (string & {});
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sampleTime"?: GoogleHealthWireObservationSampleTime;
};
/** Native schema Moods. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireMoods = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sampleTime"?: GoogleHealthWireObservationSampleTime;
    /** Native valences field; preserve its source meaning. */
    readonly "valences"?: readonly ("VALENCE_UNSPECIFIED" | "UNPLEASANT" | "BASELINE" | "PLEASANT" | (string & {}))[];
    /** Native moods field; preserve its source meaning. */
    readonly "moods"?: readonly ("MOOD_UNSPECIFIED" | "AMAZED" | "AMUSED" | "ANGRY" | "ANNOYED" | "ANXIOUS" | "HAPPY" | "CONTENT" | "SAD" | "WORRIED" | "FRUSTRATED" | "EXCITED" | "CALM" | "STRESSED" | "ASHAMED" | "BRAVE" | "CONFIDENT" | "DISAPPOINTED" | "DISCOURAGED" | "DISGUSTED" | "DRAINED" | "EMBARRASSED" | "GRATEFUL" | "GUILTY" | "HOPEFUL" | "HOPELESS" | "INDIFFERENT" | "IRRITATED" | "JEALOUS" | "JOYFUL" | "LONELY" | "OVERWHELMED" | "PASSIONATE" | "PEACEFUL" | "PROUD" | "RELIEVED" | "SATISFIED" | "SCARED" | "SURPRISED" | "ENERGIZED" | "FATIGUED" | "VERY_CALM" | "VERY_STRESSED" | "NEUTRAL" | "AFRAID" | "HURTING" | "BORED" | "BITTER" | "ENVIOUS" | "CONFUSED" | "CURIOUS" | "AWESTRUCK" | "INSPIRED" | "LONGING" | "ACCOMPLISHED" | "LOVING" | "COMPASSIONATE" | "DEPRESSED" | "GOOD" | "LOW_ENERGY" | "OBSESSIVE_THOUGHTS" | "PANIC" | "PLAYFUL" | "PLEASED" | "SENSITIVE" | "SLEEPY" | "SWINGS" | "UNHAPPY" | "VERY_SELF_CRITICAL" | (string & {}))[];
};
/** Native schema Settings. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireSettings = {
    readonly [field: string]: unknown;
    /** Native heightUnit field; preserve its source meaning. */
    readonly "heightUnit"?: "HEIGHT_UNIT_UNSPECIFIED" | "HEIGHT_UNIT_INCHES" | "HEIGHT_UNIT_CENTIMETERS" | (string & {});
    /** Provider read-only field. */
    readonly "foodLanguageCode"?: string;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native autoStrideEnabled field; preserve its source meaning. */
    readonly "autoStrideEnabled"?: boolean;
    /** Native google-duration representation. */
    readonly "utcOffset"?: string;
    /** Native strideLengthWalkingType field; preserve its source meaning. */
    readonly "strideLengthWalkingType"?: "STRIDE_LENGTH_TYPE_UNSPECIFIED" | "STRIDE_LENGTH_TYPE_DEFAULT" | "STRIDE_LENGTH_TYPE_MANUAL" | "STRIDE_LENGTH_TYPE_AUTO" | (string & {});
    /** Native languageLocale field; preserve its source meaning. */
    readonly "languageLocale"?: string;
    /** Native strideLengthRunningType field; preserve its source meaning. */
    readonly "strideLengthRunningType"?: "STRIDE_LENGTH_TYPE_UNSPECIFIED" | "STRIDE_LENGTH_TYPE_DEFAULT" | "STRIDE_LENGTH_TYPE_MANUAL" | "STRIDE_LENGTH_TYPE_AUTO" | (string & {});
    /** Native weightUnit field; preserve its source meaning. */
    readonly "weightUnit"?: "WEIGHT_UNIT_UNSPECIFIED" | "WEIGHT_UNIT_POUNDS" | "WEIGHT_UNIT_STONE" | "WEIGHT_UNIT_KILOGRAMS" | (string & {});
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timeZone"?: string;
    /** Native waterUnit field; preserve its source meaning. */
    readonly "waterUnit"?: "WATER_UNIT_UNSPECIFIED" | "WATER_UNIT_ML" | "WATER_UNIT_FL_OZ" | "WATER_UNIT_CUP" | (string & {});
    /** Native temperatureUnit field; preserve its source meaning. */
    readonly "temperatureUnit"?: "TEMPERATURE_UNIT_UNSPECIFIED" | "TEMPERATURE_UNIT_CELSIUS" | "TEMPERATURE_UNIT_FAHRENHEIT" | (string & {});
    /** Native distanceUnit field; preserve its source meaning. */
    readonly "distanceUnit"?: "DISTANCE_UNIT_UNSPECIFIED" | "DISTANCE_UNIT_MILES" | "DISTANCE_UNIT_KILOMETERS" | (string & {});
    /** Native swimUnit field; preserve its source meaning. */
    readonly "swimUnit"?: "SWIM_UNIT_UNSPECIFIED" | "SWIM_UNIT_METERS" | "SWIM_UNIT_YARDS" | (string & {});
    /** Native glucoseUnit field; preserve its source meaning. */
    readonly "glucoseUnit"?: "GLUCOSE_UNIT_UNSPECIFIED" | "GLUCOSE_UNIT_MG_DL" | "GLUCOSE_UNIT_MMOL_L" | (string & {});
};
/** Native schema IrnProfile. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireIrnProfile = {
    readonly [field: string]: unknown;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "onboardingStatus"?: boolean;
    /** Source-defined status/quality/score; not a cross-device clinical scale. */
    readonly "enrollmentStatus"?: boolean;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. Provider read-only field. */
    readonly "updateTime"?: string;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
};
/** Native schema ActiveEnergyBurned. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireActiveEnergyBurned = {
    readonly [field: string]: unknown;
    /** Native interval field; preserve its source meaning. */
    readonly "interval"?: GoogleHealthWireObservationTimeInterval;
    /** Native double representation. Documented units/context: kilocalorie. */
    readonly "kcal"?: number;
};
/** Native schema Height. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireHeight = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sampleTime"?: GoogleHealthWireObservationSampleTime;
    /** Native int64 representation. */
    readonly "heightMillimeters"?: string;
};
/** Native schema HeartRateVariability. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireHeartRateVariability = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sampleTime"?: GoogleHealthWireObservationSampleTime;
    /** Native double representation. */
    readonly "standardDeviationMilliseconds"?: number;
    /** Native double representation. */
    readonly "rootMeanSquareOfSuccessiveDifferencesMilliseconds"?: number;
    /** Native metadata field; preserve its source meaning. */
    readonly "metadata"?: GoogleHealthWireHeartRateVariabilityMetadata;
};
/** Native schema Identity. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireIdentity = {
    readonly [field: string]: unknown;
    /** Provider read-only field. */
    readonly "legacyUserId"?: string;
    /** Provider read-only field. */
    readonly "healthUserId"?: string;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
};
/** Native schema VolumeQuantity. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireVolumeQuantity = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "milliliters"?: number;
    /** Native userProvidedUnit field; preserve its source meaning. */
    readonly "userProvidedUnit"?: "VOLUME_UNIT_UNSPECIFIED" | "CUP_IMPERIAL" | "CUP_US" | "FLUID_OUNCE_IMPERIAL" | "FLUID_OUNCE_US" | "LITER" | "MILLILITER" | "PINT_IMPERIAL" | "PINT_US" | (string & {});
};
/** Native schema ReconcileDataPointsResponse. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireReconcileDataPointsResponse = {
    readonly [field: string]: unknown;
    /** Native dataPoints field; preserve its source meaning. */
    readonly "dataPoints"?: readonly (GoogleHealthWireReconciledDataPoint)[];
    /** Native nextPageToken field; preserve its source meaning. */
    readonly "nextPageToken"?: string;
};
/** Native schema ExportExerciseTcxResponse. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireExportExerciseTcxResponse = {
    readonly [field: string]: unknown;
    /** Native tcxData field; preserve its source meaning. */
    readonly "tcxData"?: string;
};
/** Native schema MedicalDeviceInfo. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireMedicalDeviceInfo = {
    readonly [field: string]: unknown;
    /** Provider read-only field. */
    readonly "serviceVersion"?: string;
    /** Provider read-only field. */
    readonly "firmwareVersion"?: string;
    /** Provider read-only field. */
    readonly "featureVersion"?: string;
    /** Provider read-only field. */
    readonly "algorithmVersion"?: string;
    /** Provider read-only field. */
    readonly "deviceModel"?: string;
};
/** Native schema OutOfBedSegment. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireOutOfBedSegment = {
    readonly [field: string]: unknown;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startTime"?: string;
    /** Native google-duration representation. */
    readonly "endUtcOffset"?: string;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "endTime"?: string;
    /** Native google-duration representation. */
    readonly "startUtcOffset"?: string;
};
/** Native schema ActiveMinutesRollupByActivityLevel. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireActiveMinutesRollupByActivityLevel = {
    readonly [field: string]: unknown;
    /** Native activityLevel field; preserve its source meaning. */
    readonly "activityLevel"?: "ACTIVITY_LEVEL_UNSPECIFIED" | "LIGHT" | "MODERATE" | "VIGOROUS" | (string & {});
    /** Native int64 representation. Documented units/context: minute. */
    readonly "activeMinutesSum"?: string;
};
/** Native schema MetricsSummary. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireMetricsSummary = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "elevationGainMillimeters"?: number;
    /** Native int64 representation. Documented units/context: minute. */
    readonly "activeZoneMinutes"?: string;
    /** Native double representation. */
    readonly "runVo2Max"?: number;
    /** Native double representation. Documented units/context: second. */
    readonly "averagePaceSecondsPerMeter"?: number;
    /** Native int64 representation. */
    readonly "steps"?: string;
    /** Native mobilityMetrics field; preserve its source meaning. */
    readonly "mobilityMetrics"?: GoogleHealthWireMobilityMetrics;
    /** Native double representation. Documented units/context: second. */
    readonly "averageSpeedMillimetersPerSecond"?: number;
    /** Native int64 representation. */
    readonly "averageHeartRateBeatsPerMinute"?: string;
    /** Native double representation. */
    readonly "distanceMillimeters"?: number;
    /** Native double representation. */
    readonly "totalSwimLengths"?: number;
    /** Native double representation. */
    readonly "caloriesKcal"?: number;
    /** Native heartRateZoneDurations field; preserve its source meaning. */
    readonly "heartRateZoneDurations"?: GoogleHealthWireTimeInHeartRateZones;
};
/** Native schema ActiveZoneMinutesRollupValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireActiveZoneMinutesRollupValue = {
    readonly [field: string]: unknown;
    /** Native int64 representation. Documented units/context: minute. */
    readonly "sumInFatBurnHeartZone"?: string;
    /** Native int64 representation. Documented units/context: minute. */
    readonly "sumInCardioHeartZone"?: string;
    /** Native int64 representation. Documented units/context: minute. */
    readonly "sumInPeakHeartZone"?: string;
};
/** Native schema DailyHeartRateZones. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireDailyHeartRateZones = {
    readonly [field: string]: unknown;
    /** Native heartRateZones field; preserve its source meaning. */
    readonly "heartRateZones"?: readonly (GoogleHealthWireHeartRateZone)[];
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: GoogleHealthWireDate;
};
/** Native schema StepsRollupValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireStepsRollupValue = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "countSum"?: string;
};
/** Native schema Serving. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireServing = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "amount"?: number;
    /** Provider read-only field. */
    readonly "foodMeasurementUnitDisplayName"?: string;
    /** Native foodMeasurementUnit field; preserve its source meaning. */
    readonly "foodMeasurementUnit"?: string;
};
/** Native schema Subscription. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireSubscription = {
    readonly [field: string]: unknown;
    /** Native dataTypes field; preserve its source meaning. */
    readonly "dataTypes"?: readonly (string)[];
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native user field; preserve its source meaning. */
    readonly "user"?: string;
};
/** Native schema HeartRateRollupValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireHeartRateRollupValue = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "beatsPerMinuteMax"?: number;
    /** Native double representation. */
    readonly "beatsPerMinuteAvg"?: number;
    /** Native double representation. */
    readonly "beatsPerMinuteMin"?: number;
};
/** Native schema SwimLengthsDataRollupValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireSwimLengthsDataRollupValue = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "strokeCountSum"?: string;
};
/** Native schema ActiveZoneMinutes. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireActiveZoneMinutes = {
    readonly [field: string]: unknown;
    /** Native int64 representation. Documented units/context: minute. */
    readonly "activeZoneMinutes"?: string;
    /** Documented units/context: minute. */
    readonly "heartRateZone"?: "HEART_RATE_ZONE_UNSPECIFIED" | "FAT_BURN" | "CARDIO" | "PEAK" | (string & {});
    /** Native interval field; preserve its source meaning. */
    readonly "interval"?: GoogleHealthWireObservationTimeInterval;
};
/** Native schema IrregularRhythmNotification. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireIrregularRhythmNotification = {
    readonly [field: string]: unknown;
    /** Native interval field; preserve its source meaning. */
    readonly "interval"?: GoogleHealthWireSessionTimeInterval;
    /** Provider read-only field. */
    readonly "medicalDeviceInfo"?: GoogleHealthWireMedicalDeviceInfo;
    /** Native alertWindows field; preserve its source meaning. */
    readonly "alertWindows"?: readonly (GoogleHealthWireAlertWindow)[];
};
/** Native schema GoogleDevicesandservicesHealthV4DataType. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireGoogleDevicesandservicesHealthV4DataType = {
    readonly [field: string]: unknown;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
};
/** Native schema SedentaryPeriodRollupValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireSedentaryPeriodRollupValue = {
    readonly [field: string]: unknown;
    /** Native google-duration representation. */
    readonly "durationSum"?: string;
};
/** Native schema SessionTimeInterval. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireSessionTimeInterval = {
    readonly [field: string]: unknown;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "endTime"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. Provider read-only field. */
    readonly "civilEndTime"?: GoogleHealthWireCivilDateTime;
    /** Native google-duration representation. */
    readonly "endUtcOffset"?: string;
    /** Native google-duration representation. */
    readonly "startUtcOffset"?: string;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startTime"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. Provider read-only field. */
    readonly "civilStartTime"?: GoogleHealthWireCivilDateTime;
};
/** Native schema Operation. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireOperation = {
    readonly [field: string]: unknown;
    /** Native error field; preserve its source meaning. */
    readonly "error"?: GoogleHealthWireStatus;
    /** Native metadata field; preserve its source meaning. */
    readonly "metadata"?: {
        readonly [field: string]: unknown;
    };
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native done field; preserve its source meaning. */
    readonly "done"?: boolean;
    /** Native response field; preserve its source meaning. */
    readonly "response"?: {
        readonly [field: string]: unknown;
    };
};
/** Native schema ObservationTimeInterval. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireObservationTimeInterval = {
    readonly [field: string]: unknown;
    /** Native google-duration representation. */
    readonly "endUtcOffset"?: string;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "endTime"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. Provider read-only field. */
    readonly "civilEndTime"?: GoogleHealthWireCivilDateTime;
    /** Preserve the source clock/offset; no UTC or sampling inference. Provider read-only field. */
    readonly "civilStartTime"?: GoogleHealthWireCivilDateTime;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "startTime"?: string;
    /** Native google-duration representation. */
    readonly "startUtcOffset"?: string;
};
/** Native schema DailyRollUpDataPointsResponse. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireDailyRollUpDataPointsResponse = {
    readonly [field: string]: unknown;
    /** Native rollupDataPoints field; preserve its source meaning. */
    readonly "rollupDataPoints"?: readonly (GoogleHealthWireDailyRollupDataPoint)[];
    /** Native nextPageToken field; preserve its source meaning. */
    readonly "nextPageToken"?: string;
};
/** Native schema RollUpDataPointsResponse. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireRollUpDataPointsResponse = {
    readonly [field: string]: unknown;
    /** Native nextPageToken field; preserve its source meaning. */
    readonly "nextPageToken"?: string;
    /** Native rollupDataPoints field; preserve its source meaning. */
    readonly "rollupDataPoints"?: readonly (GoogleHealthWireRollupDataPoint)[];
};
/** Native schema DataPoint. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireDataPoint = {
    readonly [field: string]: unknown;
    /** Native activityLevel field; preserve its source meaning. */
    readonly "activityLevel"?: GoogleHealthWireActivityLevel;
    /** Native basalEnergyBurned field; preserve its source meaning. */
    readonly "basalEnergyBurned"?: GoogleHealthWireBasalEnergyBurned;
    /** Native sedentaryPeriod field; preserve its source meaning. */
    readonly "sedentaryPeriod"?: GoogleHealthWireSedentaryPeriod;
    /** Native height field; preserve its source meaning. */
    readonly "height"?: GoogleHealthWireHeight;
    /** Native steps field; preserve its source meaning. */
    readonly "steps"?: GoogleHealthWireSteps;
    /** Native vo2Max field; preserve its source meaning. */
    readonly "vo2Max"?: GoogleHealthWireVO2Max;
    /** Native dailyRestingHeartRate field; preserve its source meaning. */
    readonly "dailyRestingHeartRate"?: GoogleHealthWireDailyRestingHeartRate;
    /** Native moods field; preserve its source meaning. */
    readonly "moods"?: GoogleHealthWireMoods;
    /** Native hydrationLog field; preserve its source meaning. */
    readonly "hydrationLog"?: GoogleHealthWireHydrationLog;
    /** Native dailySleepTemperatureDerivations field; preserve its source meaning. */
    readonly "dailySleepTemperatureDerivations"?: GoogleHealthWireDailySleepTemperatureDerivations;
    /** Native respiratoryRateSleepSummary field; preserve its source meaning. */
    readonly "respiratoryRateSleepSummary"?: GoogleHealthWireRespiratoryRateSleepSummary;
    /** Documented units/context: minute. */
    readonly "activeMinutes"?: GoogleHealthWireActiveMinutes;
    /** Native oxygenSaturation field; preserve its source meaning. */
    readonly "oxygenSaturation"?: GoogleHealthWireOxygenSaturation;
    /** Native symptoms field; preserve its source meaning. */
    readonly "symptoms"?: GoogleHealthWireSymptoms;
    /** Native dailyHeartRateVariability field; preserve its source meaning. */
    readonly "dailyHeartRateVariability"?: GoogleHealthWireDailyHeartRateVariability;
    /** Native bodyFat field; preserve its source meaning. */
    readonly "bodyFat"?: GoogleHealthWireBodyFat;
    /** Native distance field; preserve its source meaning. */
    readonly "distance"?: GoogleHealthWireDistance;
    /** Native nutritionLog field; preserve its source meaning. */
    readonly "nutritionLog"?: GoogleHealthWireNutritionLog;
    /** Native dataSource field; preserve its source meaning. */
    readonly "dataSource"?: GoogleHealthWireDataSource;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "timeInHeartRateZone"?: GoogleHealthWireTimeInHeartRateZone;
    /** Native coreBodyTemperature field; preserve its source meaning. */
    readonly "coreBodyTemperature"?: GoogleHealthWireCoreBodyTemperature;
    /** Native irregularRhythmNotification field; preserve its source meaning. */
    readonly "irregularRhythmNotification"?: GoogleHealthWireIrregularRhythmNotification;
    /** Documented units/context: minute. */
    readonly "activeZoneMinutes"?: GoogleHealthWireActiveZoneMinutes;
    /** Native runVo2Max field; preserve its source meaning. */
    readonly "runVo2Max"?: GoogleHealthWireRunVO2Max;
    /** Native foodMeasurementUnit field; preserve its source meaning. */
    readonly "foodMeasurementUnit"?: GoogleHealthWireFoodMeasurementUnit;
    /** Native exercise field; preserve its source meaning. */
    readonly "exercise"?: GoogleHealthWireExercise;
    /** Native altitude field; preserve its source meaning. */
    readonly "altitude"?: GoogleHealthWireAltitude;
    /** Native dailyVo2Max field; preserve its source meaning. */
    readonly "dailyVo2Max"?: GoogleHealthWireDailyVO2Max;
    /** Native electrocardiogram field; preserve its source meaning. */
    readonly "electrocardiogram"?: GoogleHealthWireElectrocardiogram;
    /** Native heartRateVariability field; preserve its source meaning. */
    readonly "heartRateVariability"?: GoogleHealthWireHeartRateVariability;
    /** Native dailyRespiratoryRate field; preserve its source meaning. */
    readonly "dailyRespiratoryRate"?: GoogleHealthWireDailyRespiratoryRate;
    /** Native bloodGlucose field; preserve its source meaning. */
    readonly "bloodGlucose"?: GoogleHealthWireBloodGlucose;
    /** Native dailyOxygenSaturation field; preserve its source meaning. */
    readonly "dailyOxygenSaturation"?: GoogleHealthWireDailyOxygenSaturation;
    /** Native sleep field; preserve its source meaning. */
    readonly "sleep"?: GoogleHealthWireSleep;
    /** Native ovulationTest field; preserve its source meaning. */
    readonly "ovulationTest"?: GoogleHealthWireOvulationTest;
    /** Native activeEnergyBurned field; preserve its source meaning. */
    readonly "activeEnergyBurned"?: GoogleHealthWireActiveEnergyBurned;
    /** Native menstrualPeriod field; preserve its source meaning. */
    readonly "menstrualPeriod"?: GoogleHealthWireMenstrualPeriod;
    /** Native dailyHeartRateZones field; preserve its source meaning. */
    readonly "dailyHeartRateZones"?: GoogleHealthWireDailyHeartRateZones;
    /** Native floors field; preserve its source meaning. */
    readonly "floors"?: GoogleHealthWireFloors;
    /** Native heartRate field; preserve its source meaning. */
    readonly "heartRate"?: GoogleHealthWireHeartRate;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native weight field; preserve its source meaning. */
    readonly "weight"?: GoogleHealthWireWeight;
    /** Native food field; preserve its source meaning. */
    readonly "food"?: GoogleHealthWireFood;
    /** Native swimLengthsData field; preserve its source meaning. */
    readonly "swimLengthsData"?: GoogleHealthWireSwimLengthsData;
};
/** Native schema FoodServing. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireFoodServing = {
    readonly [field: string]: unknown;
    /** Provider read-only field. */
    readonly "foodMeasurementUnitDisplayNamePlural"?: string;
    /** Native foodMeasurementUnit field; preserve its source meaning. */
    readonly "foodMeasurementUnit"?: string;
    /** Native double representation. */
    readonly "multiplier"?: number;
    /** Provider read-only field. */
    readonly "foodMeasurementUnitDisplayName"?: string;
    /** Native double representation. */
    readonly "amount"?: number;
};
/** Native schema WeightQuantity. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireWeightQuantity = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "grams"?: number;
    /** Native userProvidedUnit field; preserve its source meaning. */
    readonly "userProvidedUnit"?: "WEIGHT_UNIT_UNSPECIFIED" | "GRAM" | "KILOGRAM" | "OUNCE" | "POUND" | "STONE" | "MILLIGRAM" | "MICROGRAM" | "NANOGRAM" | (string & {});
};
/** Native schema ObservationSampleTime. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireObservationSampleTime = {
    readonly [field: string]: unknown;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "physicalTime"?: string;
    /** Preserve the source clock/offset; no UTC or sampling inference. Provider read-only field. */
    readonly "civilTime"?: GoogleHealthWireCivilDateTime;
    /** Native google-duration representation. */
    readonly "utcOffset"?: string;
};
/** Native schema WeightRollupValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireWeightRollupValue = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "weightGramsAvg"?: number;
};
/** Native schema RunVO2MaxRollupValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireRunVO2MaxRollupValue = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "rateMax"?: number;
    /** Native double representation. */
    readonly "rateMin"?: number;
    /** Native double representation. */
    readonly "rateAvg"?: number;
};
/** Native schema Subscriber. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireSubscriber = {
    readonly [field: string]: unknown;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
    /** Native endpointUri field; preserve its source meaning. */
    readonly "endpointUri"?: string;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. Provider read-only field. */
    readonly "updateTime"?: string;
    /** Native google-datetime representation. Preserve the source clock/offset; no UTC or sampling inference. Provider read-only field. */
    readonly "createTime"?: string;
    /** Native subscriberConfigs field; preserve its source meaning. */
    readonly "subscriberConfigs"?: readonly (GoogleHealthWireSubscriberConfig)[];
    /** Provider read-only field. */
    readonly "state"?: "STATE_UNSPECIFIED" | "UNVERIFIED" | "ACTIVE" | "INACTIVE" | (string & {});
    /** Native endpointAuthorization field; preserve its source meaning. */
    readonly "endpointAuthorization"?: GoogleHealthWireEndpointAuthorization;
};
/** Native schema DistanceRollupValue. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireDistanceRollupValue = {
    readonly [field: string]: unknown;
    /** Native int64 representation. */
    readonly "millimetersSum"?: string;
};
/** Native schema NutrientQuantityRollup. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireNutrientQuantityRollup = {
    readonly [field: string]: unknown;
    /** Native quantity field; preserve its source meaning. */
    readonly "quantity"?: GoogleHealthWireWeightQuantityRollup;
    /** Native nutrient field; preserve its source meaning. */
    readonly "nutrient"?: "NUTRIENT_UNSPECIFIED" | "BIOTIN" | "CAFFEINE" | "CALCIUM" | "CHLORIDE" | "CARBOHYDRATES" | "CHOLESTEROL" | "CHROMIUM" | "COPPER" | "DIETARY_FIBER" | "FOLIC_ACID" | "IODINE" | "IRON" | "MAGNESIUM" | "MANGANESE" | "MOLYBDENUM" | "MONOUNSATURATED_FAT" | "NIACIN" | "PANTOTHENIC_ACID" | "PHOSPHORUS" | "POLYUNSATURATED_FAT" | "POTASSIUM" | "PROTEIN" | "RIBOFLAVIN" | "SATURATED_FAT" | "SELENIUM" | "SODIUM" | "SUGAR" | "THIAMIN" | "TRANS_FAT" | "UNSATURATED_FAT" | "VITAMIN_A" | "VITAMIN_B12" | "VITAMIN_B6" | "VITAMIN_C" | "VITAMIN_D" | "VITAMIN_E" | "VITAMIN_K" | "ZINC" | "FOLATE" | (string & {});
};
/** Native schema RunVO2Max. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireRunVO2Max = {
    readonly [field: string]: unknown;
    /** Native double representation. */
    readonly "runVo2Max"?: number;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "sampleTime"?: GoogleHealthWireObservationSampleTime;
};
/** Native schema GoogleDevicesandservicesHealthV4betaWebhookNotificationCloudLog. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireGoogleDevicesandservicesHealthV4betaWebhookNotificationCloudLog = {
    readonly [field: string]: unknown;
    /** Native httpResponse field; preserve its source meaning. */
    readonly "httpResponse"?: GoogleHealthWireHttpResponse;
};
/** Native schema DataSource. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireDataSource = {
    readonly [field: string]: unknown;
    /** Provider read-only field. */
    readonly "application"?: GoogleHealthWireApplication;
    /** Native device field; preserve its source meaning. */
    readonly "device"?: GoogleHealthWireDevice;
    /** Provider read-only field. */
    readonly "platform"?: "PLATFORM_UNSPECIFIED" | "FITBIT" | "HEALTH_CONNECT" | "HEALTH_KIT" | "FIT" | "FITBIT_WEB_API" | "NEST" | "GOOGLE_WEB_API" | "GOOGLE_PARTNER_INTEGRATION" | (string & {});
    /** Native recordingMethod field; preserve its source meaning. */
    readonly "recordingMethod"?: "RECORDING_METHOD_UNSPECIFIED" | "MANUAL" | "PASSIVELY_MEASURED" | "DERIVED" | "ACTIVELY_MEASURED" | "UNKNOWN" | (string & {});
};
/** Native schema SleepSummary. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireSleepSummary = {
    readonly [field: string]: unknown;
    /** Native int64 representation. Documented units/context: minute. Provider read-only field. */
    readonly "minutesToFallAsleep"?: string;
    /** Native int64 representation. Documented units/context: minute. Provider read-only field. */
    readonly "minutesAfterWakeUp"?: string;
    /** Native int64 representation. Documented units/context: minute. Provider read-only field. */
    readonly "minutesAwake"?: string;
    /** Native int64 representation. Documented units/context: minute. Provider read-only field. */
    readonly "minutesAsleep"?: string;
    /** Native int64 representation. Provider read-only field. */
    readonly "minutesInSleepPeriod"?: string;
    /** Provider read-only field. */
    readonly "stagesSummary"?: readonly (GoogleHealthWireStageSummary)[];
};
/** Native schema DailyOxygenSaturation. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireDailyOxygenSaturation = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "date"?: GoogleHealthWireDate;
    /** Native double representation. */
    readonly "lowerBoundPercentage"?: number;
    /** Native double representation. */
    readonly "upperBoundPercentage"?: number;
    /** Native double representation. */
    readonly "standardDeviationPercentage"?: number;
    /** Native double representation. */
    readonly "averagePercentage"?: number;
};
/** Native schema RollUpDataPointsRequest. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireRollUpDataPointsRequest = {
    readonly [field: string]: unknown;
    /** Documented units/context: minute. */
    readonly "range"?: GoogleHealthWireInterval;
    /** Native dataSourceFamily field; preserve its source meaning. */
    readonly "dataSourceFamily"?: string;
    /** Native int32 representation. */
    readonly "pageSize"?: number | `${bigint}`;
    /** Native pageToken field; preserve its source meaning. */
    readonly "pageToken"?: string;
    /** Native google-duration representation. Documented units/context: second. */
    readonly "windowSize"?: string;
};
/** Native schema TimeInHeartRateZones. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireTimeInHeartRateZones = {
    readonly [field: string]: unknown;
    /** Native google-duration representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "lightTime"?: string;
    /** Native google-duration representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "vigorousTime"?: string;
    /** Native google-duration representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "moderateTime"?: string;
    /** Native google-duration representation. Preserve the source clock/offset; no UTC or sampling inference. */
    readonly "peakTime"?: string;
};
/** Native schema GoogleDevicesandservicesHealthV4User. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireGoogleDevicesandservicesHealthV4User = {
    readonly [field: string]: unknown;
    /** Native name field; preserve its source meaning. */
    readonly "name"?: string;
};
/** Native schema Electrocardiogram. @see https://developers.google.com/health/reference/rest */
export type GoogleHealthWireElectrocardiogram = {
    readonly [field: string]: unknown;
    /** Native interval field; preserve its source meaning. */
    readonly "interval"?: GoogleHealthWireSessionTimeInterval;
    /** Native resultClassification field; preserve its source meaning. */
    readonly "resultClassification"?: "RESULT_CLASSIFICATION_UNSPECIFIED" | "NORMAL_SINUS_RHYTHM" | "ATRIAL_FIBRILLATION" | "INCONCLUSIVE" | "INCONCLUSIVE_HIGH_HEART_RATE" | "INCONCLUSIVE_LOW_HEART_RATE" | "UNREADABLE" | "NOT_ANALYZED" | (string & {});
    /** Native int64 representation. Documented units/context: minute. */
    readonly "beatsPerMinuteAvg"?: string;
    /** Native waveformSamples field; preserve its source meaning. */
    readonly "waveformSamples"?: readonly (number | `${bigint}`)[];
    /** Provider read-only field. */
    readonly "medicalDeviceInfo"?: GoogleHealthWireMedicalDeviceInfo;
    /** Native int32 representation. Documented units/context: millivolt. */
    readonly "millivoltsScalingFactor"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "samplingFrequencyHertz"?: number | `${bigint}`;
    /** Native int32 representation. */
    readonly "leadNumber"?: number | `${bigint}`;
};
/** Complete named-schema catalog; selecting a key retains that specific native shape. */
export interface GoogleHealthWireModels {
    readonly "ActivityLevelRollupValue": GoogleHealthWireActivityLevelRollupValue;
    readonly "DailyRollupDataPoint": GoogleHealthWireDailyRollupDataPoint;
    readonly "EnergyQuantity": GoogleHealthWireEnergyQuantity;
    readonly "Altitude": GoogleHealthWireAltitude;
    readonly "Exercise": GoogleHealthWireExercise;
    readonly "VO2Max": GoogleHealthWireVO2Max;
    readonly "Profile": GoogleHealthWireProfile;
    readonly "NutrientQuantity": GoogleHealthWireNutrientQuantity;
    readonly "NutritionLogRollupValue": GoogleHealthWireNutritionLogRollupValue;
    readonly "Date": GoogleHealthWireDate;
    readonly "DailyRollUpDataPointsRequest": GoogleHealthWireDailyRollUpDataPointsRequest;
    readonly "AlertWindow": GoogleHealthWireAlertWindow;
    readonly "ListSubscriptionsResponse": GoogleHealthWireListSubscriptionsResponse;
    readonly "ActiveEnergyBurnedRollupValue": GoogleHealthWireActiveEnergyBurnedRollupValue;
    readonly "WeightQuantityRollup": GoogleHealthWireWeightQuantityRollup;
    readonly "HeartRate": GoogleHealthWireHeartRate;
    readonly "PairedDevice": GoogleHealthWirePairedDevice;
    readonly "SedentaryPeriod": GoogleHealthWireSedentaryPeriod;
    readonly "RespiratoryRateSleepSummaryStatistics": GoogleHealthWireRespiratoryRateSleepSummaryStatistics;
    readonly "ActiveMinutesRollupValue": GoogleHealthWireActiveMinutesRollupValue;
    readonly "Sleep": GoogleHealthWireSleep;
    readonly "SleepMetadata": GoogleHealthWireSleepMetadata;
    readonly "SwimLengthsData": GoogleHealthWireSwimLengthsData;
    readonly "ListDataPointsResponse": GoogleHealthWireListDataPointsResponse;
    readonly "Weight": GoogleHealthWireWeight;
    readonly "CaloriesInHeartRateZoneRollupValue": GoogleHealthWireCaloriesInHeartRateZoneRollupValue;
    readonly "CreateSubscriberPayload": GoogleHealthWireCreateSubscriberPayload;
    readonly "BatchDeleteDataPointsRequest": GoogleHealthWireBatchDeleteDataPointsRequest;
    readonly "ActiveMinutes": GoogleHealthWireActiveMinutes;
    readonly "NutritionLog": GoogleHealthWireNutritionLog;
    readonly "HydrationLogRollupValue": GoogleHealthWireHydrationLogRollupValue;
    readonly "CaloriesInHeartRateZoneValue": GoogleHealthWireCaloriesInHeartRateZoneValue;
    readonly "DailyHeartRateVariability": GoogleHealthWireDailyHeartRateVariability;
    readonly "ListPairedDevicesResponse": GoogleHealthWireListPairedDevicesResponse;
    readonly "RollupDataPoint": GoogleHealthWireRollupDataPoint;
    readonly "TimeZone": GoogleHealthWireTimeZone;
    readonly "Status": GoogleHealthWireStatus;
    readonly "DailyRestingHeartRateMetadata": GoogleHealthWireDailyRestingHeartRateMetadata;
    readonly "Symptoms": GoogleHealthWireSymptoms;
    readonly "HydrationLog": GoogleHealthWireHydrationLog;
    readonly "Interval": GoogleHealthWireInterval;
    readonly "Floors": GoogleHealthWireFloors;
    readonly "CreateSubscriptionPayload": GoogleHealthWireCreateSubscriptionPayload;
    readonly "TotalCaloriesRollupValue": GoogleHealthWireTotalCaloriesRollupValue;
    readonly "OvulationTest": GoogleHealthWireOvulationTest;
    readonly "AltitudeRollupValue": GoogleHealthWireAltitudeRollupValue;
    readonly "Empty": GoogleHealthWireEmpty;
    readonly "MenstrualPeriod": GoogleHealthWireMenstrualPeriod;
    readonly "HeartRateZone": GoogleHealthWireHeartRateZone;
    readonly "HeartRateVariabilityMetadata": GoogleHealthWireHeartRateVariabilityMetadata;
    readonly "BodyFatRollupValue": GoogleHealthWireBodyFatRollupValue;
    readonly "HttpResponse": GoogleHealthWireHttpResponse;
    readonly "Device": GoogleHealthWireDevice;
    readonly "EndpointAuthorization": GoogleHealthWireEndpointAuthorization;
    readonly "MobilityMetrics": GoogleHealthWireMobilityMetrics;
    readonly "VolumeQuantityRollup": GoogleHealthWireVolumeQuantityRollup;
    readonly "ListSubscribersResponse": GoogleHealthWireListSubscribersResponse;
    readonly "HeartRateVariabilityPersonalRangeRollupValue": GoogleHealthWireHeartRateVariabilityPersonalRangeRollupValue;
    readonly "GoogleDevicesandservicesHealthV4betaDataType": GoogleHealthWireGoogleDevicesandservicesHealthV4betaDataType;
    readonly "TimeInHeartRateZoneValue": GoogleHealthWireTimeInHeartRateZoneValue;
    readonly "FloorsRollupValue": GoogleHealthWireFloorsRollupValue;
    readonly "CivilDateTime": GoogleHealthWireCivilDateTime;
    readonly "EnergyQuantityRollup": GoogleHealthWireEnergyQuantityRollup;
    readonly "ManifestParams": GoogleHealthWireManifestParams;
    readonly "StageSummary": GoogleHealthWireStageSummary;
    readonly "Steps": GoogleHealthWireSteps;
    readonly "RestingHeartRatePersonalRangeRollupValue": GoogleHealthWireRestingHeartRatePersonalRangeRollupValue;
    readonly "SplitSummary": GoogleHealthWireSplitSummary;
    readonly "CoreBodyTemperatureRollupValue": GoogleHealthWireCoreBodyTemperatureRollupValue;
    readonly "CivilTimeInterval": GoogleHealthWireCivilTimeInterval;
    readonly "BodyFat": GoogleHealthWireBodyFat;
    readonly "ExerciseEvent": GoogleHealthWireExerciseEvent;
    readonly "RespiratoryRateSleepSummary": GoogleHealthWireRespiratoryRateSleepSummary;
    readonly "HeartBeat": GoogleHealthWireHeartBeat;
    readonly "DateTime": GoogleHealthWireDateTime;
    readonly "ReconciledDataPoint": GoogleHealthWireReconciledDataPoint;
    readonly "TimeOfDay": GoogleHealthWireTimeOfDay;
    readonly "Application": GoogleHealthWireApplication;
    readonly "SleepStage": GoogleHealthWireSleepStage;
    readonly "DailySleepTemperatureDerivations": GoogleHealthWireDailySleepTemperatureDerivations;
    readonly "Distance": GoogleHealthWireDistance;
    readonly "DailyRestingHeartRate": GoogleHealthWireDailyRestingHeartRate;
    readonly "SubscriberConfig": GoogleHealthWireSubscriberConfig;
    readonly "HttpHeader": GoogleHealthWireHttpHeader;
    readonly "ActivityLevelRollupByActivityLevelType": GoogleHealthWireActivityLevelRollupByActivityLevelType;
    readonly "OxygenSaturation": GoogleHealthWireOxygenSaturation;
    readonly "HttpBody": GoogleHealthWireHttpBody;
    readonly "GoogleDevicesandservicesHealthV4WebhookNotificationCloudLog": GoogleHealthWireGoogleDevicesandservicesHealthV4WebhookNotificationCloudLog;
    readonly "TimeInHeartRateZone": GoogleHealthWireTimeInHeartRateZone;
    readonly "GoogleDevicesandservicesHealthV4betaUser": GoogleHealthWireGoogleDevicesandservicesHealthV4betaUser;
    readonly "DailyRespiratoryRate": GoogleHealthWireDailyRespiratoryRate;
    readonly "DailyVO2Max": GoogleHealthWireDailyVO2Max;
    readonly "FoodMeasurementUnit": GoogleHealthWireFoodMeasurementUnit;
    readonly "BloodGlucoseRollupValue": GoogleHealthWireBloodGlucoseRollupValue;
    readonly "BloodGlucose": GoogleHealthWireBloodGlucose;
    readonly "ExerciseMetadata": GoogleHealthWireExerciseMetadata;
    readonly "Food": GoogleHealthWireFood;
    readonly "TimeInHeartRateZoneRollupValue": GoogleHealthWireTimeInHeartRateZoneRollupValue;
    readonly "BasalEnergyBurned": GoogleHealthWireBasalEnergyBurned;
    readonly "ActivityLevel": GoogleHealthWireActivityLevel;
    readonly "HeartRateMetadata": GoogleHealthWireHeartRateMetadata;
    readonly "ActiveMinutesByActivityLevel": GoogleHealthWireActiveMinutesByActivityLevel;
    readonly "CoreBodyTemperature": GoogleHealthWireCoreBodyTemperature;
    readonly "Moods": GoogleHealthWireMoods;
    readonly "Settings": GoogleHealthWireSettings;
    readonly "IrnProfile": GoogleHealthWireIrnProfile;
    readonly "ActiveEnergyBurned": GoogleHealthWireActiveEnergyBurned;
    readonly "Height": GoogleHealthWireHeight;
    readonly "HeartRateVariability": GoogleHealthWireHeartRateVariability;
    readonly "Identity": GoogleHealthWireIdentity;
    readonly "VolumeQuantity": GoogleHealthWireVolumeQuantity;
    readonly "ReconcileDataPointsResponse": GoogleHealthWireReconcileDataPointsResponse;
    readonly "ExportExerciseTcxResponse": GoogleHealthWireExportExerciseTcxResponse;
    readonly "MedicalDeviceInfo": GoogleHealthWireMedicalDeviceInfo;
    readonly "OutOfBedSegment": GoogleHealthWireOutOfBedSegment;
    readonly "ActiveMinutesRollupByActivityLevel": GoogleHealthWireActiveMinutesRollupByActivityLevel;
    readonly "MetricsSummary": GoogleHealthWireMetricsSummary;
    readonly "ActiveZoneMinutesRollupValue": GoogleHealthWireActiveZoneMinutesRollupValue;
    readonly "DailyHeartRateZones": GoogleHealthWireDailyHeartRateZones;
    readonly "StepsRollupValue": GoogleHealthWireStepsRollupValue;
    readonly "Serving": GoogleHealthWireServing;
    readonly "Subscription": GoogleHealthWireSubscription;
    readonly "HeartRateRollupValue": GoogleHealthWireHeartRateRollupValue;
    readonly "SwimLengthsDataRollupValue": GoogleHealthWireSwimLengthsDataRollupValue;
    readonly "ActiveZoneMinutes": GoogleHealthWireActiveZoneMinutes;
    readonly "IrregularRhythmNotification": GoogleHealthWireIrregularRhythmNotification;
    readonly "GoogleDevicesandservicesHealthV4DataType": GoogleHealthWireGoogleDevicesandservicesHealthV4DataType;
    readonly "SedentaryPeriodRollupValue": GoogleHealthWireSedentaryPeriodRollupValue;
    readonly "SessionTimeInterval": GoogleHealthWireSessionTimeInterval;
    readonly "Operation": GoogleHealthWireOperation;
    readonly "ObservationTimeInterval": GoogleHealthWireObservationTimeInterval;
    readonly "DailyRollUpDataPointsResponse": GoogleHealthWireDailyRollUpDataPointsResponse;
    readonly "RollUpDataPointsResponse": GoogleHealthWireRollUpDataPointsResponse;
    readonly "DataPoint": GoogleHealthWireDataPoint;
    readonly "FoodServing": GoogleHealthWireFoodServing;
    readonly "WeightQuantity": GoogleHealthWireWeightQuantity;
    readonly "ObservationSampleTime": GoogleHealthWireObservationSampleTime;
    readonly "WeightRollupValue": GoogleHealthWireWeightRollupValue;
    readonly "RunVO2MaxRollupValue": GoogleHealthWireRunVO2MaxRollupValue;
    readonly "Subscriber": GoogleHealthWireSubscriber;
    readonly "DistanceRollupValue": GoogleHealthWireDistanceRollupValue;
    readonly "NutrientQuantityRollup": GoogleHealthWireNutrientQuantityRollup;
    readonly "RunVO2Max": GoogleHealthWireRunVO2Max;
    readonly "GoogleDevicesandservicesHealthV4betaWebhookNotificationCloudLog": GoogleHealthWireGoogleDevicesandservicesHealthV4betaWebhookNotificationCloudLog;
    readonly "DataSource": GoogleHealthWireDataSource;
    readonly "SleepSummary": GoogleHealthWireSleepSummary;
    readonly "DailyOxygenSaturation": GoogleHealthWireDailyOxygenSaturation;
    readonly "RollUpDataPointsRequest": GoogleHealthWireRollUpDataPointsRequest;
    readonly "TimeInHeartRateZones": GoogleHealthWireTimeInHeartRateZones;
    readonly "GoogleDevicesandservicesHealthV4User": GoogleHealthWireGoogleDevicesandservicesHealthV4User;
    readonly "Electrocardiogram": GoogleHealthWireElectrocardiogram;
}
/** Published response shapes, including operations not implemented by this package. This catalog does not grant access or add callable routes. */
export interface GoogleHealthWireResponses {
    /** POST v4/{+parent}/subscribers; preserve native fields. */
    readonly "health.projects.subscribers.create": GoogleHealthWireOperation;
    /** DELETE v4/{+name}; preserve native fields. */
    readonly "health.projects.subscribers.delete": GoogleHealthWireOperation;
    /** GET v4/{+parent}/subscribers; preserve native fields. */
    readonly "health.projects.subscribers.list": GoogleHealthWireListSubscribersResponse;
    /** PATCH v4/{+name}; preserve native fields. */
    readonly "health.projects.subscribers.patch": GoogleHealthWireOperation;
    /** POST v4/{+parent}/subscriptions; preserve native fields. */
    readonly "health.projects.subscribers.subscriptions.create": GoogleHealthWireSubscription;
    /** DELETE v4/{+name}; preserve native fields. */
    readonly "health.projects.subscribers.subscriptions.delete": GoogleHealthWireEmpty;
    /** PATCH v4/{+name}; preserve native fields. */
    readonly "health.projects.subscribers.subscriptions.patch": GoogleHealthWireSubscription;
    /** GET v4/{+parent}/subscriptions; preserve native fields. */
    readonly "health.projects.subscribers.subscriptions.list": GoogleHealthWireListSubscriptionsResponse;
    /** GET v4/{+name}; preserve native fields. */
    readonly "health.users.getProfile": GoogleHealthWireProfile;
    /** GET v4/{+name}; preserve native fields. */
    readonly "health.users.getSettings": GoogleHealthWireSettings;
    /** PATCH v4/{+name}; preserve native fields. */
    readonly "health.users.updateSettings": GoogleHealthWireSettings;
    /** GET v4/{+name}; preserve native fields. */
    readonly "health.users.getIdentity": GoogleHealthWireIdentity;
    /** PATCH v4/{+name}; preserve native fields. */
    readonly "health.users.updateProfile": GoogleHealthWireProfile;
    /** GET v4/{+name}; preserve native fields. */
    readonly "health.users.getIrnProfile": GoogleHealthWireIrnProfile;
    /** GET v4/{+parent}/dataPoints; preserve native fields. */
    readonly "health.users.dataTypes.dataPoints.list": GoogleHealthWireListDataPointsResponse;
    /** POST v4/{+parent}/dataPoints:dailyRollUp; preserve native fields. */
    readonly "health.users.dataTypes.dataPoints.dailyRollUp": GoogleHealthWireDailyRollUpDataPointsResponse;
    /** GET v4/{+name}; preserve native fields. */
    readonly "health.users.dataTypes.dataPoints.get": GoogleHealthWireDataPoint;
    /** POST v4/{+parent}/dataPoints:rollUp; preserve native fields. */
    readonly "health.users.dataTypes.dataPoints.rollUp": GoogleHealthWireRollUpDataPointsResponse;
    /** POST v4/{+parent}/dataPoints; preserve native fields. */
    readonly "health.users.dataTypes.dataPoints.create": GoogleHealthWireOperation;
    /** GET v4/{+parent}/dataPoints:reconcile; preserve native fields. */
    readonly "health.users.dataTypes.dataPoints.reconcile": GoogleHealthWireReconcileDataPointsResponse;
    /** POST v4/{+parent}/dataPoints:batchDelete; preserve native fields. */
    readonly "health.users.dataTypes.dataPoints.batchDelete": GoogleHealthWireOperation;
    /** PATCH v4/{+name}; preserve native fields. */
    readonly "health.users.dataTypes.dataPoints.patch": GoogleHealthWireOperation;
    /** GET v4/{+name}:exportExerciseTcx; preserve native fields. */
    readonly "health.users.dataTypes.dataPoints.exportExerciseTcx": GoogleHealthWireExportExerciseTcxResponse;
    /** GET v4/{+name}; preserve native fields. */
    readonly "health.users.pairedDevices.get": GoogleHealthWirePairedDevice;
    /** GET v4/{+parent}/pairedDevices; preserve native fields. */
    readonly "health.users.pairedDevices.list": GoogleHealthWireListPairedDevicesResponse;
    /** POST v4/shl/m/{externalShlId}; preserve native fields. */
    readonly "health.shl.m.getShlManifest": GoogleHealthWireHttpBody;
    /** GET v4/shl/r/{externalShlId}/{resourceToken}; preserve native fields. */
    readonly "health.shl.r.get": GoogleHealthWireHttpBody;
}
/** Expected GET response indexed by the exact documented path template; no runtime route registration. */
export interface GoogleHealthWireGetResponses {
    /** @see https://developers.google.com/health/reference/rest */
    readonly "v4/{+parent}/subscribers": GoogleHealthWireResponses["health.projects.subscribers.list"];
    /** @see https://developers.google.com/health/reference/rest */
    readonly "v4/{+parent}/subscriptions": GoogleHealthWireResponses["health.projects.subscribers.subscriptions.list"];
    /** @see https://developers.google.com/health/reference/rest */
    readonly "v4/{+name}": GoogleHealthWireResponses["health.users.getProfile" | "health.users.getSettings" | "health.users.getIdentity" | "health.users.getIrnProfile" | "health.users.dataTypes.dataPoints.get" | "health.users.pairedDevices.get"];
    /** @see https://developers.google.com/health/reference/rest */
    readonly "v4/{+parent}/dataPoints": GoogleHealthWireResponses["health.users.dataTypes.dataPoints.list"];
    /** @see https://developers.google.com/health/reference/rest */
    readonly "v4/{+parent}/dataPoints:reconcile": GoogleHealthWireResponses["health.users.dataTypes.dataPoints.reconcile"];
    /** @see https://developers.google.com/health/reference/rest */
    readonly "v4/{+name}:exportExerciseTcx": GoogleHealthWireResponses["health.users.dataTypes.dataPoints.exportExerciseTcx"];
    /** @see https://developers.google.com/health/reference/rest */
    readonly "v4/{+parent}/pairedDevices": GoogleHealthWireResponses["health.users.pairedDevices.list"];
    /** @see https://developers.google.com/health/reference/rest */
    readonly "v4/shl/r/{externalShlId}/{resourceToken}": GoogleHealthWireResponses["health.shl.r.get"];
}
