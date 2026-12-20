export declare const esphomeNativeSchemaSourceHash = "9446ada70c0d88fc43355931666d9eeb19d447759158c22e85f6f5ba28b416d5";
export declare const esphomeNativeEnums: {
    readonly DisconnectReason: {
        readonly DISCONNECT_REASON_UNSPECIFIED: 0;
        readonly DISCONNECT_REASON_PROVISIONING_CLOSED: 1;
    };
    readonly SerialProxyPortType: {
        readonly SERIAL_PROXY_PORT_TYPE_TTL: 0;
        readonly SERIAL_PROXY_PORT_TYPE_RS232: 1;
        readonly SERIAL_PROXY_PORT_TYPE_RS485: 2;
        readonly SERIAL_PROXY_PORT_TYPE_USB_SERIAL: 3;
    };
    readonly EntityCategory: {
        readonly ENTITY_CATEGORY_NONE: 0;
        readonly ENTITY_CATEGORY_CONFIG: 1;
        readonly ENTITY_CATEGORY_DIAGNOSTIC: 2;
    };
    readonly LegacyCoverState: {
        readonly LEGACY_COVER_STATE_OPEN: 0;
        readonly LEGACY_COVER_STATE_CLOSED: 1;
    };
    readonly CoverOperation: {
        readonly COVER_OPERATION_IDLE: 0;
        readonly COVER_OPERATION_IS_OPENING: 1;
        readonly COVER_OPERATION_IS_CLOSING: 2;
    };
    readonly LegacyCoverCommand: {
        readonly LEGACY_COVER_COMMAND_OPEN: 0;
        readonly LEGACY_COVER_COMMAND_CLOSE: 1;
        readonly LEGACY_COVER_COMMAND_STOP: 2;
    };
    readonly FanSpeed: {
        readonly FAN_SPEED_LOW: 0;
        readonly FAN_SPEED_MEDIUM: 1;
        readonly FAN_SPEED_HIGH: 2;
    };
    readonly FanDirection: {
        readonly FAN_DIRECTION_FORWARD: 0;
        readonly FAN_DIRECTION_REVERSE: 1;
    };
    readonly ColorMode: {
        readonly COLOR_MODE_UNKNOWN: 0;
        readonly COLOR_MODE_ON_OFF: 1;
        readonly COLOR_MODE_LEGACY_BRIGHTNESS: 2;
        readonly COLOR_MODE_BRIGHTNESS: 3;
        readonly COLOR_MODE_WHITE: 7;
        readonly COLOR_MODE_COLOR_TEMPERATURE: 11;
        readonly COLOR_MODE_COLD_WARM_WHITE: 19;
        readonly COLOR_MODE_RGB: 35;
        readonly COLOR_MODE_RGB_WHITE: 39;
        readonly COLOR_MODE_RGB_COLOR_TEMPERATURE: 47;
        readonly COLOR_MODE_RGB_COLD_WARM_WHITE: 51;
    };
    readonly SensorStateClass: {
        readonly STATE_CLASS_NONE: 0;
        readonly STATE_CLASS_MEASUREMENT: 1;
        readonly STATE_CLASS_TOTAL_INCREASING: 2;
        readonly STATE_CLASS_TOTAL: 3;
        readonly STATE_CLASS_MEASUREMENT_ANGLE: 4;
    };
    readonly SensorLastResetType: {
        readonly LAST_RESET_NONE: 0;
        readonly LAST_RESET_NEVER: 1;
        readonly LAST_RESET_AUTO: 2;
    };
    readonly LogLevel: {
        readonly LOG_LEVEL_NONE: 0;
        readonly LOG_LEVEL_ERROR: 1;
        readonly LOG_LEVEL_WARN: 2;
        readonly LOG_LEVEL_INFO: 3;
        readonly LOG_LEVEL_CONFIG: 4;
        readonly LOG_LEVEL_DEBUG: 5;
        readonly LOG_LEVEL_VERBOSE: 6;
        readonly LOG_LEVEL_VERY_VERBOSE: 7;
    };
    readonly DSTRuleType: {
        readonly DST_RULE_TYPE_NONE: 0;
        readonly DST_RULE_TYPE_MONTH_WEEK_DAY: 1;
        readonly DST_RULE_TYPE_JULIAN_NO_LEAP: 2;
        readonly DST_RULE_TYPE_DAY_OF_YEAR: 3;
    };
    readonly ServiceArgType: {
        readonly SERVICE_ARG_TYPE_BOOL: 0;
        readonly SERVICE_ARG_TYPE_INT: 1;
        readonly SERVICE_ARG_TYPE_FLOAT: 2;
        readonly SERVICE_ARG_TYPE_STRING: 3;
        readonly SERVICE_ARG_TYPE_BOOL_ARRAY: 4;
        readonly SERVICE_ARG_TYPE_INT_ARRAY: 5;
        readonly SERVICE_ARG_TYPE_FLOAT_ARRAY: 6;
        readonly SERVICE_ARG_TYPE_STRING_ARRAY: 7;
    };
    readonly SupportsResponseType: {
        readonly SUPPORTS_RESPONSE_NONE: 0;
        readonly SUPPORTS_RESPONSE_OPTIONAL: 1;
        readonly SUPPORTS_RESPONSE_ONLY: 2;
        readonly SUPPORTS_RESPONSE_STATUS: 100;
    };
    readonly TemperatureUnit: {
        readonly TEMPERATURE_UNIT_CELSIUS: 0;
        readonly TEMPERATURE_UNIT_FAHRENHEIT: 1;
        readonly TEMPERATURE_UNIT_KELVIN: 2;
    };
    readonly ClimateMode: {
        readonly CLIMATE_MODE_OFF: 0;
        readonly CLIMATE_MODE_HEAT_COOL: 1;
        readonly CLIMATE_MODE_COOL: 2;
        readonly CLIMATE_MODE_HEAT: 3;
        readonly CLIMATE_MODE_FAN_ONLY: 4;
        readonly CLIMATE_MODE_DRY: 5;
        readonly CLIMATE_MODE_AUTO: 6;
    };
    readonly ClimateFanMode: {
        readonly CLIMATE_FAN_ON: 0;
        readonly CLIMATE_FAN_OFF: 1;
        readonly CLIMATE_FAN_AUTO: 2;
        readonly CLIMATE_FAN_LOW: 3;
        readonly CLIMATE_FAN_MEDIUM: 4;
        readonly CLIMATE_FAN_HIGH: 5;
        readonly CLIMATE_FAN_MIDDLE: 6;
        readonly CLIMATE_FAN_FOCUS: 7;
        readonly CLIMATE_FAN_DIFFUSE: 8;
        readonly CLIMATE_FAN_QUIET: 9;
    };
    readonly ClimateSwingMode: {
        readonly CLIMATE_SWING_OFF: 0;
        readonly CLIMATE_SWING_BOTH: 1;
        readonly CLIMATE_SWING_VERTICAL: 2;
        readonly CLIMATE_SWING_HORIZONTAL: 3;
    };
    readonly ClimateAction: {
        readonly CLIMATE_ACTION_OFF: 0;
        readonly CLIMATE_ACTION_COOLING: 2;
        readonly CLIMATE_ACTION_HEATING: 3;
        readonly CLIMATE_ACTION_IDLE: 4;
        readonly CLIMATE_ACTION_DRYING: 5;
        readonly CLIMATE_ACTION_FAN: 6;
        readonly CLIMATE_ACTION_DEFROSTING: 7;
    };
    readonly ClimatePreset: {
        readonly CLIMATE_PRESET_NONE: 0;
        readonly CLIMATE_PRESET_HOME: 1;
        readonly CLIMATE_PRESET_AWAY: 2;
        readonly CLIMATE_PRESET_BOOST: 3;
        readonly CLIMATE_PRESET_COMFORT: 4;
        readonly CLIMATE_PRESET_ECO: 5;
        readonly CLIMATE_PRESET_SLEEP: 6;
        readonly CLIMATE_PRESET_ACTIVITY: 7;
    };
    readonly WaterHeaterMode: {
        readonly WATER_HEATER_MODE_OFF: 0;
        readonly WATER_HEATER_MODE_ECO: 1;
        readonly WATER_HEATER_MODE_ELECTRIC: 2;
        readonly WATER_HEATER_MODE_PERFORMANCE: 3;
        readonly WATER_HEATER_MODE_HIGH_DEMAND: 4;
        readonly WATER_HEATER_MODE_HEAT_PUMP: 5;
        readonly WATER_HEATER_MODE_GAS: 6;
    };
    readonly WaterHeaterCommandHasField: {
        readonly WATER_HEATER_COMMAND_HAS_NONE: 0;
        readonly WATER_HEATER_COMMAND_HAS_MODE: 1;
        readonly WATER_HEATER_COMMAND_HAS_TARGET_TEMPERATURE: 2;
        readonly WATER_HEATER_COMMAND_HAS_STATE: 4;
        readonly WATER_HEATER_COMMAND_HAS_TARGET_TEMPERATURE_LOW: 8;
        readonly WATER_HEATER_COMMAND_HAS_TARGET_TEMPERATURE_HIGH: 16;
        readonly WATER_HEATER_COMMAND_HAS_ON_STATE: 32;
        readonly WATER_HEATER_COMMAND_HAS_AWAY_STATE: 64;
    };
    readonly NumberMode: {
        readonly NUMBER_MODE_AUTO: 0;
        readonly NUMBER_MODE_BOX: 1;
        readonly NUMBER_MODE_SLIDER: 2;
    };
    readonly LockState: {
        readonly LOCK_STATE_NONE: 0;
        readonly LOCK_STATE_LOCKED: 1;
        readonly LOCK_STATE_UNLOCKED: 2;
        readonly LOCK_STATE_JAMMED: 3;
        readonly LOCK_STATE_LOCKING: 4;
        readonly LOCK_STATE_UNLOCKING: 5;
        readonly LOCK_STATE_OPENING: 6;
        readonly LOCK_STATE_OPEN: 7;
    };
    readonly LockCommand: {
        readonly LOCK_UNLOCK: 0;
        readonly LOCK_LOCK: 1;
        readonly LOCK_OPEN: 2;
    };
    readonly MediaPlayerState: {
        readonly MEDIA_PLAYER_STATE_NONE: 0;
        readonly MEDIA_PLAYER_STATE_IDLE: 1;
        readonly MEDIA_PLAYER_STATE_PLAYING: 2;
        readonly MEDIA_PLAYER_STATE_PAUSED: 3;
        readonly MEDIA_PLAYER_STATE_ANNOUNCING: 4;
        readonly MEDIA_PLAYER_STATE_OFF: 5;
        readonly MEDIA_PLAYER_STATE_ON: 6;
    };
    readonly MediaPlayerCommand: {
        readonly MEDIA_PLAYER_COMMAND_PLAY: 0;
        readonly MEDIA_PLAYER_COMMAND_PAUSE: 1;
        readonly MEDIA_PLAYER_COMMAND_STOP: 2;
        readonly MEDIA_PLAYER_COMMAND_MUTE: 3;
        readonly MEDIA_PLAYER_COMMAND_UNMUTE: 4;
        readonly MEDIA_PLAYER_COMMAND_TOGGLE: 5;
        readonly MEDIA_PLAYER_COMMAND_VOLUME_UP: 6;
        readonly MEDIA_PLAYER_COMMAND_VOLUME_DOWN: 7;
        readonly MEDIA_PLAYER_COMMAND_ENQUEUE: 8;
        readonly MEDIA_PLAYER_COMMAND_REPEAT_ONE: 9;
        readonly MEDIA_PLAYER_COMMAND_REPEAT_OFF: 10;
        readonly MEDIA_PLAYER_COMMAND_CLEAR_PLAYLIST: 11;
        readonly MEDIA_PLAYER_COMMAND_TURN_ON: 12;
        readonly MEDIA_PLAYER_COMMAND_TURN_OFF: 13;
    };
    readonly MediaPlayerFormatPurpose: {
        readonly MEDIA_PLAYER_FORMAT_PURPOSE_DEFAULT: 0;
        readonly MEDIA_PLAYER_FORMAT_PURPOSE_ANNOUNCEMENT: 1;
    };
    readonly BluetoothDeviceRequestType: {
        readonly BLUETOOTH_DEVICE_REQUEST_TYPE_CONNECT: 0;
        readonly BLUETOOTH_DEVICE_REQUEST_TYPE_DISCONNECT: 1;
        readonly BLUETOOTH_DEVICE_REQUEST_TYPE_PAIR: 2;
        readonly BLUETOOTH_DEVICE_REQUEST_TYPE_UNPAIR: 3;
        readonly BLUETOOTH_DEVICE_REQUEST_TYPE_CONNECT_V3_WITH_CACHE: 4;
        readonly BLUETOOTH_DEVICE_REQUEST_TYPE_CONNECT_V3_WITHOUT_CACHE: 5;
        readonly BLUETOOTH_DEVICE_REQUEST_TYPE_CLEAR_CACHE: 6;
    };
    readonly BluetoothScannerState: {
        readonly BLUETOOTH_SCANNER_STATE_IDLE: 0;
        readonly BLUETOOTH_SCANNER_STATE_STARTING: 1;
        readonly BLUETOOTH_SCANNER_STATE_RUNNING: 2;
        readonly BLUETOOTH_SCANNER_STATE_FAILED: 3;
        readonly BLUETOOTH_SCANNER_STATE_STOPPING: 4;
        readonly BLUETOOTH_SCANNER_STATE_STOPPED: 5;
    };
    readonly BluetoothScannerMode: {
        readonly BLUETOOTH_SCANNER_MODE_PASSIVE: 0;
        readonly BLUETOOTH_SCANNER_MODE_ACTIVE: 1;
    };
    readonly VoiceAssistantSubscribeFlag: {
        readonly VOICE_ASSISTANT_SUBSCRIBE_NONE: 0;
        readonly VOICE_ASSISTANT_SUBSCRIBE_API_AUDIO: 1;
    };
    readonly VoiceAssistantRequestFlag: {
        readonly VOICE_ASSISTANT_REQUEST_NONE: 0;
        readonly VOICE_ASSISTANT_REQUEST_USE_VAD: 1;
        readonly VOICE_ASSISTANT_REQUEST_USE_WAKE_WORD: 2;
    };
    readonly VoiceAssistantEvent: {
        readonly VOICE_ASSISTANT_ERROR: 0;
        readonly VOICE_ASSISTANT_RUN_START: 1;
        readonly VOICE_ASSISTANT_RUN_END: 2;
        readonly VOICE_ASSISTANT_STT_START: 3;
        readonly VOICE_ASSISTANT_STT_END: 4;
        readonly VOICE_ASSISTANT_INTENT_START: 5;
        readonly VOICE_ASSISTANT_INTENT_END: 6;
        readonly VOICE_ASSISTANT_TTS_START: 7;
        readonly VOICE_ASSISTANT_TTS_END: 8;
        readonly VOICE_ASSISTANT_WAKE_WORD_START: 9;
        readonly VOICE_ASSISTANT_WAKE_WORD_END: 10;
        readonly VOICE_ASSISTANT_STT_VAD_START: 11;
        readonly VOICE_ASSISTANT_STT_VAD_END: 12;
        readonly VOICE_ASSISTANT_TTS_STREAM_START: 98;
        readonly VOICE_ASSISTANT_TTS_STREAM_END: 99;
        readonly VOICE_ASSISTANT_INTENT_PROGRESS: 100;
    };
    readonly VoiceAssistantTimerEvent: {
        readonly VOICE_ASSISTANT_TIMER_STARTED: 0;
        readonly VOICE_ASSISTANT_TIMER_UPDATED: 1;
        readonly VOICE_ASSISTANT_TIMER_CANCELLED: 2;
        readonly VOICE_ASSISTANT_TIMER_FINISHED: 3;
    };
    readonly AlarmControlPanelState: {
        readonly ALARM_STATE_DISARMED: 0;
        readonly ALARM_STATE_ARMED_HOME: 1;
        readonly ALARM_STATE_ARMED_AWAY: 2;
        readonly ALARM_STATE_ARMED_NIGHT: 3;
        readonly ALARM_STATE_ARMED_VACATION: 4;
        readonly ALARM_STATE_ARMED_CUSTOM_BYPASS: 5;
        readonly ALARM_STATE_PENDING: 6;
        readonly ALARM_STATE_ARMING: 7;
        readonly ALARM_STATE_DISARMING: 8;
        readonly ALARM_STATE_TRIGGERED: 9;
    };
    readonly AlarmControlPanelStateCommand: {
        readonly ALARM_CONTROL_PANEL_DISARM: 0;
        readonly ALARM_CONTROL_PANEL_ARM_AWAY: 1;
        readonly ALARM_CONTROL_PANEL_ARM_HOME: 2;
        readonly ALARM_CONTROL_PANEL_ARM_NIGHT: 3;
        readonly ALARM_CONTROL_PANEL_ARM_VACATION: 4;
        readonly ALARM_CONTROL_PANEL_ARM_CUSTOM_BYPASS: 5;
        readonly ALARM_CONTROL_PANEL_TRIGGER: 6;
    };
    readonly TextMode: {
        readonly TEXT_MODE_TEXT: 0;
        readonly TEXT_MODE_PASSWORD: 1;
    };
    readonly ValveOperation: {
        readonly VALVE_OPERATION_IDLE: 0;
        readonly VALVE_OPERATION_IS_OPENING: 1;
        readonly VALVE_OPERATION_IS_CLOSING: 2;
    };
    readonly UpdateCommand: {
        readonly UPDATE_COMMAND_NONE: 0;
        readonly UPDATE_COMMAND_UPDATE: 1;
        readonly UPDATE_COMMAND_CHECK: 2;
    };
    readonly ZWaveProxyRequestType: {
        readonly ZWAVE_PROXY_REQUEST_TYPE_SUBSCRIBE: 0;
        readonly ZWAVE_PROXY_REQUEST_TYPE_UNSUBSCRIBE: 1;
        readonly ZWAVE_PROXY_REQUEST_TYPE_HOME_ID_CHANGE: 2;
    };
    readonly ZWaveProxyStatus: {
        readonly ZWAVE_PROXY_STATUS_OK: 0;
        readonly ZWAVE_PROXY_STATUS_IN_USE: 1;
        readonly ZWAVE_PROXY_STATUS_NOT_SUPPORTED: 2;
    };
    readonly SerialProxyParity: {
        readonly SERIAL_PROXY_PARITY_NONE: 0;
        readonly SERIAL_PROXY_PARITY_EVEN: 1;
        readonly SERIAL_PROXY_PARITY_ODD: 2;
    };
    readonly SerialProxyRequestType: {
        readonly SERIAL_PROXY_REQUEST_TYPE_SUBSCRIBE: 0;
        readonly SERIAL_PROXY_REQUEST_TYPE_UNSUBSCRIBE: 1;
        readonly SERIAL_PROXY_REQUEST_TYPE_FLUSH: 2;
        readonly SERIAL_PROXY_REQUEST_TYPE_CONFIGURE: 3;
        readonly SERIAL_PROXY_REQUEST_TYPE_SET_MODEM_PINS: 4;
        readonly SERIAL_PROXY_REQUEST_TYPE_SET_MODE: 5;
    };
    readonly SerialProxyStatus: {
        readonly SERIAL_PROXY_STATUS_OK: 0;
        readonly SERIAL_PROXY_STATUS_ASSUMED_SUCCESS: 1;
        readonly SERIAL_PROXY_STATUS_ERROR: 2;
        readonly SERIAL_PROXY_STATUS_TIMEOUT: 3;
        readonly SERIAL_PROXY_STATUS_NOT_SUPPORTED: 4;
        readonly SERIAL_PROXY_STATUS_PORT_IN_USE: 5;
        readonly SERIAL_PROXY_STATUS_INVALID_ARGUMENT: 6;
    };
    readonly SerialProxyMode: {
        readonly SERIAL_PROXY_MODE_RAW: 0;
        readonly SERIAL_PROXY_MODE_PROTOCOL: 1;
    };
    readonly SerialProxyIdentitySource: {
        readonly SERIAL_PROXY_IDENTITY_SOURCE_NONE: 0;
        readonly SERIAL_PROXY_IDENTITY_SOURCE_CONFIGURED: 1;
        readonly SERIAL_PROXY_IDENTITY_SOURCE_USB: 2;
    };
    readonly SerialProxyIdentityFlag: {
        readonly SERIAL_PROXY_IDENTITY_FLAG_NONE: 0;
        readonly SERIAL_PROXY_IDENTITY_FLAG_CONNECTED: 1;
        readonly SERIAL_PROXY_IDENTITY_FLAG_ERROR: 2;
    };
    readonly SendspinPairingTokenStatus: {
        readonly SENDSPIN_PAIRING_TOKEN_STATUS_NOT_READY: 0;
        readonly SENDSPIN_PAIRING_TOKEN_STATUS_OK: 1;
        readonly SENDSPIN_PAIRING_TOKEN_STATUS_ENCRYPTION_REQUIRED: 2;
        readonly SENDSPIN_PAIRING_TOKEN_STATUS_DISABLED: 3;
        readonly SENDSPIN_PAIRING_TOKEN_STATUS_FAILED: 4;
    };
};
export declare const esphomeNativeSchemas: {
    readonly HelloRequest: {
        readonly id: 1;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly client_info: {
                readonly id: 1;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly api_version_major: {
                readonly id: 2;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly api_version_minor: {
                readonly id: 3;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly outgoing_connection_target: {
                readonly id: 4;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_API_OUTGOING_CONNECTION";
            };
        };
    };
    readonly HelloResponse: {
        readonly id: 2;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly api_version_major: {
                readonly id: 1;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly api_version_minor: {
                readonly id: 2;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly server_info: {
                readonly id: 3;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 32;
            };
            readonly name: {
                readonly id: 4;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 31;
            };
        };
    };
    readonly AuthenticationRequest: {
        readonly id: 3;
        readonly direction: "client";
        readonly deprecated: true;
        readonly fields: {
            readonly password: {
                readonly id: 1;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly AuthenticationResponse: {
        readonly id: 4;
        readonly direction: "server";
        readonly deprecated: true;
        readonly fields: {
            readonly invalid_password: {
                readonly id: 1;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly DisconnectRequest: {
        readonly id: 5;
        readonly direction: "both";
        readonly deprecated: false;
        readonly fields: {
            readonly reason: {
                readonly id: 1;
                readonly type: "DisconnectReason";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly DisconnectResponse: {
        readonly id: 6;
        readonly direction: "both";
        readonly deprecated: false;
        readonly fields: {};
    };
    readonly PingRequest: {
        readonly id: 7;
        readonly direction: "both";
        readonly deprecated: false;
        readonly fields: {};
    };
    readonly PingResponse: {
        readonly id: 8;
        readonly direction: "both";
        readonly deprecated: false;
        readonly fields: {};
    };
    readonly DeviceInfoRequest: {
        readonly id: 9;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {};
    };
    readonly AreaInfo: {
        readonly direction: "nested";
        readonly deprecated: false;
        readonly fields: {
            readonly area_id: {
                readonly id: 1;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly name: {
                readonly id: 2;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
        };
    };
    readonly DeviceInfo: {
        readonly direction: "nested";
        readonly deprecated: false;
        readonly fields: {
            readonly device_id: {
                readonly id: 1;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly name: {
                readonly id: 2;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly area_id: {
                readonly id: 3;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly SerialProxyInfo: {
        readonly direction: "nested";
        readonly deprecated: false;
        readonly fields: {
            readonly name: {
                readonly id: 1;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly port_type: {
                readonly id: 2;
                readonly type: "SerialProxyPortType";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly configured_line_states: {
                readonly id: 3;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly DeviceInfoResponse: {
        readonly id: 10;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly uses_password: {
                readonly id: 1;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: true;
            };
            readonly name: {
                readonly id: 2;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 31;
            };
            readonly mac_address: {
                readonly id: 3;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 17;
            };
            readonly esphome_version: {
                readonly id: 4;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 32;
            };
            readonly compilation_time: {
                readonly id: 5;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 25;
            };
            readonly model: {
                readonly id: 6;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 127;
            };
            readonly has_deep_sleep: {
                readonly id: 7;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEEP_SLEEP";
            };
            readonly project_name: {
                readonly id: 8;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 127;
                readonly feature: "ESPHOME_PROJECT_NAME";
            };
            readonly project_version: {
                readonly id: 9;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 127;
                readonly feature: "ESPHOME_PROJECT_NAME";
            };
            readonly webserver_port: {
                readonly id: 10;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_WEBSERVER";
            };
            readonly legacy_bluetooth_proxy_version: {
                readonly id: 11;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: true;
                readonly feature: "USE_BLUETOOTH_PROXY";
            };
            readonly bluetooth_proxy_feature_flags: {
                readonly id: 15;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_BLUETOOTH_PROXY";
            };
            readonly manufacturer: {
                readonly id: 12;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 20;
            };
            readonly friendly_name: {
                readonly id: 13;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly legacy_voice_assistant_version: {
                readonly id: 14;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: true;
                readonly feature: "USE_VOICE_ASSISTANT";
            };
            readonly voice_assistant_feature_flags: {
                readonly id: 17;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_VOICE_ASSISTANT";
            };
            readonly suggested_area: {
                readonly id: 16;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
                readonly feature: "USE_AREAS";
            };
            readonly bluetooth_mac_address: {
                readonly id: 18;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 17;
                readonly feature: "USE_BLUETOOTH_PROXY";
            };
            readonly api_encryption_supported: {
                readonly id: 19;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_API_NOISE";
            };
            readonly devices: {
                readonly id: 20;
                readonly type: "DeviceInfo";
                readonly repeated: true;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
            readonly areas: {
                readonly id: 21;
                readonly type: "AreaInfo";
                readonly repeated: true;
                readonly deprecated: false;
                readonly feature: "USE_AREAS";
            };
            readonly area: {
                readonly id: 22;
                readonly type: "AreaInfo";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_AREAS";
            };
            readonly zwave_proxy_feature_flags: {
                readonly id: 23;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_ZWAVE_PROXY";
            };
            readonly zwave_home_id: {
                readonly id: 24;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_ZWAVE_PROXY";
            };
            readonly serial_proxies: {
                readonly id: 25;
                readonly type: "SerialProxyInfo";
                readonly repeated: true;
                readonly deprecated: false;
                readonly feature: "USE_SERIAL_PROXY";
            };
            readonly api_encryption_provisionable: {
                readonly id: 26;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_API_NOISE";
            };
            readonly api_outgoing_connection_supported: {
                readonly id: 27;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_API_OUTGOING_CONNECTION";
            };
        };
    };
    readonly DeviceCapabilitiesRequest: {
        readonly id: 149;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {};
    };
    readonly BluetoothProxyCapabilities: {
        readonly direction: "nested";
        readonly deprecated: false;
        readonly fields: {
            readonly feature_flags: {
                readonly id: 1;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly mac_address: {
                readonly id: 2;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 17;
            };
        };
    };
    readonly VoiceAssistantCapabilities: {
        readonly direction: "nested";
        readonly deprecated: false;
        readonly fields: {
            readonly feature_flags: {
                readonly id: 1;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly ZWaveProxyCapabilities: {
        readonly direction: "nested";
        readonly deprecated: false;
        readonly fields: {
            readonly feature_flags: {
                readonly id: 1;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly home_id: {
                readonly id: 2;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly WizardCapabilities: {
        readonly direction: "nested";
        readonly deprecated: false;
        readonly fields: {
            readonly configured: {
                readonly id: 1;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly SendspinCapabilities: {
        readonly direction: "nested";
        readonly deprecated: false;
        readonly fields: {
            readonly feature_flags: {
                readonly id: 1;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly client_id: {
                readonly id: 2;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 43;
            };
        };
    };
    readonly DeviceCapabilitiesResponse: {
        readonly id: 150;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly bluetooth_proxy: {
                readonly id: 1;
                readonly type: "BluetoothProxyCapabilities";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_BLUETOOTH_PROXY";
            };
            readonly voice_assistant: {
                readonly id: 2;
                readonly type: "VoiceAssistantCapabilities";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_VOICE_ASSISTANT";
            };
            readonly zwave_proxy: {
                readonly id: 3;
                readonly type: "ZWaveProxyCapabilities";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_ZWAVE_PROXY";
            };
            readonly serial_proxies: {
                readonly id: 4;
                readonly type: "SerialProxyInfo";
                readonly repeated: true;
                readonly deprecated: false;
                readonly feature: "USE_SERIAL_PROXY";
            };
            readonly wizard: {
                readonly id: 5;
                readonly type: "WizardCapabilities";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_API_WIZARD";
            };
            readonly sendspin: {
                readonly id: 6;
                readonly type: "SendspinCapabilities";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_SENDSPIN";
            };
        };
    };
    readonly DeviceWizardRequest: {
        readonly id: 156;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {};
    };
    readonly DeviceWizardResponse: {
        readonly id: 157;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly data: {
                readonly id: 1;
                readonly type: "bytes";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly WizardInputSetRequest: {
        readonly id: 158;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly key: {
                readonly id: 1;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly entity_id: {
                readonly id: 2;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 4095;
            };
        };
    };
    readonly ListEntitiesRequest: {
        readonly id: 11;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {};
    };
    readonly ListEntitiesDoneResponse: {
        readonly id: 19;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {};
    };
    readonly SubscribeStatesRequest: {
        readonly id: 20;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {};
    };
    readonly ListEntitiesBinarySensorResponse: {
        readonly id: 12;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly object_id: {
                readonly id: 1;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly key: {
                readonly id: 2;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly name: {
                readonly id: 3;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly device_class: {
                readonly id: 5;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 47;
            };
            readonly is_status_binary_sensor: {
                readonly id: 6;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly disabled_by_default: {
                readonly id: 7;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly icon: {
                readonly id: 8;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 63;
                readonly feature: "USE_ENTITY_ICON";
            };
            readonly entity_category: {
                readonly id: 9;
                readonly type: "EntityCategory";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 10;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly BinarySensorStateResponse: {
        readonly id: 21;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly key: {
                readonly id: 1;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly state: {
                readonly id: 2;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly missing_state: {
                readonly id: 3;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 4;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly ListEntitiesCoverResponse: {
        readonly id: 13;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly object_id: {
                readonly id: 1;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly key: {
                readonly id: 2;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly name: {
                readonly id: 3;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly assumed_state: {
                readonly id: 5;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly supports_position: {
                readonly id: 6;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly supports_tilt: {
                readonly id: 7;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_class: {
                readonly id: 8;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 47;
            };
            readonly disabled_by_default: {
                readonly id: 9;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly icon: {
                readonly id: 10;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 63;
                readonly feature: "USE_ENTITY_ICON";
            };
            readonly entity_category: {
                readonly id: 11;
                readonly type: "EntityCategory";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly supports_stop: {
                readonly id: 12;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 13;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly CoverStateResponse: {
        readonly id: 22;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly key: {
                readonly id: 1;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly legacy_state: {
                readonly id: 2;
                readonly type: "LegacyCoverState";
                readonly repeated: false;
                readonly deprecated: true;
            };
            readonly position: {
                readonly id: 3;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly tilt: {
                readonly id: 4;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly current_operation: {
                readonly id: 5;
                readonly type: "CoverOperation";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 6;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly CoverCommandRequest: {
        readonly id: 30;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly key: {
                readonly id: 1;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly has_legacy_command: {
                readonly id: 2;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: true;
            };
            readonly legacy_command: {
                readonly id: 3;
                readonly type: "LegacyCoverCommand";
                readonly repeated: false;
                readonly deprecated: true;
            };
            readonly has_position: {
                readonly id: 4;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly position: {
                readonly id: 5;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly has_tilt: {
                readonly id: 6;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly tilt: {
                readonly id: 7;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly stop: {
                readonly id: 8;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 9;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly ListEntitiesFanResponse: {
        readonly id: 14;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly object_id: {
                readonly id: 1;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly key: {
                readonly id: 2;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly name: {
                readonly id: 3;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly supports_oscillation: {
                readonly id: 5;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly supports_speed: {
                readonly id: 6;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly supports_direction: {
                readonly id: 7;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly supported_speed_count: {
                readonly id: 8;
                readonly type: "int32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly disabled_by_default: {
                readonly id: 9;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly icon: {
                readonly id: 10;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 63;
                readonly feature: "USE_ENTITY_ICON";
            };
            readonly entity_category: {
                readonly id: 11;
                readonly type: "EntityCategory";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly supported_preset_modes: {
                readonly id: 12;
                readonly type: "string";
                readonly repeated: true;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 13;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly FanStateResponse: {
        readonly id: 23;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly key: {
                readonly id: 1;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly state: {
                readonly id: 2;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly oscillating: {
                readonly id: 3;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly speed: {
                readonly id: 4;
                readonly type: "FanSpeed";
                readonly repeated: false;
                readonly deprecated: true;
            };
            readonly direction: {
                readonly id: 5;
                readonly type: "FanDirection";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly speed_level: {
                readonly id: 6;
                readonly type: "int32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly preset_mode: {
                readonly id: 7;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 8;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly FanCommandRequest: {
        readonly id: 31;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly key: {
                readonly id: 1;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly has_state: {
                readonly id: 2;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly state: {
                readonly id: 3;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly has_speed: {
                readonly id: 4;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: true;
            };
            readonly speed: {
                readonly id: 5;
                readonly type: "FanSpeed";
                readonly repeated: false;
                readonly deprecated: true;
            };
            readonly has_oscillating: {
                readonly id: 6;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly oscillating: {
                readonly id: 7;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly has_direction: {
                readonly id: 8;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly direction: {
                readonly id: 9;
                readonly type: "FanDirection";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly has_speed_level: {
                readonly id: 10;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly speed_level: {
                readonly id: 11;
                readonly type: "int32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly has_preset_mode: {
                readonly id: 12;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly preset_mode: {
                readonly id: 13;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 14;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly ListEntitiesLightResponse: {
        readonly id: 15;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly object_id: {
                readonly id: 1;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly key: {
                readonly id: 2;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly name: {
                readonly id: 3;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly supported_color_modes: {
                readonly id: 12;
                readonly type: "ColorMode";
                readonly repeated: true;
                readonly deprecated: false;
            };
            readonly legacy_supports_brightness: {
                readonly id: 5;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: true;
            };
            readonly legacy_supports_rgb: {
                readonly id: 6;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: true;
            };
            readonly legacy_supports_white_value: {
                readonly id: 7;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: true;
            };
            readonly legacy_supports_color_temperature: {
                readonly id: 8;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: true;
            };
            readonly min_mireds: {
                readonly id: 9;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly max_mireds: {
                readonly id: 10;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly effects: {
                readonly id: 11;
                readonly type: "string";
                readonly repeated: true;
                readonly deprecated: false;
            };
            readonly disabled_by_default: {
                readonly id: 13;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly icon: {
                readonly id: 14;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 63;
                readonly feature: "USE_ENTITY_ICON";
            };
            readonly entity_category: {
                readonly id: 15;
                readonly type: "EntityCategory";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 16;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly LightStateResponse: {
        readonly id: 24;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly key: {
                readonly id: 1;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly state: {
                readonly id: 2;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly brightness: {
                readonly id: 3;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly color_mode: {
                readonly id: 11;
                readonly type: "ColorMode";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly color_brightness: {
                readonly id: 10;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly red: {
                readonly id: 4;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly green: {
                readonly id: 5;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly blue: {
                readonly id: 6;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly white: {
                readonly id: 7;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly color_temperature: {
                readonly id: 8;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly cold_white: {
                readonly id: 12;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly warm_white: {
                readonly id: 13;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly effect: {
                readonly id: 9;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 14;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly LightCommandRequest: {
        readonly id: 32;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly key: {
                readonly id: 1;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly has_state: {
                readonly id: 2;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly state: {
                readonly id: 3;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly has_brightness: {
                readonly id: 4;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly brightness: {
                readonly id: 5;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly has_color_mode: {
                readonly id: 22;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly color_mode: {
                readonly id: 23;
                readonly type: "ColorMode";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly has_color_brightness: {
                readonly id: 20;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly color_brightness: {
                readonly id: 21;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly has_rgb: {
                readonly id: 6;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly red: {
                readonly id: 7;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly green: {
                readonly id: 8;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly blue: {
                readonly id: 9;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly has_white: {
                readonly id: 10;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly white: {
                readonly id: 11;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly has_color_temperature: {
                readonly id: 12;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly color_temperature: {
                readonly id: 13;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly has_cold_white: {
                readonly id: 24;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly cold_white: {
                readonly id: 25;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly has_warm_white: {
                readonly id: 26;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly warm_white: {
                readonly id: 27;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly has_transition_length: {
                readonly id: 14;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly transition_length: {
                readonly id: 15;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly has_flash_length: {
                readonly id: 16;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly flash_length: {
                readonly id: 17;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly has_effect: {
                readonly id: 18;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly effect: {
                readonly id: 19;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 28;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly ListEntitiesSensorResponse: {
        readonly id: 16;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly object_id: {
                readonly id: 1;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly key: {
                readonly id: 2;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly name: {
                readonly id: 3;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly icon: {
                readonly id: 5;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 63;
                readonly feature: "USE_ENTITY_ICON";
            };
            readonly unit_of_measurement: {
                readonly id: 6;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 63;
            };
            readonly accuracy_decimals: {
                readonly id: 7;
                readonly type: "int32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly force_update: {
                readonly id: 8;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_class: {
                readonly id: 9;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 47;
            };
            readonly state_class: {
                readonly id: 10;
                readonly type: "SensorStateClass";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly legacy_last_reset_type: {
                readonly id: 11;
                readonly type: "SensorLastResetType";
                readonly repeated: false;
                readonly deprecated: true;
            };
            readonly disabled_by_default: {
                readonly id: 12;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly entity_category: {
                readonly id: 13;
                readonly type: "EntityCategory";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 14;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly SensorStateResponse: {
        readonly id: 25;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly key: {
                readonly id: 1;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly state: {
                readonly id: 2;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly missing_state: {
                readonly id: 3;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 4;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly ListEntitiesSwitchResponse: {
        readonly id: 17;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly object_id: {
                readonly id: 1;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly key: {
                readonly id: 2;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly name: {
                readonly id: 3;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly icon: {
                readonly id: 5;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 63;
                readonly feature: "USE_ENTITY_ICON";
            };
            readonly assumed_state: {
                readonly id: 6;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly disabled_by_default: {
                readonly id: 7;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly entity_category: {
                readonly id: 8;
                readonly type: "EntityCategory";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_class: {
                readonly id: 9;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 47;
            };
            readonly device_id: {
                readonly id: 10;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly SwitchStateResponse: {
        readonly id: 26;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly key: {
                readonly id: 1;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly state: {
                readonly id: 2;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 3;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
            readonly missing_state: {
                readonly id: 4;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly SwitchCommandRequest: {
        readonly id: 33;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly key: {
                readonly id: 1;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly state: {
                readonly id: 2;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 3;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly ListEntitiesTextSensorResponse: {
        readonly id: 18;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly object_id: {
                readonly id: 1;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly key: {
                readonly id: 2;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly name: {
                readonly id: 3;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly icon: {
                readonly id: 5;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 63;
                readonly feature: "USE_ENTITY_ICON";
            };
            readonly disabled_by_default: {
                readonly id: 6;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly entity_category: {
                readonly id: 7;
                readonly type: "EntityCategory";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_class: {
                readonly id: 8;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 47;
            };
            readonly device_id: {
                readonly id: 9;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly TextSensorStateResponse: {
        readonly id: 27;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly key: {
                readonly id: 1;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly state: {
                readonly id: 2;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly missing_state: {
                readonly id: 3;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 4;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly SubscribeLogsRequest: {
        readonly id: 28;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly level: {
                readonly id: 1;
                readonly type: "LogLevel";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly dump_config: {
                readonly id: 2;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly SubscribeLogsResponse: {
        readonly id: 29;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly level: {
                readonly id: 1;
                readonly type: "LogLevel";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly message: {
                readonly id: 3;
                readonly type: "bytes";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly NoiseEncryptionSetKeyRequest: {
        readonly id: 124;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly key: {
                readonly id: 1;
                readonly type: "bytes";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly NoiseEncryptionSetKeyResponse: {
        readonly id: 125;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly success: {
                readonly id: 1;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly SubscribeHomeassistantServicesRequest: {
        readonly id: 34;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {};
    };
    readonly HomeassistantServiceMap: {
        readonly direction: "nested";
        readonly deprecated: false;
        readonly fields: {
            readonly key: {
                readonly id: 1;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly value: {
                readonly id: 2;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly HomeassistantActionRequest: {
        readonly id: 35;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly service: {
                readonly id: 1;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly data: {
                readonly id: 2;
                readonly type: "HomeassistantServiceMap";
                readonly repeated: true;
                readonly deprecated: false;
            };
            readonly data_template: {
                readonly id: 3;
                readonly type: "HomeassistantServiceMap";
                readonly repeated: true;
                readonly deprecated: false;
            };
            readonly variables: {
                readonly id: 4;
                readonly type: "HomeassistantServiceMap";
                readonly repeated: true;
                readonly deprecated: false;
            };
            readonly is_event: {
                readonly id: 5;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly call_id: {
                readonly id: 6;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_API_HOMEASSISTANT_ACTION_RESPONSES";
            };
            readonly wants_response: {
                readonly id: 7;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_API_HOMEASSISTANT_ACTION_RESPONSES_JSON";
            };
            readonly response_template: {
                readonly id: 8;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_API_HOMEASSISTANT_ACTION_RESPONSES_JSON";
            };
        };
    };
    readonly HomeassistantActionResponse: {
        readonly id: 130;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly call_id: {
                readonly id: 1;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly success: {
                readonly id: 2;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly error_message: {
                readonly id: 3;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly response_data: {
                readonly id: 4;
                readonly type: "bytes";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_API_HOMEASSISTANT_ACTION_RESPONSES_JSON";
            };
        };
    };
    readonly SubscribeHomeAssistantStatesRequest: {
        readonly id: 38;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {};
    };
    readonly SubscribeHomeAssistantStateResponse: {
        readonly id: 39;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly entity_id: {
                readonly id: 1;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly attribute: {
                readonly id: 2;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly once: {
                readonly id: 3;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly HomeAssistantStateResponse: {
        readonly id: 40;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly entity_id: {
                readonly id: 1;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly state: {
                readonly id: 2;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly attribute: {
                readonly id: 3;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly GetTimeRequest: {
        readonly id: 36;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {};
    };
    readonly DSTRule: {
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly time_seconds: {
                readonly id: 1;
                readonly type: "sint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly day: {
                readonly id: 2;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly type: {
                readonly id: 3;
                readonly type: "DSTRuleType";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly month: {
                readonly id: 4;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly week: {
                readonly id: 5;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly day_of_week: {
                readonly id: 6;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly ParsedTimezone: {
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly std_offset_seconds: {
                readonly id: 1;
                readonly type: "sint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly dst_offset_seconds: {
                readonly id: 2;
                readonly type: "sint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly dst_start: {
                readonly id: 3;
                readonly type: "DSTRule";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly dst_end: {
                readonly id: 4;
                readonly type: "DSTRule";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly GetTimeResponse: {
        readonly id: 37;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly epoch_seconds: {
                readonly id: 1;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly timezone: {
                readonly id: 2;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: true;
            };
            readonly parsed_timezone: {
                readonly id: 3;
                readonly type: "ParsedTimezone";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly ListEntitiesServicesArgument: {
        readonly direction: "nested";
        readonly deprecated: false;
        readonly fields: {
            readonly name: {
                readonly id: 1;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly type: {
                readonly id: 2;
                readonly type: "ServiceArgType";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly description: {
                readonly id: 3;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_API_USER_DEFINED_ACTION_METADATA";
            };
            readonly example: {
                readonly id: 4;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_API_USER_DEFINED_ACTION_METADATA";
            };
        };
    };
    readonly ListEntitiesServicesResponse: {
        readonly id: 41;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly name: {
                readonly id: 1;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly key: {
                readonly id: 2;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly args: {
                readonly id: 3;
                readonly type: "ListEntitiesServicesArgument";
                readonly repeated: true;
                readonly deprecated: false;
            };
            readonly supports_response: {
                readonly id: 4;
                readonly type: "SupportsResponseType";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly description: {
                readonly id: 5;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_API_USER_DEFINED_ACTION_METADATA";
            };
        };
    };
    readonly ExecuteServiceArgument: {
        readonly direction: "nested";
        readonly deprecated: false;
        readonly fields: {
            readonly bool_: {
                readonly id: 1;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly legacy_int: {
                readonly id: 2;
                readonly type: "int32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly float_: {
                readonly id: 3;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly string_: {
                readonly id: 4;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly int_: {
                readonly id: 5;
                readonly type: "sint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly bool_array: {
                readonly id: 6;
                readonly type: "bool";
                readonly repeated: true;
                readonly deprecated: false;
            };
            readonly int_array: {
                readonly id: 7;
                readonly type: "sint32";
                readonly repeated: true;
                readonly deprecated: false;
            };
            readonly float_array: {
                readonly id: 8;
                readonly type: "float";
                readonly repeated: true;
                readonly deprecated: false;
            };
            readonly string_array: {
                readonly id: 9;
                readonly type: "string";
                readonly repeated: true;
                readonly deprecated: false;
            };
        };
    };
    readonly ExecuteServiceRequest: {
        readonly id: 42;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly key: {
                readonly id: 1;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly args: {
                readonly id: 2;
                readonly type: "ExecuteServiceArgument";
                readonly repeated: true;
                readonly deprecated: false;
            };
            readonly call_id: {
                readonly id: 3;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_API_USER_DEFINED_ACTION_RESPONSES";
            };
            readonly return_response: {
                readonly id: 4;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_API_USER_DEFINED_ACTION_RESPONSES";
            };
        };
    };
    readonly ExecuteServiceResponse: {
        readonly id: 131;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly call_id: {
                readonly id: 1;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly success: {
                readonly id: 2;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly error_message: {
                readonly id: 3;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly response_data: {
                readonly id: 4;
                readonly type: "bytes";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_API_USER_DEFINED_ACTION_RESPONSES_JSON";
            };
        };
    };
    readonly ListEntitiesCameraResponse: {
        readonly id: 43;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly object_id: {
                readonly id: 1;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly key: {
                readonly id: 2;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly name: {
                readonly id: 3;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly disabled_by_default: {
                readonly id: 5;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly icon: {
                readonly id: 6;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 63;
                readonly feature: "USE_ENTITY_ICON";
            };
            readonly entity_category: {
                readonly id: 7;
                readonly type: "EntityCategory";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 8;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly CameraImageResponse: {
        readonly id: 44;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly key: {
                readonly id: 1;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly data: {
                readonly id: 2;
                readonly type: "bytes";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly done: {
                readonly id: 3;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 4;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly CameraImageRequest: {
        readonly id: 45;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly single: {
                readonly id: 1;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly stream: {
                readonly id: 2;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly ListEntitiesClimateResponse: {
        readonly id: 46;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly object_id: {
                readonly id: 1;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly key: {
                readonly id: 2;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly name: {
                readonly id: 3;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly supports_current_temperature: {
                readonly id: 5;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly supports_two_point_target_temperature: {
                readonly id: 6;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly supported_modes: {
                readonly id: 7;
                readonly type: "ClimateMode";
                readonly repeated: true;
                readonly deprecated: false;
            };
            readonly visual_min_temperature: {
                readonly id: 8;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly visual_max_temperature: {
                readonly id: 9;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly visual_target_temperature_step: {
                readonly id: 10;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly legacy_supports_away: {
                readonly id: 11;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: true;
            };
            readonly supports_action: {
                readonly id: 12;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly supported_fan_modes: {
                readonly id: 13;
                readonly type: "ClimateFanMode";
                readonly repeated: true;
                readonly deprecated: false;
            };
            readonly supported_swing_modes: {
                readonly id: 14;
                readonly type: "ClimateSwingMode";
                readonly repeated: true;
                readonly deprecated: false;
            };
            readonly supported_custom_fan_modes: {
                readonly id: 15;
                readonly type: "string";
                readonly repeated: true;
                readonly deprecated: false;
            };
            readonly supported_presets: {
                readonly id: 16;
                readonly type: "ClimatePreset";
                readonly repeated: true;
                readonly deprecated: false;
            };
            readonly supported_custom_presets: {
                readonly id: 17;
                readonly type: "string";
                readonly repeated: true;
                readonly deprecated: false;
            };
            readonly disabled_by_default: {
                readonly id: 18;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly icon: {
                readonly id: 19;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 63;
                readonly feature: "USE_ENTITY_ICON";
            };
            readonly entity_category: {
                readonly id: 20;
                readonly type: "EntityCategory";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly visual_current_temperature_step: {
                readonly id: 21;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly supports_current_humidity: {
                readonly id: 22;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly supports_target_humidity: {
                readonly id: 23;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly visual_min_humidity: {
                readonly id: 24;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly visual_max_humidity: {
                readonly id: 25;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 26;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
            readonly feature_flags: {
                readonly id: 27;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly temperature_unit: {
                readonly id: 28;
                readonly type: "TemperatureUnit";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly ClimateStateResponse: {
        readonly id: 47;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly key: {
                readonly id: 1;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly mode: {
                readonly id: 2;
                readonly type: "ClimateMode";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly current_temperature: {
                readonly id: 3;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly target_temperature: {
                readonly id: 4;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly target_temperature_low: {
                readonly id: 5;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly target_temperature_high: {
                readonly id: 6;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly unused_legacy_away: {
                readonly id: 7;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: true;
            };
            readonly action: {
                readonly id: 8;
                readonly type: "ClimateAction";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly fan_mode: {
                readonly id: 9;
                readonly type: "ClimateFanMode";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly swing_mode: {
                readonly id: 10;
                readonly type: "ClimateSwingMode";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly custom_fan_mode: {
                readonly id: 11;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly preset: {
                readonly id: 12;
                readonly type: "ClimatePreset";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly custom_preset: {
                readonly id: 13;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly current_humidity: {
                readonly id: 14;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly target_humidity: {
                readonly id: 15;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 16;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
            readonly missing_state: {
                readonly id: 17;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly ClimateCommandRequest: {
        readonly id: 48;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly key: {
                readonly id: 1;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly has_mode: {
                readonly id: 2;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly mode: {
                readonly id: 3;
                readonly type: "ClimateMode";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly has_target_temperature: {
                readonly id: 4;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly target_temperature: {
                readonly id: 5;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly has_target_temperature_low: {
                readonly id: 6;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly target_temperature_low: {
                readonly id: 7;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly has_target_temperature_high: {
                readonly id: 8;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly target_temperature_high: {
                readonly id: 9;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly unused_has_legacy_away: {
                readonly id: 10;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: true;
            };
            readonly unused_legacy_away: {
                readonly id: 11;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: true;
            };
            readonly has_fan_mode: {
                readonly id: 12;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly fan_mode: {
                readonly id: 13;
                readonly type: "ClimateFanMode";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly has_swing_mode: {
                readonly id: 14;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly swing_mode: {
                readonly id: 15;
                readonly type: "ClimateSwingMode";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly has_custom_fan_mode: {
                readonly id: 16;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly custom_fan_mode: {
                readonly id: 17;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly has_preset: {
                readonly id: 18;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly preset: {
                readonly id: 19;
                readonly type: "ClimatePreset";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly has_custom_preset: {
                readonly id: 20;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly custom_preset: {
                readonly id: 21;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly has_target_humidity: {
                readonly id: 22;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly target_humidity: {
                readonly id: 23;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 24;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly ListEntitiesWaterHeaterResponse: {
        readonly id: 132;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly object_id: {
                readonly id: 1;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly key: {
                readonly id: 2;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly name: {
                readonly id: 3;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly icon: {
                readonly id: 4;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 63;
                readonly feature: "USE_ENTITY_ICON";
            };
            readonly disabled_by_default: {
                readonly id: 5;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly entity_category: {
                readonly id: 6;
                readonly type: "EntityCategory";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 7;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
            readonly min_temperature: {
                readonly id: 8;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly max_temperature: {
                readonly id: 9;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly target_temperature_step: {
                readonly id: 10;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly supported_modes: {
                readonly id: 11;
                readonly type: "WaterHeaterMode";
                readonly repeated: true;
                readonly deprecated: false;
            };
            readonly supported_features: {
                readonly id: 12;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly temperature_unit: {
                readonly id: 13;
                readonly type: "TemperatureUnit";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly WaterHeaterStateResponse: {
        readonly id: 133;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly key: {
                readonly id: 1;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly current_temperature: {
                readonly id: 2;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly target_temperature: {
                readonly id: 3;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly mode: {
                readonly id: 4;
                readonly type: "WaterHeaterMode";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 5;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
            readonly state: {
                readonly id: 6;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly target_temperature_low: {
                readonly id: 7;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly target_temperature_high: {
                readonly id: 8;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly missing_state: {
                readonly id: 9;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly WaterHeaterCommandRequest: {
        readonly id: 134;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly key: {
                readonly id: 1;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly has_fields: {
                readonly id: 2;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly mode: {
                readonly id: 3;
                readonly type: "WaterHeaterMode";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly target_temperature: {
                readonly id: 4;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 5;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
            readonly state: {
                readonly id: 6;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly target_temperature_low: {
                readonly id: 7;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly target_temperature_high: {
                readonly id: 8;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly ListEntitiesNumberResponse: {
        readonly id: 49;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly object_id: {
                readonly id: 1;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly key: {
                readonly id: 2;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly name: {
                readonly id: 3;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly icon: {
                readonly id: 5;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 63;
                readonly feature: "USE_ENTITY_ICON";
            };
            readonly min_value: {
                readonly id: 6;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly max_value: {
                readonly id: 7;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly step: {
                readonly id: 8;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly disabled_by_default: {
                readonly id: 9;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly entity_category: {
                readonly id: 10;
                readonly type: "EntityCategory";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly unit_of_measurement: {
                readonly id: 11;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 63;
            };
            readonly mode: {
                readonly id: 12;
                readonly type: "NumberMode";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_class: {
                readonly id: 13;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 47;
            };
            readonly device_id: {
                readonly id: 14;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly NumberStateResponse: {
        readonly id: 50;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly key: {
                readonly id: 1;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly state: {
                readonly id: 2;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly missing_state: {
                readonly id: 3;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 4;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly NumberCommandRequest: {
        readonly id: 51;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly key: {
                readonly id: 1;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly state: {
                readonly id: 2;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 3;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly ListEntitiesSelectResponse: {
        readonly id: 52;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly object_id: {
                readonly id: 1;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly key: {
                readonly id: 2;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly name: {
                readonly id: 3;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly icon: {
                readonly id: 5;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 63;
                readonly feature: "USE_ENTITY_ICON";
            };
            readonly options: {
                readonly id: 6;
                readonly type: "string";
                readonly repeated: true;
                readonly deprecated: false;
            };
            readonly disabled_by_default: {
                readonly id: 7;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly entity_category: {
                readonly id: 8;
                readonly type: "EntityCategory";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 9;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly SelectStateResponse: {
        readonly id: 53;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly key: {
                readonly id: 1;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly state: {
                readonly id: 2;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly missing_state: {
                readonly id: 3;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 4;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly SelectCommandRequest: {
        readonly id: 54;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly key: {
                readonly id: 1;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly state: {
                readonly id: 2;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 3;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly ListEntitiesSirenResponse: {
        readonly id: 55;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly object_id: {
                readonly id: 1;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly key: {
                readonly id: 2;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly name: {
                readonly id: 3;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly icon: {
                readonly id: 5;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 63;
                readonly feature: "USE_ENTITY_ICON";
            };
            readonly disabled_by_default: {
                readonly id: 6;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly tones: {
                readonly id: 7;
                readonly type: "string";
                readonly repeated: true;
                readonly deprecated: false;
            };
            readonly supports_duration: {
                readonly id: 8;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly supports_volume: {
                readonly id: 9;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly entity_category: {
                readonly id: 10;
                readonly type: "EntityCategory";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 11;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly SirenStateResponse: {
        readonly id: 56;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly key: {
                readonly id: 1;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly state: {
                readonly id: 2;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 3;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly SirenCommandRequest: {
        readonly id: 57;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly key: {
                readonly id: 1;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly has_state: {
                readonly id: 2;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly state: {
                readonly id: 3;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly has_tone: {
                readonly id: 4;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly tone: {
                readonly id: 5;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly has_duration: {
                readonly id: 6;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly duration: {
                readonly id: 7;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly has_volume: {
                readonly id: 8;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly volume: {
                readonly id: 9;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 10;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly ListEntitiesLockResponse: {
        readonly id: 58;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly object_id: {
                readonly id: 1;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly key: {
                readonly id: 2;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly name: {
                readonly id: 3;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly icon: {
                readonly id: 5;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 63;
                readonly feature: "USE_ENTITY_ICON";
            };
            readonly disabled_by_default: {
                readonly id: 6;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly entity_category: {
                readonly id: 7;
                readonly type: "EntityCategory";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly assumed_state: {
                readonly id: 8;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly supports_open: {
                readonly id: 9;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly requires_code: {
                readonly id: 10;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly code_format: {
                readonly id: 11;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 12;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly LockStateResponse: {
        readonly id: 59;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly key: {
                readonly id: 1;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly state: {
                readonly id: 2;
                readonly type: "LockState";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 3;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly LockCommandRequest: {
        readonly id: 60;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly key: {
                readonly id: 1;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly command: {
                readonly id: 2;
                readonly type: "LockCommand";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly has_code: {
                readonly id: 3;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly code: {
                readonly id: 4;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 5;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly ListEntitiesButtonResponse: {
        readonly id: 61;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly object_id: {
                readonly id: 1;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly key: {
                readonly id: 2;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly name: {
                readonly id: 3;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly icon: {
                readonly id: 5;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 63;
                readonly feature: "USE_ENTITY_ICON";
            };
            readonly disabled_by_default: {
                readonly id: 6;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly entity_category: {
                readonly id: 7;
                readonly type: "EntityCategory";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_class: {
                readonly id: 8;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 47;
            };
            readonly device_id: {
                readonly id: 9;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly ButtonCommandRequest: {
        readonly id: 62;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly key: {
                readonly id: 1;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 2;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly MediaPlayerSupportedFormat: {
        readonly direction: "nested";
        readonly deprecated: false;
        readonly fields: {
            readonly format: {
                readonly id: 1;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly sample_rate: {
                readonly id: 2;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly num_channels: {
                readonly id: 3;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly purpose: {
                readonly id: 4;
                readonly type: "MediaPlayerFormatPurpose";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly sample_bytes: {
                readonly id: 5;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly ListEntitiesMediaPlayerResponse: {
        readonly id: 63;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly object_id: {
                readonly id: 1;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly key: {
                readonly id: 2;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly name: {
                readonly id: 3;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly icon: {
                readonly id: 5;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 63;
                readonly feature: "USE_ENTITY_ICON";
            };
            readonly disabled_by_default: {
                readonly id: 6;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly entity_category: {
                readonly id: 7;
                readonly type: "EntityCategory";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly supports_pause: {
                readonly id: 8;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: true;
            };
            readonly supported_formats: {
                readonly id: 9;
                readonly type: "MediaPlayerSupportedFormat";
                readonly repeated: true;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 10;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
            readonly feature_flags: {
                readonly id: 11;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly MediaPlayerStateResponse: {
        readonly id: 64;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly key: {
                readonly id: 1;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly state: {
                readonly id: 2;
                readonly type: "MediaPlayerState";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly volume: {
                readonly id: 3;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly muted: {
                readonly id: 4;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 5;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly MediaPlayerCommandRequest: {
        readonly id: 65;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly key: {
                readonly id: 1;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly has_command: {
                readonly id: 2;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly command: {
                readonly id: 3;
                readonly type: "MediaPlayerCommand";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly has_volume: {
                readonly id: 4;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly volume: {
                readonly id: 5;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly has_media_url: {
                readonly id: 6;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly media_url: {
                readonly id: 7;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly has_announcement: {
                readonly id: 8;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly announcement: {
                readonly id: 9;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 10;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly SubscribeBluetoothLEAdvertisementsRequest: {
        readonly id: 66;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly flags: {
                readonly id: 1;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly BluetoothServiceData: {
        readonly direction: "nested";
        readonly deprecated: true;
        readonly fields: {
            readonly uuid: {
                readonly id: 1;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly legacy_data: {
                readonly id: 2;
                readonly type: "uint32";
                readonly repeated: true;
                readonly deprecated: true;
            };
            readonly data: {
                readonly id: 3;
                readonly type: "bytes";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly BluetoothLEAdvertisementResponse: {
        readonly id: 67;
        readonly direction: "server";
        readonly deprecated: true;
        readonly fields: {
            readonly address: {
                readonly id: 1;
                readonly type: "uint64";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly name: {
                readonly id: 2;
                readonly type: "bytes";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly rssi: {
                readonly id: 3;
                readonly type: "sint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly service_uuids: {
                readonly id: 4;
                readonly type: "string";
                readonly repeated: true;
                readonly deprecated: false;
            };
            readonly service_data: {
                readonly id: 5;
                readonly type: "BluetoothServiceData";
                readonly repeated: true;
                readonly deprecated: false;
            };
            readonly manufacturer_data: {
                readonly id: 6;
                readonly type: "BluetoothServiceData";
                readonly repeated: true;
                readonly deprecated: false;
            };
            readonly address_type: {
                readonly id: 7;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly BluetoothLERawAdvertisement: {
        readonly direction: "nested";
        readonly deprecated: false;
        readonly fields: {
            readonly address: {
                readonly id: 1;
                readonly type: "uint64";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly rssi: {
                readonly id: 2;
                readonly type: "sint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly address_type: {
                readonly id: 3;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly data: {
                readonly id: 4;
                readonly type: "bytes";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly BluetoothLERawAdvertisementsResponse: {
        readonly id: 93;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly advertisements: {
                readonly id: 1;
                readonly type: "BluetoothLERawAdvertisement";
                readonly repeated: true;
                readonly deprecated: false;
            };
        };
    };
    readonly BluetoothDeviceRequest: {
        readonly id: 68;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly address: {
                readonly id: 1;
                readonly type: "uint64";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly request_type: {
                readonly id: 2;
                readonly type: "BluetoothDeviceRequestType";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly has_address_type: {
                readonly id: 3;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly address_type: {
                readonly id: 4;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly BluetoothDeviceConnectionResponse: {
        readonly id: 69;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly address: {
                readonly id: 1;
                readonly type: "uint64";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly connected: {
                readonly id: 2;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly mtu: {
                readonly id: 3;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly error: {
                readonly id: 4;
                readonly type: "int32";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly BluetoothGATTGetServicesRequest: {
        readonly id: 70;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly address: {
                readonly id: 1;
                readonly type: "uint64";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly BluetoothGATTDescriptor: {
        readonly direction: "nested";
        readonly deprecated: false;
        readonly fields: {
            readonly uuid: {
                readonly id: 1;
                readonly type: "uint64";
                readonly repeated: true;
                readonly deprecated: false;
            };
            readonly handle: {
                readonly id: 2;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly short_uuid: {
                readonly id: 3;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly BluetoothGATTCharacteristic: {
        readonly direction: "nested";
        readonly deprecated: false;
        readonly fields: {
            readonly uuid: {
                readonly id: 1;
                readonly type: "uint64";
                readonly repeated: true;
                readonly deprecated: false;
            };
            readonly handle: {
                readonly id: 2;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly properties: {
                readonly id: 3;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly descriptors: {
                readonly id: 4;
                readonly type: "BluetoothGATTDescriptor";
                readonly repeated: true;
                readonly deprecated: false;
            };
            readonly short_uuid: {
                readonly id: 5;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly BluetoothGATTService: {
        readonly direction: "nested";
        readonly deprecated: false;
        readonly fields: {
            readonly uuid: {
                readonly id: 1;
                readonly type: "uint64";
                readonly repeated: true;
                readonly deprecated: false;
            };
            readonly handle: {
                readonly id: 2;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly characteristics: {
                readonly id: 3;
                readonly type: "BluetoothGATTCharacteristic";
                readonly repeated: true;
                readonly deprecated: false;
            };
            readonly short_uuid: {
                readonly id: 4;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly BluetoothGATTGetServicesResponse: {
        readonly id: 71;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly address: {
                readonly id: 1;
                readonly type: "uint64";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly services: {
                readonly id: 2;
                readonly type: "BluetoothGATTService";
                readonly repeated: true;
                readonly deprecated: false;
            };
        };
    };
    readonly BluetoothGATTGetServicesDoneResponse: {
        readonly id: 72;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly address: {
                readonly id: 1;
                readonly type: "uint64";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly BluetoothGATTReadRequest: {
        readonly id: 73;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly address: {
                readonly id: 1;
                readonly type: "uint64";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly handle: {
                readonly id: 2;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly BluetoothGATTReadResponse: {
        readonly id: 74;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly address: {
                readonly id: 1;
                readonly type: "uint64";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly handle: {
                readonly id: 2;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly data: {
                readonly id: 3;
                readonly type: "bytes";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly BluetoothGATTWriteRequest: {
        readonly id: 75;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly address: {
                readonly id: 1;
                readonly type: "uint64";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly handle: {
                readonly id: 2;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly response: {
                readonly id: 3;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly data: {
                readonly id: 4;
                readonly type: "bytes";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly BluetoothGATTReadDescriptorRequest: {
        readonly id: 76;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly address: {
                readonly id: 1;
                readonly type: "uint64";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly handle: {
                readonly id: 2;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly BluetoothGATTWriteDescriptorRequest: {
        readonly id: 77;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly address: {
                readonly id: 1;
                readonly type: "uint64";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly handle: {
                readonly id: 2;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly data: {
                readonly id: 3;
                readonly type: "bytes";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly BluetoothGATTNotifyRequest: {
        readonly id: 78;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly address: {
                readonly id: 1;
                readonly type: "uint64";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly handle: {
                readonly id: 2;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly enable: {
                readonly id: 3;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly BluetoothGATTNotifyDataResponse: {
        readonly id: 79;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly address: {
                readonly id: 1;
                readonly type: "uint64";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly handle: {
                readonly id: 2;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly data: {
                readonly id: 3;
                readonly type: "bytes";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly SubscribeBluetoothConnectionsFreeRequest: {
        readonly id: 80;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {};
    };
    readonly BluetoothConnectionsFreeResponse: {
        readonly id: 81;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly free: {
                readonly id: 1;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly limit: {
                readonly id: 2;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly allocated: {
                readonly id: 3;
                readonly type: "uint64";
                readonly repeated: true;
                readonly deprecated: false;
            };
        };
    };
    readonly BluetoothGATTErrorResponse: {
        readonly id: 82;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly address: {
                readonly id: 1;
                readonly type: "uint64";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly handle: {
                readonly id: 2;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly error: {
                readonly id: 3;
                readonly type: "int32";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly BluetoothGATTWriteResponse: {
        readonly id: 83;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly address: {
                readonly id: 1;
                readonly type: "uint64";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly handle: {
                readonly id: 2;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly BluetoothGATTNotifyResponse: {
        readonly id: 84;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly address: {
                readonly id: 1;
                readonly type: "uint64";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly handle: {
                readonly id: 2;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly BluetoothDevicePairingResponse: {
        readonly id: 85;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly address: {
                readonly id: 1;
                readonly type: "uint64";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly paired: {
                readonly id: 2;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly error: {
                readonly id: 3;
                readonly type: "int32";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly BluetoothDeviceUnpairingResponse: {
        readonly id: 86;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly address: {
                readonly id: 1;
                readonly type: "uint64";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly success: {
                readonly id: 2;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly error: {
                readonly id: 3;
                readonly type: "int32";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly UnsubscribeBluetoothLEAdvertisementsRequest: {
        readonly id: 87;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {};
    };
    readonly BluetoothDeviceClearCacheResponse: {
        readonly id: 88;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly address: {
                readonly id: 1;
                readonly type: "uint64";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly success: {
                readonly id: 2;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly error: {
                readonly id: 3;
                readonly type: "int32";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly BluetoothScannerStateResponse: {
        readonly id: 126;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly state: {
                readonly id: 1;
                readonly type: "BluetoothScannerState";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly mode: {
                readonly id: 2;
                readonly type: "BluetoothScannerMode";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly configured_mode: {
                readonly id: 3;
                readonly type: "BluetoothScannerMode";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly BluetoothScannerSetModeRequest: {
        readonly id: 127;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly mode: {
                readonly id: 1;
                readonly type: "BluetoothScannerMode";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly SubscribeVoiceAssistantRequest: {
        readonly id: 89;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly subscribe: {
                readonly id: 1;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly flags: {
                readonly id: 2;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly VoiceAssistantAudioSettings: {
        readonly direction: "nested";
        readonly deprecated: false;
        readonly fields: {
            readonly noise_suppression_level: {
                readonly id: 1;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly auto_gain: {
                readonly id: 2;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly volume_multiplier: {
                readonly id: 3;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly VoiceAssistantRequest: {
        readonly id: 90;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly start: {
                readonly id: 1;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly conversation_id: {
                readonly id: 2;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly flags: {
                readonly id: 3;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly audio_settings: {
                readonly id: 4;
                readonly type: "VoiceAssistantAudioSettings";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly wake_word_phrase: {
                readonly id: 5;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly VoiceAssistantResponse: {
        readonly id: 91;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly port: {
                readonly id: 1;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly error: {
                readonly id: 2;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly VoiceAssistantEventData: {
        readonly direction: "nested";
        readonly deprecated: false;
        readonly fields: {
            readonly name: {
                readonly id: 1;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly value: {
                readonly id: 2;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly VoiceAssistantEventResponse: {
        readonly id: 92;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly event_type: {
                readonly id: 1;
                readonly type: "VoiceAssistantEvent";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly data: {
                readonly id: 2;
                readonly type: "VoiceAssistantEventData";
                readonly repeated: true;
                readonly deprecated: false;
            };
        };
    };
    readonly VoiceAssistantAudio: {
        readonly id: 106;
        readonly direction: "both";
        readonly deprecated: false;
        readonly fields: {
            readonly data: {
                readonly id: 1;
                readonly type: "bytes";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly end: {
                readonly id: 2;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly data2: {
                readonly id: 3;
                readonly type: "bytes";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly VoiceAssistantTimerEventResponse: {
        readonly id: 115;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly event_type: {
                readonly id: 1;
                readonly type: "VoiceAssistantTimerEvent";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly timer_id: {
                readonly id: 2;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly name: {
                readonly id: 3;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly total_seconds: {
                readonly id: 4;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly seconds_left: {
                readonly id: 5;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly is_active: {
                readonly id: 6;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly VoiceAssistantAnnounceRequest: {
        readonly id: 119;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly media_id: {
                readonly id: 1;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly text: {
                readonly id: 2;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly preannounce_media_id: {
                readonly id: 3;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly start_conversation: {
                readonly id: 4;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly VoiceAssistantAnnounceFinished: {
        readonly id: 120;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly success: {
                readonly id: 1;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly VoiceAssistantWakeWord: {
        readonly direction: "nested";
        readonly deprecated: false;
        readonly fields: {
            readonly id: {
                readonly id: 1;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly wake_word: {
                readonly id: 2;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly trained_languages: {
                readonly id: 3;
                readonly type: "string";
                readonly repeated: true;
                readonly deprecated: false;
            };
        };
    };
    readonly VoiceAssistantExternalWakeWord: {
        readonly direction: "nested";
        readonly deprecated: false;
        readonly fields: {
            readonly id: {
                readonly id: 1;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly wake_word: {
                readonly id: 2;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly trained_languages: {
                readonly id: 3;
                readonly type: "string";
                readonly repeated: true;
                readonly deprecated: false;
            };
            readonly model_type: {
                readonly id: 4;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly model_size: {
                readonly id: 5;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly model_hash: {
                readonly id: 6;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly url: {
                readonly id: 7;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly VoiceAssistantConfigurationRequest: {
        readonly id: 121;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly external_wake_words: {
                readonly id: 1;
                readonly type: "VoiceAssistantExternalWakeWord";
                readonly repeated: true;
                readonly deprecated: false;
            };
        };
    };
    readonly VoiceAssistantConfigurationResponse: {
        readonly id: 122;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly available_wake_words: {
                readonly id: 1;
                readonly type: "VoiceAssistantWakeWord";
                readonly repeated: true;
                readonly deprecated: false;
            };
            readonly active_wake_words: {
                readonly id: 2;
                readonly type: "string";
                readonly repeated: true;
                readonly deprecated: false;
            };
            readonly max_active_wake_words: {
                readonly id: 3;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly VoiceAssistantSetConfiguration: {
        readonly id: 123;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly active_wake_words: {
                readonly id: 1;
                readonly type: "string";
                readonly repeated: true;
                readonly deprecated: false;
            };
        };
    };
    readonly ListEntitiesAlarmControlPanelResponse: {
        readonly id: 94;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly object_id: {
                readonly id: 1;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly key: {
                readonly id: 2;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly name: {
                readonly id: 3;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly icon: {
                readonly id: 5;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 63;
                readonly feature: "USE_ENTITY_ICON";
            };
            readonly disabled_by_default: {
                readonly id: 6;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly entity_category: {
                readonly id: 7;
                readonly type: "EntityCategory";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly supported_features: {
                readonly id: 8;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly requires_code: {
                readonly id: 9;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly requires_code_to_arm: {
                readonly id: 10;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 11;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly AlarmControlPanelStateResponse: {
        readonly id: 95;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly key: {
                readonly id: 1;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly state: {
                readonly id: 2;
                readonly type: "AlarmControlPanelState";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 3;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly AlarmControlPanelCommandRequest: {
        readonly id: 96;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly key: {
                readonly id: 1;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly command: {
                readonly id: 2;
                readonly type: "AlarmControlPanelStateCommand";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly code: {
                readonly id: 3;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 4;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly ListEntitiesTextResponse: {
        readonly id: 97;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly object_id: {
                readonly id: 1;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly key: {
                readonly id: 2;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly name: {
                readonly id: 3;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly icon: {
                readonly id: 5;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 63;
                readonly feature: "USE_ENTITY_ICON";
            };
            readonly disabled_by_default: {
                readonly id: 6;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly entity_category: {
                readonly id: 7;
                readonly type: "EntityCategory";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly min_length: {
                readonly id: 8;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly max_length: {
                readonly id: 9;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly pattern: {
                readonly id: 10;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly mode: {
                readonly id: 11;
                readonly type: "TextMode";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 12;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly TextStateResponse: {
        readonly id: 98;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly key: {
                readonly id: 1;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly state: {
                readonly id: 2;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly missing_state: {
                readonly id: 3;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 4;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly TextCommandRequest: {
        readonly id: 99;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly key: {
                readonly id: 1;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly state: {
                readonly id: 2;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 3;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly ListEntitiesDateResponse: {
        readonly id: 100;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly object_id: {
                readonly id: 1;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly key: {
                readonly id: 2;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly name: {
                readonly id: 3;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly icon: {
                readonly id: 5;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 63;
                readonly feature: "USE_ENTITY_ICON";
            };
            readonly disabled_by_default: {
                readonly id: 6;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly entity_category: {
                readonly id: 7;
                readonly type: "EntityCategory";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 8;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly DateStateResponse: {
        readonly id: 101;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly key: {
                readonly id: 1;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly missing_state: {
                readonly id: 2;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly year: {
                readonly id: 3;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly month: {
                readonly id: 4;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly day: {
                readonly id: 5;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 6;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly DateCommandRequest: {
        readonly id: 102;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly key: {
                readonly id: 1;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly year: {
                readonly id: 2;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly month: {
                readonly id: 3;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly day: {
                readonly id: 4;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 5;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly ListEntitiesTimeResponse: {
        readonly id: 103;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly object_id: {
                readonly id: 1;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly key: {
                readonly id: 2;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly name: {
                readonly id: 3;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly icon: {
                readonly id: 5;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 63;
                readonly feature: "USE_ENTITY_ICON";
            };
            readonly disabled_by_default: {
                readonly id: 6;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly entity_category: {
                readonly id: 7;
                readonly type: "EntityCategory";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 8;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly TimeStateResponse: {
        readonly id: 104;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly key: {
                readonly id: 1;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly missing_state: {
                readonly id: 2;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly hour: {
                readonly id: 3;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly minute: {
                readonly id: 4;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly second: {
                readonly id: 5;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 6;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly TimeCommandRequest: {
        readonly id: 105;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly key: {
                readonly id: 1;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly hour: {
                readonly id: 2;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly minute: {
                readonly id: 3;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly second: {
                readonly id: 4;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 5;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly ListEntitiesEventResponse: {
        readonly id: 107;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly object_id: {
                readonly id: 1;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly key: {
                readonly id: 2;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly name: {
                readonly id: 3;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly icon: {
                readonly id: 5;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 63;
                readonly feature: "USE_ENTITY_ICON";
            };
            readonly disabled_by_default: {
                readonly id: 6;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly entity_category: {
                readonly id: 7;
                readonly type: "EntityCategory";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_class: {
                readonly id: 8;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 47;
            };
            readonly event_types: {
                readonly id: 9;
                readonly type: "string";
                readonly repeated: true;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 10;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly EventResponse: {
        readonly id: 108;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly key: {
                readonly id: 1;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly event_type: {
                readonly id: 2;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 3;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly ListEntitiesValveResponse: {
        readonly id: 109;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly object_id: {
                readonly id: 1;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly key: {
                readonly id: 2;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly name: {
                readonly id: 3;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly icon: {
                readonly id: 5;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 63;
                readonly feature: "USE_ENTITY_ICON";
            };
            readonly disabled_by_default: {
                readonly id: 6;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly entity_category: {
                readonly id: 7;
                readonly type: "EntityCategory";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_class: {
                readonly id: 8;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 47;
            };
            readonly assumed_state: {
                readonly id: 9;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly supports_position: {
                readonly id: 10;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly supports_stop: {
                readonly id: 11;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 12;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly ValveStateResponse: {
        readonly id: 110;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly key: {
                readonly id: 1;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly position: {
                readonly id: 2;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly current_operation: {
                readonly id: 3;
                readonly type: "ValveOperation";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 4;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly ValveCommandRequest: {
        readonly id: 111;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly key: {
                readonly id: 1;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly has_position: {
                readonly id: 2;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly position: {
                readonly id: 3;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly stop: {
                readonly id: 4;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 5;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly ListEntitiesDateTimeResponse: {
        readonly id: 112;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly object_id: {
                readonly id: 1;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly key: {
                readonly id: 2;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly name: {
                readonly id: 3;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly icon: {
                readonly id: 5;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 63;
                readonly feature: "USE_ENTITY_ICON";
            };
            readonly disabled_by_default: {
                readonly id: 6;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly entity_category: {
                readonly id: 7;
                readonly type: "EntityCategory";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 8;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly DateTimeStateResponse: {
        readonly id: 113;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly key: {
                readonly id: 1;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly missing_state: {
                readonly id: 2;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly epoch_seconds: {
                readonly id: 3;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 4;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly DateTimeCommandRequest: {
        readonly id: 114;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly key: {
                readonly id: 1;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly epoch_seconds: {
                readonly id: 2;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 3;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly ListEntitiesUpdateResponse: {
        readonly id: 116;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly object_id: {
                readonly id: 1;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly key: {
                readonly id: 2;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly name: {
                readonly id: 3;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly icon: {
                readonly id: 5;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 63;
                readonly feature: "USE_ENTITY_ICON";
            };
            readonly disabled_by_default: {
                readonly id: 6;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly entity_category: {
                readonly id: 7;
                readonly type: "EntityCategory";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_class: {
                readonly id: 8;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 47;
            };
            readonly device_id: {
                readonly id: 9;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly UpdateStateResponse: {
        readonly id: 117;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly key: {
                readonly id: 1;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly missing_state: {
                readonly id: 2;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly in_progress: {
                readonly id: 3;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly has_progress: {
                readonly id: 4;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly progress: {
                readonly id: 5;
                readonly type: "float";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly current_version: {
                readonly id: 6;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly latest_version: {
                readonly id: 7;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly title: {
                readonly id: 8;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly release_summary: {
                readonly id: 9;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly release_url: {
                readonly id: 10;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 11;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly UpdateCommandRequest: {
        readonly id: 118;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly key: {
                readonly id: 1;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly command: {
                readonly id: 2;
                readonly type: "UpdateCommand";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 3;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
        };
    };
    readonly ZWaveProxyFrame: {
        readonly id: 128;
        readonly direction: "both";
        readonly deprecated: false;
        readonly fields: {
            readonly data: {
                readonly id: 1;
                readonly type: "bytes";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly ZWaveProxyRequest: {
        readonly id: 129;
        readonly direction: "both";
        readonly deprecated: false;
        readonly fields: {
            readonly type: {
                readonly id: 1;
                readonly type: "ZWaveProxyRequestType";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly data: {
                readonly id: 2;
                readonly type: "bytes";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly ZWaveProxyRequestResponse: {
        readonly id: 151;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly type: {
                readonly id: 1;
                readonly type: "ZWaveProxyRequestType";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly status: {
                readonly id: 2;
                readonly type: "ZWaveProxyStatus";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly ListEntitiesInfraredResponse: {
        readonly id: 135;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly object_id: {
                readonly id: 1;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly key: {
                readonly id: 2;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly name: {
                readonly id: 3;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly icon: {
                readonly id: 4;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 63;
                readonly feature: "USE_ENTITY_ICON";
            };
            readonly disabled_by_default: {
                readonly id: 5;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly entity_category: {
                readonly id: 6;
                readonly type: "EntityCategory";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 7;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
            readonly capabilities: {
                readonly id: 8;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly receiver_frequency: {
                readonly id: 9;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly InfraredRFTransmitRawTimingsRequest: {
        readonly id: 136;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly device_id: {
                readonly id: 1;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
            readonly key: {
                readonly id: 2;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly carrier_frequency: {
                readonly id: 3;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly repeat_count: {
                readonly id: 4;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly timings: {
                readonly id: 5;
                readonly type: "sint32";
                readonly repeated: true;
                readonly deprecated: false;
            };
            readonly modulation: {
                readonly id: 6;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly InfraredRFReceiveEvent: {
        readonly id: 137;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly device_id: {
                readonly id: 1;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
            readonly key: {
                readonly id: 2;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly timings: {
                readonly id: 3;
                readonly type: "sint32";
                readonly repeated: true;
                readonly deprecated: false;
            };
        };
    };
    readonly InfraredRFTransmitCompleteResponse: {
        readonly id: 153;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly device_id: {
                readonly id: 1;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
            readonly key: {
                readonly id: 2;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly success: {
                readonly id: 3;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly ListEntitiesRadioFrequencyResponse: {
        readonly id: 148;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly object_id: {
                readonly id: 1;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly key: {
                readonly id: 2;
                readonly type: "fixed32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly name: {
                readonly id: 3;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 120;
            };
            readonly icon: {
                readonly id: 4;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 63;
                readonly feature: "USE_ENTITY_ICON";
            };
            readonly disabled_by_default: {
                readonly id: 5;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly entity_category: {
                readonly id: 6;
                readonly type: "EntityCategory";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly device_id: {
                readonly id: 7;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
                readonly feature: "USE_DEVICES";
            };
            readonly capabilities: {
                readonly id: 8;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly frequency_min: {
                readonly id: 9;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly frequency_max: {
                readonly id: 10;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly supported_modulations: {
                readonly id: 11;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly SerialProxyConfigureRequest: {
        readonly id: 138;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly instance: {
                readonly id: 1;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly baudrate: {
                readonly id: 2;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly flow_control: {
                readonly id: 3;
                readonly type: "bool";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly parity: {
                readonly id: 4;
                readonly type: "SerialProxyParity";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly stop_bits: {
                readonly id: 5;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly data_size: {
                readonly id: 6;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly SerialProxyDataReceived: {
        readonly id: 139;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly instance: {
                readonly id: 1;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly data: {
                readonly id: 2;
                readonly type: "bytes";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly SerialProxyWriteRequest: {
        readonly id: 140;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly instance: {
                readonly id: 1;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly data: {
                readonly id: 2;
                readonly type: "bytes";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly SerialProxySetModemPinsRequest: {
        readonly id: 141;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly instance: {
                readonly id: 1;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly line_states: {
                readonly id: 2;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly SerialProxyGetModemPinsRequest: {
        readonly id: 142;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly instance: {
                readonly id: 1;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly SerialProxyGetModemPinsResponse: {
        readonly id: 143;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly instance: {
                readonly id: 1;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly line_states: {
                readonly id: 2;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly status: {
                readonly id: 3;
                readonly type: "SerialProxyStatus";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly SerialProxyRequest: {
        readonly id: 144;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly instance: {
                readonly id: 1;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly type: {
                readonly id: 2;
                readonly type: "SerialProxyRequestType";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly SerialProxyRequestResponse: {
        readonly id: 147;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly instance: {
                readonly id: 1;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly type: {
                readonly id: 2;
                readonly type: "SerialProxyRequestType";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly status: {
                readonly id: 3;
                readonly type: "SerialProxyStatus";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly error_message: {
                readonly id: 4;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly SerialProxySetModeRequest: {
        readonly id: 152;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly instance: {
                readonly id: 1;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly mode: {
                readonly id: 2;
                readonly type: "SerialProxyMode";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly SubscribeSerialProxyIdentityRequest: {
        readonly id: 154;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {};
    };
    readonly UsbDeviceDescriptor: {
        readonly direction: "nested";
        readonly deprecated: false;
        readonly fields: {
            readonly vendor_id: {
                readonly id: 1;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly product_id: {
                readonly id: 2;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly bcd_device: {
                readonly id: 3;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly interface_number: {
                readonly id: 4;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly interface_class: {
                readonly id: 5;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly port_number: {
                readonly id: 6;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly SerialProxyIdentity: {
        readonly id: 155;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly instance: {
                readonly id: 1;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly source: {
                readonly id: 2;
                readonly type: "SerialProxyIdentitySource";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly flags: {
                readonly id: 3;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly manufacturer: {
                readonly id: 4;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly product: {
                readonly id: 5;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly serial_number: {
                readonly id: 6;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly usb: {
                readonly id: 7;
                readonly type: "UsbDeviceDescriptor";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly BluetoothSetConnectionParamsRequest: {
        readonly id: 145;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {
            readonly address: {
                readonly id: 1;
                readonly type: "uint64";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly min_interval: {
                readonly id: 2;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly max_interval: {
                readonly id: 3;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly latency: {
                readonly id: 4;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly timeout: {
                readonly id: 5;
                readonly type: "uint32";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly BluetoothSetConnectionParamsResponse: {
        readonly id: 146;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly address: {
                readonly id: 1;
                readonly type: "uint64";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly error: {
                readonly id: 2;
                readonly type: "int32";
                readonly repeated: false;
                readonly deprecated: false;
            };
        };
    };
    readonly SendspinPairingTokenRequest: {
        readonly id: 159;
        readonly direction: "client";
        readonly deprecated: false;
        readonly fields: {};
    };
    readonly SendspinPairingTokenResponse: {
        readonly id: 160;
        readonly direction: "server";
        readonly deprecated: false;
        readonly fields: {
            readonly status: {
                readonly id: 1;
                readonly type: "SendspinPairingTokenStatus";
                readonly repeated: false;
                readonly deprecated: false;
            };
            readonly token: {
                readonly id: 2;
                readonly type: "string";
                readonly repeated: false;
                readonly deprecated: false;
                readonly maxLength: 127;
            };
        };
    };
};
