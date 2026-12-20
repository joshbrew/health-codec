/** Native HelloRequest;message ID1,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface HelloRequest {
    /** Wire field1,string. */ readonly client_info?: string;
    /** Wire field2,uint32. */ readonly api_version_major?: number;
    /** Wire field3,uint32. */ readonly api_version_minor?: number;
    /** Wire field4,bool. Emitted when USE_API_OUTGOING_CONNECTION is compiled. */ readonly outgoing_connection_target?: boolean;
}
/** Native HelloResponse;message ID2,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface HelloResponse {
    /** Wire field1,uint32. */ readonly api_version_major?: number;
    /** Wire field2,uint32. */ readonly api_version_minor?: number;
    /** Wire field3,string. Firmware-declared maximum 32 bytes;not a transport framing limit. */ readonly server_info?: string;
    /** Wire field4,string. Firmware-declared maximum 31 bytes;not a transport framing limit. */ readonly name?: string;
}
/** Native AuthenticationRequest;message ID3,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. Declared deprecated by the upstream schema;not a supported login workflow. */
export interface AuthenticationRequest {
    /** Wire field1,string. */ readonly password?: string;
}
/** Native AuthenticationResponse;message ID4,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. Declared deprecated by the upstream schema;not a supported login workflow. */
export interface AuthenticationResponse {
    /** Wire field1,bool. */ readonly invalid_password?: boolean;
}
/** Native DisconnectRequest;message ID5,direction both. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface DisconnectRequest {
    /** Wire field1,DisconnectReason. Known values:esphomeNativeEnums.DisconnectReason;unknown numeric values remain valid. */ readonly reason?: number;
}
/** Native DisconnectResponse;message ID6,direction both. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface DisconnectResponse {
}
/** Native PingRequest;message ID7,direction both. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface PingRequest {
}
/** Native PingResponse;message ID8,direction both. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface PingResponse {
}
/** Native DeviceInfoRequest;message ID9,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface DeviceInfoRequest {
}
/** Native AreaInfo;nested structure. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface AreaInfo {
    /** Wire field1,uint32. */ readonly area_id?: number;
    /** Wire field2,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly name?: string;
}
/** Native DeviceInfo;nested structure. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface DeviceInfo {
    /** Wire field1,uint32. */ readonly device_id?: number;
    /** Wire field2,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly name?: string;
    /** Wire field3,uint32. */ readonly area_id?: number;
}
/** Native SerialProxyInfo;nested structure. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface SerialProxyInfo {
    /** Wire field1,string. */ readonly name?: string;
    /** Wire field2,SerialProxyPortType. Known values:esphomeNativeEnums.SerialProxyPortType;unknown numeric values remain valid. */ readonly port_type?: number;
    /** Wire field3,uint32. */ readonly configured_line_states?: number;
}
/** Native DeviceInfoResponse;message ID10,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface DeviceInfoResponse {
    /** Wire field1,bool. Upstream deprecated field. */ readonly uses_password?: boolean;
    /** Wire field2,string. Firmware-declared maximum 31 bytes;not a transport framing limit. */ readonly name?: string;
    /** Wire field3,string. Firmware-declared maximum 17 bytes;not a transport framing limit. */ readonly mac_address?: string;
    /** Wire field4,string. Firmware-declared maximum 32 bytes;not a transport framing limit. */ readonly esphome_version?: string;
    /** Wire field5,string. Firmware-declared maximum 25 bytes;not a transport framing limit. */ readonly compilation_time?: string;
    /** Wire field6,string. Firmware-declared maximum 127 bytes;not a transport framing limit. */ readonly model?: string;
    /** Wire field7,bool. Emitted when USE_DEEP_SLEEP is compiled. */ readonly has_deep_sleep?: boolean;
    /** Wire field8,string. Firmware-declared maximum 127 bytes;not a transport framing limit. Emitted when ESPHOME_PROJECT_NAME is compiled. */ readonly project_name?: string;
    /** Wire field9,string. Firmware-declared maximum 127 bytes;not a transport framing limit. Emitted when ESPHOME_PROJECT_NAME is compiled. */ readonly project_version?: string;
    /** Wire field10,uint32. Emitted when USE_WEBSERVER is compiled. */ readonly webserver_port?: number;
    /** Wire field11,uint32. Emitted when USE_BLUETOOTH_PROXY is compiled. Upstream deprecated field. */ readonly legacy_bluetooth_proxy_version?: number;
    /** Wire field15,uint32. Emitted when USE_BLUETOOTH_PROXY is compiled. */ readonly bluetooth_proxy_feature_flags?: number;
    /** Wire field12,string. Firmware-declared maximum 20 bytes;not a transport framing limit. */ readonly manufacturer?: string;
    /** Wire field13,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly friendly_name?: string;
    /** Wire field14,uint32. Emitted when USE_VOICE_ASSISTANT is compiled. Upstream deprecated field. */ readonly legacy_voice_assistant_version?: number;
    /** Wire field17,uint32. Emitted when USE_VOICE_ASSISTANT is compiled. */ readonly voice_assistant_feature_flags?: number;
    /** Wire field16,string. Firmware-declared maximum 120 bytes;not a transport framing limit. Emitted when USE_AREAS is compiled. */ readonly suggested_area?: string;
    /** Wire field18,string. Firmware-declared maximum 17 bytes;not a transport framing limit. Emitted when USE_BLUETOOTH_PROXY is compiled. */ readonly bluetooth_mac_address?: string;
    /** Wire field19,bool. Emitted when USE_API_NOISE is compiled. */ readonly api_encryption_supported?: boolean;
    /** Wire field20,DeviceInfo,repeated (packed or unpacked input accepted). Emitted when USE_DEVICES is compiled. */ readonly devices?: readonly DeviceInfo[];
    /** Wire field21,AreaInfo,repeated (packed or unpacked input accepted). Emitted when USE_AREAS is compiled. */ readonly areas?: readonly AreaInfo[];
    /** Wire field22,AreaInfo. Emitted when USE_AREAS is compiled. */ readonly area?: AreaInfo;
    /** Wire field23,uint32. Emitted when USE_ZWAVE_PROXY is compiled. */ readonly zwave_proxy_feature_flags?: number;
    /** Wire field24,uint32. Emitted when USE_ZWAVE_PROXY is compiled. */ readonly zwave_home_id?: number;
    /** Wire field25,SerialProxyInfo,repeated (packed or unpacked input accepted). Emitted when USE_SERIAL_PROXY is compiled. */ readonly serial_proxies?: readonly SerialProxyInfo[];
    /** Wire field26,bool. Emitted when USE_API_NOISE is compiled. */ readonly api_encryption_provisionable?: boolean;
    /** Wire field27,bool. Emitted when USE_API_OUTGOING_CONNECTION is compiled. */ readonly api_outgoing_connection_supported?: boolean;
}
/** Native DeviceCapabilitiesRequest;message ID149,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface DeviceCapabilitiesRequest {
}
/** Native BluetoothProxyCapabilities;nested structure. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface BluetoothProxyCapabilities {
    /** Wire field1,uint32. */ readonly feature_flags?: number;
    /** Wire field2,string. Firmware-declared maximum 17 bytes;not a transport framing limit. */ readonly mac_address?: string;
}
/** Native VoiceAssistantCapabilities;nested structure. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface VoiceAssistantCapabilities {
    /** Wire field1,uint32. */ readonly feature_flags?: number;
}
/** Native ZWaveProxyCapabilities;nested structure. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface ZWaveProxyCapabilities {
    /** Wire field1,uint32. */ readonly feature_flags?: number;
    /** Wire field2,uint32. */ readonly home_id?: number;
}
/** Native WizardCapabilities;nested structure. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface WizardCapabilities {
    /** Wire field1,bool. */ readonly configured?: boolean;
}
/** Native SendspinCapabilities;nested structure. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface SendspinCapabilities {
    /** Wire field1,uint32. */ readonly feature_flags?: number;
    /** Wire field2,string. Firmware-declared maximum 43 bytes;not a transport framing limit. */ readonly client_id?: string;
}
/** Native DeviceCapabilitiesResponse;message ID150,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface DeviceCapabilitiesResponse {
    /** Wire field1,BluetoothProxyCapabilities. Emitted when USE_BLUETOOTH_PROXY is compiled. */ readonly bluetooth_proxy?: BluetoothProxyCapabilities;
    /** Wire field2,VoiceAssistantCapabilities. Emitted when USE_VOICE_ASSISTANT is compiled. */ readonly voice_assistant?: VoiceAssistantCapabilities;
    /** Wire field3,ZWaveProxyCapabilities. Emitted when USE_ZWAVE_PROXY is compiled. */ readonly zwave_proxy?: ZWaveProxyCapabilities;
    /** Wire field4,SerialProxyInfo,repeated (packed or unpacked input accepted). Emitted when USE_SERIAL_PROXY is compiled. */ readonly serial_proxies?: readonly SerialProxyInfo[];
    /** Wire field5,WizardCapabilities. Emitted when USE_API_WIZARD is compiled. */ readonly wizard?: WizardCapabilities;
    /** Wire field6,SendspinCapabilities. Emitted when USE_SENDSPIN is compiled. */ readonly sendspin?: SendspinCapabilities;
}
/** Native DeviceWizardRequest;message ID156,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface DeviceWizardRequest {
}
/** Native DeviceWizardResponse;message ID157,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface DeviceWizardResponse {
    /** Wire field1,bytes. */ readonly data?: Uint8Array;
}
/** Native WizardInputSetRequest;message ID158,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface WizardInputSetRequest {
    /** Wire field1,fixed32. */ readonly key?: number;
    /** Wire field2,string. Firmware-declared maximum 4095 bytes;not a transport framing limit. */ readonly entity_id?: string;
}
/** Native ListEntitiesRequest;message ID11,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface ListEntitiesRequest {
}
/** Native ListEntitiesDoneResponse;message ID19,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface ListEntitiesDoneResponse {
}
/** Native SubscribeStatesRequest;message ID20,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface SubscribeStatesRequest {
}
/** Native ListEntitiesBinarySensorResponse;message ID12,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface ListEntitiesBinarySensorResponse {
    /** Wire field1,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly object_id?: string;
    /** Wire field2,fixed32. */ readonly key?: number;
    /** Wire field3,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly name?: string;
    /** Wire field5,string. Firmware-declared maximum 47 bytes;not a transport framing limit. */ readonly device_class?: string;
    /** Wire field6,bool. */ readonly is_status_binary_sensor?: boolean;
    /** Wire field7,bool. */ readonly disabled_by_default?: boolean;
    /** Wire field8,string. Firmware-declared maximum 63 bytes;not a transport framing limit. Emitted when USE_ENTITY_ICON is compiled. */ readonly icon?: string;
    /** Wire field9,EntityCategory. Known values:esphomeNativeEnums.EntityCategory;unknown numeric values remain valid. */ readonly entity_category?: number;
    /** Wire field10,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native BinarySensorStateResponse;message ID21,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface BinarySensorStateResponse {
    /** Wire field1,fixed32. */ readonly key?: number;
    /** Wire field2,bool. */ readonly state?: boolean;
    /** Wire field3,bool. */ readonly missing_state?: boolean;
    /** Wire field4,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native ListEntitiesCoverResponse;message ID13,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface ListEntitiesCoverResponse {
    /** Wire field1,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly object_id?: string;
    /** Wire field2,fixed32. */ readonly key?: number;
    /** Wire field3,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly name?: string;
    /** Wire field5,bool. */ readonly assumed_state?: boolean;
    /** Wire field6,bool. */ readonly supports_position?: boolean;
    /** Wire field7,bool. */ readonly supports_tilt?: boolean;
    /** Wire field8,string. Firmware-declared maximum 47 bytes;not a transport framing limit. */ readonly device_class?: string;
    /** Wire field9,bool. */ readonly disabled_by_default?: boolean;
    /** Wire field10,string. Firmware-declared maximum 63 bytes;not a transport framing limit. Emitted when USE_ENTITY_ICON is compiled. */ readonly icon?: string;
    /** Wire field11,EntityCategory. Known values:esphomeNativeEnums.EntityCategory;unknown numeric values remain valid. */ readonly entity_category?: number;
    /** Wire field12,bool. */ readonly supports_stop?: boolean;
    /** Wire field13,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native CoverStateResponse;message ID22,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface CoverStateResponse {
    /** Wire field1,fixed32. */ readonly key?: number;
    /** Wire field2,LegacyCoverState. Upstream deprecated field. Known values:esphomeNativeEnums.LegacyCoverState;unknown numeric values remain valid. */ readonly legacy_state?: number;
    /** Wire field3,float. */ readonly position?: number;
    /** Wire field4,float. */ readonly tilt?: number;
    /** Wire field5,CoverOperation. Known values:esphomeNativeEnums.CoverOperation;unknown numeric values remain valid. */ readonly current_operation?: number;
    /** Wire field6,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native CoverCommandRequest;message ID30,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface CoverCommandRequest {
    /** Wire field1,fixed32. */ readonly key?: number;
    /** Wire field2,bool. Upstream deprecated field. */ readonly has_legacy_command?: boolean;
    /** Wire field3,LegacyCoverCommand. Upstream deprecated field. Known values:esphomeNativeEnums.LegacyCoverCommand;unknown numeric values remain valid. */ readonly legacy_command?: number;
    /** Wire field4,bool. */ readonly has_position?: boolean;
    /** Wire field5,float. */ readonly position?: number;
    /** Wire field6,bool. */ readonly has_tilt?: boolean;
    /** Wire field7,float. */ readonly tilt?: number;
    /** Wire field8,bool. */ readonly stop?: boolean;
    /** Wire field9,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native ListEntitiesFanResponse;message ID14,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface ListEntitiesFanResponse {
    /** Wire field1,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly object_id?: string;
    /** Wire field2,fixed32. */ readonly key?: number;
    /** Wire field3,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly name?: string;
    /** Wire field5,bool. */ readonly supports_oscillation?: boolean;
    /** Wire field6,bool. */ readonly supports_speed?: boolean;
    /** Wire field7,bool. */ readonly supports_direction?: boolean;
    /** Wire field8,int32. */ readonly supported_speed_count?: number;
    /** Wire field9,bool. */ readonly disabled_by_default?: boolean;
    /** Wire field10,string. Firmware-declared maximum 63 bytes;not a transport framing limit. Emitted when USE_ENTITY_ICON is compiled. */ readonly icon?: string;
    /** Wire field11,EntityCategory. Known values:esphomeNativeEnums.EntityCategory;unknown numeric values remain valid. */ readonly entity_category?: number;
    /** Wire field12,string,repeated (packed or unpacked input accepted). */ readonly supported_preset_modes?: readonly string[];
    /** Wire field13,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native FanStateResponse;message ID23,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface FanStateResponse {
    /** Wire field1,fixed32. */ readonly key?: number;
    /** Wire field2,bool. */ readonly state?: boolean;
    /** Wire field3,bool. */ readonly oscillating?: boolean;
    /** Wire field4,FanSpeed. Upstream deprecated field. Known values:esphomeNativeEnums.FanSpeed;unknown numeric values remain valid. */ readonly speed?: number;
    /** Wire field5,FanDirection. Known values:esphomeNativeEnums.FanDirection;unknown numeric values remain valid. */ readonly direction?: number;
    /** Wire field6,int32. */ readonly speed_level?: number;
    /** Wire field7,string. */ readonly preset_mode?: string;
    /** Wire field8,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native FanCommandRequest;message ID31,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface FanCommandRequest {
    /** Wire field1,fixed32. */ readonly key?: number;
    /** Wire field2,bool. */ readonly has_state?: boolean;
    /** Wire field3,bool. */ readonly state?: boolean;
    /** Wire field4,bool. Upstream deprecated field. */ readonly has_speed?: boolean;
    /** Wire field5,FanSpeed. Upstream deprecated field. Known values:esphomeNativeEnums.FanSpeed;unknown numeric values remain valid. */ readonly speed?: number;
    /** Wire field6,bool. */ readonly has_oscillating?: boolean;
    /** Wire field7,bool. */ readonly oscillating?: boolean;
    /** Wire field8,bool. */ readonly has_direction?: boolean;
    /** Wire field9,FanDirection. Known values:esphomeNativeEnums.FanDirection;unknown numeric values remain valid. */ readonly direction?: number;
    /** Wire field10,bool. */ readonly has_speed_level?: boolean;
    /** Wire field11,int32. */ readonly speed_level?: number;
    /** Wire field12,bool. */ readonly has_preset_mode?: boolean;
    /** Wire field13,string. */ readonly preset_mode?: string;
    /** Wire field14,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native ListEntitiesLightResponse;message ID15,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface ListEntitiesLightResponse {
    /** Wire field1,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly object_id?: string;
    /** Wire field2,fixed32. */ readonly key?: number;
    /** Wire field3,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly name?: string;
    /** Wire field12,ColorMode,repeated (packed or unpacked input accepted). Known values:esphomeNativeEnums.ColorMode;unknown numeric values remain valid. */ readonly supported_color_modes?: readonly number[];
    /** Wire field5,bool. Upstream deprecated field. */ readonly legacy_supports_brightness?: boolean;
    /** Wire field6,bool. Upstream deprecated field. */ readonly legacy_supports_rgb?: boolean;
    /** Wire field7,bool. Upstream deprecated field. */ readonly legacy_supports_white_value?: boolean;
    /** Wire field8,bool. Upstream deprecated field. */ readonly legacy_supports_color_temperature?: boolean;
    /** Wire field9,float. */ readonly min_mireds?: number;
    /** Wire field10,float. */ readonly max_mireds?: number;
    /** Wire field11,string,repeated (packed or unpacked input accepted). */ readonly effects?: readonly string[];
    /** Wire field13,bool. */ readonly disabled_by_default?: boolean;
    /** Wire field14,string. Firmware-declared maximum 63 bytes;not a transport framing limit. Emitted when USE_ENTITY_ICON is compiled. */ readonly icon?: string;
    /** Wire field15,EntityCategory. Known values:esphomeNativeEnums.EntityCategory;unknown numeric values remain valid. */ readonly entity_category?: number;
    /** Wire field16,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native LightStateResponse;message ID24,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface LightStateResponse {
    /** Wire field1,fixed32. */ readonly key?: number;
    /** Wire field2,bool. */ readonly state?: boolean;
    /** Wire field3,float. */ readonly brightness?: number;
    /** Wire field11,ColorMode. Known values:esphomeNativeEnums.ColorMode;unknown numeric values remain valid. */ readonly color_mode?: number;
    /** Wire field10,float. */ readonly color_brightness?: number;
    /** Wire field4,float. */ readonly red?: number;
    /** Wire field5,float. */ readonly green?: number;
    /** Wire field6,float. */ readonly blue?: number;
    /** Wire field7,float. */ readonly white?: number;
    /** Wire field8,float. */ readonly color_temperature?: number;
    /** Wire field12,float. */ readonly cold_white?: number;
    /** Wire field13,float. */ readonly warm_white?: number;
    /** Wire field9,string. */ readonly effect?: string;
    /** Wire field14,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native LightCommandRequest;message ID32,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface LightCommandRequest {
    /** Wire field1,fixed32. */ readonly key?: number;
    /** Wire field2,bool. */ readonly has_state?: boolean;
    /** Wire field3,bool. */ readonly state?: boolean;
    /** Wire field4,bool. */ readonly has_brightness?: boolean;
    /** Wire field5,float. */ readonly brightness?: number;
    /** Wire field22,bool. */ readonly has_color_mode?: boolean;
    /** Wire field23,ColorMode. Known values:esphomeNativeEnums.ColorMode;unknown numeric values remain valid. */ readonly color_mode?: number;
    /** Wire field20,bool. */ readonly has_color_brightness?: boolean;
    /** Wire field21,float. */ readonly color_brightness?: number;
    /** Wire field6,bool. */ readonly has_rgb?: boolean;
    /** Wire field7,float. */ readonly red?: number;
    /** Wire field8,float. */ readonly green?: number;
    /** Wire field9,float. */ readonly blue?: number;
    /** Wire field10,bool. */ readonly has_white?: boolean;
    /** Wire field11,float. */ readonly white?: number;
    /** Wire field12,bool. */ readonly has_color_temperature?: boolean;
    /** Wire field13,float. */ readonly color_temperature?: number;
    /** Wire field24,bool. */ readonly has_cold_white?: boolean;
    /** Wire field25,float. */ readonly cold_white?: number;
    /** Wire field26,bool. */ readonly has_warm_white?: boolean;
    /** Wire field27,float. */ readonly warm_white?: number;
    /** Wire field14,bool. */ readonly has_transition_length?: boolean;
    /** Wire field15,uint32. */ readonly transition_length?: number;
    /** Wire field16,bool. */ readonly has_flash_length?: boolean;
    /** Wire field17,uint32. */ readonly flash_length?: number;
    /** Wire field18,bool. */ readonly has_effect?: boolean;
    /** Wire field19,string. */ readonly effect?: string;
    /** Wire field28,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native ListEntitiesSensorResponse;message ID16,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface ListEntitiesSensorResponse {
    /** Wire field1,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly object_id?: string;
    /** Wire field2,fixed32. */ readonly key?: number;
    /** Wire field3,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly name?: string;
    /** Wire field5,string. Firmware-declared maximum 63 bytes;not a transport framing limit. Emitted when USE_ENTITY_ICON is compiled. */ readonly icon?: string;
    /** Wire field6,string. Firmware-declared maximum 63 bytes;not a transport framing limit. */ readonly unit_of_measurement?: string;
    /** Wire field7,int32. */ readonly accuracy_decimals?: number;
    /** Wire field8,bool. */ readonly force_update?: boolean;
    /** Wire field9,string. Firmware-declared maximum 47 bytes;not a transport framing limit. */ readonly device_class?: string;
    /** Wire field10,SensorStateClass. Known values:esphomeNativeEnums.SensorStateClass;unknown numeric values remain valid. */ readonly state_class?: number;
    /** Wire field11,SensorLastResetType. Upstream deprecated field. Known values:esphomeNativeEnums.SensorLastResetType;unknown numeric values remain valid. */ readonly legacy_last_reset_type?: number;
    /** Wire field12,bool. */ readonly disabled_by_default?: boolean;
    /** Wire field13,EntityCategory. Known values:esphomeNativeEnums.EntityCategory;unknown numeric values remain valid. */ readonly entity_category?: number;
    /** Wire field14,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native SensorStateResponse;message ID25,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface SensorStateResponse {
    /** Wire field1,fixed32. */ readonly key?: number;
    /** Wire field2,float. */ readonly state?: number;
    /** Wire field3,bool. */ readonly missing_state?: boolean;
    /** Wire field4,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native ListEntitiesSwitchResponse;message ID17,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface ListEntitiesSwitchResponse {
    /** Wire field1,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly object_id?: string;
    /** Wire field2,fixed32. */ readonly key?: number;
    /** Wire field3,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly name?: string;
    /** Wire field5,string. Firmware-declared maximum 63 bytes;not a transport framing limit. Emitted when USE_ENTITY_ICON is compiled. */ readonly icon?: string;
    /** Wire field6,bool. */ readonly assumed_state?: boolean;
    /** Wire field7,bool. */ readonly disabled_by_default?: boolean;
    /** Wire field8,EntityCategory. Known values:esphomeNativeEnums.EntityCategory;unknown numeric values remain valid. */ readonly entity_category?: number;
    /** Wire field9,string. Firmware-declared maximum 47 bytes;not a transport framing limit. */ readonly device_class?: string;
    /** Wire field10,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native SwitchStateResponse;message ID26,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface SwitchStateResponse {
    /** Wire field1,fixed32. */ readonly key?: number;
    /** Wire field2,bool. */ readonly state?: boolean;
    /** Wire field3,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
    /** Wire field4,bool. */ readonly missing_state?: boolean;
}
/** Native SwitchCommandRequest;message ID33,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface SwitchCommandRequest {
    /** Wire field1,fixed32. */ readonly key?: number;
    /** Wire field2,bool. */ readonly state?: boolean;
    /** Wire field3,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native ListEntitiesTextSensorResponse;message ID18,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface ListEntitiesTextSensorResponse {
    /** Wire field1,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly object_id?: string;
    /** Wire field2,fixed32. */ readonly key?: number;
    /** Wire field3,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly name?: string;
    /** Wire field5,string. Firmware-declared maximum 63 bytes;not a transport framing limit. Emitted when USE_ENTITY_ICON is compiled. */ readonly icon?: string;
    /** Wire field6,bool. */ readonly disabled_by_default?: boolean;
    /** Wire field7,EntityCategory. Known values:esphomeNativeEnums.EntityCategory;unknown numeric values remain valid. */ readonly entity_category?: number;
    /** Wire field8,string. Firmware-declared maximum 47 bytes;not a transport framing limit. */ readonly device_class?: string;
    /** Wire field9,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native TextSensorStateResponse;message ID27,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface TextSensorStateResponse {
    /** Wire field1,fixed32. */ readonly key?: number;
    /** Wire field2,string. */ readonly state?: string;
    /** Wire field3,bool. */ readonly missing_state?: boolean;
    /** Wire field4,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native SubscribeLogsRequest;message ID28,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface SubscribeLogsRequest {
    /** Wire field1,LogLevel. Known values:esphomeNativeEnums.LogLevel;unknown numeric values remain valid. */ readonly level?: number;
    /** Wire field2,bool. */ readonly dump_config?: boolean;
}
/** Native SubscribeLogsResponse;message ID29,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface SubscribeLogsResponse {
    /** Wire field1,LogLevel. Known values:esphomeNativeEnums.LogLevel;unknown numeric values remain valid. */ readonly level?: number;
    /** Wire field3,bytes. */ readonly message?: Uint8Array;
}
/** Native NoiseEncryptionSetKeyRequest;message ID124,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface NoiseEncryptionSetKeyRequest {
    /** Wire field1,bytes. */ readonly key?: Uint8Array;
}
/** Native NoiseEncryptionSetKeyResponse;message ID125,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface NoiseEncryptionSetKeyResponse {
    /** Wire field1,bool. */ readonly success?: boolean;
}
/** Native SubscribeHomeassistantServicesRequest;message ID34,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface SubscribeHomeassistantServicesRequest {
}
/** Native HomeassistantServiceMap;nested structure. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface HomeassistantServiceMap {
    /** Wire field1,string. */ readonly key?: string;
    /** Wire field2,string. */ readonly value?: string;
}
/** Native HomeassistantActionRequest;message ID35,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface HomeassistantActionRequest {
    /** Wire field1,string. */ readonly service?: string;
    /** Wire field2,HomeassistantServiceMap,repeated (packed or unpacked input accepted). */ readonly data?: readonly HomeassistantServiceMap[];
    /** Wire field3,HomeassistantServiceMap,repeated (packed or unpacked input accepted). */ readonly data_template?: readonly HomeassistantServiceMap[];
    /** Wire field4,HomeassistantServiceMap,repeated (packed or unpacked input accepted). */ readonly variables?: readonly HomeassistantServiceMap[];
    /** Wire field5,bool. */ readonly is_event?: boolean;
    /** Wire field6,uint32. Emitted when USE_API_HOMEASSISTANT_ACTION_RESPONSES is compiled. */ readonly call_id?: number;
    /** Wire field7,bool. Emitted when USE_API_HOMEASSISTANT_ACTION_RESPONSES_JSON is compiled. */ readonly wants_response?: boolean;
    /** Wire field8,string. Emitted when USE_API_HOMEASSISTANT_ACTION_RESPONSES_JSON is compiled. */ readonly response_template?: string;
}
/** Native HomeassistantActionResponse;message ID130,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface HomeassistantActionResponse {
    /** Wire field1,uint32. */ readonly call_id?: number;
    /** Wire field2,bool. */ readonly success?: boolean;
    /** Wire field3,string. */ readonly error_message?: string;
    /** Wire field4,bytes. Emitted when USE_API_HOMEASSISTANT_ACTION_RESPONSES_JSON is compiled. */ readonly response_data?: Uint8Array;
}
/** Native SubscribeHomeAssistantStatesRequest;message ID38,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface SubscribeHomeAssistantStatesRequest {
}
/** Native SubscribeHomeAssistantStateResponse;message ID39,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface SubscribeHomeAssistantStateResponse {
    /** Wire field1,string. */ readonly entity_id?: string;
    /** Wire field2,string. */ readonly attribute?: string;
    /** Wire field3,bool. */ readonly once?: boolean;
}
/** Native HomeAssistantStateResponse;message ID40,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface HomeAssistantStateResponse {
    /** Wire field1,string. */ readonly entity_id?: string;
    /** Wire field2,string. */ readonly state?: string;
    /** Wire field3,string. */ readonly attribute?: string;
}
/** Native GetTimeRequest;message ID36,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface GetTimeRequest {
}
/** Native DSTRule;nested structure. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface DSTRule {
    /** Wire field1,sint32. */ readonly time_seconds?: number;
    /** Wire field2,uint32. */ readonly day?: number;
    /** Wire field3,DSTRuleType. Known values:esphomeNativeEnums.DSTRuleType;unknown numeric values remain valid. */ readonly type?: number;
    /** Wire field4,uint32. */ readonly month?: number;
    /** Wire field5,uint32. */ readonly week?: number;
    /** Wire field6,uint32. */ readonly day_of_week?: number;
}
/** Native ParsedTimezone;nested structure. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface ParsedTimezone {
    /** Wire field1,sint32. */ readonly std_offset_seconds?: number;
    /** Wire field2,sint32. */ readonly dst_offset_seconds?: number;
    /** Wire field3,DSTRule. */ readonly dst_start?: DSTRule;
    /** Wire field4,DSTRule. */ readonly dst_end?: DSTRule;
}
/** Native GetTimeResponse;message ID37,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface GetTimeResponse {
    /** Wire field1,fixed32. */ readonly epoch_seconds?: number;
    /** Wire field2,string. Upstream deprecated field. */ readonly timezone?: string;
    /** Wire field3,ParsedTimezone. */ readonly parsed_timezone?: ParsedTimezone;
}
/** Native ListEntitiesServicesArgument;nested structure. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface ListEntitiesServicesArgument {
    /** Wire field1,string. */ readonly name?: string;
    /** Wire field2,ServiceArgType. Known values:esphomeNativeEnums.ServiceArgType;unknown numeric values remain valid. */ readonly type?: number;
    /** Wire field3,string. Emitted when USE_API_USER_DEFINED_ACTION_METADATA is compiled. */ readonly description?: string;
    /** Wire field4,string. Emitted when USE_API_USER_DEFINED_ACTION_METADATA is compiled. */ readonly example?: string;
}
/** Native ListEntitiesServicesResponse;message ID41,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface ListEntitiesServicesResponse {
    /** Wire field1,string. */ readonly name?: string;
    /** Wire field2,fixed32. */ readonly key?: number;
    /** Wire field3,ListEntitiesServicesArgument,repeated (packed or unpacked input accepted). */ readonly args?: readonly ListEntitiesServicesArgument[];
    /** Wire field4,SupportsResponseType. Known values:esphomeNativeEnums.SupportsResponseType;unknown numeric values remain valid. */ readonly supports_response?: number;
    /** Wire field5,string. Emitted when USE_API_USER_DEFINED_ACTION_METADATA is compiled. */ readonly description?: string;
}
/** Native ExecuteServiceArgument;nested structure. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface ExecuteServiceArgument {
    /** Wire field1,bool. */ readonly bool_?: boolean;
    /** Wire field2,int32. */ readonly legacy_int?: number;
    /** Wire field3,float. */ readonly float_?: number;
    /** Wire field4,string. */ readonly string_?: string;
    /** Wire field5,sint32. */ readonly int_?: number;
    /** Wire field6,bool,repeated (packed or unpacked input accepted). */ readonly bool_array?: readonly boolean[];
    /** Wire field7,sint32,repeated (packed or unpacked input accepted). */ readonly int_array?: readonly number[];
    /** Wire field8,float,repeated (packed or unpacked input accepted). */ readonly float_array?: readonly number[];
    /** Wire field9,string,repeated (packed or unpacked input accepted). */ readonly string_array?: readonly string[];
}
/** Native ExecuteServiceRequest;message ID42,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface ExecuteServiceRequest {
    /** Wire field1,fixed32. */ readonly key?: number;
    /** Wire field2,ExecuteServiceArgument,repeated (packed or unpacked input accepted). */ readonly args?: readonly ExecuteServiceArgument[];
    /** Wire field3,uint32. Emitted when USE_API_USER_DEFINED_ACTION_RESPONSES is compiled. */ readonly call_id?: number;
    /** Wire field4,bool. Emitted when USE_API_USER_DEFINED_ACTION_RESPONSES is compiled. */ readonly return_response?: boolean;
}
/** Native ExecuteServiceResponse;message ID131,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface ExecuteServiceResponse {
    /** Wire field1,uint32. */ readonly call_id?: number;
    /** Wire field2,bool. */ readonly success?: boolean;
    /** Wire field3,string. */ readonly error_message?: string;
    /** Wire field4,bytes. Emitted when USE_API_USER_DEFINED_ACTION_RESPONSES_JSON is compiled. */ readonly response_data?: Uint8Array;
}
/** Native ListEntitiesCameraResponse;message ID43,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface ListEntitiesCameraResponse {
    /** Wire field1,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly object_id?: string;
    /** Wire field2,fixed32. */ readonly key?: number;
    /** Wire field3,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly name?: string;
    /** Wire field5,bool. */ readonly disabled_by_default?: boolean;
    /** Wire field6,string. Firmware-declared maximum 63 bytes;not a transport framing limit. Emitted when USE_ENTITY_ICON is compiled. */ readonly icon?: string;
    /** Wire field7,EntityCategory. Known values:esphomeNativeEnums.EntityCategory;unknown numeric values remain valid. */ readonly entity_category?: number;
    /** Wire field8,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native CameraImageResponse;message ID44,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface CameraImageResponse {
    /** Wire field1,fixed32. */ readonly key?: number;
    /** Wire field2,bytes. */ readonly data?: Uint8Array;
    /** Wire field3,bool. */ readonly done?: boolean;
    /** Wire field4,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native CameraImageRequest;message ID45,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface CameraImageRequest {
    /** Wire field1,bool. */ readonly single?: boolean;
    /** Wire field2,bool. */ readonly stream?: boolean;
}
/** Native ListEntitiesClimateResponse;message ID46,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface ListEntitiesClimateResponse {
    /** Wire field1,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly object_id?: string;
    /** Wire field2,fixed32. */ readonly key?: number;
    /** Wire field3,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly name?: string;
    /** Wire field5,bool. */ readonly supports_current_temperature?: boolean;
    /** Wire field6,bool. */ readonly supports_two_point_target_temperature?: boolean;
    /** Wire field7,ClimateMode,repeated (packed or unpacked input accepted). Known values:esphomeNativeEnums.ClimateMode;unknown numeric values remain valid. */ readonly supported_modes?: readonly number[];
    /** Wire field8,float. */ readonly visual_min_temperature?: number;
    /** Wire field9,float. */ readonly visual_max_temperature?: number;
    /** Wire field10,float. */ readonly visual_target_temperature_step?: number;
    /** Wire field11,bool. Upstream deprecated field. */ readonly legacy_supports_away?: boolean;
    /** Wire field12,bool. */ readonly supports_action?: boolean;
    /** Wire field13,ClimateFanMode,repeated (packed or unpacked input accepted). Known values:esphomeNativeEnums.ClimateFanMode;unknown numeric values remain valid. */ readonly supported_fan_modes?: readonly number[];
    /** Wire field14,ClimateSwingMode,repeated (packed or unpacked input accepted). Known values:esphomeNativeEnums.ClimateSwingMode;unknown numeric values remain valid. */ readonly supported_swing_modes?: readonly number[];
    /** Wire field15,string,repeated (packed or unpacked input accepted). */ readonly supported_custom_fan_modes?: readonly string[];
    /** Wire field16,ClimatePreset,repeated (packed or unpacked input accepted). Known values:esphomeNativeEnums.ClimatePreset;unknown numeric values remain valid. */ readonly supported_presets?: readonly number[];
    /** Wire field17,string,repeated (packed or unpacked input accepted). */ readonly supported_custom_presets?: readonly string[];
    /** Wire field18,bool. */ readonly disabled_by_default?: boolean;
    /** Wire field19,string. Firmware-declared maximum 63 bytes;not a transport framing limit. Emitted when USE_ENTITY_ICON is compiled. */ readonly icon?: string;
    /** Wire field20,EntityCategory. Known values:esphomeNativeEnums.EntityCategory;unknown numeric values remain valid. */ readonly entity_category?: number;
    /** Wire field21,float. */ readonly visual_current_temperature_step?: number;
    /** Wire field22,bool. */ readonly supports_current_humidity?: boolean;
    /** Wire field23,bool. */ readonly supports_target_humidity?: boolean;
    /** Wire field24,float. */ readonly visual_min_humidity?: number;
    /** Wire field25,float. */ readonly visual_max_humidity?: number;
    /** Wire field26,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
    /** Wire field27,uint32. */ readonly feature_flags?: number;
    /** Wire field28,TemperatureUnit. Known values:esphomeNativeEnums.TemperatureUnit;unknown numeric values remain valid. */ readonly temperature_unit?: number;
}
/** Native ClimateStateResponse;message ID47,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface ClimateStateResponse {
    /** Wire field1,fixed32. */ readonly key?: number;
    /** Wire field2,ClimateMode. Known values:esphomeNativeEnums.ClimateMode;unknown numeric values remain valid. */ readonly mode?: number;
    /** Wire field3,float. */ readonly current_temperature?: number;
    /** Wire field4,float. */ readonly target_temperature?: number;
    /** Wire field5,float. */ readonly target_temperature_low?: number;
    /** Wire field6,float. */ readonly target_temperature_high?: number;
    /** Wire field7,bool. Upstream deprecated field. */ readonly unused_legacy_away?: boolean;
    /** Wire field8,ClimateAction. Known values:esphomeNativeEnums.ClimateAction;unknown numeric values remain valid. */ readonly action?: number;
    /** Wire field9,ClimateFanMode. Known values:esphomeNativeEnums.ClimateFanMode;unknown numeric values remain valid. */ readonly fan_mode?: number;
    /** Wire field10,ClimateSwingMode. Known values:esphomeNativeEnums.ClimateSwingMode;unknown numeric values remain valid. */ readonly swing_mode?: number;
    /** Wire field11,string. */ readonly custom_fan_mode?: string;
    /** Wire field12,ClimatePreset. Known values:esphomeNativeEnums.ClimatePreset;unknown numeric values remain valid. */ readonly preset?: number;
    /** Wire field13,string. */ readonly custom_preset?: string;
    /** Wire field14,float. */ readonly current_humidity?: number;
    /** Wire field15,float. */ readonly target_humidity?: number;
    /** Wire field16,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
    /** Wire field17,bool. */ readonly missing_state?: boolean;
}
/** Native ClimateCommandRequest;message ID48,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface ClimateCommandRequest {
    /** Wire field1,fixed32. */ readonly key?: number;
    /** Wire field2,bool. */ readonly has_mode?: boolean;
    /** Wire field3,ClimateMode. Known values:esphomeNativeEnums.ClimateMode;unknown numeric values remain valid. */ readonly mode?: number;
    /** Wire field4,bool. */ readonly has_target_temperature?: boolean;
    /** Wire field5,float. */ readonly target_temperature?: number;
    /** Wire field6,bool. */ readonly has_target_temperature_low?: boolean;
    /** Wire field7,float. */ readonly target_temperature_low?: number;
    /** Wire field8,bool. */ readonly has_target_temperature_high?: boolean;
    /** Wire field9,float. */ readonly target_temperature_high?: number;
    /** Wire field10,bool. Upstream deprecated field. */ readonly unused_has_legacy_away?: boolean;
    /** Wire field11,bool. Upstream deprecated field. */ readonly unused_legacy_away?: boolean;
    /** Wire field12,bool. */ readonly has_fan_mode?: boolean;
    /** Wire field13,ClimateFanMode. Known values:esphomeNativeEnums.ClimateFanMode;unknown numeric values remain valid. */ readonly fan_mode?: number;
    /** Wire field14,bool. */ readonly has_swing_mode?: boolean;
    /** Wire field15,ClimateSwingMode. Known values:esphomeNativeEnums.ClimateSwingMode;unknown numeric values remain valid. */ readonly swing_mode?: number;
    /** Wire field16,bool. */ readonly has_custom_fan_mode?: boolean;
    /** Wire field17,string. */ readonly custom_fan_mode?: string;
    /** Wire field18,bool. */ readonly has_preset?: boolean;
    /** Wire field19,ClimatePreset. Known values:esphomeNativeEnums.ClimatePreset;unknown numeric values remain valid. */ readonly preset?: number;
    /** Wire field20,bool. */ readonly has_custom_preset?: boolean;
    /** Wire field21,string. */ readonly custom_preset?: string;
    /** Wire field22,bool. */ readonly has_target_humidity?: boolean;
    /** Wire field23,float. */ readonly target_humidity?: number;
    /** Wire field24,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native ListEntitiesWaterHeaterResponse;message ID132,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface ListEntitiesWaterHeaterResponse {
    /** Wire field1,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly object_id?: string;
    /** Wire field2,fixed32. */ readonly key?: number;
    /** Wire field3,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly name?: string;
    /** Wire field4,string. Firmware-declared maximum 63 bytes;not a transport framing limit. Emitted when USE_ENTITY_ICON is compiled. */ readonly icon?: string;
    /** Wire field5,bool. */ readonly disabled_by_default?: boolean;
    /** Wire field6,EntityCategory. Known values:esphomeNativeEnums.EntityCategory;unknown numeric values remain valid. */ readonly entity_category?: number;
    /** Wire field7,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
    /** Wire field8,float. */ readonly min_temperature?: number;
    /** Wire field9,float. */ readonly max_temperature?: number;
    /** Wire field10,float. */ readonly target_temperature_step?: number;
    /** Wire field11,WaterHeaterMode,repeated (packed or unpacked input accepted). Known values:esphomeNativeEnums.WaterHeaterMode;unknown numeric values remain valid. */ readonly supported_modes?: readonly number[];
    /** Wire field12,uint32. */ readonly supported_features?: number;
    /** Wire field13,TemperatureUnit. Known values:esphomeNativeEnums.TemperatureUnit;unknown numeric values remain valid. */ readonly temperature_unit?: number;
}
/** Native WaterHeaterStateResponse;message ID133,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface WaterHeaterStateResponse {
    /** Wire field1,fixed32. */ readonly key?: number;
    /** Wire field2,float. */ readonly current_temperature?: number;
    /** Wire field3,float. */ readonly target_temperature?: number;
    /** Wire field4,WaterHeaterMode. Known values:esphomeNativeEnums.WaterHeaterMode;unknown numeric values remain valid. */ readonly mode?: number;
    /** Wire field5,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
    /** Wire field6,uint32. */ readonly state?: number;
    /** Wire field7,float. */ readonly target_temperature_low?: number;
    /** Wire field8,float. */ readonly target_temperature_high?: number;
    /** Wire field9,bool. */ readonly missing_state?: boolean;
}
/** Native WaterHeaterCommandRequest;message ID134,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface WaterHeaterCommandRequest {
    /** Wire field1,fixed32. */ readonly key?: number;
    /** Wire field2,uint32. */ readonly has_fields?: number;
    /** Wire field3,WaterHeaterMode. Known values:esphomeNativeEnums.WaterHeaterMode;unknown numeric values remain valid. */ readonly mode?: number;
    /** Wire field4,float. */ readonly target_temperature?: number;
    /** Wire field5,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
    /** Wire field6,uint32. */ readonly state?: number;
    /** Wire field7,float. */ readonly target_temperature_low?: number;
    /** Wire field8,float. */ readonly target_temperature_high?: number;
}
/** Native ListEntitiesNumberResponse;message ID49,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface ListEntitiesNumberResponse {
    /** Wire field1,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly object_id?: string;
    /** Wire field2,fixed32. */ readonly key?: number;
    /** Wire field3,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly name?: string;
    /** Wire field5,string. Firmware-declared maximum 63 bytes;not a transport framing limit. Emitted when USE_ENTITY_ICON is compiled. */ readonly icon?: string;
    /** Wire field6,float. */ readonly min_value?: number;
    /** Wire field7,float. */ readonly max_value?: number;
    /** Wire field8,float. */ readonly step?: number;
    /** Wire field9,bool. */ readonly disabled_by_default?: boolean;
    /** Wire field10,EntityCategory. Known values:esphomeNativeEnums.EntityCategory;unknown numeric values remain valid. */ readonly entity_category?: number;
    /** Wire field11,string. Firmware-declared maximum 63 bytes;not a transport framing limit. */ readonly unit_of_measurement?: string;
    /** Wire field12,NumberMode. Known values:esphomeNativeEnums.NumberMode;unknown numeric values remain valid. */ readonly mode?: number;
    /** Wire field13,string. Firmware-declared maximum 47 bytes;not a transport framing limit. */ readonly device_class?: string;
    /** Wire field14,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native NumberStateResponse;message ID50,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface NumberStateResponse {
    /** Wire field1,fixed32. */ readonly key?: number;
    /** Wire field2,float. */ readonly state?: number;
    /** Wire field3,bool. */ readonly missing_state?: boolean;
    /** Wire field4,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native NumberCommandRequest;message ID51,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface NumberCommandRequest {
    /** Wire field1,fixed32. */ readonly key?: number;
    /** Wire field2,float. */ readonly state?: number;
    /** Wire field3,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native ListEntitiesSelectResponse;message ID52,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface ListEntitiesSelectResponse {
    /** Wire field1,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly object_id?: string;
    /** Wire field2,fixed32. */ readonly key?: number;
    /** Wire field3,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly name?: string;
    /** Wire field5,string. Firmware-declared maximum 63 bytes;not a transport framing limit. Emitted when USE_ENTITY_ICON is compiled. */ readonly icon?: string;
    /** Wire field6,string,repeated (packed or unpacked input accepted). */ readonly options?: readonly string[];
    /** Wire field7,bool. */ readonly disabled_by_default?: boolean;
    /** Wire field8,EntityCategory. Known values:esphomeNativeEnums.EntityCategory;unknown numeric values remain valid. */ readonly entity_category?: number;
    /** Wire field9,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native SelectStateResponse;message ID53,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface SelectStateResponse {
    /** Wire field1,fixed32. */ readonly key?: number;
    /** Wire field2,string. */ readonly state?: string;
    /** Wire field3,bool. */ readonly missing_state?: boolean;
    /** Wire field4,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native SelectCommandRequest;message ID54,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface SelectCommandRequest {
    /** Wire field1,fixed32. */ readonly key?: number;
    /** Wire field2,string. */ readonly state?: string;
    /** Wire field3,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native ListEntitiesSirenResponse;message ID55,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface ListEntitiesSirenResponse {
    /** Wire field1,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly object_id?: string;
    /** Wire field2,fixed32. */ readonly key?: number;
    /** Wire field3,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly name?: string;
    /** Wire field5,string. Firmware-declared maximum 63 bytes;not a transport framing limit. Emitted when USE_ENTITY_ICON is compiled. */ readonly icon?: string;
    /** Wire field6,bool. */ readonly disabled_by_default?: boolean;
    /** Wire field7,string,repeated (packed or unpacked input accepted). */ readonly tones?: readonly string[];
    /** Wire field8,bool. */ readonly supports_duration?: boolean;
    /** Wire field9,bool. */ readonly supports_volume?: boolean;
    /** Wire field10,EntityCategory. Known values:esphomeNativeEnums.EntityCategory;unknown numeric values remain valid. */ readonly entity_category?: number;
    /** Wire field11,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native SirenStateResponse;message ID56,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface SirenStateResponse {
    /** Wire field1,fixed32. */ readonly key?: number;
    /** Wire field2,bool. */ readonly state?: boolean;
    /** Wire field3,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native SirenCommandRequest;message ID57,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface SirenCommandRequest {
    /** Wire field1,fixed32. */ readonly key?: number;
    /** Wire field2,bool. */ readonly has_state?: boolean;
    /** Wire field3,bool. */ readonly state?: boolean;
    /** Wire field4,bool. */ readonly has_tone?: boolean;
    /** Wire field5,string. */ readonly tone?: string;
    /** Wire field6,bool. */ readonly has_duration?: boolean;
    /** Wire field7,uint32. */ readonly duration?: number;
    /** Wire field8,bool. */ readonly has_volume?: boolean;
    /** Wire field9,float. */ readonly volume?: number;
    /** Wire field10,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native ListEntitiesLockResponse;message ID58,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface ListEntitiesLockResponse {
    /** Wire field1,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly object_id?: string;
    /** Wire field2,fixed32. */ readonly key?: number;
    /** Wire field3,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly name?: string;
    /** Wire field5,string. Firmware-declared maximum 63 bytes;not a transport framing limit. Emitted when USE_ENTITY_ICON is compiled. */ readonly icon?: string;
    /** Wire field6,bool. */ readonly disabled_by_default?: boolean;
    /** Wire field7,EntityCategory. Known values:esphomeNativeEnums.EntityCategory;unknown numeric values remain valid. */ readonly entity_category?: number;
    /** Wire field8,bool. */ readonly assumed_state?: boolean;
    /** Wire field9,bool. */ readonly supports_open?: boolean;
    /** Wire field10,bool. */ readonly requires_code?: boolean;
    /** Wire field11,string. */ readonly code_format?: string;
    /** Wire field12,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native LockStateResponse;message ID59,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface LockStateResponse {
    /** Wire field1,fixed32. */ readonly key?: number;
    /** Wire field2,LockState. Known values:esphomeNativeEnums.LockState;unknown numeric values remain valid. */ readonly state?: number;
    /** Wire field3,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native LockCommandRequest;message ID60,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface LockCommandRequest {
    /** Wire field1,fixed32. */ readonly key?: number;
    /** Wire field2,LockCommand. Known values:esphomeNativeEnums.LockCommand;unknown numeric values remain valid. */ readonly command?: number;
    /** Wire field3,bool. */ readonly has_code?: boolean;
    /** Wire field4,string. */ readonly code?: string;
    /** Wire field5,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native ListEntitiesButtonResponse;message ID61,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface ListEntitiesButtonResponse {
    /** Wire field1,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly object_id?: string;
    /** Wire field2,fixed32. */ readonly key?: number;
    /** Wire field3,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly name?: string;
    /** Wire field5,string. Firmware-declared maximum 63 bytes;not a transport framing limit. Emitted when USE_ENTITY_ICON is compiled. */ readonly icon?: string;
    /** Wire field6,bool. */ readonly disabled_by_default?: boolean;
    /** Wire field7,EntityCategory. Known values:esphomeNativeEnums.EntityCategory;unknown numeric values remain valid. */ readonly entity_category?: number;
    /** Wire field8,string. Firmware-declared maximum 47 bytes;not a transport framing limit. */ readonly device_class?: string;
    /** Wire field9,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native ButtonCommandRequest;message ID62,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface ButtonCommandRequest {
    /** Wire field1,fixed32. */ readonly key?: number;
    /** Wire field2,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native MediaPlayerSupportedFormat;nested structure. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface MediaPlayerSupportedFormat {
    /** Wire field1,string. */ readonly format?: string;
    /** Wire field2,uint32. */ readonly sample_rate?: number;
    /** Wire field3,uint32. */ readonly num_channels?: number;
    /** Wire field4,MediaPlayerFormatPurpose. Known values:esphomeNativeEnums.MediaPlayerFormatPurpose;unknown numeric values remain valid. */ readonly purpose?: number;
    /** Wire field5,uint32. */ readonly sample_bytes?: number;
}
/** Native ListEntitiesMediaPlayerResponse;message ID63,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface ListEntitiesMediaPlayerResponse {
    /** Wire field1,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly object_id?: string;
    /** Wire field2,fixed32. */ readonly key?: number;
    /** Wire field3,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly name?: string;
    /** Wire field5,string. Firmware-declared maximum 63 bytes;not a transport framing limit. Emitted when USE_ENTITY_ICON is compiled. */ readonly icon?: string;
    /** Wire field6,bool. */ readonly disabled_by_default?: boolean;
    /** Wire field7,EntityCategory. Known values:esphomeNativeEnums.EntityCategory;unknown numeric values remain valid. */ readonly entity_category?: number;
    /** Wire field8,bool. Upstream deprecated field. */ readonly supports_pause?: boolean;
    /** Wire field9,MediaPlayerSupportedFormat,repeated (packed or unpacked input accepted). */ readonly supported_formats?: readonly MediaPlayerSupportedFormat[];
    /** Wire field10,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
    /** Wire field11,uint32. */ readonly feature_flags?: number;
}
/** Native MediaPlayerStateResponse;message ID64,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface MediaPlayerStateResponse {
    /** Wire field1,fixed32. */ readonly key?: number;
    /** Wire field2,MediaPlayerState. Known values:esphomeNativeEnums.MediaPlayerState;unknown numeric values remain valid. */ readonly state?: number;
    /** Wire field3,float. */ readonly volume?: number;
    /** Wire field4,bool. */ readonly muted?: boolean;
    /** Wire field5,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native MediaPlayerCommandRequest;message ID65,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface MediaPlayerCommandRequest {
    /** Wire field1,fixed32. */ readonly key?: number;
    /** Wire field2,bool. */ readonly has_command?: boolean;
    /** Wire field3,MediaPlayerCommand. Known values:esphomeNativeEnums.MediaPlayerCommand;unknown numeric values remain valid. */ readonly command?: number;
    /** Wire field4,bool. */ readonly has_volume?: boolean;
    /** Wire field5,float. */ readonly volume?: number;
    /** Wire field6,bool. */ readonly has_media_url?: boolean;
    /** Wire field7,string. */ readonly media_url?: string;
    /** Wire field8,bool. */ readonly has_announcement?: boolean;
    /** Wire field9,bool. */ readonly announcement?: boolean;
    /** Wire field10,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native SubscribeBluetoothLEAdvertisementsRequest;message ID66,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface SubscribeBluetoothLEAdvertisementsRequest {
    /** Wire field1,uint32. */ readonly flags?: number;
}
/** Native BluetoothServiceData;nested structure. Fields are wire-present only;proto3 omitted defaults are not materialized. Declared deprecated by the upstream schema;not a supported login workflow. */
export interface BluetoothServiceData {
    /** Wire field1,string. */ readonly uuid?: string;
    /** Wire field2,uint32,repeated (packed or unpacked input accepted). Upstream deprecated field. */ readonly legacy_data?: readonly number[];
    /** Wire field3,bytes. */ readonly data?: Uint8Array;
}
/** Native BluetoothLEAdvertisementResponse;message ID67,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. Declared deprecated by the upstream schema;not a supported login workflow. */
export interface BluetoothLEAdvertisementResponse {
    /** Wire field1,uint64. */ readonly address?: bigint;
    /** Wire field2,bytes. */ readonly name?: Uint8Array;
    /** Wire field3,sint32. */ readonly rssi?: number;
    /** Wire field4,string,repeated (packed or unpacked input accepted). */ readonly service_uuids?: readonly string[];
    /** Wire field5,BluetoothServiceData,repeated (packed or unpacked input accepted). */ readonly service_data?: readonly BluetoothServiceData[];
    /** Wire field6,BluetoothServiceData,repeated (packed or unpacked input accepted). */ readonly manufacturer_data?: readonly BluetoothServiceData[];
    /** Wire field7,uint32. */ readonly address_type?: number;
}
/** Native BluetoothLERawAdvertisement;nested structure. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface BluetoothLERawAdvertisement {
    /** Wire field1,uint64. */ readonly address?: bigint;
    /** Wire field2,sint32. */ readonly rssi?: number;
    /** Wire field3,uint32. */ readonly address_type?: number;
    /** Wire field4,bytes. */ readonly data?: Uint8Array;
}
/** Native BluetoothLERawAdvertisementsResponse;message ID93,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface BluetoothLERawAdvertisementsResponse {
    /** Wire field1,BluetoothLERawAdvertisement,repeated (packed or unpacked input accepted). */ readonly advertisements?: readonly BluetoothLERawAdvertisement[];
}
/** Native BluetoothDeviceRequest;message ID68,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface BluetoothDeviceRequest {
    /** Wire field1,uint64. */ readonly address?: bigint;
    /** Wire field2,BluetoothDeviceRequestType. Known values:esphomeNativeEnums.BluetoothDeviceRequestType;unknown numeric values remain valid. */ readonly request_type?: number;
    /** Wire field3,bool. */ readonly has_address_type?: boolean;
    /** Wire field4,uint32. */ readonly address_type?: number;
}
/** Native BluetoothDeviceConnectionResponse;message ID69,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface BluetoothDeviceConnectionResponse {
    /** Wire field1,uint64. */ readonly address?: bigint;
    /** Wire field2,bool. */ readonly connected?: boolean;
    /** Wire field3,uint32. */ readonly mtu?: number;
    /** Wire field4,int32. */ readonly error?: number;
}
/** Native BluetoothGATTGetServicesRequest;message ID70,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface BluetoothGATTGetServicesRequest {
    /** Wire field1,uint64. */ readonly address?: bigint;
}
/** Native BluetoothGATTDescriptor;nested structure. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface BluetoothGATTDescriptor {
    /** Wire field1,uint64,repeated (packed or unpacked input accepted). */ readonly uuid?: readonly bigint[];
    /** Wire field2,uint32. */ readonly handle?: number;
    /** Wire field3,uint32. */ readonly short_uuid?: number;
}
/** Native BluetoothGATTCharacteristic;nested structure. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface BluetoothGATTCharacteristic {
    /** Wire field1,uint64,repeated (packed or unpacked input accepted). */ readonly uuid?: readonly bigint[];
    /** Wire field2,uint32. */ readonly handle?: number;
    /** Wire field3,uint32. */ readonly properties?: number;
    /** Wire field4,BluetoothGATTDescriptor,repeated (packed or unpacked input accepted). */ readonly descriptors?: readonly BluetoothGATTDescriptor[];
    /** Wire field5,uint32. */ readonly short_uuid?: number;
}
/** Native BluetoothGATTService;nested structure. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface BluetoothGATTService {
    /** Wire field1,uint64,repeated (packed or unpacked input accepted). */ readonly uuid?: readonly bigint[];
    /** Wire field2,uint32. */ readonly handle?: number;
    /** Wire field3,BluetoothGATTCharacteristic,repeated (packed or unpacked input accepted). */ readonly characteristics?: readonly BluetoothGATTCharacteristic[];
    /** Wire field4,uint32. */ readonly short_uuid?: number;
}
/** Native BluetoothGATTGetServicesResponse;message ID71,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface BluetoothGATTGetServicesResponse {
    /** Wire field1,uint64. */ readonly address?: bigint;
    /** Wire field2,BluetoothGATTService,repeated (packed or unpacked input accepted). */ readonly services?: readonly BluetoothGATTService[];
}
/** Native BluetoothGATTGetServicesDoneResponse;message ID72,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface BluetoothGATTGetServicesDoneResponse {
    /** Wire field1,uint64. */ readonly address?: bigint;
}
/** Native BluetoothGATTReadRequest;message ID73,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface BluetoothGATTReadRequest {
    /** Wire field1,uint64. */ readonly address?: bigint;
    /** Wire field2,uint32. */ readonly handle?: number;
}
/** Native BluetoothGATTReadResponse;message ID74,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface BluetoothGATTReadResponse {
    /** Wire field1,uint64. */ readonly address?: bigint;
    /** Wire field2,uint32. */ readonly handle?: number;
    /** Wire field3,bytes. */ readonly data?: Uint8Array;
}
/** Native BluetoothGATTWriteRequest;message ID75,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface BluetoothGATTWriteRequest {
    /** Wire field1,uint64. */ readonly address?: bigint;
    /** Wire field2,uint32. */ readonly handle?: number;
    /** Wire field3,bool. */ readonly response?: boolean;
    /** Wire field4,bytes. */ readonly data?: Uint8Array;
}
/** Native BluetoothGATTReadDescriptorRequest;message ID76,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface BluetoothGATTReadDescriptorRequest {
    /** Wire field1,uint64. */ readonly address?: bigint;
    /** Wire field2,uint32. */ readonly handle?: number;
}
/** Native BluetoothGATTWriteDescriptorRequest;message ID77,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface BluetoothGATTWriteDescriptorRequest {
    /** Wire field1,uint64. */ readonly address?: bigint;
    /** Wire field2,uint32. */ readonly handle?: number;
    /** Wire field3,bytes. */ readonly data?: Uint8Array;
}
/** Native BluetoothGATTNotifyRequest;message ID78,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface BluetoothGATTNotifyRequest {
    /** Wire field1,uint64. */ readonly address?: bigint;
    /** Wire field2,uint32. */ readonly handle?: number;
    /** Wire field3,bool. */ readonly enable?: boolean;
}
/** Native BluetoothGATTNotifyDataResponse;message ID79,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface BluetoothGATTNotifyDataResponse {
    /** Wire field1,uint64. */ readonly address?: bigint;
    /** Wire field2,uint32. */ readonly handle?: number;
    /** Wire field3,bytes. */ readonly data?: Uint8Array;
}
/** Native SubscribeBluetoothConnectionsFreeRequest;message ID80,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface SubscribeBluetoothConnectionsFreeRequest {
}
/** Native BluetoothConnectionsFreeResponse;message ID81,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface BluetoothConnectionsFreeResponse {
    /** Wire field1,uint32. */ readonly free?: number;
    /** Wire field2,uint32. */ readonly limit?: number;
    /** Wire field3,uint64,repeated (packed or unpacked input accepted). */ readonly allocated?: readonly bigint[];
}
/** Native BluetoothGATTErrorResponse;message ID82,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface BluetoothGATTErrorResponse {
    /** Wire field1,uint64. */ readonly address?: bigint;
    /** Wire field2,uint32. */ readonly handle?: number;
    /** Wire field3,int32. */ readonly error?: number;
}
/** Native BluetoothGATTWriteResponse;message ID83,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface BluetoothGATTWriteResponse {
    /** Wire field1,uint64. */ readonly address?: bigint;
    /** Wire field2,uint32. */ readonly handle?: number;
}
/** Native BluetoothGATTNotifyResponse;message ID84,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface BluetoothGATTNotifyResponse {
    /** Wire field1,uint64. */ readonly address?: bigint;
    /** Wire field2,uint32. */ readonly handle?: number;
}
/** Native BluetoothDevicePairingResponse;message ID85,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface BluetoothDevicePairingResponse {
    /** Wire field1,uint64. */ readonly address?: bigint;
    /** Wire field2,bool. */ readonly paired?: boolean;
    /** Wire field3,int32. */ readonly error?: number;
}
/** Native BluetoothDeviceUnpairingResponse;message ID86,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface BluetoothDeviceUnpairingResponse {
    /** Wire field1,uint64. */ readonly address?: bigint;
    /** Wire field2,bool. */ readonly success?: boolean;
    /** Wire field3,int32. */ readonly error?: number;
}
/** Native UnsubscribeBluetoothLEAdvertisementsRequest;message ID87,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface UnsubscribeBluetoothLEAdvertisementsRequest {
}
/** Native BluetoothDeviceClearCacheResponse;message ID88,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface BluetoothDeviceClearCacheResponse {
    /** Wire field1,uint64. */ readonly address?: bigint;
    /** Wire field2,bool. */ readonly success?: boolean;
    /** Wire field3,int32. */ readonly error?: number;
}
/** Native BluetoothScannerStateResponse;message ID126,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface BluetoothScannerStateResponse {
    /** Wire field1,BluetoothScannerState. Known values:esphomeNativeEnums.BluetoothScannerState;unknown numeric values remain valid. */ readonly state?: number;
    /** Wire field2,BluetoothScannerMode. Known values:esphomeNativeEnums.BluetoothScannerMode;unknown numeric values remain valid. */ readonly mode?: number;
    /** Wire field3,BluetoothScannerMode. Known values:esphomeNativeEnums.BluetoothScannerMode;unknown numeric values remain valid. */ readonly configured_mode?: number;
}
/** Native BluetoothScannerSetModeRequest;message ID127,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface BluetoothScannerSetModeRequest {
    /** Wire field1,BluetoothScannerMode. Known values:esphomeNativeEnums.BluetoothScannerMode;unknown numeric values remain valid. */ readonly mode?: number;
}
/** Native SubscribeVoiceAssistantRequest;message ID89,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface SubscribeVoiceAssistantRequest {
    /** Wire field1,bool. */ readonly subscribe?: boolean;
    /** Wire field2,uint32. */ readonly flags?: number;
}
/** Native VoiceAssistantAudioSettings;nested structure. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface VoiceAssistantAudioSettings {
    /** Wire field1,uint32. */ readonly noise_suppression_level?: number;
    /** Wire field2,uint32. */ readonly auto_gain?: number;
    /** Wire field3,float. */ readonly volume_multiplier?: number;
}
/** Native VoiceAssistantRequest;message ID90,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface VoiceAssistantRequest {
    /** Wire field1,bool. */ readonly start?: boolean;
    /** Wire field2,string. */ readonly conversation_id?: string;
    /** Wire field3,uint32. */ readonly flags?: number;
    /** Wire field4,VoiceAssistantAudioSettings. */ readonly audio_settings?: VoiceAssistantAudioSettings;
    /** Wire field5,string. */ readonly wake_word_phrase?: string;
}
/** Native VoiceAssistantResponse;message ID91,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface VoiceAssistantResponse {
    /** Wire field1,uint32. */ readonly port?: number;
    /** Wire field2,bool. */ readonly error?: boolean;
}
/** Native VoiceAssistantEventData;nested structure. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface VoiceAssistantEventData {
    /** Wire field1,string. */ readonly name?: string;
    /** Wire field2,string. */ readonly value?: string;
}
/** Native VoiceAssistantEventResponse;message ID92,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface VoiceAssistantEventResponse {
    /** Wire field1,VoiceAssistantEvent. Known values:esphomeNativeEnums.VoiceAssistantEvent;unknown numeric values remain valid. */ readonly event_type?: number;
    /** Wire field2,VoiceAssistantEventData,repeated (packed or unpacked input accepted). */ readonly data?: readonly VoiceAssistantEventData[];
}
/** Native VoiceAssistantAudio;message ID106,direction both. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface VoiceAssistantAudio {
    /** Wire field1,bytes. */ readonly data?: Uint8Array;
    /** Wire field2,bool. */ readonly end?: boolean;
    /** Wire field3,bytes. */ readonly data2?: Uint8Array;
}
/** Native VoiceAssistantTimerEventResponse;message ID115,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface VoiceAssistantTimerEventResponse {
    /** Wire field1,VoiceAssistantTimerEvent. Known values:esphomeNativeEnums.VoiceAssistantTimerEvent;unknown numeric values remain valid. */ readonly event_type?: number;
    /** Wire field2,string. */ readonly timer_id?: string;
    /** Wire field3,string. */ readonly name?: string;
    /** Wire field4,uint32. */ readonly total_seconds?: number;
    /** Wire field5,uint32. */ readonly seconds_left?: number;
    /** Wire field6,bool. */ readonly is_active?: boolean;
}
/** Native VoiceAssistantAnnounceRequest;message ID119,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface VoiceAssistantAnnounceRequest {
    /** Wire field1,string. */ readonly media_id?: string;
    /** Wire field2,string. */ readonly text?: string;
    /** Wire field3,string. */ readonly preannounce_media_id?: string;
    /** Wire field4,bool. */ readonly start_conversation?: boolean;
}
/** Native VoiceAssistantAnnounceFinished;message ID120,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface VoiceAssistantAnnounceFinished {
    /** Wire field1,bool. */ readonly success?: boolean;
}
/** Native VoiceAssistantWakeWord;nested structure. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface VoiceAssistantWakeWord {
    /** Wire field1,string. */ readonly id?: string;
    /** Wire field2,string. */ readonly wake_word?: string;
    /** Wire field3,string,repeated (packed or unpacked input accepted). */ readonly trained_languages?: readonly string[];
}
/** Native VoiceAssistantExternalWakeWord;nested structure. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface VoiceAssistantExternalWakeWord {
    /** Wire field1,string. */ readonly id?: string;
    /** Wire field2,string. */ readonly wake_word?: string;
    /** Wire field3,string,repeated (packed or unpacked input accepted). */ readonly trained_languages?: readonly string[];
    /** Wire field4,string. */ readonly model_type?: string;
    /** Wire field5,uint32. */ readonly model_size?: number;
    /** Wire field6,string. */ readonly model_hash?: string;
    /** Wire field7,string. */ readonly url?: string;
}
/** Native VoiceAssistantConfigurationRequest;message ID121,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface VoiceAssistantConfigurationRequest {
    /** Wire field1,VoiceAssistantExternalWakeWord,repeated (packed or unpacked input accepted). */ readonly external_wake_words?: readonly VoiceAssistantExternalWakeWord[];
}
/** Native VoiceAssistantConfigurationResponse;message ID122,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface VoiceAssistantConfigurationResponse {
    /** Wire field1,VoiceAssistantWakeWord,repeated (packed or unpacked input accepted). */ readonly available_wake_words?: readonly VoiceAssistantWakeWord[];
    /** Wire field2,string,repeated (packed or unpacked input accepted). */ readonly active_wake_words?: readonly string[];
    /** Wire field3,uint32. */ readonly max_active_wake_words?: number;
}
/** Native VoiceAssistantSetConfiguration;message ID123,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface VoiceAssistantSetConfiguration {
    /** Wire field1,string,repeated (packed or unpacked input accepted). */ readonly active_wake_words?: readonly string[];
}
/** Native ListEntitiesAlarmControlPanelResponse;message ID94,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface ListEntitiesAlarmControlPanelResponse {
    /** Wire field1,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly object_id?: string;
    /** Wire field2,fixed32. */ readonly key?: number;
    /** Wire field3,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly name?: string;
    /** Wire field5,string. Firmware-declared maximum 63 bytes;not a transport framing limit. Emitted when USE_ENTITY_ICON is compiled. */ readonly icon?: string;
    /** Wire field6,bool. */ readonly disabled_by_default?: boolean;
    /** Wire field7,EntityCategory. Known values:esphomeNativeEnums.EntityCategory;unknown numeric values remain valid. */ readonly entity_category?: number;
    /** Wire field8,uint32. */ readonly supported_features?: number;
    /** Wire field9,bool. */ readonly requires_code?: boolean;
    /** Wire field10,bool. */ readonly requires_code_to_arm?: boolean;
    /** Wire field11,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native AlarmControlPanelStateResponse;message ID95,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface AlarmControlPanelStateResponse {
    /** Wire field1,fixed32. */ readonly key?: number;
    /** Wire field2,AlarmControlPanelState. Known values:esphomeNativeEnums.AlarmControlPanelState;unknown numeric values remain valid. */ readonly state?: number;
    /** Wire field3,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native AlarmControlPanelCommandRequest;message ID96,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface AlarmControlPanelCommandRequest {
    /** Wire field1,fixed32. */ readonly key?: number;
    /** Wire field2,AlarmControlPanelStateCommand. Known values:esphomeNativeEnums.AlarmControlPanelStateCommand;unknown numeric values remain valid. */ readonly command?: number;
    /** Wire field3,string. */ readonly code?: string;
    /** Wire field4,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native ListEntitiesTextResponse;message ID97,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface ListEntitiesTextResponse {
    /** Wire field1,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly object_id?: string;
    /** Wire field2,fixed32. */ readonly key?: number;
    /** Wire field3,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly name?: string;
    /** Wire field5,string. Firmware-declared maximum 63 bytes;not a transport framing limit. Emitted when USE_ENTITY_ICON is compiled. */ readonly icon?: string;
    /** Wire field6,bool. */ readonly disabled_by_default?: boolean;
    /** Wire field7,EntityCategory. Known values:esphomeNativeEnums.EntityCategory;unknown numeric values remain valid. */ readonly entity_category?: number;
    /** Wire field8,uint32. */ readonly min_length?: number;
    /** Wire field9,uint32. */ readonly max_length?: number;
    /** Wire field10,string. */ readonly pattern?: string;
    /** Wire field11,TextMode. Known values:esphomeNativeEnums.TextMode;unknown numeric values remain valid. */ readonly mode?: number;
    /** Wire field12,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native TextStateResponse;message ID98,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface TextStateResponse {
    /** Wire field1,fixed32. */ readonly key?: number;
    /** Wire field2,string. */ readonly state?: string;
    /** Wire field3,bool. */ readonly missing_state?: boolean;
    /** Wire field4,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native TextCommandRequest;message ID99,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface TextCommandRequest {
    /** Wire field1,fixed32. */ readonly key?: number;
    /** Wire field2,string. */ readonly state?: string;
    /** Wire field3,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native ListEntitiesDateResponse;message ID100,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface ListEntitiesDateResponse {
    /** Wire field1,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly object_id?: string;
    /** Wire field2,fixed32. */ readonly key?: number;
    /** Wire field3,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly name?: string;
    /** Wire field5,string. Firmware-declared maximum 63 bytes;not a transport framing limit. Emitted when USE_ENTITY_ICON is compiled. */ readonly icon?: string;
    /** Wire field6,bool. */ readonly disabled_by_default?: boolean;
    /** Wire field7,EntityCategory. Known values:esphomeNativeEnums.EntityCategory;unknown numeric values remain valid. */ readonly entity_category?: number;
    /** Wire field8,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native DateStateResponse;message ID101,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface DateStateResponse {
    /** Wire field1,fixed32. */ readonly key?: number;
    /** Wire field2,bool. */ readonly missing_state?: boolean;
    /** Wire field3,uint32. */ readonly year?: number;
    /** Wire field4,uint32. */ readonly month?: number;
    /** Wire field5,uint32. */ readonly day?: number;
    /** Wire field6,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native DateCommandRequest;message ID102,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface DateCommandRequest {
    /** Wire field1,fixed32. */ readonly key?: number;
    /** Wire field2,uint32. */ readonly year?: number;
    /** Wire field3,uint32. */ readonly month?: number;
    /** Wire field4,uint32. */ readonly day?: number;
    /** Wire field5,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native ListEntitiesTimeResponse;message ID103,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface ListEntitiesTimeResponse {
    /** Wire field1,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly object_id?: string;
    /** Wire field2,fixed32. */ readonly key?: number;
    /** Wire field3,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly name?: string;
    /** Wire field5,string. Firmware-declared maximum 63 bytes;not a transport framing limit. Emitted when USE_ENTITY_ICON is compiled. */ readonly icon?: string;
    /** Wire field6,bool. */ readonly disabled_by_default?: boolean;
    /** Wire field7,EntityCategory. Known values:esphomeNativeEnums.EntityCategory;unknown numeric values remain valid. */ readonly entity_category?: number;
    /** Wire field8,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native TimeStateResponse;message ID104,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface TimeStateResponse {
    /** Wire field1,fixed32. */ readonly key?: number;
    /** Wire field2,bool. */ readonly missing_state?: boolean;
    /** Wire field3,uint32. */ readonly hour?: number;
    /** Wire field4,uint32. */ readonly minute?: number;
    /** Wire field5,uint32. */ readonly second?: number;
    /** Wire field6,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native TimeCommandRequest;message ID105,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface TimeCommandRequest {
    /** Wire field1,fixed32. */ readonly key?: number;
    /** Wire field2,uint32. */ readonly hour?: number;
    /** Wire field3,uint32. */ readonly minute?: number;
    /** Wire field4,uint32. */ readonly second?: number;
    /** Wire field5,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native ListEntitiesEventResponse;message ID107,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface ListEntitiesEventResponse {
    /** Wire field1,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly object_id?: string;
    /** Wire field2,fixed32. */ readonly key?: number;
    /** Wire field3,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly name?: string;
    /** Wire field5,string. Firmware-declared maximum 63 bytes;not a transport framing limit. Emitted when USE_ENTITY_ICON is compiled. */ readonly icon?: string;
    /** Wire field6,bool. */ readonly disabled_by_default?: boolean;
    /** Wire field7,EntityCategory. Known values:esphomeNativeEnums.EntityCategory;unknown numeric values remain valid. */ readonly entity_category?: number;
    /** Wire field8,string. Firmware-declared maximum 47 bytes;not a transport framing limit. */ readonly device_class?: string;
    /** Wire field9,string,repeated (packed or unpacked input accepted). */ readonly event_types?: readonly string[];
    /** Wire field10,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native EventResponse;message ID108,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface EventResponse {
    /** Wire field1,fixed32. */ readonly key?: number;
    /** Wire field2,string. */ readonly event_type?: string;
    /** Wire field3,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native ListEntitiesValveResponse;message ID109,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface ListEntitiesValveResponse {
    /** Wire field1,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly object_id?: string;
    /** Wire field2,fixed32. */ readonly key?: number;
    /** Wire field3,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly name?: string;
    /** Wire field5,string. Firmware-declared maximum 63 bytes;not a transport framing limit. Emitted when USE_ENTITY_ICON is compiled. */ readonly icon?: string;
    /** Wire field6,bool. */ readonly disabled_by_default?: boolean;
    /** Wire field7,EntityCategory. Known values:esphomeNativeEnums.EntityCategory;unknown numeric values remain valid. */ readonly entity_category?: number;
    /** Wire field8,string. Firmware-declared maximum 47 bytes;not a transport framing limit. */ readonly device_class?: string;
    /** Wire field9,bool. */ readonly assumed_state?: boolean;
    /** Wire field10,bool. */ readonly supports_position?: boolean;
    /** Wire field11,bool. */ readonly supports_stop?: boolean;
    /** Wire field12,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native ValveStateResponse;message ID110,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface ValveStateResponse {
    /** Wire field1,fixed32. */ readonly key?: number;
    /** Wire field2,float. */ readonly position?: number;
    /** Wire field3,ValveOperation. Known values:esphomeNativeEnums.ValveOperation;unknown numeric values remain valid. */ readonly current_operation?: number;
    /** Wire field4,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native ValveCommandRequest;message ID111,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface ValveCommandRequest {
    /** Wire field1,fixed32. */ readonly key?: number;
    /** Wire field2,bool. */ readonly has_position?: boolean;
    /** Wire field3,float. */ readonly position?: number;
    /** Wire field4,bool. */ readonly stop?: boolean;
    /** Wire field5,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native ListEntitiesDateTimeResponse;message ID112,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface ListEntitiesDateTimeResponse {
    /** Wire field1,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly object_id?: string;
    /** Wire field2,fixed32. */ readonly key?: number;
    /** Wire field3,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly name?: string;
    /** Wire field5,string. Firmware-declared maximum 63 bytes;not a transport framing limit. Emitted when USE_ENTITY_ICON is compiled. */ readonly icon?: string;
    /** Wire field6,bool. */ readonly disabled_by_default?: boolean;
    /** Wire field7,EntityCategory. Known values:esphomeNativeEnums.EntityCategory;unknown numeric values remain valid. */ readonly entity_category?: number;
    /** Wire field8,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native DateTimeStateResponse;message ID113,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface DateTimeStateResponse {
    /** Wire field1,fixed32. */ readonly key?: number;
    /** Wire field2,bool. */ readonly missing_state?: boolean;
    /** Wire field3,fixed32. */ readonly epoch_seconds?: number;
    /** Wire field4,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native DateTimeCommandRequest;message ID114,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface DateTimeCommandRequest {
    /** Wire field1,fixed32. */ readonly key?: number;
    /** Wire field2,fixed32. */ readonly epoch_seconds?: number;
    /** Wire field3,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native ListEntitiesUpdateResponse;message ID116,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface ListEntitiesUpdateResponse {
    /** Wire field1,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly object_id?: string;
    /** Wire field2,fixed32. */ readonly key?: number;
    /** Wire field3,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly name?: string;
    /** Wire field5,string. Firmware-declared maximum 63 bytes;not a transport framing limit. Emitted when USE_ENTITY_ICON is compiled. */ readonly icon?: string;
    /** Wire field6,bool. */ readonly disabled_by_default?: boolean;
    /** Wire field7,EntityCategory. Known values:esphomeNativeEnums.EntityCategory;unknown numeric values remain valid. */ readonly entity_category?: number;
    /** Wire field8,string. Firmware-declared maximum 47 bytes;not a transport framing limit. */ readonly device_class?: string;
    /** Wire field9,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native UpdateStateResponse;message ID117,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface UpdateStateResponse {
    /** Wire field1,fixed32. */ readonly key?: number;
    /** Wire field2,bool. */ readonly missing_state?: boolean;
    /** Wire field3,bool. */ readonly in_progress?: boolean;
    /** Wire field4,bool. */ readonly has_progress?: boolean;
    /** Wire field5,float. */ readonly progress?: number;
    /** Wire field6,string. */ readonly current_version?: string;
    /** Wire field7,string. */ readonly latest_version?: string;
    /** Wire field8,string. */ readonly title?: string;
    /** Wire field9,string. */ readonly release_summary?: string;
    /** Wire field10,string. */ readonly release_url?: string;
    /** Wire field11,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native UpdateCommandRequest;message ID118,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface UpdateCommandRequest {
    /** Wire field1,fixed32. */ readonly key?: number;
    /** Wire field2,UpdateCommand. Known values:esphomeNativeEnums.UpdateCommand;unknown numeric values remain valid. */ readonly command?: number;
    /** Wire field3,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
}
/** Native ZWaveProxyFrame;message ID128,direction both. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface ZWaveProxyFrame {
    /** Wire field1,bytes. */ readonly data?: Uint8Array;
}
/** Native ZWaveProxyRequest;message ID129,direction both. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface ZWaveProxyRequest {
    /** Wire field1,ZWaveProxyRequestType. Known values:esphomeNativeEnums.ZWaveProxyRequestType;unknown numeric values remain valid. */ readonly type?: number;
    /** Wire field2,bytes. */ readonly data?: Uint8Array;
}
/** Native ZWaveProxyRequestResponse;message ID151,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface ZWaveProxyRequestResponse {
    /** Wire field1,ZWaveProxyRequestType. Known values:esphomeNativeEnums.ZWaveProxyRequestType;unknown numeric values remain valid. */ readonly type?: number;
    /** Wire field2,ZWaveProxyStatus. Known values:esphomeNativeEnums.ZWaveProxyStatus;unknown numeric values remain valid. */ readonly status?: number;
}
/** Native ListEntitiesInfraredResponse;message ID135,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface ListEntitiesInfraredResponse {
    /** Wire field1,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly object_id?: string;
    /** Wire field2,fixed32. */ readonly key?: number;
    /** Wire field3,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly name?: string;
    /** Wire field4,string. Firmware-declared maximum 63 bytes;not a transport framing limit. Emitted when USE_ENTITY_ICON is compiled. */ readonly icon?: string;
    /** Wire field5,bool. */ readonly disabled_by_default?: boolean;
    /** Wire field6,EntityCategory. Known values:esphomeNativeEnums.EntityCategory;unknown numeric values remain valid. */ readonly entity_category?: number;
    /** Wire field7,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
    /** Wire field8,uint32. */ readonly capabilities?: number;
    /** Wire field9,uint32. */ readonly receiver_frequency?: number;
}
/** Native InfraredRFTransmitRawTimingsRequest;message ID136,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface InfraredRFTransmitRawTimingsRequest {
    /** Wire field1,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
    /** Wire field2,fixed32. */ readonly key?: number;
    /** Wire field3,uint32. */ readonly carrier_frequency?: number;
    /** Wire field4,uint32. */ readonly repeat_count?: number;
    /** Wire field5,sint32,repeated (packed or unpacked input accepted). */ readonly timings?: readonly number[];
    /** Wire field6,uint32. */ readonly modulation?: number;
}
/** Native InfraredRFReceiveEvent;message ID137,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface InfraredRFReceiveEvent {
    /** Wire field1,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
    /** Wire field2,fixed32. */ readonly key?: number;
    /** Wire field3,sint32,repeated (packed or unpacked input accepted). */ readonly timings?: readonly number[];
}
/** Native InfraredRFTransmitCompleteResponse;message ID153,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface InfraredRFTransmitCompleteResponse {
    /** Wire field1,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
    /** Wire field2,fixed32. */ readonly key?: number;
    /** Wire field3,bool. */ readonly success?: boolean;
}
/** Native ListEntitiesRadioFrequencyResponse;message ID148,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface ListEntitiesRadioFrequencyResponse {
    /** Wire field1,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly object_id?: string;
    /** Wire field2,fixed32. */ readonly key?: number;
    /** Wire field3,string. Firmware-declared maximum 120 bytes;not a transport framing limit. */ readonly name?: string;
    /** Wire field4,string. Firmware-declared maximum 63 bytes;not a transport framing limit. Emitted when USE_ENTITY_ICON is compiled. */ readonly icon?: string;
    /** Wire field5,bool. */ readonly disabled_by_default?: boolean;
    /** Wire field6,EntityCategory. Known values:esphomeNativeEnums.EntityCategory;unknown numeric values remain valid. */ readonly entity_category?: number;
    /** Wire field7,uint32. Emitted when USE_DEVICES is compiled. */ readonly device_id?: number;
    /** Wire field8,uint32. */ readonly capabilities?: number;
    /** Wire field9,uint32. */ readonly frequency_min?: number;
    /** Wire field10,uint32. */ readonly frequency_max?: number;
    /** Wire field11,uint32. */ readonly supported_modulations?: number;
}
/** Native SerialProxyConfigureRequest;message ID138,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface SerialProxyConfigureRequest {
    /** Wire field1,uint32. */ readonly instance?: number;
    /** Wire field2,uint32. */ readonly baudrate?: number;
    /** Wire field3,bool. */ readonly flow_control?: boolean;
    /** Wire field4,SerialProxyParity. Known values:esphomeNativeEnums.SerialProxyParity;unknown numeric values remain valid. */ readonly parity?: number;
    /** Wire field5,uint32. */ readonly stop_bits?: number;
    /** Wire field6,uint32. */ readonly data_size?: number;
}
/** Native SerialProxyDataReceived;message ID139,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface SerialProxyDataReceived {
    /** Wire field1,uint32. */ readonly instance?: number;
    /** Wire field2,bytes. */ readonly data?: Uint8Array;
}
/** Native SerialProxyWriteRequest;message ID140,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface SerialProxyWriteRequest {
    /** Wire field1,uint32. */ readonly instance?: number;
    /** Wire field2,bytes. */ readonly data?: Uint8Array;
}
/** Native SerialProxySetModemPinsRequest;message ID141,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface SerialProxySetModemPinsRequest {
    /** Wire field1,uint32. */ readonly instance?: number;
    /** Wire field2,uint32. */ readonly line_states?: number;
}
/** Native SerialProxyGetModemPinsRequest;message ID142,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface SerialProxyGetModemPinsRequest {
    /** Wire field1,uint32. */ readonly instance?: number;
}
/** Native SerialProxyGetModemPinsResponse;message ID143,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface SerialProxyGetModemPinsResponse {
    /** Wire field1,uint32. */ readonly instance?: number;
    /** Wire field2,uint32. */ readonly line_states?: number;
    /** Wire field3,SerialProxyStatus. Known values:esphomeNativeEnums.SerialProxyStatus;unknown numeric values remain valid. */ readonly status?: number;
}
/** Native SerialProxyRequest;message ID144,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface SerialProxyRequest {
    /** Wire field1,uint32. */ readonly instance?: number;
    /** Wire field2,SerialProxyRequestType. Known values:esphomeNativeEnums.SerialProxyRequestType;unknown numeric values remain valid. */ readonly type?: number;
}
/** Native SerialProxyRequestResponse;message ID147,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface SerialProxyRequestResponse {
    /** Wire field1,uint32. */ readonly instance?: number;
    /** Wire field2,SerialProxyRequestType. Known values:esphomeNativeEnums.SerialProxyRequestType;unknown numeric values remain valid. */ readonly type?: number;
    /** Wire field3,SerialProxyStatus. Known values:esphomeNativeEnums.SerialProxyStatus;unknown numeric values remain valid. */ readonly status?: number;
    /** Wire field4,string. */ readonly error_message?: string;
}
/** Native SerialProxySetModeRequest;message ID152,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface SerialProxySetModeRequest {
    /** Wire field1,uint32. */ readonly instance?: number;
    /** Wire field2,SerialProxyMode. Known values:esphomeNativeEnums.SerialProxyMode;unknown numeric values remain valid. */ readonly mode?: number;
}
/** Native SubscribeSerialProxyIdentityRequest;message ID154,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface SubscribeSerialProxyIdentityRequest {
}
/** Native UsbDeviceDescriptor;nested structure. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface UsbDeviceDescriptor {
    /** Wire field1,uint32. */ readonly vendor_id?: number;
    /** Wire field2,uint32. */ readonly product_id?: number;
    /** Wire field3,uint32. */ readonly bcd_device?: number;
    /** Wire field4,uint32. */ readonly interface_number?: number;
    /** Wire field5,uint32. */ readonly interface_class?: number;
    /** Wire field6,uint32. */ readonly port_number?: number;
}
/** Native SerialProxyIdentity;message ID155,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface SerialProxyIdentity {
    /** Wire field1,uint32. */ readonly instance?: number;
    /** Wire field2,SerialProxyIdentitySource. Known values:esphomeNativeEnums.SerialProxyIdentitySource;unknown numeric values remain valid. */ readonly source?: number;
    /** Wire field3,uint32. */ readonly flags?: number;
    /** Wire field4,string. */ readonly manufacturer?: string;
    /** Wire field5,string. */ readonly product?: string;
    /** Wire field6,string. */ readonly serial_number?: string;
    /** Wire field7,UsbDeviceDescriptor. */ readonly usb?: UsbDeviceDescriptor;
}
/** Native BluetoothSetConnectionParamsRequest;message ID145,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface BluetoothSetConnectionParamsRequest {
    /** Wire field1,uint64. */ readonly address?: bigint;
    /** Wire field2,uint32. */ readonly min_interval?: number;
    /** Wire field3,uint32. */ readonly max_interval?: number;
    /** Wire field4,uint32. */ readonly latency?: number;
    /** Wire field5,uint32. */ readonly timeout?: number;
}
/** Native BluetoothSetConnectionParamsResponse;message ID146,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface BluetoothSetConnectionParamsResponse {
    /** Wire field1,uint64. */ readonly address?: bigint;
    /** Wire field2,int32. */ readonly error?: number;
}
/** Native SendspinPairingTokenRequest;message ID159,direction client. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface SendspinPairingTokenRequest {
}
/** Native SendspinPairingTokenResponse;message ID160,direction server. Fields are wire-present only;proto3 omitted defaults are not materialized. */
export interface SendspinPairingTokenResponse {
    /** Wire field1,SendspinPairingTokenStatus. Known values:esphomeNativeEnums.SendspinPairingTokenStatus;unknown numeric values remain valid. */ readonly status?: number;
    /** Wire field2,string. Firmware-declared maximum 127 bytes;not a transport framing limit. */ readonly token?: string;
}
export interface EsphomeNativeMessages {
    readonly HelloRequest: HelloRequest;
    readonly HelloResponse: HelloResponse;
    readonly AuthenticationRequest: AuthenticationRequest;
    readonly AuthenticationResponse: AuthenticationResponse;
    readonly DisconnectRequest: DisconnectRequest;
    readonly DisconnectResponse: DisconnectResponse;
    readonly PingRequest: PingRequest;
    readonly PingResponse: PingResponse;
    readonly DeviceInfoRequest: DeviceInfoRequest;
    readonly AreaInfo: AreaInfo;
    readonly DeviceInfo: DeviceInfo;
    readonly SerialProxyInfo: SerialProxyInfo;
    readonly DeviceInfoResponse: DeviceInfoResponse;
    readonly DeviceCapabilitiesRequest: DeviceCapabilitiesRequest;
    readonly BluetoothProxyCapabilities: BluetoothProxyCapabilities;
    readonly VoiceAssistantCapabilities: VoiceAssistantCapabilities;
    readonly ZWaveProxyCapabilities: ZWaveProxyCapabilities;
    readonly WizardCapabilities: WizardCapabilities;
    readonly SendspinCapabilities: SendspinCapabilities;
    readonly DeviceCapabilitiesResponse: DeviceCapabilitiesResponse;
    readonly DeviceWizardRequest: DeviceWizardRequest;
    readonly DeviceWizardResponse: DeviceWizardResponse;
    readonly WizardInputSetRequest: WizardInputSetRequest;
    readonly ListEntitiesRequest: ListEntitiesRequest;
    readonly ListEntitiesDoneResponse: ListEntitiesDoneResponse;
    readonly SubscribeStatesRequest: SubscribeStatesRequest;
    readonly ListEntitiesBinarySensorResponse: ListEntitiesBinarySensorResponse;
    readonly BinarySensorStateResponse: BinarySensorStateResponse;
    readonly ListEntitiesCoverResponse: ListEntitiesCoverResponse;
    readonly CoverStateResponse: CoverStateResponse;
    readonly CoverCommandRequest: CoverCommandRequest;
    readonly ListEntitiesFanResponse: ListEntitiesFanResponse;
    readonly FanStateResponse: FanStateResponse;
    readonly FanCommandRequest: FanCommandRequest;
    readonly ListEntitiesLightResponse: ListEntitiesLightResponse;
    readonly LightStateResponse: LightStateResponse;
    readonly LightCommandRequest: LightCommandRequest;
    readonly ListEntitiesSensorResponse: ListEntitiesSensorResponse;
    readonly SensorStateResponse: SensorStateResponse;
    readonly ListEntitiesSwitchResponse: ListEntitiesSwitchResponse;
    readonly SwitchStateResponse: SwitchStateResponse;
    readonly SwitchCommandRequest: SwitchCommandRequest;
    readonly ListEntitiesTextSensorResponse: ListEntitiesTextSensorResponse;
    readonly TextSensorStateResponse: TextSensorStateResponse;
    readonly SubscribeLogsRequest: SubscribeLogsRequest;
    readonly SubscribeLogsResponse: SubscribeLogsResponse;
    readonly NoiseEncryptionSetKeyRequest: NoiseEncryptionSetKeyRequest;
    readonly NoiseEncryptionSetKeyResponse: NoiseEncryptionSetKeyResponse;
    readonly SubscribeHomeassistantServicesRequest: SubscribeHomeassistantServicesRequest;
    readonly HomeassistantServiceMap: HomeassistantServiceMap;
    readonly HomeassistantActionRequest: HomeassistantActionRequest;
    readonly HomeassistantActionResponse: HomeassistantActionResponse;
    readonly SubscribeHomeAssistantStatesRequest: SubscribeHomeAssistantStatesRequest;
    readonly SubscribeHomeAssistantStateResponse: SubscribeHomeAssistantStateResponse;
    readonly HomeAssistantStateResponse: HomeAssistantStateResponse;
    readonly GetTimeRequest: GetTimeRequest;
    readonly DSTRule: DSTRule;
    readonly ParsedTimezone: ParsedTimezone;
    readonly GetTimeResponse: GetTimeResponse;
    readonly ListEntitiesServicesArgument: ListEntitiesServicesArgument;
    readonly ListEntitiesServicesResponse: ListEntitiesServicesResponse;
    readonly ExecuteServiceArgument: ExecuteServiceArgument;
    readonly ExecuteServiceRequest: ExecuteServiceRequest;
    readonly ExecuteServiceResponse: ExecuteServiceResponse;
    readonly ListEntitiesCameraResponse: ListEntitiesCameraResponse;
    readonly CameraImageResponse: CameraImageResponse;
    readonly CameraImageRequest: CameraImageRequest;
    readonly ListEntitiesClimateResponse: ListEntitiesClimateResponse;
    readonly ClimateStateResponse: ClimateStateResponse;
    readonly ClimateCommandRequest: ClimateCommandRequest;
    readonly ListEntitiesWaterHeaterResponse: ListEntitiesWaterHeaterResponse;
    readonly WaterHeaterStateResponse: WaterHeaterStateResponse;
    readonly WaterHeaterCommandRequest: WaterHeaterCommandRequest;
    readonly ListEntitiesNumberResponse: ListEntitiesNumberResponse;
    readonly NumberStateResponse: NumberStateResponse;
    readonly NumberCommandRequest: NumberCommandRequest;
    readonly ListEntitiesSelectResponse: ListEntitiesSelectResponse;
    readonly SelectStateResponse: SelectStateResponse;
    readonly SelectCommandRequest: SelectCommandRequest;
    readonly ListEntitiesSirenResponse: ListEntitiesSirenResponse;
    readonly SirenStateResponse: SirenStateResponse;
    readonly SirenCommandRequest: SirenCommandRequest;
    readonly ListEntitiesLockResponse: ListEntitiesLockResponse;
    readonly LockStateResponse: LockStateResponse;
    readonly LockCommandRequest: LockCommandRequest;
    readonly ListEntitiesButtonResponse: ListEntitiesButtonResponse;
    readonly ButtonCommandRequest: ButtonCommandRequest;
    readonly MediaPlayerSupportedFormat: MediaPlayerSupportedFormat;
    readonly ListEntitiesMediaPlayerResponse: ListEntitiesMediaPlayerResponse;
    readonly MediaPlayerStateResponse: MediaPlayerStateResponse;
    readonly MediaPlayerCommandRequest: MediaPlayerCommandRequest;
    readonly SubscribeBluetoothLEAdvertisementsRequest: SubscribeBluetoothLEAdvertisementsRequest;
    readonly BluetoothServiceData: BluetoothServiceData;
    readonly BluetoothLEAdvertisementResponse: BluetoothLEAdvertisementResponse;
    readonly BluetoothLERawAdvertisement: BluetoothLERawAdvertisement;
    readonly BluetoothLERawAdvertisementsResponse: BluetoothLERawAdvertisementsResponse;
    readonly BluetoothDeviceRequest: BluetoothDeviceRequest;
    readonly BluetoothDeviceConnectionResponse: BluetoothDeviceConnectionResponse;
    readonly BluetoothGATTGetServicesRequest: BluetoothGATTGetServicesRequest;
    readonly BluetoothGATTDescriptor: BluetoothGATTDescriptor;
    readonly BluetoothGATTCharacteristic: BluetoothGATTCharacteristic;
    readonly BluetoothGATTService: BluetoothGATTService;
    readonly BluetoothGATTGetServicesResponse: BluetoothGATTGetServicesResponse;
    readonly BluetoothGATTGetServicesDoneResponse: BluetoothGATTGetServicesDoneResponse;
    readonly BluetoothGATTReadRequest: BluetoothGATTReadRequest;
    readonly BluetoothGATTReadResponse: BluetoothGATTReadResponse;
    readonly BluetoothGATTWriteRequest: BluetoothGATTWriteRequest;
    readonly BluetoothGATTReadDescriptorRequest: BluetoothGATTReadDescriptorRequest;
    readonly BluetoothGATTWriteDescriptorRequest: BluetoothGATTWriteDescriptorRequest;
    readonly BluetoothGATTNotifyRequest: BluetoothGATTNotifyRequest;
    readonly BluetoothGATTNotifyDataResponse: BluetoothGATTNotifyDataResponse;
    readonly SubscribeBluetoothConnectionsFreeRequest: SubscribeBluetoothConnectionsFreeRequest;
    readonly BluetoothConnectionsFreeResponse: BluetoothConnectionsFreeResponse;
    readonly BluetoothGATTErrorResponse: BluetoothGATTErrorResponse;
    readonly BluetoothGATTWriteResponse: BluetoothGATTWriteResponse;
    readonly BluetoothGATTNotifyResponse: BluetoothGATTNotifyResponse;
    readonly BluetoothDevicePairingResponse: BluetoothDevicePairingResponse;
    readonly BluetoothDeviceUnpairingResponse: BluetoothDeviceUnpairingResponse;
    readonly UnsubscribeBluetoothLEAdvertisementsRequest: UnsubscribeBluetoothLEAdvertisementsRequest;
    readonly BluetoothDeviceClearCacheResponse: BluetoothDeviceClearCacheResponse;
    readonly BluetoothScannerStateResponse: BluetoothScannerStateResponse;
    readonly BluetoothScannerSetModeRequest: BluetoothScannerSetModeRequest;
    readonly SubscribeVoiceAssistantRequest: SubscribeVoiceAssistantRequest;
    readonly VoiceAssistantAudioSettings: VoiceAssistantAudioSettings;
    readonly VoiceAssistantRequest: VoiceAssistantRequest;
    readonly VoiceAssistantResponse: VoiceAssistantResponse;
    readonly VoiceAssistantEventData: VoiceAssistantEventData;
    readonly VoiceAssistantEventResponse: VoiceAssistantEventResponse;
    readonly VoiceAssistantAudio: VoiceAssistantAudio;
    readonly VoiceAssistantTimerEventResponse: VoiceAssistantTimerEventResponse;
    readonly VoiceAssistantAnnounceRequest: VoiceAssistantAnnounceRequest;
    readonly VoiceAssistantAnnounceFinished: VoiceAssistantAnnounceFinished;
    readonly VoiceAssistantWakeWord: VoiceAssistantWakeWord;
    readonly VoiceAssistantExternalWakeWord: VoiceAssistantExternalWakeWord;
    readonly VoiceAssistantConfigurationRequest: VoiceAssistantConfigurationRequest;
    readonly VoiceAssistantConfigurationResponse: VoiceAssistantConfigurationResponse;
    readonly VoiceAssistantSetConfiguration: VoiceAssistantSetConfiguration;
    readonly ListEntitiesAlarmControlPanelResponse: ListEntitiesAlarmControlPanelResponse;
    readonly AlarmControlPanelStateResponse: AlarmControlPanelStateResponse;
    readonly AlarmControlPanelCommandRequest: AlarmControlPanelCommandRequest;
    readonly ListEntitiesTextResponse: ListEntitiesTextResponse;
    readonly TextStateResponse: TextStateResponse;
    readonly TextCommandRequest: TextCommandRequest;
    readonly ListEntitiesDateResponse: ListEntitiesDateResponse;
    readonly DateStateResponse: DateStateResponse;
    readonly DateCommandRequest: DateCommandRequest;
    readonly ListEntitiesTimeResponse: ListEntitiesTimeResponse;
    readonly TimeStateResponse: TimeStateResponse;
    readonly TimeCommandRequest: TimeCommandRequest;
    readonly ListEntitiesEventResponse: ListEntitiesEventResponse;
    readonly EventResponse: EventResponse;
    readonly ListEntitiesValveResponse: ListEntitiesValveResponse;
    readonly ValveStateResponse: ValveStateResponse;
    readonly ValveCommandRequest: ValveCommandRequest;
    readonly ListEntitiesDateTimeResponse: ListEntitiesDateTimeResponse;
    readonly DateTimeStateResponse: DateTimeStateResponse;
    readonly DateTimeCommandRequest: DateTimeCommandRequest;
    readonly ListEntitiesUpdateResponse: ListEntitiesUpdateResponse;
    readonly UpdateStateResponse: UpdateStateResponse;
    readonly UpdateCommandRequest: UpdateCommandRequest;
    readonly ZWaveProxyFrame: ZWaveProxyFrame;
    readonly ZWaveProxyRequest: ZWaveProxyRequest;
    readonly ZWaveProxyRequestResponse: ZWaveProxyRequestResponse;
    readonly ListEntitiesInfraredResponse: ListEntitiesInfraredResponse;
    readonly InfraredRFTransmitRawTimingsRequest: InfraredRFTransmitRawTimingsRequest;
    readonly InfraredRFReceiveEvent: InfraredRFReceiveEvent;
    readonly InfraredRFTransmitCompleteResponse: InfraredRFTransmitCompleteResponse;
    readonly ListEntitiesRadioFrequencyResponse: ListEntitiesRadioFrequencyResponse;
    readonly SerialProxyConfigureRequest: SerialProxyConfigureRequest;
    readonly SerialProxyDataReceived: SerialProxyDataReceived;
    readonly SerialProxyWriteRequest: SerialProxyWriteRequest;
    readonly SerialProxySetModemPinsRequest: SerialProxySetModemPinsRequest;
    readonly SerialProxyGetModemPinsRequest: SerialProxyGetModemPinsRequest;
    readonly SerialProxyGetModemPinsResponse: SerialProxyGetModemPinsResponse;
    readonly SerialProxyRequest: SerialProxyRequest;
    readonly SerialProxyRequestResponse: SerialProxyRequestResponse;
    readonly SerialProxySetModeRequest: SerialProxySetModeRequest;
    readonly SubscribeSerialProxyIdentityRequest: SubscribeSerialProxyIdentityRequest;
    readonly UsbDeviceDescriptor: UsbDeviceDescriptor;
    readonly SerialProxyIdentity: SerialProxyIdentity;
    readonly BluetoothSetConnectionParamsRequest: BluetoothSetConnectionParamsRequest;
    readonly BluetoothSetConnectionParamsResponse: BluetoothSetConnectionParamsResponse;
    readonly SendspinPairingTokenRequest: SendspinPairingTokenRequest;
    readonly SendspinPairingTokenResponse: SendspinPairingTokenResponse;
}
export type EsphomeNativeMessageName = keyof EsphomeNativeMessages;
export type EsphomeNativeMessage<N extends EsphomeNativeMessageName> = EsphomeNativeMessages[N];
