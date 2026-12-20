import type {
  ManusHost,
  ManusNativeStream,
  ManusHapticAuthorization,
} from "health-codec/local/manus";
export interface ManusCoordinatesBase {
  readonly unitScale: number;
  readonly useWorldCoordinates: boolean;
}
export type ManusCoordinates =
  | (ManusCoordinatesBase & {
      readonly kind: "vuh";
      readonly view: 1 | 2 | 3 | 4 | 5 | 6;
      readonly up: 1 | 2 | 3 | 4 | 5 | 6;
      readonly handedness: 1 | 2;
    })
  | (ManusCoordinatesBase & {
      readonly kind: "direction";
      readonly x: 1 | 2 | 3 | 4 | 5 | 6;
      readonly y: 1 | 2 | 3 | 4 | 5 | 6;
      readonly z: 1 | 2 | 3 | 4 | 5 | 6;
    });
export interface ManusNativeConfigurationBase {
  readonly exclusiveSdk: true;
  readonly endpointRawAccess: true;
  readonly expectedSdkVersion: string;
  readonly coordinates: ManusCoordinates;
  /** Core common handle requires landscape and at least one glove activity stream. Native host also supports the remaining callbacks. */ readonly streams: readonly ManusNativeStream[];
  readonly includeGestureNames?: boolean;
  readonly includeRawNodeInfo?: boolean;
  readonly maxNodesPerSkeleton?: number;
  readonly maxGesturesPerSet?: number;
  readonly maxGestureSets?: number;
  readonly maxLogBytes?: number;
  readonly callbackDrainTimeoutMs?: number;
  readonly queue?: {
    readonly records?: number;
    readonly bytes?: number;
    readonly frameBytes?: number;
    readonly frameValues?: number;
  };
  readonly haptics?: {
    readonly exclusiveActuators: true;
    readonly maxHoldMs: number;
    readonly maxPower: number;
    readonly gloves: readonly ManusHapticAuthorization[];
  };
}
export type ManusNativeConfiguration = ManusNativeConfigurationBase &
  (
    | {
        readonly mode: "remote";
        readonly host: {
          readonly hostName: string;
          readonly ipAddress: string;
        };
        readonly autoUserAssignment?: never;
        readonly settingsLocation?: never;
        readonly logLocation?: never;
      }
    | {
        readonly mode: "integrated";
        readonly autoUserAssignment: boolean;
        readonly settingsLocation?: string;
        readonly logLocation?: string;
        readonly host?: never;
      }
  );
export interface ManusProcessStats {
  readonly ordinaryPending: number;
  readonly stopPending: number;
  readonly processExited: boolean;
  readonly stderrBytes: number;
  readonly receiveBufferBytes: number;
  readonly writeBufferBytes: number;
}
export interface ManusProcessClose {
  readonly native?: unknown;
  readonly terminated: boolean;
  readonly forced: boolean;
  readonly processExited: boolean;
  readonly stderrBytes: number;
}
export interface ManusProcessApi {
  processStats(): ManusProcessStats;
  readonly lastProcessClose: ManusProcessClose | undefined;
}
export interface ManusProcessOptions {
  /** Absolute path to the separately built native gateway executable. Never downloaded/resolved from PATH. */ readonly executable: string;
  /** Literal argv,no shell. Primarily useful for a separately built test/host executable. */ readonly args?: readonly string[];
  readonly sdk: ManusNativeConfiguration;
  readonly requestTimeoutMs?: number;
  readonly closeTimeoutMs?: number;
  /** Canonical response wire limit,default8MiB,range128KiB..64MiB. Source snapshot limits remain independently configurable on manusDevice. */ readonly maxFrameBytes?: number;
}
/** Inert process-host definition for the canonical manusDevice factory. Native work runs in the optional child;no backend starts until open(). */
export function createManusProcessHost(
  options: ManusProcessOptions,
): ManusHost<ManusProcessApi>;
