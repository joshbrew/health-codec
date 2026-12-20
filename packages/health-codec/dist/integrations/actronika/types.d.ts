/** Functional contracts independently represented from the pinned vendor1.6.1 wrapper;no SDK,ABI implementation or source comments are redistributed. */
declare const nativePointer: unique symbol;
/** Type-only native address,including zero. No portable pointer width,calling convention,ownership or dereference is established here. */
export type ActronikaNativePointer = bigint & {
    readonly [nativePointer]: true;
};
/** Mutable local native out slot;not a wire record or an owned copy of vendor memory. */
export interface ActronikaNativeRef<T> {
    value: T;
}
export type ActronikaOutputType = 0 | 1 | 2 | 3 | (number & {});
export type ActronikaDeviceType = -1 | 17826049 | 19070975 | (number & {});
export type ActronikaConnectionState = 3 | 2 | 1 | 0 | -1 | (number & {});
export type ActronikaEffectState = 2 | 1 | 0 | -1 | (number & {});
export type ActronikaLogLevel = 0 | 1 | 2 | 3 | 4 | (number & {});
export type ActronikaExpAudioPreset = 0 | 1 | 2 | 3 | 4 | (number & {});
/** Copied managed/source record. All fields remain required;nullable strings preserve possible interop nulls. */
export interface ActronikaDeviceInfo {
    /** Native signed enum;the transport label is not a browser BLE/USB/WiFi protocol. */
    readonly outputType: ActronikaOutputType;
    /** Native uint32 serial. Zero/autodetect and0xFFFFFFFF error sentinels remain representable;neither establishes a bound device. */
    readonly serialNumber: number;
    /** Native signed enum;E_UNKNOWN is-1,distinct from the uint32 serial sentinel. */
    readonly deviceType: ActronikaDeviceType;
    /** Copied interop string or null;no fabricated version/error fallback. */
    readonly deviceVersion: string | null;
}
/** Copied managed/source record. All fields remain required;nullable strings preserve possible interop nulls. */
export interface ActronikaEffectProperties {
    /** SDK priority1..10,with1 highest. Observational decoding retains any int32;this does not authorize playback. */
    readonly priority: number;
    /** Pattern-volume percent;documented command range0..250. No clamp or implicit default. */
    readonly volume: number;
    /** Native time multiplier;documented command range0.01..100. No resampling. */
    readonly speed: number;
    /** Zero can request unbounded repetition. Decoding does not create a finite output policy. */
    readonly repeatCount: number;
    /** Seconds between repeats,independent of the speed multiplier. */
    readonly repeatDelay: number;
    /** Source play offset in seconds;kept separately from host clocks. */
    readonly playAtTime: number;
    /** Source duration cap in seconds;zero removes that limit. Not a physical stop receipt. */
    readonly maxDuration: number;
    /** Native signed boost integer;not an intensity calibration. */
    readonly effectBoost: number;
    /** Selects effectBoost instead of the pattern boost. */
    readonly overridePatternBoost: boolean;
    /** Source normalized vertical translation;documented range-1..1 for shape patterns. */
    readonly height: number;
    /** Source heading in degrees;do not clamp or convert coordinates. */
    readonly heading: number;
    /** Source tilt in degrees;do not clamp or convert coordinates. */
    readonly tilting: number;
    /** Source front/back shape inversion flag. */
    readonly frontBackInversion: boolean;
    /** Source vertical shape inversion flag. */
    readonly upDownInversion: boolean;
    /** Source lateral shape inversion flag. */
    readonly rightLeftInversion: boolean;
    /** Source addition flag;SDK rendering precedence is not applied by the decoder. */
    readonly frontBackAddition: boolean;
    /** Source addition flag;can increase native transformation work. */
    readonly upDownAddition: boolean;
    /** Source addition flag;no extra rendered copy is created here. */
    readonly rightLeftAddition: boolean;
}
/** Copied managed/source record. All fields remain required;nullable strings preserve possible interop nulls. */
export interface ActronikaExpAudioSettings {
    /** Source audio-device name or null;no automatic default-device selection. */
    readonly deviceName: string | null;
    /** Source audio API name or null;sentinel names are not rewritten. */
    readonly audioAPI: string | null;
    /** Managed settings use signed int32;native CAudioSettings uses uint32 after a wrapper cast. No coercion is performed here. */
    readonly sampleRate: number;
    /** Managed signed/native unsigned field. Real audio commands require a positive validated size. */
    readonly bufferSize: number;
    /** Signed channel request;-1 is a documented SDK auto-layout sentinel,not a measured channel count. */
    readonly nbStreamChannel: number;
    /** Source latency in seconds;-1 may request native automatic selection. */
    readonly suggestedLatency: number;
}
/** Native interop layout catalog only;actual packing/ABI needs vendor headers and platform validation. */
export interface ActronikaCDeviceInfo {
    /** Native signed enum;the transport label is not a browser BLE/USB/WiFi protocol. */
    readonly outputType: ActronikaOutputType;
    /** Native uint32 serial. Zero/autodetect and0xFFFFFFFF error sentinels remain representable;neither establishes a bound device. */
    readonly serialNumber: number;
    /** Native signed enum;E_UNKNOWN is-1,distinct from the uint32 serial sentinel. */
    readonly deviceType: ActronikaDeviceType;
    /** Copied interop string or null;no fabricated version/error fallback. */
    readonly deviceVersion: string | null;
    /** Opaque native list link. Never dereferenced or accepted by the public DTO decoder. */
    readonly next: ActronikaNativePointer;
}
/** Native interop layout catalog only;actual packing/ABI needs vendor headers and platform validation. */
export interface ActronikaCAudioSettings {
    /** Source audio-device name or null;no automatic default-device selection. */
    readonly deviceName: string | null;
    /** Source audio API name or null;sentinel names are not rewritten. */
    readonly audioAPI: string | null;
    /** Managed settings use signed int32;native CAudioSettings uses uint32 after a wrapper cast. No coercion is performed here. */
    readonly sampleRate: number;
    /** Managed signed/native unsigned field. Real audio commands require a positive validated size. */
    readonly bufferSize: number;
    /** Signed channel request;-1 is a documented SDK auto-layout sentinel,not a measured channel count. */
    readonly nbStreamChannel: number;
    /** Source latency in seconds;-1 may request native automatic selection. */
    readonly suggestedLatency: number;
}
/** Copied public connection callback arguments;the native trampoline also receives opaque userData. No timestamp is supplied by this callback. */
export interface ActronikaConnectionCallbackRecord {
    readonly state: ActronikaConnectionState;
    readonly error: number;
    readonly serialNumber: number;
}
/** Explicitly supplied log callback data;never collected or printed automatically. */
export interface ActronikaLogCallbackRecord {
    readonly level: ActronikaLogLevel;
    readonly scope: string | null;
    readonly message: string | null;
}
export type ActronikaConnectionCallback = (state: ActronikaConnectionState, error: number, serialNumber: number) => void;
export type ActronikaNativeConnectionCallback = (status: ActronikaConnectionState, error: number, serialNumber: number, userData: ActronikaNativePointer) => void;
export type ActronikaLogCallback = (level: ActronikaLogLevel, scope: string | null, message: string | null) => void;
export interface ActronikaRecords {
    DeviceInfo: ActronikaDeviceInfo;
    DeviceInfoList: readonly ActronikaDeviceInfo[];
    EffectProperties: ActronikaEffectProperties;
    ExpAudioSettings: ActronikaExpAudioSettings;
    CAudioSettings: ActronikaCAudioSettings;
    ConnectionCallback: ActronikaConnectionCallbackRecord;
    LogCallback: ActronikaLogCallbackRecord;
}
export type ActronikaRecordName = keyof ActronikaRecords;
export interface ActronikaDecodeOptions {
    /** Logical owned bytes,default1MiB,max16MiB,including unknown fields. */ readonly maxBytes?: number;
    /** Value/node count,default65536,max1000000. */ readonly maxValues?: number;
    /** Maximum nested depth,default32,max64. */ readonly maxDepth?: number;
    /** Array/view length,default4096,max65536. */ readonly maxArrayLength?: number;
}
/** data/raw.value share one owned snapshot. Native scalar values and unknown extensions are retained,not turned into hardware commands. */
export interface ActronikaRecord<K extends ActronikaRecordName> {
    readonly type: K;
    readonly data: ActronikaRecords[K];
    readonly raw: {
        readonly contractVersion: '1.6.1';
        readonly value: ActronikaRecords[K];
    };
}
/** Type-only native declaration surface. No callable implementation,SDK binary,pointer marshaller or ABI certification ships with this interface. */
export interface ActronikaSdkApi {
    /** Returns a native string pointer;copy with the actual SDK ownership/encoding contract. No serial is inferred from a label. Source return:IntPtr;calling convention:unspecified-platform-default. */
    ski_serialNumberToString(serialNumber: number): ActronikaNativePointer;
    /** Creates a native instance. logFileName controls native logging;the library does not choose a log file or initialize an instance on import. Source return:int;calling convention:unspecified-platform-default. */
    ski_createSDKInstance(logFileName: string | null): number;
    /** Native void release. A returned void does not certify callback quiescence or physical output stop. Source return:void;calling convention:unspecified-platform-default. */
    ski_freeSDKInstance(sdk_ID: number): void;
    /** Starts asynchronous discovery;scanStatus reports1 ongoing,0 complete,or a negative SDK code. No implicit scan/retry. Source return:int;calling convention:unspecified-platform-default. */
    ski_scanDevices(sdk_ID: number, outputType: ActronikaOutputType): number;
    /** Native asynchronous discovery status;preserve negative failure codes. Source return:int;calling convention:unspecified-platform-default. */
    ski_scanStatus(sdk_ID: number): number;
    /** Native linked-list head or zero pointer. A future backend must bound traversal,detect cycles and copy strings before lifetime release. Source return:IntPtr;calling convention:unspecified-platform-default. */
    ski_getFirstScannedDevice(sdk_ID: number): ActronikaNativePointer;
    /** Starts an asynchronous connection. serialNumber0 means first-found in this SDK;common setup must require an explicit serial instead. Source return:int;calling convention:unspecified-platform-default. */
    ski_connectDevice(sdk_ID: number, outputType: ActronikaOutputType, serialNumber: number): number;
    /** Starts native disconnection;inspect connectionStatus/callbacks until resources are actually released. Source return:int;calling convention:unspecified-platform-default. */
    ski_disconnectDevice(sdk_ID: number): number;
    /** Native connection enum,not a synchronous connect/close receipt. Source return:ConnectionState;calling convention:unspecified-platform-default. */
    ski_connectionStatus(sdk_ID: number): ActronikaConnectionState;
    /** Registers a native Cdecl trampoline and opaque userData. Keep the trampoline/userData alive until callbacks are confirmed quiescent. Source return:int;calling convention:unspecified-platform-default. */
    ski_setConnectionCallback(sdk_ID: number, callback: ActronikaNativePointer, userData: ActronikaNativePointer): number;
    /** Native string pointer;expected version must be checked by an actual host. Source return:IntPtr;calling convention:unspecified-platform-default. */
    ski_getSDKVersion(sdk_ID: number): ActronikaNativePointer;
    /** Native uint32;0xFFFFFFFF reports no connected device in the wrapper contract. Source return:UInt32;calling convention:unspecified-platform-default. */
    ski_getSkineticSerialNumber(sdk_ID: number): number;
    /** Native string pointer,including source error/sentinel text;do not parse it as hardware identity. Source return:IntPtr;calling convention:unspecified-platform-default. */
    ski_getSkineticSerialNumberAsString(sdk_ID: number): ActronikaNativePointer;
    /** Native version/error string pointer;no compatibility is inferred from a successful pointer return. Source return:IntPtr;calling convention:unspecified-platform-default. */
    ski_getSkineticVersion(sdk_ID: number): ActronikaNativePointer;
    /** Native device enum;the pinned wrapper names Skinetic Vest and HSD mk.II. Source return:DeviceType;calling convention:unspecified-platform-default. */
    ski_getSkineticType(sdk_ID: number): ActronikaDeviceType;
    /** Native boost value or negative SDK status;not a calibrated physical intensity. Source return:int;calling convention:unspecified-platform-default. */
    ski_getGlobalIntensityBoost(sdk_ID: number): number;
    /** Changes global rendering boost. No common command implementation or host intensity policy is provided in this stage. Source return:int;calling convention:unspecified-platform-default. */
    ski_setGlobalIntensityBoost(sdk_ID: number, globalBoost: number): number;
    /** Native pattern load from source JSON text. The .spn schema/layout is not established by this signature;no pattern parser or loader is implemented. Source return:int;calling convention:unspecified-platform-default. */
    ski_loadPatternFromJSON(sdk_ID: number, json: string | null): number;
    /** Unloads a pattern definition. Already playing effect instances need not be stopped by unloading. Source return:int;calling convention:unspecified-platform-default. */
    ski_unloadPattern(sdk_ID: number, patternID: number): number;
    /** Native pattern boost or SDK status;retain the original integer. Source return:int;calling convention:unspecified-platform-default. */
    ski_getPatternIntensityBoost(sdk_ID: number, patternID: number): number;
    /** Configures native fallback/accumulation. maxAccumulation0 removes its limit;not an implicit finite policy. Source return:int;calling convention:unspecified-platform-default. */
    ski_setAccumulationWindowToPattern(sdk_ID: number, mainPatternID: number, fallbackPatternID: number, timeWindow: number, maxAccumulation: number): number;
    /** Removes native accumulation settings for the selected pattern. Source return:int;calling convention:unspecified-platform-default. */
    ski_eraseAccumulationWindowToPattern(sdk_ID: number, mainPatternID: number): number;
    /** Returns a native effect identifier or error. A repeated call creates another instance;finite duration/ownership/stop policy is required before exposing playback. Source return:int;calling convention:unspecified-platform-default. */
    ski_playEffect(sdk_ID: number, patternID: number, effectProperties: ActronikaEffectProperties): number;
    /** Requests native fade-out in seconds;zero requests earliest stop. Status0 is not proof of physical cessation. Source return:int;calling convention:unspecified-platform-default. */
    ski_stopEffect(sdk_ID: number, effectID: number, time: number): number;
    /** Native effect state. The wrapper reports stop for an invalid effect;this alone cannot establish successful stop ownership. Source return:EffectState;calling convention:unspecified-platform-default. */
    ski_effectState(sdk_ID: number, effectI: number): ActronikaEffectState;
    /** Native global pause across effects;not equivalent to finite stop. Source return:int;calling convention:unspecified-platform-default. */
    ski_pauseAll(sdk_ID: number): number;
    /** Native global resume;no automatic restart policy is introduced. Source return:int;calling convention:unspecified-platform-default. */
    ski_resumeAll(sdk_ID: number): number;
    /** Native global stop request. Separate instance/device ownership and native/physical confirmation are still required. Source return:int;calling convention:unspecified-platform-default. */
    ski_stopAll(sdk_ID: number): number;
    /** Global SDK callback. Register only under explicit host ownership;diagnostics may contain sensitive text. Source return:int;calling convention:unspecified-platform-default. */
    ski_setLogCallback(callback: ActronikaNativePointer): number;
    /** Explicit experimental firmware-backend switch. This is a native SDK feature,not an alternate health-codec data format;no automatic switch is made. Source return:int;calling convention:unspecified-platform-default. */
    ski_exp_enableLegacyBackend(sdk_ID: number, enable: boolean): number;
    /** Experimental loopback-audio-to-haptic acquisition/output. Never open an audio input or choose its default implicitly. Source return:int;calling convention:unspecified-platform-default. */
    ski_exp_connectAsh(sdk_ID: number, outputType: ActronikaOutputType, serialNumber: number, loopbackInterface: string | null): number;
    /** Experimental audio-device output;settings are used according to the chosen native preset. Not a raw sensor stream. Source return:int;calling convention:unspecified-platform-default. */
    ski_exp_connectAudio(sdk_ID: number, audioPreset: ActronikaExpAudioPreset, audioSettings: ActronikaCAudioSettings): number;
    /** Experimental audio-to-haptic generation routed to an audio output device. Requires explicit host audio/output setup. Source return:int;calling convention:unspecified-platform-default. */
    ski_exp_connectAshAudio(sdk_ID: number, audioPreset: ActronikaExpAudioPreset, audioSettings: ActronikaCAudioSettings, loopbackInterface: string | null): number;
    /** Experimental ASH volume setter;separate from global haptic boost and pattern volume. Source return:int;calling convention:unspecified-platform-default. */
    ski_exp_setAshVolume(sdk_ID: number, volume: number): number;
    /** Experimental native ASH volume;retain float32-origin values without rescaling. Source return:float;calling convention:unspecified-platform-default. */
    ski_exp_getAshVolume(sdk_ID: number): number;
    /** Experimental native ASH preset index. Source return:int;calling convention:unspecified-platform-default. */
    ski_exp_setAshPreset(sdk_ID: number, presetIndex: number): number;
    /** Experimental native ASH preset index or error code. Source return:int;calling convention:unspecified-platform-default. */
    ski_exp_getAshPreset(sdk_ID: number): number;
    /** Native return status plus pointer/count outputs. The managed helper hides failures as an empty list;native tools must preserve status and count. Source return:int;calling convention:Cdecl. */
    ski_exp_listAshPresets(presetNames: ActronikaNativeRef<ActronikaNativePointer>, nbPresets: ActronikaNativeRef<number>): number;
    /** Native return status plus pointer/count outputs;the wrapper documents a noDevice sentinel. No audio device is opened by listing. Source return:int;calling convention:Cdecl. */
    ski_exp_getOutputDevicesNames(devicesNames: ActronikaNativeRef<ActronikaNativePointer>, nbDevices: ActronikaNativeRef<number>): number;
    /** Native loopback names/count/status. The pinned wrapper scopes loopback support to Windows WASAPI. Source return:int;calling convention:Cdecl. */
    ski_exp_getLoopbackDevicesNames(devicesNames: ActronikaNativeRef<ActronikaNativePointer>, nbDevices: ActronikaNativeRef<number>): number;
    /** Native API names/count/status. The managed helper prepends any_API and may synthesize no_API;those are helper behavior,not raw native array contents. Source return:int;calling convention:unspecified-platform-default. */
    ski_exp_getOutputDeviceAPIs(outputName: string | null, apis: ActronikaNativeRef<ActronikaNativePointer>, nbApis: ActronikaNativeRef<number>): number;
    /** Native return status plus three mutable output fields. Preserve negative failure status alongside any out values. Source return:int;calling convention:unspecified-platform-default. */
    ski_exp_getOutputDeviceInfo(outputName: string | null, apiName: string | null, max_channels: ActronikaNativeRef<number>, default_low_latency: ActronikaNativeRef<number>, default_high_latency: ActronikaNativeRef<number>): number;
    /** Native return status plus rate-pointer/count. The managed helper does not check the return status;do not treat its list alone as proof of a valid query. Source return:int;calling convention:unspecified-platform-default. */
    ski_exp_getSupportedStandardSampleRates(outputName: string | null, api: string | null, sampleRates: ActronikaNativeRef<ActronikaNativePointer>, nbSampleRates: ActronikaNativeRef<number>): number;
}
export {};
