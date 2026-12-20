import type {
  HealthClientOptions,
  HealthProvider,
} from "../../local/health/types.js";
/** Temperature is named in vendor release notes without an exact native identifier.
 * Choose only a type actually observed from the selected publisher;no default/mapping is guessed. */
export type CircularTemperature<P extends HealthProvider> =
  P extends "healthkit"
    ? "bodyTemperature" | "basalBodyTemperature"
    : "bodyTemperature" | "basalBodyTemperature" | "skinTemperature";
export type CircularOptions<
  P extends HealthProvider = HealthProvider,
  T extends CircularTemperature<P> | undefined = undefined,
> = Omit<HealthClientOptions, "originAppIds"> & {
  readonly provider: P;
  readonly originAppIds: readonly string[];
  /** Optional explicit observed temperature record. Omit to advertise no temperature getter. */
  readonly temperatureRecord?: T;
};
export type CircularMetric<
  P extends HealthProvider,
  T extends CircularTemperature<P> | undefined = undefined,
> =
  | "sleep"
  | "heartRate"
  | "steps"
  | "bloodOxygen"
  | "respiratoryRate"
  | "exercise"
  | (P extends "healthkit" ? "hrvSdnn" : "hrvRmssd")
  | Exclude<T, undefined>;
export interface CircularSetup<
  P extends HealthProvider,
  T extends CircularTemperature<P> | undefined = undefined,
> {
  /** Default sleep+heartRate;request HRV,exercise,respiration and explicit temperature only when needed. */
  readonly metrics?: readonly CircularMetric<P, T>[];
  readonly requestPermissions?: boolean;
}
export interface CircularProfile<
  P extends HealthProvider,
  T extends CircularTemperature<P> | undefined = undefined,
> {
  readonly kind: "shared-health-store-contract";
  readonly brand: "Circular";
  readonly provider: P;
  readonly originAppIds: readonly string[];
  readonly metrics: readonly CircularMetric<P, T>[];
  /** Store statistics retain their native names. No RMSSD/SDNN equivalence or conversion. */
  readonly hrvRecord: P extends "healthkit" ? "hrvSdnn" : "hrvRmssd";
  readonly temperatureRecord: T;
  readonly temperatureMapping: "host-selected-observed-type";
  readonly deviceIdentity: "publisher-only";
  readonly rawPpg: false;
  readonly rawEcg: false;
  readonly cloudLogin: false;
}
