import type { FilterSpec } from './filters.js';
/** Inspectable starting points, never auto-applied. Each cutoff is validated against the actual rate. */
export declare const filterPresets: {
    eeg: ({ lowHz, highHz, mainsHz }?: {
        lowHz?: number;
        highHz?: number;
        mainsHz?: 50 | 60;
    }) => FilterSpec[];
    ppg: ({ lowHz, highHz }?: {
        lowHz?: number;
        highHz?: number;
    }) => FilterSpec[];
    emg: ({ lowHz, highHz, mainsHz }?: {
        lowHz?: number;
        highHz?: number;
        mainsHz?: 50 | 60;
    }) => FilterSpec[];
    emgEnvelope: ({ windowSamples }?: {
        windowSamples?: number;
    }) => FilterSpec[];
    accelerometer: ({ cutoffHz }?: {
        cutoffHz?: number;
    }) => FilterSpec[];
};
