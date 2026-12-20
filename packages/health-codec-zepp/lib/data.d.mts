/** Passive readings are native watch history; current is populated only by foreground live callbacks. Zero and null remain distinct. */
export interface ZeppHeartRate {
  readonly current?: number | null; readonly last?: number | null; readonly resting?: number | null;
  /** Native callback bpm and watch observation time. The clock is read by the app at the callback. */
  readonly samples?: readonly { readonly observedAt: number; readonly bpm: number }[];
  readonly dropped?: number;
}
export interface ZeppUpdates<Reading> {
  /** Selected native change events, with the watch time recorded at each callback. */
  readonly updates?: readonly (Readonly<Reading> & { readonly observedAt: number })[];
  readonly dropped?: number;
}
export interface ZeppSteps extends ZeppUpdates<{ current?: number; target?: number }> { readonly current?: number | null; readonly target?: number | null }
/** Native sleep times use minutes. startTime/endTime and stage start/stop are relative to native local midnight, not UTC instants. */
export interface ZeppSleepInfo { readonly score?: number; readonly deepTime?: number; readonly startTime?: number; readonly endTime?: number; readonly totalTime?: number }
export interface ZeppSleepStage { readonly model: number; readonly start: number; readonly stop: number }
export interface ZeppSleepStageConstants { readonly WAKE_STAGE?: number; readonly REM_STAGE?: number; readonly LIGHT_STAGE?: number; readonly DEEP_STAGE?: number }
export interface ZeppSleep { readonly info?: ZeppSleepInfo; readonly stages?: readonly ZeppSleepStage[]; readonly stageConstants?: ZeppSleepStageConstants }
interface ZeppPassiveValues {
  readonly calories?: { readonly current?: number; readonly target?: number };
  readonly distance?: { readonly current?: number };
  readonly standing?: { readonly current?: number; readonly target?: number };
  readonly fatBurning?: { readonly current?: number; readonly target?: number };
  readonly pai?: { readonly total?: number; readonly today?: number };
  readonly bloodOxygen?: { readonly value?: number; readonly time?: number; readonly retCode?: number };
  readonly stress?: { readonly value?: number; readonly time?: number };
  readonly skinTemperature?: { readonly current?: number; readonly time?: number };
  readonly wearStatus?: { readonly status?: number };
  readonly battery?: { readonly current?: number };
}
type PassiveUpdateMetric = Exclude<keyof ZeppPassiveValues, 'skinTemperature' | 'pai'>;
export type ZeppPassiveReadings = {
  readonly [K in keyof ZeppPassiveValues]?: NonNullable<ZeppPassiveValues[K]> &
    (K extends PassiveUpdateMetric ? ZeppUpdates<NonNullable<ZeppPassiveValues[K]>> : unknown);
};
/** UTC observation time in milliseconds followed by native XYZ axes. */
export type ZeppMotionSample = readonly [observedAt: number, x: number, y: number, z: number];
export type ZeppLocationSample = readonly [observedAt: number, latitude: number, longitude: number];
export type ZeppBarometerSample = readonly [observedAt: number, pressureHpa: number, altitudeM: number];
export type ZeppCompassSample = readonly [observedAt: number, headingDegrees: number];
export interface ZeppSeries<T> {
  readonly samples: readonly T[];
  /** Older samples overwritten before this window was drained. */
  readonly dropped: number;
}
export interface ZeppForegroundReadings {
  /** Watch SDK acceleration in cm/s². */
  readonly accelerometer?: ZeppSeries<ZeppMotionSample>;
  /** Watch SDK angular velocity in deg/s. */
  readonly gyroscope?: ZeppSeries<ZeppMotionSample>;
  /** Valid GPS fixes in WGS84 decimal degrees. */
  readonly location?: ZeppSeries<ZeppLocationSample>;
  /** Native air pressure and altitude. */
  readonly barometer?: ZeppSeries<ZeppBarometerSample>;
  /** Calibrated clockwise heading from north in degrees. */
  readonly compass?: ZeppSeries<ZeppCompassSample>;
}
export type ZeppMetric = 'heartRate' | 'steps' | 'sleep' | keyof ZeppPassiveReadings | keyof ZeppForegroundReadings;
export type ZeppCapture = 'manual' | 'background-passive' | 'foreground-live';
export interface ZeppSnapshot extends ZeppPassiveReadings, ZeppForegroundReadings {
  readonly schema: 'health-codec.zepp.snapshot.v1';
  /** UTC milliseconds from Zepp's Time sensor; the device's clock accuracy is not asserted. */
  readonly observedAt: number;
  readonly capture?: ZeppCapture;
  /** Zero-based fragment index when one collection window exceeds a transport bound. */
  readonly part?: number;
  readonly device?: { readonly model?: string; readonly sourceCode?: number; readonly width?: number; readonly height?: number };
  readonly heartRate?: ZeppHeartRate; readonly steps?: ZeppSteps; readonly sleep?: ZeppSleep;
}
export const sensorMetrics: readonly ZeppMetric[];
export const sensorSchema: 'health-codec.zepp.snapshot.v1';
/** Checks bounded JSON, selected native fields, finite numeric readings and absence of account/credential fields; returns a detached JSON copy. */
export function validateSnapshot(input: unknown): ZeppSnapshot;
export function selectSnapshot(input: ZeppSnapshot, selection: readonly ZeppMetric[]): ZeppSnapshot;
export function canonicalJson(input: unknown): string;
export function sha256(text: string): Promise<string>;
type SeriesSummary<Unit> = { unit: Unit; sampleCount: number; dropped: number };
type UpdateSummary = { sampleCount?: number; dropped?: number };
type ZeppPassiveSummary = {
  readonly [K in keyof ZeppPassiveValues]?: NonNullable<ZeppPassiveValues[K]> & (K extends PassiveUpdateMetric ? UpdateSummary : unknown);
};
export function summarizeSnapshot(snapshot: ZeppSnapshot): ZeppPassiveSummary & {
  heartRate?: Omit<ZeppHeartRate, 'samples'> & { unit: 'bpm'; sampleCount?: number };
  steps?: Omit<ZeppSteps, 'updates'> & UpdateSummary & { unit: 'count' };
  sleep?: { totalMinutes: number | null; score: number | null };
  accelerometer?: SeriesSummary<'cm/s²'>;
  gyroscope?: SeriesSummary<'deg/s'>;
  location?: SeriesSummary<'WGS84 degrees'>;
  barometer?: SeriesSummary<'hPa, m'>;
  compass?: SeriesSummary<'degrees'>;
};
