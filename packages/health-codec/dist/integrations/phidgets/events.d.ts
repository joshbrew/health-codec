import { type PhidgetKind, type PhidgetEvent, type PhidgetScalarEvent, type PhidgetConfiguration } from "./types.js";
export declare const phidgetKinds: readonly ["VoltageRatioInput", "VoltageInput", "CurrentInput", "TemperatureSensor", "PressureSensor", "Accelerometer", "Gyroscope", "Magnetometer", "Spatial"];
export declare const phidgetEvents: Readonly<{
    readonly VoltageRatioInput: {
        readonly onVoltageRatioChange: "voltageRatio";
        readonly onSensorChange: "sensorValue";
    };
    readonly VoltageInput: {
        readonly onVoltageChange: "voltage";
        readonly onSensorChange: "sensorValue";
    };
    readonly CurrentInput: {
        readonly onCurrentChange: "current";
    };
    readonly TemperatureSensor: {
        readonly onTemperatureChange: "temperature";
    };
    readonly PressureSensor: {
        readonly onPressureChange: "pressure";
    };
    readonly Accelerometer: {
        readonly onAccelerationChange: "accelerometer";
    };
    readonly Gyroscope: {
        readonly onAngularRateUpdate: "gyroscope";
    };
    readonly Magnetometer: {
        readonly onMagneticFieldChange: "magnetometer";
    };
    readonly Spatial: {
        readonly onSpatialData: "spatial";
        readonly onAlgorithmData: "quaternion";
    };
}>;
export declare const phidgetTriggers: Readonly<{
    readonly VoltageRatioInput: "voltageRatioChangeTrigger";
    readonly VoltageInput: "voltageChangeTrigger";
    readonly CurrentInput: "currentChangeTrigger";
    readonly TemperatureSensor: "temperatureChangeTrigger";
    readonly PressureSensor: "pressureChangeTrigger";
    readonly Accelerometer: "accelerationChangeTrigger";
    readonly Magnetometer: "magneticFieldChangeTrigger";
}>;
export declare function phidgetInteger(n: number, min?: number, max?: number): number;
export declare function snapshotPhidgetConfiguration(kind: PhidgetKind, input: PhidgetConfiguration): PhidgetConfiguration;
/** Pure callback snapshot. Raw callback tuple shapes/numbers and native sensor UnitInfo remain available;no byte/protocol or clock conversion claim. */
export declare function snapshotPhidgetEvent(event: PhidgetEvent["event"], args: readonly unknown[], sequence: number, receivedTimeMs: number): PhidgetEvent;
export declare function scalarEvents(kind: PhidgetKind, configuration: PhidgetConfiguration): readonly PhidgetScalarEvent[];
