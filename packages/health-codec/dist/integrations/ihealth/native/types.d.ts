import type { SourceIdentity } from '../../../core/index.js';
export type IHealthSdkModel = 'BP3L' | 'BP5S' | 'HS2' | 'PO3';
export type IHealthSdkPlatform = 'android' | 'ios';
export type IHealthSdkErrorCode = 'input' | 'ownership' | 'closed' | 'aborted' | 'deadline' | 'busy' | 'protocol' | 'capacity' | 'native' | 'device-error';
export declare class IHealthSdkError extends Error {
    readonly code: IHealthSdkErrorCode;
    constructor(code: IHealthSdkErrorCode);
}
export type IHealthSdkCall = void | Promise<void>;
export interface IHealthSdkModule {
    getAllConnectedDevices(): IHealthSdkCall;
    /** Native submission,not a disconnect acknowledgement. */ disconnect(deviceId: string): IHealthSdkCall;
    getBattery(deviceId: string): IHealthSdkCall;
}
export interface IHealthBp3lModule extends IHealthSdkModule {
    startMeasure(deviceId: string): IHealthSdkCall;
    stopMeasure(deviceId: string): IHealthSdkCall;
}
export interface IHealthBp5sModule extends IHealthBp3lModule {
    getOffLineNum(deviceId: string): IHealthSdkCall;
    getOffLineData(deviceId: string): IHealthSdkCall;
    getFunctionInfo(deviceId: string): IHealthSdkCall;
    getHardwareVersion(deviceId: string): IHealthSdkCall;
    /** Explicit native deletion;not called by health-codec. Do not mix untracked native calls with a common acquisition. */ deleteData(deviceId: string): IHealthSdkCall;
    enbleOffline(deviceId: string, mode: number): IHealthSdkCall;
}
export interface IHealthHs2Module extends IHealthSdkModule {
    /** Native unit/user-slot codes. A device user slot is not targetUserId;no default slot/unit is inferred. */ measureOnline(deviceId: string, unit: number, userId: number): IHealthSdkCall;
    getOfflineData(deviceId: string): IHealthSdkCall;
}
export interface IHealthPo3Module extends IHealthSdkModule {
    startMeasure(deviceId: string): IHealthSdkCall;
    getHistoryData(deviceId: string): IHealthSdkCall;
}
export interface IHealthSdkModules {
    readonly BP3L: IHealthBp3lModule;
    readonly BP5S: IHealthBp5sModule;
    readonly HS2: IHealthHs2Module;
    readonly PO3: IHealthPo3Module;
}
export interface IHealthSdkManager {
    connectDevice(deviceId: string, model: string): IHealthSdkCall;
    getDevicesIDPS(deviceId: string, callback: (value: unknown) => void): IHealthSdkCall;
}
/** Native IDPS spellings are platform-specific and retained. These are reported metadata,not independent hardware attestation. */
export interface IHealthSdkDeviceInfo {
    readonly [field: string]: unknown;
    readonly protocolstring?: string;
    readonly accessoryname?: string;
    readonly firmwareversion?: string;
    readonly hardwareversion?: string;
    readonly modenumber?: string;
    readonly manufacture?: string;
    readonly serialNumber?: string;
    readonly serialnumber?: string;
}
/** Inject React Native's NativeEventEmitter for each actual native module. No global DeviceEventEmitter or import-time listener. */
export interface IHealthSdkEmitter {
    addListener(event: string, listener: (event: unknown) => void): {
        remove(): void;
    };
}
export interface IHealthSdkRuntime<M extends IHealthSdkModel = IHealthSdkModel> {
    readonly platform: IHealthSdkPlatform;
    readonly manager: IHealthSdkManager;
    readonly module: IHealthSdkModules[M];
    /** Snapshot of native profile constants,not legacy JS wrapper aliases. */ readonly profile: Readonly<Record<string, unknown>>;
    readonly managerEvents: IHealthSdkEmitter;
    readonly deviceEvents: IHealthSdkEmitter;
}
export type IHealthSdkLoader = (model: IHealthSdkModel) => IHealthSdkRuntime | Promise<IHealthSdkRuntime>;
export interface IHealthSdkBpValues {
    readonly systolic?: number;
    readonly diastolic?: number;
    readonly pulseRate?: number;
    readonly irregular?: number | boolean;
    readonly hsd?: number | boolean;
    /** Native cuff-pressure waveform,not PPG or voltage. Rate/calibration is not inferred. */ readonly pressureWave?: number | readonly number[];
    readonly pressure?: number;
    readonly heartbeat?: number | boolean;
    readonly dataId?: string | number;
    readonly measurementDate?: string | number;
    readonly measurementTime?: string | number;
    /** Separate native stored-record fields;not substituted for the live AHR/HSD fields. */ readonly historyIrregular?: number | boolean;
    readonly historyHsd?: number | boolean;
    readonly timeRight?: number | boolean;
    readonly startAngle?: number;
    readonly angleChange?: number;
    readonly hand?: number;
    readonly battery?: number;
    readonly historyCount?: number;
    readonly errorCode?: string | number;
    readonly errorDescription?: string;
}
export interface IHealthSdkHsValues {
    readonly weight?: number;
    readonly unstableWeight?: number;
    readonly fat?: number;
    readonly water?: number;
    readonly muscle?: number;
    readonly skeleton?: number;
    readonly visceralFat?: number;
    readonly dailyCalories?: number;
    readonly dataId?: string | number;
    readonly measurementDate?: string | number;
    readonly battery?: number;
    readonly errorCode?: string | number;
    readonly errorDescription?: string;
}
export interface IHealthSdkPoValues {
    /** Native scalar/batch samples. No invented sample rate,amplitude calibration or HRV interpretation. */ readonly ppgWave?: number | readonly number[];
    readonly oxygenSaturation?: number;
    readonly pulseRate?: number;
    readonly perfusionIndex?: number;
    readonly pulseStrength?: number;
    readonly dataId?: string | number;
    readonly measurementDate?: string | number;
    readonly battery?: number;
    readonly errorCode?: string | number;
    readonly errorDescription?: string;
}
export interface IHealthSdkValueMap {
    readonly BP3L: IHealthSdkBpValues;
    readonly BP5S: IHealthSdkBpValues;
    readonly HS2: IHealthSdkHsValues;
    readonly PO3: IHealthSdkPoValues;
}
/** Exact copied SDK event keys/values depend on platform/native profile constants. Optional extensions remain unknown. */
export interface IHealthSdkNativeEvent {
    readonly [field: string]: unknown;
    readonly action?: string;
    readonly mac?: string;
    readonly type?: string;
}
export interface IHealthSdkHistoryRecord<M extends IHealthSdkModel> {
    readonly values: IHealthSdkValueMap[M];
    readonly native: IHealthSdkNativeEvent;
}
export type IHealthSdkPacketKind = 'result' | 'pressure' | 'wave' | 'live' | 'history' | 'history-complete' | 'history-empty' | 'history-count' | 'battery' | 'device-error' | 'status';
export interface IHealthSdkPacket<M extends IHealthSdkModel> {
    readonly model: M;
    readonly platform: IHealthSdkPlatform;
    readonly source: Readonly<SourceIdentity>;
    readonly sequence: number;
    /** Host receipt clock only;SDK device calendars/times remain in values/native without UTC coercion. */ readonly receivedTimeMs: number;
    readonly kind: IHealthSdkPacketKind;
    readonly values: IHealthSdkValueMap[M];
    readonly records?: readonly IHealthSdkHistoryRecord<M>[];
    readonly native: IHealthSdkNativeEvent;
    /** Conservative retained allocation estimate for the copied event and projection. */ readonly retainedBytes: number;
}
export interface IHealthSdkReceipt {
    readonly operation: string;
    readonly submitted: true;
    readonly acknowledged: false;
    readonly repeated: boolean;
}
export interface IHealthSdkClose {
    readonly forced: boolean;
}
export interface IHealthSdkSetup {
    readonly targetUserId: string;
    readonly connectionId: string;
}
export interface IHealthSdkBaseOptions {
    readonly runtime: IHealthSdkLoader;
    readonly deviceId: string;
    readonly workflow?: 'measurement' | 'history' | 'observe';
    /** Required per-session/command host ownership,participant,permission and policy check. */ readonly authorize: (input: {
        readonly targetUserId: string;
        readonly deviceId: string;
        readonly model: IHealthSdkModel;
        readonly operation: string;
    }) => void | Promise<void>;
    /** Optional native permissions/license readiness workflow. Complete its acknowledgement before resolving;no file/token is loaded implicitly. */ readonly prepare?: (runtime: IHealthSdkRuntime, signal: AbortSignal) => void | Promise<void>;
    readonly signal?: AbortSignal;
    readonly operationTimeoutMs?: number;
    readonly closeTimeoutMs?: number;
    readonly maxPendingPackets?: number;
    readonly maxPendingBytes?: number;
    readonly maxEventBytes?: number;
    readonly maxHistoryRecords?: number;
    readonly clock?: () => number;
    /** Required when selecting history:a vendor SDK method can synchronize device time and may have other platform/firmware effects. */ readonly acknowledgeHistorySideEffects?: boolean;
}
export type IHealthSdkOptions<M extends IHealthSdkModel> = IHealthSdkBaseOptions & IHealthSdkSetup & {
    readonly onPacket: (packet: IHealthSdkPacket<M>) => void | Promise<void>;
    readonly onError?: (error: IHealthSdkError) => void;
    readonly onDisconnect?: () => void;
} & (M extends 'HS2' ? {
    readonly scale: {
        readonly unit: number;
        readonly deviceUserId: number;
    };
} : {
    readonly scale?: never;
});
interface Connection<M extends IHealthSdkModel> {
    readonly model: M;
    readonly source: Readonly<SourceIdentity>;
    readonly closed: boolean;
    readonly workflow: 'measurement' | 'history' | 'observe';
    /** Actual host native module,typed to this model. Direct calls bypass command serialization/guards;use one owner and do not interleave with common reads. */ readonly native: IHealthSdkModules[M];
    readonly profile: Readonly<Record<string, unknown>>;
    /** Bounded selected-ID native metadata callback. Original field spelling is preserved;missing callbacks time out. */ getDeviceInfo(): Promise<IHealthSdkDeviceInfo>;
    /** One measurement workflow per connection. Later calls return the same submission receipt without starting another acquisition. */ startMeasurement(): Promise<IHealthSdkReceipt>;
    /** PO3/iOS also synchronizes device time:requires acknowledgeClockSync:true there. Response arrives on the event stream. */ getBattery(options?: {
        readonly acknowledgeClockSync?: boolean;
    }): Promise<IHealthSdkReceipt>;
    /** Dispatch the configured workflow once;common getters call this after installing their reader. Observe is passive. */ begin(): Promise<IHealthSdkReceipt | undefined>;
    /** Returns promptly at the close bound. forced means native acknowledgement/operations remain unsettled and the SDK stays quarantined. */ close(): Promise<IHealthSdkClose>;
}
export type IHealthSdkConnection<M extends IHealthSdkModel> = Connection<M> & (M extends 'BP3L' | 'BP5S' ? {
    stopMeasurement(): Promise<IHealthSdkReceipt>;
} : {}) & (M extends 'BP3L' ? {} : {
    /** Native asynchronous transfer;receipt is submission only. Typed raw records/completion hints arrive as packets;no accumulation/completeness is inferred. */ requestHistory(options: {
        readonly acknowledgeSdkSideEffects: true;
    }): Promise<IHealthSdkReceipt>;
}) & (M extends 'BP5S' ? {
    getHistoryCount(): Promise<IHealthSdkReceipt>;
    getFunctionInfo(): Promise<IHealthSdkReceipt>;
    getHardwareVersion(): Promise<IHealthSdkReceipt>;
} : {});
export {};
