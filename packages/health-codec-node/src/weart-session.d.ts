import type { WeartTcpOptions, WeartTcpSource, WeartTcpEndpoint, WeartTcpClose, WeartTcpStats, WeartStatusQuery, WeartQueryReceipt } from './weart.js';
import type { WeartModel, WeartHand, WeartFrame, WeartMessage, WeartVec3, WeartG1Tracking, WeartProTracking, WeartG1Device, WeartProDevice, WeartAnalogSensor } from 'health-codec/local/weart';
export { WeartTcpError } from './weart.js';
import type { WeartControlPolicy, WeartOutput, WeartOutputReceipt, WeartStopReceipt, WeartGlobalCommand, WeartGlobalReceipt, WeartControlState } from './weart-controls.js';
export * from './weart-controls.js';
export interface WeartIdentity<M extends WeartModel = WeartModel> {
  readonly model: M;
  /** Exact nonempty native identifier text;no case/separator/address rewriting. */ readonly macAddress: string;
  readonly handSide: WeartHand;
}
export interface WeartDeviceOptions<M extends WeartModel = WeartModel> extends WeartTcpOptions, WeartIdentity<M> {
  /** Absent by default. Explicit host limits/roles are checked again in the native worker. */ readonly controls?: WeartControlPolicy;
  /** Required true:host grants access to the whole endpoint's raw records,including both hands in G1 Tracking. */ readonly endpointRawAccess: true;
  /** Complete expected endpoint inventory,default[the selected device].1..2 devices,unique hands and MAC strings.
   * No connected foreign/duplicate/missing/changed hand/model is silently accepted.
   */ readonly expectedDevices?: readonly WeartIdentity[];
  /** Worker-side inventory bootstrap deadline,defaults10000ms;1..300000. */ readonly discoveryTimeoutMs?: number;
  /** Selected worker's decoded queue,defaults256 frames;1..16384. Overflow closes visibly. */ readonly maxQueuedFrames?: number;
  /** Raw source-byte budget across queued frames,defaults2MiB;1KiB..32MiB. Not a total heap limit. */ readonly maxQueuedBytes?: number;
  /** Raw source-byte budget across unique retained native/metric frames,defaults4MiB;1KiB..64MiB. */ readonly maxRetainedBytes?: number;
  /** Pending cached/fresh read waiters,defaults16;1..64. */ readonly maxPendingReads?: number;
  /** Deadline for one awaited native/common callback,defaults5000ms;1..300000. */ readonly callbackTimeoutMs?: number;
  /** Serial,awaited complete native records after inventory readiness. No silent record loss.
   * Return promptly or await bounded work;do not wait for a future record on this same cursor.
   * Slow consumers eventually apply worker queue limits. Rejection/timeout closes the owned endpoint.
   */ readonly onRecord?: (record: WeartNativeRecord<M>, connection: WeartDeviceConnection<M>) => unknown;
}
export interface WeartReadRequest {
  readonly signal?: AbortSignal;
  /** Wait for an absent/fresh value,default native readTimeoutMs.1..300000. */ readonly timeoutMs?: number;
  /** Require recent host-observed cache data;0..300000ms.0 waits for a future record;omission permits existing cached native data. */ readonly maxAgeMs?: number;
  /** Require a record sequence strictly greater than this host counter,not native ts. */ readonly afterSequence?: number;
}
export interface WeartNativeRecord<M extends WeartModel = WeartModel> {
  /** One-based parent-observed native frame counter,not a hardware sample counter. */ readonly sequence: number;
  readonly batchSequence: number;
  readonly receivedTimeMs: number;
  /** Worker performance clock at chunk consumption;not acquisition time. */ readonly receivedMonotonicMs: number;
  /** Parent performance clock for local cache age checks;separate from the worker clock. */ readonly observedMonotonicMs: number;
  readonly source: WeartTcpSource;
  readonly selected: WeartIdentity<M>;
  readonly rawScope: 'endpoint';
  /** Entire unmodified native frame;rawBytes are shared caller-visible typed arrays,treat them as readonly. */ readonly frame: WeartFrame;
}
type Fingers<M extends WeartModel, T> = { readonly thumb?: T; readonly index?: T; readonly middle?: T; readonly palm?: T } & (M extends 'pro' ? { readonly annular?: T; readonly pinky?: T } : {});
export type WeartAxes<M extends WeartModel> = { readonly handSide: WeartHand; readonly points: Fingers<M, WeartVec3 | null> };
export type WeartSelectedTracking<M extends WeartModel> = M extends 'g1' ? WeartG1Tracking['RIGHT'] & { readonly handSide: WeartHand; readonly tracking: WeartG1Tracking['tracking']; readonly marker: WeartG1Tracking['marker'] } : WeartProTracking;
export type WeartMetricData<M extends WeartModel> = {
  readonly activity: WeartSelectedTracking<M>;
  readonly accelerometer: WeartAxes<M>;
  readonly gyroscope: WeartAxes<M>;
  readonly events: WeartMessage;
} & (M extends 'g1' ? {
  readonly temperature: { readonly handSide: WeartHand; readonly points: Fingers<'g1', Pick<WeartAnalogSensor, 'ntcTemperatureRaw' | 'ntcTemperatureConverted'>> };
  readonly force: { readonly handSide: WeartHand; readonly points: Fingers<'g1', Pick<WeartAnalogSensor, 'forceSensingRaw' | 'forceSensingConverted'>> };
} : {});
export type WeartMetric<M extends WeartModel> = keyof WeartMetricData<M> & string;
export type WeartSample<M extends WeartModel, K extends WeartMetric<M> = WeartMetric<M>> = K extends WeartMetric<M> ? { readonly kind: K; readonly data: WeartMetricData<M>[K]; readonly raw: WeartNativeRecord<M> } : never;
export type WeartKnownType = Extract<WeartMessage, { readonly known: true }>['type'];
type NativeMessageOf<Message, T> = Message extends { readonly known: true; readonly type: infer K } ? T extends K ? Message & { readonly type: T } : never : never;
export type WeartTypedNativeRecord<M extends WeartModel, T extends WeartKnownType> = Omit<WeartNativeRecord<M>, 'frame'> & { readonly frame: Omit<WeartFrame, 'message'> & { readonly message: NativeMessageOf<WeartMessage, T> } };
export type WeartModelDevice<M extends WeartModel> = M extends 'g1' ? WeartG1Device : WeartProDevice;
export interface WeartDeviceProfile<M extends WeartModel> {
  readonly selected: WeartIdentity<M>;
  readonly expectedDevices: readonly WeartIdentity[];
  readonly rawScope: 'endpoint';
  readonly capabilities: readonly (WeartMetric<M> | 'profile' | 'devices')[];
  readonly controlPolicy: WeartControlPolicy | null;
  /** Latest matching model-status payload;optional source members remain optional. */ readonly device: WeartModelDevice<M>;
}
export interface WeartDeviceSnapshot<M extends WeartModel> {
  readonly profile: WeartDeviceProfile<M>;
  readonly raw: { readonly middleware: WeartNativeRecord<M>; readonly deviceStatus: WeartNativeRecord<M> };
  readonly latest: { readonly [K in WeartMetric<M>]?: WeartSample<M, K> };
}
export interface WeartDeviceConnection<M extends WeartModel> {
  readonly selected: WeartIdentity<M>;
  readonly source: WeartTcpSource;
  readonly endpoint: WeartTcpEndpoint;
  readonly closed: boolean;
  readonly closeResult: WeartDeviceClose | undefined;
  close(): Promise<WeartDeviceClose>;
  /** One finite cue;busy while another cue/stop is owned. Requires output role,explicit limits,fresh inventory,RUNNING/enabled middleware and a reported connected point. */
  output(request: WeartOutput<M>, signal?: AbortSignal): Promise<WeartOutputReceipt<M>>;
  /** Stops only this owner's finite output. Globals use explicit paired controls or disconnect cleanup. */
  stop(signal?: AbortSignal): Promise<WeartStopReceipt>;
  /** Latest source values,not an atomic multi-sensor/acquisition snapshot. */ snapshot(): WeartDeviceSnapshot<M>;
  /** Returns cache immediately by default;maxAgeMs/afterSequence require fresh native records when specified.
   * No synthetic measurements,axes,units,timestamps or unset analog fields are inserted.
   */ current<K extends WeartMetric<M>>(metric: K, request?: WeartReadRequest): Promise<WeartSample<M, K>>;
  readonly api: {
    sendQuery(query: WeartStatusQuery): Promise<WeartQueryReceipt>;
    /** Explicit allowlisted native global command. Enabling commands are paired with cleanup on close/watchdog.
     * A write receipt is not calibration completion or physical acknowledgement. Abort closes the owner.
     */ sendControl(command: WeartGlobalCommand, signal?: AbortSignal): Promise<WeartGlobalReceipt>;
    /** Cached worker state;no polling IPC. Null means read-only owner. */ controlState(): WeartControlState | null;
    /** Native SDK vocabulary,full typed payload and raw bytes. G1 ToF,Pro wrist/quaternion/master/node/status/future fields remain accessible here or via onRecord. */
    currentNative<T extends WeartKnownType>(type: T, request?: WeartReadRequest): Promise<WeartTypedNativeRecord<M, T>>;
  };
  stats(): { readonly observedRecords: number; /** Non-inventory packets received before inventory readiness;never attributed/cached as selected sensor data. */ readonly preReadyRecordsSkipped: number; readonly callbackCount: number; readonly cachedNativeTypes: number; readonly cachedMetrics: number; readonly retainedSourceBytes: number; readonly pendingReads: number; readonly ready: boolean; readonly tcp: WeartTcpStats };
}
/** Selected-owner failures stay distinct from the underlying socket's cleanup reason. */
export interface WeartDeviceClose extends WeartTcpClose { readonly transportReason: WeartTcpClose['reason']; }
/** Pins complete inventory and whole-endpoint raw access,starts one worker and sends only status queries.
 * Desired telemetry must already be enabled by an authorized owner. No startup/feed/output control is implicit.
 * Common adapters use the same owner;only this explicit import loads the selected cache/guard layer.
 */
export function connectWeartDevice<const M extends WeartModel>(options: WeartDeviceOptions<M>): Promise<WeartDeviceConnection<M>>;
