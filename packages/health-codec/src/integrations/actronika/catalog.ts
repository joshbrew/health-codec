/** Independently represented native declaration catalog. It describes signatures,not executable calls or a C ABI binding. */
export const actronikaSdkFunctions={
  "ski_serialNumberToString": {
    "returnType": "IntPtr",
    "parameters": [
      {
        "name": "serialNumber",
        "type": "UInt32"
      }
    ],
    "callingConvention": "unspecified-platform-default",
    "experimental": false
  },
  "ski_createSDKInstance": {
    "returnType": "int",
    "parameters": [
      {
        "name": "logFileName",
        "type": "string"
      }
    ],
    "callingConvention": "unspecified-platform-default",
    "experimental": false
  },
  "ski_freeSDKInstance": {
    "returnType": "void",
    "parameters": [
      {
        "name": "sdk_ID",
        "type": "int"
      }
    ],
    "callingConvention": "unspecified-platform-default",
    "experimental": false
  },
  "ski_scanDevices": {
    "returnType": "int",
    "parameters": [
      {
        "name": "sdk_ID",
        "type": "int"
      },
      {
        "name": "outputType",
        "type": "OutputType"
      }
    ],
    "callingConvention": "unspecified-platform-default",
    "experimental": false
  },
  "ski_scanStatus": {
    "returnType": "int",
    "parameters": [
      {
        "name": "sdk_ID",
        "type": "int"
      }
    ],
    "callingConvention": "unspecified-platform-default",
    "experimental": false
  },
  "ski_getFirstScannedDevice": {
    "returnType": "IntPtr",
    "parameters": [
      {
        "name": "sdk_ID",
        "type": "int"
      }
    ],
    "callingConvention": "unspecified-platform-default",
    "experimental": false
  },
  "ski_connectDevice": {
    "returnType": "int",
    "parameters": [
      {
        "name": "sdk_ID",
        "type": "int"
      },
      {
        "name": "outputType",
        "type": "OutputType"
      },
      {
        "name": "serialNumber",
        "type": "UInt32"
      }
    ],
    "callingConvention": "unspecified-platform-default",
    "experimental": false
  },
  "ski_disconnectDevice": {
    "returnType": "int",
    "parameters": [
      {
        "name": "sdk_ID",
        "type": "int"
      }
    ],
    "callingConvention": "unspecified-platform-default",
    "experimental": false
  },
  "ski_connectionStatus": {
    "returnType": "ConnectionState",
    "parameters": [
      {
        "name": "sdk_ID",
        "type": "int"
      }
    ],
    "callingConvention": "unspecified-platform-default",
    "experimental": false
  },
  "ski_setConnectionCallback": {
    "returnType": "int",
    "parameters": [
      {
        "name": "sdk_ID",
        "type": "int"
      },
      {
        "name": "callback",
        "type": "IntPtr"
      },
      {
        "name": "userData",
        "type": "IntPtr"
      }
    ],
    "callingConvention": "unspecified-platform-default",
    "experimental": false
  },
  "ski_getSDKVersion": {
    "returnType": "IntPtr",
    "parameters": [
      {
        "name": "sdk_ID",
        "type": "int"
      }
    ],
    "callingConvention": "unspecified-platform-default",
    "experimental": false
  },
  "ski_getSkineticSerialNumber": {
    "returnType": "UInt32",
    "parameters": [
      {
        "name": "sdk_ID",
        "type": "int"
      }
    ],
    "callingConvention": "unspecified-platform-default",
    "experimental": false
  },
  "ski_getSkineticSerialNumberAsString": {
    "returnType": "IntPtr",
    "parameters": [
      {
        "name": "sdk_ID",
        "type": "int"
      }
    ],
    "callingConvention": "unspecified-platform-default",
    "experimental": false
  },
  "ski_getSkineticVersion": {
    "returnType": "IntPtr",
    "parameters": [
      {
        "name": "sdk_ID",
        "type": "int"
      }
    ],
    "callingConvention": "unspecified-platform-default",
    "experimental": false
  },
  "ski_getSkineticType": {
    "returnType": "DeviceType",
    "parameters": [
      {
        "name": "sdk_ID",
        "type": "int"
      }
    ],
    "callingConvention": "unspecified-platform-default",
    "experimental": false
  },
  "ski_getGlobalIntensityBoost": {
    "returnType": "int",
    "parameters": [
      {
        "name": "sdk_ID",
        "type": "int"
      }
    ],
    "callingConvention": "unspecified-platform-default",
    "experimental": false
  },
  "ski_setGlobalIntensityBoost": {
    "returnType": "int",
    "parameters": [
      {
        "name": "sdk_ID",
        "type": "int"
      },
      {
        "name": "globalBoost",
        "type": "int"
      }
    ],
    "callingConvention": "unspecified-platform-default",
    "experimental": false
  },
  "ski_loadPatternFromJSON": {
    "returnType": "int",
    "parameters": [
      {
        "name": "sdk_ID",
        "type": "int"
      },
      {
        "name": "json",
        "type": "string"
      }
    ],
    "callingConvention": "unspecified-platform-default",
    "experimental": false
  },
  "ski_unloadPattern": {
    "returnType": "int",
    "parameters": [
      {
        "name": "sdk_ID",
        "type": "int"
      },
      {
        "name": "patternID",
        "type": "int"
      }
    ],
    "callingConvention": "unspecified-platform-default",
    "experimental": false
  },
  "ski_getPatternIntensityBoost": {
    "returnType": "int",
    "parameters": [
      {
        "name": "sdk_ID",
        "type": "int"
      },
      {
        "name": "patternID",
        "type": "int"
      }
    ],
    "callingConvention": "unspecified-platform-default",
    "experimental": false
  },
  "ski_setAccumulationWindowToPattern": {
    "returnType": "int",
    "parameters": [
      {
        "name": "sdk_ID",
        "type": "int"
      },
      {
        "name": "mainPatternID",
        "type": "int"
      },
      {
        "name": "fallbackPatternID",
        "type": "int"
      },
      {
        "name": "timeWindow",
        "type": "float"
      },
      {
        "name": "maxAccumulation",
        "type": "int"
      }
    ],
    "callingConvention": "unspecified-platform-default",
    "experimental": false
  },
  "ski_eraseAccumulationWindowToPattern": {
    "returnType": "int",
    "parameters": [
      {
        "name": "sdk_ID",
        "type": "int"
      },
      {
        "name": "mainPatternID",
        "type": "int"
      }
    ],
    "callingConvention": "unspecified-platform-default",
    "experimental": false
  },
  "ski_playEffect": {
    "returnType": "int",
    "parameters": [
      {
        "name": "sdk_ID",
        "type": "int"
      },
      {
        "name": "patternID",
        "type": "int"
      },
      {
        "name": "effectProperties",
        "type": "EffectProperties"
      }
    ],
    "callingConvention": "unspecified-platform-default",
    "experimental": false
  },
  "ski_stopEffect": {
    "returnType": "int",
    "parameters": [
      {
        "name": "sdk_ID",
        "type": "int"
      },
      {
        "name": "effectID",
        "type": "int"
      },
      {
        "name": "time",
        "type": "float"
      }
    ],
    "callingConvention": "unspecified-platform-default",
    "experimental": false
  },
  "ski_effectState": {
    "returnType": "EffectState",
    "parameters": [
      {
        "name": "sdk_ID",
        "type": "int"
      },
      {
        "name": "effectI",
        "type": "int"
      }
    ],
    "callingConvention": "unspecified-platform-default",
    "experimental": false
  },
  "ski_pauseAll": {
    "returnType": "int",
    "parameters": [
      {
        "name": "sdk_ID",
        "type": "int"
      }
    ],
    "callingConvention": "unspecified-platform-default",
    "experimental": false
  },
  "ski_resumeAll": {
    "returnType": "int",
    "parameters": [
      {
        "name": "sdk_ID",
        "type": "int"
      }
    ],
    "callingConvention": "unspecified-platform-default",
    "experimental": false
  },
  "ski_stopAll": {
    "returnType": "int",
    "parameters": [
      {
        "name": "sdk_ID",
        "type": "int"
      }
    ],
    "callingConvention": "unspecified-platform-default",
    "experimental": false
  },
  "ski_setLogCallback": {
    "returnType": "int",
    "parameters": [
      {
        "name": "callback",
        "type": "IntPtr"
      }
    ],
    "callingConvention": "unspecified-platform-default",
    "experimental": false
  },
  "ski_exp_enableLegacyBackend": {
    "returnType": "int",
    "parameters": [
      {
        "name": "sdk_ID",
        "type": "int"
      },
      {
        "name": "enable",
        "type": "Boolean"
      }
    ],
    "callingConvention": "unspecified-platform-default",
    "experimental": true
  },
  "ski_exp_connectAsh": {
    "returnType": "int",
    "parameters": [
      {
        "name": "sdk_ID",
        "type": "int"
      },
      {
        "name": "outputType",
        "type": "OutputType"
      },
      {
        "name": "serialNumber",
        "type": "UInt32"
      },
      {
        "name": "loopbackInterface",
        "type": "string"
      }
    ],
    "callingConvention": "unspecified-platform-default",
    "experimental": true
  },
  "ski_exp_connectAudio": {
    "returnType": "int",
    "parameters": [
      {
        "name": "sdk_ID",
        "type": "int"
      },
      {
        "name": "audioPreset",
        "type": "ExpAudioPreset"
      },
      {
        "name": "audioSettings",
        "type": "CAudioSettings"
      }
    ],
    "callingConvention": "unspecified-platform-default",
    "experimental": true
  },
  "ski_exp_connectAshAudio": {
    "returnType": "int",
    "parameters": [
      {
        "name": "sdk_ID",
        "type": "int"
      },
      {
        "name": "audioPreset",
        "type": "ExpAudioPreset"
      },
      {
        "name": "audioSettings",
        "type": "CAudioSettings"
      },
      {
        "name": "loopbackInterface",
        "type": "string"
      }
    ],
    "callingConvention": "unspecified-platform-default",
    "experimental": true
  },
  "ski_exp_setAshVolume": {
    "returnType": "int",
    "parameters": [
      {
        "name": "sdk_ID",
        "type": "int"
      },
      {
        "name": "volume",
        "type": "float"
      }
    ],
    "callingConvention": "unspecified-platform-default",
    "experimental": true
  },
  "ski_exp_getAshVolume": {
    "returnType": "float",
    "parameters": [
      {
        "name": "sdk_ID",
        "type": "int"
      }
    ],
    "callingConvention": "unspecified-platform-default",
    "experimental": true
  },
  "ski_exp_setAshPreset": {
    "returnType": "int",
    "parameters": [
      {
        "name": "sdk_ID",
        "type": "int"
      },
      {
        "name": "presetIndex",
        "type": "int"
      }
    ],
    "callingConvention": "unspecified-platform-default",
    "experimental": true
  },
  "ski_exp_getAshPreset": {
    "returnType": "int",
    "parameters": [
      {
        "name": "sdk_ID",
        "type": "int"
      }
    ],
    "callingConvention": "unspecified-platform-default",
    "experimental": true
  },
  "ski_exp_listAshPresets": {
    "returnType": "int",
    "parameters": [
      {
        "name": "presetNames",
        "type": "ref IntPtr"
      },
      {
        "name": "nbPresets",
        "type": "ref int"
      }
    ],
    "callingConvention": "Cdecl",
    "experimental": true
  },
  "ski_exp_getOutputDevicesNames": {
    "returnType": "int",
    "parameters": [
      {
        "name": "devicesNames",
        "type": "ref IntPtr"
      },
      {
        "name": "nbDevices",
        "type": "ref int"
      }
    ],
    "callingConvention": "Cdecl",
    "experimental": true
  },
  "ski_exp_getLoopbackDevicesNames": {
    "returnType": "int",
    "parameters": [
      {
        "name": "devicesNames",
        "type": "ref IntPtr"
      },
      {
        "name": "nbDevices",
        "type": "ref int"
      }
    ],
    "callingConvention": "Cdecl",
    "experimental": true
  },
  "ski_exp_getOutputDeviceAPIs": {
    "returnType": "int",
    "parameters": [
      {
        "name": "outputName",
        "type": "string"
      },
      {
        "name": "apis",
        "type": "ref IntPtr"
      },
      {
        "name": "nbApis",
        "type": "ref int"
      }
    ],
    "callingConvention": "unspecified-platform-default",
    "experimental": true
  },
  "ski_exp_getOutputDeviceInfo": {
    "returnType": "int",
    "parameters": [
      {
        "name": "outputName",
        "type": "string"
      },
      {
        "name": "apiName",
        "type": "string"
      },
      {
        "name": "max_channels",
        "type": "ref int"
      },
      {
        "name": "default_low_latency",
        "type": "ref float"
      },
      {
        "name": "default_high_latency",
        "type": "ref float"
      }
    ],
    "callingConvention": "unspecified-platform-default",
    "experimental": true
  },
  "ski_exp_getSupportedStandardSampleRates": {
    "returnType": "int",
    "parameters": [
      {
        "name": "outputName",
        "type": "string"
      },
      {
        "name": "api",
        "type": "string"
      },
      {
        "name": "sampleRates",
        "type": "ref IntPtr"
      },
      {
        "name": "nbSampleRates",
        "type": "ref int"
      }
    ],
    "callingConvention": "unspecified-platform-default",
    "experimental": true
  }
} as const;
for(const value of Object.values(actronikaSdkFunctions)){for(const p of value.parameters)Object.freeze(p);Object.freeze(value.parameters);Object.freeze(value);}Object.freeze(actronikaSdkFunctions);
