/** SDK3.17.7 selected read contracts. No call is dispatched by this module.
 * Units describe native outputs;no axis,scale,quaternion or clock conversion is applied.
 */
export declare const forceDimensionReads: {
    readonly dhdGetPosition: {
        readonly timeguard: true;
        readonly fields: {
            readonly px: 'double';
            readonly py: 'double';
            readonly pz: 'double';
        };
        readonly units: 'm';
        readonly note: 'Device Cartesian frame;TIMEGUARD may reuse a previous update.';
    };
    readonly dhdGetForce: {
        readonly timeguard: false;
        readonly fields: {
            readonly fx: 'double';
            readonly fy: 'double';
            readonly fz: 'double';
        };
        readonly units: 'N';
        readonly note: 'SDK applied force vector;not an independent measured contact force sensor.';
    };
    readonly dhdGetForceAndTorque: {
        readonly timeguard: false;
        readonly fields: {
            readonly fx: 'double';
            readonly fy: 'double';
            readonly fz: 'double';
            readonly tx: 'double';
            readonly ty: 'double';
            readonly tz: 'double';
        };
        readonly units: 'fx/fy/fz:N;tx/ty/tz:N.m';
        readonly note: 'SDK applied force and torque;not independently measured loads.';
    };
    readonly dhdGetForceAndTorqueAndGripperForce: {
        readonly timeguard: false;
        readonly fields: {
            readonly fx: 'double';
            readonly fy: 'double';
            readonly fz: 'double';
            readonly tx: 'double';
            readonly ty: 'double';
            readonly tz: 'double';
            readonly f: 'double';
        };
        readonly units: 'fx/fy/fz/f:N;tx/ty/tz:N.m';
        readonly note: 'Native gripper output name is f. Applied force/torque feedback.';
    };
    readonly dhdGetOrientationRad: {
        readonly timeguard: true;
        readonly fields: {
            readonly oa: 'double';
            readonly ob: 'double';
            readonly og: 'double';
        };
        readonly units: 'rad';
        readonly note: 'Wrist joint angles,not generic Euler angles. OMEGA6 has a rotated internal frame.';
    };
    readonly dhdGetOrientationDeg: {
        readonly timeguard: true;
        readonly fields: {
            readonly oa: 'double';
            readonly ob: 'double';
            readonly og: 'double';
        };
        readonly units: 'deg';
        readonly note: 'Wrist joint angles,not generic Euler angles. Device coordinates remain native.';
    };
    readonly dhdGetPositionAndOrientationRad: {
        readonly timeguard: true;
        readonly fields: {
            readonly px: 'double';
            readonly py: 'double';
            readonly pz: 'double';
            readonly oa: 'double';
            readonly ob: 'double';
            readonly og: 'double';
        };
        readonly units: 'px/py/pz:m;oa/ob/og:rad';
        readonly note: 'Native Cartesian position plus wrist joint angles.';
    };
    readonly dhdGetPositionAndOrientationDeg: {
        readonly timeguard: true;
        readonly fields: {
            readonly px: 'double';
            readonly py: 'double';
            readonly pz: 'double';
            readonly oa: 'double';
            readonly ob: 'double';
            readonly og: 'double';
        };
        readonly units: 'px/py/pz:m;oa/ob/og:deg';
        readonly note: 'Native Cartesian position plus wrist joint angles.';
    };
    readonly dhdGetOrientationFrame: {
        readonly timeguard: true;
        readonly fields: {
            readonly matrix: 'matrix3';
        };
        readonly units: 'dimensionless';
        readonly note: 'Native row/column matrix. Identity can mean orientation unsupported;query capabilities separately.';
    };
    readonly dhdGetPositionAndOrientationFrame: {
        readonly timeguard: true;
        readonly fields: {
            readonly px: 'double';
            readonly py: 'double';
            readonly pz: 'double';
            readonly matrix: 'matrix3';
        };
        readonly units: 'px/py/pz:m;matrix:dimensionless';
        readonly note: 'Native Cartesian position plus orientation matrix,without orthonormalization.';
    };
    readonly dhdGetGripperAngleRad: {
        readonly timeguard: false;
        readonly fields: {
            readonly a: 'double';
        };
        readonly units: 'rad';
        readonly note: 'Device-specific gripper capability required;unlike gap,this read does not document TIMEGUARD success.';
    };
    readonly dhdGetGripperAngleDeg: {
        readonly timeguard: true;
        readonly fields: {
            readonly a: 'double';
        };
        readonly units: 'deg';
        readonly note: 'Device-specific gripper capability required. The3.17.7 manual documents TIMEGUARD here but not for the radian variant.';
    };
    readonly dhdGetGripperGap: {
        readonly timeguard: true;
        readonly fields: {
            readonly g: 'double';
        };
        readonly units: 'm';
        readonly note: 'Gripper opening gap;query gripper capability before selecting this read.';
    };
    readonly dhdGetLinearVelocity: {
        readonly timeguard: false;
        readonly fields: {
            readonly vx: 'double';
            readonly vy: 'double';
            readonly vz: 'double';
        };
        readonly units: 'm/s';
        readonly note: 'SDK estimate;requires at least two position updates within its configured estimator window.';
    };
    readonly dhdGetAngularVelocityRad: {
        readonly timeguard: false;
        readonly fields: {
            readonly wx: 'double';
            readonly wy: 'double';
            readonly wz: 'double';
        };
        readonly units: 'rad/s';
        readonly note: 'SDK estimate with update/window requirements;an unavailable estimate is an error,not zero.';
    };
    readonly dhdGetAngularVelocityDeg: {
        readonly timeguard: false;
        readonly fields: {
            readonly wx: 'double';
            readonly wy: 'double';
            readonly wz: 'double';
        };
        readonly units: 'deg/s';
        readonly note: 'SDK estimate with update/window requirements.';
    };
    readonly dhdGetGripperLinearVelocity: {
        readonly timeguard: false;
        readonly fields: {
            readonly vg: 'double';
        };
        readonly units: 'm/s';
        readonly note: 'SDK windowed gripper estimate;requires sufficient recent position updates.';
    };
    readonly dhdGetGripperAngularVelocityRad: {
        readonly timeguard: false;
        readonly fields: {
            readonly wg: 'double';
        };
        readonly units: 'rad/s';
        readonly note: 'SDK windowed gripper estimate;requires sufficient recent position updates.';
    };
    readonly dhdGetGripperAngularVelocityDeg: {
        readonly timeguard: false;
        readonly fields: {
            readonly wg: 'double';
        };
        readonly units: 'deg/s';
        readonly note: 'SDK windowed gripper estimate;requires sufficient recent position updates.';
    };
    readonly dhdGetStatus: {
        readonly timeguard: false;
        readonly fields: {
            readonly status: 'status17';
        };
        readonly units: 'native integer status slots';
        readonly note: 'Keep all17 slots,including FORCE_OFF_CAUSE. Status entries are not uniformly booleans.';
    };
    readonly dhdGetSerialNumber: {
        readonly timeguard: false;
        readonly fields: {
            readonly sn: 'ushort';
        };
        readonly units: 'native serial number';
        readonly note: 'Header ABI is ushort*,despite the manual prose referring to unsigned char. Header takes precedence.';
    };
    readonly drdGetPositionAndOrientation: {
        readonly timeguard: false;
        readonly fields: {
            readonly px: 'double';
            readonly py: 'double';
            readonly pz: 'double';
            readonly oa: 'double';
            readonly ob: 'double';
            readonly og: 'double';
            readonly pg: 'double';
            readonly matrix: 'matrix3';
        };
        readonly units: 'px/py/pz/pg:m;oa/ob/og:rad;matrix:dimensionless';
        readonly note: 'Synchronized robotic-loop snapshot. Native wrist angles and matrix remain distinct.';
    };
    readonly drdGetVelocity: {
        readonly timeguard: false;
        readonly fields: {
            readonly vx: 'double';
            readonly vy: 'double';
            readonly vz: 'double';
            readonly wx: 'double';
            readonly wy: 'double';
            readonly wz: 'double';
            readonly vg: 'double';
        };
        readonly units: 'vx/vy/vz/vg:m/s;wx/wy/wz:rad/s';
        readonly note: 'Synchronized robotic-loop velocity snapshot;does not start that loop.';
    };
};
export type ForceDimensionRead = keyof typeof forceDimensionReads;
/** Row/column native3x3 matrix. Not flattened,transposed,normalized or converted. */
export type ForceDimensionMatrix3 = readonly [readonly [number, number, number], readonly [number, number, number], readonly [number, number, number]];
export type ForceDimensionStatus17 = readonly [number, number, number, number, number, number, number, number, number, number, number, number, number, number, number, number, number];
type Field<T> = T extends 'matrix3' ? ForceDimensionMatrix3 : T extends 'status17' ? ForceDimensionStatus17 : number;
/** Exact native output parameter names for the selected operation. */
export type ForceDimensionReadOutputs<O extends ForceDimensionRead> = {
    readonly [K in keyof (typeof forceDimensionReads)[O]['fields']]: Field<(typeof forceDimensionReads)[O]['fields'][K]>;
};
interface Receipt<O extends ForceDimensionRead> {
    readonly operation: O;
    /** Explicit opened SDK device ID,0..127;never the mutable default-device sentinel -1. */
    readonly deviceId: number;
    /** Exact signed native return value. No generic truthiness interpretation. */
    readonly result: number;
    /** Owned bounded copy of the whole host receipt,including unknown fields and source clocks.
     * Pointer outputs on errors/unrecognized returns remain untrusted raw data only.
     */
    readonly raw: Readonly<Record<string, unknown>>;
}
export type ForceDimensionReadReceipt<O extends ForceDimensionRead = ForceDimensionRead> = O extends ForceDimensionRead ? Receipt<O> & ({
    readonly kind: 'success';
    readonly cached: boolean;
    readonly outputs: ForceDimensionReadOutputs<O>;
} | {
    readonly kind: 'error' | 'unrecognized';
    readonly cached?: never;
    readonly outputs?: never;
}) : never;
export declare class ForceDimensionError extends Error {
    readonly code: 'operation' | 'format' | 'capacity';
    constructor(code: 'operation' | 'format' | 'capacity', message: string);
}
/** Decode an independently captured SDK3.17.7 read receipt `{deviceId,result,outputs,...}`.
 * This is not a vendor wire protocol or native-call executor. The host must serialize C
 * output parameters into named fields (3x3 matrices into rows),capture SDK errors in the
 * same native thread,and verify its runtime version. Does not generate acquisition times.
 *
 * Native0 succeeds. Native1 succeeds only where this specific read documents TIMEGUARD,
 * and is marked cached. Native-1 is an error;all other returns remain unrecognized/raw.
 * Invalid/undefined pointer values are never promoted on a failed read.
 * Copies at most64KiB/4096values/depth16/1024array elements without invoking getters.
 */
export declare function decodeForceDimensionRead<O extends ForceDimensionRead>(operation: O, input: unknown): ForceDimensionReadReceipt<O>;
export {};
