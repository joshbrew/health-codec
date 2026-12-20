import type {
  HealthClientOptions,
  HealthProvider,
} from "../../local/health/types.js";
/** Select exact native publisher IDs observed in this user's records;not guessed model/package aliases. */
export type RingConnOptions<P extends HealthProvider = HealthProvider> = Omit<
  HealthClientOptions,
  "originAppIds"
> & { readonly provider: P; readonly originAppIds: readonly string[] };
export type RingConnSharedMetric =
  | "sleep"
  | "heartRate"
  | "restingHeartRate"
  | "steps"
  | "bodyMass"
  | "bloodOxygen"
  | "activeEnergy"
  | "height"
  | "respiratoryRate";
export type RingConnMetric<P extends HealthProvider> =
  | RingConnSharedMetric
  | (P extends "health-connect" ? "skinTemperature" : never);
export interface RingConnSetup<P extends HealthProvider> {
  /** Defaults sleep+heartRate. An empty list rejects;other native record families require explicit selection. */
  readonly metrics?: readonly RingConnMetric<P>[];
  /** Native prompt only when true. Apple prompt completion never proves a read grant. */
  readonly requestPermissions?: boolean;
}
export interface RingConnProfile<P extends HealthProvider> {
  readonly kind: "shared-health-store-contract";
  readonly brand: "RingConn";
  readonly provider: P;
  readonly originAppIds: readonly string[];
  readonly metrics: readonly RingConnMetric<P>[];
  /** Software contract only;not physical identity,firmware detection or permission proof. */
  readonly deviceIdentity: "publisher-only";
  readonly rawPpg: false;
  readonly cloudLogin: false;
}
