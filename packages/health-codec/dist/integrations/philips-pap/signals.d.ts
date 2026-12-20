import { type PullRoute, type PullDeviceDefinition } from "../../api/pull.js";
import type { PhilipsPrs1Selector } from "./types.js";
import type { PhilipsSignalKind, PhilipsSignalProfile, PhilipsSignalPins, PhilipsSignalDeviceOptions, PhilipsSignalBatch, PhilipsSignalReading, PhilipsSignalConnection, PhilipsFlowSeries, PhilipsPressureSeries, PhilipsPulseSeries, PhilipsOxygenSeries } from "./signal-types.js";
/** Pinned loader family/version and pressure-gain facts;not a supported-model/firmware whitelist.
 * Selected body admission additionally requires exact header/descriptor/bit-width/trailing/count/CRC contracts.
 */
export declare const philipsSignalProfiles: Readonly<{
    readonly f0v2: Readonly<{
        family: 0;
        familyVersion: 2;
        pressureGain: 0.1;
    }>;
    readonly f0v3: Readonly<{
        family: 0;
        familyVersion: 3;
        pressureGain: 0.1;
    }>;
    readonly f0v4: Readonly<{
        family: 0;
        familyVersion: 4;
        pressureGain: 0.1;
    }>;
    readonly f0v5: Readonly<{
        family: 0;
        familyVersion: 5;
        pressureGain: 0.1;
    }>;
    readonly f0v6: Readonly<{
        family: 0;
        familyVersion: 6;
        pressureGain: 0.1;
    }>;
    readonly f3v0: Readonly<{
        family: 3;
        familyVersion: 0;
        pressureGain: 0.1;
    }>;
    readonly f3v3: Readonly<{
        family: 3;
        familyVersion: 3;
        pressureGain: 0.1;
    }>;
    readonly f3v6: Readonly<{
        family: 3;
        familyVersion: 6;
        pressureGain: 0.125;
    }>;
    readonly f5v0: Readonly<{
        family: 5;
        familyVersion: 0;
        pressureGain: 0.1;
    }>;
    readonly f5v1: Readonly<{
        family: 5;
        familyVersion: 1;
        pressureGain: 0.1;
    }>;
    readonly f5v2: Readonly<{
        family: 5;
        familyVersion: 2;
        pressureGain: 0.125;
    }>;
    readonly f5v3: Readonly<{
        family: 5;
        familyVersion: 3;
        pressureGain: 0.125;
    }>;
}>;
/** Internal common native/card admission;explicit pins may narrow but never contradict the selected format. */
export declare function signalOptions<Input, const K extends PhilipsSignalKind, const P extends PhilipsSignalProfile, const S extends PhilipsPrs1Selector>(kind: K, profile: P, input: PhilipsSignalDeviceOptions<Input, S>): {
    consistency?: "first-header" | "per-chunk";
    maxFileBytes?: number;
    maxChunks?: number;
    maxChunkBytes?: number;
    maxHeaderBytes?: number;
    maxSignals?: number;
    maxHeaderEntries?: number;
    open: (input: Input, signal: AbortSignal) => import("../../files/owned-input.js").OwnedFileInput | Promise<import("../../files/owned-input.js").OwnedFileInput>;
    timeoutMs?: number;
    closeTimeoutMs?: number;
    maxSamples?: number;
    maxDecodedBytes?: number;
    source: Readonly<import("../../core/source.js").SourceIdentity>;
    expected: PhilipsSignalPins<K, P, S>;
};
/** Native finite checked waveform/oximetry cursor. Exact profile/extension/header pins;no coalescing,clinical inference or timestamp repair.
 * Setup validates the first header/layout/budgets only. Demand verifies CRC,then deinterleaves/calibrates one chunk within the same owned operation.
 */
export declare function connectPhilipsSignals<Input, const K extends PhilipsSignalKind, const P extends PhilipsSignalProfile, const S extends PhilipsPrs1Selector = {}>(kind: K, profile: P, input: Input, inputOptions: PhilipsSignalDeviceOptions<Input, S>, signal: AbortSignal): PhilipsSignalConnection<K, P, S>;
type SignalRoute<K extends PhilipsSignalKind, P extends PhilipsSignalProfile, S extends PhilipsPrs1Selector, D> = PullRoute<PhilipsSignalConnection<K, P, S>, PhilipsSignalReading<K, P, S>> & {
    readonly select: (r: PhilipsSignalReading<K, P, S>) => D;
};
type SignalRoutes<K extends PhilipsSignalKind, P extends PhilipsSignalProfile, S extends PhilipsPrs1Selector> = {
    readonly profile: SignalRoute<K, P, S, PhilipsSignalBatch<K, P> | null>;
} & (K extends "waveform" ? {
    readonly respiration: SignalRoute<K, P, S, PhilipsFlowSeries | null>;
    readonly pressure: SignalRoute<K, P, S, PhilipsPressureSeries | null>;
} : {
    readonly heartRate: SignalRoute<K, P, S, PhilipsPulseSeries | null>;
    readonly oxygenSaturation: SignalRoute<K, P, S, PhilipsOxygenSeries | null>;
});
/** Few-line common getters over one cursor. Waveform:getRespiration/getPressure;oximetry:getHeartRate/getOxygenSaturation.
 * Every native reading includes all peer channels and the complete checked original chunk. A second getter advances the file;it is not a replay.
 * Profile returns every decoded channel;use it to consume peers together. One-channel flow has null maskPressure,not an invented zero series.
 */
export declare function philipsSignalsDevice<Input = undefined, const K extends PhilipsSignalKind = PhilipsSignalKind, const P extends PhilipsSignalProfile = PhilipsSignalProfile, const S extends PhilipsPrs1Selector = {}>(kind: K, profile: P, inputOptions: PhilipsSignalDeviceOptions<Input, S>): PullDeviceDefinition<Input, PhilipsSignalConnection<K, P, S>, PhilipsSignalReading<K, P, S>, SignalRoutes<K, P, S>>;
export {};
