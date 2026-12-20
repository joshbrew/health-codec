/** Functional C declarations only;no vendor prose,SDK,FFI,thread or output runtime. */
export declare const teslasuitNativeFunctions: {
    readonly ts_asset_load_from_path: {
        readonly returnType: "TsAsset*";
        readonly parameters: readonly [{
            readonly name: "asset_path";
            readonly type: "const char*";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/core/ts-asset-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_asset_load_from_binary_data: {
        readonly returnType: "TsAsset*";
        readonly parameters: readonly [{
            readonly name: "asset_binary_data";
            readonly type: "const uint8_t*";
            readonly direction: "in";
        }, {
            readonly name: "size";
            readonly type: "uint64_t";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/core/ts-asset-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_asset_get_type: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "asset";
            readonly type: "TsAsset*";
            readonly direction: "in";
        }, {
            readonly name: "asset_type";
            readonly type: "TsAssetType*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/core/ts-asset-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_asset_unload: {
        readonly returnType: "void";
        readonly parameters: readonly [{
            readonly name: "asset";
            readonly type: "TsAsset*";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/core/ts-asset-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_emg_set_update_callback: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "ts_callback";
            readonly type: "TsEmgUpdatedCallback";
            readonly direction: "in";
        }, {
            readonly name: "user_data";
            readonly type: "void*";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_emg_set_options: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "emg_options";
            readonly type: "TsEmgOptions";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_emg_start_streaming: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "ts_emg_set_update_callback"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_emg_stop_streaming: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_emg_get_options: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "emg_data";
            readonly type: "const TsEmgData";
            readonly direction: "in";
        }, {
            readonly name: "sensor_options";
            readonly type: "TsEmgOptions*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "TsEmgUpdatedCallback"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_emg_get_number_of_nodes: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "emg_data";
            readonly type: "const TsEmgData";
            readonly direction: "in";
        }, {
            readonly name: "number_of_nodes";
            readonly type: "uint8_t*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "TsEmgUpdatedCallback"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_emg_get_node_indexes: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "emg_data";
            readonly type: "const TsEmgData";
            readonly direction: "in";
        }, {
            readonly name: "node_indexes";
            readonly type: "uint8_t*";
            readonly direction: "out";
        }, {
            readonly name: "number_of_nodes";
            readonly type: "uint8_t";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "TsEmgUpdatedCallback"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_emg_get_number_of_channels: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "emg_data";
            readonly type: "const TsEmgData";
            readonly direction: "in";
        }, {
            readonly name: "node_index";
            readonly type: "uint8_t";
            readonly direction: "in";
        }, {
            readonly name: "number_of_channels";
            readonly type: "uint64_t*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "TsEmgUpdatedCallback"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_emg_get_channel_data_size: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "emg_data";
            readonly type: "const TsEmgData";
            readonly direction: "in";
        }, {
            readonly name: "node_index";
            readonly type: "uint8_t";
            readonly direction: "in";
        }, {
            readonly name: "size";
            readonly type: "uint64_t*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "TsEmgUpdatedCallback"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_emg_get_channel_data: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "emg_data";
            readonly type: "const TsEmgData";
            readonly direction: "in";
        }, {
            readonly name: "node_index";
            readonly type: "uint8_t";
            readonly direction: "in";
        }, {
            readonly name: "channel_index";
            readonly type: "uint32_t";
            readonly direction: "in";
        }, {
            readonly name: "channel_data";
            readonly type: "int64_t*";
            readonly direction: "out";
        }, {
            readonly name: "channel_data_size";
            readonly type: "uint64_t";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "TsEmgUpdatedCallback"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_emg_get_number_of_node_timestamps: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "emg_data";
            readonly type: "const TsEmgData";
            readonly direction: "in";
        }, {
            readonly name: "node_index";
            readonly type: "uint8_t";
            readonly direction: "in";
        }, {
            readonly name: "number_of_timestamps";
            readonly type: "uint64_t*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "TsEmgUpdatedCallback"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_emg_get_node_timestamps: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "emg_data";
            readonly type: "const TsEmgData";
            readonly direction: "in";
        }, {
            readonly name: "node_index";
            readonly type: "uint8_t";
            readonly direction: "in";
        }, {
            readonly name: "timestamps";
            readonly type: "uint64_t*";
            readonly direction: "out";
        }, {
            readonly name: "number_of_timestamps";
            readonly type: "uint64_t";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "TsEmgUpdatedCallback"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_ppg_set_update_callback: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "ts_callback";
            readonly type: "TsPpgUpdatedCallback";
            readonly direction: "in";
        }, {
            readonly name: "user_data";
            readonly type: "void*";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_hrv_set_update_callback: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "ts_callback";
            readonly type: "TsHrvUpdatedCallback";
            readonly direction: "in";
        }, {
            readonly name: "user_data";
            readonly type: "void*";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_ppg_start_streaming: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "ts_ppg_set_update_callback"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_ppg_stop_streaming: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_ppg_get_number_of_nodes: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "ppg_data";
            readonly type: "const TsPpgData";
            readonly direction: "in";
        }, {
            readonly name: "number_of_nodes";
            readonly type: "uint8_t*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "TsPpgUpdatedCallback"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_ppg_get_node_indexes: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "ppg_data";
            readonly type: "const TsPpgData";
            readonly direction: "in";
        }, {
            readonly name: "node_indexes";
            readonly type: "uint8_t*";
            readonly direction: "out";
        }, {
            readonly name: "number_of_indexes";
            readonly type: "uint8_t";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "TsPpgUpdatedCallback"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_ppg_get_heart_rate: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "ppg_data";
            readonly type: "const TsPpgData";
            readonly direction: "in";
        }, {
            readonly name: "node_index";
            readonly type: "uint8_t";
            readonly direction: "in";
        }, {
            readonly name: "heart_rate";
            readonly type: "uint32_t*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "TsPpgUpdatedCallback"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_ppg_is_heart_rate_valid: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "ppg_data";
            readonly type: "const TsPpgData";
            readonly direction: "in";
        }, {
            readonly name: "node_index";
            readonly type: "uint8_t";
            readonly direction: "in";
        }, {
            readonly name: "is_valid";
            readonly type: "bool*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "TsPpgUpdatedCallback"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_ppg_get_timestamp: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "ppg_data";
            readonly type: "const TsPpgData";
            readonly direction: "in";
        }, {
            readonly name: "node_index";
            readonly type: "uint8_t";
            readonly direction: "in";
        }, {
            readonly name: "timestamp";
            readonly type: "uint64_t*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "TsPpgUpdatedCallback"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_hrv_get_data: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "hrv_data";
            readonly type: "const TsHrvData";
            readonly direction: "in";
        }, {
            readonly name: "hrv";
            readonly type: "TsHrv*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "TsPpgUpdatedCallback"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_ppg_raw_set_update_callback: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "ts_callback";
            readonly type: "TsRawPpgUpdatedCallback";
            readonly direction: "in";
        }, {
            readonly name: "user_data";
            readonly type: "void*";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_ppg_raw_start_streaming: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "unspecified";
        }];
        readonly preconditions: readonly [];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_ppg_raw_stop_streaming: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "unspecified";
        }];
        readonly preconditions: readonly [];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_ppg_calibrate: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_ppg_raw_get_number_of_nodes: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "raw_ppg_data";
            readonly type: "const TsRawPpgData";
            readonly direction: "in";
        }, {
            readonly name: "number_of_nodes";
            readonly type: "uint8_t*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "TsRawPpgUpdatedCallback"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_ppg_raw_get_node_indexes: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "raw_ppg_data";
            readonly type: "const TsRawPpgData";
            readonly direction: "in";
        }, {
            readonly name: "node_indexes";
            readonly type: "uint8_t*";
            readonly direction: "out";
        }, {
            readonly name: "number_of_indexes";
            readonly type: "uint8_t";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "TsRawPpgUpdatedCallback"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_ppg_raw_get_data_size: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "raw_ppg_data";
            readonly type: "const TsRawPpgData";
            readonly direction: "in";
        }, {
            readonly name: "node_index";
            readonly type: "uint8_t";
            readonly direction: "in";
        }, {
            readonly name: "size";
            readonly type: "uint64_t*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "TsRawPpgUpdatedCallback"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_ppg_raw_get_infrared_data: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "raw_ppg_data";
            readonly type: "const TsRawPpgData";
            readonly direction: "in";
        }, {
            readonly name: "node_index";
            readonly type: "uint8_t";
            readonly direction: "in";
        }, {
            readonly name: "infrared_data";
            readonly type: "uint64_t*";
            readonly direction: "out";
        }, {
            readonly name: "size";
            readonly type: "uint64_t";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "TsRawPpgUpdatedCallback"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_ppg_raw_get_red_data: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "raw_ppg_data";
            readonly type: "const TsRawPpgData";
            readonly direction: "in";
        }, {
            readonly name: "node_index";
            readonly type: "uint8_t";
            readonly direction: "in";
        }, {
            readonly name: "red_data";
            readonly type: "uint64_t*";
            readonly direction: "out";
        }, {
            readonly name: "size";
            readonly type: "uint64_t";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "TsRawPpgUpdatedCallback"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_ppg_raw_get_blue_data: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "raw_ppg_data";
            readonly type: "const TsRawPpgData";
            readonly direction: "in";
        }, {
            readonly name: "node_index";
            readonly type: "uint8_t";
            readonly direction: "in";
        }, {
            readonly name: "blue_data";
            readonly type: "uint64_t*";
            readonly direction: "out";
        }, {
            readonly name: "size";
            readonly type: "uint64_t";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "TsRawPpgUpdatedCallback"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_ppg_raw_get_green_data: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "raw_ppg_data";
            readonly type: "const TsRawPpgData";
            readonly direction: "in";
        }, {
            readonly name: "node_index";
            readonly type: "uint8_t";
            readonly direction: "in";
        }, {
            readonly name: "green_data";
            readonly type: "uint64_t*";
            readonly direction: "out";
        }, {
            readonly name: "size";
            readonly type: "uint64_t";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "TsRawPpgUpdatedCallback"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_ppg_raw_get_timestamp: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "raw_ppg_data";
            readonly type: "const TsRawPpgData";
            readonly direction: "in";
        }, {
            readonly name: "node_index";
            readonly type: "uint8_t";
            readonly direction: "in";
        }, {
            readonly name: "timestamp";
            readonly type: "uint64_t*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "TsPpgUpdatedCallback"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_bia_set_update_callback: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "ts_callback";
            readonly type: "TsBiaUpdatedCallback";
            readonly direction: "in";
        }, {
            readonly name: "user_data";
            readonly type: "void*";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_bia_set_streaming_config: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "config";
            readonly type: "const TsBiaConfig*";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_bia_start_streaming: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "ts_bia_set_update_callback"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_bia_stop_streaming: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_bia_get_number_of_channels: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "bia_data";
            readonly type: "const TsBiaData";
            readonly direction: "in";
        }, {
            readonly name: "number_of_channels";
            readonly type: "uint64_t*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "TsBiaUpdatedCallback"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_bia_get_channels_indexes: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "bia_data";
            readonly type: "const TsBiaData";
            readonly direction: "in";
        }, {
            readonly name: "channel_indexes";
            readonly type: "uint32_t*";
            readonly direction: "out";
        }, {
            readonly name: "size";
            readonly type: "uint64_t";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "TsBiaUpdatedCallback"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_bia_get_channel_number_of_frequencies: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "bia_data";
            readonly type: "const TsBiaData";
            readonly direction: "in";
        }, {
            readonly name: "channel_index";
            readonly type: "uint32_t";
            readonly direction: "in";
        }, {
            readonly name: "number_of_frequencies";
            readonly type: "uint64_t*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "TsBiaUpdatedCallback"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_bia_get_channel_frequencies: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "bia_data";
            readonly type: "const TsBiaData";
            readonly direction: "in";
        }, {
            readonly name: "channel_index";
            readonly type: "uint32_t";
            readonly direction: "in";
        }, {
            readonly name: "frequencies";
            readonly type: "uint32_t*";
            readonly direction: "out";
        }, {
            readonly name: "size";
            readonly type: "uint64_t";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "TsBiaUpdatedCallback"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_bia_get_channel_frequency_complex_value: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "bia_data";
            readonly type: "const TsBiaData";
            readonly direction: "in";
        }, {
            readonly name: "channel_index";
            readonly type: "uint32_t";
            readonly direction: "in";
        }, {
            readonly name: "frequency_value";
            readonly type: "uint32_t";
            readonly direction: "in";
        }, {
            readonly name: "complex_value";
            readonly type: "TsComplex*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "TsBiaUpdatedCallback"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_current_feedback_set_update_callback: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "ts_callback";
            readonly type: "TsCurrentFeedbackUpdatedCallback";
            readonly direction: "in";
        }, {
            readonly name: "user_data";
            readonly type: "void*";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_current_feedback_start_streaming: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "ts_current_feedback_set_update_callback"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_current_feedback_stop_streaming: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_current_feedback_get_number_of_nodes: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "data";
            readonly type: "TsCurrentFeedbackData";
            readonly direction: "in";
        }, {
            readonly name: "number_of_nodes";
            readonly type: "uint64_t*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_current_feedback_get_nodes_indexes: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "data";
            readonly type: "TsCurrentFeedbackData";
            readonly direction: "in";
        }, {
            readonly name: "nodes_indexes";
            readonly type: "uint8_t*";
            readonly direction: "out";
        }, {
            readonly name: "number_of_nodes";
            readonly type: "uint64_t";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_current_feedback_get_number_of_node_channels: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "data";
            readonly type: "TsCurrentFeedbackData";
            readonly direction: "in";
        }, {
            readonly name: "node_index";
            readonly type: "uint8_t";
            readonly direction: "in";
        }, {
            readonly name: "number_of_channels";
            readonly type: "uint64_t*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_current_feedback_get_channels_indexes: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "data";
            readonly type: "TsCurrentFeedbackData";
            readonly direction: "in";
        }, {
            readonly name: "node_index";
            readonly type: "uint8_t";
            readonly direction: "in";
        }, {
            readonly name: "channels_indexes";
            readonly type: "uint32_t*";
            readonly direction: "out";
        }, {
            readonly name: "number_of_channels";
            readonly type: "uint64_t";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_current_feedback_get_channel_value: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "data";
            readonly type: "TsCurrentFeedbackData";
            readonly direction: "in";
        }, {
            readonly name: "node_index";
            readonly type: "uint8_t";
            readonly direction: "in";
        }, {
            readonly name: "channel_index";
            readonly type: "uint32_t";
            readonly direction: "in";
        }, {
            readonly name: "channel_value";
            readonly type: "uint32_t*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_get_version: {
        readonly returnType: "TsVersion";
        readonly parameters: readonly [];
        readonly preconditions: readonly [];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/core/ts-core-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_initialize: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [];
        readonly preconditions: readonly [];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/core/ts-core-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_initialize_with_path: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "data_directory";
            readonly type: "const char*";
            readonly direction: "in";
        }];
        readonly preconditions: readonly [];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/core/ts-core-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_uninitialize: {
        readonly returnType: "void";
        readonly parameters: readonly [];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/core/ts-core-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_get_status_code_message: {
        readonly returnType: "const char*";
        readonly parameters: readonly [{
            readonly name: "status_code";
            readonly type: "TsStatusCode";
            readonly direction: "unspecified";
        }];
        readonly preconditions: readonly [];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/core/ts-core-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_get_device_list: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "list";
            readonly type: "TsDevice*";
            readonly direction: "out";
        }, {
            readonly name: "list_size";
            readonly type: "uint32_t*";
            readonly direction: "inout";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/core/ts-device-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_set_device_event_callback: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "policy";
            readonly type: "TsDeviceEventPolicy";
            readonly direction: "in";
        }, {
            readonly name: "callback";
            readonly type: "TsDeviceEventCallback";
            readonly direction: "in";
        }, {
            readonly name: "user_data";
            readonly type: "void*";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/core/ts-device-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_device_open: {
        readonly returnType: "TsDeviceHandle*";
        readonly parameters: readonly [{
            readonly name: "device";
            readonly type: "const TsDevice*";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "ts_get_device_list"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/core/ts-device-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_device_close: {
        readonly returnType: "void";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "ts_device_open"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/core/ts-device-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_device_get_id: {
        readonly returnType: "const TsDevice*";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize", "ts_device_open"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/core/ts-device-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_device_get_name: {
        readonly returnType: "const char*";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "ts_device_open"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/core/ts-device-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_device_get_serial: {
        readonly returnType: "const char*";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "ts_device_open"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/core/ts-device-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_device_get_product_type: {
        readonly returnType: "TsProductType";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "ts_device_open"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/core/ts-device-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_device_get_device_side: {
        readonly returnType: "TsDeviceSide";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "ts_device_open"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/core/ts-device-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_force_feedback_enable: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "configs";
            readonly type: "const TsForceFeedbackConfig*";
            readonly direction: "in";
        }, {
            readonly name: "size";
            readonly type: "uint64_t";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-force-feedback-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_force_feedback_disable: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "bones";
            readonly type: "const TsBoneIndex*";
            readonly direction: "in";
        }, {
            readonly name: "size";
            readonly type: "uint64_t";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "ts_force_feedback_enable"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-force-feedback-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_force_feedback_set_position_update_callback: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "callback";
            readonly type: "TsForceFeedbackPositionUpdatedCallback";
            readonly direction: "in";
        }, {
            readonly name: "user_data";
            readonly type: "void*";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-force-feedback-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_force_feedback_start_position_streaming: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-force-feedback-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_force_feedback_stop_position_streaming: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-force-feedback-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_force_feedback_get_flexion_angle: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "container";
            readonly type: "TsForceFeedbackPositionContainer";
            readonly direction: "in";
        }, {
            readonly name: "index";
            readonly type: "TsBoneIndex";
            readonly direction: "in";
        }, {
            readonly name: "angle";
            readonly type: "float*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "ts_force_feedback_start_position_streaming"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-force-feedback-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_force_feedback_get_abduction_angle: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "container";
            readonly type: "TsForceFeedbackPositionContainer";
            readonly direction: "in";
        }, {
            readonly name: "index";
            readonly type: "TsBoneIndex";
            readonly direction: "in";
        }, {
            readonly name: "angle";
            readonly type: "float*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "ts_force_feedback_start_position_streaming"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-force-feedback-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_haptic_is_player_running: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "is_running";
            readonly type: "bool*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_haptic_stop_player: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_haptic_get_player_paused: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "is_paused";
            readonly type: "bool*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_haptic_set_player_paused: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "is_paused";
            readonly type: "bool";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_haptic_get_player_muted: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "is_muted";
            readonly type: "bool*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_haptic_set_player_muted: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "is_muted";
            readonly type: "bool";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_haptic_get_player_time: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "time";
            readonly type: "uint64_t*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_haptic_get_number_of_master_multipliers: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "number_of_multipliers";
            readonly type: "uint64_t*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_haptic_get_master_multipliers: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "multipliers";
            readonly type: "TsHapticParamMultiplier*";
            readonly direction: "out";
        }, {
            readonly name: "number_of_multipliers";
            readonly type: "uint64_t";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "ts_haptic_get_number_of_master_multipliers"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_haptic_set_master_multipliers: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "multipliers";
            readonly type: "const TsHapticParamMultiplier*";
            readonly direction: "in";
        }, {
            readonly name: "number_of_multipliers";
            readonly type: "uint64_t";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_haptic_create_playable_from_asset: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "haptic_asset";
            readonly type: "TsAsset*";
            readonly direction: "in";
        }, {
            readonly name: "is_looped";
            readonly type: "bool";
            readonly direction: "in";
        }, {
            readonly name: "playable_id";
            readonly type: "uint64_t*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_haptic_is_playable_exists: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "playable_id";
            readonly type: "uint64_t";
            readonly direction: "in";
        }, {
            readonly name: "is_exists";
            readonly type: "bool*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_haptic_play_playable: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "playable_id";
            readonly type: "uint64_t";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_haptic_play_touch: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "params";
            readonly type: "TsHapticParam*";
            readonly direction: "in";
        }, {
            readonly name: "size";
            readonly type: "uint64_t";
            readonly direction: "in";
        }, {
            readonly name: "channels";
            readonly type: "const TsMapping2dBoneContent*";
            readonly direction: "in";
        }, {
            readonly name: "number_of_channels";
            readonly type: "uint64_t";
            readonly direction: "in";
        }, {
            readonly name: "duration";
            readonly type: "uint64_t";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_haptic_create_touch: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "params";
            readonly type: "TsHapticParam*";
            readonly direction: "in";
        }, {
            readonly name: "params_size";
            readonly type: "uint64_t";
            readonly direction: "in";
        }, {
            readonly name: "channels";
            readonly type: "const TsMapping2dBoneContent*";
            readonly direction: "in";
        }, {
            readonly name: "number_of_channels";
            readonly type: "uint64_t";
            readonly direction: "in";
        }, {
            readonly name: "duration";
            readonly type: "uint64_t";
            readonly direction: "in";
        }, {
            readonly name: "playable_id";
            readonly type: "uint64_t*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_haptic_create_material_asset: {
        readonly returnType: "TsAsset*";
        readonly parameters: readonly [{
            readonly name: "touch_sequence";
            readonly type: "TsAsset*";
            readonly direction: "in";
        }, {
            readonly name: "effect";
            readonly type: "TsAsset*";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_haptic_is_playable_playing: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "playable_id";
            readonly type: "uint64_t";
            readonly direction: "in";
        }, {
            readonly name: "is_playing";
            readonly type: "bool*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_haptic_stop_playable: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "playable_id";
            readonly type: "uint64_t";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_haptic_remove_playable: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "playable_id";
            readonly type: "uint64_t";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_haptic_get_playable_paused: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "playable_id";
            readonly type: "uint64_t";
            readonly direction: "in";
        }, {
            readonly name: "is_paused";
            readonly type: "bool*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_haptic_set_playable_paused: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "playable_id";
            readonly type: "uint64_t";
            readonly direction: "in";
        }, {
            readonly name: "is_paused";
            readonly type: "bool";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_haptic_get_playable_muted: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "playable_id";
            readonly type: "uint64_t";
            readonly direction: "in";
        }, {
            readonly name: "is_muted";
            readonly type: "bool*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_haptic_set_playable_muted: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "playable_id";
            readonly type: "uint64_t";
            readonly direction: "in";
        }, {
            readonly name: "is_muted";
            readonly type: "bool";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_haptic_get_playable_looped: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "playable_id";
            readonly type: "uint64_t";
            readonly direction: "in";
        }, {
            readonly name: "is_looped";
            readonly type: "bool*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_haptic_set_playable_looped: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "playable_id";
            readonly type: "uint64_t";
            readonly direction: "in";
        }, {
            readonly name: "is_looped";
            readonly type: "bool";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_haptic_get_number_of_playable_multipliers: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "playable_id";
            readonly type: "uint64_t";
            readonly direction: "in";
        }, {
            readonly name: "number_of_multipliers";
            readonly type: "uint64_t*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_haptic_get_playable_multipliers: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "playable_id";
            readonly type: "uint64_t";
            readonly direction: "in";
        }, {
            readonly name: "multipliers";
            readonly type: "TsHapticParamMultiplier*";
            readonly direction: "out";
        }, {
            readonly name: "number_of_multipliers";
            readonly type: "uint64_t";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "ts_haptic_get_number_of_playable_multipliers"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_haptic_set_playable_multipliers: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "playable_id";
            readonly type: "uint64_t";
            readonly direction: "in";
        }, {
            readonly name: "multipliers";
            readonly type: "const TsHapticParamMultiplier*";
            readonly direction: "in";
        }, {
            readonly name: "number_of_multipliers";
            readonly type: "uint64_t";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_haptic_get_playable_local_time: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "playable_id";
            readonly type: "uint64_t";
            readonly direction: "in";
        }, {
            readonly name: "local_time";
            readonly type: "uint64_t*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_haptic_set_playable_local_time: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "playable_id";
            readonly type: "uint64_t";
            readonly direction: "in";
        }, {
            readonly name: "local_time";
            readonly type: "uint64_t";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_haptic_get_playable_duration: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "playable_id";
            readonly type: "uint64_t";
            readonly direction: "in";
        }, {
            readonly name: "duration";
            readonly type: "uint64_t*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_haptic_clear_all_playables: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_haptic_add_channel_to_dynamic_playable: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "channel";
            readonly type: "const TsMapping2dBoneContent";
            readonly direction: "in";
        }, {
            readonly name: "playable_id";
            readonly type: "uint64_t";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_haptic_remove_channel_from_dynamic_playable: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "channel";
            readonly type: "const TsMapping2dBoneContent";
            readonly direction: "in";
        }, {
            readonly name: "playable_id";
            readonly type: "uint64_t";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_haptic_set_material_channel_impact: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "channel";
            readonly type: "const TsMapping2dBoneContent";
            readonly direction: "in";
        }, {
            readonly name: "impact";
            readonly type: "float";
            readonly direction: "in";
        }, {
            readonly name: "playable_id";
            readonly type: "uint64_t";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_haptic_set_global_power: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "value";
            readonly type: "float";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_haptic_get_global_power: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "value";
            readonly type: "float*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_haptic_set_multiplier_change_callback: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "callback";
            readonly type: "void(*)()";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_mapping2d_get_by_device: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "mapping";
            readonly type: "TsMapping2d*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/core/ts-mapping-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_mapping2d_get_by_version: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "version";
            readonly type: "TsMapping2dVersion";
            readonly direction: "in";
        }, {
            readonly name: "mapping";
            readonly type: "TsMapping2d*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/core/ts-mapping-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_mapping2d_get_number_of_layouts: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "mapping";
            readonly type: "const TsMapping2d";
            readonly direction: "in";
        }, {
            readonly name: "number_of_layouts";
            readonly type: "uint64_t*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/core/ts-mapping-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_mapping2d_get_layouts: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "mapping";
            readonly type: "const TsMapping2d";
            readonly direction: "in";
        }, {
            readonly name: "layouts";
            readonly type: "TsLayout2d*";
            readonly direction: "out";
        }, {
            readonly name: "number_of_layouts";
            readonly type: "uint64_t";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/core/ts-mapping-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_mapping2d_layout_get_index: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "layout";
            readonly type: "TsLayout2d";
            readonly direction: "in";
        }, {
            readonly name: "layout_index";
            readonly type: "uint8_t*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/core/ts-mapping-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_mapping2d_layout_get_type: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "layout";
            readonly type: "const TsLayout2d";
            readonly direction: "in";
        }, {
            readonly name: "layout_type";
            readonly type: "TsLayout2dType*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/core/ts-mapping-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_mapping2d_layout_get_element_type: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "layout";
            readonly type: "const TsLayout2d";
            readonly direction: "in";
        }, {
            readonly name: "element_type";
            readonly type: "TsLayout2dElementType*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "ts_mapping2d_get_layouts"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/core/ts-mapping-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_mapping2d_layout_get_number_of_bones: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "layout";
            readonly type: "const TsLayout2d";
            readonly direction: "in";
        }, {
            readonly name: "number_of_bones";
            readonly type: "uint64_t*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "ts_mapping2d_get_layouts"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/core/ts-mapping-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_mapping2d_layout_get_bones: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "layout";
            readonly type: "const TsLayout2d";
            readonly direction: "in";
        }, {
            readonly name: "bones";
            readonly type: "TsMapping2dBone*";
            readonly direction: "out";
        }, {
            readonly name: "number_of_bones";
            readonly type: "uint64_t";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/core/ts-mapping-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_mapping2d_bone_get_index: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "bone";
            readonly type: "const TsMapping2dBone";
            readonly direction: "in";
        }, {
            readonly name: "bone_index";
            readonly type: "TsBoneIndex*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "ts_mapping2d_layout_get_bones"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/core/ts-mapping-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_mapping2d_bone_get_side: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "bone";
            readonly type: "const TsMapping2dBone";
            readonly direction: "in";
        }, {
            readonly name: "bone_side";
            readonly type: "TsBone2dSide*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "ts_mapping2d_layout_get_bones"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/core/ts-mapping-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_mapping2d_bone_get_number_of_contents: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "bone";
            readonly type: "const TsMapping2dBone";
            readonly direction: "in";
        }, {
            readonly name: "number_of_contents";
            readonly type: "uint64_t*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "ts_mapping2d_layout_get_bones"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/core/ts-mapping-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_mapping2d_bone_get_contents: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "bone";
            readonly type: "const TsMapping2dBone";
            readonly direction: "in";
        }, {
            readonly name: "bone_contents";
            readonly type: "TsMapping2dBoneContent*";
            readonly direction: "out";
        }, {
            readonly name: "number_of_bone_contents";
            readonly type: "uint64_t";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "ts_mapping2d_bone_get_number_of_contents"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/core/ts-mapping-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_mapping2d_bone_content_get_number_of_points: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "bone_content";
            readonly type: "const TsMapping2dBoneContent";
            readonly direction: "in";
        }, {
            readonly name: "number_of_points";
            readonly type: "uint64_t*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "ts_mapping2d_bone_get_contents"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/core/ts-mapping-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_mapping2d_bone_content_get_points: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "bone_content";
            readonly type: "const TsMapping2dBoneContent";
            readonly direction: "in";
        }, {
            readonly name: "points";
            readonly type: "TsVec2f*";
            readonly direction: "out";
        }, {
            readonly name: "number_of_points";
            readonly type: "uint64_t";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "ts_mapping2d_bone_content_get_number_of_points"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/core/ts-mapping-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_mocap_set_skeleton_update_callback: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "callback";
            readonly type: "TsMocapSkeletonCallback";
            readonly direction: "in";
        }, {
            readonly name: "user_data";
            readonly type: "void*";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-mocap-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_mocap_set_sensor_skeleton_update_callback: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }, {
            readonly name: "callback";
            readonly type: "TsMocapSensorSkeletonCallback";
            readonly direction: "in";
        }, {
            readonly name: "user_data";
            readonly type: "void*";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-mocap-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_mocap_start_streaming: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-mocap-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_mocap_stop_streaming: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "ts_mocap_start_streaming"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-mocap-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_mocap_skeleton_calibrate: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "dev";
            readonly type: "TsDeviceHandle*";
            readonly direction: "in";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "ts_mocap_start_streaming"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-mocap-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_mocap_skeleton_get_bone: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "skeleton";
            readonly type: "const TsMocapSkeleton";
            readonly direction: "in";
        }, {
            readonly name: "index";
            readonly type: "TsBoneIndex";
            readonly direction: "in";
        }, {
            readonly name: "bone";
            readonly type: "TsMocapBone*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "ts_mocap_start_streaming"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-mocap-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_mocap_sensor_skeleton_get_bone: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "skeleton";
            readonly type: "const TsMocapSensorSkeleton";
            readonly direction: "in";
        }, {
            readonly name: "index";
            readonly type: "TsBoneIndex";
            readonly direction: "in";
        }, {
            readonly name: "bone";
            readonly type: "TsMocapSensor*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "ts_mocap_start_streaming"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-mocap-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_mocap_skeleton_get_biomechanical_angle: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "skeleton";
            readonly type: "const TsMocapSkeleton";
            readonly direction: "in";
        }, {
            readonly name: "index";
            readonly type: "TsBiomechanicalIndex";
            readonly direction: "in";
        }, {
            readonly name: "angle";
            readonly type: "float*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "ts_mocap_start_streaming"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-mocap-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
    readonly ts_mocap_skeleton_get_foot_contacts: {
        readonly returnType: "TsStatusCode";
        readonly parameters: readonly [{
            readonly name: "skeleton";
            readonly type: "const TsMocapSkeleton";
            readonly direction: "in";
        }, {
            readonly name: "left_foot";
            readonly type: "int*";
            readonly direction: "out";
        }, {
            readonly name: "right_foot";
            readonly type: "int*";
            readonly direction: "out";
        }];
        readonly preconditions: readonly ["ts_initialize or ts_initialize_with_path", "ts_mocap_start_streaming"];
        readonly source: "https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-mocap-api";
        readonly callingConvention: "not-established-by-web-documentation";
    };
};
