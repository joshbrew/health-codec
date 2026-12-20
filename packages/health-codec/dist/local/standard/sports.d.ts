import { type Quantity, type StandardMeasurement } from './values.js';
/** Cumulative device revolutions and wrapping event-clock ticks, not host sample time or an inferred speed. */
export interface RevolutionData {
    readonly cumulativeRevolutions: number;
    readonly eventTimeTicks: number;
    readonly ticksPerSecond: 1024 | 2048;
}
export interface CyclingSpeedCadenceReading extends StandardMeasurement {
    readonly kind: 'cycling-speed-cadence';
    readonly wheel?: RevolutionData;
    readonly crank?: RevolutionData;
}
/** CSC wheel uint32/crank uint16 counters. Event clocks wrap at uint16/1024 seconds. No circumference or cadence is guessed. */
export declare function decodeCyclingSpeedCadence(data: DataView, receivedTimeMs?: number): CyclingSpeedCadenceReading;
export interface RunningSpeedCadenceReading extends StandardMeasurement {
    readonly kind: 'running-speed-cadence';
    readonly speed: Quantity;
    readonly cadence: Quantity;
    readonly running: boolean;
    readonly strideLength?: Quantity;
    readonly totalDistance?: Quantity;
}
/** Native speed1/256m/s,cadence1/min,stride0.01m,distance0.1m. Optional fields stay absent rather than carrying old values forward. */
export declare function decodeRunningSpeedCadence(data: DataView, receivedTimeMs?: number): RunningSpeedCadenceReading;
export interface CyclingPowerReading extends StandardMeasurement {
    readonly kind: 'cycling-power';
    readonly instantaneousPower: Quantity;
    readonly pedalBalance?: Quantity;
    readonly pedalReference?: 'left' | 'unknown';
    readonly accumulatedTorque?: Quantity;
    readonly torqueSource?: 'wheel' | 'crank';
    readonly wheel?: RevolutionData;
    readonly crank?: RevolutionData;
    readonly extremeForce?: {
        readonly maximum: Quantity;
        readonly minimum: Quantity;
    };
    readonly extremeTorque?: {
        readonly maximum: Quantity;
        readonly minimum: Quantity;
    };
    readonly extremeAngles?: {
        readonly raw: number;
        readonly maximumDegrees: number;
        readonly minimumDegrees: number;
    };
    readonly topDeadSpot?: Quantity;
    readonly bottomDeadSpot?: Quantity;
    readonly accumulatedEnergy?: Quantity;
    readonly offsetCompensation: boolean;
}
/** Full Cycling Power Measurement optional-field layout. Signed forces/power,1/32Nm torque and different wheel/crank clocks are retained. */
export declare function decodeCyclingPower(data: DataView, receivedTimeMs?: number): CyclingPowerReading;
export interface SportsFeatures {
    readonly kind: 'cycling-speed-cadence' | 'running-speed-cadence' | 'cycling-power';
    readonly supported: number;
}
export declare function decodeCyclingSpeedCadenceFeatures(data: DataView): SportsFeatures;
export declare function decodeRunningSpeedCadenceFeatures(data: DataView): SportsFeatures;
export declare function decodeCyclingPowerFeatures(data: DataView): SportsFeatures;
