// Generated from pinned ESPHome2026.10.1 api.proto wire facts. Do not edit;use scripts/generate-esphome-native-schema.mjs.
export const esphomeNativeSchemaSourceHash="9446ada70c0d88fc43355931666d9eeb19d447759158c22e85f6f5ba28b416d5";
export const esphomeNativeEnums={
  "DisconnectReason": {
    "DISCONNECT_REASON_UNSPECIFIED": 0,
    "DISCONNECT_REASON_PROVISIONING_CLOSED": 1
  },
  "SerialProxyPortType": {
    "SERIAL_PROXY_PORT_TYPE_TTL": 0,
    "SERIAL_PROXY_PORT_TYPE_RS232": 1,
    "SERIAL_PROXY_PORT_TYPE_RS485": 2,
    "SERIAL_PROXY_PORT_TYPE_USB_SERIAL": 3
  },
  "EntityCategory": {
    "ENTITY_CATEGORY_NONE": 0,
    "ENTITY_CATEGORY_CONFIG": 1,
    "ENTITY_CATEGORY_DIAGNOSTIC": 2
  },
  "LegacyCoverState": {
    "LEGACY_COVER_STATE_OPEN": 0,
    "LEGACY_COVER_STATE_CLOSED": 1
  },
  "CoverOperation": {
    "COVER_OPERATION_IDLE": 0,
    "COVER_OPERATION_IS_OPENING": 1,
    "COVER_OPERATION_IS_CLOSING": 2
  },
  "LegacyCoverCommand": {
    "LEGACY_COVER_COMMAND_OPEN": 0,
    "LEGACY_COVER_COMMAND_CLOSE": 1,
    "LEGACY_COVER_COMMAND_STOP": 2
  },
  "FanSpeed": {
    "FAN_SPEED_LOW": 0,
    "FAN_SPEED_MEDIUM": 1,
    "FAN_SPEED_HIGH": 2
  },
  "FanDirection": {
    "FAN_DIRECTION_FORWARD": 0,
    "FAN_DIRECTION_REVERSE": 1
  },
  "ColorMode": {
    "COLOR_MODE_UNKNOWN": 0,
    "COLOR_MODE_ON_OFF": 1,
    "COLOR_MODE_LEGACY_BRIGHTNESS": 2,
    "COLOR_MODE_BRIGHTNESS": 3,
    "COLOR_MODE_WHITE": 7,
    "COLOR_MODE_COLOR_TEMPERATURE": 11,
    "COLOR_MODE_COLD_WARM_WHITE": 19,
    "COLOR_MODE_RGB": 35,
    "COLOR_MODE_RGB_WHITE": 39,
    "COLOR_MODE_RGB_COLOR_TEMPERATURE": 47,
    "COLOR_MODE_RGB_COLD_WARM_WHITE": 51
  },
  "SensorStateClass": {
    "STATE_CLASS_NONE": 0,
    "STATE_CLASS_MEASUREMENT": 1,
    "STATE_CLASS_TOTAL_INCREASING": 2,
    "STATE_CLASS_TOTAL": 3,
    "STATE_CLASS_MEASUREMENT_ANGLE": 4
  },
  "SensorLastResetType": {
    "LAST_RESET_NONE": 0,
    "LAST_RESET_NEVER": 1,
    "LAST_RESET_AUTO": 2
  },
  "LogLevel": {
    "LOG_LEVEL_NONE": 0,
    "LOG_LEVEL_ERROR": 1,
    "LOG_LEVEL_WARN": 2,
    "LOG_LEVEL_INFO": 3,
    "LOG_LEVEL_CONFIG": 4,
    "LOG_LEVEL_DEBUG": 5,
    "LOG_LEVEL_VERBOSE": 6,
    "LOG_LEVEL_VERY_VERBOSE": 7
  },
  "DSTRuleType": {
    "DST_RULE_TYPE_NONE": 0,
    "DST_RULE_TYPE_MONTH_WEEK_DAY": 1,
    "DST_RULE_TYPE_JULIAN_NO_LEAP": 2,
    "DST_RULE_TYPE_DAY_OF_YEAR": 3
  },
  "ServiceArgType": {
    "SERVICE_ARG_TYPE_BOOL": 0,
    "SERVICE_ARG_TYPE_INT": 1,
    "SERVICE_ARG_TYPE_FLOAT": 2,
    "SERVICE_ARG_TYPE_STRING": 3,
    "SERVICE_ARG_TYPE_BOOL_ARRAY": 4,
    "SERVICE_ARG_TYPE_INT_ARRAY": 5,
    "SERVICE_ARG_TYPE_FLOAT_ARRAY": 6,
    "SERVICE_ARG_TYPE_STRING_ARRAY": 7
  },
  "SupportsResponseType": {
    "SUPPORTS_RESPONSE_NONE": 0,
    "SUPPORTS_RESPONSE_OPTIONAL": 1,
    "SUPPORTS_RESPONSE_ONLY": 2,
    "SUPPORTS_RESPONSE_STATUS": 100
  },
  "TemperatureUnit": {
    "TEMPERATURE_UNIT_CELSIUS": 0,
    "TEMPERATURE_UNIT_FAHRENHEIT": 1,
    "TEMPERATURE_UNIT_KELVIN": 2
  },
  "ClimateMode": {
    "CLIMATE_MODE_OFF": 0,
    "CLIMATE_MODE_HEAT_COOL": 1,
    "CLIMATE_MODE_COOL": 2,
    "CLIMATE_MODE_HEAT": 3,
    "CLIMATE_MODE_FAN_ONLY": 4,
    "CLIMATE_MODE_DRY": 5,
    "CLIMATE_MODE_AUTO": 6
  },
  "ClimateFanMode": {
    "CLIMATE_FAN_ON": 0,
    "CLIMATE_FAN_OFF": 1,
    "CLIMATE_FAN_AUTO": 2,
    "CLIMATE_FAN_LOW": 3,
    "CLIMATE_FAN_MEDIUM": 4,
    "CLIMATE_FAN_HIGH": 5,
    "CLIMATE_FAN_MIDDLE": 6,
    "CLIMATE_FAN_FOCUS": 7,
    "CLIMATE_FAN_DIFFUSE": 8,
    "CLIMATE_FAN_QUIET": 9
  },
  "ClimateSwingMode": {
    "CLIMATE_SWING_OFF": 0,
    "CLIMATE_SWING_BOTH": 1,
    "CLIMATE_SWING_VERTICAL": 2,
    "CLIMATE_SWING_HORIZONTAL": 3
  },
  "ClimateAction": {
    "CLIMATE_ACTION_OFF": 0,
    "CLIMATE_ACTION_COOLING": 2,
    "CLIMATE_ACTION_HEATING": 3,
    "CLIMATE_ACTION_IDLE": 4,
    "CLIMATE_ACTION_DRYING": 5,
    "CLIMATE_ACTION_FAN": 6,
    "CLIMATE_ACTION_DEFROSTING": 7
  },
  "ClimatePreset": {
    "CLIMATE_PRESET_NONE": 0,
    "CLIMATE_PRESET_HOME": 1,
    "CLIMATE_PRESET_AWAY": 2,
    "CLIMATE_PRESET_BOOST": 3,
    "CLIMATE_PRESET_COMFORT": 4,
    "CLIMATE_PRESET_ECO": 5,
    "CLIMATE_PRESET_SLEEP": 6,
    "CLIMATE_PRESET_ACTIVITY": 7
  },
  "WaterHeaterMode": {
    "WATER_HEATER_MODE_OFF": 0,
    "WATER_HEATER_MODE_ECO": 1,
    "WATER_HEATER_MODE_ELECTRIC": 2,
    "WATER_HEATER_MODE_PERFORMANCE": 3,
    "WATER_HEATER_MODE_HIGH_DEMAND": 4,
    "WATER_HEATER_MODE_HEAT_PUMP": 5,
    "WATER_HEATER_MODE_GAS": 6
  },
  "WaterHeaterCommandHasField": {
    "WATER_HEATER_COMMAND_HAS_NONE": 0,
    "WATER_HEATER_COMMAND_HAS_MODE": 1,
    "WATER_HEATER_COMMAND_HAS_TARGET_TEMPERATURE": 2,
    "WATER_HEATER_COMMAND_HAS_STATE": 4,
    "WATER_HEATER_COMMAND_HAS_TARGET_TEMPERATURE_LOW": 8,
    "WATER_HEATER_COMMAND_HAS_TARGET_TEMPERATURE_HIGH": 16,
    "WATER_HEATER_COMMAND_HAS_ON_STATE": 32,
    "WATER_HEATER_COMMAND_HAS_AWAY_STATE": 64
  },
  "NumberMode": {
    "NUMBER_MODE_AUTO": 0,
    "NUMBER_MODE_BOX": 1,
    "NUMBER_MODE_SLIDER": 2
  },
  "LockState": {
    "LOCK_STATE_NONE": 0,
    "LOCK_STATE_LOCKED": 1,
    "LOCK_STATE_UNLOCKED": 2,
    "LOCK_STATE_JAMMED": 3,
    "LOCK_STATE_LOCKING": 4,
    "LOCK_STATE_UNLOCKING": 5,
    "LOCK_STATE_OPENING": 6,
    "LOCK_STATE_OPEN": 7
  },
  "LockCommand": {
    "LOCK_UNLOCK": 0,
    "LOCK_LOCK": 1,
    "LOCK_OPEN": 2
  },
  "MediaPlayerState": {
    "MEDIA_PLAYER_STATE_NONE": 0,
    "MEDIA_PLAYER_STATE_IDLE": 1,
    "MEDIA_PLAYER_STATE_PLAYING": 2,
    "MEDIA_PLAYER_STATE_PAUSED": 3,
    "MEDIA_PLAYER_STATE_ANNOUNCING": 4,
    "MEDIA_PLAYER_STATE_OFF": 5,
    "MEDIA_PLAYER_STATE_ON": 6
  },
  "MediaPlayerCommand": {
    "MEDIA_PLAYER_COMMAND_PLAY": 0,
    "MEDIA_PLAYER_COMMAND_PAUSE": 1,
    "MEDIA_PLAYER_COMMAND_STOP": 2,
    "MEDIA_PLAYER_COMMAND_MUTE": 3,
    "MEDIA_PLAYER_COMMAND_UNMUTE": 4,
    "MEDIA_PLAYER_COMMAND_TOGGLE": 5,
    "MEDIA_PLAYER_COMMAND_VOLUME_UP": 6,
    "MEDIA_PLAYER_COMMAND_VOLUME_DOWN": 7,
    "MEDIA_PLAYER_COMMAND_ENQUEUE": 8,
    "MEDIA_PLAYER_COMMAND_REPEAT_ONE": 9,
    "MEDIA_PLAYER_COMMAND_REPEAT_OFF": 10,
    "MEDIA_PLAYER_COMMAND_CLEAR_PLAYLIST": 11,
    "MEDIA_PLAYER_COMMAND_TURN_ON": 12,
    "MEDIA_PLAYER_COMMAND_TURN_OFF": 13
  },
  "MediaPlayerFormatPurpose": {
    "MEDIA_PLAYER_FORMAT_PURPOSE_DEFAULT": 0,
    "MEDIA_PLAYER_FORMAT_PURPOSE_ANNOUNCEMENT": 1
  },
  "BluetoothDeviceRequestType": {
    "BLUETOOTH_DEVICE_REQUEST_TYPE_CONNECT": 0,
    "BLUETOOTH_DEVICE_REQUEST_TYPE_DISCONNECT": 1,
    "BLUETOOTH_DEVICE_REQUEST_TYPE_PAIR": 2,
    "BLUETOOTH_DEVICE_REQUEST_TYPE_UNPAIR": 3,
    "BLUETOOTH_DEVICE_REQUEST_TYPE_CONNECT_V3_WITH_CACHE": 4,
    "BLUETOOTH_DEVICE_REQUEST_TYPE_CONNECT_V3_WITHOUT_CACHE": 5,
    "BLUETOOTH_DEVICE_REQUEST_TYPE_CLEAR_CACHE": 6
  },
  "BluetoothScannerState": {
    "BLUETOOTH_SCANNER_STATE_IDLE": 0,
    "BLUETOOTH_SCANNER_STATE_STARTING": 1,
    "BLUETOOTH_SCANNER_STATE_RUNNING": 2,
    "BLUETOOTH_SCANNER_STATE_FAILED": 3,
    "BLUETOOTH_SCANNER_STATE_STOPPING": 4,
    "BLUETOOTH_SCANNER_STATE_STOPPED": 5
  },
  "BluetoothScannerMode": {
    "BLUETOOTH_SCANNER_MODE_PASSIVE": 0,
    "BLUETOOTH_SCANNER_MODE_ACTIVE": 1
  },
  "VoiceAssistantSubscribeFlag": {
    "VOICE_ASSISTANT_SUBSCRIBE_NONE": 0,
    "VOICE_ASSISTANT_SUBSCRIBE_API_AUDIO": 1
  },
  "VoiceAssistantRequestFlag": {
    "VOICE_ASSISTANT_REQUEST_NONE": 0,
    "VOICE_ASSISTANT_REQUEST_USE_VAD": 1,
    "VOICE_ASSISTANT_REQUEST_USE_WAKE_WORD": 2
  },
  "VoiceAssistantEvent": {
    "VOICE_ASSISTANT_ERROR": 0,
    "VOICE_ASSISTANT_RUN_START": 1,
    "VOICE_ASSISTANT_RUN_END": 2,
    "VOICE_ASSISTANT_STT_START": 3,
    "VOICE_ASSISTANT_STT_END": 4,
    "VOICE_ASSISTANT_INTENT_START": 5,
    "VOICE_ASSISTANT_INTENT_END": 6,
    "VOICE_ASSISTANT_TTS_START": 7,
    "VOICE_ASSISTANT_TTS_END": 8,
    "VOICE_ASSISTANT_WAKE_WORD_START": 9,
    "VOICE_ASSISTANT_WAKE_WORD_END": 10,
    "VOICE_ASSISTANT_STT_VAD_START": 11,
    "VOICE_ASSISTANT_STT_VAD_END": 12,
    "VOICE_ASSISTANT_TTS_STREAM_START": 98,
    "VOICE_ASSISTANT_TTS_STREAM_END": 99,
    "VOICE_ASSISTANT_INTENT_PROGRESS": 100
  },
  "VoiceAssistantTimerEvent": {
    "VOICE_ASSISTANT_TIMER_STARTED": 0,
    "VOICE_ASSISTANT_TIMER_UPDATED": 1,
    "VOICE_ASSISTANT_TIMER_CANCELLED": 2,
    "VOICE_ASSISTANT_TIMER_FINISHED": 3
  },
  "AlarmControlPanelState": {
    "ALARM_STATE_DISARMED": 0,
    "ALARM_STATE_ARMED_HOME": 1,
    "ALARM_STATE_ARMED_AWAY": 2,
    "ALARM_STATE_ARMED_NIGHT": 3,
    "ALARM_STATE_ARMED_VACATION": 4,
    "ALARM_STATE_ARMED_CUSTOM_BYPASS": 5,
    "ALARM_STATE_PENDING": 6,
    "ALARM_STATE_ARMING": 7,
    "ALARM_STATE_DISARMING": 8,
    "ALARM_STATE_TRIGGERED": 9
  },
  "AlarmControlPanelStateCommand": {
    "ALARM_CONTROL_PANEL_DISARM": 0,
    "ALARM_CONTROL_PANEL_ARM_AWAY": 1,
    "ALARM_CONTROL_PANEL_ARM_HOME": 2,
    "ALARM_CONTROL_PANEL_ARM_NIGHT": 3,
    "ALARM_CONTROL_PANEL_ARM_VACATION": 4,
    "ALARM_CONTROL_PANEL_ARM_CUSTOM_BYPASS": 5,
    "ALARM_CONTROL_PANEL_TRIGGER": 6
  },
  "TextMode": {
    "TEXT_MODE_TEXT": 0,
    "TEXT_MODE_PASSWORD": 1
  },
  "ValveOperation": {
    "VALVE_OPERATION_IDLE": 0,
    "VALVE_OPERATION_IS_OPENING": 1,
    "VALVE_OPERATION_IS_CLOSING": 2
  },
  "UpdateCommand": {
    "UPDATE_COMMAND_NONE": 0,
    "UPDATE_COMMAND_UPDATE": 1,
    "UPDATE_COMMAND_CHECK": 2
  },
  "ZWaveProxyRequestType": {
    "ZWAVE_PROXY_REQUEST_TYPE_SUBSCRIBE": 0,
    "ZWAVE_PROXY_REQUEST_TYPE_UNSUBSCRIBE": 1,
    "ZWAVE_PROXY_REQUEST_TYPE_HOME_ID_CHANGE": 2
  },
  "ZWaveProxyStatus": {
    "ZWAVE_PROXY_STATUS_OK": 0,
    "ZWAVE_PROXY_STATUS_IN_USE": 1,
    "ZWAVE_PROXY_STATUS_NOT_SUPPORTED": 2
  },
  "SerialProxyParity": {
    "SERIAL_PROXY_PARITY_NONE": 0,
    "SERIAL_PROXY_PARITY_EVEN": 1,
    "SERIAL_PROXY_PARITY_ODD": 2
  },
  "SerialProxyRequestType": {
    "SERIAL_PROXY_REQUEST_TYPE_SUBSCRIBE": 0,
    "SERIAL_PROXY_REQUEST_TYPE_UNSUBSCRIBE": 1,
    "SERIAL_PROXY_REQUEST_TYPE_FLUSH": 2,
    "SERIAL_PROXY_REQUEST_TYPE_CONFIGURE": 3,
    "SERIAL_PROXY_REQUEST_TYPE_SET_MODEM_PINS": 4,
    "SERIAL_PROXY_REQUEST_TYPE_SET_MODE": 5
  },
  "SerialProxyStatus": {
    "SERIAL_PROXY_STATUS_OK": 0,
    "SERIAL_PROXY_STATUS_ASSUMED_SUCCESS": 1,
    "SERIAL_PROXY_STATUS_ERROR": 2,
    "SERIAL_PROXY_STATUS_TIMEOUT": 3,
    "SERIAL_PROXY_STATUS_NOT_SUPPORTED": 4,
    "SERIAL_PROXY_STATUS_PORT_IN_USE": 5,
    "SERIAL_PROXY_STATUS_INVALID_ARGUMENT": 6
  },
  "SerialProxyMode": {
    "SERIAL_PROXY_MODE_RAW": 0,
    "SERIAL_PROXY_MODE_PROTOCOL": 1
  },
  "SerialProxyIdentitySource": {
    "SERIAL_PROXY_IDENTITY_SOURCE_NONE": 0,
    "SERIAL_PROXY_IDENTITY_SOURCE_CONFIGURED": 1,
    "SERIAL_PROXY_IDENTITY_SOURCE_USB": 2
  },
  "SerialProxyIdentityFlag": {
    "SERIAL_PROXY_IDENTITY_FLAG_NONE": 0,
    "SERIAL_PROXY_IDENTITY_FLAG_CONNECTED": 1,
    "SERIAL_PROXY_IDENTITY_FLAG_ERROR": 2
  },
  "SendspinPairingTokenStatus": {
    "SENDSPIN_PAIRING_TOKEN_STATUS_NOT_READY": 0,
    "SENDSPIN_PAIRING_TOKEN_STATUS_OK": 1,
    "SENDSPIN_PAIRING_TOKEN_STATUS_ENCRYPTION_REQUIRED": 2,
    "SENDSPIN_PAIRING_TOKEN_STATUS_DISABLED": 3,
    "SENDSPIN_PAIRING_TOKEN_STATUS_FAILED": 4
  }
} as const;
export const esphomeNativeSchemas={
  "HelloRequest": {
    "id": 1,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "client_info": {
        "id": 1,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "api_version_major": {
        "id": 2,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "api_version_minor": {
        "id": 3,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "outgoing_connection_target": {
        "id": 4,
        "type": "bool",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_API_OUTGOING_CONNECTION"
      }
    }
  },
  "HelloResponse": {
    "id": 2,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "api_version_major": {
        "id": 1,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "api_version_minor": {
        "id": 2,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "server_info": {
        "id": 3,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 32
      },
      "name": {
        "id": 4,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 31
      }
    }
  },
  "AuthenticationRequest": {
    "id": 3,
    "direction": "client",
    "deprecated": true,
    "fields": {
      "password": {
        "id": 1,
        "type": "string",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "AuthenticationResponse": {
    "id": 4,
    "direction": "server",
    "deprecated": true,
    "fields": {
      "invalid_password": {
        "id": 1,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "DisconnectRequest": {
    "id": 5,
    "direction": "both",
    "deprecated": false,
    "fields": {
      "reason": {
        "id": 1,
        "type": "DisconnectReason",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "DisconnectResponse": {
    "id": 6,
    "direction": "both",
    "deprecated": false,
    "fields": {}
  },
  "PingRequest": {
    "id": 7,
    "direction": "both",
    "deprecated": false,
    "fields": {}
  },
  "PingResponse": {
    "id": 8,
    "direction": "both",
    "deprecated": false,
    "fields": {}
  },
  "DeviceInfoRequest": {
    "id": 9,
    "direction": "client",
    "deprecated": false,
    "fields": {}
  },
  "AreaInfo": {
    "direction": "nested",
    "deprecated": false,
    "fields": {
      "area_id": {
        "id": 1,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "name": {
        "id": 2,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      }
    }
  },
  "DeviceInfo": {
    "direction": "nested",
    "deprecated": false,
    "fields": {
      "device_id": {
        "id": 1,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "name": {
        "id": 2,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "area_id": {
        "id": 3,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "SerialProxyInfo": {
    "direction": "nested",
    "deprecated": false,
    "fields": {
      "name": {
        "id": 1,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "port_type": {
        "id": 2,
        "type": "SerialProxyPortType",
        "repeated": false,
        "deprecated": false
      },
      "configured_line_states": {
        "id": 3,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "DeviceInfoResponse": {
    "id": 10,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "uses_password": {
        "id": 1,
        "type": "bool",
        "repeated": false,
        "deprecated": true
      },
      "name": {
        "id": 2,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 31
      },
      "mac_address": {
        "id": 3,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 17
      },
      "esphome_version": {
        "id": 4,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 32
      },
      "compilation_time": {
        "id": 5,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 25
      },
      "model": {
        "id": 6,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 127
      },
      "has_deep_sleep": {
        "id": 7,
        "type": "bool",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEEP_SLEEP"
      },
      "project_name": {
        "id": 8,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 127,
        "feature": "ESPHOME_PROJECT_NAME"
      },
      "project_version": {
        "id": 9,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 127,
        "feature": "ESPHOME_PROJECT_NAME"
      },
      "webserver_port": {
        "id": 10,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_WEBSERVER"
      },
      "legacy_bluetooth_proxy_version": {
        "id": 11,
        "type": "uint32",
        "repeated": false,
        "deprecated": true,
        "feature": "USE_BLUETOOTH_PROXY"
      },
      "bluetooth_proxy_feature_flags": {
        "id": 15,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_BLUETOOTH_PROXY"
      },
      "manufacturer": {
        "id": 12,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 20
      },
      "friendly_name": {
        "id": 13,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "legacy_voice_assistant_version": {
        "id": 14,
        "type": "uint32",
        "repeated": false,
        "deprecated": true,
        "feature": "USE_VOICE_ASSISTANT"
      },
      "voice_assistant_feature_flags": {
        "id": 17,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_VOICE_ASSISTANT"
      },
      "suggested_area": {
        "id": 16,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120,
        "feature": "USE_AREAS"
      },
      "bluetooth_mac_address": {
        "id": 18,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 17,
        "feature": "USE_BLUETOOTH_PROXY"
      },
      "api_encryption_supported": {
        "id": 19,
        "type": "bool",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_API_NOISE"
      },
      "devices": {
        "id": 20,
        "type": "DeviceInfo",
        "repeated": true,
        "deprecated": false,
        "feature": "USE_DEVICES"
      },
      "areas": {
        "id": 21,
        "type": "AreaInfo",
        "repeated": true,
        "deprecated": false,
        "feature": "USE_AREAS"
      },
      "area": {
        "id": 22,
        "type": "AreaInfo",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_AREAS"
      },
      "zwave_proxy_feature_flags": {
        "id": 23,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_ZWAVE_PROXY"
      },
      "zwave_home_id": {
        "id": 24,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_ZWAVE_PROXY"
      },
      "serial_proxies": {
        "id": 25,
        "type": "SerialProxyInfo",
        "repeated": true,
        "deprecated": false,
        "feature": "USE_SERIAL_PROXY"
      },
      "api_encryption_provisionable": {
        "id": 26,
        "type": "bool",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_API_NOISE"
      },
      "api_outgoing_connection_supported": {
        "id": 27,
        "type": "bool",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_API_OUTGOING_CONNECTION"
      }
    }
  },
  "DeviceCapabilitiesRequest": {
    "id": 149,
    "direction": "client",
    "deprecated": false,
    "fields": {}
  },
  "BluetoothProxyCapabilities": {
    "direction": "nested",
    "deprecated": false,
    "fields": {
      "feature_flags": {
        "id": 1,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "mac_address": {
        "id": 2,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 17
      }
    }
  },
  "VoiceAssistantCapabilities": {
    "direction": "nested",
    "deprecated": false,
    "fields": {
      "feature_flags": {
        "id": 1,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "ZWaveProxyCapabilities": {
    "direction": "nested",
    "deprecated": false,
    "fields": {
      "feature_flags": {
        "id": 1,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "home_id": {
        "id": 2,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "WizardCapabilities": {
    "direction": "nested",
    "deprecated": false,
    "fields": {
      "configured": {
        "id": 1,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "SendspinCapabilities": {
    "direction": "nested",
    "deprecated": false,
    "fields": {
      "feature_flags": {
        "id": 1,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "client_id": {
        "id": 2,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 43
      }
    }
  },
  "DeviceCapabilitiesResponse": {
    "id": 150,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "bluetooth_proxy": {
        "id": 1,
        "type": "BluetoothProxyCapabilities",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_BLUETOOTH_PROXY"
      },
      "voice_assistant": {
        "id": 2,
        "type": "VoiceAssistantCapabilities",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_VOICE_ASSISTANT"
      },
      "zwave_proxy": {
        "id": 3,
        "type": "ZWaveProxyCapabilities",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_ZWAVE_PROXY"
      },
      "serial_proxies": {
        "id": 4,
        "type": "SerialProxyInfo",
        "repeated": true,
        "deprecated": false,
        "feature": "USE_SERIAL_PROXY"
      },
      "wizard": {
        "id": 5,
        "type": "WizardCapabilities",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_API_WIZARD"
      },
      "sendspin": {
        "id": 6,
        "type": "SendspinCapabilities",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_SENDSPIN"
      }
    }
  },
  "DeviceWizardRequest": {
    "id": 156,
    "direction": "client",
    "deprecated": false,
    "fields": {}
  },
  "DeviceWizardResponse": {
    "id": 157,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "data": {
        "id": 1,
        "type": "bytes",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "WizardInputSetRequest": {
    "id": 158,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "key": {
        "id": 1,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "entity_id": {
        "id": 2,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 4095
      }
    }
  },
  "ListEntitiesRequest": {
    "id": 11,
    "direction": "client",
    "deprecated": false,
    "fields": {}
  },
  "ListEntitiesDoneResponse": {
    "id": 19,
    "direction": "server",
    "deprecated": false,
    "fields": {}
  },
  "SubscribeStatesRequest": {
    "id": 20,
    "direction": "client",
    "deprecated": false,
    "fields": {}
  },
  "ListEntitiesBinarySensorResponse": {
    "id": 12,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "object_id": {
        "id": 1,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "key": {
        "id": 2,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "name": {
        "id": 3,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "device_class": {
        "id": 5,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 47
      },
      "is_status_binary_sensor": {
        "id": 6,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "disabled_by_default": {
        "id": 7,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "icon": {
        "id": 8,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 63,
        "feature": "USE_ENTITY_ICON"
      },
      "entity_category": {
        "id": 9,
        "type": "EntityCategory",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 10,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "BinarySensorStateResponse": {
    "id": 21,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "key": {
        "id": 1,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "state": {
        "id": 2,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "missing_state": {
        "id": 3,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 4,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "ListEntitiesCoverResponse": {
    "id": 13,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "object_id": {
        "id": 1,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "key": {
        "id": 2,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "name": {
        "id": 3,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "assumed_state": {
        "id": 5,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "supports_position": {
        "id": 6,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "supports_tilt": {
        "id": 7,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "device_class": {
        "id": 8,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 47
      },
      "disabled_by_default": {
        "id": 9,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "icon": {
        "id": 10,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 63,
        "feature": "USE_ENTITY_ICON"
      },
      "entity_category": {
        "id": 11,
        "type": "EntityCategory",
        "repeated": false,
        "deprecated": false
      },
      "supports_stop": {
        "id": 12,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 13,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "CoverStateResponse": {
    "id": 22,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "key": {
        "id": 1,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "legacy_state": {
        "id": 2,
        "type": "LegacyCoverState",
        "repeated": false,
        "deprecated": true
      },
      "position": {
        "id": 3,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "tilt": {
        "id": 4,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "current_operation": {
        "id": 5,
        "type": "CoverOperation",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 6,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "CoverCommandRequest": {
    "id": 30,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "key": {
        "id": 1,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "has_legacy_command": {
        "id": 2,
        "type": "bool",
        "repeated": false,
        "deprecated": true
      },
      "legacy_command": {
        "id": 3,
        "type": "LegacyCoverCommand",
        "repeated": false,
        "deprecated": true
      },
      "has_position": {
        "id": 4,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "position": {
        "id": 5,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "has_tilt": {
        "id": 6,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "tilt": {
        "id": 7,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "stop": {
        "id": 8,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 9,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "ListEntitiesFanResponse": {
    "id": 14,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "object_id": {
        "id": 1,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "key": {
        "id": 2,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "name": {
        "id": 3,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "supports_oscillation": {
        "id": 5,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "supports_speed": {
        "id": 6,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "supports_direction": {
        "id": 7,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "supported_speed_count": {
        "id": 8,
        "type": "int32",
        "repeated": false,
        "deprecated": false
      },
      "disabled_by_default": {
        "id": 9,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "icon": {
        "id": 10,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 63,
        "feature": "USE_ENTITY_ICON"
      },
      "entity_category": {
        "id": 11,
        "type": "EntityCategory",
        "repeated": false,
        "deprecated": false
      },
      "supported_preset_modes": {
        "id": 12,
        "type": "string",
        "repeated": true,
        "deprecated": false
      },
      "device_id": {
        "id": 13,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "FanStateResponse": {
    "id": 23,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "key": {
        "id": 1,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "state": {
        "id": 2,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "oscillating": {
        "id": 3,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "speed": {
        "id": 4,
        "type": "FanSpeed",
        "repeated": false,
        "deprecated": true
      },
      "direction": {
        "id": 5,
        "type": "FanDirection",
        "repeated": false,
        "deprecated": false
      },
      "speed_level": {
        "id": 6,
        "type": "int32",
        "repeated": false,
        "deprecated": false
      },
      "preset_mode": {
        "id": 7,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 8,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "FanCommandRequest": {
    "id": 31,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "key": {
        "id": 1,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "has_state": {
        "id": 2,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "state": {
        "id": 3,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "has_speed": {
        "id": 4,
        "type": "bool",
        "repeated": false,
        "deprecated": true
      },
      "speed": {
        "id": 5,
        "type": "FanSpeed",
        "repeated": false,
        "deprecated": true
      },
      "has_oscillating": {
        "id": 6,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "oscillating": {
        "id": 7,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "has_direction": {
        "id": 8,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "direction": {
        "id": 9,
        "type": "FanDirection",
        "repeated": false,
        "deprecated": false
      },
      "has_speed_level": {
        "id": 10,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "speed_level": {
        "id": 11,
        "type": "int32",
        "repeated": false,
        "deprecated": false
      },
      "has_preset_mode": {
        "id": 12,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "preset_mode": {
        "id": 13,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 14,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "ListEntitiesLightResponse": {
    "id": 15,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "object_id": {
        "id": 1,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "key": {
        "id": 2,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "name": {
        "id": 3,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "supported_color_modes": {
        "id": 12,
        "type": "ColorMode",
        "repeated": true,
        "deprecated": false
      },
      "legacy_supports_brightness": {
        "id": 5,
        "type": "bool",
        "repeated": false,
        "deprecated": true
      },
      "legacy_supports_rgb": {
        "id": 6,
        "type": "bool",
        "repeated": false,
        "deprecated": true
      },
      "legacy_supports_white_value": {
        "id": 7,
        "type": "bool",
        "repeated": false,
        "deprecated": true
      },
      "legacy_supports_color_temperature": {
        "id": 8,
        "type": "bool",
        "repeated": false,
        "deprecated": true
      },
      "min_mireds": {
        "id": 9,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "max_mireds": {
        "id": 10,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "effects": {
        "id": 11,
        "type": "string",
        "repeated": true,
        "deprecated": false
      },
      "disabled_by_default": {
        "id": 13,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "icon": {
        "id": 14,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 63,
        "feature": "USE_ENTITY_ICON"
      },
      "entity_category": {
        "id": 15,
        "type": "EntityCategory",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 16,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "LightStateResponse": {
    "id": 24,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "key": {
        "id": 1,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "state": {
        "id": 2,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "brightness": {
        "id": 3,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "color_mode": {
        "id": 11,
        "type": "ColorMode",
        "repeated": false,
        "deprecated": false
      },
      "color_brightness": {
        "id": 10,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "red": {
        "id": 4,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "green": {
        "id": 5,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "blue": {
        "id": 6,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "white": {
        "id": 7,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "color_temperature": {
        "id": 8,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "cold_white": {
        "id": 12,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "warm_white": {
        "id": 13,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "effect": {
        "id": 9,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 14,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "LightCommandRequest": {
    "id": 32,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "key": {
        "id": 1,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "has_state": {
        "id": 2,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "state": {
        "id": 3,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "has_brightness": {
        "id": 4,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "brightness": {
        "id": 5,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "has_color_mode": {
        "id": 22,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "color_mode": {
        "id": 23,
        "type": "ColorMode",
        "repeated": false,
        "deprecated": false
      },
      "has_color_brightness": {
        "id": 20,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "color_brightness": {
        "id": 21,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "has_rgb": {
        "id": 6,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "red": {
        "id": 7,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "green": {
        "id": 8,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "blue": {
        "id": 9,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "has_white": {
        "id": 10,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "white": {
        "id": 11,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "has_color_temperature": {
        "id": 12,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "color_temperature": {
        "id": 13,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "has_cold_white": {
        "id": 24,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "cold_white": {
        "id": 25,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "has_warm_white": {
        "id": 26,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "warm_white": {
        "id": 27,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "has_transition_length": {
        "id": 14,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "transition_length": {
        "id": 15,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "has_flash_length": {
        "id": 16,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "flash_length": {
        "id": 17,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "has_effect": {
        "id": 18,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "effect": {
        "id": 19,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 28,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "ListEntitiesSensorResponse": {
    "id": 16,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "object_id": {
        "id": 1,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "key": {
        "id": 2,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "name": {
        "id": 3,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "icon": {
        "id": 5,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 63,
        "feature": "USE_ENTITY_ICON"
      },
      "unit_of_measurement": {
        "id": 6,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 63
      },
      "accuracy_decimals": {
        "id": 7,
        "type": "int32",
        "repeated": false,
        "deprecated": false
      },
      "force_update": {
        "id": 8,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "device_class": {
        "id": 9,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 47
      },
      "state_class": {
        "id": 10,
        "type": "SensorStateClass",
        "repeated": false,
        "deprecated": false
      },
      "legacy_last_reset_type": {
        "id": 11,
        "type": "SensorLastResetType",
        "repeated": false,
        "deprecated": true
      },
      "disabled_by_default": {
        "id": 12,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "entity_category": {
        "id": 13,
        "type": "EntityCategory",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 14,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "SensorStateResponse": {
    "id": 25,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "key": {
        "id": 1,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "state": {
        "id": 2,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "missing_state": {
        "id": 3,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 4,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "ListEntitiesSwitchResponse": {
    "id": 17,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "object_id": {
        "id": 1,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "key": {
        "id": 2,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "name": {
        "id": 3,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "icon": {
        "id": 5,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 63,
        "feature": "USE_ENTITY_ICON"
      },
      "assumed_state": {
        "id": 6,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "disabled_by_default": {
        "id": 7,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "entity_category": {
        "id": 8,
        "type": "EntityCategory",
        "repeated": false,
        "deprecated": false
      },
      "device_class": {
        "id": 9,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 47
      },
      "device_id": {
        "id": 10,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "SwitchStateResponse": {
    "id": 26,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "key": {
        "id": 1,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "state": {
        "id": 2,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 3,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      },
      "missing_state": {
        "id": 4,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "SwitchCommandRequest": {
    "id": 33,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "key": {
        "id": 1,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "state": {
        "id": 2,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 3,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "ListEntitiesTextSensorResponse": {
    "id": 18,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "object_id": {
        "id": 1,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "key": {
        "id": 2,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "name": {
        "id": 3,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "icon": {
        "id": 5,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 63,
        "feature": "USE_ENTITY_ICON"
      },
      "disabled_by_default": {
        "id": 6,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "entity_category": {
        "id": 7,
        "type": "EntityCategory",
        "repeated": false,
        "deprecated": false
      },
      "device_class": {
        "id": 8,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 47
      },
      "device_id": {
        "id": 9,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "TextSensorStateResponse": {
    "id": 27,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "key": {
        "id": 1,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "state": {
        "id": 2,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "missing_state": {
        "id": 3,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 4,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "SubscribeLogsRequest": {
    "id": 28,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "level": {
        "id": 1,
        "type": "LogLevel",
        "repeated": false,
        "deprecated": false
      },
      "dump_config": {
        "id": 2,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "SubscribeLogsResponse": {
    "id": 29,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "level": {
        "id": 1,
        "type": "LogLevel",
        "repeated": false,
        "deprecated": false
      },
      "message": {
        "id": 3,
        "type": "bytes",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "NoiseEncryptionSetKeyRequest": {
    "id": 124,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "key": {
        "id": 1,
        "type": "bytes",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "NoiseEncryptionSetKeyResponse": {
    "id": 125,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "success": {
        "id": 1,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "SubscribeHomeassistantServicesRequest": {
    "id": 34,
    "direction": "client",
    "deprecated": false,
    "fields": {}
  },
  "HomeassistantServiceMap": {
    "direction": "nested",
    "deprecated": false,
    "fields": {
      "key": {
        "id": 1,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "value": {
        "id": 2,
        "type": "string",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "HomeassistantActionRequest": {
    "id": 35,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "service": {
        "id": 1,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "data": {
        "id": 2,
        "type": "HomeassistantServiceMap",
        "repeated": true,
        "deprecated": false
      },
      "data_template": {
        "id": 3,
        "type": "HomeassistantServiceMap",
        "repeated": true,
        "deprecated": false
      },
      "variables": {
        "id": 4,
        "type": "HomeassistantServiceMap",
        "repeated": true,
        "deprecated": false
      },
      "is_event": {
        "id": 5,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "call_id": {
        "id": 6,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_API_HOMEASSISTANT_ACTION_RESPONSES"
      },
      "wants_response": {
        "id": 7,
        "type": "bool",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_API_HOMEASSISTANT_ACTION_RESPONSES_JSON"
      },
      "response_template": {
        "id": 8,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_API_HOMEASSISTANT_ACTION_RESPONSES_JSON"
      }
    }
  },
  "HomeassistantActionResponse": {
    "id": 130,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "call_id": {
        "id": 1,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "success": {
        "id": 2,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "error_message": {
        "id": 3,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "response_data": {
        "id": 4,
        "type": "bytes",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_API_HOMEASSISTANT_ACTION_RESPONSES_JSON"
      }
    }
  },
  "SubscribeHomeAssistantStatesRequest": {
    "id": 38,
    "direction": "client",
    "deprecated": false,
    "fields": {}
  },
  "SubscribeHomeAssistantStateResponse": {
    "id": 39,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "entity_id": {
        "id": 1,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "attribute": {
        "id": 2,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "once": {
        "id": 3,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "HomeAssistantStateResponse": {
    "id": 40,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "entity_id": {
        "id": 1,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "state": {
        "id": 2,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "attribute": {
        "id": 3,
        "type": "string",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "GetTimeRequest": {
    "id": 36,
    "direction": "server",
    "deprecated": false,
    "fields": {}
  },
  "DSTRule": {
    "direction": "client",
    "deprecated": false,
    "fields": {
      "time_seconds": {
        "id": 1,
        "type": "sint32",
        "repeated": false,
        "deprecated": false
      },
      "day": {
        "id": 2,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "type": {
        "id": 3,
        "type": "DSTRuleType",
        "repeated": false,
        "deprecated": false
      },
      "month": {
        "id": 4,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "week": {
        "id": 5,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "day_of_week": {
        "id": 6,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "ParsedTimezone": {
    "direction": "client",
    "deprecated": false,
    "fields": {
      "std_offset_seconds": {
        "id": 1,
        "type": "sint32",
        "repeated": false,
        "deprecated": false
      },
      "dst_offset_seconds": {
        "id": 2,
        "type": "sint32",
        "repeated": false,
        "deprecated": false
      },
      "dst_start": {
        "id": 3,
        "type": "DSTRule",
        "repeated": false,
        "deprecated": false
      },
      "dst_end": {
        "id": 4,
        "type": "DSTRule",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "GetTimeResponse": {
    "id": 37,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "epoch_seconds": {
        "id": 1,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "timezone": {
        "id": 2,
        "type": "string",
        "repeated": false,
        "deprecated": true
      },
      "parsed_timezone": {
        "id": 3,
        "type": "ParsedTimezone",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "ListEntitiesServicesArgument": {
    "direction": "nested",
    "deprecated": false,
    "fields": {
      "name": {
        "id": 1,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "type": {
        "id": 2,
        "type": "ServiceArgType",
        "repeated": false,
        "deprecated": false
      },
      "description": {
        "id": 3,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_API_USER_DEFINED_ACTION_METADATA"
      },
      "example": {
        "id": 4,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_API_USER_DEFINED_ACTION_METADATA"
      }
    }
  },
  "ListEntitiesServicesResponse": {
    "id": 41,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "name": {
        "id": 1,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "key": {
        "id": 2,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "args": {
        "id": 3,
        "type": "ListEntitiesServicesArgument",
        "repeated": true,
        "deprecated": false
      },
      "supports_response": {
        "id": 4,
        "type": "SupportsResponseType",
        "repeated": false,
        "deprecated": false
      },
      "description": {
        "id": 5,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_API_USER_DEFINED_ACTION_METADATA"
      }
    }
  },
  "ExecuteServiceArgument": {
    "direction": "nested",
    "deprecated": false,
    "fields": {
      "bool_": {
        "id": 1,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "legacy_int": {
        "id": 2,
        "type": "int32",
        "repeated": false,
        "deprecated": false
      },
      "float_": {
        "id": 3,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "string_": {
        "id": 4,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "int_": {
        "id": 5,
        "type": "sint32",
        "repeated": false,
        "deprecated": false
      },
      "bool_array": {
        "id": 6,
        "type": "bool",
        "repeated": true,
        "deprecated": false
      },
      "int_array": {
        "id": 7,
        "type": "sint32",
        "repeated": true,
        "deprecated": false
      },
      "float_array": {
        "id": 8,
        "type": "float",
        "repeated": true,
        "deprecated": false
      },
      "string_array": {
        "id": 9,
        "type": "string",
        "repeated": true,
        "deprecated": false
      }
    }
  },
  "ExecuteServiceRequest": {
    "id": 42,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "key": {
        "id": 1,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "args": {
        "id": 2,
        "type": "ExecuteServiceArgument",
        "repeated": true,
        "deprecated": false
      },
      "call_id": {
        "id": 3,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_API_USER_DEFINED_ACTION_RESPONSES"
      },
      "return_response": {
        "id": 4,
        "type": "bool",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_API_USER_DEFINED_ACTION_RESPONSES"
      }
    }
  },
  "ExecuteServiceResponse": {
    "id": 131,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "call_id": {
        "id": 1,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "success": {
        "id": 2,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "error_message": {
        "id": 3,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "response_data": {
        "id": 4,
        "type": "bytes",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_API_USER_DEFINED_ACTION_RESPONSES_JSON"
      }
    }
  },
  "ListEntitiesCameraResponse": {
    "id": 43,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "object_id": {
        "id": 1,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "key": {
        "id": 2,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "name": {
        "id": 3,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "disabled_by_default": {
        "id": 5,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "icon": {
        "id": 6,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 63,
        "feature": "USE_ENTITY_ICON"
      },
      "entity_category": {
        "id": 7,
        "type": "EntityCategory",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 8,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "CameraImageResponse": {
    "id": 44,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "key": {
        "id": 1,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "data": {
        "id": 2,
        "type": "bytes",
        "repeated": false,
        "deprecated": false
      },
      "done": {
        "id": 3,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 4,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "CameraImageRequest": {
    "id": 45,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "single": {
        "id": 1,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "stream": {
        "id": 2,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "ListEntitiesClimateResponse": {
    "id": 46,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "object_id": {
        "id": 1,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "key": {
        "id": 2,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "name": {
        "id": 3,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "supports_current_temperature": {
        "id": 5,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "supports_two_point_target_temperature": {
        "id": 6,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "supported_modes": {
        "id": 7,
        "type": "ClimateMode",
        "repeated": true,
        "deprecated": false
      },
      "visual_min_temperature": {
        "id": 8,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "visual_max_temperature": {
        "id": 9,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "visual_target_temperature_step": {
        "id": 10,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "legacy_supports_away": {
        "id": 11,
        "type": "bool",
        "repeated": false,
        "deprecated": true
      },
      "supports_action": {
        "id": 12,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "supported_fan_modes": {
        "id": 13,
        "type": "ClimateFanMode",
        "repeated": true,
        "deprecated": false
      },
      "supported_swing_modes": {
        "id": 14,
        "type": "ClimateSwingMode",
        "repeated": true,
        "deprecated": false
      },
      "supported_custom_fan_modes": {
        "id": 15,
        "type": "string",
        "repeated": true,
        "deprecated": false
      },
      "supported_presets": {
        "id": 16,
        "type": "ClimatePreset",
        "repeated": true,
        "deprecated": false
      },
      "supported_custom_presets": {
        "id": 17,
        "type": "string",
        "repeated": true,
        "deprecated": false
      },
      "disabled_by_default": {
        "id": 18,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "icon": {
        "id": 19,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 63,
        "feature": "USE_ENTITY_ICON"
      },
      "entity_category": {
        "id": 20,
        "type": "EntityCategory",
        "repeated": false,
        "deprecated": false
      },
      "visual_current_temperature_step": {
        "id": 21,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "supports_current_humidity": {
        "id": 22,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "supports_target_humidity": {
        "id": 23,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "visual_min_humidity": {
        "id": 24,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "visual_max_humidity": {
        "id": 25,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 26,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      },
      "feature_flags": {
        "id": 27,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "temperature_unit": {
        "id": 28,
        "type": "TemperatureUnit",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "ClimateStateResponse": {
    "id": 47,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "key": {
        "id": 1,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "mode": {
        "id": 2,
        "type": "ClimateMode",
        "repeated": false,
        "deprecated": false
      },
      "current_temperature": {
        "id": 3,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "target_temperature": {
        "id": 4,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "target_temperature_low": {
        "id": 5,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "target_temperature_high": {
        "id": 6,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "unused_legacy_away": {
        "id": 7,
        "type": "bool",
        "repeated": false,
        "deprecated": true
      },
      "action": {
        "id": 8,
        "type": "ClimateAction",
        "repeated": false,
        "deprecated": false
      },
      "fan_mode": {
        "id": 9,
        "type": "ClimateFanMode",
        "repeated": false,
        "deprecated": false
      },
      "swing_mode": {
        "id": 10,
        "type": "ClimateSwingMode",
        "repeated": false,
        "deprecated": false
      },
      "custom_fan_mode": {
        "id": 11,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "preset": {
        "id": 12,
        "type": "ClimatePreset",
        "repeated": false,
        "deprecated": false
      },
      "custom_preset": {
        "id": 13,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "current_humidity": {
        "id": 14,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "target_humidity": {
        "id": 15,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 16,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      },
      "missing_state": {
        "id": 17,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "ClimateCommandRequest": {
    "id": 48,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "key": {
        "id": 1,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "has_mode": {
        "id": 2,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "mode": {
        "id": 3,
        "type": "ClimateMode",
        "repeated": false,
        "deprecated": false
      },
      "has_target_temperature": {
        "id": 4,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "target_temperature": {
        "id": 5,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "has_target_temperature_low": {
        "id": 6,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "target_temperature_low": {
        "id": 7,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "has_target_temperature_high": {
        "id": 8,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "target_temperature_high": {
        "id": 9,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "unused_has_legacy_away": {
        "id": 10,
        "type": "bool",
        "repeated": false,
        "deprecated": true
      },
      "unused_legacy_away": {
        "id": 11,
        "type": "bool",
        "repeated": false,
        "deprecated": true
      },
      "has_fan_mode": {
        "id": 12,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "fan_mode": {
        "id": 13,
        "type": "ClimateFanMode",
        "repeated": false,
        "deprecated": false
      },
      "has_swing_mode": {
        "id": 14,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "swing_mode": {
        "id": 15,
        "type": "ClimateSwingMode",
        "repeated": false,
        "deprecated": false
      },
      "has_custom_fan_mode": {
        "id": 16,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "custom_fan_mode": {
        "id": 17,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "has_preset": {
        "id": 18,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "preset": {
        "id": 19,
        "type": "ClimatePreset",
        "repeated": false,
        "deprecated": false
      },
      "has_custom_preset": {
        "id": 20,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "custom_preset": {
        "id": 21,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "has_target_humidity": {
        "id": 22,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "target_humidity": {
        "id": 23,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 24,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "ListEntitiesWaterHeaterResponse": {
    "id": 132,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "object_id": {
        "id": 1,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "key": {
        "id": 2,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "name": {
        "id": 3,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "icon": {
        "id": 4,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 63,
        "feature": "USE_ENTITY_ICON"
      },
      "disabled_by_default": {
        "id": 5,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "entity_category": {
        "id": 6,
        "type": "EntityCategory",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 7,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      },
      "min_temperature": {
        "id": 8,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "max_temperature": {
        "id": 9,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "target_temperature_step": {
        "id": 10,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "supported_modes": {
        "id": 11,
        "type": "WaterHeaterMode",
        "repeated": true,
        "deprecated": false
      },
      "supported_features": {
        "id": 12,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "temperature_unit": {
        "id": 13,
        "type": "TemperatureUnit",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "WaterHeaterStateResponse": {
    "id": 133,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "key": {
        "id": 1,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "current_temperature": {
        "id": 2,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "target_temperature": {
        "id": 3,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "mode": {
        "id": 4,
        "type": "WaterHeaterMode",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 5,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      },
      "state": {
        "id": 6,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "target_temperature_low": {
        "id": 7,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "target_temperature_high": {
        "id": 8,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "missing_state": {
        "id": 9,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "WaterHeaterCommandRequest": {
    "id": 134,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "key": {
        "id": 1,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "has_fields": {
        "id": 2,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "mode": {
        "id": 3,
        "type": "WaterHeaterMode",
        "repeated": false,
        "deprecated": false
      },
      "target_temperature": {
        "id": 4,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 5,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      },
      "state": {
        "id": 6,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "target_temperature_low": {
        "id": 7,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "target_temperature_high": {
        "id": 8,
        "type": "float",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "ListEntitiesNumberResponse": {
    "id": 49,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "object_id": {
        "id": 1,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "key": {
        "id": 2,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "name": {
        "id": 3,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "icon": {
        "id": 5,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 63,
        "feature": "USE_ENTITY_ICON"
      },
      "min_value": {
        "id": 6,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "max_value": {
        "id": 7,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "step": {
        "id": 8,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "disabled_by_default": {
        "id": 9,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "entity_category": {
        "id": 10,
        "type": "EntityCategory",
        "repeated": false,
        "deprecated": false
      },
      "unit_of_measurement": {
        "id": 11,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 63
      },
      "mode": {
        "id": 12,
        "type": "NumberMode",
        "repeated": false,
        "deprecated": false
      },
      "device_class": {
        "id": 13,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 47
      },
      "device_id": {
        "id": 14,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "NumberStateResponse": {
    "id": 50,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "key": {
        "id": 1,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "state": {
        "id": 2,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "missing_state": {
        "id": 3,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 4,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "NumberCommandRequest": {
    "id": 51,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "key": {
        "id": 1,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "state": {
        "id": 2,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 3,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "ListEntitiesSelectResponse": {
    "id": 52,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "object_id": {
        "id": 1,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "key": {
        "id": 2,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "name": {
        "id": 3,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "icon": {
        "id": 5,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 63,
        "feature": "USE_ENTITY_ICON"
      },
      "options": {
        "id": 6,
        "type": "string",
        "repeated": true,
        "deprecated": false
      },
      "disabled_by_default": {
        "id": 7,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "entity_category": {
        "id": 8,
        "type": "EntityCategory",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 9,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "SelectStateResponse": {
    "id": 53,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "key": {
        "id": 1,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "state": {
        "id": 2,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "missing_state": {
        "id": 3,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 4,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "SelectCommandRequest": {
    "id": 54,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "key": {
        "id": 1,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "state": {
        "id": 2,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 3,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "ListEntitiesSirenResponse": {
    "id": 55,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "object_id": {
        "id": 1,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "key": {
        "id": 2,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "name": {
        "id": 3,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "icon": {
        "id": 5,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 63,
        "feature": "USE_ENTITY_ICON"
      },
      "disabled_by_default": {
        "id": 6,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "tones": {
        "id": 7,
        "type": "string",
        "repeated": true,
        "deprecated": false
      },
      "supports_duration": {
        "id": 8,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "supports_volume": {
        "id": 9,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "entity_category": {
        "id": 10,
        "type": "EntityCategory",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 11,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "SirenStateResponse": {
    "id": 56,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "key": {
        "id": 1,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "state": {
        "id": 2,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 3,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "SirenCommandRequest": {
    "id": 57,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "key": {
        "id": 1,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "has_state": {
        "id": 2,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "state": {
        "id": 3,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "has_tone": {
        "id": 4,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "tone": {
        "id": 5,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "has_duration": {
        "id": 6,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "duration": {
        "id": 7,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "has_volume": {
        "id": 8,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "volume": {
        "id": 9,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 10,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "ListEntitiesLockResponse": {
    "id": 58,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "object_id": {
        "id": 1,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "key": {
        "id": 2,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "name": {
        "id": 3,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "icon": {
        "id": 5,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 63,
        "feature": "USE_ENTITY_ICON"
      },
      "disabled_by_default": {
        "id": 6,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "entity_category": {
        "id": 7,
        "type": "EntityCategory",
        "repeated": false,
        "deprecated": false
      },
      "assumed_state": {
        "id": 8,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "supports_open": {
        "id": 9,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "requires_code": {
        "id": 10,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "code_format": {
        "id": 11,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 12,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "LockStateResponse": {
    "id": 59,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "key": {
        "id": 1,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "state": {
        "id": 2,
        "type": "LockState",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 3,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "LockCommandRequest": {
    "id": 60,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "key": {
        "id": 1,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "command": {
        "id": 2,
        "type": "LockCommand",
        "repeated": false,
        "deprecated": false
      },
      "has_code": {
        "id": 3,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "code": {
        "id": 4,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 5,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "ListEntitiesButtonResponse": {
    "id": 61,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "object_id": {
        "id": 1,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "key": {
        "id": 2,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "name": {
        "id": 3,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "icon": {
        "id": 5,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 63,
        "feature": "USE_ENTITY_ICON"
      },
      "disabled_by_default": {
        "id": 6,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "entity_category": {
        "id": 7,
        "type": "EntityCategory",
        "repeated": false,
        "deprecated": false
      },
      "device_class": {
        "id": 8,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 47
      },
      "device_id": {
        "id": 9,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "ButtonCommandRequest": {
    "id": 62,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "key": {
        "id": 1,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 2,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "MediaPlayerSupportedFormat": {
    "direction": "nested",
    "deprecated": false,
    "fields": {
      "format": {
        "id": 1,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "sample_rate": {
        "id": 2,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "num_channels": {
        "id": 3,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "purpose": {
        "id": 4,
        "type": "MediaPlayerFormatPurpose",
        "repeated": false,
        "deprecated": false
      },
      "sample_bytes": {
        "id": 5,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "ListEntitiesMediaPlayerResponse": {
    "id": 63,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "object_id": {
        "id": 1,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "key": {
        "id": 2,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "name": {
        "id": 3,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "icon": {
        "id": 5,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 63,
        "feature": "USE_ENTITY_ICON"
      },
      "disabled_by_default": {
        "id": 6,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "entity_category": {
        "id": 7,
        "type": "EntityCategory",
        "repeated": false,
        "deprecated": false
      },
      "supports_pause": {
        "id": 8,
        "type": "bool",
        "repeated": false,
        "deprecated": true
      },
      "supported_formats": {
        "id": 9,
        "type": "MediaPlayerSupportedFormat",
        "repeated": true,
        "deprecated": false
      },
      "device_id": {
        "id": 10,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      },
      "feature_flags": {
        "id": 11,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "MediaPlayerStateResponse": {
    "id": 64,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "key": {
        "id": 1,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "state": {
        "id": 2,
        "type": "MediaPlayerState",
        "repeated": false,
        "deprecated": false
      },
      "volume": {
        "id": 3,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "muted": {
        "id": 4,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 5,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "MediaPlayerCommandRequest": {
    "id": 65,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "key": {
        "id": 1,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "has_command": {
        "id": 2,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "command": {
        "id": 3,
        "type": "MediaPlayerCommand",
        "repeated": false,
        "deprecated": false
      },
      "has_volume": {
        "id": 4,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "volume": {
        "id": 5,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "has_media_url": {
        "id": 6,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "media_url": {
        "id": 7,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "has_announcement": {
        "id": 8,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "announcement": {
        "id": 9,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 10,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "SubscribeBluetoothLEAdvertisementsRequest": {
    "id": 66,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "flags": {
        "id": 1,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "BluetoothServiceData": {
    "direction": "nested",
    "deprecated": true,
    "fields": {
      "uuid": {
        "id": 1,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "legacy_data": {
        "id": 2,
        "type": "uint32",
        "repeated": true,
        "deprecated": true
      },
      "data": {
        "id": 3,
        "type": "bytes",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "BluetoothLEAdvertisementResponse": {
    "id": 67,
    "direction": "server",
    "deprecated": true,
    "fields": {
      "address": {
        "id": 1,
        "type": "uint64",
        "repeated": false,
        "deprecated": false
      },
      "name": {
        "id": 2,
        "type": "bytes",
        "repeated": false,
        "deprecated": false
      },
      "rssi": {
        "id": 3,
        "type": "sint32",
        "repeated": false,
        "deprecated": false
      },
      "service_uuids": {
        "id": 4,
        "type": "string",
        "repeated": true,
        "deprecated": false
      },
      "service_data": {
        "id": 5,
        "type": "BluetoothServiceData",
        "repeated": true,
        "deprecated": false
      },
      "manufacturer_data": {
        "id": 6,
        "type": "BluetoothServiceData",
        "repeated": true,
        "deprecated": false
      },
      "address_type": {
        "id": 7,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "BluetoothLERawAdvertisement": {
    "direction": "nested",
    "deprecated": false,
    "fields": {
      "address": {
        "id": 1,
        "type": "uint64",
        "repeated": false,
        "deprecated": false
      },
      "rssi": {
        "id": 2,
        "type": "sint32",
        "repeated": false,
        "deprecated": false
      },
      "address_type": {
        "id": 3,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "data": {
        "id": 4,
        "type": "bytes",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "BluetoothLERawAdvertisementsResponse": {
    "id": 93,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "advertisements": {
        "id": 1,
        "type": "BluetoothLERawAdvertisement",
        "repeated": true,
        "deprecated": false
      }
    }
  },
  "BluetoothDeviceRequest": {
    "id": 68,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "address": {
        "id": 1,
        "type": "uint64",
        "repeated": false,
        "deprecated": false
      },
      "request_type": {
        "id": 2,
        "type": "BluetoothDeviceRequestType",
        "repeated": false,
        "deprecated": false
      },
      "has_address_type": {
        "id": 3,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "address_type": {
        "id": 4,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "BluetoothDeviceConnectionResponse": {
    "id": 69,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "address": {
        "id": 1,
        "type": "uint64",
        "repeated": false,
        "deprecated": false
      },
      "connected": {
        "id": 2,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "mtu": {
        "id": 3,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "error": {
        "id": 4,
        "type": "int32",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "BluetoothGATTGetServicesRequest": {
    "id": 70,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "address": {
        "id": 1,
        "type": "uint64",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "BluetoothGATTDescriptor": {
    "direction": "nested",
    "deprecated": false,
    "fields": {
      "uuid": {
        "id": 1,
        "type": "uint64",
        "repeated": true,
        "deprecated": false
      },
      "handle": {
        "id": 2,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "short_uuid": {
        "id": 3,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "BluetoothGATTCharacteristic": {
    "direction": "nested",
    "deprecated": false,
    "fields": {
      "uuid": {
        "id": 1,
        "type": "uint64",
        "repeated": true,
        "deprecated": false
      },
      "handle": {
        "id": 2,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "properties": {
        "id": 3,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "descriptors": {
        "id": 4,
        "type": "BluetoothGATTDescriptor",
        "repeated": true,
        "deprecated": false
      },
      "short_uuid": {
        "id": 5,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "BluetoothGATTService": {
    "direction": "nested",
    "deprecated": false,
    "fields": {
      "uuid": {
        "id": 1,
        "type": "uint64",
        "repeated": true,
        "deprecated": false
      },
      "handle": {
        "id": 2,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "characteristics": {
        "id": 3,
        "type": "BluetoothGATTCharacteristic",
        "repeated": true,
        "deprecated": false
      },
      "short_uuid": {
        "id": 4,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "BluetoothGATTGetServicesResponse": {
    "id": 71,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "address": {
        "id": 1,
        "type": "uint64",
        "repeated": false,
        "deprecated": false
      },
      "services": {
        "id": 2,
        "type": "BluetoothGATTService",
        "repeated": true,
        "deprecated": false
      }
    }
  },
  "BluetoothGATTGetServicesDoneResponse": {
    "id": 72,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "address": {
        "id": 1,
        "type": "uint64",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "BluetoothGATTReadRequest": {
    "id": 73,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "address": {
        "id": 1,
        "type": "uint64",
        "repeated": false,
        "deprecated": false
      },
      "handle": {
        "id": 2,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "BluetoothGATTReadResponse": {
    "id": 74,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "address": {
        "id": 1,
        "type": "uint64",
        "repeated": false,
        "deprecated": false
      },
      "handle": {
        "id": 2,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "data": {
        "id": 3,
        "type": "bytes",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "BluetoothGATTWriteRequest": {
    "id": 75,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "address": {
        "id": 1,
        "type": "uint64",
        "repeated": false,
        "deprecated": false
      },
      "handle": {
        "id": 2,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "response": {
        "id": 3,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "data": {
        "id": 4,
        "type": "bytes",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "BluetoothGATTReadDescriptorRequest": {
    "id": 76,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "address": {
        "id": 1,
        "type": "uint64",
        "repeated": false,
        "deprecated": false
      },
      "handle": {
        "id": 2,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "BluetoothGATTWriteDescriptorRequest": {
    "id": 77,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "address": {
        "id": 1,
        "type": "uint64",
        "repeated": false,
        "deprecated": false
      },
      "handle": {
        "id": 2,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "data": {
        "id": 3,
        "type": "bytes",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "BluetoothGATTNotifyRequest": {
    "id": 78,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "address": {
        "id": 1,
        "type": "uint64",
        "repeated": false,
        "deprecated": false
      },
      "handle": {
        "id": 2,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "enable": {
        "id": 3,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "BluetoothGATTNotifyDataResponse": {
    "id": 79,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "address": {
        "id": 1,
        "type": "uint64",
        "repeated": false,
        "deprecated": false
      },
      "handle": {
        "id": 2,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "data": {
        "id": 3,
        "type": "bytes",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "SubscribeBluetoothConnectionsFreeRequest": {
    "id": 80,
    "direction": "client",
    "deprecated": false,
    "fields": {}
  },
  "BluetoothConnectionsFreeResponse": {
    "id": 81,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "free": {
        "id": 1,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "limit": {
        "id": 2,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "allocated": {
        "id": 3,
        "type": "uint64",
        "repeated": true,
        "deprecated": false
      }
    }
  },
  "BluetoothGATTErrorResponse": {
    "id": 82,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "address": {
        "id": 1,
        "type": "uint64",
        "repeated": false,
        "deprecated": false
      },
      "handle": {
        "id": 2,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "error": {
        "id": 3,
        "type": "int32",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "BluetoothGATTWriteResponse": {
    "id": 83,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "address": {
        "id": 1,
        "type": "uint64",
        "repeated": false,
        "deprecated": false
      },
      "handle": {
        "id": 2,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "BluetoothGATTNotifyResponse": {
    "id": 84,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "address": {
        "id": 1,
        "type": "uint64",
        "repeated": false,
        "deprecated": false
      },
      "handle": {
        "id": 2,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "BluetoothDevicePairingResponse": {
    "id": 85,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "address": {
        "id": 1,
        "type": "uint64",
        "repeated": false,
        "deprecated": false
      },
      "paired": {
        "id": 2,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "error": {
        "id": 3,
        "type": "int32",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "BluetoothDeviceUnpairingResponse": {
    "id": 86,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "address": {
        "id": 1,
        "type": "uint64",
        "repeated": false,
        "deprecated": false
      },
      "success": {
        "id": 2,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "error": {
        "id": 3,
        "type": "int32",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "UnsubscribeBluetoothLEAdvertisementsRequest": {
    "id": 87,
    "direction": "client",
    "deprecated": false,
    "fields": {}
  },
  "BluetoothDeviceClearCacheResponse": {
    "id": 88,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "address": {
        "id": 1,
        "type": "uint64",
        "repeated": false,
        "deprecated": false
      },
      "success": {
        "id": 2,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "error": {
        "id": 3,
        "type": "int32",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "BluetoothScannerStateResponse": {
    "id": 126,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "state": {
        "id": 1,
        "type": "BluetoothScannerState",
        "repeated": false,
        "deprecated": false
      },
      "mode": {
        "id": 2,
        "type": "BluetoothScannerMode",
        "repeated": false,
        "deprecated": false
      },
      "configured_mode": {
        "id": 3,
        "type": "BluetoothScannerMode",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "BluetoothScannerSetModeRequest": {
    "id": 127,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "mode": {
        "id": 1,
        "type": "BluetoothScannerMode",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "SubscribeVoiceAssistantRequest": {
    "id": 89,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "subscribe": {
        "id": 1,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "flags": {
        "id": 2,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "VoiceAssistantAudioSettings": {
    "direction": "nested",
    "deprecated": false,
    "fields": {
      "noise_suppression_level": {
        "id": 1,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "auto_gain": {
        "id": 2,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "volume_multiplier": {
        "id": 3,
        "type": "float",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "VoiceAssistantRequest": {
    "id": 90,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "start": {
        "id": 1,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "conversation_id": {
        "id": 2,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "flags": {
        "id": 3,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "audio_settings": {
        "id": 4,
        "type": "VoiceAssistantAudioSettings",
        "repeated": false,
        "deprecated": false
      },
      "wake_word_phrase": {
        "id": 5,
        "type": "string",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "VoiceAssistantResponse": {
    "id": 91,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "port": {
        "id": 1,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "error": {
        "id": 2,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "VoiceAssistantEventData": {
    "direction": "nested",
    "deprecated": false,
    "fields": {
      "name": {
        "id": 1,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "value": {
        "id": 2,
        "type": "string",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "VoiceAssistantEventResponse": {
    "id": 92,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "event_type": {
        "id": 1,
        "type": "VoiceAssistantEvent",
        "repeated": false,
        "deprecated": false
      },
      "data": {
        "id": 2,
        "type": "VoiceAssistantEventData",
        "repeated": true,
        "deprecated": false
      }
    }
  },
  "VoiceAssistantAudio": {
    "id": 106,
    "direction": "both",
    "deprecated": false,
    "fields": {
      "data": {
        "id": 1,
        "type": "bytes",
        "repeated": false,
        "deprecated": false
      },
      "end": {
        "id": 2,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "data2": {
        "id": 3,
        "type": "bytes",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "VoiceAssistantTimerEventResponse": {
    "id": 115,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "event_type": {
        "id": 1,
        "type": "VoiceAssistantTimerEvent",
        "repeated": false,
        "deprecated": false
      },
      "timer_id": {
        "id": 2,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "name": {
        "id": 3,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "total_seconds": {
        "id": 4,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "seconds_left": {
        "id": 5,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "is_active": {
        "id": 6,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "VoiceAssistantAnnounceRequest": {
    "id": 119,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "media_id": {
        "id": 1,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "text": {
        "id": 2,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "preannounce_media_id": {
        "id": 3,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "start_conversation": {
        "id": 4,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "VoiceAssistantAnnounceFinished": {
    "id": 120,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "success": {
        "id": 1,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "VoiceAssistantWakeWord": {
    "direction": "nested",
    "deprecated": false,
    "fields": {
      "id": {
        "id": 1,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "wake_word": {
        "id": 2,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "trained_languages": {
        "id": 3,
        "type": "string",
        "repeated": true,
        "deprecated": false
      }
    }
  },
  "VoiceAssistantExternalWakeWord": {
    "direction": "nested",
    "deprecated": false,
    "fields": {
      "id": {
        "id": 1,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "wake_word": {
        "id": 2,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "trained_languages": {
        "id": 3,
        "type": "string",
        "repeated": true,
        "deprecated": false
      },
      "model_type": {
        "id": 4,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "model_size": {
        "id": 5,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "model_hash": {
        "id": 6,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "url": {
        "id": 7,
        "type": "string",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "VoiceAssistantConfigurationRequest": {
    "id": 121,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "external_wake_words": {
        "id": 1,
        "type": "VoiceAssistantExternalWakeWord",
        "repeated": true,
        "deprecated": false
      }
    }
  },
  "VoiceAssistantConfigurationResponse": {
    "id": 122,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "available_wake_words": {
        "id": 1,
        "type": "VoiceAssistantWakeWord",
        "repeated": true,
        "deprecated": false
      },
      "active_wake_words": {
        "id": 2,
        "type": "string",
        "repeated": true,
        "deprecated": false
      },
      "max_active_wake_words": {
        "id": 3,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "VoiceAssistantSetConfiguration": {
    "id": 123,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "active_wake_words": {
        "id": 1,
        "type": "string",
        "repeated": true,
        "deprecated": false
      }
    }
  },
  "ListEntitiesAlarmControlPanelResponse": {
    "id": 94,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "object_id": {
        "id": 1,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "key": {
        "id": 2,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "name": {
        "id": 3,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "icon": {
        "id": 5,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 63,
        "feature": "USE_ENTITY_ICON"
      },
      "disabled_by_default": {
        "id": 6,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "entity_category": {
        "id": 7,
        "type": "EntityCategory",
        "repeated": false,
        "deprecated": false
      },
      "supported_features": {
        "id": 8,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "requires_code": {
        "id": 9,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "requires_code_to_arm": {
        "id": 10,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 11,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "AlarmControlPanelStateResponse": {
    "id": 95,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "key": {
        "id": 1,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "state": {
        "id": 2,
        "type": "AlarmControlPanelState",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 3,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "AlarmControlPanelCommandRequest": {
    "id": 96,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "key": {
        "id": 1,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "command": {
        "id": 2,
        "type": "AlarmControlPanelStateCommand",
        "repeated": false,
        "deprecated": false
      },
      "code": {
        "id": 3,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 4,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "ListEntitiesTextResponse": {
    "id": 97,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "object_id": {
        "id": 1,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "key": {
        "id": 2,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "name": {
        "id": 3,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "icon": {
        "id": 5,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 63,
        "feature": "USE_ENTITY_ICON"
      },
      "disabled_by_default": {
        "id": 6,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "entity_category": {
        "id": 7,
        "type": "EntityCategory",
        "repeated": false,
        "deprecated": false
      },
      "min_length": {
        "id": 8,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "max_length": {
        "id": 9,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "pattern": {
        "id": 10,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "mode": {
        "id": 11,
        "type": "TextMode",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 12,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "TextStateResponse": {
    "id": 98,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "key": {
        "id": 1,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "state": {
        "id": 2,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "missing_state": {
        "id": 3,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 4,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "TextCommandRequest": {
    "id": 99,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "key": {
        "id": 1,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "state": {
        "id": 2,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 3,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "ListEntitiesDateResponse": {
    "id": 100,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "object_id": {
        "id": 1,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "key": {
        "id": 2,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "name": {
        "id": 3,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "icon": {
        "id": 5,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 63,
        "feature": "USE_ENTITY_ICON"
      },
      "disabled_by_default": {
        "id": 6,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "entity_category": {
        "id": 7,
        "type": "EntityCategory",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 8,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "DateStateResponse": {
    "id": 101,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "key": {
        "id": 1,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "missing_state": {
        "id": 2,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "year": {
        "id": 3,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "month": {
        "id": 4,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "day": {
        "id": 5,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 6,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "DateCommandRequest": {
    "id": 102,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "key": {
        "id": 1,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "year": {
        "id": 2,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "month": {
        "id": 3,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "day": {
        "id": 4,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 5,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "ListEntitiesTimeResponse": {
    "id": 103,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "object_id": {
        "id": 1,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "key": {
        "id": 2,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "name": {
        "id": 3,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "icon": {
        "id": 5,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 63,
        "feature": "USE_ENTITY_ICON"
      },
      "disabled_by_default": {
        "id": 6,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "entity_category": {
        "id": 7,
        "type": "EntityCategory",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 8,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "TimeStateResponse": {
    "id": 104,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "key": {
        "id": 1,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "missing_state": {
        "id": 2,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "hour": {
        "id": 3,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "minute": {
        "id": 4,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "second": {
        "id": 5,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 6,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "TimeCommandRequest": {
    "id": 105,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "key": {
        "id": 1,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "hour": {
        "id": 2,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "minute": {
        "id": 3,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "second": {
        "id": 4,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 5,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "ListEntitiesEventResponse": {
    "id": 107,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "object_id": {
        "id": 1,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "key": {
        "id": 2,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "name": {
        "id": 3,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "icon": {
        "id": 5,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 63,
        "feature": "USE_ENTITY_ICON"
      },
      "disabled_by_default": {
        "id": 6,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "entity_category": {
        "id": 7,
        "type": "EntityCategory",
        "repeated": false,
        "deprecated": false
      },
      "device_class": {
        "id": 8,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 47
      },
      "event_types": {
        "id": 9,
        "type": "string",
        "repeated": true,
        "deprecated": false
      },
      "device_id": {
        "id": 10,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "EventResponse": {
    "id": 108,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "key": {
        "id": 1,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "event_type": {
        "id": 2,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 3,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "ListEntitiesValveResponse": {
    "id": 109,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "object_id": {
        "id": 1,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "key": {
        "id": 2,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "name": {
        "id": 3,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "icon": {
        "id": 5,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 63,
        "feature": "USE_ENTITY_ICON"
      },
      "disabled_by_default": {
        "id": 6,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "entity_category": {
        "id": 7,
        "type": "EntityCategory",
        "repeated": false,
        "deprecated": false
      },
      "device_class": {
        "id": 8,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 47
      },
      "assumed_state": {
        "id": 9,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "supports_position": {
        "id": 10,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "supports_stop": {
        "id": 11,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 12,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "ValveStateResponse": {
    "id": 110,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "key": {
        "id": 1,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "position": {
        "id": 2,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "current_operation": {
        "id": 3,
        "type": "ValveOperation",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 4,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "ValveCommandRequest": {
    "id": 111,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "key": {
        "id": 1,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "has_position": {
        "id": 2,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "position": {
        "id": 3,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "stop": {
        "id": 4,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 5,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "ListEntitiesDateTimeResponse": {
    "id": 112,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "object_id": {
        "id": 1,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "key": {
        "id": 2,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "name": {
        "id": 3,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "icon": {
        "id": 5,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 63,
        "feature": "USE_ENTITY_ICON"
      },
      "disabled_by_default": {
        "id": 6,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "entity_category": {
        "id": 7,
        "type": "EntityCategory",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 8,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "DateTimeStateResponse": {
    "id": 113,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "key": {
        "id": 1,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "missing_state": {
        "id": 2,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "epoch_seconds": {
        "id": 3,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 4,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "DateTimeCommandRequest": {
    "id": 114,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "key": {
        "id": 1,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "epoch_seconds": {
        "id": 2,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 3,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "ListEntitiesUpdateResponse": {
    "id": 116,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "object_id": {
        "id": 1,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "key": {
        "id": 2,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "name": {
        "id": 3,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "icon": {
        "id": 5,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 63,
        "feature": "USE_ENTITY_ICON"
      },
      "disabled_by_default": {
        "id": 6,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "entity_category": {
        "id": 7,
        "type": "EntityCategory",
        "repeated": false,
        "deprecated": false
      },
      "device_class": {
        "id": 8,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 47
      },
      "device_id": {
        "id": 9,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "UpdateStateResponse": {
    "id": 117,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "key": {
        "id": 1,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "missing_state": {
        "id": 2,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "in_progress": {
        "id": 3,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "has_progress": {
        "id": 4,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "progress": {
        "id": 5,
        "type": "float",
        "repeated": false,
        "deprecated": false
      },
      "current_version": {
        "id": 6,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "latest_version": {
        "id": 7,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "title": {
        "id": 8,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "release_summary": {
        "id": 9,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "release_url": {
        "id": 10,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 11,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "UpdateCommandRequest": {
    "id": 118,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "key": {
        "id": 1,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "command": {
        "id": 2,
        "type": "UpdateCommand",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 3,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      }
    }
  },
  "ZWaveProxyFrame": {
    "id": 128,
    "direction": "both",
    "deprecated": false,
    "fields": {
      "data": {
        "id": 1,
        "type": "bytes",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "ZWaveProxyRequest": {
    "id": 129,
    "direction": "both",
    "deprecated": false,
    "fields": {
      "type": {
        "id": 1,
        "type": "ZWaveProxyRequestType",
        "repeated": false,
        "deprecated": false
      },
      "data": {
        "id": 2,
        "type": "bytes",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "ZWaveProxyRequestResponse": {
    "id": 151,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "type": {
        "id": 1,
        "type": "ZWaveProxyRequestType",
        "repeated": false,
        "deprecated": false
      },
      "status": {
        "id": 2,
        "type": "ZWaveProxyStatus",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "ListEntitiesInfraredResponse": {
    "id": 135,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "object_id": {
        "id": 1,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "key": {
        "id": 2,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "name": {
        "id": 3,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "icon": {
        "id": 4,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 63,
        "feature": "USE_ENTITY_ICON"
      },
      "disabled_by_default": {
        "id": 5,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "entity_category": {
        "id": 6,
        "type": "EntityCategory",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 7,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      },
      "capabilities": {
        "id": 8,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "receiver_frequency": {
        "id": 9,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "InfraredRFTransmitRawTimingsRequest": {
    "id": 136,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "device_id": {
        "id": 1,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      },
      "key": {
        "id": 2,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "carrier_frequency": {
        "id": 3,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "repeat_count": {
        "id": 4,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "timings": {
        "id": 5,
        "type": "sint32",
        "repeated": true,
        "deprecated": false
      },
      "modulation": {
        "id": 6,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "InfraredRFReceiveEvent": {
    "id": 137,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "device_id": {
        "id": 1,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      },
      "key": {
        "id": 2,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "timings": {
        "id": 3,
        "type": "sint32",
        "repeated": true,
        "deprecated": false
      }
    }
  },
  "InfraredRFTransmitCompleteResponse": {
    "id": 153,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "device_id": {
        "id": 1,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      },
      "key": {
        "id": 2,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "success": {
        "id": 3,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "ListEntitiesRadioFrequencyResponse": {
    "id": 148,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "object_id": {
        "id": 1,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "key": {
        "id": 2,
        "type": "fixed32",
        "repeated": false,
        "deprecated": false
      },
      "name": {
        "id": 3,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 120
      },
      "icon": {
        "id": 4,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 63,
        "feature": "USE_ENTITY_ICON"
      },
      "disabled_by_default": {
        "id": 5,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "entity_category": {
        "id": 6,
        "type": "EntityCategory",
        "repeated": false,
        "deprecated": false
      },
      "device_id": {
        "id": 7,
        "type": "uint32",
        "repeated": false,
        "deprecated": false,
        "feature": "USE_DEVICES"
      },
      "capabilities": {
        "id": 8,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "frequency_min": {
        "id": 9,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "frequency_max": {
        "id": 10,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "supported_modulations": {
        "id": 11,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "SerialProxyConfigureRequest": {
    "id": 138,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "instance": {
        "id": 1,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "baudrate": {
        "id": 2,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "flow_control": {
        "id": 3,
        "type": "bool",
        "repeated": false,
        "deprecated": false
      },
      "parity": {
        "id": 4,
        "type": "SerialProxyParity",
        "repeated": false,
        "deprecated": false
      },
      "stop_bits": {
        "id": 5,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "data_size": {
        "id": 6,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "SerialProxyDataReceived": {
    "id": 139,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "instance": {
        "id": 1,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "data": {
        "id": 2,
        "type": "bytes",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "SerialProxyWriteRequest": {
    "id": 140,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "instance": {
        "id": 1,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "data": {
        "id": 2,
        "type": "bytes",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "SerialProxySetModemPinsRequest": {
    "id": 141,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "instance": {
        "id": 1,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "line_states": {
        "id": 2,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "SerialProxyGetModemPinsRequest": {
    "id": 142,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "instance": {
        "id": 1,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "SerialProxyGetModemPinsResponse": {
    "id": 143,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "instance": {
        "id": 1,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "line_states": {
        "id": 2,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "status": {
        "id": 3,
        "type": "SerialProxyStatus",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "SerialProxyRequest": {
    "id": 144,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "instance": {
        "id": 1,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "type": {
        "id": 2,
        "type": "SerialProxyRequestType",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "SerialProxyRequestResponse": {
    "id": 147,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "instance": {
        "id": 1,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "type": {
        "id": 2,
        "type": "SerialProxyRequestType",
        "repeated": false,
        "deprecated": false
      },
      "status": {
        "id": 3,
        "type": "SerialProxyStatus",
        "repeated": false,
        "deprecated": false
      },
      "error_message": {
        "id": 4,
        "type": "string",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "SerialProxySetModeRequest": {
    "id": 152,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "instance": {
        "id": 1,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "mode": {
        "id": 2,
        "type": "SerialProxyMode",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "SubscribeSerialProxyIdentityRequest": {
    "id": 154,
    "direction": "client",
    "deprecated": false,
    "fields": {}
  },
  "UsbDeviceDescriptor": {
    "direction": "nested",
    "deprecated": false,
    "fields": {
      "vendor_id": {
        "id": 1,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "product_id": {
        "id": 2,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "bcd_device": {
        "id": 3,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "interface_number": {
        "id": 4,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "interface_class": {
        "id": 5,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "port_number": {
        "id": 6,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "SerialProxyIdentity": {
    "id": 155,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "instance": {
        "id": 1,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "source": {
        "id": 2,
        "type": "SerialProxyIdentitySource",
        "repeated": false,
        "deprecated": false
      },
      "flags": {
        "id": 3,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "manufacturer": {
        "id": 4,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "product": {
        "id": 5,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "serial_number": {
        "id": 6,
        "type": "string",
        "repeated": false,
        "deprecated": false
      },
      "usb": {
        "id": 7,
        "type": "UsbDeviceDescriptor",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "BluetoothSetConnectionParamsRequest": {
    "id": 145,
    "direction": "client",
    "deprecated": false,
    "fields": {
      "address": {
        "id": 1,
        "type": "uint64",
        "repeated": false,
        "deprecated": false
      },
      "min_interval": {
        "id": 2,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "max_interval": {
        "id": 3,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "latency": {
        "id": 4,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      },
      "timeout": {
        "id": 5,
        "type": "uint32",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "BluetoothSetConnectionParamsResponse": {
    "id": 146,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "address": {
        "id": 1,
        "type": "uint64",
        "repeated": false,
        "deprecated": false
      },
      "error": {
        "id": 2,
        "type": "int32",
        "repeated": false,
        "deprecated": false
      }
    }
  },
  "SendspinPairingTokenRequest": {
    "id": 159,
    "direction": "client",
    "deprecated": false,
    "fields": {}
  },
  "SendspinPairingTokenResponse": {
    "id": 160,
    "direction": "server",
    "deprecated": false,
    "fields": {
      "status": {
        "id": 1,
        "type": "SendspinPairingTokenStatus",
        "repeated": false,
        "deprecated": false
      },
      "token": {
        "id": 2,
        "type": "string",
        "repeated": false,
        "deprecated": false,
        "maxLength": 127
      }
    }
  }
} as const;
for(const e of Object.values(esphomeNativeEnums))Object.freeze(e);Object.freeze(esphomeNativeEnums);for(const s of Object.values(esphomeNativeSchemas)){for(const f of Object.values(s.fields))Object.freeze(f);Object.freeze(s.fields);Object.freeze(s);}Object.freeze(esphomeNativeSchemas);
