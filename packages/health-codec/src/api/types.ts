import type { SubscribeOptions, OnData, RecordOptions, Subscription, Recording } from './recording.js';
/** Shared vocabulary; the payload for each metric is selected by the concrete source, not by a universal sensor schema. */
export const healthGetters = {
  lipids: 'getLipids',
  force: 'getForce',
  torque: 'getTorque',
  imaging: 'getImaging',
  sleep: 'getSleep',
  heartRate: 'getHeartRate',
  hrv: 'getHrv',
  ppg: 'getPpg',
  nirs: 'getNirs',
  ecg: 'getEcg',
  eeg: 'getEeg',
  eog: 'getEog',
  gaze: 'getGaze',
  pupil: 'getPupil',
  video: 'getVideo',
  audio: 'getAudio',
  emg: 'getEmg',
  accelerometer: 'getAccelerometer',
  gyroscope: 'getGyroscope',
  magnetometer: 'getMagnetometer',
  pressure: 'getPressure',
  eda: 'getEda',
  steps: 'getSteps',
  activity: 'getActivity',
  nutrition: 'getNutrition',
  hydration: 'getHydration',
  glucose: 'getGlucose',
  weight: 'getWeight',
  temperature: 'getTemperature',
  oxygenSaturation: 'getOxygenSaturation',
  bloodPressure: 'getBloodPressure',
  respiration: 'getRespiration',
  bodyComposition: 'getBodyComposition',
  power: 'getPower',
  speed: 'getSpeed',
  cadence: 'getCadence',
  events: 'getEvents',
  profile: 'getProfile',
  devices: 'getDevices',
} as const;
export type HealthMetric = keyof typeof healthGetters;
export type HealthGetter = (typeof healthGetters)[HealthMetric];
export interface HealthSourceInfo {
  /** Host registration key; not an inferred physical serial number or authenticated patient identity. */
  readonly handleId: string;
  readonly id: string;
  readonly transport:
    'cloud' | 'bluetooth' | 'serial' | 'native' | 'lsl' | 'brainflow' | 'file' | (string & {});
}
/** A source-owned clock. Only utc-ms asserts UTC. Calendar dates, device ticks and sample clocks are deliberately distinct. */
export type HealthClock =
  | { readonly kind: 'utc-ms'; readonly timeMs: number }
  | {
      readonly kind: 'device';
      readonly value: number | string | bigint;
      readonly unit?: string;
      readonly clockId: string;
    }
  | {
      readonly kind: 'sample';
      readonly index: number | bigint;
      readonly sampleRateHz?: number;
      readonly clockId: string;
    }
  | { readonly kind: 'calendar'; readonly date: string; readonly timeZone?: string };
/** Optional explicit projection. Native values/units remain authoritative in data/raw. */
export interface HealthQuantity {
  readonly value: number;
  readonly unit: string;
  readonly clock?: HealthClock;
  readonly quality?: string | number | null;
}
export interface HealthSignalChannel {
  readonly name: string;
  /** Native scale/unit; omission means unknown, not volts, g, or a normalised amplitude. */
  readonly unit?: string;
  readonly samples: Readonly<
    Float32Array | Float64Array | Int16Array | Int32Array | Uint16Array | Uint32Array | readonly number[]
  >;
  readonly sampleRateHz?: number;
  readonly clock?: HealthClock;
}
export interface HealthStandardProjection {
  readonly quantities?: readonly HealthQuantity[];
  readonly channels?: readonly HealthSignalChannel[];
  readonly events?: readonly HealthEvent[];
}
/** Authoritative event shape across adapters. Code systems and source-owned clocks remain explicit;source-specific fields live in the payload's raw value. No automatic code,unit or clock conversion. */
export interface HealthEvent {
  readonly clock: HealthClock;
  readonly code: { readonly system: string; readonly value: string | number };
  readonly channel?: string | number;
}
/** One application-facing event batch. Complete original records,including native EOF metadata,stay in raw. done means checked source exhaustion,not a clinical validity claim. */
export interface HealthEventBatch<Raw = unknown> extends HealthPayload<{readonly events: readonly HealthEvent[]}, readonly Raw[]> {
  readonly done: boolean;
}
/** Plug-ins return native typed data plus the unmodified native response. No JSON conversion, unit coercion, or cloning is performed. */
export interface HealthPayload<Data = unknown, Raw = Data, Standard = HealthStandardProjection> {
  readonly data: Data;
  readonly raw: Raw;
  readonly standard?: Standard;
}
export type HealthFailureStatus =
  'unsupported' | 'setup-required' | 'busy' | 'aborted' | 'deadline' | 'closed' | 'source-error';
export interface HealthFailure {
  readonly status: HealthFailureStatus;
  readonly source: HealthSourceInfo;
  readonly operation: string;
  /** Sanitized machine code; never a provider response or token. */ readonly code?: string;
}
export type HealthReadResult<M extends HealthMetric, P extends HealthPayload<unknown, unknown, unknown>> =
  | {
      readonly status: 'ok';
      readonly source: HealthSourceInfo;
      readonly receivedTimeMs: number;
      readonly data: { readonly [K in M]: P['data'] };
      readonly raw: P['raw'];
      readonly standard?: P['standard'];
    }
  | HealthFailure;
export interface HealthSetupAction {
  readonly kind: 'login' | 'token' | 'bluetooth' | 'serial' | 'native-permission' | 'bridge' | 'file';
  /** UI instructions only. Credentials belong in a host-owned adapter, not diagnostic metadata. */
  readonly description?: string;
  readonly authorizationUrl?: string;
}
export type HealthSetupResult<Session> =
  | { readonly status: 'ready'; readonly session: Session }
  | { readonly status: 'action-required'; readonly action: HealthSetupAction };
/** start() failed to reach readiness. Inspect result/action without losing the provider-specific login or chooser workflow. */
export class HealthStartError extends Error {
  readonly code: HealthFailureStatus | 'workflow';
  readonly action?: HealthSetupAction;
  constructor(
    readonly result:
      HealthFailure | { readonly status: 'action-required'; readonly action: HealthSetupAction },
  ) {
    super('Health device setup did not complete');
    this.name = 'HealthStartError';
    this.code = result.status === 'action-required' ? 'workflow' : result.status;
    this.action = result.status === 'action-required' ? result.action : undefined;
  }
}
export interface HealthOperationContext<Session = unknown> {
  readonly source: HealthSourceInfo;
  readonly session: Session;
  /** Use this signal in the underlying SDK/request/stream. Cancellation cannot forcibly stop an arbitrary host callback. */
  readonly signal: AbortSignal;
}
// never[] accepts concrete functions without erasing their parameter/return types in the public handle.
export type HealthOperation = (...args: never[]) => unknown;
export type HealthDeviceDefinition = {
  readonly id: string;
  readonly transport: HealthSourceInfo['transport'];
  readonly setup: HealthOperation;
  readonly beginLogin?: HealthOperation;
  readonly completeLogin?: HealthOperation;
  readonly refreshToken?: HealthOperation;
  readonly disconnect?: HealthOperation;
  /** The exact native client/operations tree. Its existing method and model JSDoc remains visible in editors. */
  readonly api?: object;
  readonly streams?: Partial<Record<HealthMetric, HealthOperation>>;
  /** Explicit source-specific operations. Native request/result types remain unchanged; calls use the common lifecycle/authorization limits. */
  readonly commands?: object;
  /** Command names whose fulfilled result ends this session. The common coordinator disconnects before returning that result and requires fresh setup. Rejected commands leave the lifecycle unchanged. */
  readonly terminalCommands?: readonly string[];
  /** Explicit control commands admitted independently of ordinary reads/streams. The reserved lane has the same maxConcurrent bound; authorization, cancellation and deadlines still apply. A slot stays occupied until the source promise actually settles. */
  readonly reservedCommands?: readonly string[];
} & Partial<Record<HealthGetter, HealthOperation>>;
type Result<F> = F extends HealthOperation ? Awaited<ReturnType<F>> : never;
type PayloadOf<F> = Extract<Result<F>, HealthPayload<unknown, unknown, unknown>>;
type Args<F> = F extends HealthOperation
  ? Parameters<F> extends []
    ? []
    : Parameters<F> extends [infer R, ...unknown[]]
      ? undefined extends R
        ? [request?: R]
        : [request: R]
      : [request?: Parameters<F>[0]]
  : [request?: unknown];
type GetterOf<T, M extends HealthMetric> = (typeof healthGetters)[M] extends keyof T
  ? T[(typeof healthGetters)[M]]
  : never;
export type HealthReadMethod<T, M extends HealthMetric> = (
  ...args: Args<GetterOf<T, M>>
) => Promise<
  [PayloadOf<GetterOf<T, M>>] extends [never] ? HealthFailure : HealthReadResult<M, PayloadOf<GetterOf<T, M>>>
>;
// Each runtime selection from capabilities().read or .stream has one data key.
// Unknown input and output here keep the precise literal overloads intact.
type RuntimeReading<M extends HealthMetric> = M extends HealthMetric
  ? HealthReadResult<M, HealthPayload<unknown, unknown, unknown>>
  : never;
type StreamOf<T, M extends HealthMetric> = T extends { readonly streams: infer S }
  ? M extends keyof S
    ? S[M]
    : never
  : never;
type StreamPayload<F> = F extends HealthOperation
  ? Awaited<ReturnType<F>> extends AsyncIterable<infer P>
    ? Extract<P, HealthPayload<unknown, unknown, unknown>>
    : never
  : never;
export type HealthStreamMethod<T, M extends HealthMetric> = (
  ...args: Args<StreamOf<T, M>>
) => AsyncGenerator<HealthReadResult<M, StreamPayload<StreamOf<T, M>>>>;
type Success<T,M extends HealthMetric> = Extract<HealthReadResult<M,StreamPayload<StreamOf<T,M>>>,{status:'ok'}>;
type DataFor<T,M extends HealthMetric> = StreamPayload<StreamOf<T,M>>['data'];
type StreamKey<T> = T extends {readonly streams:infer S} ? keyof S & HealthMetric : never;
// A channel map supplied at runtime can have no statically known keys.
// Accept a runtime metric from capabilities() only on a streaming definition.
// Check literals against the device's actual keys and request types.
type SelectedStream<T, M extends HealthMetric> = M & (
  HealthMetric extends M ? T extends { readonly streams: unknown } ? unknown : never : StreamKey<T>
);
type SelectedData<T, M extends HealthMetric> = HealthMetric extends M ? unknown : DataFor<T, M>;
type SelectedReading<T, M extends HealthMetric> = HealthMetric extends M
  ? Extract<RuntimeReading<HealthMetric>, { status: 'ok' }>
  : Success<T, M>;
type SetupOf<T> = T extends { readonly setup: infer F } ? F : never;
type Control<T, K extends string> = K extends keyof T ? T[K] : never;
export type HealthCommands<T> = T extends { readonly commands: infer C }
  ? C
  : Readonly<Record<string, never>>;
export type HealthCommandResult<R> =
  | {
      readonly status: 'ok';
      readonly source: HealthSourceInfo;
      readonly receivedTimeMs: number;
      readonly data: R;
    }
  | HealthFailure;
export type HealthCommandMethod<T, K extends keyof HealthCommands<T>> = (
  ...args: Args<HealthCommands<T>[K]>
) => Promise<HealthCommandResult<Result<HealthCommands<T>[K]>>>;
type MetricRequest<T, M extends HealthMetric> =
  Args<GetterOf<T, M>> extends [] ? undefined : Args<GetterOf<T, M>>[0];
export type HealthBatchRequests<T, M extends HealthMetric> = { readonly [K in M]: MetricRequest<T, K> };
export interface HealthBatchResult<T, M extends HealthMetric> {
  readonly status: 'complete' | 'partial';
  readonly source: HealthSourceInfo;
  readonly data: Readonly<Partial<{ [K in M]: PayloadOf<GetterOf<T, K>>['data'] }>>;
  readonly raw: Readonly<Partial<{ [K in M]: PayloadOf<GetterOf<T, K>>['raw'] }>>;
  readonly results: { readonly [K in M]: Awaited<ReturnType<HealthReadMethod<T, K>>> };
}
export type HealthNativeApi<T> = T extends { readonly api: infer A } ? A : Readonly<Record<string, never>>;
export interface HealthDeviceHandle<T extends HealthDeviceDefinition> {
  /** Explicit source force channels and units;never derived from mass or pressure without a declared calibration. */
  readonly getForce: HealthReadMethod<T,'force'>;
  /** Native moment/torque channels with explicit units and axes;no coordinate transformation inferred. */
  readonly getTorque: HealthReadMethod<T,'torque'>;
  /** Native image/volume blocks with original datatype, geometry and clocks; no implicit rendering, scaling or orientation conversion. */
  readonly getImaging: HealthReadMethod<T, 'imaging'>;
  readonly source: HealthSourceInfo;
  /** Full native client/tools, retaining source-specific methods and their original I/O hints. Direct calls use the native API's own policy. */
  readonly api: HealthNativeApi<T>;
  /** Run the selected source's typed setup. OAuth challenges, tokens, radio choosers and native permissions remain adapter-owned. */
  setup(...args: Args<SetupOf<T>>): Promise<Result<SetupOf<T>> | HealthFailure>;
  /** Set up once and return this exact handle, retaining native API methods. Reuses readiness; identical concurrent starts share setup. */
  start(...args: Args<SetupOf<T>>): Promise<HealthDeviceHandle<T>>;
  /** Explicit typed device-specific command; no generic metric conversion or implicit acquisition. */
  command<K extends keyof HealthCommands<T>>(
    name: K,
    ...args: Parameters<HealthCommandMethod<T, K>>
  ): ReturnType<HealthCommandMethod<T, K>>;
  /** Source-specific login initiation. Unsupported sources return an explicit failure through the same handle. */
  beginLogin(
    ...args: Args<Control<T, 'beginLogin'>>
  ): Promise<Result<Control<T, 'beginLogin'>> | HealthFailure>;
  /** Complete a source's login flow; a ready outcome activates its session without exposing credentials in metric results. */
  completeLogin(
    ...args: Args<Control<T, 'completeLogin'>>
  ): Promise<Result<Control<T, 'completeLogin'>> | HealthFailure>;
  /** Explicit host-owned refresh operation. Provider-specific persistence and token rotation stay inside the adapter. */
  refreshToken(
    ...args: Args<Control<T, 'refreshToken'>>
  ): Promise<Result<Control<T, 'refreshToken'>> | HealthFailure>;
  /** Source-native lipid panel, units and raw report. Reported analytes and vendor-calculated LDL/ratios remain explicitly separate. */ readonly getLipids: HealthReadMethod<T, 'lipids'>;
  /** Native sleep records/intervals. No stage, timezone, duration or score is invented. */ readonly getSleep: HealthReadMethod<
    T,
    'sleep'
  >;
  /** Native heart-rate data. Check source fields for units, cadence and quality. */ readonly getHeartRate: HealthReadMethod<
    T,
    'heartRate'
  >;
  /** Native HRV output; RMSSD/SDNN and vendor scores are not interchangeable. */ readonly getHrv: HealthReadMethod<
    T,
    'hrv'
  >;
  /** Source-specific optical PPG channels/raw response, with optional explicit channel projection. */ readonly getPpg: HealthReadMethod<
    T,
    'ppg'
  >;
  /** Source-specific ECG waveforms and measurement settings. */ readonly getEcg: HealthReadMethod<T, 'ecg'>;
  /** Native near-infrared optical data. Intensity,optical density,hemoglobin and saturation remain distinct; no implicit tissue model or concentration conversion. */ readonly getNirs: HealthReadMethod<T,'nirs'>;
  /** Source-specific EEG channels and clock/quality fields. */ readonly getEeg: HealthReadMethod<T, 'eeg'>;
  /** Native electrical eye-movement channels; source electrode placement, units and clocks remain explicit. This does not infer optical gaze coordinates. */ readonly getEog: HealthReadMethod<T, 'eog'>;
  /** Source-native gaze coordinates, confidence, eye-state fields and clocks; pixels/normalized coordinates remain distinct. */ readonly getGaze: HealthReadMethod<T, 'gaze'>;
  /** Native pupil measurements/eye states. Image diameters and physical diameters retain their source units. */ readonly getPupil: HealthReadMethod<T, 'pupil'>;
  /** Native video frames or encoded packets with codec/clock metadata; no implicit pixel conversion. */ readonly getVideo: HealthReadMethod<T, 'video'>;
  /** Native audio frames or encoded packets; no implicit PCM decoding or resampling. */ readonly getAudio: HealthReadMethod<T, 'audio'>;
  /** Source-specific EMG channels; no implicit filtering or rectification. */ readonly getEmg: HealthReadMethod<
    T,
    'emg'
  >;
  /** Native accelerometer samples; scales/axes vary by device. */ readonly getAccelerometer: HealthReadMethod<
    T,
    'accelerometer'
  >;
  /** Native gyroscope samples and scales. */ readonly getGyroscope: HealthReadMethod<T, 'gyroscope'>;
  /** Native magnetic axes/heading; source calibration and coordinate frames remain explicit. */ readonly getMagnetometer: HealthReadMethod<
    T,
    'magnetometer'
  >;
  /** Native barometric/pressure readings; never inferred blood pressure. */ readonly getPressure: HealthReadMethod<
    T,
    'pressure'
  >;
  /** Native electrodermal activity; tonic/phasic values retain source definitions. */ readonly getEda: HealthReadMethod<
    T,
    'eda'
  >;
  /** Native step segments/aggregates; do not assume they can be summed. */ readonly getSteps: HealthReadMethod<
    T,
    'steps'
  >;
  /** Native activities/workouts and source event structures. */ readonly getActivity: HealthReadMethod<
    T,
    'activity'
  >;
  /** Native nutrition fields and units; meal summaries remain distinct from individual foods. */ readonly getNutrition: HealthReadMethod<
    T,
    'nutrition'
  >;
  /** Native water/hydration units and source clocks. */ readonly getHydration: HealthReadMethod<
    T,
    'hydration'
  >;
  /** Native glucose/status/trend fields; censored boundaries stay intact. */ readonly getGlucose: HealthReadMethod<
    T,
    'glucose'
  >;
  /** Native weight and explicit units. */ readonly getWeight: HealthReadMethod<T, 'weight'>;
  /** Native temperature data; absolute readings and deviations stay distinct. */ readonly getTemperature: HealthReadMethod<
    T,
    'temperature'
  >;
  /** Native oxygen saturation data; fractions and percentages are not converted implicitly. */ readonly getOxygenSaturation: HealthReadMethod<
    T,
    'oxygenSaturation'
  >;
  /** Native blood-pressure values, units and measurement context. */ readonly getBloodPressure: HealthReadMethod<
    T,
    'bloodPressure'
  >;
  /** Native respiratory data with original units/sampling. */ readonly getRespiration: HealthReadMethod<
    T,
    'respiration'
  >;
  /** Native composition/fragments,including body fat,mass,impedance and source status; no inferred percentages or complete-record merge. */ readonly getBodyComposition: HealthReadMethod<
    T,
    'bodyComposition'
  >;
  /** Native power/force/torque fields; measurement context and device clocks remain explicit. */ readonly getPower: HealthReadMethod<
    T,
    'power'
  >;
  /** Native speed or cumulative revolution/event-clock data. No wheel circumference is guessed. */ readonly getSpeed: HealthReadMethod<
    T,
    'speed'
  >;
  /** Native cadence or cumulative crank/step data; absent rates are not synthesized from host receipt times. */ readonly getCadence: HealthReadMethod<
    T,
    'cadence'
  >;
  /** Native annotations, event logs and source deletion markers. */ readonly getEvents: HealthReadMethod<
    T,
    'events'
  >;
  /** Native account/profile context; this does not grant sharing or ownership. */ readonly getProfile: HealthReadMethod<
    T,
    'profile'
  >;
  /** Native devices/status inventory; never fabricate physical serials from opaque IDs. */ readonly getDevices: HealthReadMethod<
    T,
    'devices'
  >;
  /** Literal metrics use the named getter's request and result types.
   * For a runtime selection from capabilities().read, validate the native query and payload in your app. */
  read<M extends HealthMetric>(
    metric: M,
    ...args: HealthMetric extends M ? [request?: unknown] : Args<GetterOf<T, M>>
  ): HealthMetric extends M ? Promise<RuntimeReading<M>> : ReturnType<HealthReadMethod<T, M>>;
  /** Read only the requested metrics, sequentially, and group typed native data as {sleep, ppg, ...} alongside unedited responses. */
  getData<M extends HealthMetric>(requests: HealthBatchRequests<T, M>): Promise<HealthBatchResult<T, M>>;
  /** Pull one item at a time. For a name selected from capabilities().stream,
   * check the request and payload against your active channel mapping. */
  stream<M extends HealthMetric>(
    metric: M,
    ...args: HealthMetric extends M ? [request?: unknown] : Args<StreamOf<T, M>>
  ): HealthMetric extends M ? AsyncGenerator<RuntimeReading<M>> : ReturnType<HealthStreamMethod<T, M>>;
  /** Start receiving decoded data. Pass a function or {onData, onError, onStop}.
   * The optional last argument is the same request you would pass to stream().
   * For a stream chosen at runtime, check the active mapping before using the decoded data.
   * Call subscription.stop() to finish or return false from onData. */
  subscribe<M extends HealthMetric>(
    metric: SelectedStream<T, M>,
    callbacks: OnData<SelectedData<T, M>, SelectedReading<T, M>>
      | SubscribeOptions<SelectedData<T, M>, SelectedReading<T, M>>,
    ...args: HealthMetric extends M ? [request?: unknown] : Args<StreamOf<T, M>>
  ): Subscription;
  /** Keep recent samples in memory. Await getBatch(n), read latest(n), iterate batches(n) or set onBatch.
   * Numeric LSL, BrainFlow, SignalBlock, same-rate EDF/BDF and Bluetooth heart rate work directly.
   * For other formats use select(data, reading) to check the layout and supply values and timestamps. */
  record<M extends HealthMetric>(
    metric: SelectedStream<T, M>,
    ...args: HealthMetric extends M
      ? [options?: RecordOptions<unknown, SelectedReading<T, M>>, request?: unknown]
      : [] extends Args<StreamOf<T, M>>
        ? [options?: RecordOptions<DataFor<T, M>, Success<T, M>>, ...Args<StreamOf<T, M>>]
        : [options: RecordOptions<DataFor<T, M>, Success<T, M>>, ...Args<StreamOf<T, M>>]
  ): Recording;
  /** Expected registered operations; connection/firmware-specific availability remains the adapter's responsibility. */
  capabilities(): Readonly<{
    read: readonly HealthMetric[];
    stream: readonly HealthMetric[];
    commands: readonly string[];
    /** Explicit controls with a separate bounded admission lane. Empty when none are declared. */
    reservedCommands: readonly string[];
    login: boolean;
    refresh: boolean;
  }>;
  state(): 'setup-required' | 'setting-up' | 'action-required' | 'ready';
  /** Abort outstanding work, invalidate late results, and close the source session. No provider revoke or data purge is implied. */
  disconnect(): Promise<void>;
}
export interface HealthApiOptions {
  /** Active ordinary operations per device, including stream pulls. Explicit reservedCommands share a separate lane of the same size. Neither lane queues requests;default4,maximum32 each. */ readonly maxConcurrent?: number;
  /** Default30seconds,max300seconds;long native averaged streams may need an explicit larger budget. Setup/login use setupTimeoutMs. */ readonly timeoutMs?: number;
  /** Default 120 seconds, maximum ten minutes for user-mediated choosers/login. */ readonly setupTimeoutMs?: number;
  readonly clock?: () => number;
  /** Optional host policy before setup/login/refresh and data operations. Releasing an owned session bypasses this hook; native policies still apply. */
  readonly authorize?: (
    request: Readonly<{ source: HealthSourceInfo; operation: string }>,
  ) => void | Promise<void>;
}
