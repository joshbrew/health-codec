/** Functional C declarations only;no vendor prose,SDK,FFI,thread or output runtime. */
export const teslasuitNativeFunctions={
  "ts_asset_load_from_path": {
    "returnType": "TsAsset*",
    "parameters": [
      {
        "name": "asset_path",
        "type": "const char*",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/core/ts-asset-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_asset_load_from_binary_data": {
    "returnType": "TsAsset*",
    "parameters": [
      {
        "name": "asset_binary_data",
        "type": "const uint8_t*",
        "direction": "in"
      },
      {
        "name": "size",
        "type": "uint64_t",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/core/ts-asset-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_asset_get_type": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "asset",
        "type": "TsAsset*",
        "direction": "in"
      },
      {
        "name": "asset_type",
        "type": "TsAssetType*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/core/ts-asset-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_asset_unload": {
    "returnType": "void",
    "parameters": [
      {
        "name": "asset",
        "type": "TsAsset*",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/core/ts-asset-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_emg_set_update_callback": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "ts_callback",
        "type": "TsEmgUpdatedCallback",
        "direction": "in"
      },
      {
        "name": "user_data",
        "type": "void*",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_emg_set_options": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "emg_options",
        "type": "TsEmgOptions",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_emg_start_streaming": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "ts_emg_set_update_callback"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_emg_stop_streaming": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_emg_get_options": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "emg_data",
        "type": "const TsEmgData",
        "direction": "in"
      },
      {
        "name": "sensor_options",
        "type": "TsEmgOptions*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "TsEmgUpdatedCallback"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_emg_get_number_of_nodes": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "emg_data",
        "type": "const TsEmgData",
        "direction": "in"
      },
      {
        "name": "number_of_nodes",
        "type": "uint8_t*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "TsEmgUpdatedCallback"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_emg_get_node_indexes": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "emg_data",
        "type": "const TsEmgData",
        "direction": "in"
      },
      {
        "name": "node_indexes",
        "type": "uint8_t*",
        "direction": "out"
      },
      {
        "name": "number_of_nodes",
        "type": "uint8_t",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "TsEmgUpdatedCallback"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_emg_get_number_of_channels": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "emg_data",
        "type": "const TsEmgData",
        "direction": "in"
      },
      {
        "name": "node_index",
        "type": "uint8_t",
        "direction": "in"
      },
      {
        "name": "number_of_channels",
        "type": "uint64_t*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "TsEmgUpdatedCallback"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_emg_get_channel_data_size": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "emg_data",
        "type": "const TsEmgData",
        "direction": "in"
      },
      {
        "name": "node_index",
        "type": "uint8_t",
        "direction": "in"
      },
      {
        "name": "size",
        "type": "uint64_t*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "TsEmgUpdatedCallback"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_emg_get_channel_data": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "emg_data",
        "type": "const TsEmgData",
        "direction": "in"
      },
      {
        "name": "node_index",
        "type": "uint8_t",
        "direction": "in"
      },
      {
        "name": "channel_index",
        "type": "uint32_t",
        "direction": "in"
      },
      {
        "name": "channel_data",
        "type": "int64_t*",
        "direction": "out"
      },
      {
        "name": "channel_data_size",
        "type": "uint64_t",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "TsEmgUpdatedCallback"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_emg_get_number_of_node_timestamps": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "emg_data",
        "type": "const TsEmgData",
        "direction": "in"
      },
      {
        "name": "node_index",
        "type": "uint8_t",
        "direction": "in"
      },
      {
        "name": "number_of_timestamps",
        "type": "uint64_t*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "TsEmgUpdatedCallback"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_emg_get_node_timestamps": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "emg_data",
        "type": "const TsEmgData",
        "direction": "in"
      },
      {
        "name": "node_index",
        "type": "uint8_t",
        "direction": "in"
      },
      {
        "name": "timestamps",
        "type": "uint64_t*",
        "direction": "out"
      },
      {
        "name": "number_of_timestamps",
        "type": "uint64_t",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "TsEmgUpdatedCallback"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_ppg_set_update_callback": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "ts_callback",
        "type": "TsPpgUpdatedCallback",
        "direction": "in"
      },
      {
        "name": "user_data",
        "type": "void*",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_hrv_set_update_callback": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "ts_callback",
        "type": "TsHrvUpdatedCallback",
        "direction": "in"
      },
      {
        "name": "user_data",
        "type": "void*",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_ppg_start_streaming": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "ts_ppg_set_update_callback"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_ppg_stop_streaming": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_ppg_get_number_of_nodes": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "ppg_data",
        "type": "const TsPpgData",
        "direction": "in"
      },
      {
        "name": "number_of_nodes",
        "type": "uint8_t*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "TsPpgUpdatedCallback"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_ppg_get_node_indexes": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "ppg_data",
        "type": "const TsPpgData",
        "direction": "in"
      },
      {
        "name": "node_indexes",
        "type": "uint8_t*",
        "direction": "out"
      },
      {
        "name": "number_of_indexes",
        "type": "uint8_t",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "TsPpgUpdatedCallback"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_ppg_get_heart_rate": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "ppg_data",
        "type": "const TsPpgData",
        "direction": "in"
      },
      {
        "name": "node_index",
        "type": "uint8_t",
        "direction": "in"
      },
      {
        "name": "heart_rate",
        "type": "uint32_t*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "TsPpgUpdatedCallback"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_ppg_is_heart_rate_valid": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "ppg_data",
        "type": "const TsPpgData",
        "direction": "in"
      },
      {
        "name": "node_index",
        "type": "uint8_t",
        "direction": "in"
      },
      {
        "name": "is_valid",
        "type": "bool*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "TsPpgUpdatedCallback"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_ppg_get_timestamp": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "ppg_data",
        "type": "const TsPpgData",
        "direction": "in"
      },
      {
        "name": "node_index",
        "type": "uint8_t",
        "direction": "in"
      },
      {
        "name": "timestamp",
        "type": "uint64_t*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "TsPpgUpdatedCallback"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_hrv_get_data": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "hrv_data",
        "type": "const TsHrvData",
        "direction": "in"
      },
      {
        "name": "hrv",
        "type": "TsHrv*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "TsPpgUpdatedCallback"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_ppg_raw_set_update_callback": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "ts_callback",
        "type": "TsRawPpgUpdatedCallback",
        "direction": "in"
      },
      {
        "name": "user_data",
        "type": "void*",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_ppg_raw_start_streaming": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "unspecified"
      }
    ],
    "preconditions": [],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_ppg_raw_stop_streaming": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "unspecified"
      }
    ],
    "preconditions": [],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_ppg_calibrate": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_ppg_raw_get_number_of_nodes": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "raw_ppg_data",
        "type": "const TsRawPpgData",
        "direction": "in"
      },
      {
        "name": "number_of_nodes",
        "type": "uint8_t*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "TsRawPpgUpdatedCallback"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_ppg_raw_get_node_indexes": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "raw_ppg_data",
        "type": "const TsRawPpgData",
        "direction": "in"
      },
      {
        "name": "node_indexes",
        "type": "uint8_t*",
        "direction": "out"
      },
      {
        "name": "number_of_indexes",
        "type": "uint8_t",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "TsRawPpgUpdatedCallback"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_ppg_raw_get_data_size": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "raw_ppg_data",
        "type": "const TsRawPpgData",
        "direction": "in"
      },
      {
        "name": "node_index",
        "type": "uint8_t",
        "direction": "in"
      },
      {
        "name": "size",
        "type": "uint64_t*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "TsRawPpgUpdatedCallback"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_ppg_raw_get_infrared_data": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "raw_ppg_data",
        "type": "const TsRawPpgData",
        "direction": "in"
      },
      {
        "name": "node_index",
        "type": "uint8_t",
        "direction": "in"
      },
      {
        "name": "infrared_data",
        "type": "uint64_t*",
        "direction": "out"
      },
      {
        "name": "size",
        "type": "uint64_t",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "TsRawPpgUpdatedCallback"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_ppg_raw_get_red_data": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "raw_ppg_data",
        "type": "const TsRawPpgData",
        "direction": "in"
      },
      {
        "name": "node_index",
        "type": "uint8_t",
        "direction": "in"
      },
      {
        "name": "red_data",
        "type": "uint64_t*",
        "direction": "out"
      },
      {
        "name": "size",
        "type": "uint64_t",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "TsRawPpgUpdatedCallback"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_ppg_raw_get_blue_data": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "raw_ppg_data",
        "type": "const TsRawPpgData",
        "direction": "in"
      },
      {
        "name": "node_index",
        "type": "uint8_t",
        "direction": "in"
      },
      {
        "name": "blue_data",
        "type": "uint64_t*",
        "direction": "out"
      },
      {
        "name": "size",
        "type": "uint64_t",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "TsRawPpgUpdatedCallback"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_ppg_raw_get_green_data": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "raw_ppg_data",
        "type": "const TsRawPpgData",
        "direction": "in"
      },
      {
        "name": "node_index",
        "type": "uint8_t",
        "direction": "in"
      },
      {
        "name": "green_data",
        "type": "uint64_t*",
        "direction": "out"
      },
      {
        "name": "size",
        "type": "uint64_t",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "TsRawPpgUpdatedCallback"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_ppg_raw_get_timestamp": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "raw_ppg_data",
        "type": "const TsRawPpgData",
        "direction": "in"
      },
      {
        "name": "node_index",
        "type": "uint8_t",
        "direction": "in"
      },
      {
        "name": "timestamp",
        "type": "uint64_t*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "TsPpgUpdatedCallback"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_bia_set_update_callback": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "ts_callback",
        "type": "TsBiaUpdatedCallback",
        "direction": "in"
      },
      {
        "name": "user_data",
        "type": "void*",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_bia_set_streaming_config": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "config",
        "type": "const TsBiaConfig*",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_bia_start_streaming": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "ts_bia_set_update_callback"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_bia_stop_streaming": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_bia_get_number_of_channels": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "bia_data",
        "type": "const TsBiaData",
        "direction": "in"
      },
      {
        "name": "number_of_channels",
        "type": "uint64_t*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "TsBiaUpdatedCallback"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_bia_get_channels_indexes": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "bia_data",
        "type": "const TsBiaData",
        "direction": "in"
      },
      {
        "name": "channel_indexes",
        "type": "uint32_t*",
        "direction": "out"
      },
      {
        "name": "size",
        "type": "uint64_t",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "TsBiaUpdatedCallback"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_bia_get_channel_number_of_frequencies": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "bia_data",
        "type": "const TsBiaData",
        "direction": "in"
      },
      {
        "name": "channel_index",
        "type": "uint32_t",
        "direction": "in"
      },
      {
        "name": "number_of_frequencies",
        "type": "uint64_t*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "TsBiaUpdatedCallback"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_bia_get_channel_frequencies": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "bia_data",
        "type": "const TsBiaData",
        "direction": "in"
      },
      {
        "name": "channel_index",
        "type": "uint32_t",
        "direction": "in"
      },
      {
        "name": "frequencies",
        "type": "uint32_t*",
        "direction": "out"
      },
      {
        "name": "size",
        "type": "uint64_t",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "TsBiaUpdatedCallback"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_bia_get_channel_frequency_complex_value": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "bia_data",
        "type": "const TsBiaData",
        "direction": "in"
      },
      {
        "name": "channel_index",
        "type": "uint32_t",
        "direction": "in"
      },
      {
        "name": "frequency_value",
        "type": "uint32_t",
        "direction": "in"
      },
      {
        "name": "complex_value",
        "type": "TsComplex*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "TsBiaUpdatedCallback"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_current_feedback_set_update_callback": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "ts_callback",
        "type": "TsCurrentFeedbackUpdatedCallback",
        "direction": "in"
      },
      {
        "name": "user_data",
        "type": "void*",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_current_feedback_start_streaming": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "ts_current_feedback_set_update_callback"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_current_feedback_stop_streaming": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_current_feedback_get_number_of_nodes": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "data",
        "type": "TsCurrentFeedbackData",
        "direction": "in"
      },
      {
        "name": "number_of_nodes",
        "type": "uint64_t*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_current_feedback_get_nodes_indexes": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "data",
        "type": "TsCurrentFeedbackData",
        "direction": "in"
      },
      {
        "name": "nodes_indexes",
        "type": "uint8_t*",
        "direction": "out"
      },
      {
        "name": "number_of_nodes",
        "type": "uint64_t",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_current_feedback_get_number_of_node_channels": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "data",
        "type": "TsCurrentFeedbackData",
        "direction": "in"
      },
      {
        "name": "node_index",
        "type": "uint8_t",
        "direction": "in"
      },
      {
        "name": "number_of_channels",
        "type": "uint64_t*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_current_feedback_get_channels_indexes": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "data",
        "type": "TsCurrentFeedbackData",
        "direction": "in"
      },
      {
        "name": "node_index",
        "type": "uint8_t",
        "direction": "in"
      },
      {
        "name": "channels_indexes",
        "type": "uint32_t*",
        "direction": "out"
      },
      {
        "name": "number_of_channels",
        "type": "uint64_t",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_current_feedback_get_channel_value": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "data",
        "type": "TsCurrentFeedbackData",
        "direction": "in"
      },
      {
        "name": "node_index",
        "type": "uint8_t",
        "direction": "in"
      },
      {
        "name": "channel_index",
        "type": "uint32_t",
        "direction": "in"
      },
      {
        "name": "channel_value",
        "type": "uint32_t*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_get_version": {
    "returnType": "TsVersion",
    "parameters": [],
    "preconditions": [],
    "source": "https://documentation.teslasuit.io/docs/apis/c/core/ts-core-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_initialize": {
    "returnType": "TsStatusCode",
    "parameters": [],
    "preconditions": [],
    "source": "https://documentation.teslasuit.io/docs/apis/c/core/ts-core-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_initialize_with_path": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "data_directory",
        "type": "const char*",
        "direction": "in"
      }
    ],
    "preconditions": [],
    "source": "https://documentation.teslasuit.io/docs/apis/c/core/ts-core-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_uninitialize": {
    "returnType": "void",
    "parameters": [],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/core/ts-core-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_get_status_code_message": {
    "returnType": "const char*",
    "parameters": [
      {
        "name": "status_code",
        "type": "TsStatusCode",
        "direction": "unspecified"
      }
    ],
    "preconditions": [],
    "source": "https://documentation.teslasuit.io/docs/apis/c/core/ts-core-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_get_device_list": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "list",
        "type": "TsDevice*",
        "direction": "out"
      },
      {
        "name": "list_size",
        "type": "uint32_t*",
        "direction": "inout"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/core/ts-device-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_set_device_event_callback": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "policy",
        "type": "TsDeviceEventPolicy",
        "direction": "in"
      },
      {
        "name": "callback",
        "type": "TsDeviceEventCallback",
        "direction": "in"
      },
      {
        "name": "user_data",
        "type": "void*",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/core/ts-device-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_device_open": {
    "returnType": "TsDeviceHandle*",
    "parameters": [
      {
        "name": "device",
        "type": "const TsDevice*",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "ts_get_device_list"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/core/ts-device-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_device_close": {
    "returnType": "void",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "ts_device_open"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/core/ts-device-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_device_get_id": {
    "returnType": "const TsDevice*",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize",
      "ts_device_open"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/core/ts-device-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_device_get_name": {
    "returnType": "const char*",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "ts_device_open"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/core/ts-device-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_device_get_serial": {
    "returnType": "const char*",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "ts_device_open"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/core/ts-device-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_device_get_product_type": {
    "returnType": "TsProductType",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "ts_device_open"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/core/ts-device-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_device_get_device_side": {
    "returnType": "TsDeviceSide",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "ts_device_open"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/core/ts-device-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_force_feedback_enable": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "configs",
        "type": "const TsForceFeedbackConfig*",
        "direction": "in"
      },
      {
        "name": "size",
        "type": "uint64_t",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-force-feedback-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_force_feedback_disable": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "bones",
        "type": "const TsBoneIndex*",
        "direction": "in"
      },
      {
        "name": "size",
        "type": "uint64_t",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "ts_force_feedback_enable"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-force-feedback-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_force_feedback_set_position_update_callback": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "callback",
        "type": "TsForceFeedbackPositionUpdatedCallback",
        "direction": "in"
      },
      {
        "name": "user_data",
        "type": "void*",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-force-feedback-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_force_feedback_start_position_streaming": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-force-feedback-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_force_feedback_stop_position_streaming": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-force-feedback-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_force_feedback_get_flexion_angle": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "container",
        "type": "TsForceFeedbackPositionContainer",
        "direction": "in"
      },
      {
        "name": "index",
        "type": "TsBoneIndex",
        "direction": "in"
      },
      {
        "name": "angle",
        "type": "float*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "ts_force_feedback_start_position_streaming"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-force-feedback-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_force_feedback_get_abduction_angle": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "container",
        "type": "TsForceFeedbackPositionContainer",
        "direction": "in"
      },
      {
        "name": "index",
        "type": "TsBoneIndex",
        "direction": "in"
      },
      {
        "name": "angle",
        "type": "float*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "ts_force_feedback_start_position_streaming"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-force-feedback-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_haptic_is_player_running": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "is_running",
        "type": "bool*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_haptic_stop_player": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_haptic_get_player_paused": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "is_paused",
        "type": "bool*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_haptic_set_player_paused": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "is_paused",
        "type": "bool",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_haptic_get_player_muted": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "is_muted",
        "type": "bool*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_haptic_set_player_muted": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "is_muted",
        "type": "bool",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_haptic_get_player_time": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "time",
        "type": "uint64_t*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_haptic_get_number_of_master_multipliers": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "number_of_multipliers",
        "type": "uint64_t*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_haptic_get_master_multipliers": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "multipliers",
        "type": "TsHapticParamMultiplier*",
        "direction": "out"
      },
      {
        "name": "number_of_multipliers",
        "type": "uint64_t",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "ts_haptic_get_number_of_master_multipliers"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_haptic_set_master_multipliers": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "multipliers",
        "type": "const TsHapticParamMultiplier*",
        "direction": "in"
      },
      {
        "name": "number_of_multipliers",
        "type": "uint64_t",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_haptic_create_playable_from_asset": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "haptic_asset",
        "type": "TsAsset*",
        "direction": "in"
      },
      {
        "name": "is_looped",
        "type": "bool",
        "direction": "in"
      },
      {
        "name": "playable_id",
        "type": "uint64_t*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_haptic_is_playable_exists": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "playable_id",
        "type": "uint64_t",
        "direction": "in"
      },
      {
        "name": "is_exists",
        "type": "bool*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_haptic_play_playable": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "playable_id",
        "type": "uint64_t",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_haptic_play_touch": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "params",
        "type": "TsHapticParam*",
        "direction": "in"
      },
      {
        "name": "size",
        "type": "uint64_t",
        "direction": "in"
      },
      {
        "name": "channels",
        "type": "const TsMapping2dBoneContent*",
        "direction": "in"
      },
      {
        "name": "number_of_channels",
        "type": "uint64_t",
        "direction": "in"
      },
      {
        "name": "duration",
        "type": "uint64_t",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_haptic_create_touch": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "params",
        "type": "TsHapticParam*",
        "direction": "in"
      },
      {
        "name": "params_size",
        "type": "uint64_t",
        "direction": "in"
      },
      {
        "name": "channels",
        "type": "const TsMapping2dBoneContent*",
        "direction": "in"
      },
      {
        "name": "number_of_channels",
        "type": "uint64_t",
        "direction": "in"
      },
      {
        "name": "duration",
        "type": "uint64_t",
        "direction": "in"
      },
      {
        "name": "playable_id",
        "type": "uint64_t*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_haptic_create_material_asset": {
    "returnType": "TsAsset*",
    "parameters": [
      {
        "name": "touch_sequence",
        "type": "TsAsset*",
        "direction": "in"
      },
      {
        "name": "effect",
        "type": "TsAsset*",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_haptic_is_playable_playing": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "playable_id",
        "type": "uint64_t",
        "direction": "in"
      },
      {
        "name": "is_playing",
        "type": "bool*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_haptic_stop_playable": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "playable_id",
        "type": "uint64_t",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_haptic_remove_playable": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "playable_id",
        "type": "uint64_t",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_haptic_get_playable_paused": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "playable_id",
        "type": "uint64_t",
        "direction": "in"
      },
      {
        "name": "is_paused",
        "type": "bool*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_haptic_set_playable_paused": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "playable_id",
        "type": "uint64_t",
        "direction": "in"
      },
      {
        "name": "is_paused",
        "type": "bool",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_haptic_get_playable_muted": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "playable_id",
        "type": "uint64_t",
        "direction": "in"
      },
      {
        "name": "is_muted",
        "type": "bool*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_haptic_set_playable_muted": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "playable_id",
        "type": "uint64_t",
        "direction": "in"
      },
      {
        "name": "is_muted",
        "type": "bool",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_haptic_get_playable_looped": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "playable_id",
        "type": "uint64_t",
        "direction": "in"
      },
      {
        "name": "is_looped",
        "type": "bool*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_haptic_set_playable_looped": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "playable_id",
        "type": "uint64_t",
        "direction": "in"
      },
      {
        "name": "is_looped",
        "type": "bool",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_haptic_get_number_of_playable_multipliers": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "playable_id",
        "type": "uint64_t",
        "direction": "in"
      },
      {
        "name": "number_of_multipliers",
        "type": "uint64_t*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_haptic_get_playable_multipliers": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "playable_id",
        "type": "uint64_t",
        "direction": "in"
      },
      {
        "name": "multipliers",
        "type": "TsHapticParamMultiplier*",
        "direction": "out"
      },
      {
        "name": "number_of_multipliers",
        "type": "uint64_t",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "ts_haptic_get_number_of_playable_multipliers"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_haptic_set_playable_multipliers": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "playable_id",
        "type": "uint64_t",
        "direction": "in"
      },
      {
        "name": "multipliers",
        "type": "const TsHapticParamMultiplier*",
        "direction": "in"
      },
      {
        "name": "number_of_multipliers",
        "type": "uint64_t",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_haptic_get_playable_local_time": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "playable_id",
        "type": "uint64_t",
        "direction": "in"
      },
      {
        "name": "local_time",
        "type": "uint64_t*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_haptic_set_playable_local_time": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "playable_id",
        "type": "uint64_t",
        "direction": "in"
      },
      {
        "name": "local_time",
        "type": "uint64_t",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_haptic_get_playable_duration": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "playable_id",
        "type": "uint64_t",
        "direction": "in"
      },
      {
        "name": "duration",
        "type": "uint64_t*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_haptic_clear_all_playables": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_haptic_add_channel_to_dynamic_playable": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "channel",
        "type": "const TsMapping2dBoneContent",
        "direction": "in"
      },
      {
        "name": "playable_id",
        "type": "uint64_t",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_haptic_remove_channel_from_dynamic_playable": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "channel",
        "type": "const TsMapping2dBoneContent",
        "direction": "in"
      },
      {
        "name": "playable_id",
        "type": "uint64_t",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_haptic_set_material_channel_impact": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "channel",
        "type": "const TsMapping2dBoneContent",
        "direction": "in"
      },
      {
        "name": "impact",
        "type": "float",
        "direction": "in"
      },
      {
        "name": "playable_id",
        "type": "uint64_t",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_haptic_set_global_power": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "value",
        "type": "float",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_haptic_get_global_power": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "value",
        "type": "float*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_haptic_set_multiplier_change_callback": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "callback",
        "type": "void(*)()",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_mapping2d_get_by_device": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "mapping",
        "type": "TsMapping2d*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/core/ts-mapping-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_mapping2d_get_by_version": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "version",
        "type": "TsMapping2dVersion",
        "direction": "in"
      },
      {
        "name": "mapping",
        "type": "TsMapping2d*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/core/ts-mapping-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_mapping2d_get_number_of_layouts": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "mapping",
        "type": "const TsMapping2d",
        "direction": "in"
      },
      {
        "name": "number_of_layouts",
        "type": "uint64_t*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/core/ts-mapping-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_mapping2d_get_layouts": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "mapping",
        "type": "const TsMapping2d",
        "direction": "in"
      },
      {
        "name": "layouts",
        "type": "TsLayout2d*",
        "direction": "out"
      },
      {
        "name": "number_of_layouts",
        "type": "uint64_t",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/core/ts-mapping-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_mapping2d_layout_get_index": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "layout",
        "type": "TsLayout2d",
        "direction": "in"
      },
      {
        "name": "layout_index",
        "type": "uint8_t*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/core/ts-mapping-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_mapping2d_layout_get_type": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "layout",
        "type": "const TsLayout2d",
        "direction": "in"
      },
      {
        "name": "layout_type",
        "type": "TsLayout2dType*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/core/ts-mapping-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_mapping2d_layout_get_element_type": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "layout",
        "type": "const TsLayout2d",
        "direction": "in"
      },
      {
        "name": "element_type",
        "type": "TsLayout2dElementType*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "ts_mapping2d_get_layouts"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/core/ts-mapping-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_mapping2d_layout_get_number_of_bones": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "layout",
        "type": "const TsLayout2d",
        "direction": "in"
      },
      {
        "name": "number_of_bones",
        "type": "uint64_t*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "ts_mapping2d_get_layouts"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/core/ts-mapping-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_mapping2d_layout_get_bones": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "layout",
        "type": "const TsLayout2d",
        "direction": "in"
      },
      {
        "name": "bones",
        "type": "TsMapping2dBone*",
        "direction": "out"
      },
      {
        "name": "number_of_bones",
        "type": "uint64_t",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/core/ts-mapping-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_mapping2d_bone_get_index": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "bone",
        "type": "const TsMapping2dBone",
        "direction": "in"
      },
      {
        "name": "bone_index",
        "type": "TsBoneIndex*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "ts_mapping2d_layout_get_bones"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/core/ts-mapping-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_mapping2d_bone_get_side": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "bone",
        "type": "const TsMapping2dBone",
        "direction": "in"
      },
      {
        "name": "bone_side",
        "type": "TsBone2dSide*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "ts_mapping2d_layout_get_bones"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/core/ts-mapping-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_mapping2d_bone_get_number_of_contents": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "bone",
        "type": "const TsMapping2dBone",
        "direction": "in"
      },
      {
        "name": "number_of_contents",
        "type": "uint64_t*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "ts_mapping2d_layout_get_bones"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/core/ts-mapping-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_mapping2d_bone_get_contents": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "bone",
        "type": "const TsMapping2dBone",
        "direction": "in"
      },
      {
        "name": "bone_contents",
        "type": "TsMapping2dBoneContent*",
        "direction": "out"
      },
      {
        "name": "number_of_bone_contents",
        "type": "uint64_t",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "ts_mapping2d_bone_get_number_of_contents"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/core/ts-mapping-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_mapping2d_bone_content_get_number_of_points": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "bone_content",
        "type": "const TsMapping2dBoneContent",
        "direction": "in"
      },
      {
        "name": "number_of_points",
        "type": "uint64_t*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "ts_mapping2d_bone_get_contents"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/core/ts-mapping-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_mapping2d_bone_content_get_points": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "bone_content",
        "type": "const TsMapping2dBoneContent",
        "direction": "in"
      },
      {
        "name": "points",
        "type": "TsVec2f*",
        "direction": "out"
      },
      {
        "name": "number_of_points",
        "type": "uint64_t",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "ts_mapping2d_bone_content_get_number_of_points"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/core/ts-mapping-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_mocap_set_skeleton_update_callback": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "callback",
        "type": "TsMocapSkeletonCallback",
        "direction": "in"
      },
      {
        "name": "user_data",
        "type": "void*",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-mocap-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_mocap_set_sensor_skeleton_update_callback": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      },
      {
        "name": "callback",
        "type": "TsMocapSensorSkeletonCallback",
        "direction": "in"
      },
      {
        "name": "user_data",
        "type": "void*",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-mocap-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_mocap_start_streaming": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-mocap-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_mocap_stop_streaming": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "ts_mocap_start_streaming"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-mocap-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_mocap_skeleton_calibrate": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "dev",
        "type": "TsDeviceHandle*",
        "direction": "in"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "ts_mocap_start_streaming"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-mocap-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_mocap_skeleton_get_bone": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "skeleton",
        "type": "const TsMocapSkeleton",
        "direction": "in"
      },
      {
        "name": "index",
        "type": "TsBoneIndex",
        "direction": "in"
      },
      {
        "name": "bone",
        "type": "TsMocapBone*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "ts_mocap_start_streaming"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-mocap-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_mocap_sensor_skeleton_get_bone": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "skeleton",
        "type": "const TsMocapSensorSkeleton",
        "direction": "in"
      },
      {
        "name": "index",
        "type": "TsBoneIndex",
        "direction": "in"
      },
      {
        "name": "bone",
        "type": "TsMocapSensor*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "ts_mocap_start_streaming"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-mocap-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_mocap_skeleton_get_biomechanical_angle": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "skeleton",
        "type": "const TsMocapSkeleton",
        "direction": "in"
      },
      {
        "name": "index",
        "type": "TsBiomechanicalIndex",
        "direction": "in"
      },
      {
        "name": "angle",
        "type": "float*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "ts_mocap_start_streaming"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-mocap-api",
    "callingConvention": "not-established-by-web-documentation"
  },
  "ts_mocap_skeleton_get_foot_contacts": {
    "returnType": "TsStatusCode",
    "parameters": [
      {
        "name": "skeleton",
        "type": "const TsMocapSkeleton",
        "direction": "in"
      },
      {
        "name": "left_foot",
        "type": "int*",
        "direction": "out"
      },
      {
        "name": "right_foot",
        "type": "int*",
        "direction": "out"
      }
    ],
    "preconditions": [
      "ts_initialize or ts_initialize_with_path",
      "ts_mocap_start_streaming"
    ],
    "source": "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-mocap-api",
    "callingConvention": "not-established-by-web-documentation"
  }
} as const;
for(const f of Object.values(teslasuitNativeFunctions)){for(const p of f.parameters)Object.freeze(p);Object.freeze(f.parameters);Object.freeze(f.preconditions);Object.freeze(f);}Object.freeze(teslasuitNativeFunctions);
