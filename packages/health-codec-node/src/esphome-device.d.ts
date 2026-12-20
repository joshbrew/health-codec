import type {
  CallbackDeviceDefinition,
  LocalReadRequest,
} from "health-codec/api/local";
import type {
  HealthMetric,
  HealthOperationContext,
  HealthPayload,
  HealthSetupResult,
  healthGetters,
} from "health-codec/api";
import type { DeviceInfoResponse } from "health-codec/local/esphome/native";
import type {
  EsphomeEncryption,
  EsphomeNativeClose,
  EsphomeNativeConnection,
  EsphomeNativeRecord,
} from "./esphome.js";
import type {
  EsphomeEntitySelector,
  EsphomeDataDomain,
  EsphomeEntityBindings,
  EsphomeSelectedOptions,
  EsphomeDeviceConnection,
  EsphomeDeviceReading,
  EsphomeDeviceSnapshot,
  EsphomeEntitySample,
} from "./esphome-session.js";
export type EsphomeNativeBindings = Partial<
  Record<
    Exclude<HealthMetric, "events" | "profile" | "devices">,
    EsphomeEntitySelector<EsphomeDataDomain>
  >
>;
type MapOf<B> = {
  readonly [K in keyof B]-?: Extract<
    B[K],
    EsphomeEntitySelector<EsphomeDataDomain>
  >;
};
export interface EsphomeNativeSetup {
  /** false provides firmware/network permission guidance without I/O. */ readonly apiReady?: boolean;
  /** Required only if not provided in definition options. Conflicting sources reject. */ readonly encryption?: EsphomeEncryption;
}
export interface EsphomeNativeDeviceOptions extends Omit<
  EsphomeSelectedOptions,
  "signal" | "encryption"
> {
  readonly encryption?: EsphomeEncryption;
  /** Optional native record observer installed before discovery/pump;all proxy/control record types remain available. */ readonly onRecord?: (
    record: EsphomeNativeRecord,
    session: EsphomeNativeConnection,
  ) => unknown;
  /** Native observer selection before credit accounting;installed before discovery. */ readonly onRecordFilter?: (
    record: EsphomeNativeRecord,
  ) => boolean;
  readonly maxBufferedReadings?: number;
  readonly maxBufferedBytes?: number;
}
type Reading<B extends EsphomeEntityBindings> =
  EsphomeDeviceReading<B> | EsphomeDeviceSnapshot<B>;
type Routes<B extends EsphomeEntityBindings> = {
  readonly [K in keyof B]: {
    readonly select: (
      r: Reading<B>,
      c: EsphomeDeviceConnection<B>,
    ) =>
      | EsphomeEntitySample<Extract<B[K]["domain"], EsphomeDataDomain>>["data"]
      | undefined;
  };
} & {
  readonly profile: {
    readonly select: (
      r: Reading<B>,
      c: EsphomeDeviceConnection<B>,
    ) => EsphomeDeviceSnapshot<B>;
  };
  readonly events: {
    readonly select: (
      r: Reading<B>,
      c: EsphomeDeviceConnection<B>,
    ) => readonly EsphomeDeviceReading<B>[];
  };
  readonly devices: {
    readonly select: (
      r: Reading<B>,
      c: EsphomeDeviceConnection<B>,
    ) => DeviceInfoResponse;
  };
};
type Base<B extends EsphomeEntityBindings> = CallbackDeviceDefinition<
  EsphomeNativeSetup,
  EsphomeDeviceConnection<B>,
  Reading<B>,
  Routes<B>
>;
type Cached<B extends EsphomeEntityBindings> = {
  readonly [
    K in keyof B as K extends HealthMetric ? (typeof healthGetters)[K] : never
  ]: (
    request: LocalReadRequest | undefined,
    c: HealthOperationContext<EsphomeDeviceConnection<B>>,
  ) => Promise<
    HealthPayload<
      EsphomeEntitySample<Extract<B[K]["domain"], EsphomeDataDomain>>["data"],
      EsphomeEntitySample<
        Extract<B[K]["domain"], EsphomeDataDomain>,
        K & string
      >
    >
  >;
};
export type EsphomeNativeDeviceDefinition<B extends EsphomeEntityBindings> =
  Omit<
    Base<B>,
    | keyof Cached<B>
    | "api"
    | "setup"
    | "getProfile"
    | "getEvents"
    | "getDevices"
  > &
    Cached<B> & {
      readonly setup: (
        input: EsphomeNativeSetup,
        c: HealthOperationContext,
      ) => Promise<HealthSetupResult<EsphomeDeviceConnection<B>>>;
      readonly api: Base<B>["api"] & {
        readonly lastCloseResult: EsphomeNativeClose | undefined;
      };
      readonly getProfile: (
        request: LocalReadRequest | undefined,
        c: HealthOperationContext<EsphomeDeviceConnection<B>>,
      ) => Promise<
        HealthPayload<EsphomeDeviceSnapshot<B>, EsphomeDeviceSnapshot<B>>
      >;
      readonly getEvents: (
        request: LocalReadRequest | undefined,
        c: HealthOperationContext<EsphomeDeviceConnection<B>>,
      ) => Promise<
        HealthPayload<
          readonly EsphomeDeviceReading<B>[],
          EsphomeDeviceSnapshot<B>
        >
      >;
      readonly getDevices: (
        request: LocalReadRequest | undefined,
        c: HealthOperationContext<EsphomeDeviceConnection<B>>,
      ) => Promise<
        HealthPayload<
          DeviceInfoResponse,
          EsphomeNativeConnection["peer"]["deviceInfo"]
        >
      >;
    };
/** Literal health-metric bindings infer concrete native state/event/chunk fields. No web conversions,synthetic signals,log history or automatic camera/proxy activation. */
export function esphomeNativeDevice<const B extends EsphomeNativeBindings>(
  bindings: B,
  options: EsphomeNativeDeviceOptions,
): EsphomeNativeDeviceDefinition<MapOf<B>>;
