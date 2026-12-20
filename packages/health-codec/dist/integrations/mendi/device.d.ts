import { type CallbackDeviceDefinition } from "../../api/callback.js";
import type { HealthOperationContext } from "../../api/types.js";
import type { MendiFrame, MendiMessageKind, MendiSensor, MendiImu, MendiCalibration } from "./types.js";
import type { MendiDeviceOptions, MendiReading, MendiConnection } from "./session-types.js";
type FrameMetric = "nirs" | "ppg" | "accelerometer" | "gyroscope" | "temperature";
type Metric<N extends readonly MendiMessageKind[]> = "events" | ("frame" extends N[number] ? FrameMetric : never) | ("adc" extends N[number] ? "power" : never);
declare function nirs(r: MendiReading): {
    channels: {
        left: {
            ir: number;
            red: number;
            ambient: number;
        };
        right: {
            ir: number;
            red: number;
            ambient: number;
        };
        pulse: {
            ir: number;
            red: number;
            ambient: number;
        };
    };
    unit: "native-count";
    clock: Readonly<{
        kind: "host-receipt";
        unit: "ms";
        clockId: string;
    }>;
    encoded: readonly (keyof MendiFrame)[];
} | undefined;
declare function ppg(r: MendiReading): {
    pulse: {
        ir: number;
        red: number;
        ambient: number;
    };
    unit: "native-count";
    clock: Readonly<{
        kind: "host-receipt";
        unit: "ms";
        clockId: string;
    }>;
    encoded: readonly (keyof MendiFrame)[];
} | undefined;
declare function accelerometer(r: MendiReading): {
    x: number;
    y: number;
    z: number;
    unit: "native-count";
    clock: Readonly<{
        kind: "host-receipt";
        unit: "ms";
        clockId: string;
    }>;
    encoded: readonly (keyof MendiFrame)[];
} | undefined;
declare function gyroscope(r: MendiReading): {
    x: number;
    y: number;
    z: number;
    unit: "native-count";
    clock: Readonly<{
        kind: "host-receipt";
        unit: "ms";
        clockId: string;
    }>;
    encoded: readonly (keyof MendiFrame)[];
} | undefined;
declare function temperature(r: MendiReading): {
    value: number;
    unit: "degC";
    clock: Readonly<{
        kind: "host-receipt";
        unit: "ms";
        clockId: string;
    }>;
} | undefined;
declare function power(r: MendiReading): {
    voltageMv: number;
    charging: boolean;
    usb: boolean;
    clock: Readonly<{
        kind: "host-receipt";
        unit: "ms";
        clockId: string;
    }>;
    encoded: readonly (keyof import("./types.js").MendiAdc)[];
} | undefined;
declare const selectors: {
    nirs: typeof nirs;
    ppg: typeof ppg;
    accelerometer: typeof accelerometer;
    gyroscope: typeof gyroscope;
    temperature: typeof temperature;
    power: typeof power;
    events: (r: MendiReading) => MendiReading;
};
type Routes<N extends readonly MendiMessageKind[]> = {
    readonly [K in Metric<N>]: {
        select: (typeof selectors)[K];
        start: (c: MendiConnection) => Promise<void>;
        stop: (c: MendiConnection) => ReturnType<MendiConnection["stop"]>;
    };
};
/** Stable named return type keeps the concrete callback connection and raw reading
 * in emitted declarations instead of expanding mapped types with free parameters. */
export type MendiDeviceDefinition<N extends readonly MendiMessageKind[]> = CallbackDeviceDefinition<Record<string, never>, MendiConnection, MendiReading, Routes<N>> & {
    readonly commands: {
        readonly readMessage: (request: {
            readonly kind: MendiMessageKind;
        }, context: HealthOperationContext<MendiConnection>) => ReturnType<MendiConnection["readMessage"]>;
        readonly setOpticalEnabled: (request: {
            readonly enabled: boolean;
        }, context: HealthOperationContext<MendiConnection>) => ReturnType<MendiConnection["setOpticalEnabled"]>;
        readonly sensor: (request: MendiSensor, context: HealthOperationContext<MendiConnection>) => ReturnType<MendiConnection["sensor"]>;
        readonly imu: (request: MendiImu, context: HealthOperationContext<MendiConnection>) => ReturnType<MendiConnection["imu"]>;
        readonly calibration: (request: MendiCalibration, context: HealthOperationContext<MendiConnection>) => ReturnType<MendiConnection["calibration"]>;
    };
};
/** Canonical setup/getters/streams and .api.connection() native tools. Exact getter hints follow the configured notification subset.
 * Construction is inert;start({}) only connects and verifies identity. A getter/stream subscribes,then unsubscribes on return.
 * Raw optical and IMU counts remain uncalibrated. No HbO/HbR,heart-rate or saturation computation is asserted.
 */
export declare function mendiDevice<const N extends readonly MendiMessageKind[] = readonly ["frame"]>(options: Omit<MendiDeviceOptions, "notifications"> & {
    readonly notifications?: N;
}): MendiDeviceDefinition<N>;
export {};
