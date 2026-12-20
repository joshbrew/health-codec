import type { SourceIdentity } from '../../core/index.js';
export type HealthProvider = 'healthkit' | 'health-connect';
export type HealthMetric = 'heartRate' | 'restingHeartRate' | 'steps' | 'activeEnergy' | 'bodyMass' | 'sleep' | 'bloodOxygen' | 'respiratoryRate' | 'hrvSdnn' | 'hrvRmssd' | 'totalEnergy' | 'basalEnergy' | 'basalMetabolicRate' | 'height' | 'bodyFat' | 'leanBodyMass' | 'boneMass' | 'bodyWaterMass' | 'bodyTemperature' | 'basalBodyTemperature' | 'skinTemperature' | 'bloodGlucose' | 'hydration' | 'distance' | 'cyclingDistance' | 'swimmingDistance' | 'elevationGained' | 'floorsClimbed' | 'vo2Max' | 'power' | 'speed' | 'stepsCadence' | 'cyclingCadence' | 'wheelchairPushes' | 'nutrition' | 'bloodPressure' | 'exercise' | DietaryMetric;
export type ReadAccess = 'unknown' | 'granted' | 'not-granted';
export interface HealthAvailability {
    provider: HealthProvider;
    availability: 'available' | 'unsupported' | 'install-or-update-required';
    platform: 'ios' | 'android' | 'web';
    metrics: HealthMetric[];
    /** Explicit host capability,not inferred from OS or manufacturer. Missing means unconfirmed. */
    originFiltering?: {
        readonly version: 1;
        readonly appIds: true;
        readonly history: true;
        readonly changes: true;
    };
}
export interface HealthClientAvailability extends HealthAvailability {
    readonly originAppIds: readonly string[];
    readonly originFilterAvailability: 'supported' | 'unsupported' | 'unconfirmed';
}
export interface HealthPermissions {
    provider: HealthProvider;
    readAccess: Partial<Record<HealthMetric, ReadAccess>>;
    promptCompleted?: boolean;
}
export interface RecordOrigin {
    appId: string;
    sourceVersion?: string;
    manufacturer?: string;
    model?: string;
    recordingMethod?: number; /** Native Health Connect device type code when present. */
    deviceType?: number;
}
interface RecordBase {
    id: string;
    metric: HealthMetric;
    startTimeMs: number;
    endTimeMs: number;
    origin: RecordOrigin;
    nativeType: string;
    modifiedTimeMs?: number;
    startZoneOffsetSeconds?: number;
    endZoneOffsetSeconds?: number;
    timeZone?: string;
}
/** Native enumeration values,not inferred diagnoses/specimen/measurement methods. */
export interface NativeQuantityContext {
    measurementLocation?: number;
    specimenSource?: number;
    mealType?: number;
    relationToMeal?: number;
    measurementMethod?: number;
}
export interface NativeQuantityRecord extends RecordBase {
    kind: 'quantity';
    unit: string;
    value: number;
    context?: NativeQuantityContext;
}
export interface NativeSeriesRecord extends RecordBase {
    kind: 'series';
    unit: string;
    timestampsMs: number[];
    values: number[];
}
export interface SleepSegment {
    startTimeMs: number;
    endTimeMs: number;
    stage: 'unknown' | 'awake' | 'in-bed' | 'asleep' | 'light' | 'deep' | 'rem';
    nativeStage: number;
}
export interface NativeSleepRecord extends RecordBase {
    kind: 'sleep';
    stages: SleepSegment[];
}
export type NutritionNutrient = 'energy' | 'energyFromFat' | 'biotin' | 'caffeine' | 'calcium' | 'chloride' | 'cholesterol' | 'chromium' | 'copper' | 'dietaryFiber' | 'folate' | 'folicAcid' | 'iodine' | 'iron' | 'magnesium' | 'manganese' | 'molybdenum' | 'monounsaturatedFat' | 'niacin' | 'pantothenicAcid' | 'phosphorus' | 'polyunsaturatedFat' | 'potassium' | 'protein' | 'riboflavin' | 'saturatedFat' | 'selenium' | 'sodium' | 'sugar' | 'thiamin' | 'totalCarbohydrate' | 'totalFat' | 'transFat' | 'unsaturatedFat' | 'vitaminA' | 'vitaminB12' | 'vitaminB6' | 'vitaminC' | 'vitaminD' | 'vitaminE' | 'vitaminK' | 'zinc';
export type DietaryMetric = `dietary${Capitalize<Exclude<NutritionNutrient, 'dietaryFiber'>>}` | 'dietaryFiber';
export interface NativeNutrient {
    name: NutritionNutrient;
    value: number;
    unit: 'g' | 'kcal';
    id?: string;
    nativeType?: string;
}
/** Ordered components: duplicate native HealthKit food components are retained rather than added/replaced. */
export interface NativeNutritionRecord extends RecordBase {
    metric: 'nutrition';
    kind: 'nutrition';
    nutrients: NativeNutrient[];
    name?: string;
    mealType?: number;
    unsupportedNativeTypes?: string[];
}
export interface NativeBloodPressureRecord extends RecordBase {
    metric: 'bloodPressure';
    kind: 'blood-pressure';
    unit: 'mmHg';
    systolic: number;
    diastolic: number;
    bodyPosition?: number;
    measurementLocation?: number;
    componentIds?: string[];
}
export interface NativeExerciseLap {
    startTimeMs: number;
    endTimeMs: number;
    lengthMeters?: number;
}
export interface NativeExerciseSegment {
    startTimeMs: number;
    endTimeMs: number;
    segmentType: number;
    repetitions: number;
}
export interface NativeRouteLocation {
    timeMs: number;
    latitude: number;
    longitude: number;
    altitudeMeters?: number;
    horizontalAccuracyMeters?: number;
    verticalAccuracyMeters?: number;
}
export interface NativeExerciseRecord extends RecordBase {
    metric: 'exercise';
    kind: 'exercise';
    activityType: number;
    title?: string;
    notes?: string;
    durationSeconds?: number;
    totalDistanceMeters?: number;
    totalEnergyKcal?: number;
    events?: {
        type: number;
        startTimeMs: number;
        endTimeMs: number;
    }[];
    laps: NativeExerciseLap[];
    segments: NativeExerciseSegment[];
    /** Route data only when already returned by the authorized SDK read. This API never prompts for separate route consent implicitly. */
    routeState: 'available' | 'consent-required' | 'absent' | 'not-requested';
    route?: NativeRouteLocation[];
}
/** Health Connect deltas relative to an optional baseline. Not core/basal body temperature.
 * Original native measurement-location enum and record interval/offsets remain intact. */
export interface NativeSkinTemperatureRecord extends RecordBase {
    readonly metric: 'skinTemperature';
    readonly kind: 'skin-temperature';
    readonly unit: 'degC';
    readonly baselineCelsius?: number;
    readonly measurementLocation: number;
    readonly deltas: readonly {
        readonly timeMs: number;
        readonly deltaCelsius: number;
    }[];
}
/** Owned ordered SDK delta samples. Missing baseline stays absent;no absolute temperature is synthesized. */
export type SkinTemperatureRecord = Omit<NativeSkinTemperatureRecord, 'deltas'> & {
    readonly timestampsMs: Float64Array;
    readonly deltasCelsius: Float64Array;
};
export type NativeHealthRecord = NativeQuantityRecord | NativeSeriesRecord | NativeSleepRecord | NativeNutritionRecord | NativeBloodPressureRecord | NativeExerciseRecord | NativeSkinTemperatureRecord;
export type HealthRecord = (Exclude<NativeHealthRecord, NativeSeriesRecord | NativeSkinTemperatureRecord> | (Omit<NativeSeriesRecord, 'timestampsMs' | 'values'> & {
    timestampsMs: Float64Array;
    values: Float64Array;
}) | SkinTemperatureRecord) & {
    provider: HealthProvider;
    source: SourceIdentity;
};
export type NativeHealthChange = {
    type: 'upsert';
    record: NativeHealthRecord;
} | {
    type: 'delete';
    id: string;
};
export type HealthChange = {
    type: 'upsert';
    record: HealthRecord;
} | {
    type: 'delete';
    id: string;
    provider: HealthProvider;
    metric: HealthMetric;
    source: SourceIdentity;
};
export interface NativeHealthPage {
    provider: HealthProvider;
    changes: NativeHealthChange[];
    nextToken?: string;
    hasMore: boolean;
    resetRequired?: boolean; /** Canonical native predicate acknowledgement. Required for a filtered client,including deletion-only pages. */
    originAppIds?: readonly string[];
}
export interface NativeRequest {
    provider: HealthProvider;
    requestId: string;
}
export interface NativePageRequest extends NativeRequest {
    metric: HealthMetric;
    token?: string;
    pageSize: number;
    maxRecords: number;
    maxPoints: number;
    fromTimeMs?: number;
    toTimeMs?: number;
    readonly originAppIds?: readonly string[];
}
/** Native host seam. No Capacitor, mobile SDK or UI dependency is required by the data API. */
export interface NativeHealthBridge {
    availability(options: NativeRequest): Promise<HealthAvailability>;
    readAccess(options: NativeRequest & {
        metrics: HealthMetric[];
    }): Promise<HealthPermissions>;
    requestReadAccess(options: NativeRequest & {
        metrics: HealthMetric[];
    }): Promise<HealthPermissions>;
    readHistory(options: NativePageRequest): Promise<NativeHealthPage>;
    beginChanges(options: NativeRequest & {
        metric: HealthMetric;
        readonly originAppIds?: readonly string[];
    }): Promise<{
        provider: HealthProvider;
        token: string;
        readonly originAppIds?: readonly string[];
    }>;
    readChanges(options: NativePageRequest): Promise<NativeHealthPage>;
    cancel(options: NativeRequest): Promise<void>;
}
interface CursorBase {
    version: 2;
    provider: HealthProvider;
    targetUserId: string;
    deviceId: string;
    metric: HealthMetric;
    token: string; /** Sorted immutable source-app selection; empty means all permitted origins. */
    readonly originAppIds: readonly string[];
}
export interface HistoryCursor extends CursorBase {
    kind: 'history';
    fromTimeMs: number;
    toTimeMs: number;
}
export interface ChangesCursor extends CursorBase {
    kind: 'changes';
    fromTimeMs?: number;
}
/** Canonical native page. M narrows upserts/deletions without changing data or cursor shape. */
export interface HealthPage<C, M extends HealthMetric = HealthMetric> {
    changes: ({
        type: 'upsert';
        record: HealthRecordFor<M>;
    } | {
        type: 'delete';
        id: string;
        provider: HealthProvider;
        metric: M;
        source: SourceIdentity;
    })[];
    nextCursor?: C;
    hasMore: boolean;
    source: SourceIdentity;
    provider: HealthProvider;
    metric: M;
    readonly originAppIds: readonly string[];
}
/** Canonically checked structural kind for a selected native-store metric. Native values remain unchanged. */
export type HealthRecordFor<M extends HealthMetric> = M extends HealthMetric ? (M extends 'sleep' ? Extract<HealthRecord, {
    kind: 'sleep';
}> : M extends 'skinTemperature' ? Extract<HealthRecord, {
    kind: 'skin-temperature';
}> : M extends 'exercise' ? Extract<HealthRecord, {
    kind: 'exercise';
}> : M extends 'nutrition' ? Extract<HealthRecord, {
    kind: 'nutrition';
}> : M extends 'bloodPressure' ? Extract<HealthRecord, {
    kind: 'blood-pressure';
}> : M extends 'heartRate' | 'power' | 'speed' | 'stepsCadence' | 'cyclingCadence' ? Extract<HealthRecord, {
    kind: 'quantity' | 'series';
}> : Extract<HealthRecord, {
    kind: 'quantity';
}>) & {
    readonly metric: M;
} : never;
/** Same native history page,with metric-specific upsert hints. No brand-specific wire/cursor format. */
export type HealthHistoryPage<M extends HealthMetric> = HealthPage<HistoryCursor, M>;
export interface HealthClientOptions {
    targetUserId: string;
    connectionId: string;
    deviceId: string;
    bridge: NativeHealthBridge;
    maxConcurrent?: number;
    timeoutMs?: number;
    permissionTimeoutMs?: number;
    maxRecordsPerResponse?: number;
    maxPointsPerResponse?: number;
    /** Exact native publisher package/bundle IDs,ORed together. Omit to read all permitted origins; an explicit empty list is rejected.
     * Immutable for this client and its cursors. Select observed IDs; an app may publish records for several physical devices. */
    readonly originAppIds?: readonly string[];
}
export interface HistoryOptions {
    metric: HealthMetric;
    fromTimeMs: number;
    toTimeMs: number;
    cursor?: HistoryCursor;
    pageSize?: number;
    signal?: AbortSignal;
    maxPages?: number;
}
export interface ChangesOptions {
    metric: HealthMetric;
    cursor?: ChangesCursor;
    /** HealthKit predicate lower bound, fixed for this cursor. Health Connect uses its token's native scope. */
    fromTimeMs?: number;
    pageSize?: number;
    signal?: AbortSignal;
    maxPages?: number;
}
export {};
