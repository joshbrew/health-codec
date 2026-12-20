// src/integrations/ultraleap-haptics/codec.ts
var ULTRALEAP_HAPTICS_PROFILE = "ultraleap-haptics-4.1.1-windows-x64-hdk-rec192";
var UltraleapHapticsError = class extends Error {
  constructor(code) {
    super(`Ultraleap haptics ${code}`);
    this.code = code;
    this.name = "UltraleapHapticsError";
  }
  code;
};
var fail = (code) => {
  throw new UltraleapHapticsError(code);
};
var typed = Object.getPrototypeOf(Uint8Array.prototype);
var lengthOf = Object.getOwnPropertyDescriptor(typed, "length").get;
var bufferOf = Object.getOwnPropertyDescriptor(typed, "buffer").get;
function bytes(input, max) {
  try {
    if (!(input instanceof Uint8Array)) return fail("format");
    const n = lengthOf.call(input);
    if (!(bufferOf.call(input) instanceof ArrayBuffer)) return fail("format");
    if (n > max) return fail("capacity");
    const owned = new Uint8Array(n);
    Uint8Array.prototype.set.call(owned, input);
    return owned;
  } catch (error) {
    if (error instanceof UltraleapHapticsError) throw error;
    return fail("format");
  }
}
function point(raw) {
  const v = new DataView(raw.buffer, raw.byteOffset, 36);
  return Object.freeze({ profile: ULTRALEAP_HAPTICS_PROFILE, cp: Object.freeze({ x: v.getFloat32(0, true), y: v.getFloat32(4, true), z: v.getFloat32(8, true), dx: v.getFloat32(12, true), dy: v.getFloat32(16, true), dz: v.getFloat32(20, true), intensity: v.getFloat32(24, true) }), time: v.getFloat64(28, true), raw });
}
function decodeUltraleapHapticsControlPoint(input) {
  const raw = bytes(input, 36);
  if (raw.length !== 36) return fail("format");
  return point(raw);
}
function decodeUltraleapHapticsHistory(input, writtenCount) {
  if (!Number.isSafeInteger(writtenCount) || writtenCount < 0) return fail("format");
  if (writtenCount > 4096) return fail("capacity");
  const raw = bytes(input, writtenCount * 36);
  if (raw.length !== writtenCount * 36) return fail("format");
  const records = [];
  for (let i = 0; i < writtenCount; i++) records.push(point(raw.subarray(i * 36, (i + 1) * 36)));
  return Object.freeze(records);
}
function decodeUltraleapHapticsFirmwareVersions(input) {
  const raw = bytes(input, 72);
  if (raw.length !== 72) return fail("format");
  const record = (at) => {
    const b = raw.subarray(at, at + 12);
    if (b[7] > 1 || b[8] > 1) return fail("format");
    return Object.freeze({ git_hash: new DataView(b.buffer, b.byteOffset, 12).getUint32(0, true), major: b[4], minor: b[5], patch: b[6], dirty: b[7] === 1, valid: b[8] === 1, raw: b });
  };
  return Object.freeze({ profile: ULTRALEAP_HAPTICS_PROFILE, fpga_solver_version: record(0), mcu_bootloader_version: record(12), mcu_dfu_flashloader_version: record(24), mcu_fpga_programmer_version: record(36), mcu_haptics_app_version: record(48), hardware_version: record(60), raw });
}

// src/integrations/ultraleap-haptics/contract.ts
var freeze = (v) => {
  if (v && typeof v === "object") {
    for (const x of Object.values(v)) freeze(x);
    Object.freeze(v);
  }
  return v;
};
var ultraleapHapticsContract = /* @__PURE__ */ freeze({
  "profile": "ultraleap-haptics-4.1.1-windows-x64-hdk-rec192",
  "sdkVersion": "4.1.1",
  "sdkBuildDate": "2023-09-19",
  "platform": "Windows-Win64",
  "variant": "Public",
  "documentedHardware": [
    "HDK-REC192"
  ],
  "incompatibleHardware": [
    "STRATOS Explore",
    "STRATOS Inspire"
  ],
  "nativeExecutorInThisEntry": false,
  "constants": {
    "ULH_OK": 0,
    "ULH_ERROR_INVALID_ARGUMENT": -4097,
    "ULH_ERROR_NULL_ARGUMENT": -4098,
    "ULH_ERROR_DEVICE_NOT_CONNECTED": -8193,
    "ULH_ERROR_DEVICE_NOT_OPEN": -8194,
    "ULH_ERROR_DEVICE_HAS_ERRORS": -8195,
    "ULH_ERROR_DEVICE_ALREADY_OPENED": -8196,
    "ULH_ERROR_DEVICE_FEATURE_UNSUPPORTED": -8197,
    "ULH_ERROR_INTERNAL": -49374,
    "ULH_ERROR_NO_IMPL": -57005,
    "ULH_CONNTYPE_NONE": 0,
    "ULH_CONNTYPE_UNKNOWN": 1,
    "ULH_CONNTYPE_HID": 16,
    "ULH_HAPEV3_PARAMETER_DRAW_FREQUENCY": 0,
    "ULH_HAPEV3_PARAMETER_MAX_T": 1,
    "ULH_HAPEV3_PARAMETER_A": 2,
    "ULH_HAPEV3_PARAMETER_B": 3,
    "ULH_HAPEV3_PARAMETER_a": 4,
    "ULH_HAPEV3_PARAMETER_b": 5,
    "ULH_HAPEV3_PARAMETER_d": 6,
    "ULH_HAPEV3_PARAMETER_k": 7,
    "ULH_HAPEV3_TRANSFORM_T1": 0,
    "ULH_HAPEV3_TRANSFORM_T1A1": 1,
    "ULH_HAPEV3_TRANSFORM_T1A2": 2,
    "ULH_HAPEV3_TRANSFORM_T2": 3,
    "ULH_HAPEV3_TRANSFORM_T2A1": 4,
    "ULH_HAPEV3_TRANSFORM_T2A2": 5,
    "ULH_HAPEV3_COMMAND_T1A1_RESET_COUNT": 2,
    "ULH_HAPEV3_COMMAND_T2A1_RESET_COUNT": 3,
    "ULH_HAPEV3_COMMAND_T1A1_SWITCH_COUNT": 4,
    "ULH_HAPEV3_COMMAND_T1A2_SWITCH_COUNT": 5,
    "ULH_HAPEV3_COMMAND_T2A1_SWITCH_COUNT": 6,
    "ULH_HAPEV3_COMMAND_T2A2_SWITCH_COUNT": 7,
    "ULH_HAPEV3_COMMAND_ENABLE_ANIMATOR": 8,
    "ULH_HAPEV3_COMMAND_ENABLE_PAINTER": 9,
    "ULH_HAPEV3_COMMAND_ENABLE_ENVELOPE": 10,
    "ULH_HAPEV3_ENVELOPE_FORWARD": 0,
    "ULH_HAPEV3_ENVELOPE_BACKWARD": 1,
    "ULH_HAPEV3_ENVELOPE_PINGPONG": 2,
    "ULH_HAPEV3_ENVELOPE_RANDOM": 3,
    "ULH_HAPEV3_PAINTER_FORWARD": 0,
    "ULH_HAPEV3_PAINTER_BACKWARD": 1,
    "ULH_HAPEV3_PAINTER_PINGPONG": 2,
    "ULH_HAPEV3_PAINTER_RANDOM": 3,
    "ULH_HAPEV3_TRANSITION_LINEAR": 0,
    "ULH_HAPEV3_TRANSITION_COSINE": 1,
    "ULH_HAPE_VERSION_NONE": 0,
    "ULH_HAPE_VERSION_V3": 3
  },
  "functions": {
    "ulh_init": {
      "returns": "ulh_status",
      "parameters": [
        "ulh_context** ctx"
      ],
      "effect": "lifecycle",
      "outOrInOut": [
        "ulh_context** ctx"
      ]
    },
    "ulh_exit": {
      "returns": "ulh_status",
      "parameters": [
        "ulh_context* ctx"
      ],
      "effect": "lifecycle"
    },
    "ulh_device_info_make_list": {
      "returns": "ulh_status",
      "parameters": [
        "ulh_context* ctx",
        "ulh_device_info*** device_info_list",
        "size_t* device_count"
      ],
      "effect": "lifecycle",
      "outOrInOut": [
        "ulh_device_info*** device_info_list",
        "size_t* device_count"
      ]
    },
    "ulh_device_info_free_list": {
      "returns": "ulh_status",
      "parameters": [
        "ulh_device_info** device_info_list",
        "size_t device_count",
        "bool unref_devices"
      ],
      "effect": "lifecycle",
      "outOrInOut": [
        "ulh_device_info** device_info_list"
      ]
    },
    "ulh_device_open": {
      "returns": "ulh_status",
      "parameters": [
        "ulh_device_info* device_info",
        "ulh_device** device"
      ],
      "effect": "lifecycle",
      "outOrInOut": [
        "ulh_device** device"
      ]
    },
    "ulh_device_get_info": {
      "returns": "ulh_device_info*",
      "parameters": [
        "ulh_device* device"
      ],
      "effect": "query"
    },
    "ulh_device_get_firmware_versions": {
      "returns": "ulh_status",
      "parameters": [
        "const ulh_device* device",
        "ulh_firmware_versions* versions"
      ],
      "effect": "query",
      "outOrInOut": [
        "ulh_firmware_versions* versions"
      ]
    },
    "ulh_device_close": {
      "returns": "ulh_status",
      "parameters": [
        "ulh_device* device"
      ],
      "effect": "lifecycle"
    },
    "ulh_device_open_manual": {
      "returns": "ulh_status",
      "parameters": [
        "ulh_context* ctx",
        "ulh_connection_type conn",
        "const char* connect_path",
        "ulh_device** device"
      ],
      "effect": "declared-unimplemented",
      "outOrInOut": [
        "ulh_device** device"
      ],
      "note": "Header declares ULH_ERROR_NO_IMPL;do not use as automatic fallback."
    },
    "ulh_device_mock_create": {
      "returns": "ulh_status",
      "parameters": [
        "ulh_context* ctx",
        "const char* model",
        "const char* serial",
        "ulh_device** device"
      ],
      "effect": "mock-only",
      "outOrInOut": [
        "ulh_device** device"
      ]
    },
    "ulh_device_is_mock": {
      "returns": "ulh_status",
      "parameters": [
        "const ulh_device* device",
        "bool* is_mock"
      ],
      "effect": "query",
      "outOrInOut": [
        "bool* is_mock"
      ]
    },
    "ulh_device_info_is_mock": {
      "returns": "ulh_status",
      "parameters": [
        "const ulh_device_info* device_info",
        "bool* is_mock"
      ],
      "effect": "query",
      "outOrInOut": [
        "bool* is_mock"
      ]
    },
    "ulh_device_info_mock_set_connection_type": {
      "returns": "ulh_status",
      "parameters": [
        "ulh_device_info* device_info",
        "ulh_connection_type type"
      ],
      "effect": "mock-only"
    },
    "ulh_device_mock_set_control_point_update_frequency": {
      "returns": "ulh_status",
      "parameters": [
        "ulh_device* device",
        "uint32_t update_frequency"
      ],
      "effect": "mock-only"
    },
    "ulh_device_info_ref": {
      "returns": "ulh_status",
      "parameters": [
        "ulh_device_info* device_info"
      ],
      "effect": "lifecycle"
    },
    "ulh_device_info_unref": {
      "returns": "ulh_status",
      "parameters": [
        "ulh_device_info* device_info"
      ],
      "effect": "lifecycle"
    },
    "ulh_device_info_get_connection_type": {
      "returns": "ulh_connection_type",
      "parameters": [
        "const ulh_device_info* device_info"
      ],
      "effect": "query"
    },
    "ulh_device_is_connected": {
      "returns": "bool",
      "parameters": [
        "const ulh_device* device"
      ],
      "effect": "query"
    },
    "ulh_device_get_identifier": {
      "returns": "const char*",
      "parameters": [
        "const ulh_device* device"
      ],
      "effect": "query"
    },
    "ulh_device_get_model_name": {
      "returns": "const char*",
      "parameters": [
        "const ulh_device* device"
      ],
      "effect": "query"
    },
    "ulh_device_get_serial_number": {
      "returns": "const char*",
      "parameters": [
        "const ulh_device* device"
      ],
      "effect": "query"
    },
    "ulh_device_get_control_point_update_frequency": {
      "returns": "ulh_status",
      "parameters": [
        "const ulh_device* device",
        "uint32_t* frequency"
      ],
      "effect": "query",
      "outOrInOut": [
        "uint32_t* frequency"
      ]
    },
    "ulh_device_get_recent_control_point": {
      "returns": "ulh_status",
      "parameters": [
        "const ulh_device* device",
        "ulh_control_point_at_time* cp"
      ],
      "effect": "query",
      "outOrInOut": [
        "ulh_control_point_at_time* cp"
      ]
    },
    "ulh_device_get_control_point_history": {
      "returns": "ulh_status",
      "parameters": [
        "const ulh_device* device",
        "ulh_control_point_at_time* buffer",
        "size_t* size"
      ],
      "effect": "query",
      "outOrInOut": [
        "ulh_control_point_at_time* buffer",
        "size_t* size"
      ],
      "note": "Oldest-first non-consuming view;count is in/out capacity then written count."
    },
    "ulh_device_consume_control_point_history": {
      "returns": "ulh_status",
      "parameters": [
        "const ulh_device* device",
        "ulh_control_point_at_time* buffer",
        "size_t* size"
      ],
      "effect": "history-mutation",
      "outOrInOut": [
        "ulh_control_point_at_time* buffer",
        "size_t* size"
      ],
      "note": "Oldest-first destructive consumption;must have a single coordinated reader."
    },
    "ulh_device_clear_control_point_history": {
      "returns": "ulh_status",
      "parameters": [
        "const ulh_device* device"
      ],
      "effect": "history-mutation"
    },
    "ulh_device_get_control_point_history_max_size": {
      "returns": "ulh_status",
      "parameters": [
        "const ulh_device* device",
        "size_t* max_size"
      ],
      "effect": "query",
      "outOrInOut": [
        "size_t* max_size"
      ]
    },
    "ulh_device_set_control_point_history_max_size": {
      "returns": "ulh_status",
      "parameters": [
        "ulh_device* device",
        "size_t max_size"
      ],
      "effect": "history-mutation",
      "note": "Header says shrinking loses newest points;do not assume conventional oldest-drop behavior."
    },
    "ulh_device_hape_get_version": {
      "returns": "ulh_status",
      "parameters": [
        "const ulh_device* device",
        "ulh_hape_version* version"
      ],
      "effect": "query",
      "outOrInOut": [
        "ulh_hape_version* version"
      ]
    },
    "ulh_device_hape_is_supported": {
      "returns": "ulh_status",
      "parameters": [
        "const ulh_device* device",
        "bool* value"
      ],
      "effect": "query",
      "outOrInOut": [
        "bool* value"
      ]
    },
    "ulh_device_hape_is_emitting": {
      "returns": "ulh_status",
      "parameters": [
        "const ulh_device* device",
        "bool* value"
      ],
      "effect": "query",
      "outOrInOut": [
        "bool* value"
      ]
    },
    "ulh_device_hape_start": {
      "returns": "ulh_status",
      "parameters": [
        "ulh_device* device",
        "float softValue"
      ],
      "effect": "emission-state",
      "note": "Status acknowledges instruction sending,not measured acoustic output or confirmed stop. softValue range is not specified by this header."
    },
    "ulh_device_hape_stop": {
      "returns": "ulh_status",
      "parameters": [
        "ulh_device* device",
        "float softValue"
      ],
      "effect": "emission-state",
      "note": "Status acknowledges instruction sending,not measured acoustic output or confirmed stop. softValue range is not specified by this header."
    },
    "ulh_device_hapev3_primitive_set_parameter": {
      "returns": "ulh_status",
      "parameters": [
        "ulh_device* device",
        "ulh_hapev3_primitive_parameter parameter",
        "float value"
      ],
      "effect": "emission-state"
    },
    "ulh_device_hapev3_animator_set_transform": {
      "returns": "ulh_status",
      "parameters": [
        "ulh_device* device",
        "ulh_hapev3_animator_transform transform",
        "const float* matrix_3x3"
      ],
      "effect": "emission-state"
    },
    "ulh_device_hapev3_send_command": {
      "returns": "ulh_status",
      "parameters": [
        "ulh_device* device",
        "ulh_hapev3_command command",
        "uint32_t value"
      ],
      "effect": "emission-state"
    },
    "ulh_device_hapev3_envelope_update_node": {
      "returns": "ulh_status",
      "parameters": [
        "ulh_device* device",
        "ulh_hapev3_node node",
        "float intensity",
        "float t"
      ],
      "effect": "emission-state"
    },
    "ulh_device_hapev3_envelope_set_transition": {
      "returns": "ulh_status",
      "parameters": [
        "ulh_device* device",
        "ulh_hapev3_node node",
        "ulh_hapev3_node_transition transition"
      ],
      "effect": "emission-state"
    },
    "ulh_device_hapev3_envelope_set_length": {
      "returns": "ulh_status",
      "parameters": [
        "ulh_device* device",
        "uint32_t value"
      ],
      "effect": "emission-state"
    },
    "ulh_device_hapev3_envelope_set_repeat_count": {
      "returns": "ulh_status",
      "parameters": [
        "ulh_device* device",
        "uint32_t value"
      ],
      "effect": "emission-state"
    },
    "ulh_device_hapev3_envelope_set_mode": {
      "returns": "ulh_status",
      "parameters": [
        "ulh_device* device",
        "ulh_hapev3_envelope_mode mode"
      ],
      "effect": "emission-state"
    },
    "ulh_device_hapev3_envelope_set_end_node": {
      "returns": "ulh_status",
      "parameters": [
        "ulh_device* device",
        "ulh_hapev3_node node"
      ],
      "effect": "emission-state"
    },
    "ulh_device_hapev3_envelope_set_master_volume": {
      "returns": "ulh_status",
      "parameters": [
        "ulh_device* device",
        "float intensity"
      ],
      "effect": "emission-state"
    },
    "ulh_device_hapev3_painter_update_node": {
      "returns": "ulh_status",
      "parameters": [
        "ulh_device* device",
        "ulh_hapev3_node node",
        "float x",
        "float y",
        "float zRotation",
        "float xScale",
        "float yScale",
        "float t"
      ],
      "effect": "emission-state"
    },
    "ulh_device_hapev3_painter_set_transition": {
      "returns": "ulh_status",
      "parameters": [
        "ulh_device* device",
        "ulh_hapev3_node node",
        "ulh_hapev3_node_transition transition"
      ],
      "effect": "emission-state"
    },
    "ulh_device_hapev3_painter_set_length": {
      "returns": "ulh_status",
      "parameters": [
        "ulh_device* device",
        "uint32_t value"
      ],
      "effect": "emission-state"
    },
    "ulh_device_hapev3_painter_set_repeat_count": {
      "returns": "ulh_status",
      "parameters": [
        "ulh_device* device",
        "uint32_t value"
      ],
      "effect": "emission-state"
    },
    "ulh_device_hapev3_painter_set_mode": {
      "returns": "ulh_status",
      "parameters": [
        "ulh_device* device",
        "ulh_hapev3_painter_mode mode"
      ],
      "effect": "emission-state"
    },
    "ulh_device_hapev3_painter_set_end_node": {
      "returns": "ulh_status",
      "parameters": [
        "ulh_device* device",
        "ulh_hapev3_node node"
      ],
      "effect": "emission-state"
    },
    "ulh_device_hapev3_set_tracker": {
      "returns": "ulh_status",
      "parameters": [
        "ulh_device* device",
        "const float* matrix_4x4"
      ],
      "effect": "emission-state"
    },
    "ulh_device_hapev3_load_json_string": {
      "returns": "ulh_status",
      "parameters": [
        "ulh_device* device",
        "const char* json"
      ],
      "effect": "emission-state"
    },
    "ulh_device_hapev3_load_json_file": {
      "returns": "ulh_status",
      "parameters": [
        "ulh_device* device",
        "const char* path"
      ],
      "effect": "emission-state"
    },
    "ulh_device_hapev3_reset_to_default": {
      "returns": "ulh_status",
      "parameters": [
        "ulh_device* device"
      ],
      "effect": "emission-state"
    },
    "ulh_get_version_info": {
      "returns": "const ulh_version_info*",
      "parameters": [],
      "effect": "query"
    }
  },
  "layout": {
    "littleEndian": true,
    "statusBytes": 4,
    "pointerBytes": 8,
    "sizeTBytes": 8,
    "boolBytes": 1,
    "controlPointBytes": 28,
    "timedControlPointBytes": 36,
    "timedControlPointTimeOffset": 28,
    "firmwareContentBytes": 12,
    "firmwareVersionsBytes": 72,
    "versionInfoBytes": 56
  },
  "boundaries": {
    "controlPoint": "Rendered or simulated command history,not measured acoustic pressure or physiological data",
    "time": "Original double;header does not define epoch or a host/device clock mapping",
    "firmware": "Six native version records,including valid/dirty bits and unknown padding",
    "stop": "Sent-command status,is_emitting query,closed handle and process exit are separate evidence",
    "stratos": "Example SDK2.6.5 reference only;no approved/pinned STRATOS native artifact inspected"
  }
});
export {
  ULTRALEAP_HAPTICS_PROFILE,
  UltraleapHapticsError,
  decodeUltraleapHapticsControlPoint,
  decodeUltraleapHapticsFirmwareVersions,
  decodeUltraleapHapticsHistory,
  ultraleapHapticsContract
};
