import type { createDexcomDataClient, DexcomWindow } from './cloud/dexcom.js';
/** Dexcom EGVs preserve device/display clocks, units, trend and out-of-range status. Values are not converted or used as treatment advice. */
export declare function dexcomDevice(client: ReturnType<typeof createDexcomDataClient>): Readonly<{
    id: string;
    transport: 'cloud';
    api: Readonly<{
        egvs: (w: DexcomWindow) => Promise<import("./cloud/expected-dexcom.js").DexcomWireResponses['getEstimatedGlucoseValuesV3'] & import("./cloud/dexcom.js").DexcomEnvelope>;
        events: (w: DexcomWindow) => Promise<import("./cloud/expected-dexcom.js").DexcomWireResponses['getEventsV3'] & import("./cloud/dexcom.js").DexcomEnvelope>;
        calibrations: (w: DexcomWindow) => Promise<import("./cloud/expected-dexcom.js").DexcomWireResponses['getCalibrationsV3'] & import("./cloud/dexcom.js").DexcomEnvelope>;
        alerts: (w: DexcomWindow) => Promise<import("./cloud/expected-dexcom.js").DexcomWireResponses['getAlertsEventsV3'] & import("./cloud/dexcom.js").DexcomEnvelope>;
        devices: () => Promise<import("./cloud/expected-dexcom.js").DexcomWireResponses['getDevicesV3'] & import("./cloud/dexcom.js").DexcomEnvelope>;
        dataRange: (p?: {
            readonly lastSyncTime?: string;
        }) => Promise<import("./cloud/expected-dexcom.js").DexcomWireResponses['getDataRangeV3'] & {
            [key: string]: import("../../cloud/types.js").Json;
        }>;
    }>;
    setup: () => {
        readonly status: 'ready';
        readonly session: Readonly<{
            egvs: (w: DexcomWindow) => Promise<import("./cloud/expected-dexcom.js").DexcomWireResponses['getEstimatedGlucoseValuesV3'] & import("./cloud/dexcom.js").DexcomEnvelope>;
            events: (w: DexcomWindow) => Promise<import("./cloud/expected-dexcom.js").DexcomWireResponses['getEventsV3'] & import("./cloud/dexcom.js").DexcomEnvelope>;
            calibrations: (w: DexcomWindow) => Promise<import("./cloud/expected-dexcom.js").DexcomWireResponses['getCalibrationsV3'] & import("./cloud/dexcom.js").DexcomEnvelope>;
            alerts: (w: DexcomWindow) => Promise<import("./cloud/expected-dexcom.js").DexcomWireResponses['getAlertsEventsV3'] & import("./cloud/dexcom.js").DexcomEnvelope>;
            devices: () => Promise<import("./cloud/expected-dexcom.js").DexcomWireResponses['getDevicesV3'] & import("./cloud/dexcom.js").DexcomEnvelope>;
            dataRange: (p?: {
                readonly lastSyncTime?: string;
            }) => Promise<import("./cloud/expected-dexcom.js").DexcomWireResponses['getDataRangeV3'] & {
                [key: string]: import("../../cloud/types.js").Json;
            }>;
        }>;
    };
    getGlucose: (window: DexcomWindow) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/expected-dexcom.js").DexcomWirecom_dexcom_partner_api_models_proto_v3_egv_EGVWrapper & import("./cloud/dexcom.js").DexcomEnvelope, import("./cloud/expected-dexcom.js").DexcomWirecom_dexcom_partner_api_models_proto_v3_egv_EGVWrapper & import("./cloud/dexcom.js").DexcomEnvelope, import("../../api/types.js").HealthStandardProjection>>;
    getEvents: (window: DexcomWindow) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/expected-dexcom.js").DexcomWirecom_dexcom_partner_api_models_proto_v3_event_EventsWrapper & import("./cloud/dexcom.js").DexcomEnvelope, import("./cloud/expected-dexcom.js").DexcomWirecom_dexcom_partner_api_models_proto_v3_event_EventsWrapper & import("./cloud/dexcom.js").DexcomEnvelope, import("../../api/types.js").HealthStandardProjection>>;
    getDevices: () => Promise<import("../../api/types.js").HealthPayload<import("./cloud/expected-dexcom.js").DexcomWirecom_dexcom_partner_api_models_proto_v3_device_DeviceWrapper & import("./cloud/dexcom.js").DexcomEnvelope, import("./cloud/expected-dexcom.js").DexcomWirecom_dexcom_partner_api_models_proto_v3_device_DeviceWrapper & import("./cloud/dexcom.js").DexcomEnvelope, import("../../api/types.js").HealthStandardProjection>>;
}>;
