import type { AnalysisRecording, EventAnnotation, DetectedEvent } from './types.js';
export interface EventSimulationOptions {
    id?: string;
    seed?: number;
    durationSeconds?: number;
    fastRateHz?: number;
    slowRateHz?: number;
    eventDurationSeconds?: number;
    periodSeconds?: number;
    eventAmplitude?: number;
    noiseAmplitude?: number;
    testDurationScale?: number;
    waveform?: 'burst' | 'biphasic' | 'chirp';
}
export interface SimulationTruth {
    recordingId: string;
    clockId: string;
    startTimeMs: number;
    endTimeMs: number;
    label: 'event';
}
export interface EventSimulation {
    id: string;
    options: Required<EventSimulationOptions>;
    recordings: AnalysisRecording[];
    truth: SimulationTruth[];
    starter: EventAnnotation;
}
/** Deterministic synthetic sessions. B deliberately changes cadence/phase and sampling rates; no detector receives the event schedule. */
export declare function simulateEvents(input?: EventSimulationOptions): EventSimulation;
/** One-to-one interval matching. Ground truth is used ONLY after prediction, never by training or scanning. */
export declare function evaluateEvents(predictions: readonly DetectedEvent[], truth: readonly Pick<DetectedEvent, 'recordingId' | 'clockId' | 'label' | 'startTimeMs' | 'endTimeMs'>[], minimumIou?: number): {
    truePositives: number;
    falsePositives: number;
    falseNegatives: number;
    precision: number;
    recall: number;
};
