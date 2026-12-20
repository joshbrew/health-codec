import type { AirthingsConsumerClient, AirthingsConsumerSensor, AirthingsConsumerDevice } from './consumer.js';
import type { AirthingsBusinessClient } from './business-types.js';
/** Host-observed sensorType bindings avoid guessing Consumer sensor names. Units stay native. */
export interface AirthingsConsumerSensorBindings {
    readonly temperature: string;
    readonly pressure: string;
}
/** Familiar ambient getters with the full native client on .api. The selected serial and bindings are fixed by the host. */
export declare function airthingsConsumerDevice(client: AirthingsConsumerClient, serialNumber: string, bindings: AirthingsConsumerSensorBindings): Readonly<{
    id: 'airthings-consumer';
    transport: "cloud";
    api: AirthingsConsumerClient;
    setup: () => {
        readonly status: 'ready';
        readonly session: AirthingsConsumerClient;
    };
    getDevices: () => Promise<import("../../../api/types.js").HealthPayload<import("./consumer.js").AirthingsConsumerDevices, import("./consumer.js").AirthingsConsumerDevices, import("../../../api/types.js").HealthStandardProjection>>;
    getProfile: () => Promise<import("../../../api/types.js").HealthPayload<{
        devices: AirthingsConsumerDevice[];
    }, import("./consumer.js").AirthingsConsumerDevices, never>>;
    getTemperature: () => Promise<import("../../../api/types.js").HealthPayload<{
        serialNumber: string;
        sensorType: string;
        present: boolean;
        sensors: AirthingsConsumerSensor[];
    }, import("./consumer.js").AirthingsConsumerPage, never>>;
    getPressure: () => Promise<import("../../../api/types.js").HealthPayload<{
        serialNumber: string;
        sensorType: string;
        present: boolean;
        sensors: AirthingsConsumerSensor[];
    }, import("./consumer.js").AirthingsConsumerPage, never>>;
}>;
/** Business temp/pressure fields are documented. Absent values stay absent;no unsupported sensor is fabricated. */
export declare function airthingsBusinessDevice(client: AirthingsBusinessClient, serialNumber: string): Readonly<{
    id: 'airthings-business';
    transport: "cloud";
    api: AirthingsBusinessClient;
    setup: () => {
        readonly status: 'ready';
        readonly session: AirthingsBusinessClient;
    };
    getDevices: () => Promise<import("../../../api/types.js").HealthPayload<import("./business-types.js").AirthingsBusinessGetDevicesResponse_enriched, import("./business-types.js").AirthingsBusinessGetDevicesResponse_enriched, import("../../../api/types.js").HealthStandardProjection>>;
    getProfile: () => Promise<import("../../../api/types.js").HealthPayload<import("./business-types.js").AirthingsBusinessGetDeviceDetailedResponse_enriched, import("./business-types.js").AirthingsBusinessGetDeviceDetailedResponse_enriched, import("../../../api/types.js").HealthStandardProjection>>;
    getTemperature: () => Promise<import("../../../api/types.js").HealthPayload<{
        present: boolean;
        value: number | null | undefined;
        unit: "degC" | "hPa";
    }, import("./business-types.js").AirthingsBusinessLatestSampleResponse_enriched, never>>;
    getPressure: () => Promise<import("../../../api/types.js").HealthPayload<{
        present: boolean;
        value: number | null | undefined;
        unit: "degC" | "hPa";
    }, import("./business-types.js").AirthingsBusinessLatestSampleResponse_enriched, never>>;
}>;
