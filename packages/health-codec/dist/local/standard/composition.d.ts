import { type Quantity, type StandardMeasurement, type DeviceDateTime } from './values.js';
export interface BodyCompositionReading extends StandardMeasurement {
    readonly kind: 'body-composition';
    readonly imperial: boolean;
    readonly morePackets: boolean;
    readonly bodyFat: Quantity;
    readonly deviceTime?: DeviceDateTime;
    readonly deviceUserId?: number;
    readonly basalMetabolism?: Quantity;
    readonly musclePercentage?: Quantity;
    readonly muscleMass?: Quantity;
    readonly fatFreeMass?: Quantity;
    readonly softLeanMass?: Quantity;
    readonly bodyWaterMass?: Quantity;
    /** The dated supplement contradicts itself on impedance scale. Raw is always retained; value stays null unless the host explicitly selects a scale. */
    readonly impedance?: {
        readonly raw: number;
        readonly value: number | null;
        readonly unit: 'Ohm';
        readonly ohmsPerCount: .01 | .1 | undefined;
    };
    readonly weight?: Quantity;
    readonly height?: Quantity;
}
export interface BodyCompositionLayout {
    readonly impedanceOhmsPerCount?: .01 | .1;
}
/** One native fragment, not a silently merged full composition. Multiple Packet Measurement flag remains explicit. */
export declare function decodeBodyComposition(data: DataView, layout?: BodyCompositionLayout, receivedTimeMs?: number): BodyCompositionReading;
export interface BodyCompositionFeatures {
    readonly kind: 'body-composition';
    readonly supported: number;
    readonly weightResolutionCode: number;
    readonly heightResolutionCode: number;
}
export declare function decodeBodyCompositionFeatures(data: DataView): BodyCompositionFeatures;
