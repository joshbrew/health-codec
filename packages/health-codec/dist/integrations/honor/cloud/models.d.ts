/** Public HONOR REST examples are projections, not an exhaustive schema. Unknown extensions stay native. */
export interface HonorExtensions {
    readonly [extension: string]: unknown;
}
/** JSON transport preserves integer tokens outside Number's safe range as decimal strings. */
export type HonorInteger = number | string;
export interface HonorInterval extends HonorExtensions {
    /** Native interval timestamps; milliseconds for health/sample/statistic records, seconds for workouts. */
    readonly startTime?: HonorInteger | null;
    readonly endTime?: HonorInteger | null;
}
/** Sample-set HR, not raw PPG or instantaneous beat intervals. Zero and unavailable/null fields are retained. */
export interface HonorHeartRate extends HonorInterval {
    readonly detail?: (HonorExtensions & {
        readonly dynamicHeartRate?: number | null;
        readonly restingHeartRate?: number | null;
    }) | null;
}
export interface HonorSteps extends HonorInterval {
    readonly steps?: number | null;
}
export interface HonorSleepSegment extends HonorExtensions {
    /** Native seconds since epoch, never converted to the enclosing millisecond clock. */
    readonly s?: HonorInteger | null;
    readonly e?: HonorInteger | null;
    /** Duration in minutes. */
    readonly d?: number | null;
    /** Documented stages: 6 light, 7 deep, 8 awake, 1001 REM; future codes retained. */
    readonly t?: number | null;
}
export interface HonorSleep extends HonorInterval {
    /** Durations in minutes, including sporadicNaps. */
    readonly deepSleep?: number | null;
    readonly lightSleep?: number | null;
    readonly remSleep?: number | null;
    readonly wideAwake?: number | null;
    readonly sporadicNaps?: number | null;
    readonly awakeTimes?: number | null;
    /** 0 simple, 1 scientific, 2 phone-recorded; not evidence of a particular watch model. */
    readonly sleepType?: number | null;
    readonly sleepQuality?: number | null;
    readonly respiratoryQuality?: number | null;
    readonly deepSleepContinue?: number | null;
    /** Native seconds since epoch. */
    readonly sleepTimestamp?: HonorInteger | null;
    readonly wakeupTimestamp?: HonorInteger | null;
    readonly nightSegment?: readonly HonorSleepSegment[] | null;
    readonly napSegment?: readonly HonorSleepSegment[] | null;
    readonly extraInfo?: string | null;
}
export interface HonorMenstrualCycle extends HonorInterval {
    /** 0 ordinary, 1 fertile, 2 ovulation, 3 predicted period, 4 actual period. */
    readonly status?: number | null;
    /** 0 ordinary, 1 first day, 2 last day. */
    readonly subStatus?: number | null;
    /** Flow: 1 low, 2 normal, 3 high; pain: 1 mild, 2 moderate, 3 severe. */
    readonly volume?: number | null;
    readonly level?: number | null;
}
export interface HonorWorkoutPreview extends HonorInterval {
    readonly consumeKcal?: number | null;
    /** Meters, unlike some detail fields in decimeters/centimeters. */
    readonly distance?: number | null;
    /** Seconds. */
    readonly sportTime?: number | null;
    /** Decimeters/second. */
    readonly speed?: number | null;
    readonly step?: number | null;
    readonly avgHeartRate?: number | null;
}
export interface HonorWorkoutSummary extends HonorExtensions {
    readonly totalTime?: number | null;
    readonly activityTime?: number | null;
    /** Decimeters. */
    readonly totalDropHeight?: number | null;
    readonly totalRiseHeight?: number | null;
    /** Public example does not specify altitude/power units here; do not infer them. */
    readonly highestAltitude?: number | null;
    readonly lowestAltitude?: number | null;
    readonly avgPower?: number | null;
    readonly sportsLoad?: number | null;
    readonly avgCadence?: number | null;
    readonly maxCadence?: number | null;
    readonly tripped?: number | null;
    readonly longestStreak?: number | null;
}
export interface HonorTracePoint extends HonorExtensions {
    /** Accuracy/altitudes in meters; speed in meters/second; direction in degrees. */
    readonly accuracy?: number | null;
    readonly altitude?: number | null;
    readonly barometerAltitude?: number | null;
    readonly directionAngle?: number | null;
    /** 0 normal, 1 stopped; future values retained. */
    readonly flag?: number | null;
    readonly longitude?: number | null;
    readonly latitude?: number | null;
    readonly speed?: number | null;
    /** Seconds. */
    readonly timestamp?: HonorInteger | null;
}
export interface HonorPaceData extends HonorExtensions {
    readonly distance?: number | null;
    /** Tail distance in decimeters; null denotes a whole kilometer/mile. */
    readonly distanceTail?: number | null;
    readonly pace?: number | null;
    readonly pointCount?: number | null;
    /** 0 seconds/km, 1 seconds/mile. */
    readonly unit?: number | null;
}
export interface HonorWorkoutPace extends HonorExtensions {
    readonly paceId?: string | null;
    readonly recordId?: string | null;
    readonly paceIndex?: number | null;
    readonly paceDataList?: readonly HonorPaceData[] | null;
}
export interface HonorWorkoutSample extends HonorExtensions {
    /** Decimeters; signed altitude. */
    readonly elevation?: number | null;
    readonly heartRate?: number | null;
    readonly jumpSpeed?: number | null;
    /** Decimeters/second. */
    readonly speed?: number | null;
    readonly stepFrequency?: number | null;
    readonly swimEfficiency?: number | null;
    /** Spelling from HONOR's native response. */
    readonly trashFrequency?: number | null;
    /** Units not specified by the public REST example. */
    readonly fatBurnRate?: number | null;
    readonly sugarBurnRate?: number | null;
    readonly instantCadence?: number | null;
    readonly instantPower?: number | null;
    readonly instantStrokeRate?: number | null;
    readonly instantaneousPace?: number | null;
}
export interface HonorWorkoutDetailBatch extends HonorInterval {
    readonly recordId?: string | null;
    readonly index?: number | null;
    /** Seconds between source samples; do not invent individual timestamps. */
    readonly interval?: number | null;
    readonly detailDataList?: readonly HonorWorkoutSample[] | null;
    readonly heartRateSource?: string | null;
}
export interface HonorWorkoutSection extends HonorExtensions {
    readonly index?: number | null;
    readonly actionId?: string | null;
    readonly actionName?: string | null;
    readonly heartRate?: number | null;
    /** km/h. */
    readonly avgSpeed?: number | null;
    readonly maxSpeed?: number | null;
    /** Seconds/km. */
    readonly pace?: number | null;
    readonly cadence?: number | null;
    /** Centimeters. */
    readonly stepLength?: number | null;
    readonly distance?: number | null;
    readonly resultType?: number | null;
    readonly resultValue?: number | null;
    /** Milliseconds and g respectively. */
    readonly groundContactTime?: number | null;
    readonly groundImpactAcceleration?: number | null;
    readonly time?: number | null;
    readonly targetValue?: number | null;
    /** Centimeters. */
    readonly totalRise?: number | null;
    readonly totalDescend?: number | null;
}
export interface HonorWorkout extends HonorInterval {
    readonly dataType?: string | null;
    readonly recPreview?: HonorWorkoutPreview | null;
    readonly recDetail?: (HonorExtensions & {
        readonly summaryEntity?: HonorWorkoutSummary | null;
        readonly tracePointEntityList?: readonly HonorTracePoint[] | null;
        readonly workoutPaceEntityList?: readonly HonorWorkoutPace[] | null;
        readonly detailDataList?: readonly HonorWorkoutDetailBatch[] | null;
        readonly sectionDataEntityList?: readonly HonorWorkoutSection[] | null;
        readonly externEntity?: (HonorExtensions & {
            readonly mapType?: number | null;
            readonly countryCode?: string | null;
            readonly fatigueLevel?: number | null;
        }) | null;
    }) | null;
}
export interface HonorData extends HonorExtensions {
    readonly scopes?: readonly string[];
}
/** Only HR is structurally described in the public sampleSets response. Other sample outputs stay unknown, not guessed. */
export interface HonorSampleData extends HonorData {
    readonly heartRateData?: readonly HonorHeartRate[] | null;
}
/** Only stepData is structurally described in the public sportStat response. Other totals stay unknown. */
export interface HonorStatisticData extends HonorData {
    readonly stepData?: readonly HonorSteps[] | null;
}
export interface HonorHealthData extends HonorData {
    readonly sleepData?: readonly HonorSleep[] | null;
    readonly menstrualCycleData?: readonly HonorMenstrualCycle[] | null;
}
export interface HonorSportData extends HonorData {
    readonly sportRecord?: readonly HonorWorkout[] | null;
}
/** Successful native envelope is retained, including extensions and native scope names. */
export interface HonorResult<Data extends HonorData> extends HonorExtensions {
    readonly code: '200';
    readonly message?: string;
    readonly data: Data;
}
