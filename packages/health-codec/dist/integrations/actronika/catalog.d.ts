/** Independently represented native declaration catalog. It describes signatures,not executable calls or a C ABI binding. */
export declare const actronikaSdkFunctions: {
    readonly ski_serialNumberToString: {
        readonly returnType: "IntPtr";
        readonly parameters: readonly [{
            readonly name: "serialNumber";
            readonly type: "UInt32";
        }];
        readonly callingConvention: "unspecified-platform-default";
        readonly experimental: false;
    };
    readonly ski_createSDKInstance: {
        readonly returnType: "int";
        readonly parameters: readonly [{
            readonly name: "logFileName";
            readonly type: "string";
        }];
        readonly callingConvention: "unspecified-platform-default";
        readonly experimental: false;
    };
    readonly ski_freeSDKInstance: {
        readonly returnType: "void";
        readonly parameters: readonly [{
            readonly name: "sdk_ID";
            readonly type: "int";
        }];
        readonly callingConvention: "unspecified-platform-default";
        readonly experimental: false;
    };
    readonly ski_scanDevices: {
        readonly returnType: "int";
        readonly parameters: readonly [{
            readonly name: "sdk_ID";
            readonly type: "int";
        }, {
            readonly name: "outputType";
            readonly type: "OutputType";
        }];
        readonly callingConvention: "unspecified-platform-default";
        readonly experimental: false;
    };
    readonly ski_scanStatus: {
        readonly returnType: "int";
        readonly parameters: readonly [{
            readonly name: "sdk_ID";
            readonly type: "int";
        }];
        readonly callingConvention: "unspecified-platform-default";
        readonly experimental: false;
    };
    readonly ski_getFirstScannedDevice: {
        readonly returnType: "IntPtr";
        readonly parameters: readonly [{
            readonly name: "sdk_ID";
            readonly type: "int";
        }];
        readonly callingConvention: "unspecified-platform-default";
        readonly experimental: false;
    };
    readonly ski_connectDevice: {
        readonly returnType: "int";
        readonly parameters: readonly [{
            readonly name: "sdk_ID";
            readonly type: "int";
        }, {
            readonly name: "outputType";
            readonly type: "OutputType";
        }, {
            readonly name: "serialNumber";
            readonly type: "UInt32";
        }];
        readonly callingConvention: "unspecified-platform-default";
        readonly experimental: false;
    };
    readonly ski_disconnectDevice: {
        readonly returnType: "int";
        readonly parameters: readonly [{
            readonly name: "sdk_ID";
            readonly type: "int";
        }];
        readonly callingConvention: "unspecified-platform-default";
        readonly experimental: false;
    };
    readonly ski_connectionStatus: {
        readonly returnType: "ConnectionState";
        readonly parameters: readonly [{
            readonly name: "sdk_ID";
            readonly type: "int";
        }];
        readonly callingConvention: "unspecified-platform-default";
        readonly experimental: false;
    };
    readonly ski_setConnectionCallback: {
        readonly returnType: "int";
        readonly parameters: readonly [{
            readonly name: "sdk_ID";
            readonly type: "int";
        }, {
            readonly name: "callback";
            readonly type: "IntPtr";
        }, {
            readonly name: "userData";
            readonly type: "IntPtr";
        }];
        readonly callingConvention: "unspecified-platform-default";
        readonly experimental: false;
    };
    readonly ski_getSDKVersion: {
        readonly returnType: "IntPtr";
        readonly parameters: readonly [{
            readonly name: "sdk_ID";
            readonly type: "int";
        }];
        readonly callingConvention: "unspecified-platform-default";
        readonly experimental: false;
    };
    readonly ski_getSkineticSerialNumber: {
        readonly returnType: "UInt32";
        readonly parameters: readonly [{
            readonly name: "sdk_ID";
            readonly type: "int";
        }];
        readonly callingConvention: "unspecified-platform-default";
        readonly experimental: false;
    };
    readonly ski_getSkineticSerialNumberAsString: {
        readonly returnType: "IntPtr";
        readonly parameters: readonly [{
            readonly name: "sdk_ID";
            readonly type: "int";
        }];
        readonly callingConvention: "unspecified-platform-default";
        readonly experimental: false;
    };
    readonly ski_getSkineticVersion: {
        readonly returnType: "IntPtr";
        readonly parameters: readonly [{
            readonly name: "sdk_ID";
            readonly type: "int";
        }];
        readonly callingConvention: "unspecified-platform-default";
        readonly experimental: false;
    };
    readonly ski_getSkineticType: {
        readonly returnType: "DeviceType";
        readonly parameters: readonly [{
            readonly name: "sdk_ID";
            readonly type: "int";
        }];
        readonly callingConvention: "unspecified-platform-default";
        readonly experimental: false;
    };
    readonly ski_getGlobalIntensityBoost: {
        readonly returnType: "int";
        readonly parameters: readonly [{
            readonly name: "sdk_ID";
            readonly type: "int";
        }];
        readonly callingConvention: "unspecified-platform-default";
        readonly experimental: false;
    };
    readonly ski_setGlobalIntensityBoost: {
        readonly returnType: "int";
        readonly parameters: readonly [{
            readonly name: "sdk_ID";
            readonly type: "int";
        }, {
            readonly name: "globalBoost";
            readonly type: "int";
        }];
        readonly callingConvention: "unspecified-platform-default";
        readonly experimental: false;
    };
    readonly ski_loadPatternFromJSON: {
        readonly returnType: "int";
        readonly parameters: readonly [{
            readonly name: "sdk_ID";
            readonly type: "int";
        }, {
            readonly name: "json";
            readonly type: "string";
        }];
        readonly callingConvention: "unspecified-platform-default";
        readonly experimental: false;
    };
    readonly ski_unloadPattern: {
        readonly returnType: "int";
        readonly parameters: readonly [{
            readonly name: "sdk_ID";
            readonly type: "int";
        }, {
            readonly name: "patternID";
            readonly type: "int";
        }];
        readonly callingConvention: "unspecified-platform-default";
        readonly experimental: false;
    };
    readonly ski_getPatternIntensityBoost: {
        readonly returnType: "int";
        readonly parameters: readonly [{
            readonly name: "sdk_ID";
            readonly type: "int";
        }, {
            readonly name: "patternID";
            readonly type: "int";
        }];
        readonly callingConvention: "unspecified-platform-default";
        readonly experimental: false;
    };
    readonly ski_setAccumulationWindowToPattern: {
        readonly returnType: "int";
        readonly parameters: readonly [{
            readonly name: "sdk_ID";
            readonly type: "int";
        }, {
            readonly name: "mainPatternID";
            readonly type: "int";
        }, {
            readonly name: "fallbackPatternID";
            readonly type: "int";
        }, {
            readonly name: "timeWindow";
            readonly type: "float";
        }, {
            readonly name: "maxAccumulation";
            readonly type: "int";
        }];
        readonly callingConvention: "unspecified-platform-default";
        readonly experimental: false;
    };
    readonly ski_eraseAccumulationWindowToPattern: {
        readonly returnType: "int";
        readonly parameters: readonly [{
            readonly name: "sdk_ID";
            readonly type: "int";
        }, {
            readonly name: "mainPatternID";
            readonly type: "int";
        }];
        readonly callingConvention: "unspecified-platform-default";
        readonly experimental: false;
    };
    readonly ski_playEffect: {
        readonly returnType: "int";
        readonly parameters: readonly [{
            readonly name: "sdk_ID";
            readonly type: "int";
        }, {
            readonly name: "patternID";
            readonly type: "int";
        }, {
            readonly name: "effectProperties";
            readonly type: "EffectProperties";
        }];
        readonly callingConvention: "unspecified-platform-default";
        readonly experimental: false;
    };
    readonly ski_stopEffect: {
        readonly returnType: "int";
        readonly parameters: readonly [{
            readonly name: "sdk_ID";
            readonly type: "int";
        }, {
            readonly name: "effectID";
            readonly type: "int";
        }, {
            readonly name: "time";
            readonly type: "float";
        }];
        readonly callingConvention: "unspecified-platform-default";
        readonly experimental: false;
    };
    readonly ski_effectState: {
        readonly returnType: "EffectState";
        readonly parameters: readonly [{
            readonly name: "sdk_ID";
            readonly type: "int";
        }, {
            readonly name: "effectI";
            readonly type: "int";
        }];
        readonly callingConvention: "unspecified-platform-default";
        readonly experimental: false;
    };
    readonly ski_pauseAll: {
        readonly returnType: "int";
        readonly parameters: readonly [{
            readonly name: "sdk_ID";
            readonly type: "int";
        }];
        readonly callingConvention: "unspecified-platform-default";
        readonly experimental: false;
    };
    readonly ski_resumeAll: {
        readonly returnType: "int";
        readonly parameters: readonly [{
            readonly name: "sdk_ID";
            readonly type: "int";
        }];
        readonly callingConvention: "unspecified-platform-default";
        readonly experimental: false;
    };
    readonly ski_stopAll: {
        readonly returnType: "int";
        readonly parameters: readonly [{
            readonly name: "sdk_ID";
            readonly type: "int";
        }];
        readonly callingConvention: "unspecified-platform-default";
        readonly experimental: false;
    };
    readonly ski_setLogCallback: {
        readonly returnType: "int";
        readonly parameters: readonly [{
            readonly name: "callback";
            readonly type: "IntPtr";
        }];
        readonly callingConvention: "unspecified-platform-default";
        readonly experimental: false;
    };
    readonly ski_exp_enableLegacyBackend: {
        readonly returnType: "int";
        readonly parameters: readonly [{
            readonly name: "sdk_ID";
            readonly type: "int";
        }, {
            readonly name: "enable";
            readonly type: "Boolean";
        }];
        readonly callingConvention: "unspecified-platform-default";
        readonly experimental: true;
    };
    readonly ski_exp_connectAsh: {
        readonly returnType: "int";
        readonly parameters: readonly [{
            readonly name: "sdk_ID";
            readonly type: "int";
        }, {
            readonly name: "outputType";
            readonly type: "OutputType";
        }, {
            readonly name: "serialNumber";
            readonly type: "UInt32";
        }, {
            readonly name: "loopbackInterface";
            readonly type: "string";
        }];
        readonly callingConvention: "unspecified-platform-default";
        readonly experimental: true;
    };
    readonly ski_exp_connectAudio: {
        readonly returnType: "int";
        readonly parameters: readonly [{
            readonly name: "sdk_ID";
            readonly type: "int";
        }, {
            readonly name: "audioPreset";
            readonly type: "ExpAudioPreset";
        }, {
            readonly name: "audioSettings";
            readonly type: "CAudioSettings";
        }];
        readonly callingConvention: "unspecified-platform-default";
        readonly experimental: true;
    };
    readonly ski_exp_connectAshAudio: {
        readonly returnType: "int";
        readonly parameters: readonly [{
            readonly name: "sdk_ID";
            readonly type: "int";
        }, {
            readonly name: "audioPreset";
            readonly type: "ExpAudioPreset";
        }, {
            readonly name: "audioSettings";
            readonly type: "CAudioSettings";
        }, {
            readonly name: "loopbackInterface";
            readonly type: "string";
        }];
        readonly callingConvention: "unspecified-platform-default";
        readonly experimental: true;
    };
    readonly ski_exp_setAshVolume: {
        readonly returnType: "int";
        readonly parameters: readonly [{
            readonly name: "sdk_ID";
            readonly type: "int";
        }, {
            readonly name: "volume";
            readonly type: "float";
        }];
        readonly callingConvention: "unspecified-platform-default";
        readonly experimental: true;
    };
    readonly ski_exp_getAshVolume: {
        readonly returnType: "float";
        readonly parameters: readonly [{
            readonly name: "sdk_ID";
            readonly type: "int";
        }];
        readonly callingConvention: "unspecified-platform-default";
        readonly experimental: true;
    };
    readonly ski_exp_setAshPreset: {
        readonly returnType: "int";
        readonly parameters: readonly [{
            readonly name: "sdk_ID";
            readonly type: "int";
        }, {
            readonly name: "presetIndex";
            readonly type: "int";
        }];
        readonly callingConvention: "unspecified-platform-default";
        readonly experimental: true;
    };
    readonly ski_exp_getAshPreset: {
        readonly returnType: "int";
        readonly parameters: readonly [{
            readonly name: "sdk_ID";
            readonly type: "int";
        }];
        readonly callingConvention: "unspecified-platform-default";
        readonly experimental: true;
    };
    readonly ski_exp_listAshPresets: {
        readonly returnType: "int";
        readonly parameters: readonly [{
            readonly name: "presetNames";
            readonly type: "ref IntPtr";
        }, {
            readonly name: "nbPresets";
            readonly type: "ref int";
        }];
        readonly callingConvention: "Cdecl";
        readonly experimental: true;
    };
    readonly ski_exp_getOutputDevicesNames: {
        readonly returnType: "int";
        readonly parameters: readonly [{
            readonly name: "devicesNames";
            readonly type: "ref IntPtr";
        }, {
            readonly name: "nbDevices";
            readonly type: "ref int";
        }];
        readonly callingConvention: "Cdecl";
        readonly experimental: true;
    };
    readonly ski_exp_getLoopbackDevicesNames: {
        readonly returnType: "int";
        readonly parameters: readonly [{
            readonly name: "devicesNames";
            readonly type: "ref IntPtr";
        }, {
            readonly name: "nbDevices";
            readonly type: "ref int";
        }];
        readonly callingConvention: "Cdecl";
        readonly experimental: true;
    };
    readonly ski_exp_getOutputDeviceAPIs: {
        readonly returnType: "int";
        readonly parameters: readonly [{
            readonly name: "outputName";
            readonly type: "string";
        }, {
            readonly name: "apis";
            readonly type: "ref IntPtr";
        }, {
            readonly name: "nbApis";
            readonly type: "ref int";
        }];
        readonly callingConvention: "unspecified-platform-default";
        readonly experimental: true;
    };
    readonly ski_exp_getOutputDeviceInfo: {
        readonly returnType: "int";
        readonly parameters: readonly [{
            readonly name: "outputName";
            readonly type: "string";
        }, {
            readonly name: "apiName";
            readonly type: "string";
        }, {
            readonly name: "max_channels";
            readonly type: "ref int";
        }, {
            readonly name: "default_low_latency";
            readonly type: "ref float";
        }, {
            readonly name: "default_high_latency";
            readonly type: "ref float";
        }];
        readonly callingConvention: "unspecified-platform-default";
        readonly experimental: true;
    };
    readonly ski_exp_getSupportedStandardSampleRates: {
        readonly returnType: "int";
        readonly parameters: readonly [{
            readonly name: "outputName";
            readonly type: "string";
        }, {
            readonly name: "api";
            readonly type: "string";
        }, {
            readonly name: "sampleRates";
            readonly type: "ref IntPtr";
        }, {
            readonly name: "nbSampleRates";
            readonly type: "ref int";
        }];
        readonly callingConvention: "unspecified-platform-default";
        readonly experimental: true;
    };
};
