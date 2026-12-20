/** Independently represented functional enum/schema contracts from the pinned vendor wrapper. No SDK runtime is imported. */
/** Reviewed contract version,not detection of an installed SDK. */
export declare const actronikaSdkVersion: '1.6.1';
export declare const actronikaSdkEnums: {
    readonly OutputType: {
        readonly E_AUTODETECT: 0;
        readonly E_BLUETOOTH: 1;
        readonly E_USB: 2;
        readonly E_WIFI: 3;
    };
    readonly DeviceType: {
        readonly E_UNKNOWN: -1;
        readonly E_SKINETICVEST: 17826049;
        readonly E_HSDMK2: 19070975;
    };
    readonly ConnectionState: {
        readonly E_RECONNECTING: 3;
        readonly E_DISCONNECTING: 2;
        readonly E_CONNECTING: 1;
        readonly E_CONNECTED: 0;
        readonly E_DISCONNECTED: -1;
    };
    readonly EffectState: {
        readonly E_PLAY: 2;
        readonly E_MUTE: 1;
        readonly E_INITIALIZED: 0;
        readonly E_STOP: -1;
    };
    readonly LogLevel: {
        readonly E_TRACE: 0;
        readonly E_DEBUG: 1;
        readonly E_INFO: 2;
        readonly E_WARN: 3;
        readonly E_ERR: 4;
    };
    readonly ExpAudioPreset: {
        readonly E_CUSTOMDEVICE: 0;
        readonly E_SKINETIC: 1;
        readonly E_HSDMKI: 2;
        readonly E_HSDMKII: 3;
        readonly E_HSD0: 4;
    };
};
/** Semantic categories for28 observed status values;unknown signed codes remain valid data. */
export declare const actronikaSdkErrors: Readonly<{
    readonly "0": "ok";
    readonly "-1": "other";
    readonly "-2": "invalid-parameter";
    readonly "-3": "device-not-connected";
    readonly "-4": "output-not-supported";
    readonly "-5": "invalid-json";
    readonly "-6": "device-unreachable";
    readonly "-7": "priority-command-pending";
    readonly "-8": "no-board-slot";
    readonly "-9": "no-sdk-instance";
    readonly "-10": "invalid-message";
    readonly "-11": "operation-running";
    readonly "-12": "device-already-connected";
    readonly "-13": "initialization-interrupted";
    readonly "-14": "play-ignored";
    readonly "-15": "portaudio";
    readonly "-16": "socket";
    readonly "-17": "ash-fx";
    readonly "-50": "jni";
    readonly "-100": "invalid-argument";
    readonly "-99": "invalid-spn";
    readonly "-98": "invalid-layout";
    readonly "-97": "id-allocated";
    readonly "-96": "invalid-sequence-id";
    readonly "-95": "invalid-pattern-id";
    readonly "-94": "pattern-in-use";
    readonly "-93": "sequence-playing";
    readonly "-92": "invalid-operation";
}>;
export declare const actronikaSdkSchema: {
    readonly DeviceInfo: {
        readonly outputType: "int32";
        readonly serialNumber: "uint32";
        readonly deviceType: "int32";
        readonly deviceVersion: "string|null";
    };
    readonly EffectProperties: {
        readonly priority: "int32";
        readonly volume: "float32";
        readonly speed: "float32";
        readonly repeatCount: "int32";
        readonly repeatDelay: "float32";
        readonly playAtTime: "float32";
        readonly maxDuration: "float32";
        readonly effectBoost: "int32";
        readonly overridePatternBoost: "bool";
        readonly height: "float32";
        readonly heading: "float32";
        readonly tilting: "float32";
        readonly frontBackInversion: "bool";
        readonly upDownInversion: "bool";
        readonly rightLeftInversion: "bool";
        readonly frontBackAddition: "bool";
        readonly upDownAddition: "bool";
        readonly rightLeftAddition: "bool";
    };
    readonly ExpAudioSettings: {
        readonly deviceName: "string|null";
        readonly audioAPI: "string|null";
        readonly sampleRate: "int32";
        readonly bufferSize: "int32";
        readonly nbStreamChannel: "int32";
        readonly suggestedLatency: "float32";
    };
    readonly CAudioSettings: {
        readonly deviceName: "string|null";
        readonly audioAPI: "string|null";
        readonly sampleRate: "uint32";
        readonly bufferSize: "uint32";
        readonly nbStreamChannel: "int32";
        readonly suggestedLatency: "float32";
    };
    readonly ConnectionCallback: {
        readonly state: "int32";
        readonly error: "int32";
        readonly serialNumber: "uint32";
    };
    readonly LogCallback: {
        readonly level: "int32";
        readonly scope: "string|null";
        readonly message: "string|null";
    };
    readonly DeviceInfoList: "DeviceInfo[]";
};
