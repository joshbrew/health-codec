import type { ClariusCastDeviceOptions, ClariusCastHost, ClariusCastEvent, ClariusCastImage } from "./cast-types.js";
/** Receive-only Cast13.1 host composition. Host controls SDK loading/Qt/thread ownership, exact App/runtime
 * compatibility and native tools; construction/import opens nothing. Common getters consume one callback,
 * not a cached latest value. getEvents/streams.events retain all correlated fields; filtered getters count
 * unrelated callbacks as ignored. Only one common reader may own the callback session at a time. */
export declare function clariusCastDevice<Input, C extends ClariusCastHost>(options: ClariusCastDeviceOptions<Input, C>): import("../../api/callback.js").CallbackDeviceDefinition<Input, C, ClariusCastEvent, {
    events: {
        select: (e: ClariusCastEvent) => ClariusCastEvent;
    };
    imaging: {
        select: (e: ClariusCastEvent) => ClariusCastImage | undefined;
    };
    accelerometer: {
        select: (e: ClariusCastEvent) => Readonly<{
            x: number;
            y: number;
            z: number;
            unit: "g-normalized";
            timestampNs: bigint;
        }> | undefined;
    };
    gyroscope: {
        select: (e: ClariusCastEvent) => Readonly<{
            x: number;
            y: number;
            z: number;
            unit: "rad/s";
            timestampNs: bigint;
        }> | undefined;
    };
    magnetometer: {
        select: (e: ClariusCastEvent) => Readonly<{
            x: number;
            y: number;
            z: number;
            unit: "earth-field-normalized";
            timestampNs: bigint;
        }> | undefined;
    };
}>;
/** Shared native-event projections for callback and demand-driven sources. */
export declare function castRoutes(): {
    events: {
        select: (e: ClariusCastEvent) => ClariusCastEvent;
    };
    imaging: {
        select: (e: ClariusCastEvent) => ClariusCastImage | undefined;
    };
    accelerometer: {
        select: (e: ClariusCastEvent) => Readonly<{
            x: number;
            y: number;
            z: number;
            unit: "g-normalized";
            timestampNs: bigint;
        }> | undefined;
    };
    gyroscope: {
        select: (e: ClariusCastEvent) => Readonly<{
            x: number;
            y: number;
            z: number;
            unit: "rad/s";
            timestampNs: bigint;
        }> | undefined;
    };
    magnetometer: {
        select: (e: ClariusCastEvent) => Readonly<{
            x: number;
            y: number;
            z: number;
            unit: "earth-field-normalized";
            timestampNs: bigint;
        }> | undefined;
    };
};
