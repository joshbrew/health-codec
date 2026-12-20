import { type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import { type MentalabWireSelection, type MentalabWireBatch, type MentalabWireConnection, type MentalabWireOptions, type MentalabRecordingOptions, type MentalabWireSignal, type MentalabWireMotion, type MentalabWireEnvironment } from "./types.js";
type Metric<S> = "profile" | Extract<keyof S, "eeg" | "emg" | "ecg" | "eog"> | (S extends {
    readonly motion: true;
} ? "accelerometer" | "gyroscope" | "magnetometer" : never) | (S extends {
    readonly environment: true;
} ? "activity" | "temperature" : never) | (S extends {
    readonly events: true;
} ? "events" : never);
type Reading<C extends MentalabWireConnection> = Awaited<ReturnType<C["read"]>> | {
    readonly profile: ReturnType<C["metadata"]>;
};
type Data<K, C extends MentalabWireConnection> = K extends "profile" ? ReturnType<C["metadata"]> : K extends "eeg" | "emg" | "ecg" | "eog" ? MentalabWireSignal : K extends "accelerometer" | "gyroscope" | "magnetometer" ? {
    readonly clock: NonNullable<MentalabWireBatch["packet"]>["clock"];
    readonly motion: MentalabWireMotion;
    readonly axis: K;
} : K extends "events" ? HealthEventBatch<NonNullable<MentalabWireBatch["packet"]>> : K extends "temperature" ? {
    readonly value: number;
    readonly unit: "device-native";
    readonly clock: NonNullable<MentalabWireBatch["packet"]>["clock"];
} : MentalabWireEnvironment;
export type MentalabWireRoutes<S, C extends MentalabWireConnection = MentalabWireConnection> = {
    readonly [K in Metric<S>]: PullRoute<C, Reading<C>> & {
        select(r: Reading<C>): Data<K, C> | undefined;
    };
};
export declare function validateMentalabWireSelection<S extends MentalabWireSelection>(input: S): S;
export declare function mentalabPacketDevice<const S extends MentalabWireSelection, C extends MentalabWireConnection>(selection: S, open: (signal: AbortSignal) => C | Promise<C>, id: string, transport: string): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, C, Reading<C>, MentalabWireRoutes<S, C>>;
/** Familiar selected waveform/motion/environment/event getters from one passive owned host byte cursor. No hidden sensor fusion or native configuration. */
export declare function mentalabWireDevice<const S extends MentalabWireSelection>(selection: S, options: Omit<MentalabWireOptions, "signal">): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, MentalabWireConnection, Reading<MentalabWireConnection>, MentalabWireRoutes<S, MentalabWireConnection>>;
/** Same selected getters/native packet tools over a finite explicitly supplied binary recording. No filesystem/backend install. */
export declare function mentalabRecordingDevice<const S extends MentalabWireSelection>(selection: S, options: Omit<MentalabRecordingOptions, "signal">): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, MentalabWireConnection, Reading<MentalabWireConnection>, MentalabWireRoutes<S, MentalabWireConnection>>;
export {};
