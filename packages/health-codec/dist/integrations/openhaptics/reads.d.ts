import type { OpenHapticsProfile } from './native-catalog.js';
/** Reviewed HDAPI3.4/3.5 parameter table facts. A symbol in the ABI inventory does
 * not imply its buffer length/type is known. This table is the selected decoder set.
 */
export declare const openHapticsReads: {
    readonly HD_CURRENT_BUTTONS: {
        readonly kind: 'int32';
        readonly accessors: readonly ['hdGetIntegerv'];
        readonly lengths: readonly [1];
        readonly phase: "current";
        readonly reportedUnit: null;
        readonly note: string;
    };
    readonly HD_CURRENT_SAFETY_SWITCH: {
        readonly kind: 'boolean-byte';
        readonly accessors: readonly ['hdGetBooleanv'];
        readonly lengths: readonly [1];
        readonly phase: "current";
        readonly reportedUnit: null;
        readonly note: 'Native unsigned-char value;not coerced into a JS boolean.';
    };
    readonly HD_CURRENT_INKWELL_SWITCH: {
        readonly kind: 'boolean-byte';
        readonly accessors: readonly ['hdGetBooleanv'];
        readonly lengths: readonly [1];
        readonly phase: "current";
        readonly reportedUnit: null;
        readonly note: 'Native unsigned-char value;not coerced into a JS boolean.';
    };
    readonly HD_CURRENT_ENCODER_VALUES: {
        readonly kind: 'long';
        readonly accessors: readonly ['hdGetLongv'];
        readonly lengths: readonly [6];
        readonly phase: "current";
        readonly reportedUnit: null;
        readonly note: string;
    };
    readonly HD_CURRENT_POSITION: {
        readonly kind: 'real';
        readonly accessors: readonly ['hdGetDoublev', 'hdGetFloatv'];
        readonly lengths: readonly [3];
        readonly phase: "current";
        readonly reportedUnit: string | null;
        readonly note: string;
    };
    readonly HD_CURRENT_VELOCITY: {
        readonly kind: 'real';
        readonly accessors: readonly ['hdGetDoublev', 'hdGetFloatv'];
        readonly lengths: readonly [3];
        readonly phase: "current";
        readonly reportedUnit: string | null;
        readonly note: string;
    };
    readonly HD_CURRENT_TRANSFORM: {
        readonly kind: 'real';
        readonly accessors: readonly ['hdGetDoublev', 'hdGetFloatv'];
        readonly lengths: readonly [16];
        readonly phase: "current";
        readonly reportedUnit: string | null;
        readonly note: string;
        readonly reportedLayout: 'column-major';
    };
    readonly HD_CURRENT_ANGULAR_VELOCITY: {
        readonly kind: 'real';
        readonly accessors: readonly ['hdGetDoublev', 'hdGetFloatv'];
        readonly lengths: readonly [3];
        readonly phase: "current";
        readonly reportedUnit: string | null;
        readonly note: string;
    };
    readonly HD_CURRENT_JOINT_ANGLES: {
        readonly kind: 'real';
        readonly accessors: readonly ['hdGetDoublev', 'hdGetFloatv'];
        readonly lengths: readonly [3];
        readonly phase: "current";
        readonly reportedUnit: string | null;
        readonly note: string;
    };
    readonly HD_CURRENT_GIMBAL_ANGLES: {
        readonly kind: 'real';
        readonly accessors: readonly ['hdGetDoublev', 'hdGetFloatv'];
        readonly lengths: readonly [3];
        readonly phase: "current";
        readonly reportedUnit: string | null;
        readonly note: string;
    };
    readonly HD_USER_STATUS_LIGHT: {
        readonly kind: 'int32';
        readonly accessors: readonly ['hdGetIntegerv'];
        readonly lengths: readonly [1];
        readonly phase: "descriptor";
        readonly reportedUnit: null;
        readonly note: string;
    };
    readonly HD_CURRENT_PINCH_VALUE: {
        readonly kind: 'real';
        readonly accessors: readonly ['hdGetDoublev', 'hdGetFloatv'];
        readonly lengths: readonly [1];
        readonly phase: "current";
        readonly reportedUnit: string | null;
        readonly note: string;
        readonly profiles: readonly ['windows-3.5.0-x64'];
    };
    readonly HD_LAST_PINCH_VALUE: {
        readonly kind: 'real';
        readonly accessors: readonly ['hdGetDoublev', 'hdGetFloatv'];
        readonly lengths: readonly [1];
        readonly phase: "last";
        readonly reportedUnit: string | null;
        readonly note: string;
        readonly profiles: readonly ['windows-3.5.0-x64'];
    };
    readonly HD_CURRENT_FORCE: {
        readonly kind: 'real';
        readonly accessors: readonly ['hdGetDoublev', 'hdGetFloatv'];
        readonly lengths: readonly [3];
        readonly phase: "current";
        readonly reportedUnit: string | null;
        readonly note: string;
    };
    readonly HD_CURRENT_TORQUE: {
        readonly kind: 'real';
        readonly accessors: readonly ['hdGetDoublev', 'hdGetFloatv'];
        readonly lengths: readonly [3];
        readonly phase: "current";
        readonly reportedUnit: string | null;
        readonly note: string;
    };
    readonly HD_CURRENT_MOTOR_DAC_VALUES: {
        readonly kind: 'long';
        readonly accessors: readonly ['hdGetLongv'];
        readonly lengths: readonly [3, 6];
        readonly phase: "current";
        readonly reportedUnit: null;
        readonly note: string;
    };
    readonly HD_CURRENT_JOINT_TORQUE: {
        readonly kind: 'real';
        readonly accessors: readonly ['hdGetDoublev', 'hdGetFloatv'];
        readonly lengths: readonly [3];
        readonly phase: "current";
        readonly reportedUnit: string | null;
        readonly note: string;
    };
    readonly HD_CURRENT_GIMBAL_TORQUE: {
        readonly kind: 'real';
        readonly accessors: readonly ['hdGetDoublev', 'hdGetFloatv'];
        readonly lengths: readonly [3];
        readonly phase: "current";
        readonly reportedUnit: string | null;
        readonly note: string;
    };
    readonly HD_VERSION: {
        readonly kind: 'bytes';
        readonly accessors: readonly ['hdGetString'];
        readonly lengths: readonly [];
        readonly phase: 'descriptor';
        readonly reportedUnit: null;
        readonly note: 'Owned native string bytes;no UTF-8 coercion or pointer crosses this boundary.';
    };
    readonly HD_DEVICE_MODEL_TYPE: {
        readonly kind: 'bytes';
        readonly accessors: readonly ['hdGetString'];
        readonly lengths: readonly [];
        readonly phase: 'descriptor';
        readonly reportedUnit: null;
        readonly note: 'Owned native string bytes;no UTF-8 coercion or pointer crosses this boundary.';
    };
    readonly HD_DEVICE_DRIVER_VERSION: {
        readonly kind: 'bytes';
        readonly accessors: readonly ['hdGetString'];
        readonly lengths: readonly [];
        readonly phase: 'descriptor';
        readonly reportedUnit: null;
        readonly note: 'Owned native string bytes;no UTF-8 coercion or pointer crosses this boundary.';
    };
    readonly HD_DEVICE_VENDOR: {
        readonly kind: 'bytes';
        readonly accessors: readonly ['hdGetString'];
        readonly lengths: readonly [];
        readonly phase: 'descriptor';
        readonly reportedUnit: null;
        readonly note: 'Owned native string bytes;no UTF-8 coercion or pointer crosses this boundary.';
    };
    readonly HD_DEVICE_SERIAL_NUMBER: {
        readonly kind: 'bytes';
        readonly accessors: readonly ['hdGetString'];
        readonly lengths: readonly [];
        readonly phase: 'descriptor';
        readonly reportedUnit: null;
        readonly note: 'Owned native string bytes;no UTF-8 coercion or pointer crosses this boundary.';
    };
    readonly HD_MAX_WORKSPACE_DIMENSIONS: {
        readonly kind: 'real';
        readonly accessors: readonly ['hdGetDoublev', 'hdGetFloatv'];
        readonly lengths: readonly [6];
        readonly phase: "descriptor";
        readonly reportedUnit: string | null;
        readonly note: string;
    };
    readonly HD_USABLE_WORKSPACE_DIMENSIONS: {
        readonly kind: 'real';
        readonly accessors: readonly ['hdGetDoublev', 'hdGetFloatv'];
        readonly lengths: readonly [6];
        readonly phase: "descriptor";
        readonly reportedUnit: string | null;
        readonly note: string;
    };
    readonly HD_TABLETOP_OFFSET: {
        readonly kind: 'real';
        readonly accessors: readonly ['hdGetFloatv'];
        readonly lengths: readonly [1];
        readonly phase: 'descriptor';
        readonly reportedUnit: 'mm';
        readonly note: 'Read table misspells the symbol as HD_TABLETOP_OFFSE;use the actual header spelling.';
    };
    readonly HD_INPUT_DOF: {
        readonly kind: 'int32';
        readonly accessors: readonly ['hdGetIntegerv'];
        readonly lengths: readonly [1];
        readonly phase: "descriptor";
        readonly reportedUnit: null;
        readonly note: string;
    };
    readonly HD_OUTPUT_DOF: {
        readonly kind: 'int32';
        readonly accessors: readonly ['hdGetIntegerv'];
        readonly lengths: readonly [1];
        readonly phase: "descriptor";
        readonly reportedUnit: null;
        readonly note: string;
    };
    readonly HD_CALIBRATION_STYLE: {
        readonly kind: 'int32';
        readonly accessors: readonly ['hdGetIntegerv'];
        readonly lengths: readonly [1];
        readonly phase: "descriptor";
        readonly reportedUnit: null;
        readonly note: string;
    };
    readonly HD_LAST_BUTTONS: {
        readonly kind: 'int32';
        readonly accessors: readonly ['hdGetIntegerv'];
        readonly lengths: readonly [1];
        readonly phase: "last";
        readonly reportedUnit: null;
        readonly note: string;
    };
    readonly HD_LAST_SAFETY_SWITCH: {
        readonly kind: 'boolean-byte';
        readonly accessors: readonly ['hdGetBooleanv'];
        readonly lengths: readonly [1];
        readonly phase: "last";
        readonly reportedUnit: null;
        readonly note: 'Native unsigned-char value;not coerced into a JS boolean.';
    };
    readonly HD_LAST_INKWELL_SWITCH: {
        readonly kind: 'boolean-byte';
        readonly accessors: readonly ['hdGetBooleanv'];
        readonly lengths: readonly [1];
        readonly phase: "last";
        readonly reportedUnit: null;
        readonly note: 'Native unsigned-char value;not coerced into a JS boolean.';
    };
    readonly HD_LAST_ENCODER_VALUES: {
        readonly kind: 'long';
        readonly accessors: readonly ['hdGetLongv'];
        readonly lengths: readonly [6];
        readonly phase: "last";
        readonly reportedUnit: null;
        readonly note: string;
    };
    readonly HD_LAST_POSITION: {
        readonly kind: 'real';
        readonly accessors: readonly ['hdGetDoublev', 'hdGetFloatv'];
        readonly lengths: readonly [3];
        readonly phase: "last";
        readonly reportedUnit: string | null;
        readonly note: string;
    };
    readonly HD_LAST_VELOCITY: {
        readonly kind: 'real';
        readonly accessors: readonly ['hdGetDoublev', 'hdGetFloatv'];
        readonly lengths: readonly [3];
        readonly phase: "last";
        readonly reportedUnit: string | null;
        readonly note: string;
    };
    readonly HD_LAST_TRANSFORM: {
        readonly kind: 'real';
        readonly accessors: readonly ['hdGetDoublev', 'hdGetFloatv'];
        readonly lengths: readonly [16];
        readonly phase: "last";
        readonly reportedUnit: string | null;
        readonly note: string;
        readonly reportedLayout: 'row-major';
    };
    readonly HD_LAST_ANGULAR_VELOCITY: {
        readonly kind: 'real';
        readonly accessors: readonly ['hdGetDoublev', 'hdGetFloatv'];
        readonly lengths: readonly [3];
        readonly phase: "last";
        readonly reportedUnit: string | null;
        readonly note: string;
    };
    readonly HD_LAST_JOINT_ANGLES: {
        readonly kind: 'real';
        readonly accessors: readonly ['hdGetDoublev', 'hdGetFloatv'];
        readonly lengths: readonly [3];
        readonly phase: "last";
        readonly reportedUnit: string | null;
        readonly note: string;
    };
    readonly HD_LAST_GIMBAL_ANGLES: {
        readonly kind: 'real';
        readonly accessors: readonly ['hdGetDoublev', 'hdGetFloatv'];
        readonly lengths: readonly [3];
        readonly phase: "last";
        readonly reportedUnit: string | null;
        readonly note: string;
    };
    readonly HD_NOMINAL_MAX_STIFFNESS: {
        readonly kind: 'real';
        readonly accessors: readonly ['hdGetDoublev', 'hdGetFloatv'];
        readonly lengths: readonly [1];
        readonly phase: "descriptor";
        readonly reportedUnit: string | null;
        readonly note: string;
    };
    readonly HD_NOMINAL_MAX_DAMPING: {
        readonly kind: 'real';
        readonly accessors: readonly ['hdGetDoublev', 'hdGetFloatv'];
        readonly lengths: readonly [1];
        readonly phase: "descriptor";
        readonly reportedUnit: string | null;
        readonly note: string;
    };
    readonly HD_NOMINAL_MAX_FORCE: {
        readonly kind: 'real';
        readonly accessors: readonly ['hdGetDoublev', 'hdGetFloatv'];
        readonly lengths: readonly [1];
        readonly phase: "descriptor";
        readonly reportedUnit: string | null;
        readonly note: string;
    };
    readonly HD_NOMINAL_MAX_CONTINUOUS_FORCE: {
        readonly kind: 'real';
        readonly accessors: readonly ['hdGetDoublev', 'hdGetFloatv'];
        readonly lengths: readonly [1];
        readonly phase: "descriptor";
        readonly reportedUnit: string | null;
        readonly note: string;
    };
    readonly HD_MOTOR_TEMPERATURE: {
        readonly kind: 'real';
        readonly accessors: readonly ['hdGetDoublev', 'hdGetFloatv'];
        readonly lengths: readonly [3, 6];
        readonly phase: "descriptor";
        readonly reportedUnit: string | null;
        readonly note: string;
    };
    readonly HD_SOFTWARE_VELOCITY_LIMIT: {
        readonly kind: 'real';
        readonly accessors: readonly ['hdGetDoublev', 'hdGetFloatv'];
        readonly lengths: readonly [1];
        readonly phase: "descriptor";
        readonly reportedUnit: string | null;
        readonly note: string;
    };
    readonly HD_SOFTWARE_FORCE_IMPULSE_LIMIT: {
        readonly kind: 'real';
        readonly accessors: readonly ['hdGetFloatv'];
        readonly lengths: readonly [1];
        readonly phase: 'descriptor';
        readonly reportedUnit: 'N';
        readonly note: 'Read table says N;write table says N/ms. No verified physical unit/conversion is inferred.';
    };
    readonly HD_FORCE_RAMPING_RATE: {
        readonly kind: 'real';
        readonly accessors: readonly ['hdGetDoublev', 'hdGetFloatv'];
        readonly lengths: readonly [1];
        readonly phase: "descriptor";
        readonly reportedUnit: string | null;
        readonly note: string;
    };
    readonly HD_UPDATE_RATE: {
        readonly kind: 'int32';
        readonly accessors: readonly ['hdGetIntegerv'];
        readonly lengths: readonly [1];
        readonly phase: "scheduler";
        readonly reportedUnit: null;
        readonly note: string;
    };
    readonly HD_INSTANTANEOUS_UPDATE_RATE: {
        readonly kind: 'int32';
        readonly accessors: readonly ['hdGetIntegerv'];
        readonly lengths: readonly [1];
        readonly phase: "scheduler";
        readonly reportedUnit: null;
        readonly note: string;
    };
};
export type OpenHapticsParameter = keyof typeof openHapticsReads;
export type OpenHapticsAccessor<P extends OpenHapticsParameter> = (typeof openHapticsReads)[P]['accessors'][number];
type Tuple<T, N extends number, A extends readonly T[] = readonly []> = A['length'] extends N ? A : Tuple<T, N, readonly [...A, T]>;
type Tuples<T, N extends number> = N extends N ? Tuple<T, N> : never;
/** Fixed native buffer shape. HDlong values are normalized losslessly to bigint;
 * strings remain bytes. Transforms retain16 flat values without assuming that
 * the conflicting current/last documented layouts are interchangeable.
 */
export type OpenHapticsValues<P extends OpenHapticsParameter> = P extends OpenHapticsParameter ? ((typeof openHapticsReads)[P]['kind'] extends 'bytes' ? Uint8Array : Tuples<(typeof openHapticsReads)[P]['kind'] extends 'long' ? bigint : number, (typeof openHapticsReads)[P]['lengths'][number]>) : never;
export interface OpenHapticsErrorInfo {
    readonly errorCode: number;
    readonly internalErrorCode: number;
    readonly hHD: number;
}
interface Base<P extends OpenHapticsParameter> {
    readonly parameter: P;
    readonly profile: OpenHapticsProfile;
    readonly deviceHandle: number;
    readonly accessor: OpenHapticsAccessor<P>;
    /** Native LIFO error entries,with each original error handle/internal code. */ readonly errors: readonly OpenHapticsErrorInfo[];
    /** Host observed HD_SUCCESS when draining this error stack. */ readonly errorsComplete: boolean;
    /** Owned bounded original receipt,including unknown fields,source clocks and raw buffers. */ readonly raw: Readonly<Record<string, unknown>>;
}
export type OpenHapticsReadReceipt<P extends OpenHapticsParameter = OpenHapticsParameter> = P extends OpenHapticsParameter ? Base<P> & ({
    readonly kind: 'success';
    readonly values: OpenHapticsValues<P>;
} | {
    readonly kind: 'error' | 'incomplete';
    readonly values?: never;
}) : never;
export declare class OpenHapticsError extends Error {
    readonly code: 'parameter' | 'profile' | 'accessor' | 'format' | 'capacity';
    constructor(code: 'parameter' | 'profile' | 'accessor' | 'format' | 'capacity', message?: string);
}
/** Validate a host-captured HD getter receipt;does not call HDAPI or assert native frame execution.
 * Input:{profile,deviceHandle,accessor,values,errors,errorsComplete,...}. HD getters return void:
 * only a complete,empty captured error stack promotes values. All nonzero error codes
 * (including warnings) or incomplete drains retain values only as untrusted raw data.
 * Copies at most64KiB/4096values/depth16/1024array elements;maximum64 error entries.
 */
export declare function decodeOpenHapticsRead<P extends OpenHapticsParameter>(parameter: P, input: unknown): OpenHapticsReadReceipt<P>;
export {};
