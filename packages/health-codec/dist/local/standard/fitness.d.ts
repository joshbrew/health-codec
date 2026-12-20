import { type Quantity, type StandardMeasurement } from './values.js';
export type FitnessMachineKind = 'indoor-bike' | 'treadmill' | 'cross-trainer' | 'rower' | 'stair-climber' | 'step-climber';
/** Explicit differences seen in deployed devices. Never guessed from packet length. */
export interface FitnessWireLayout {
    readonly resistance: 'uint8' | 'sint16-tenths';
    readonly treadmillPace: 'uint16-seconds-per-500m' | 'uint8-tenths-minutes-per-km';
    readonly treadmillMet: 'units' | 'tenths';
}
/** The dated current supplement. Select a device's documented layout explicitly. */
export declare const currentGssLayout: Readonly<FitnessWireLayout>;
/** Common older vendor layout; not a claim that every older machine uses it. */
export declare const legacyFitnessLayout: Readonly<FitnessWireLayout>;
export type FitnessField = 'speed' | 'averageSpeed' | 'cadence' | 'averageCadence' | 'totalDistance' | 'resistance' | 'power' | 'averagePower' | 'totalEnergy' | 'energyPerHour' | 'energyPerMinute' | 'heartRate' | 'metabolicEquivalent' | 'elapsedTime' | 'remainingTime' | 'inclination' | 'rampAngle' | 'positiveElevationGain' | 'negativeElevationGain' | 'pace' | 'averagePace' | 'forceOnBelt' | 'stepsPerMinute' | 'averageStepRate' | 'strideCount' | 'strokeRate' | 'strokeCount' | 'averageStrokeRate' | 'floors' | 'stepCount';
export interface FitnessMachineReading extends StandardMeasurement {
    readonly kind: 'fitness-machine';
    readonly machine: FitnessMachineKind;
    /** A notification fragment, not necessarily a complete data record. */
    readonly moreData: boolean;
    readonly movementDirection?: 'forward' | 'backward';
    readonly fields: Readonly<Partial<Record<FitnessField, Quantity>>>;
}
export interface FitnessMachineFeatures {
    readonly kind: 'fitness-machine';
    readonly supported: number;
    readonly targetSettings: number;
}
export declare function decodeFitnessMachineFeatures(data: DataView): FitnessMachineFeatures;
export declare function validateFitnessLayout(layout: FitnessWireLayout): Readonly<FitnessWireLayout>;
export declare function decodeFitnessMachineData(machine: FitnessMachineKind, data: DataView, layout: FitnessWireLayout, receivedTimeMs?: number): FitnessMachineReading;
export interface FitnessRecord {
    readonly machine: FitnessMachineKind;
    readonly receivedTimeMs: number;
    readonly firstReceivedTimeMs: number;
    /** Exact independent fragments remain available, including each receipt time and flags. */
    readonly fragments: readonly FitnessMachineReading[];
    readonly fields: Readonly<Partial<Record<FitnessField, Quantity>>>;
}
/** One bounded record, no history. Throws and resets on ambiguous fragments; never fills from old records. */
export declare class FitnessRecordAssembler {
    readonly maxFragments: number;
    readonly maxSpanMs: number;
    private fragments;
    constructor(maxFragments?: number, maxSpanMs?: number);
    reset(): void;
    push(part: FitnessMachineReading): FitnessRecord | null;
}
