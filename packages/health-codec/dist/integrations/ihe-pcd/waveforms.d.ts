import type { PcdOrder, PcdObservation, PcdWaveform } from "./types.js";
export declare const isPcdAnnotation: (o: PcdObservation) => boolean;
export declare function waveforms(orders: readonly PcdOrder[], observations: readonly PcdObservation[]): readonly PcdWaveform[];
