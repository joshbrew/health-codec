/** Expected native output contracts audited against @neurosity/sdk 7.5.1 source.
 * Native objects remain untouched; unknown extension fields are not silently discarded.
 */
export type NeurosityStreamingMode = 'wifi-only' | 'wifi-with-bluetooth-fallback' | 'bluetooth-with-wifi-fallback';
export interface NeurosityStreamingState {
    connected: boolean;
    activeMode: 'wifi' | 'bluetooth';
    streamingMode: NeurosityStreamingMode;
}
export interface NeurosityDeviceInfo {
    deviceId: string;
    deviceNickname: string;
    channelNames: string[];
    channels: number;
    samplingRate: number;
    manufacturer: string;
    model: string;
    modelName: string;
    modelVersion: string;
    osVersion: string;
    apiVersion: string;
    emulator?: boolean;
}
/** startTime is native epoch-start Unix milliseconds; it is not an LSL clock or receipt time. */
export interface NeurosityEpochInfo {
    channelNames: string[];
    samplingRate: number;
    startTime: number;
    notchFrequency?: string;
}
/** Channel-major amplitudes. raw is already filtered by the device; rawUnfiltered is a separate stream. */
export interface NeurosityEpoch {
    data: number[][];
    info: NeurosityEpochInfo;
}
export interface NeurosityPsd {
    label: 'psd';
    psd: number[][];
    freqs: number[];
    info: NeurosityEpochInfo & {
        notchFrequency: string;
    };
}
export interface NeurosityBandPowers {
    gamma: number[];
    beta: number[];
    alpha: number[];
    theta: number[];
    delta: number[];
    info: NeurosityEpochInfo;
}
/** Native values and units retained; x/y/z are not automatically treated as g or m/s². */
export interface NeurosityAccelerometer {
    timestamp: number;
    acceleration: number;
    inclination: number;
    orientation: number;
    pitch: number;
    roll: number;
    x: number;
    y: number;
    z: number;
}
export interface NeurosityChannelQuality {
    standardDeviation: number;
    status: 'great' | 'good' | 'bad' | 'noContact';
}
export type NeurositySignalQuality = Record<string, NeurosityChannelQuality>;
export interface NeurositySignalStatus {
    score: number;
    standardDeviation: number;
    spectrumSlope: number;
    status: 'adequate' | 'degraded';
}
export interface NeurositySignalQualityV2 {
    timestamp: number;
    overall: NeurositySignalStatus;
    byChannel: Record<string, NeurositySignalStatus>;
}
export interface NeurosityDeviceStatus {
    battery: number;
    charging: boolean;
    state: 'online' | 'offline' | 'updating' | 'booting' | 'shuttingOff';
    sleepMode: boolean;
    sleepModeReason: 'updating' | 'charging' | null;
    lastHeartbeat: number;
    ssid: string;
}
/** Settings are account/cloud operations even if EEG is currently streaming over Bluetooth. */
export interface NeurositySettings {
    lsl?: boolean;
    osc?: boolean;
    supportAccess?: boolean;
    activityLogging?: boolean;
    researchProgram?: boolean;
}
/** Vendor estimates, not clinical measures or probabilities calculated by health-codec. */
export interface NeurosityFocus {
    metric: 'awareness';
    label: 'focus';
    probability: number;
    timestamp: number;
}
export interface NeurosityCalm {
    metric: 'awareness';
    label: 'calm';
    probability: number;
    timestamp: number;
}
export interface NeurosityStreamMap {
    raw: NeurosityEpoch;
    rawUnfiltered: NeurosityEpoch;
    psd: NeurosityPsd;
    powerByBand: NeurosityBandPowers;
    accelerometer: NeurosityAccelerometer;
    signalQuality: NeurositySignalQuality;
    signalQualityV2: NeurositySignalQualityV2;
    status: NeurosityDeviceStatus;
    settings: NeurositySettings;
    focus: NeurosityFocus;
    calm: NeurosityCalm;
    osVersion: string;
    streamingState: NeurosityStreamingState;
}
export type NeurosityStream = keyof NeurosityStreamMap;
export type NeurosityEegStream = 'raw' | 'rawUnfiltered' | 'psd' | 'powerByBand';
export type NeurosityEventStream = Exclude<NeurosityStream, NeurosityEegStream | 'accelerometer'>;
export declare const neurosityStreams: readonly ["raw", "rawUnfiltered", "psd", "powerByBand", "accelerometer", "signalQuality", "signalQualityV2", "status", "settings", "focus", "calm", "osVersion", "streamingState"];
/** No SDK/rxjs dependency is needed to accept its structural observable interface. */
export interface NeurositySubscription {
    unsubscribe(): void;
}
export interface NeurosityObservable<T> {
    subscribe(observer: {
        next(value: T): void;
        error(error: unknown): void;
        complete(): void;
    }): NeurositySubscription;
}
/** Small SDK boundary. The generic concrete SDK type survives on connection.sdk with all native methods/JSDoc.
 * Extra SDK operations, licensed recording, experiments, predictions, haptics and account management stay native.
 */
export interface NeurositySdk {
    selectDevice(selector: (devices: NeurosityDeviceInfo[]) => NeurosityDeviceInfo): Promise<NeurosityDeviceInfo>;
    getSelectedDevice(): Promise<NeurosityDeviceInfo>;
    getInfo(): Promise<NeurosityDeviceInfo>;
    getDevices(): Promise<NeurosityDeviceInfo[]>;
    onDeviceChange(): NeurosityObservable<unknown>;
    onAuthStateChanged(): NeurosityObservable<unknown>;
    streamingState(): NeurosityObservable<NeurosityStreamingState>;
    brainwaves(label: NeurosityEegStream): NeurosityObservable<unknown>;
    accelerometer(): NeurosityObservable<unknown>;
    signalQuality(): NeurosityObservable<unknown>;
    signalQualityV2?(): NeurosityObservable<unknown>;
    status(): NeurosityObservable<unknown>;
    settings(): NeurosityObservable<unknown>;
    focus(): NeurosityObservable<unknown>;
    calm(): NeurosityObservable<unknown>;
    osVersion(): NeurosityObservable<unknown>;
}
export type NeurosityReadingFor<K extends NeurosityStream> = {
    readonly kind: K;
    /** Original SDK event object; never rescaled, filtered, JSON-converted or mutated. */
    readonly native: NeurosityStreamMap[K];
    readonly deviceId: string;
    readonly receivedTimeMs: number;
    /** Latest observed state, not an atomic per-packet transport attestation. null means not yet observed. */
    readonly transport: Readonly<NeurosityStreamingState> | null;
};
export type NeurosityReading = {
    [K in NeurosityStream]: NeurosityReadingFor<K>;
}[NeurosityStream];
