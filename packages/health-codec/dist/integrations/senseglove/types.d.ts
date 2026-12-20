/** Pinned SGCore model classes. Rembrandt/R1 is not present in the audited header set. */
export type SenseGloveModel = "dk1" | "nova" | "nova2";
export type SenseGloveHand = "left" | "right";
export interface SenseGloveVec3 {
    readonly x: number;
    readonly y: number;
    readonly z: number;
}
/** Native XYZW, copied without normalizing, reordering, handedness conversion or NaN coercion. */
export interface SenseGloveQuat extends SenseGloveVec3 {
    readonly w: number;
}
/** A false SGCore out-parameter result exposes null rather than a fabricated default value. */
export type SenseGloveValue<T> = {
    readonly ok: true;
    readonly value: T;
} | {
    readonly ok: false;
    readonly value: null;
};
export interface SenseGlovePose {
    readonly isRight: boolean;
    /** Thumb..pinky, proximal..distal; normally 5x4 positions in mm relative to wrist. */
    readonly jointPositions: readonly (readonly SenseGloveVec3[])[];
    /** Native XYZW rotations, normally 5x4. No world-space tracker is invented. */
    readonly jointRotations: readonly (readonly SenseGloveQuat[])[];
    /** Native hand-angle vectors in radians, normally 5x3; fingertip has no joint angle. */
    readonly handAngles: readonly (readonly SenseGloveVec3[])[];
    readonly normalizedFlexion: readonly number[];
    readonly serialized: string;
}
/** DK1 exoskeleton pose, distinct from the estimated anatomical HandPose. */
export interface SenseGloveDk1Pose {
    readonly isRight: boolean;
    readonly jointPositions: readonly (readonly SenseGloveVec3[])[];
    readonly jointRotations: readonly (readonly SenseGloveQuat[])[];
    readonly gloveAngles: readonly (readonly SenseGloveVec3[])[];
    readonly thimblePositions: readonly SenseGloveVec3[];
    readonly thimbleRotations: readonly SenseGloveQuat[];
    readonly totalGloveAngles: readonly SenseGloveVec3[];
    readonly serialized: string;
}
interface SensorBase {
    readonly parsedValues: number;
    readonly imuParsed: boolean;
    readonly imuRotation: SenseGloveQuat;
    readonly text: string;
}
export interface SenseGloveDk1Sensors extends SensorBase {
    readonly model: "dk1";
    readonly sensorAngles: readonly (readonly number[])[];
    readonly angleSequence: readonly number[];
    readonly serialized: string;
}
export interface SenseGloveNovaSensors extends SensorBase {
    readonly model: "nova";
    /** Native normalization enum:1 unknown,2 raw,3 move-fingers,4 await-confirm,5 finished; future values retained. */
    readonly sensorState: number;
    /** Native vectors; interpret with sensorState rather than assuming normalized angles. */
    readonly sensorValues: readonly SenseGloveVec3[];
    /** Native 0..1, or -1 when unavailable. Preserved without converting to percent. */
    readonly batteryLevel: number;
    readonly charging: boolean;
    readonly serialized: string;
}
export interface SenseGloveNova2Sensors extends SensorBase {
    readonly model: "nova2";
    /** Native normalization enum:1 unknown,2 raw,3 move-fingers,4 await-confirm,5 finished; future values retained. */
    readonly sensorState: number;
    /** Native nested finger/sensor vectors; interpret with sensorState. */
    readonly sensorValues: readonly (readonly SenseGloveVec3[])[];
    /** Native fraction0..1 or unavailable sentinel-1; never silently converted to percent. */
    readonly batteryLevel: number;
    readonly charging: boolean;
}
export type SenseGloveSensors<M extends SenseGloveModel = SenseGloveModel> = M extends "dk1" ? SenseGloveDk1Sensors : M extends "nova" ? SenseGloveNovaSensors : SenseGloveNova2Sensors;
export interface SenseGloveProfile<M extends SenseGloveModel = SenseGloveModel> {
    readonly model: M;
    readonly deviceId: string;
    readonly isRight: boolean;
    readonly deviceType: number;
    readonly hardwareVersion: string;
    readonly firmwareVersion: number;
    readonly subFirmwareVersion: number;
    readonly firmwareString: string;
    readonly address: string;
    /** Protected in the pinned public SDK; never guessed from GetAddress(). */
    readonly ipcAddress: null;
    readonly deviceIndex: number;
    /** SDK connection enum: -1 unknown,0 serial,1 Bluetooth serial,2 Android Bluetooth; future numbers retained. */
    readonly connectionType: number;
    readonly wireless: boolean;
    readonly hasBattery: boolean;
    readonly sdkVersion: string;
    readonly backendVersion: string;
    readonly sgConnectVersion: string;
    readonly backendType: number;
    /** Actual SupportsCustomWaveform results, not a guessed motor map. Locations 1..8. */
    readonly waveformSupport: readonly {
        readonly location: number;
        readonly supported: boolean;
    }[];
    /** Exact native SDK serialization; not a guessed JSON/firmware schema. */
    readonly gloveInfoSerialized: string;
    /** Exact BasicHandModel.Serialize result; starting geometry snapshot, not an invented JSON layout. */
    readonly handGeometrySerialized: string;
}
export interface SenseGloveFrame<M extends SenseGloveModel = SenseGloveModel> {
    readonly model: M;
    readonly deviceId: string;
    readonly connected: boolean;
    /** Host steady-clock time in ms at read; not UTC, a hardware clock, or a timestamp on each sensor. */
    readonly hostTimeMs: number;
    readonly packetsReceivedPerSecond: number;
    readonly packetsSentPerSecond: number;
    readonly pose: SenseGloveValue<SenseGlovePose>;
    readonly imu: SenseGloveValue<SenseGloveQuat>;
    readonly sensors: SenseGloveValue<SenseGloveSensors<M>>;
    /** DK1-only native exoskeleton pose; other selected models return ok:false,value:null. */
    readonly glovePose: SenseGloveValue<SenseGloveDk1Pose>;
    /** Native Nova/Nova2 normalization output; no normalization is performed by this adapter. */
    readonly normalizedInput: SenseGloveValue<readonly number[]>;
    /** Original bytes from the optional app-supported raw reader; unavailable by default. Never decoded as UTF-8 implicitly. */
    readonly rawSensor: SenseGloveValue<Uint8Array>;
    readonly battery: SenseGloveValue<number>;
    readonly charging: boolean;
    /** Native0 unknown,1 move-fingers,2 all-sensors-moved,3 locked; future enum values retained. */
    readonly calibrationState: number;
    readonly calibrationInstruction: string;
    /** Most recent native watchdog/explicit stop for this session; bounded one-record history. */
    readonly lastStop: SenseGloveStop | null;
    readonly lastStopReason: "hold-expired" | "explicit" | null;
}
/** Full finite CustomWaveform contract. Native SDK may validate/mutate it; effective fields are returned. */
export interface SenseGloveWaveform {
    readonly amplitude: number;
    /** SDK EWaveformType: 1 sine,2 square,3 saw-up,4 saw-down,5 triangle,6 noise. */
    readonly waveType: 1 | 2 | 3 | 4 | 5 | 6;
    /** Seconds; attack/decay are 0 or 0.01..1; sustain is 0.01..1. */
    readonly attack: number;
    readonly sustain: number;
    readonly decay: number;
    /** Published Nova bounds 10..500 Hz. Motor-specific SDK validation remains authoritative. */
    readonly frequencyStart: number;
    readonly frequencyEnd: number;
    /** Fraction 0..1 of a single effect; factor 1..3. */
    readonly frequencySwitchTime: number;
    readonly frequencySwitchFactor: number;
    /** Positive total play count; zero/infinite playback is not a managed finite effect. */
    readonly repeatAmount: number;
}
export type SenseGloveOutput<M extends SenseGloveModel = SenseGloveModel> = {
    /** Native watchdog deadline for this complete replacement output,1..configured maxHoldMs. */
    readonly holdMs: number;
    /** Exactly five 0..1 SDK levels, thumb..pinky. Level is not force in newtons. */
    readonly forceLevels?: readonly number[];
    readonly vibrationLevels?: readonly number[];
    readonly waveforms?: readonly {
        readonly location: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
        readonly waveform: SenseGloveWaveform;
    }[];
} & (M extends "nova2" ? {
    /** Strap position fraction 0..1, not measured force. */ readonly squeezeLevel?: number;
} : {
    readonly squeezeLevel?: never;
});
export interface SenseGloveStop {
    readonly stopCalled: boolean;
    readonly sendResult: boolean;
    readonly connectedBefore: boolean;
    readonly connectedAfter: boolean;
    readonly outcome: "sdk-stop-dispatched" | "unconfirmed";
}
export interface SenseGloveOutputReceipt {
    readonly accepted: boolean;
    readonly replaced: SenseGloveStop;
    readonly forceQueued: boolean | null;
    readonly vibrationQueued: boolean | null;
    readonly squeezeQueued: boolean | null;
    readonly sendResult: boolean | null;
    readonly waveforms: readonly {
        readonly location: number;
        readonly sent: boolean;
        readonly effective: SenseGloveWaveform & {
            readonly infinite: boolean;
            readonly effectTime: number;
            readonly totalEffectTime: number;
            readonly frequencyJumps: boolean;
        };
    }[];
    readonly rollback: SenseGloveStop | null;
    readonly physicalOutput: "unknown";
}
export interface SenseGloveSelection<M extends SenseGloveModel = SenseGloveModel> {
    readonly deviceId: string;
    readonly hand: SenseGloveHand;
    readonly model: M;
}
export interface SenseGloveOpened<M extends SenseGloveModel = SenseGloveModel> {
    readonly session: string;
    readonly profile: SenseGloveProfile<M>;
    /** Host-enforced maximum output and idle lifetime; not just JavaScript timers. */
    readonly maxHoldMs: number;
    readonly idleTimeoutMs: number;
    readonly nativeWatchdog: true;
}
export interface SenseGloveNativeClose {
    readonly released: boolean;
    readonly possibleOutput: boolean;
    readonly stop: SenseGloveStop | null;
}
export interface SenseGloveRequests {
    readonly devices: Record<string, never>;
    readonly open: SenseGloveSelection & {
        readonly maxHoldMs: number;
        readonly idleTimeoutMs: number;
        readonly expiresAtMs: number;
    };
    readonly read: {
        readonly session: string;
    };
    readonly output: {
        readonly session: string;
        readonly output: SenseGloveOutput;
        readonly expiresAtMs: number;
    };
    readonly stop: {
        readonly session: string;
    };
    readonly close: {
        readonly session: string;
    };
    readonly calibration: {
        readonly session: string;
        readonly action: "reset" | "end" | "load-profile";
        readonly expiresAtMs: number;
    };
    readonly sensorMode: {
        readonly session: string;
        readonly mode: "raw" | "normalized";
        readonly expiresAtMs: number;
    };
}
export interface SenseGloveReplies {
    readonly devices: readonly SenseGloveProfile[];
    readonly open: SenseGloveOpened;
    readonly read: SenseGloveFrame;
    readonly output: SenseGloveOutputReceipt;
    readonly stop: SenseGloveStop;
    readonly close: SenseGloveNativeClose;
    readonly calibration: {
        readonly completed: true;
    };
    readonly sensorMode: {
        readonly sent: boolean;
    };
}
/** Existing native-worker/IPC/HTTP/socket dispatcher. It must authenticate and scope tokens to its caller. */
export interface SenseGloveRpc {
    readonly signal?: AbortSignal;
    request<K extends keyof SenseGloveRequests>(method: K, input: SenseGloveRequests[K]): Promise<SenseGloveReplies[K]>;
}
export interface SenseGloveHost {
    readonly signal?: AbortSignal;
    devices(): Promise<readonly SenseGloveProfile[]>;
    open(input: SenseGloveRequests["open"]): Promise<SenseGloveOpened>;
    read(session: string): Promise<SenseGloveFrame>;
    output(session: string, output: SenseGloveOutput, expiresAtMs: number): Promise<SenseGloveOutputReceipt>;
    stop(session: string): Promise<SenseGloveStop>;
    close(session: string): Promise<SenseGloveNativeClose>;
    calibration(session: string, action: SenseGloveRequests["calibration"]["action"], expiresAtMs: number): Promise<SenseGloveReplies["calibration"]>;
    sensorMode(session: string, mode: "raw" | "normalized", expiresAtMs: number): Promise<SenseGloveReplies["sensorMode"]>;
}
export interface SenseGloveOptions<H extends SenseGloveHost = SenseGloveHost, M extends SenseGloveModel = SenseGloveModel> {
    readonly host: H;
    readonly model: M;
    readonly signal?: AbortSignal;
    readonly requestTimeoutMs?: number;
    readonly closeTimeoutMs?: number;
    /** 1..16,default4; native service serializes SDK work. Read and feedback calls can share one session. */
    readonly maxPendingRequests?: number;
    /** 1..60000ms;default5000. The native host must enforce equal or stricter bounds. */
    readonly maxHoldMs?: number;
    /** 1..60000ms;default15000. No heartbeat/poll is started; idle native sessions expire. */
    readonly idleTimeoutMs?: number;
    /** Epoch-ms clock shared with host admission checks;defaultDate.now. Host watchdog uses steady clock. */
    readonly clock?: () => number;
}
export interface SenseGloveClose {
    readonly forced: boolean;
    readonly pendingRequests: number;
    readonly native: SenseGloveNativeClose | "not-opened" | "deadline" | "failed";
}
export {};
