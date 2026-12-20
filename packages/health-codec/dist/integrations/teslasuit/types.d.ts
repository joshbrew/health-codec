/** Functional declarations from the vendor web snapshot2026-11-03;not SDK headers,an FFI binding or a model/firmware compatibility claim. */
declare const pointer: unique symbol;
/** Opaque native address. Retain its exact C pointee tag;not an owned DTO,wire address or permission to dereference. */
export type TeslasuitNativePointer<T extends string = string> = bigint & {
    readonly [pointer]: T;
};
/** Published values;unknown source integers remain representable. This is not a native enum-width certification. */
export type TsBoneIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 | 21 | 22 | 23 | 24 | 25 | 26 | 27 | 28 | 29 | 30 | 31 | 32 | 33 | 34 | 35 | 36 | 37 | 38 | 39 | 40 | 41 | 42 | 43 | 44 | 45 | 46 | 47 | 48 | 49 | 50 | (number & {});
/** Published values;unknown source integers remain representable. This is not a native enum-width certification. */
export type TsBiomechanicalIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 | 21 | 22 | 36 | 37 | 38 | 39 | 40 | 41 | (number & {});
/** Published values;unknown source integers remain representable. This is not a native enum-width certification. */
export type TsProductType = 0 | 1 | 2 | (number & {});
/** Published values;unknown source integers remain representable. This is not a native enum-width certification. */
export type TsDeviceSide = 0 | 1 | 2 | (number & {});
/** Published values;unknown source integers remain representable. This is not a native enum-width certification. */
export type TsDeviceEvent = 1 | 2 | (number & {});
/** Published values;unknown source integers remain representable. This is not a native enum-width certification. */
export type TsDeviceEventPolicy = 1 | (number & {});
/** Published values;unknown source integers remain representable. This is not a native enum-width certification. */
export type TsForceFeedbackLockDirection = 1 | 2 | 3 | (number & {});
/** Published values;unknown source integers remain representable. This is not a native enum-width certification. */
export type TsAssetType = 0 | 1 | 2 | 3 | 4 | 5 | 6 | (number & {});
/** Published values;unknown source integers remain representable. This is not a native enum-width certification. */
export type TsMapping2dVersion = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | (number & {});
/** Published values;unknown source integers remain representable. This is not a native enum-width certification. */
export type TsLayout2dType = 0 | 1 | 2 | 3 | 4 | 5 | (number & {});
/** Published values;unknown source integers remain representable. This is not a native enum-width certification. */
export type TsLayout2dElementType = 0 | 1 | 2 | (number & {});
/** Published values;unknown source integers remain representable. This is not a native enum-width certification. */
export type TsBone2dSide = 0 | 1 | 2 | (number & {});
/** Published values;unknown source integers remain representable. This is not a native enum-width certification. */
export type TsHapticParamType = 0 | 1 | 2 | 3 | 4 | (number & {});
/** Source typedef int TsStatusCode; Native ownership/layout/encoding requires the selected SDK. */
export type TsStatusCode = number;
/** Source typedef struct TsDeviceHandle TsDeviceHandle; Native ownership/layout/encoding requires the selected SDK. */
export type TsDeviceHandle = TeslasuitNativePointer<'TsDeviceHandle*'>;
/** Source typedef struct TsAsset TsAsset; Native ownership/layout/encoding requires the selected SDK. */
export type TsAsset = TeslasuitNativePointer<'TsAsset*'>;
/** Source typedef void* TsMapping2dBoneContent; Native ownership/layout/encoding requires the selected SDK. */
export type TsMapping2dBoneContent = TeslasuitNativePointer<'TsMapping2dBoneContent'>;
/** Source typedef void* TsMapping2dBone; Native ownership/layout/encoding requires the selected SDK. */
export type TsMapping2dBone = TeslasuitNativePointer<'TsMapping2dBone'>;
/** Source typedef void const* TsMapping2d; Native ownership/layout/encoding requires the selected SDK. */
export type TsMapping2d = TeslasuitNativePointer<'TsMapping2d'>;
/** Source typedef void* TsLayout2d; Native ownership/layout/encoding requires the selected SDK. */
export type TsLayout2d = TeslasuitNativePointer<'TsLayout2d'>;
/** Source typedef void const* TsMocapSkeleton; Native ownership/layout/encoding requires the selected SDK. */
export type TsMocapSkeleton = TeslasuitNativePointer<'TsMocapSkeleton'>;
/** Source typedef void const* TsMocapSensorSkeleton; Native ownership/layout/encoding requires the selected SDK. */
export type TsMocapSensorSkeleton = TeslasuitNativePointer<'TsMocapSensorSkeleton'>;
/** Source typedef const void* const TsForceFeedbackPositionContainer; Native ownership/layout/encoding requires the selected SDK. */
export type TsForceFeedbackPositionContainer = TeslasuitNativePointer<'TsForceFeedbackPositionContainer'>;
/** Source typedef unsigned long long TsHapticParamValue; Native ownership/layout/encoding requires the selected SDK. */
export type TsHapticParamValue = bigint;
/** Source typedef void const* TsEmgData; Native ownership/layout/encoding requires the selected SDK. */
export type TsEmgData = TeslasuitNativePointer<'TsEmgData'>;
/** Source typedef void const* TsHrvData; Native ownership/layout/encoding requires the selected SDK. */
export type TsHrvData = TeslasuitNativePointer<'TsHrvData'>;
/** Source typedef void const* TsPpgData; Native ownership/layout/encoding requires the selected SDK. */
export type TsPpgData = TeslasuitNativePointer<'TsPpgData'>;
/** Source typedef void const* TsRawPpgData; Native ownership/layout/encoding requires the selected SDK. */
export type TsRawPpgData = TeslasuitNativePointer<'TsRawPpgData'>;
/** Source typedef void const* TsBiaData; Native ownership/layout/encoding requires the selected SDK. */
export type TsBiaData = TeslasuitNativePointer<'TsBiaData'>;
/** Source typedef void const* TsCurrentFeedbackData; Native ownership/layout/encoding requires the selected SDK. */
export type TsCurrentFeedbackData = TeslasuitNativePointer<'TsCurrentFeedbackData'>;
/** Copied TsVersion named-field record;not a native struct buffer or an output request. */
export interface TsVersion {
    /** Original uint32_t field;no coercion,default,normalization or unit inference. */ readonly major: number;
    /** Original uint32_t field;no coercion,default,normalization or unit inference. */ readonly minor: number;
    /** Original uint32_t field;no coercion,default,normalization or unit inference. */ readonly patch: number;
    /** Original uint32_t field;no coercion,default,normalization or unit inference. */ readonly build: number;
}
/** Copied TsDevice named-field record;not a native struct buffer or an output request. */
export interface TsDevice {
    /** Exactly16 owned bytes. Not a display serial or a UTF-8 UUID string. */ readonly uuid: Uint8Array;
}
/** Copied TsVec2f named-field record;not a native struct buffer or an output request. */
export interface TsVec2f {
    /** Original float field;no coercion,default,normalization or unit inference. */ readonly x: number;
    /** Original float field;no coercion,default,normalization or unit inference. */ readonly y: number;
}
/** Copied TsVec3f named-field record;not a native struct buffer or an output request. */
export interface TsVec3f {
    /** Original float field;no coercion,default,normalization or unit inference. */ readonly x: number;
    /** Original float field;no coercion,default,normalization or unit inference. */ readonly y: number;
    /** Original float field;no coercion,default,normalization or unit inference. */ readonly z: number;
}
/** Copied TsQuat named-field record;not a native struct buffer or an output request. */
export interface TsQuat {
    /** Original float field;no coercion,default,normalization or unit inference. */ readonly w: number;
    /** Original float field;no coercion,default,normalization or unit inference. */ readonly x: number;
    /** Original float field;no coercion,default,normalization or unit inference. */ readonly y: number;
    /** Original float field;no coercion,default,normalization or unit inference. */ readonly z: number;
}
/** Copied TsMocapBone named-field record;not a native struct buffer or an output request. */
export interface TsMocapBone {
    /** Original TsVec3f field;no coercion,default,normalization or unit inference. */ readonly position: TsVec3f;
    /** Original TsQuat field;no coercion,default,normalization or unit inference. */ readonly rotation: TsQuat;
}
/** Copied TsMocapSensor named-field record;not a native struct buffer or an output request. */
export interface TsMocapSensor {
    /** Source nine-axis quaternion;not normalized. Documentation warns this mode is experimental;presence does not authorize enabling it. */ readonly quat9x: TsQuat;
    /** Source six-axis quaternion;component order remains w,x,y,z. */ readonly quat6x: TsQuat;
    /** Source accelerometer vector. Concept docs name m/s²;no rescaling or coordinate conversion. */ readonly accel: TsVec3f;
    /** Source gyro vector. Concept docs name rad/s;no conversion. */ readonly gyro: TsVec3f;
    /** Source magnetometer vector. Concept docs name µT;no conversion. */ readonly magn: TsVec3f;
    /** Source gravity-removed acceleration vector;no recomputation. */ readonly linear_accel: TsVec3f;
    /** Original uint64 sensor timestamp as bigint. Tick units/epoch are not established by this field;no host/UTC time is substituted. */ readonly timestamp: bigint;
}
/** Copied TsForceFeedbackConfig named-field record;not a native struct buffer or an output request. */
export interface TsForceFeedbackConfig {
    /** Original TsBoneIndex field;no coercion,default,normalization or unit inference. */ readonly bone: TsBoneIndex;
    /** Source joint angle,documented in degrees for force-feedback configuration;no servo command is executed. */ readonly angle: number;
    /** Source uint8 value. Observation decoding does not clamp it or authorize a servo lock. */ readonly hardness_percent: number;
    /** Original TsForceFeedbackLockDirection field;no coercion,default,normalization or unit inference. */ readonly lock_direction: TsForceFeedbackLockDirection;
}
/** Copied TsHapticParam named-field record;not a native struct buffer or an output request. */
export interface TsHapticParam {
    /** Original TsHapticParamType field;no coercion,default,normalization or unit inference. */ readonly type: TsHapticParamType;
    /** Original value. Haptic uint64 parameters use bigint;float multipliers stay numbers. No stimulation/output is performed. */ readonly value: TsHapticParamValue;
}
/** Copied TsHapticParamMultiplier named-field record;not a native struct buffer or an output request. */
export interface TsHapticParamMultiplier {
    /** Original TsHapticParamType field;no coercion,default,normalization or unit inference. */ readonly type: TsHapticParamType;
    /** Original value. Haptic uint64 parameters use bigint;float multipliers stay numbers. No stimulation/output is performed. */ readonly value: number;
}
/** Copied TsEmgOptions named-field record;not a native struct buffer or an output request. */
export interface TsEmgOptions {
    /** Original uint32_t field;no coercion,default,normalization or unit inference. */ readonly lower_bandwidth: number;
    /** Original uint32_t field;no coercion,default,normalization or unit inference. */ readonly upper_bandwidth: number;
    /** Original uint32_t field;no coercion,default,normalization or unit inference. */ readonly sampling_frequency: number;
    /** Original uint8_t field;no coercion,default,normalization or unit inference. */ readonly sample_size: number;
}
/** Copied TsBiaConfig named-field record;not a native struct buffer or an output request. */
export interface TsBiaConfig {
    /** Owned copied channel IDs replacing the native pointer only in this DTO. Count must equal number_of_channels. Not accepted as an FFI pointer. */ readonly channels: readonly number[] | Uint32Array;
    /** Original uint32 count;validated against the complete copied channels array. */ readonly number_of_channels: number;
    /** Original uint32_t field;no coercion,default,normalization or unit inference. */ readonly start_frequency: number;
    /** Original uint32_t field;no coercion,default,normalization or unit inference. */ readonly frequency_step: number;
    /** Original uint32_t field;no coercion,default,normalization or unit inference. */ readonly number_of_steps: number;
}
/** Copied TsComplex named-field record;not a native struct buffer or an output request. */
export interface TsComplex {
    /** Source C int component. Copied DTO validates int32;actual native int width/layout needs matching headers. */ readonly real_value: number;
    /** Source C int component. No impedance scaling or calibration is inferred. */ readonly im_value: number;
}
/** Copied TsHrv named-field record;not a native struct buffer or an output request. */
export interface TsHrv {
    /** Original HRV metric. Units/window/validity are not established here;no millisecond conversion or clinical interpretation. */ readonly mean_rr: number;
    /** Original float field;no coercion,default,normalization or unit inference. */ readonly sdnn: number;
    /** Original float field;no coercion,default,normalization or unit inference. */ readonly sdsd: number;
    /** Original float field;no coercion,default,normalization or unit inference. */ readonly rmssd: number;
    /** Original float field;no coercion,default,normalization or unit inference. */ readonly sd1: number;
    /** Original float field;no coercion,default,normalization or unit inference. */ readonly sd2: number;
    /** Original float field;no coercion,default,normalization or unit inference. */ readonly lf_hf: number;
}
/** Functional native callback signature. A supplied backend owns/copies callback-scoped data and drains its trampoline before release. No callback is registered by core. */
export type TsDeviceEventCallback = (dev: TeslasuitNativePointer<'TsDevice*'>, event: TsDeviceEvent, user_data: TeslasuitNativePointer<'void*'>) => void;
/** Functional native callback signature. A supplied backend owns/copies callback-scoped data and drains its trampoline before release. No callback is registered by core. */
export type TsMocapSkeletonCallback = (dev: TsDeviceHandle, skeleton: TsMocapSkeleton, user_data: TeslasuitNativePointer<'void*'>) => void;
/** Functional native callback signature. A supplied backend owns/copies callback-scoped data and drains its trampoline before release. No callback is registered by core. */
export type TsMocapSensorSkeletonCallback = (dev: TsDeviceHandle, skeleton: TsMocapSensorSkeleton, user_data: TeslasuitNativePointer<'void*'>) => void;
/** Functional native callback signature. A supplied backend owns/copies callback-scoped data and drains its trampoline before release. No callback is registered by core. */
export type TsForceFeedbackPositionUpdatedCallback = (dev: TsDeviceHandle, container: TsForceFeedbackPositionContainer, user_data: TeslasuitNativePointer<'void*'>) => void;
/** Functional native callback signature. A supplied backend owns/copies callback-scoped data and drains its trampoline before release. No callback is registered by core. */
export type TsEmgUpdatedCallback = (dev: TsDeviceHandle, emg_data: TsEmgData, user_data: TeslasuitNativePointer<'void*'>) => void;
/** Functional native callback signature. A supplied backend owns/copies callback-scoped data and drains its trampoline before release. No callback is registered by core. */
export type TsHrvUpdatedCallback = (dev: TsDeviceHandle, hrv_data: TsHrvData, user_data: TeslasuitNativePointer<'void*'>) => void;
/** Functional native callback signature. A supplied backend owns/copies callback-scoped data and drains its trampoline before release. No callback is registered by core. */
export type TsPpgUpdatedCallback = (dev: TsDeviceHandle, ppg_data: TsPpgData, user_data: TeslasuitNativePointer<'void*'>) => void;
/** Functional native callback signature. A supplied backend owns/copies callback-scoped data and drains its trampoline before release. No callback is registered by core. */
export type TsRawPpgUpdatedCallback = (dev: TsDeviceHandle, raw_ppg_data: TsRawPpgData, user_data: TeslasuitNativePointer<'void*'>) => void;
/** Functional native callback signature. A supplied backend owns/copies callback-scoped data and drains its trampoline before release. No callback is registered by core. */
export type TsBiaUpdatedCallback = (dev: TsDeviceHandle, bia_data: TsBiaData, user_data: TeslasuitNativePointer<'void*'>) => void;
/** Functional native callback signature. A supplied backend owns/copies callback-scoped data and drains its trampoline before release. No callback is registered by core. */
export type TsCurrentFeedbackUpdatedCallback = (dev: TsDeviceHandle, feedback_data: TsCurrentFeedbackData, user_data: TeslasuitNativePointer<'void*'>) => void;
export interface TeslasuitRecords {
    TsVersion: TsVersion;
    TsDevice: TsDevice;
    TsVec2f: TsVec2f;
    TsVec3f: TsVec3f;
    TsQuat: TsQuat;
    TsMocapBone: TsMocapBone;
    TsMocapSensor: TsMocapSensor;
    TsForceFeedbackConfig: TsForceFeedbackConfig;
    TsHapticParam: TsHapticParam;
    TsHapticParamMultiplier: TsHapticParamMultiplier;
    TsEmgOptions: TsEmgOptions;
    TsBiaConfig: TsBiaConfig;
    TsComplex: TsComplex;
    TsHrv: TsHrv;
}
export type TeslasuitRecordName = keyof TeslasuitRecords;
export interface TeslasuitDecodeOptions {
    /** Logical snapshot bytes,default1MiB,max16MiB. */ readonly maxBytes?: number;
    /** Values/nodes,default65536,max1000000. */ readonly maxValues?: number;
    /** Nesting,default32,max64. */ readonly maxDepth?: number;
    /** Array/view length,default4096,max65536. */ readonly maxArrayLength?: number;
}
export interface TeslasuitRecord<K extends TeslasuitRecordName> {
    readonly type: K;
    readonly data: TeslasuitRecords[K];
    readonly raw: {
        readonly documentationSnapshot: '2026-11-03';
        readonly value: TeslasuitRecords[K];
    };
}
/** Type-only original C API functions. Arguments use opaque native pointer tags,not invented JS buffer marshalling. Returned status and output memory stay separate. */
export interface TeslasuitNativeApi {
    /** Source: TsAsset*. Preconditions:ts_initialize or ts_initialize_with_path. No implementation or automatic native resource is supplied.
     * @param asset_path in: const char*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/core/ts-asset-api
     */
    ts_asset_load_from_path(asset_path: TeslasuitNativePointer<'char*'>): TsAsset;
    /** Source: TsAsset*. Preconditions:ts_initialize or ts_initialize_with_path. No implementation or automatic native resource is supplied.
     * @param asset_binary_data in: const uint8_t*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param size in: uint64_t. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/core/ts-asset-api
     */
    ts_asset_load_from_binary_data(asset_binary_data: TeslasuitNativePointer<'uint8_t*'>, size: bigint): TsAsset;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. No implementation or automatic native resource is supplied.
     * @param asset in: TsAsset*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param asset_type out: TsAssetType*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/core/ts-asset-api
     */
    ts_asset_get_type(asset: TsAsset, asset_type: TeslasuitNativePointer<'TsAssetType*'>): TsStatusCode;
    /** Source: void. Preconditions:ts_initialize or ts_initialize_with_path. No implementation or automatic native resource is supplied.
     * @param asset in: TsAsset*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/core/ts-asset-api
     */
    ts_asset_unload(asset: TsAsset): void;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param ts_callback in: TsEmgUpdatedCallback.
     * @param user_data in: void*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_emg_set_update_callback(dev: TsDeviceHandle, ts_callback: TeslasuitNativePointer<'TsEmgUpdatedCallback'>, user_data: TeslasuitNativePointer<'void*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param emg_options in: TsEmgOptions.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_emg_set_options(dev: TsDeviceHandle, emg_options: TsEmgOptions): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,ts_emg_set_update_callback. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_emg_start_streaming(dev: TsDeviceHandle): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_emg_stop_streaming(dev: TsDeviceHandle): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,TsEmgUpdatedCallback. No implementation or automatic native resource is supplied.
     * @param emg_data in: const TsEmgData.
     * @param sensor_options out: TsEmgOptions*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_emg_get_options(emg_data: TsEmgData, sensor_options: TeslasuitNativePointer<'TsEmgOptions*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,TsEmgUpdatedCallback. No implementation or automatic native resource is supplied.
     * @param emg_data in: const TsEmgData.
     * @param number_of_nodes out: uint8_t*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_emg_get_number_of_nodes(emg_data: TsEmgData, number_of_nodes: TeslasuitNativePointer<'uint8_t*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,TsEmgUpdatedCallback. No implementation or automatic native resource is supplied.
     * @param emg_data in: const TsEmgData.
     * @param node_indexes out: uint8_t*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param number_of_nodes in: uint8_t.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_emg_get_node_indexes(emg_data: TsEmgData, node_indexes: TeslasuitNativePointer<'uint8_t*'>, number_of_nodes: number): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,TsEmgUpdatedCallback. No implementation or automatic native resource is supplied.
     * @param emg_data in: const TsEmgData.
     * @param node_index in: uint8_t.
     * @param number_of_channels out: uint64_t*. Native memory/address;bound and copy under the actual SDK lifetime. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_emg_get_number_of_channels(emg_data: TsEmgData, node_index: number, number_of_channels: TeslasuitNativePointer<'uint64_t*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,TsEmgUpdatedCallback. No implementation or automatic native resource is supplied.
     * @param emg_data in: const TsEmgData.
     * @param node_index in: uint8_t.
     * @param size out: uint64_t*. Native memory/address;bound and copy under the actual SDK lifetime. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_emg_get_channel_data_size(emg_data: TsEmgData, node_index: number, size: TeslasuitNativePointer<'uint64_t*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,TsEmgUpdatedCallback. No implementation or automatic native resource is supplied.
     * @param emg_data in: const TsEmgData.
     * @param node_index in: uint8_t.
     * @param channel_index in: uint32_t.
     * @param channel_data out: int64_t*. Native memory/address;bound and copy under the actual SDK lifetime. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @param channel_data_size in: uint64_t. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_emg_get_channel_data(emg_data: TsEmgData, node_index: number, channel_index: number, channel_data: TeslasuitNativePointer<'int64_t*'>, channel_data_size: bigint): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,TsEmgUpdatedCallback. No implementation or automatic native resource is supplied.
     * @param emg_data in: const TsEmgData.
     * @param node_index in: uint8_t.
     * @param number_of_timestamps out: uint64_t*. Native memory/address;bound and copy under the actual SDK lifetime. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_emg_get_number_of_node_timestamps(emg_data: TsEmgData, node_index: number, number_of_timestamps: TeslasuitNativePointer<'uint64_t*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,TsEmgUpdatedCallback. No implementation or automatic native resource is supplied.
     * @param emg_data in: const TsEmgData.
     * @param node_index in: uint8_t.
     * @param timestamps out: uint64_t*. Native memory/address;bound and copy under the actual SDK lifetime. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @param number_of_timestamps in: uint64_t. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_emg_get_node_timestamps(emg_data: TsEmgData, node_index: number, timestamps: TeslasuitNativePointer<'uint64_t*'>, number_of_timestamps: bigint): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param ts_callback in: TsPpgUpdatedCallback.
     * @param user_data in: void*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_ppg_set_update_callback(dev: TsDeviceHandle, ts_callback: TeslasuitNativePointer<'TsPpgUpdatedCallback'>, user_data: TeslasuitNativePointer<'void*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param ts_callback in: TsHrvUpdatedCallback.
     * @param user_data in: void*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_hrv_set_update_callback(dev: TsDeviceHandle, ts_callback: TeslasuitNativePointer<'TsHrvUpdatedCallback'>, user_data: TeslasuitNativePointer<'void*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,ts_ppg_set_update_callback. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_ppg_start_streaming(dev: TsDeviceHandle): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_ppg_stop_streaming(dev: TsDeviceHandle): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,TsPpgUpdatedCallback. No implementation or automatic native resource is supplied.
     * @param ppg_data in: const TsPpgData.
     * @param number_of_nodes out: uint8_t*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_ppg_get_number_of_nodes(ppg_data: TsPpgData, number_of_nodes: TeslasuitNativePointer<'uint8_t*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,TsPpgUpdatedCallback. No implementation or automatic native resource is supplied.
     * @param ppg_data in: const TsPpgData.
     * @param node_indexes out: uint8_t*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param number_of_indexes in: uint8_t.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_ppg_get_node_indexes(ppg_data: TsPpgData, node_indexes: TeslasuitNativePointer<'uint8_t*'>, number_of_indexes: number): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,TsPpgUpdatedCallback. No implementation or automatic native resource is supplied.
     * @param ppg_data in: const TsPpgData.
     * @param node_index in: uint8_t.
     * @param heart_rate out: uint32_t*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_ppg_get_heart_rate(ppg_data: TsPpgData, node_index: number, heart_rate: TeslasuitNativePointer<'uint32_t*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,TsPpgUpdatedCallback. No implementation or automatic native resource is supplied.
     * @param ppg_data in: const TsPpgData.
     * @param node_index in: uint8_t.
     * @param is_valid out: bool*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_ppg_is_heart_rate_valid(ppg_data: TsPpgData, node_index: number, is_valid: TeslasuitNativePointer<'bool*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,TsPpgUpdatedCallback. No implementation or automatic native resource is supplied.
     * @param ppg_data in: const TsPpgData.
     * @param node_index in: uint8_t.
     * @param timestamp out: uint64_t*. Native memory/address;bound and copy under the actual SDK lifetime. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_ppg_get_timestamp(ppg_data: TsPpgData, node_index: number, timestamp: TeslasuitNativePointer<'uint64_t*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,TsPpgUpdatedCallback. No implementation or automatic native resource is supplied.
     * @param hrv_data in: const TsHrvData.
     * @param hrv out: TsHrv*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_hrv_get_data(hrv_data: TsHrvData, hrv: TeslasuitNativePointer<'TsHrv*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param ts_callback in: TsRawPpgUpdatedCallback.
     * @param user_data in: void*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_ppg_raw_set_update_callback(dev: TsDeviceHandle, ts_callback: TeslasuitNativePointer<'TsRawPpgUpdatedCallback'>, user_data: TeslasuitNativePointer<'void*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:none listed. No implementation or automatic native resource is supplied.
     * @param dev unspecified: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_ppg_raw_start_streaming(dev: TsDeviceHandle): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:none listed. No implementation or automatic native resource is supplied.
     * @param dev unspecified: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_ppg_raw_stop_streaming(dev: TsDeviceHandle): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_ppg_calibrate(dev: TsDeviceHandle): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,TsRawPpgUpdatedCallback. No implementation or automatic native resource is supplied.
     * @param raw_ppg_data in: const TsRawPpgData.
     * @param number_of_nodes out: uint8_t*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_ppg_raw_get_number_of_nodes(raw_ppg_data: TsRawPpgData, number_of_nodes: TeslasuitNativePointer<'uint8_t*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,TsRawPpgUpdatedCallback. No implementation or automatic native resource is supplied.
     * @param raw_ppg_data in: const TsRawPpgData.
     * @param node_indexes out: uint8_t*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param number_of_indexes in: uint8_t.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_ppg_raw_get_node_indexes(raw_ppg_data: TsRawPpgData, node_indexes: TeslasuitNativePointer<'uint8_t*'>, number_of_indexes: number): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,TsRawPpgUpdatedCallback. No implementation or automatic native resource is supplied.
     * @param raw_ppg_data in: const TsRawPpgData.
     * @param node_index in: uint8_t.
     * @param size out: uint64_t*. Native memory/address;bound and copy under the actual SDK lifetime. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_ppg_raw_get_data_size(raw_ppg_data: TsRawPpgData, node_index: number, size: TeslasuitNativePointer<'uint64_t*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,TsRawPpgUpdatedCallback. No implementation or automatic native resource is supplied.
     * @param raw_ppg_data in: const TsRawPpgData.
     * @param node_index in: uint8_t.
     * @param infrared_data out: uint64_t*. Native memory/address;bound and copy under the actual SDK lifetime. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @param size in: uint64_t. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_ppg_raw_get_infrared_data(raw_ppg_data: TsRawPpgData, node_index: number, infrared_data: TeslasuitNativePointer<'uint64_t*'>, size: bigint): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,TsRawPpgUpdatedCallback. No implementation or automatic native resource is supplied.
     * @param raw_ppg_data in: const TsRawPpgData.
     * @param node_index in: uint8_t.
     * @param red_data out: uint64_t*. Native memory/address;bound and copy under the actual SDK lifetime. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @param size in: uint64_t. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_ppg_raw_get_red_data(raw_ppg_data: TsRawPpgData, node_index: number, red_data: TeslasuitNativePointer<'uint64_t*'>, size: bigint): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,TsRawPpgUpdatedCallback. No implementation or automatic native resource is supplied.
     * @param raw_ppg_data in: const TsRawPpgData.
     * @param node_index in: uint8_t.
     * @param blue_data out: uint64_t*. Native memory/address;bound and copy under the actual SDK lifetime. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @param size in: uint64_t. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_ppg_raw_get_blue_data(raw_ppg_data: TsRawPpgData, node_index: number, blue_data: TeslasuitNativePointer<'uint64_t*'>, size: bigint): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,TsRawPpgUpdatedCallback. No implementation or automatic native resource is supplied.
     * @param raw_ppg_data in: const TsRawPpgData.
     * @param node_index in: uint8_t.
     * @param green_data out: uint64_t*. Native memory/address;bound and copy under the actual SDK lifetime. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @param size in: uint64_t. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_ppg_raw_get_green_data(raw_ppg_data: TsRawPpgData, node_index: number, green_data: TeslasuitNativePointer<'uint64_t*'>, size: bigint): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,TsPpgUpdatedCallback. No implementation or automatic native resource is supplied.
     * @param raw_ppg_data in: const TsRawPpgData.
     * @param node_index in: uint8_t.
     * @param timestamp out: uint64_t*. Native memory/address;bound and copy under the actual SDK lifetime. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_ppg_raw_get_timestamp(raw_ppg_data: TsRawPpgData, node_index: number, timestamp: TeslasuitNativePointer<'uint64_t*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param ts_callback in: TsBiaUpdatedCallback.
     * @param user_data in: void*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_bia_set_update_callback(dev: TsDeviceHandle, ts_callback: TeslasuitNativePointer<'TsBiaUpdatedCallback'>, user_data: TeslasuitNativePointer<'void*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param config in: const TsBiaConfig*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_bia_set_streaming_config(dev: TsDeviceHandle, config: TeslasuitNativePointer<'TsBiaConfig*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,ts_bia_set_update_callback. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_bia_start_streaming(dev: TsDeviceHandle): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_bia_stop_streaming(dev: TsDeviceHandle): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,TsBiaUpdatedCallback. No implementation or automatic native resource is supplied.
     * @param bia_data in: const TsBiaData.
     * @param number_of_channels out: uint64_t*. Native memory/address;bound and copy under the actual SDK lifetime. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_bia_get_number_of_channels(bia_data: TsBiaData, number_of_channels: TeslasuitNativePointer<'uint64_t*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,TsBiaUpdatedCallback. No implementation or automatic native resource is supplied.
     * @param bia_data in: const TsBiaData.
     * @param channel_indexes out: uint32_t*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param size in: uint64_t. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_bia_get_channels_indexes(bia_data: TsBiaData, channel_indexes: TeslasuitNativePointer<'uint32_t*'>, size: bigint): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,TsBiaUpdatedCallback. No implementation or automatic native resource is supplied.
     * @param bia_data in: const TsBiaData.
     * @param channel_index in: uint32_t.
     * @param number_of_frequencies out: uint64_t*. Native memory/address;bound and copy under the actual SDK lifetime. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_bia_get_channel_number_of_frequencies(bia_data: TsBiaData, channel_index: number, number_of_frequencies: TeslasuitNativePointer<'uint64_t*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,TsBiaUpdatedCallback. No implementation or automatic native resource is supplied.
     * @param bia_data in: const TsBiaData.
     * @param channel_index in: uint32_t.
     * @param frequencies out: uint32_t*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param size in: uint64_t. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_bia_get_channel_frequencies(bia_data: TsBiaData, channel_index: number, frequencies: TeslasuitNativePointer<'uint32_t*'>, size: bigint): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,TsBiaUpdatedCallback. No implementation or automatic native resource is supplied.
     * @param bia_data in: const TsBiaData.
     * @param channel_index in: uint32_t.
     * @param frequency_value in: uint32_t.
     * @param complex_value out: TsComplex*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_bia_get_channel_frequency_complex_value(bia_data: TsBiaData, channel_index: number, frequency_value: number, complex_value: TeslasuitNativePointer<'TsComplex*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param ts_callback in: TsCurrentFeedbackUpdatedCallback.
     * @param user_data in: void*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_current_feedback_set_update_callback(dev: TsDeviceHandle, ts_callback: TeslasuitNativePointer<'TsCurrentFeedbackUpdatedCallback'>, user_data: TeslasuitNativePointer<'void*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,ts_current_feedback_set_update_callback. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_current_feedback_start_streaming(dev: TsDeviceHandle): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_current_feedback_stop_streaming(dev: TsDeviceHandle): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. No implementation or automatic native resource is supplied.
     * @param data in: TsCurrentFeedbackData.
     * @param number_of_nodes out: uint64_t*. Native memory/address;bound and copy under the actual SDK lifetime. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_current_feedback_get_number_of_nodes(data: TsCurrentFeedbackData, number_of_nodes: TeslasuitNativePointer<'uint64_t*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. No implementation or automatic native resource is supplied.
     * @param data in: TsCurrentFeedbackData.
     * @param nodes_indexes out: uint8_t*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param number_of_nodes in: uint64_t. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_current_feedback_get_nodes_indexes(data: TsCurrentFeedbackData, nodes_indexes: TeslasuitNativePointer<'uint8_t*'>, number_of_nodes: bigint): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. No implementation or automatic native resource is supplied.
     * @param data in: TsCurrentFeedbackData.
     * @param node_index in: uint8_t.
     * @param number_of_channels out: uint64_t*. Native memory/address;bound and copy under the actual SDK lifetime. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_current_feedback_get_number_of_node_channels(data: TsCurrentFeedbackData, node_index: number, number_of_channels: TeslasuitNativePointer<'uint64_t*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. No implementation or automatic native resource is supplied.
     * @param data in: TsCurrentFeedbackData.
     * @param node_index in: uint8_t.
     * @param channels_indexes out: uint32_t*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param number_of_channels in: uint64_t. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_current_feedback_get_channels_indexes(data: TsCurrentFeedbackData, node_index: number, channels_indexes: TeslasuitNativePointer<'uint32_t*'>, number_of_channels: bigint): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. No implementation or automatic native resource is supplied.
     * @param data in: TsCurrentFeedbackData.
     * @param node_index in: uint8_t.
     * @param channel_index in: uint32_t.
     * @param channel_value out: uint32_t*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-biometry-api
     */
    ts_current_feedback_get_channel_value(data: TsCurrentFeedbackData, node_index: number, channel_index: number, channel_value: TeslasuitNativePointer<'uint32_t*'>): TsStatusCode;
    /** Source: TsVersion. Preconditions:none listed. No implementation or automatic native resource is supplied.
     * @see https://documentation.teslasuit.io/docs/apis/c/core/ts-core-api
     */
    ts_get_version(): TsVersion;
    /** Source: TsStatusCode. Preconditions:none listed. No implementation or automatic native resource is supplied.
     * @see https://documentation.teslasuit.io/docs/apis/c/core/ts-core-api
     */
    ts_initialize(): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:none listed. No implementation or automatic native resource is supplied.
     * @param data_directory in: const char*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/core/ts-core-api
     */
    ts_initialize_with_path(data_directory: TeslasuitNativePointer<'char*'>): TsStatusCode;
    /** Source: void. Preconditions:ts_initialize or ts_initialize_with_path. No implementation or automatic native resource is supplied.
     * @see https://documentation.teslasuit.io/docs/apis/c/core/ts-core-api
     */
    ts_uninitialize(): void;
    /** Source: const char*. Preconditions:none listed. No implementation or automatic native resource is supplied.
     * @param status_code unspecified: TsStatusCode.
     * @see https://documentation.teslasuit.io/docs/apis/c/core/ts-core-api
     */
    ts_get_status_code_message(status_code: TsStatusCode): TeslasuitNativePointer<'char*'>;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. No implementation or automatic native resource is supplied.
     * @param list out: TsDevice*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param list_size inout: uint32_t*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/core/ts-device-api
     */
    ts_get_device_list(list: TeslasuitNativePointer<'TsDevice*'>, list_size: TeslasuitNativePointer<'uint32_t*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize. No implementation or automatic native resource is supplied.
     * @param policy in: TsDeviceEventPolicy.
     * @param callback in: TsDeviceEventCallback.
     * @param user_data in: void*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/core/ts-device-api
     */
    ts_set_device_event_callback(policy: TsDeviceEventPolicy, callback: TeslasuitNativePointer<'TsDeviceEventCallback'>, user_data: TeslasuitNativePointer<'void*'>): TsStatusCode;
    /** Source: TsDeviceHandle*. Preconditions:ts_initialize or ts_initialize_with_path,ts_get_device_list. No implementation or automatic native resource is supplied.
     * @param device in: const TsDevice*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/core/ts-device-api
     */
    ts_device_open(device: TeslasuitNativePointer<'TsDevice*'>): TsDeviceHandle;
    /** Source: void. Preconditions:ts_initialize or ts_initialize_with_path,ts_device_open. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/core/ts-device-api
     */
    ts_device_close(dev: TsDeviceHandle): void;
    /** Source: const TsDevice*. Preconditions:ts_initialize,ts_device_open. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/core/ts-device-api
     */
    ts_device_get_id(dev: TsDeviceHandle): TeslasuitNativePointer<'TsDevice*'>;
    /** Source: const char*. Preconditions:ts_initialize or ts_initialize_with_path,ts_device_open. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/core/ts-device-api
     */
    ts_device_get_name(dev: TsDeviceHandle): TeslasuitNativePointer<'char*'>;
    /** Source: const char*. Preconditions:ts_initialize or ts_initialize_with_path,ts_device_open. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/core/ts-device-api
     */
    ts_device_get_serial(dev: TsDeviceHandle): TeslasuitNativePointer<'char*'>;
    /** Source: TsProductType. Preconditions:ts_initialize or ts_initialize_with_path,ts_device_open. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/core/ts-device-api
     */
    ts_device_get_product_type(dev: TsDeviceHandle): TsProductType;
    /** Source: TsDeviceSide. Preconditions:ts_initialize or ts_initialize_with_path,ts_device_open. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/core/ts-device-api
     */
    ts_device_get_device_side(dev: TsDeviceHandle): TsDeviceSide;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. Output/control access needs independently established targeting,calibration,finite policy and native ownership. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param configs in: const TsForceFeedbackConfig*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param size in: uint64_t. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-force-feedback-api
     */
    ts_force_feedback_enable(dev: TsDeviceHandle, configs: TeslasuitNativePointer<'TsForceFeedbackConfig*'>, size: bigint): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,ts_force_feedback_enable. Output/control access needs independently established targeting,calibration,finite policy and native ownership. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param bones in: const TsBoneIndex*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param size in: uint64_t. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-force-feedback-api
     */
    ts_force_feedback_disable(dev: TsDeviceHandle, bones: TeslasuitNativePointer<'TsBoneIndex*'>, size: bigint): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. Output/control access needs independently established targeting,calibration,finite policy and native ownership. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param callback in: TsForceFeedbackPositionUpdatedCallback.
     * @param user_data in: void*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-force-feedback-api
     */
    ts_force_feedback_set_position_update_callback(dev: TsDeviceHandle, callback: TeslasuitNativePointer<'TsForceFeedbackPositionUpdatedCallback'>, user_data: TeslasuitNativePointer<'void*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. Output/control access needs independently established targeting,calibration,finite policy and native ownership. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-force-feedback-api
     */
    ts_force_feedback_start_position_streaming(dev: TsDeviceHandle): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. Output/control access needs independently established targeting,calibration,finite policy and native ownership. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-force-feedback-api
     */
    ts_force_feedback_stop_position_streaming(dev: TsDeviceHandle): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,ts_force_feedback_start_position_streaming. Output/control access needs independently established targeting,calibration,finite policy and native ownership. No implementation or automatic native resource is supplied.
     * @param container in: TsForceFeedbackPositionContainer.
     * @param index in: TsBoneIndex.
     * @param angle out: float*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-force-feedback-api
     */
    ts_force_feedback_get_flexion_angle(container: TsForceFeedbackPositionContainer, index: TsBoneIndex, angle: TeslasuitNativePointer<'float*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,ts_force_feedback_start_position_streaming. Output/control access needs independently established targeting,calibration,finite policy and native ownership. No implementation or automatic native resource is supplied.
     * @param container in: TsForceFeedbackPositionContainer.
     * @param index in: TsBoneIndex.
     * @param angle out: float*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-force-feedback-api
     */
    ts_force_feedback_get_abduction_angle(container: TsForceFeedbackPositionContainer, index: TsBoneIndex, angle: TeslasuitNativePointer<'float*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. Output/control access needs independently established targeting,calibration,finite policy and native ownership. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param is_running out: bool*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api
     */
    ts_haptic_is_player_running(dev: TsDeviceHandle, is_running: TeslasuitNativePointer<'bool*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. Output/control access needs independently established targeting,calibration,finite policy and native ownership. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api
     */
    ts_haptic_stop_player(dev: TsDeviceHandle): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. Output/control access needs independently established targeting,calibration,finite policy and native ownership. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param is_paused out: bool*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api
     */
    ts_haptic_get_player_paused(dev: TsDeviceHandle, is_paused: TeslasuitNativePointer<'bool*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. Output/control access needs independently established targeting,calibration,finite policy and native ownership. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param is_paused in: bool.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api
     */
    ts_haptic_set_player_paused(dev: TsDeviceHandle, is_paused: boolean): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. Output/control access needs independently established targeting,calibration,finite policy and native ownership. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param is_muted out: bool*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api
     */
    ts_haptic_get_player_muted(dev: TsDeviceHandle, is_muted: TeslasuitNativePointer<'bool*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. Output/control access needs independently established targeting,calibration,finite policy and native ownership. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param is_muted in: bool.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api
     */
    ts_haptic_set_player_muted(dev: TsDeviceHandle, is_muted: boolean): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. Output/control access needs independently established targeting,calibration,finite policy and native ownership. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param time out: uint64_t*. Native memory/address;bound and copy under the actual SDK lifetime. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api
     */
    ts_haptic_get_player_time(dev: TsDeviceHandle, time: TeslasuitNativePointer<'uint64_t*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. Output/control access needs independently established targeting,calibration,finite policy and native ownership. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param number_of_multipliers out: uint64_t*. Native memory/address;bound and copy under the actual SDK lifetime. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api
     */
    ts_haptic_get_number_of_master_multipliers(dev: TsDeviceHandle, number_of_multipliers: TeslasuitNativePointer<'uint64_t*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,ts_haptic_get_number_of_master_multipliers. Output/control access needs independently established targeting,calibration,finite policy and native ownership. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param multipliers out: TsHapticParamMultiplier*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param number_of_multipliers in: uint64_t. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api
     */
    ts_haptic_get_master_multipliers(dev: TsDeviceHandle, multipliers: TeslasuitNativePointer<'TsHapticParamMultiplier*'>, number_of_multipliers: bigint): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. Output/control access needs independently established targeting,calibration,finite policy and native ownership. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param multipliers in: const TsHapticParamMultiplier*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param number_of_multipliers in: uint64_t. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api
     */
    ts_haptic_set_master_multipliers(dev: TsDeviceHandle, multipliers: TeslasuitNativePointer<'TsHapticParamMultiplier*'>, number_of_multipliers: bigint): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. Output/control access needs independently established targeting,calibration,finite policy and native ownership. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param haptic_asset in: TsAsset*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param is_looped in: bool.
     * @param playable_id out: uint64_t*. Native memory/address;bound and copy under the actual SDK lifetime. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api
     */
    ts_haptic_create_playable_from_asset(dev: TsDeviceHandle, haptic_asset: TsAsset, is_looped: boolean, playable_id: TeslasuitNativePointer<'uint64_t*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. Output/control access needs independently established targeting,calibration,finite policy and native ownership. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param playable_id in: uint64_t. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @param is_exists out: bool*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api
     */
    ts_haptic_is_playable_exists(dev: TsDeviceHandle, playable_id: bigint, is_exists: TeslasuitNativePointer<'bool*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. Output/control access needs independently established targeting,calibration,finite policy and native ownership. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param playable_id in: uint64_t. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api
     */
    ts_haptic_play_playable(dev: TsDeviceHandle, playable_id: bigint): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. Output/control access needs independently established targeting,calibration,finite policy and native ownership. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param params in: TsHapticParam*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param size in: uint64_t. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @param channels in: const TsMapping2dBoneContent*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param number_of_channels in: uint64_t. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @param duration in: uint64_t. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api
     */
    ts_haptic_play_touch(dev: TsDeviceHandle, params: TeslasuitNativePointer<'TsHapticParam*'>, size: bigint, channels: TeslasuitNativePointer<'TsMapping2dBoneContent*'>, number_of_channels: bigint, duration: bigint): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. Output/control access needs independently established targeting,calibration,finite policy and native ownership. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param params in: TsHapticParam*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param params_size in: uint64_t. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @param channels in: const TsMapping2dBoneContent*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param number_of_channels in: uint64_t. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @param duration in: uint64_t. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @param playable_id out: uint64_t*. Native memory/address;bound and copy under the actual SDK lifetime. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api
     */
    ts_haptic_create_touch(dev: TsDeviceHandle, params: TeslasuitNativePointer<'TsHapticParam*'>, params_size: bigint, channels: TeslasuitNativePointer<'TsMapping2dBoneContent*'>, number_of_channels: bigint, duration: bigint, playable_id: TeslasuitNativePointer<'uint64_t*'>): TsStatusCode;
    /** Source: TsAsset*. Preconditions:ts_initialize or ts_initialize_with_path. Output/control access needs independently established targeting,calibration,finite policy and native ownership. No implementation or automatic native resource is supplied.
     * @param touch_sequence in: TsAsset*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param effect in: TsAsset*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api
     */
    ts_haptic_create_material_asset(touch_sequence: TsAsset, effect: TsAsset): TsAsset;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. Output/control access needs independently established targeting,calibration,finite policy and native ownership. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param playable_id in: uint64_t. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @param is_playing out: bool*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api
     */
    ts_haptic_is_playable_playing(dev: TsDeviceHandle, playable_id: bigint, is_playing: TeslasuitNativePointer<'bool*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. Output/control access needs independently established targeting,calibration,finite policy and native ownership. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param playable_id in: uint64_t. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api
     */
    ts_haptic_stop_playable(dev: TsDeviceHandle, playable_id: bigint): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. Output/control access needs independently established targeting,calibration,finite policy and native ownership. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param playable_id in: uint64_t. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api
     */
    ts_haptic_remove_playable(dev: TsDeviceHandle, playable_id: bigint): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. Output/control access needs independently established targeting,calibration,finite policy and native ownership. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param playable_id in: uint64_t. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @param is_paused out: bool*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api
     */
    ts_haptic_get_playable_paused(dev: TsDeviceHandle, playable_id: bigint, is_paused: TeslasuitNativePointer<'bool*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. Output/control access needs independently established targeting,calibration,finite policy and native ownership. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param playable_id in: uint64_t. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @param is_paused in: bool.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api
     */
    ts_haptic_set_playable_paused(dev: TsDeviceHandle, playable_id: bigint, is_paused: boolean): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. Output/control access needs independently established targeting,calibration,finite policy and native ownership. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param playable_id in: uint64_t. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @param is_muted out: bool*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api
     */
    ts_haptic_get_playable_muted(dev: TsDeviceHandle, playable_id: bigint, is_muted: TeslasuitNativePointer<'bool*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. Output/control access needs independently established targeting,calibration,finite policy and native ownership. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param playable_id in: uint64_t. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @param is_muted in: bool.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api
     */
    ts_haptic_set_playable_muted(dev: TsDeviceHandle, playable_id: bigint, is_muted: boolean): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. Output/control access needs independently established targeting,calibration,finite policy and native ownership. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param playable_id in: uint64_t. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @param is_looped out: bool*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api
     */
    ts_haptic_get_playable_looped(dev: TsDeviceHandle, playable_id: bigint, is_looped: TeslasuitNativePointer<'bool*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. Output/control access needs independently established targeting,calibration,finite policy and native ownership. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param playable_id in: uint64_t. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @param is_looped in: bool.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api
     */
    ts_haptic_set_playable_looped(dev: TsDeviceHandle, playable_id: bigint, is_looped: boolean): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. Output/control access needs independently established targeting,calibration,finite policy and native ownership. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param playable_id in: uint64_t. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @param number_of_multipliers out: uint64_t*. Native memory/address;bound and copy under the actual SDK lifetime. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api
     */
    ts_haptic_get_number_of_playable_multipliers(dev: TsDeviceHandle, playable_id: bigint, number_of_multipliers: TeslasuitNativePointer<'uint64_t*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,ts_haptic_get_number_of_playable_multipliers. Output/control access needs independently established targeting,calibration,finite policy and native ownership. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param playable_id in: uint64_t. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @param multipliers out: TsHapticParamMultiplier*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param number_of_multipliers in: uint64_t. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api
     */
    ts_haptic_get_playable_multipliers(dev: TsDeviceHandle, playable_id: bigint, multipliers: TeslasuitNativePointer<'TsHapticParamMultiplier*'>, number_of_multipliers: bigint): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. Output/control access needs independently established targeting,calibration,finite policy and native ownership. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param playable_id in: uint64_t. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @param multipliers in: const TsHapticParamMultiplier*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param number_of_multipliers in: uint64_t. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api
     */
    ts_haptic_set_playable_multipliers(dev: TsDeviceHandle, playable_id: bigint, multipliers: TeslasuitNativePointer<'TsHapticParamMultiplier*'>, number_of_multipliers: bigint): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. Output/control access needs independently established targeting,calibration,finite policy and native ownership. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param playable_id in: uint64_t. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @param local_time out: uint64_t*. Native memory/address;bound and copy under the actual SDK lifetime. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api
     */
    ts_haptic_get_playable_local_time(dev: TsDeviceHandle, playable_id: bigint, local_time: TeslasuitNativePointer<'uint64_t*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. Output/control access needs independently established targeting,calibration,finite policy and native ownership. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param playable_id in: uint64_t. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @param local_time in: uint64_t. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api
     */
    ts_haptic_set_playable_local_time(dev: TsDeviceHandle, playable_id: bigint, local_time: bigint): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. Output/control access needs independently established targeting,calibration,finite policy and native ownership. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param playable_id in: uint64_t. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @param duration out: uint64_t*. Native memory/address;bound and copy under the actual SDK lifetime. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api
     */
    ts_haptic_get_playable_duration(dev: TsDeviceHandle, playable_id: bigint, duration: TeslasuitNativePointer<'uint64_t*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. Output/control access needs independently established targeting,calibration,finite policy and native ownership. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api
     */
    ts_haptic_clear_all_playables(dev: TsDeviceHandle): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. Output/control access needs independently established targeting,calibration,finite policy and native ownership. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param channel in: const TsMapping2dBoneContent.
     * @param playable_id in: uint64_t. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api
     */
    ts_haptic_add_channel_to_dynamic_playable(dev: TsDeviceHandle, channel: TsMapping2dBoneContent, playable_id: bigint): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. Output/control access needs independently established targeting,calibration,finite policy and native ownership. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param channel in: const TsMapping2dBoneContent.
     * @param playable_id in: uint64_t. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api
     */
    ts_haptic_remove_channel_from_dynamic_playable(dev: TsDeviceHandle, channel: TsMapping2dBoneContent, playable_id: bigint): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. Output/control access needs independently established targeting,calibration,finite policy and native ownership. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param channel in: const TsMapping2dBoneContent.
     * @param impact in: float.
     * @param playable_id in: uint64_t. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api
     */
    ts_haptic_set_material_channel_impact(dev: TsDeviceHandle, channel: TsMapping2dBoneContent, impact: number, playable_id: bigint): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. Output/control access needs independently established targeting,calibration,finite policy and native ownership. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param value in: float.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api
     */
    ts_haptic_set_global_power(dev: TsDeviceHandle, value: number): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. Output/control access needs independently established targeting,calibration,finite policy and native ownership. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param value out: float*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api
     */
    ts_haptic_get_global_power(dev: TsDeviceHandle, value: TeslasuitNativePointer<'float*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. Output/control access needs independently established targeting,calibration,finite policy and native ownership. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param callback in: void(*)(). Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-haptic-api
     */
    ts_haptic_set_multiplier_change_callback(dev: TsDeviceHandle, callback: TeslasuitNativePointer<'void(*)()'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param mapping out: TsMapping2d*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/core/ts-mapping-api
     */
    ts_mapping2d_get_by_device(dev: TsDeviceHandle, mapping: TeslasuitNativePointer<'TsMapping2d*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. No implementation or automatic native resource is supplied.
     * @param version in: TsMapping2dVersion.
     * @param mapping out: TsMapping2d*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/core/ts-mapping-api
     */
    ts_mapping2d_get_by_version(version: TsMapping2dVersion, mapping: TeslasuitNativePointer<'TsMapping2d*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. No implementation or automatic native resource is supplied.
     * @param mapping in: const TsMapping2d.
     * @param number_of_layouts out: uint64_t*. Native memory/address;bound and copy under the actual SDK lifetime. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/core/ts-mapping-api
     */
    ts_mapping2d_get_number_of_layouts(mapping: TsMapping2d, number_of_layouts: TeslasuitNativePointer<'uint64_t*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. No implementation or automatic native resource is supplied.
     * @param mapping in: const TsMapping2d.
     * @param layouts out: TsLayout2d*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param number_of_layouts in: uint64_t. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/core/ts-mapping-api
     */
    ts_mapping2d_get_layouts(mapping: TsMapping2d, layouts: TeslasuitNativePointer<'TsLayout2d*'>, number_of_layouts: bigint): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. No implementation or automatic native resource is supplied.
     * @param layout in: TsLayout2d.
     * @param layout_index out: uint8_t*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/core/ts-mapping-api
     */
    ts_mapping2d_layout_get_index(layout: TsLayout2d, layout_index: TeslasuitNativePointer<'uint8_t*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. No implementation or automatic native resource is supplied.
     * @param layout in: const TsLayout2d.
     * @param layout_type out: TsLayout2dType*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/core/ts-mapping-api
     */
    ts_mapping2d_layout_get_type(layout: TsLayout2d, layout_type: TeslasuitNativePointer<'TsLayout2dType*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,ts_mapping2d_get_layouts. No implementation or automatic native resource is supplied.
     * @param layout in: const TsLayout2d.
     * @param element_type out: TsLayout2dElementType*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/core/ts-mapping-api
     */
    ts_mapping2d_layout_get_element_type(layout: TsLayout2d, element_type: TeslasuitNativePointer<'TsLayout2dElementType*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,ts_mapping2d_get_layouts. No implementation or automatic native resource is supplied.
     * @param layout in: const TsLayout2d.
     * @param number_of_bones out: uint64_t*. Native memory/address;bound and copy under the actual SDK lifetime. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/core/ts-mapping-api
     */
    ts_mapping2d_layout_get_number_of_bones(layout: TsLayout2d, number_of_bones: TeslasuitNativePointer<'uint64_t*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. No implementation or automatic native resource is supplied.
     * @param layout in: const TsLayout2d.
     * @param bones out: TsMapping2dBone*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param number_of_bones in: uint64_t. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/core/ts-mapping-api
     */
    ts_mapping2d_layout_get_bones(layout: TsLayout2d, bones: TeslasuitNativePointer<'TsMapping2dBone*'>, number_of_bones: bigint): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,ts_mapping2d_layout_get_bones. No implementation or automatic native resource is supplied.
     * @param bone in: const TsMapping2dBone.
     * @param bone_index out: TsBoneIndex*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/core/ts-mapping-api
     */
    ts_mapping2d_bone_get_index(bone: TsMapping2dBone, bone_index: TeslasuitNativePointer<'TsBoneIndex*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,ts_mapping2d_layout_get_bones. No implementation or automatic native resource is supplied.
     * @param bone in: const TsMapping2dBone.
     * @param bone_side out: TsBone2dSide*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/core/ts-mapping-api
     */
    ts_mapping2d_bone_get_side(bone: TsMapping2dBone, bone_side: TeslasuitNativePointer<'TsBone2dSide*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,ts_mapping2d_layout_get_bones. No implementation or automatic native resource is supplied.
     * @param bone in: const TsMapping2dBone.
     * @param number_of_contents out: uint64_t*. Native memory/address;bound and copy under the actual SDK lifetime. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/core/ts-mapping-api
     */
    ts_mapping2d_bone_get_number_of_contents(bone: TsMapping2dBone, number_of_contents: TeslasuitNativePointer<'uint64_t*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,ts_mapping2d_bone_get_number_of_contents. No implementation or automatic native resource is supplied.
     * @param bone in: const TsMapping2dBone.
     * @param bone_contents out: TsMapping2dBoneContent*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param number_of_bone_contents in: uint64_t. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/core/ts-mapping-api
     */
    ts_mapping2d_bone_get_contents(bone: TsMapping2dBone, bone_contents: TeslasuitNativePointer<'TsMapping2dBoneContent*'>, number_of_bone_contents: bigint): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,ts_mapping2d_bone_get_contents. No implementation or automatic native resource is supplied.
     * @param bone_content in: const TsMapping2dBoneContent.
     * @param number_of_points out: uint64_t*. Native memory/address;bound and copy under the actual SDK lifetime. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/core/ts-mapping-api
     */
    ts_mapping2d_bone_content_get_number_of_points(bone_content: TsMapping2dBoneContent, number_of_points: TeslasuitNativePointer<'uint64_t*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,ts_mapping2d_bone_content_get_number_of_points. No implementation or automatic native resource is supplied.
     * @param bone_content in: const TsMapping2dBoneContent.
     * @param points out: TsVec2f*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param number_of_points in: uint64_t. Exact64-bit scalar values use bigint;never round through a JavaScript number.
     * @see https://documentation.teslasuit.io/docs/apis/c/core/ts-mapping-api
     */
    ts_mapping2d_bone_content_get_points(bone_content: TsMapping2dBoneContent, points: TeslasuitNativePointer<'TsVec2f*'>, number_of_points: bigint): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param callback in: TsMocapSkeletonCallback.
     * @param user_data in: void*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-mocap-api
     */
    ts_mocap_set_skeleton_update_callback(dev: TsDeviceHandle, callback: TeslasuitNativePointer<'TsMocapSkeletonCallback'>, user_data: TeslasuitNativePointer<'void*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param callback in: TsMocapSensorSkeletonCallback.
     * @param user_data in: void*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-mocap-api
     */
    ts_mocap_set_sensor_skeleton_update_callback(dev: TsDeviceHandle, callback: TeslasuitNativePointer<'TsMocapSensorSkeletonCallback'>, user_data: TeslasuitNativePointer<'void*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-mocap-api
     */
    ts_mocap_start_streaming(dev: TsDeviceHandle): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,ts_mocap_start_streaming. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-mocap-api
     */
    ts_mocap_stop_streaming(dev: TsDeviceHandle): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,ts_mocap_start_streaming. No implementation or automatic native resource is supplied.
     * @param dev in: TsDeviceHandle*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-mocap-api
     */
    ts_mocap_skeleton_calibrate(dev: TsDeviceHandle): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,ts_mocap_start_streaming. No implementation or automatic native resource is supplied.
     * @param skeleton in: const TsMocapSkeleton.
     * @param index in: TsBoneIndex.
     * @param bone out: TsMocapBone*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-mocap-api
     */
    ts_mocap_skeleton_get_bone(skeleton: TsMocapSkeleton, index: TsBoneIndex, bone: TeslasuitNativePointer<'TsMocapBone*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,ts_mocap_start_streaming. No implementation or automatic native resource is supplied.
     * @param skeleton in: const TsMocapSensorSkeleton.
     * @param index in: TsBoneIndex.
     * @param bone out: TsMocapSensor*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-mocap-api
     */
    ts_mocap_sensor_skeleton_get_bone(skeleton: TsMocapSensorSkeleton, index: TsBoneIndex, bone: TeslasuitNativePointer<'TsMocapSensor*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,ts_mocap_start_streaming. No implementation or automatic native resource is supplied.
     * @param skeleton in: const TsMocapSkeleton.
     * @param index in: TsBiomechanicalIndex.
     * @param angle out: float*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-mocap-api
     */
    ts_mocap_skeleton_get_biomechanical_angle(skeleton: TsMocapSkeleton, index: TsBiomechanicalIndex, angle: TeslasuitNativePointer<'float*'>): TsStatusCode;
    /** Source: TsStatusCode. Preconditions:ts_initialize or ts_initialize_with_path,ts_mocap_start_streaming. No implementation or automatic native resource is supplied.
     * @param skeleton in: const TsMocapSkeleton.
     * @param left_foot out: int*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @param right_foot out: int*. Native memory/address;bound and copy under the actual SDK lifetime.
     * @see https://documentation.teslasuit.io/docs/apis/c/subsystems/ts-mocap-api
     */
    ts_mocap_skeleton_get_foot_contacts(skeleton: TsMocapSkeleton, left_foot: TeslasuitNativePointer<'int*'>, right_foot: TeslasuitNativePointer<'int*'>): TsStatusCode;
}
export {};
