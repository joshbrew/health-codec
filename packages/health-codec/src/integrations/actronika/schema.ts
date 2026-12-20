/** Independently represented functional enum/schema contracts from the pinned vendor wrapper. No SDK runtime is imported. */
/** Reviewed contract version,not detection of an installed SDK. */
export const actronikaSdkVersion='1.6.1' as const;
export const actronikaSdkEnums={
  "OutputType": {
    "E_AUTODETECT": 0,
    "E_BLUETOOTH": 1,
    "E_USB": 2,
    "E_WIFI": 3
  },
  "DeviceType": {
    "E_UNKNOWN": -1,
    "E_SKINETICVEST": 17826049,
    "E_HSDMK2": 19070975
  },
  "ConnectionState": {
    "E_RECONNECTING": 3,
    "E_DISCONNECTING": 2,
    "E_CONNECTING": 1,
    "E_CONNECTED": 0,
    "E_DISCONNECTED": -1
  },
  "EffectState": {
    "E_PLAY": 2,
    "E_MUTE": 1,
    "E_INITIALIZED": 0,
    "E_STOP": -1
  },
  "LogLevel": {
    "E_TRACE": 0,
    "E_DEBUG": 1,
    "E_INFO": 2,
    "E_WARN": 3,
    "E_ERR": 4
  },
  "ExpAudioPreset": {
    "E_CUSTOMDEVICE": 0,
    "E_SKINETIC": 1,
    "E_HSDMKI": 2,
    "E_HSDMKII": 3,
    "E_HSD0": 4
  }
} as const;
for(const value of Object.values(actronikaSdkEnums))Object.freeze(value);Object.freeze(actronikaSdkEnums);
/** Semantic categories for28 observed status values;unknown signed codes remain valid data. */
export const actronikaSdkErrors=Object.freeze({
  "0": "ok",
  "-1": "other",
  "-2": "invalid-parameter",
  "-3": "device-not-connected",
  "-4": "output-not-supported",
  "-5": "invalid-json",
  "-6": "device-unreachable",
  "-7": "priority-command-pending",
  "-8": "no-board-slot",
  "-9": "no-sdk-instance",
  "-10": "invalid-message",
  "-11": "operation-running",
  "-12": "device-already-connected",
  "-13": "initialization-interrupted",
  "-14": "play-ignored",
  "-15": "portaudio",
  "-16": "socket",
  "-17": "ash-fx",
  "-50": "jni",
  "-100": "invalid-argument",
  "-99": "invalid-spn",
  "-98": "invalid-layout",
  "-97": "id-allocated",
  "-96": "invalid-sequence-id",
  "-95": "invalid-pattern-id",
  "-94": "pattern-in-use",
  "-93": "sequence-playing",
  "-92": "invalid-operation"
} as const);
export const actronikaSdkSchema={
  "DeviceInfo": {
    "outputType": "int32",
    "serialNumber": "uint32",
    "deviceType": "int32",
    "deviceVersion": "string|null"
  },
  "EffectProperties": {
    "priority": "int32",
    "volume": "float32",
    "speed": "float32",
    "repeatCount": "int32",
    "repeatDelay": "float32",
    "playAtTime": "float32",
    "maxDuration": "float32",
    "effectBoost": "int32",
    "overridePatternBoost": "bool",
    "height": "float32",
    "heading": "float32",
    "tilting": "float32",
    "frontBackInversion": "bool",
    "upDownInversion": "bool",
    "rightLeftInversion": "bool",
    "frontBackAddition": "bool",
    "upDownAddition": "bool",
    "rightLeftAddition": "bool"
  },
  "ExpAudioSettings": {
    "deviceName": "string|null",
    "audioAPI": "string|null",
    "sampleRate": "int32",
    "bufferSize": "int32",
    "nbStreamChannel": "int32",
    "suggestedLatency": "float32"
  },
  "CAudioSettings": {
    "deviceName": "string|null",
    "audioAPI": "string|null",
    "sampleRate": "uint32",
    "bufferSize": "uint32",
    "nbStreamChannel": "int32",
    "suggestedLatency": "float32"
  },
  "ConnectionCallback": {
    "state": "int32",
    "error": "int32",
    "serialNumber": "uint32"
  },
  "LogCallback": {
    "level": "int32",
    "scope": "string|null",
    "message": "string|null"
  },
  "DeviceInfoList": "DeviceInfo[]"
} as const;
for(const value of Object.values(actronikaSdkSchema))if(typeof value==='object')Object.freeze(value);Object.freeze(actronikaSdkSchema);
