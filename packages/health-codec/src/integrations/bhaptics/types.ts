import type { JsonValue } from "../../files/json.js";
/** Exact source SDK position vocabulary. Device model/motor count are not inferred from this enum. */
export type BhapticsPosition =
  | "Vest"
  | "ForearmL"
  | "ForearmR"
  | "Head"
  | "HandL"
  | "HandR"
  | "FootL"
  | "FootR"
  | "GloveL"
  | "GloveR";
/** Initialized vendor wasm-bindgen namespace, not the lossy Tact default wrapper.
 * App supplies licensed SDK assets and initializes its WASM explicitly. No vendor code is bundled.
 * Methods retain native spelling, argument order, promise results and diagnostics. */
export interface BhapticsSdk {
  registry_and_initialize(
    appId: string,
    apiKey: string,
    initJson: string,
  ): Promise<boolean>;
  remote_registry_and_initialize(
    host: string,
    appId: string,
    apiKey: string,
    initJson: string,
  ): Promise<boolean>;
  retry_initialize(appId: string, apiKey: string): Promise<void>;
  close(): Promise<void>;
  is_connected(): Promise<boolean>;
  is_bhaptics_player_running(): Promise<boolean>;
  is_bhaptics_player_installed(): Promise<boolean>;
  run_bhaptics_player(tryLaunch: boolean): Promise<boolean>;
  get_device_info_json(): Promise<string>;
  get_haptic_mappings_json(): Promise<string>;
  get_event_time(eventKey: string): Promise<number>;
  is_bhaptics_device_connected(position: number): Promise<boolean>;
  is_playing_event(): Promise<boolean>;
  is_playing_event_by_request_id(requestId: number): Promise<boolean>;
  is_playing_event_by_event_id(eventKey: string): Promise<boolean>;
  play_event(eventKey: string, deviceIndex: number): Promise<number>;
  play_without_result(
    eventKey: string,
    intensity: number,
    durationRatio: number,
    angleX: number,
    offsetY: number,
    deviceIndex: number,
  ): Promise<void>;
  play_param(
    eventKey: string,
    intensity: number,
    durationRatio: number,
    angleX: number,
    offsetY: number,
    deviceIndex: number,
  ): Promise<number>;
  play_with_start_time(
    eventKey: string,
    startMs: number,
    intensity: number,
    durationRatio: number,
    angleX: number,
    offsetY: number,
    deviceIndex: number,
  ): Promise<number>;
  play_loop(
    eventKey: string,
    intensity: number,
    durationRatio: number,
    angleX: number,
    offsetY: number,
    interval: number,
    maxCount: number,
    deviceIndex: number,
  ): Promise<number>;
  play_dot(
    position: number,
    durationMs: number,
    motors: Int32Array,
    deviceIndex: number,
  ): Promise<number>;
  play_path(
    position: number,
    durationMs: number,
    x: Float32Array,
    y: Float32Array,
    intensity: Int32Array,
    deviceIndex: number,
  ): Promise<number>;
  play_glove(
    position: number,
    motors: Int32Array,
    playtimes: Int32Array,
    shapes: Int32Array,
    repeatCount: number,
  ): Promise<number>;
  /** Native frequency number; the source declaration does not establish device-specific units/range. */
  play_glove_dk3(
    position: number,
    motors: Int32Array,
    playtimes: Int32Array,
    shapes: Int32Array,
    frequency: number,
    repeatCount: number,
  ): Promise<number>;
  stop_by_request_id(requestId: number): Promise<void>;
  stop_by_event_name(eventKey: string): Promise<void>;
  stop_all(): Promise<void>;
  pause(eventKey: string): Promise<void>;
  resume(eventKey: string): Promise<void>;
  ping(address: string): Promise<void>;
  ping_all(): Promise<void>;
  set_device_vsm(address: string, vsm: number): Promise<void>;
  swap_position(address: string): Promise<void>;
}
export interface BhapticsTarget {
  readonly position: BhapticsPosition;
  /** Explicit SDK index, never silently -1/broadcast. SDK inventory does not prove its MAC mapping. */
  readonly deviceIndex: number;
  /** Application-verified model/layout assertion; not a measured SDK capability. */
  readonly motorCount: number;
}
export interface BhapticsOptions<
  S extends BhapticsSdk = BhapticsSdk,
  T extends Record<string, BhapticsTarget> = Record<string, BhapticsTarget>,
> {
  readonly sdk: S;
  readonly targets: T;
  /** Declared event-key allowlist. Mappings can span positions; this is an application SDK session. */
  readonly eventKeys?: readonly string[];
  /** Per-operation deadline, 1..60000 ms; default 5000. Timeout closes admission, not the native promise. */
  readonly requestTimeoutMs?: number;
  /** Caller wait budget, 1..60000 ms; default 2000. Late cleanup continues and holds the lease. */
  readonly closeTimeoutMs?: number;
  /** Conservative per-command output budget, 1..60000 ms; default 5000. */
  readonly maxDurationMs?: number;
  /** Tracked IDs, 1..4096, default 256. Retire completed cues using explicit scoped stop. */
  readonly maxOwnedRequests?: number;
  /** Lifetime cancellation; closing admission is immediate, native cleanup is awaited separately. */
  readonly signal?: AbortSignal;
}
export interface BhapticsLogin {
  readonly appId: string;
  readonly apiKey: string;
  /** Explicit remote Player endpoint. Omit for the SDK's local route; never guessed/scanned. */
  readonly remote?: string;
}
export type BhapticsPlay<K extends string = string> =
  | {
      readonly kind: "dot";
      readonly target: K;
      /** Integer 0..100 values; exactly the target's caller-verified motorCount. */
      readonly motorValues: readonly number[];
      /** Integer milliseconds, 1..configured maxDurationMs. */
      readonly duration: number;
    }
  | {
      readonly kind: "path";
      readonly target: K;
      /** Simultaneous spatial points, 0..1; same 1..256 length as y/intensity, not a timeline. */
      readonly x: readonly number[];
      /** Spatial coordinates 0..1; copied to Float32Array for SDK dispatch. */
      readonly y: readonly number[];
      /** Integer 0..100 per spatial point, same length as x/y. */
      readonly intensity: readonly number[];
      /** Integer milliseconds, 1..configured maxDurationMs. */
      readonly duration: number;
    }
  | {
      readonly kind: "glove";
      readonly target: K;
      /** Eight integer motor intensities 0..100; GloveL/R only. Native output is position-scoped. */
      readonly motors: readonly number[];
      /** Eight native codes {1,2,4,6,8} for {5,10,20,30,40} ms; not arbitrary milliseconds. */
      readonly playtimes: readonly number[];
      /** Eight integer shapes: 0 constant, 1 decay to half, 2 rise from half. */
      readonly shapes: readonly number[];
      /** Positive total play count; maximum motor playtime × count must fit the output budget. */
      readonly repeatCount: number;
    }
  | {
      readonly kind: "event";
      readonly eventKey: string;
      /** Explicit nonnegative SDK index; -1 broadcast is not admitted by the managed wrapper. */
      readonly deviceIndex: number;
      /** Playback offset in ms, NOT scheduling delay. */ readonly startTime?: number;
      readonly intensityRatio?: number;
      /** Positive native duration multiplier; full mapped duration must fit the configured budget. */
      readonly durationRatio?: number;
      /** Native vest horizontal rotation, 0..360 degrees; default 0. */
      readonly offsetX?: number;
      /** Native vertical offset, -0.5..0.5; default 0. */
      readonly offsetY?: number;
    }
  | {
      readonly kind: "loop";
      readonly eventKey: string;
      readonly deviceIndex: number;
      /** Integer milliseconds of pause BETWEEN plays, not a start delay. */
      readonly interval: number;
      /** Positive total play count; SDK's silent coercion of zero is not used. */
      readonly maxCount: number;
      readonly intensityRatio?: number;
      readonly durationRatio?: number;
      readonly offsetX?: number;
      readonly offsetY?: number;
    };
/** Documented inventory fields plus unknown native fields, retained without model-name coercion. */
export interface BhapticsDeviceInfo {
  readonly position: number;
  readonly deviceName: string;
  readonly address: string;
  readonly connected: boolean;
  readonly paired: boolean;
  readonly battery: number;
  readonly audioJackIn: boolean;
  readonly vsm: number;
  readonly [key: string]: JsonValue;
}
export interface BhapticsMapping {
  readonly eventName: string;
  /** Native mapped duration in milliseconds; zero means unregistered in the playback lookup. */
  readonly eventTime: number;
  readonly [key: string]: JsonValue;
}
export interface BhapticsJson<T> {
  readonly rawText: string;
  readonly data: readonly T[];
}
export interface BhapticsPlayReceipt {
  readonly requestId: number;
  readonly outcome: "sdk-request-id";
  readonly physicalOutput: "unknown";
}
export interface BhapticsStopReceipt {
  readonly requestId: number;
  readonly stopResult: void;
  readonly playing: boolean;
  readonly outcome: "sdk-reported-inactive" | "sdk-reported-playing";
}
export interface BhapticsNativeClose {
  readonly released: boolean;
  readonly possibleOutput: boolean;
  readonly sdkDisconnected: boolean;
  readonly stopped: readonly BhapticsStopReceipt[];
  readonly errors: readonly unknown[];
}
export interface BhapticsClose {
  readonly forced: boolean;
  readonly pendingRequests: number;
  readonly native: BhapticsNativeClose | "not-opened" | "failed" | "deadline";
}
