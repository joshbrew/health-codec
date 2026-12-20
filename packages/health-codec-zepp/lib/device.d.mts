import type { HealthFailure, HealthOperationContext, HealthPayload } from 'health-codec/api';
import type { ZeppMetric, ZeppSnapshot, ZeppHeartRate, ZeppSteps, ZeppSleep, ZeppPassiveReadings, ZeppForegroundReadings } from './data.mjs';
/** Host-owned acquisition. Return the one canonical snapshot, or null when no snapshot is available.
 * Honor signal in network/worker reads; forward metrics to acquisition where supported. No implicit polling,
 * login, Google SDK, server or radio is started. A receiver getter or verified Drive record can supply this.
 */
export interface ZeppSnapshotClient {
  readSnapshot(request: { readonly signal: AbortSignal; readonly metrics: readonly ZeppMetric[] }): ZeppSnapshot | null | Promise<ZeppSnapshot | null>;
}
export interface ZeppSnapshotSetup {
  /** Defaults to heart rate, steps and sleep. Additional metrics are opt-in. Host/watch consent remains mandatory. */
  readonly metrics?: readonly ZeppMetric[];
}
export interface ZeppSnapshotRequest { readonly signal?: AbortSignal }
export interface ZeppSnapshotSession { readonly metrics: readonly ZeppMetric[] }
type Reader<T> = (request: ZeppSnapshotRequest | undefined, context: HealthOperationContext<ZeppSnapshotSession>) => Promise<HealthPayload<T, ZeppSnapshot, never> | HealthFailure>;
/** Native and archive paths share the exact validated envelope; sleep clocks stay minutes from local midnight.
 * Missing data is explicit, zero/null are retained, no timestamps/HRV/raw PPG inferred. .api is exactly C.
 * disconnect fences common reads; the caller retains ownership of its receiver, Google credentials and polling.
 */
export function zeppSnapshotDevice<const C extends ZeppSnapshotClient>(client: C): Readonly<{
  id: 'zepp-snapshot'; transport: 'native'; api: C;
  setup(input?: ZeppSnapshotSetup): { readonly status: 'ready'; readonly session: ZeppSnapshotSession };
  /** Native bpm fields; observedAt is snapshot capture time, not a heart-rate sample timestamp. */
  getHeartRate: Reader<ZeppHeartRate>;
  /** Native count/target. Omitted readings and zero are distinct. */
  getSteps: Reader<ZeppSteps>;
  /** Native sleep info, stages and stage constants. No UTC conversion or automatic Sleep.updateInfo(). */
  getSleep: Reader<ZeppSleep>;
  /** Native last measurement value, measurement time and result code. */
  getOxygenSaturation: Reader<NonNullable<ZeppPassiveReadings['bloodOxygen']>>;
  /** Native surface temperature and last measurement time. */
  getTemperature: Reader<NonNullable<ZeppPassiveReadings['skinTemperature']>>;
  /** Foreground callback tuples in native cm/s² with independent observation timestamps. */
  getAccelerometer: Reader<NonNullable<ZeppForegroundReadings['accelerometer']>>;
  /** Foreground callback tuples in native deg/s with independent observation timestamps. */
  getGyroscope: Reader<NonNullable<ZeppForegroundReadings['gyroscope']>>;
  commands: {
    /** One acquisition for a coherent, selected snapshot; normal getters acquire independently. */
    snapshot(request: ZeppSnapshotRequest | undefined, context: HealthOperationContext<ZeppSnapshotSession>): Promise<ZeppSnapshot>;
  };
}>;
