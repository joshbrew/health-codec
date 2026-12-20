export declare const ultraleapHapticsContract: {
    readonly profile: "ultraleap-haptics-4.1.1-windows-x64-hdk-rec192";
    readonly sdkVersion: "4.1.1";
    readonly sdkBuildDate: "2023-09-19";
    readonly platform: "Windows-Win64";
    readonly variant: "Public";
    readonly documentedHardware: readonly ["HDK-REC192"];
    readonly incompatibleHardware: readonly ["STRATOS Explore", "STRATOS Inspire"];
    readonly nativeExecutorInThisEntry: false;
    readonly constants: {
        readonly ULH_OK: 0;
        readonly ULH_ERROR_INVALID_ARGUMENT: -4097;
        readonly ULH_ERROR_NULL_ARGUMENT: -4098;
        readonly ULH_ERROR_DEVICE_NOT_CONNECTED: -8193;
        readonly ULH_ERROR_DEVICE_NOT_OPEN: -8194;
        readonly ULH_ERROR_DEVICE_HAS_ERRORS: -8195;
        readonly ULH_ERROR_DEVICE_ALREADY_OPENED: -8196;
        readonly ULH_ERROR_DEVICE_FEATURE_UNSUPPORTED: -8197;
        readonly ULH_ERROR_INTERNAL: -49374;
        readonly ULH_ERROR_NO_IMPL: -57005;
        readonly ULH_CONNTYPE_NONE: 0;
        readonly ULH_CONNTYPE_UNKNOWN: 1;
        readonly ULH_CONNTYPE_HID: 16;
        readonly ULH_HAPEV3_PARAMETER_DRAW_FREQUENCY: 0;
        readonly ULH_HAPEV3_PARAMETER_MAX_T: 1;
        readonly ULH_HAPEV3_PARAMETER_A: 2;
        readonly ULH_HAPEV3_PARAMETER_B: 3;
        readonly ULH_HAPEV3_PARAMETER_a: 4;
        readonly ULH_HAPEV3_PARAMETER_b: 5;
        readonly ULH_HAPEV3_PARAMETER_d: 6;
        readonly ULH_HAPEV3_PARAMETER_k: 7;
        readonly ULH_HAPEV3_TRANSFORM_T1: 0;
        readonly ULH_HAPEV3_TRANSFORM_T1A1: 1;
        readonly ULH_HAPEV3_TRANSFORM_T1A2: 2;
        readonly ULH_HAPEV3_TRANSFORM_T2: 3;
        readonly ULH_HAPEV3_TRANSFORM_T2A1: 4;
        readonly ULH_HAPEV3_TRANSFORM_T2A2: 5;
        readonly ULH_HAPEV3_COMMAND_T1A1_RESET_COUNT: 2;
        readonly ULH_HAPEV3_COMMAND_T2A1_RESET_COUNT: 3;
        readonly ULH_HAPEV3_COMMAND_T1A1_SWITCH_COUNT: 4;
        readonly ULH_HAPEV3_COMMAND_T1A2_SWITCH_COUNT: 5;
        readonly ULH_HAPEV3_COMMAND_T2A1_SWITCH_COUNT: 6;
        readonly ULH_HAPEV3_COMMAND_T2A2_SWITCH_COUNT: 7;
        readonly ULH_HAPEV3_COMMAND_ENABLE_ANIMATOR: 8;
        readonly ULH_HAPEV3_COMMAND_ENABLE_PAINTER: 9;
        readonly ULH_HAPEV3_COMMAND_ENABLE_ENVELOPE: 10;
        readonly ULH_HAPEV3_ENVELOPE_FORWARD: 0;
        readonly ULH_HAPEV3_ENVELOPE_BACKWARD: 1;
        readonly ULH_HAPEV3_ENVELOPE_PINGPONG: 2;
        readonly ULH_HAPEV3_ENVELOPE_RANDOM: 3;
        readonly ULH_HAPEV3_PAINTER_FORWARD: 0;
        readonly ULH_HAPEV3_PAINTER_BACKWARD: 1;
        readonly ULH_HAPEV3_PAINTER_PINGPONG: 2;
        readonly ULH_HAPEV3_PAINTER_RANDOM: 3;
        readonly ULH_HAPEV3_TRANSITION_LINEAR: 0;
        readonly ULH_HAPEV3_TRANSITION_COSINE: 1;
        readonly ULH_HAPE_VERSION_NONE: 0;
        readonly ULH_HAPE_VERSION_V3: 3;
    };
    readonly functions: {
        readonly ulh_init: {
            readonly returns: "ulh_status";
            readonly parameters: readonly ["ulh_context** ctx"];
            readonly effect: "lifecycle";
            readonly outOrInOut: readonly ["ulh_context** ctx"];
        };
        readonly ulh_exit: {
            readonly returns: "ulh_status";
            readonly parameters: readonly ["ulh_context* ctx"];
            readonly effect: "lifecycle";
        };
        readonly ulh_device_info_make_list: {
            readonly returns: "ulh_status";
            readonly parameters: readonly ["ulh_context* ctx", "ulh_device_info*** device_info_list", "size_t* device_count"];
            readonly effect: "lifecycle";
            readonly outOrInOut: readonly ["ulh_device_info*** device_info_list", "size_t* device_count"];
        };
        readonly ulh_device_info_free_list: {
            readonly returns: "ulh_status";
            readonly parameters: readonly ["ulh_device_info** device_info_list", "size_t device_count", "bool unref_devices"];
            readonly effect: "lifecycle";
            readonly outOrInOut: readonly ["ulh_device_info** device_info_list"];
        };
        readonly ulh_device_open: {
            readonly returns: "ulh_status";
            readonly parameters: readonly ["ulh_device_info* device_info", "ulh_device** device"];
            readonly effect: "lifecycle";
            readonly outOrInOut: readonly ["ulh_device** device"];
        };
        readonly ulh_device_get_info: {
            readonly returns: "ulh_device_info*";
            readonly parameters: readonly ["ulh_device* device"];
            readonly effect: "query";
        };
        readonly ulh_device_get_firmware_versions: {
            readonly returns: "ulh_status";
            readonly parameters: readonly ["const ulh_device* device", "ulh_firmware_versions* versions"];
            readonly effect: "query";
            readonly outOrInOut: readonly ["ulh_firmware_versions* versions"];
        };
        readonly ulh_device_close: {
            readonly returns: "ulh_status";
            readonly parameters: readonly ["ulh_device* device"];
            readonly effect: "lifecycle";
        };
        readonly ulh_device_open_manual: {
            readonly returns: "ulh_status";
            readonly parameters: readonly ["ulh_context* ctx", "ulh_connection_type conn", "const char* connect_path", "ulh_device** device"];
            readonly effect: "declared-unimplemented";
            readonly outOrInOut: readonly ["ulh_device** device"];
            readonly note: "Header declares ULH_ERROR_NO_IMPL;do not use as automatic fallback.";
        };
        readonly ulh_device_mock_create: {
            readonly returns: "ulh_status";
            readonly parameters: readonly ["ulh_context* ctx", "const char* model", "const char* serial", "ulh_device** device"];
            readonly effect: "mock-only";
            readonly outOrInOut: readonly ["ulh_device** device"];
        };
        readonly ulh_device_is_mock: {
            readonly returns: "ulh_status";
            readonly parameters: readonly ["const ulh_device* device", "bool* is_mock"];
            readonly effect: "query";
            readonly outOrInOut: readonly ["bool* is_mock"];
        };
        readonly ulh_device_info_is_mock: {
            readonly returns: "ulh_status";
            readonly parameters: readonly ["const ulh_device_info* device_info", "bool* is_mock"];
            readonly effect: "query";
            readonly outOrInOut: readonly ["bool* is_mock"];
        };
        readonly ulh_device_info_mock_set_connection_type: {
            readonly returns: "ulh_status";
            readonly parameters: readonly ["ulh_device_info* device_info", "ulh_connection_type type"];
            readonly effect: "mock-only";
        };
        readonly ulh_device_mock_set_control_point_update_frequency: {
            readonly returns: "ulh_status";
            readonly parameters: readonly ["ulh_device* device", "uint32_t update_frequency"];
            readonly effect: "mock-only";
        };
        readonly ulh_device_info_ref: {
            readonly returns: "ulh_status";
            readonly parameters: readonly ["ulh_device_info* device_info"];
            readonly effect: "lifecycle";
        };
        readonly ulh_device_info_unref: {
            readonly returns: "ulh_status";
            readonly parameters: readonly ["ulh_device_info* device_info"];
            readonly effect: "lifecycle";
        };
        readonly ulh_device_info_get_connection_type: {
            readonly returns: "ulh_connection_type";
            readonly parameters: readonly ["const ulh_device_info* device_info"];
            readonly effect: "query";
        };
        readonly ulh_device_is_connected: {
            readonly returns: "bool";
            readonly parameters: readonly ["const ulh_device* device"];
            readonly effect: "query";
        };
        readonly ulh_device_get_identifier: {
            readonly returns: "const char*";
            readonly parameters: readonly ["const ulh_device* device"];
            readonly effect: "query";
        };
        readonly ulh_device_get_model_name: {
            readonly returns: "const char*";
            readonly parameters: readonly ["const ulh_device* device"];
            readonly effect: "query";
        };
        readonly ulh_device_get_serial_number: {
            readonly returns: "const char*";
            readonly parameters: readonly ["const ulh_device* device"];
            readonly effect: "query";
        };
        readonly ulh_device_get_control_point_update_frequency: {
            readonly returns: "ulh_status";
            readonly parameters: readonly ["const ulh_device* device", "uint32_t* frequency"];
            readonly effect: "query";
            readonly outOrInOut: readonly ["uint32_t* frequency"];
        };
        readonly ulh_device_get_recent_control_point: {
            readonly returns: "ulh_status";
            readonly parameters: readonly ["const ulh_device* device", "ulh_control_point_at_time* cp"];
            readonly effect: "query";
            readonly outOrInOut: readonly ["ulh_control_point_at_time* cp"];
        };
        readonly ulh_device_get_control_point_history: {
            readonly returns: "ulh_status";
            readonly parameters: readonly ["const ulh_device* device", "ulh_control_point_at_time* buffer", "size_t* size"];
            readonly effect: "query";
            readonly outOrInOut: readonly ["ulh_control_point_at_time* buffer", "size_t* size"];
            readonly note: "Oldest-first non-consuming view;count is in/out capacity then written count.";
        };
        readonly ulh_device_consume_control_point_history: {
            readonly returns: "ulh_status";
            readonly parameters: readonly ["const ulh_device* device", "ulh_control_point_at_time* buffer", "size_t* size"];
            readonly effect: "history-mutation";
            readonly outOrInOut: readonly ["ulh_control_point_at_time* buffer", "size_t* size"];
            readonly note: "Oldest-first destructive consumption;must have a single coordinated reader.";
        };
        readonly ulh_device_clear_control_point_history: {
            readonly returns: "ulh_status";
            readonly parameters: readonly ["const ulh_device* device"];
            readonly effect: "history-mutation";
        };
        readonly ulh_device_get_control_point_history_max_size: {
            readonly returns: "ulh_status";
            readonly parameters: readonly ["const ulh_device* device", "size_t* max_size"];
            readonly effect: "query";
            readonly outOrInOut: readonly ["size_t* max_size"];
        };
        readonly ulh_device_set_control_point_history_max_size: {
            readonly returns: "ulh_status";
            readonly parameters: readonly ["ulh_device* device", "size_t max_size"];
            readonly effect: "history-mutation";
            readonly note: "Header says shrinking loses newest points;do not assume conventional oldest-drop behavior.";
        };
        readonly ulh_device_hape_get_version: {
            readonly returns: "ulh_status";
            readonly parameters: readonly ["const ulh_device* device", "ulh_hape_version* version"];
            readonly effect: "query";
            readonly outOrInOut: readonly ["ulh_hape_version* version"];
        };
        readonly ulh_device_hape_is_supported: {
            readonly returns: "ulh_status";
            readonly parameters: readonly ["const ulh_device* device", "bool* value"];
            readonly effect: "query";
            readonly outOrInOut: readonly ["bool* value"];
        };
        readonly ulh_device_hape_is_emitting: {
            readonly returns: "ulh_status";
            readonly parameters: readonly ["const ulh_device* device", "bool* value"];
            readonly effect: "query";
            readonly outOrInOut: readonly ["bool* value"];
        };
        readonly ulh_device_hape_start: {
            readonly returns: "ulh_status";
            readonly parameters: readonly ["ulh_device* device", "float softValue"];
            readonly effect: "emission-state";
            readonly note: "Status acknowledges instruction sending,not measured acoustic output or confirmed stop. softValue range is not specified by this header.";
        };
        readonly ulh_device_hape_stop: {
            readonly returns: "ulh_status";
            readonly parameters: readonly ["ulh_device* device", "float softValue"];
            readonly effect: "emission-state";
            readonly note: "Status acknowledges instruction sending,not measured acoustic output or confirmed stop. softValue range is not specified by this header.";
        };
        readonly ulh_device_hapev3_primitive_set_parameter: {
            readonly returns: "ulh_status";
            readonly parameters: readonly ["ulh_device* device", "ulh_hapev3_primitive_parameter parameter", "float value"];
            readonly effect: "emission-state";
        };
        readonly ulh_device_hapev3_animator_set_transform: {
            readonly returns: "ulh_status";
            readonly parameters: readonly ["ulh_device* device", "ulh_hapev3_animator_transform transform", "const float* matrix_3x3"];
            readonly effect: "emission-state";
        };
        readonly ulh_device_hapev3_send_command: {
            readonly returns: "ulh_status";
            readonly parameters: readonly ["ulh_device* device", "ulh_hapev3_command command", "uint32_t value"];
            readonly effect: "emission-state";
        };
        readonly ulh_device_hapev3_envelope_update_node: {
            readonly returns: "ulh_status";
            readonly parameters: readonly ["ulh_device* device", "ulh_hapev3_node node", "float intensity", "float t"];
            readonly effect: "emission-state";
        };
        readonly ulh_device_hapev3_envelope_set_transition: {
            readonly returns: "ulh_status";
            readonly parameters: readonly ["ulh_device* device", "ulh_hapev3_node node", "ulh_hapev3_node_transition transition"];
            readonly effect: "emission-state";
        };
        readonly ulh_device_hapev3_envelope_set_length: {
            readonly returns: "ulh_status";
            readonly parameters: readonly ["ulh_device* device", "uint32_t value"];
            readonly effect: "emission-state";
        };
        readonly ulh_device_hapev3_envelope_set_repeat_count: {
            readonly returns: "ulh_status";
            readonly parameters: readonly ["ulh_device* device", "uint32_t value"];
            readonly effect: "emission-state";
        };
        readonly ulh_device_hapev3_envelope_set_mode: {
            readonly returns: "ulh_status";
            readonly parameters: readonly ["ulh_device* device", "ulh_hapev3_envelope_mode mode"];
            readonly effect: "emission-state";
        };
        readonly ulh_device_hapev3_envelope_set_end_node: {
            readonly returns: "ulh_status";
            readonly parameters: readonly ["ulh_device* device", "ulh_hapev3_node node"];
            readonly effect: "emission-state";
        };
        readonly ulh_device_hapev3_envelope_set_master_volume: {
            readonly returns: "ulh_status";
            readonly parameters: readonly ["ulh_device* device", "float intensity"];
            readonly effect: "emission-state";
        };
        readonly ulh_device_hapev3_painter_update_node: {
            readonly returns: "ulh_status";
            readonly parameters: readonly ["ulh_device* device", "ulh_hapev3_node node", "float x", "float y", "float zRotation", "float xScale", "float yScale", "float t"];
            readonly effect: "emission-state";
        };
        readonly ulh_device_hapev3_painter_set_transition: {
            readonly returns: "ulh_status";
            readonly parameters: readonly ["ulh_device* device", "ulh_hapev3_node node", "ulh_hapev3_node_transition transition"];
            readonly effect: "emission-state";
        };
        readonly ulh_device_hapev3_painter_set_length: {
            readonly returns: "ulh_status";
            readonly parameters: readonly ["ulh_device* device", "uint32_t value"];
            readonly effect: "emission-state";
        };
        readonly ulh_device_hapev3_painter_set_repeat_count: {
            readonly returns: "ulh_status";
            readonly parameters: readonly ["ulh_device* device", "uint32_t value"];
            readonly effect: "emission-state";
        };
        readonly ulh_device_hapev3_painter_set_mode: {
            readonly returns: "ulh_status";
            readonly parameters: readonly ["ulh_device* device", "ulh_hapev3_painter_mode mode"];
            readonly effect: "emission-state";
        };
        readonly ulh_device_hapev3_painter_set_end_node: {
            readonly returns: "ulh_status";
            readonly parameters: readonly ["ulh_device* device", "ulh_hapev3_node node"];
            readonly effect: "emission-state";
        };
        readonly ulh_device_hapev3_set_tracker: {
            readonly returns: "ulh_status";
            readonly parameters: readonly ["ulh_device* device", "const float* matrix_4x4"];
            readonly effect: "emission-state";
        };
        readonly ulh_device_hapev3_load_json_string: {
            readonly returns: "ulh_status";
            readonly parameters: readonly ["ulh_device* device", "const char* json"];
            readonly effect: "emission-state";
        };
        readonly ulh_device_hapev3_load_json_file: {
            readonly returns: "ulh_status";
            readonly parameters: readonly ["ulh_device* device", "const char* path"];
            readonly effect: "emission-state";
        };
        readonly ulh_device_hapev3_reset_to_default: {
            readonly returns: "ulh_status";
            readonly parameters: readonly ["ulh_device* device"];
            readonly effect: "emission-state";
        };
        readonly ulh_get_version_info: {
            readonly returns: "const ulh_version_info*";
            readonly parameters: readonly [];
            readonly effect: "query";
        };
    };
    readonly layout: {
        readonly littleEndian: true;
        readonly statusBytes: 4;
        readonly pointerBytes: 8;
        readonly sizeTBytes: 8;
        readonly boolBytes: 1;
        readonly controlPointBytes: 28;
        readonly timedControlPointBytes: 36;
        readonly timedControlPointTimeOffset: 28;
        readonly firmwareContentBytes: 12;
        readonly firmwareVersionsBytes: 72;
        readonly versionInfoBytes: 56;
    };
    readonly boundaries: {
        readonly controlPoint: "Rendered or simulated command history,not measured acoustic pressure or physiological data";
        readonly time: "Original double;header does not define epoch or a host/device clock mapping";
        readonly firmware: "Six native version records,including valid/dirty bits and unknown padding";
        readonly stop: "Sent-command status,is_emitting query,closed handle and process exit are separate evidence";
        readonly stratos: "Example SDK2.6.5 reference only;no approved/pinned STRATOS native artifact inspected";
    };
};
