/** Generated from mdpnp/mdpnp@ea30b5d9ea91292353c36e87852dff84c32a3e23 ice.idl. BSD-2-Clause,MD PnP Program. See schema/LICENSE. */
/** Native ice::UniqueDeviceIdentifier;source field order,bounds and key annotations are retained in the bundled schema. */
export type OpenIceUniqueDeviceIdentifier = string;
/** Native ice::MetricIdentifier;source field order,bounds and key annotations are retained in the bundled schema. */
export type OpenIceMetricIdentifier = string;
/** Native ice::VendorMetricIdentifier;source field order,bounds and key annotations are retained in the bundled schema. */
export type OpenIceVendorMetricIdentifier = string;
/** Native ice::InstanceIdentifier;source field order,bounds and key annotations are retained in the bundled schema. */
export type OpenIceInstanceIdentifier = number;
/** Native ice::UnitIdentifier;source field order,bounds and key annotations are retained in the bundled schema. */
export type OpenIceUnitIdentifier = string;
/** Native ice::LongString;source field order,bounds and key annotations are retained in the bundled schema. */
export type OpenIceLongString = string;
/** Native ice::ValidTargets;source field order,bounds and key annotations are retained in the bundled schema. */
export type OpenIceValidTargets = readonly (OpenIceLongString)[];
/** Native ice::ImageData;source field order,bounds and key annotations are retained in the bundled schema. */
export type OpenIceImageData = Uint8Array;
/** Native ice::Values;source field order,bounds and key annotations are retained in the bundled schema. */
export type OpenIceValues = Float32Array;
/** Native ice::ConnectionState;source field order,bounds and key annotations are retained in the bundled schema. */
export declare const openIceConnectionState: {
    readonly Initial: 0;
    readonly Connected: 1;
    readonly Connecting: 2;
    readonly Negotiating: 3;
    readonly Terminal: 4;
};
export type OpenIceConnectionState = (typeof openIceConnectionState)[keyof typeof openIceConnectionState];
/** Native ice::ConnectionType;source field order,bounds and key annotations are retained in the bundled schema. */
export declare const openIceConnectionType: {
    readonly Serial: 0;
    readonly Simulated: 1;
    readonly Network: 2;
};
export type OpenIceConnectionType = (typeof openIceConnectionType)[keyof typeof openIceConnectionType];
/** Native ice::LimitType;source field order,bounds and key annotations are retained in the bundled schema. */
export declare const openIceLimitType: {
    readonly low_limit: 0;
    readonly high_limit: 1;
};
export type OpenIceLimitType = (typeof openIceLimitType)[keyof typeof openIceLimitType];
/** Native ice::AlarmPriority;source field order,bounds and key annotations are retained in the bundled schema. */
export declare const openIceAlarmPriority: {
    readonly low: 0;
    readonly medium: 1;
    readonly high: 2;
};
export type OpenIceAlarmPriority = (typeof openIceAlarmPriority)[keyof typeof openIceAlarmPriority];
/** Native signed int32 sec/nanosec fields. No normalization or clock synchronization; openIceTimeNs explicitly validates canonical nanoseconds. */
export interface OpenIceTime {
    /** Signed int32 native seconds;epoch/clock validity is source-owned. */
    readonly sec: number;
    /** Signed int32 native nanosecond component. Retained even if noncanonical;explicit time conversion validates0..999999999. */
    readonly nanosec: number;
}
/** Native ice::HeartBeat;source field order,bounds and key annotations are retained in the bundled schema. */
export interface OpenIceHeartBeat {
    /** DDS instance key. Native device UDI;not an authenticated identity or inferred patient association. */
    readonly unique_device_identifier: OpenIceUniqueDeviceIdentifier;
    /** string maximum 32. */
    readonly type: string;
}
/** Native ice::TimeSync;source field order,bounds and key annotations are retained in the bundled schema. */
export interface OpenIceTimeSync {
    /** DDS instance key. Native ice::UniqueDeviceIdentifier. */
    readonly heartbeat_source: OpenIceUniqueDeviceIdentifier;
    /** DDS instance key. Native ice::UniqueDeviceIdentifier. */
    readonly heartbeat_recipient: OpenIceUniqueDeviceIdentifier;
    /** Native ice::Time_t. */
    readonly source_source_timestamp: OpenIceTime;
    /** Native ice::Time_t. */
    readonly recipient_receipt_timestamp: OpenIceTime;
}
/** Native ice::Image;source field order,bounds and key annotations are retained in the bundled schema. */
export interface OpenIceImage {
    /** string maximum 64. */
    readonly content_type: string;
    /** Native ice::ImageData. */
    readonly image: OpenIceImageData;
}
/** Native device identity and opaque MIME/image icon bytes. Content is never rendered or executed. */
export interface OpenIceDeviceIdentity {
    /** DDS instance key. Native device UDI;not an authenticated identity or inferred patient association. */
    readonly unique_device_identifier: OpenIceUniqueDeviceIdentifier;
    /** Native ice::LongString. */
    readonly manufacturer: OpenIceLongString;
    /** Native ice::LongString. */
    readonly model: OpenIceLongString;
    /** Native ice::LongString. */
    readonly serial_number: OpenIceLongString;
    /** Opaque MIME-described native icon. Never rendered,decoded or fetched automatically. */
    readonly icon: OpenIceImage;
    /** string maximum 128. */
    readonly build: string;
    /** string maximum 128. */
    readonly operating_system: string;
}
/** Native ice::DeviceConnectivity;source field order,bounds and key annotations are retained in the bundled schema. */
export interface OpenIceDeviceConnectivity {
    /** DDS instance key. Native device UDI;not an authenticated identity or inferred patient association. */
    readonly unique_device_identifier: OpenIceUniqueDeviceIdentifier;
    /** Native ice::ConnectionState. */
    readonly state: OpenIceConnectionState;
    /** Native ice::ConnectionType. */
    readonly type: OpenIceConnectionType;
    /** Native ice::LongString. */
    readonly info: OpenIceLongString;
    /** Up to128 native UTF-32 target strings. Informational;not connection/control authorization. */
    readonly valid_targets: OpenIceValidTargets;
    /** string maximum 16. */
    readonly comPort: string;
}
/** Native ice::MDSConnectivity;source field order,bounds and key annotations are retained in the bundled schema. */
export interface OpenIceMDSConnectivity {
    /** DDS instance key. Native device UDI;not an authenticated identity or inferred patient association. */
    readonly unique_device_identifier: OpenIceUniqueDeviceIdentifier;
    /** Published native partition text;does not change this connection or grant access. */
    readonly partition: string;
}
/** Native ice::MDSConnectivityObjective;source field order,bounds and key annotations are retained in the bundled schema. */
export interface OpenIceMDSConnectivityObjective {
    /** DDS instance key. Native device UDI;not an authenticated identity or inferred patient association. */
    readonly unique_device_identifier: OpenIceUniqueDeviceIdentifier;
    /** Published native partition text;does not change this connection or grant access. */
    readonly partition: string;
}
/** Sensor observation,usually <=3 Hz. Includes all five native key fields,device time and presentation time. value is float32,including exceptional values. */
export interface OpenIceNumeric {
    /** DDS instance key. Native device UDI;not an authenticated identity or inferred patient association. */
    readonly unique_device_identifier: OpenIceUniqueDeviceIdentifier;
    /** DDS instance key. Native ISO/IEEE11073/Rosetta nomenclature string. No unit or physiological conversion is implied. */
    readonly metric_id: OpenIceMetricIdentifier;
    /** DDS instance key. Native vendor nomenclature;may be empty. Retained even when not part of older pragma key lists. */
    readonly vendor_metric_id: OpenIceVendorMetricIdentifier;
    /** DDS instance key. Signed int32 sensor disambiguator;negative values and nonzero numbering are not normalized. */
    readonly instance_id: OpenIceInstanceIdentifier;
    /** DDS instance key. Native unit nomenclature string. Kept alongside the measurement,without automatic SI conversion. */
    readonly unit_id: OpenIceUnitIdentifier;
    /** float. */
    readonly value: number;
    /** Device-provided clock,distinct from presentation_time and DDS SampleInfo timestamps. SampleArray timestamps mark the block END. */
    readonly device_time: OpenIceTime;
    /** Native OpenICE presentation clock;no synchronization or UTC validity is established. */
    readonly presentation_time: OpenIceTime;
}
/** Waveform block,usually >3 Hz. Native frequency is signed int32,not guaranteed positive. OpenICE specifies device/source timestamps at the END of the array. No automatic start-time conversion. */
export interface OpenIceSampleArray {
    /** DDS instance key. Native device UDI;not an authenticated identity or inferred patient association. */
    readonly unique_device_identifier: OpenIceUniqueDeviceIdentifier;
    /** DDS instance key. Native ISO/IEEE11073/Rosetta nomenclature string. No unit or physiological conversion is implied. */
    readonly metric_id: OpenIceMetricIdentifier;
    /** DDS instance key. Native vendor nomenclature;may be empty. Retained even when not part of older pragma key lists. */
    readonly vendor_metric_id: OpenIceVendorMetricIdentifier;
    /** DDS instance key. Signed int32 sensor disambiguator;negative values and nonzero numbering are not normalized. */
    readonly instance_id: OpenIceInstanceIdentifier;
    /** DDS instance key. Native unit nomenclature string. Kept alongside the measurement,without automatic SI conversion. */
    readonly unit_id: OpenIceUnitIdentifier;
    /** DDS instance key. Signed native sample frequency;do not derive spacing when zero/negative. This is also a SampleArray DDS key. */
    readonly frequency: number;
    /** Owned float32 waveform sequence,maximum1024 values. Native order and exceptional float values retained;not serialized CDR bytes. */
    readonly values: OpenIceValues;
    /** Device-provided clock,distinct from presentation_time and DDS SampleInfo timestamps. SampleArray timestamps mark the block END. */
    readonly device_time: OpenIceTime;
    /** Native OpenICE presentation clock;no synchronization or UTC validity is established. */
    readonly presentation_time: OpenIceTime;
}
/** Native ice::InfusionObjective;source field order,bounds and key annotations are retained in the bundled schema. */
export interface OpenIceInfusionObjective {
    /** DDS instance key. Native device UDI;not an authenticated identity or inferred patient association. */
    readonly unique_device_identifier: OpenIceUniqueDeviceIdentifier;
    /** Native ice::LongString. */
    readonly requestor: OpenIceLongString;
    /** boolean. */
    readonly stopInfusion: boolean;
    /** long. */
    readonly head: number;
}
/** Native ice::InfusionProgram;source field order,bounds and key annotations are retained in the bundled schema. */
export interface OpenIceInfusionProgram {
    /** DDS instance key. Native device UDI;not an authenticated identity or inferred patient association. */
    readonly unique_device_identifier: OpenIceUniqueDeviceIdentifier;
    /** Native ice::LongString. */
    readonly requestor: OpenIceLongString;
    /** long. */
    readonly head: number;
    /** float. */
    readonly infusionRate: number;
    /** float. */
    readonly VTBI: number;
    /** float. */
    readonly bolusVolume: number;
    /** float. */
    readonly bolusRate: number;
    /** long. */
    readonly seconds: number;
}
/** Native ice::VentModeObjective;source field order,bounds and key annotations are retained in the bundled schema. */
export interface OpenIceVentModeObjective {
    /** DDS instance key. Native device UDI;not an authenticated identity or inferred patient association. */
    readonly unique_device_identifier: OpenIceUniqueDeviceIdentifier;
    /** Native ice::LongString. */
    readonly requestor: OpenIceLongString;
    /** float. */
    readonly newMode: number;
}
/** Native ice::KeyValueObjective;source field order,bounds and key annotations are retained in the bundled schema. */
export interface OpenIceKeyValueObjective {
    /** DDS instance key. Native device UDI;not an authenticated identity or inferred patient association. */
    readonly unique_device_identifier: OpenIceUniqueDeviceIdentifier;
    /** Native ice::LongString. */
    readonly requestor: OpenIceLongString;
    /** Native ice::LongString. */
    readonly paramName: OpenIceLongString;
    /** float. */
    readonly newValue: number;
}
/** Native ice::RequestNKVSettingsObjective;source field order,bounds and key annotations are retained in the bundled schema. */
export interface OpenIceRequestNKVSettingsObjective {
    /** DDS instance key. Native device UDI;not an authenticated identity or inferred patient association. */
    readonly unique_device_identifier: OpenIceUniqueDeviceIdentifier;
    /** Native ice::LongString. */
    readonly requestor: OpenIceLongString;
}
/** Native ice::OximetryAveragingObjective;source field order,bounds and key annotations are retained in the bundled schema. */
export interface OpenIceOximetryAveragingObjective {
    /** DDS instance key. Native device UDI;not an authenticated identity or inferred patient association. */
    readonly unique_device_identifier: OpenIceUniqueDeviceIdentifier;
    /** Native ice::LongString. */
    readonly requestor: OpenIceLongString;
    /** long. */
    readonly newAverageTime: number;
}
/** Native ice::FlowRateObjective;source field order,bounds and key annotations are retained in the bundled schema. */
export interface OpenIceFlowRateObjective {
    /** DDS instance key. Native device UDI;not an authenticated identity or inferred patient association. */
    readonly unique_device_identifier: OpenIceUniqueDeviceIdentifier;
    /** Native ice::LongString. */
    readonly requestor: OpenIceLongString;
    /** float. */
    readonly newFlowRate: number;
}
/** Native ice::BPObjective;source field order,bounds and key annotations are retained in the bundled schema. */
export interface OpenIceBPObjective {
    /** DDS instance key. Native device UDI;not an authenticated identity or inferred patient association. */
    readonly unique_device_identifier: OpenIceUniqueDeviceIdentifier;
    /** Native ice::LongString. */
    readonly requestor: OpenIceLongString;
    /** float. */
    readonly changeBy: number;
}
/** Native ice::BPPauseResumeObjective;source field order,bounds and key annotations are retained in the bundled schema. */
export interface OpenIceBPPauseResumeObjective {
    /** DDS instance key. Native device UDI;not an authenticated identity or inferred patient association. */
    readonly unique_device_identifier: OpenIceUniqueDeviceIdentifier;
    /** Native ice::LongString. */
    readonly requestor: OpenIceLongString;
    /** boolean. */
    readonly running: boolean;
}
/** Deprecated speculative OpenICE status structure. Preserved as published;not a programming/control interface. */
export interface OpenIceInfusionStatus {
    /** DDS instance key. Native device UDI;not an authenticated identity or inferred patient association. */
    readonly unique_device_identifier: OpenIceUniqueDeviceIdentifier;
    /** boolean. */
    readonly infusionActive: boolean;
    /** wstring maximum 128. */
    readonly drug_name: string;
    /** long. */
    readonly drug_mass_mcg: number;
    /** long. */
    readonly solution_volume_ml: number;
    /** long. */
    readonly volume_to_be_infused_ml: number;
    /** long. */
    readonly infusion_duration_seconds: number;
    /** float. */
    readonly infusion_fraction_complete: number;
}
/** Native ice::AlarmLimit;source field order,bounds and key annotations are retained in the bundled schema. */
export interface OpenIceAlarmLimit {
    /** DDS instance key. Native device UDI;not an authenticated identity or inferred patient association. */
    readonly unique_device_identifier: OpenIceUniqueDeviceIdentifier;
    /** DDS instance key. Native ISO/IEEE11073/Rosetta nomenclature string. No unit or physiological conversion is implied. */
    readonly metric_id: OpenIceMetricIdentifier;
    /** DDS instance key. Native ice::LimitType. */
    readonly limit_type: OpenIceLimitType;
    /** Native ice::UnitIdentifier. */
    readonly unit_identifier: OpenIceUnitIdentifier;
    /** float. */
    readonly value: number;
}
/** Native ice::GlobalAlarmLimitObjective;source field order,bounds and key annotations are retained in the bundled schema. */
export interface OpenIceGlobalAlarmLimitObjective {
    /** DDS instance key. Native ISO/IEEE11073/Rosetta nomenclature string. No unit or physiological conversion is implied. */
    readonly metric_id: OpenIceMetricIdentifier;
    /** DDS instance key. Native ice::LimitType. */
    readonly limit_type: OpenIceLimitType;
    /** Native ice::UnitIdentifier. */
    readonly unit_identifier: OpenIceUnitIdentifier;
    /** float. */
    readonly value: number;
}
/** Native ice::LocalAlarmLimitObjective;source field order,bounds and key annotations are retained in the bundled schema. */
export interface OpenIceLocalAlarmLimitObjective {
    /** DDS instance key. Native device UDI;not an authenticated identity or inferred patient association. */
    readonly unique_device_identifier: OpenIceUniqueDeviceIdentifier;
    /** DDS instance key. Native ISO/IEEE11073/Rosetta nomenclature string. No unit or physiological conversion is implied. */
    readonly metric_id: OpenIceMetricIdentifier;
    /** DDS instance key. Native ice::LimitType. */
    readonly limit_type: OpenIceLimitType;
    /** Native ice::UnitIdentifier. */
    readonly unit_identifier: OpenIceUnitIdentifier;
    /** float. */
    readonly value: number;
}
/** Native ice::DeviceAlertCondition;source field order,bounds and key annotations are retained in the bundled schema. */
export interface OpenIceDeviceAlertCondition {
    /** DDS instance key. Native device UDI;not an authenticated identity or inferred patient association. */
    readonly unique_device_identifier: OpenIceUniqueDeviceIdentifier;
    /** string maximum 256. */
    readonly alert_state: string;
}
/** Native ice::Alert;source field order,bounds and key annotations are retained in the bundled schema. */
export interface OpenIceAlert {
    /** DDS instance key. Native device UDI;not an authenticated identity or inferred patient association. */
    readonly unique_device_identifier: OpenIceUniqueDeviceIdentifier;
    /** DDS instance key. string maximum 256. */
    readonly identifier: string;
    /** string maximum 256. */
    readonly text: string;
}
/** Explicitly selected native MRN/name topic. No relationship to a device UDI is inferred. */
export interface OpenIcePatient {
    /** DDS instance key. string maximum 16. */
    readonly mrn: string;
    /** wstring maximum 256. */
    readonly given_name: string;
    /** wstring maximum 256. */
    readonly family_name: string;
}
export interface OpenIceTopicTypes {
    readonly HeartBeat: OpenIceHeartBeat;
    readonly TimeSync: OpenIceTimeSync;
    readonly DeviceIdentity: OpenIceDeviceIdentity;
    readonly DeviceConnectivity: OpenIceDeviceConnectivity;
    readonly MDSConnectivity: OpenIceMDSConnectivity;
    readonly Numeric: OpenIceNumeric;
    readonly SampleArray: OpenIceSampleArray;
    readonly InfusionStatus: OpenIceInfusionStatus;
    readonly AlarmLimit: OpenIceAlarmLimit;
    readonly DeviceAlertCondition: OpenIceDeviceAlertCondition;
    readonly PatientAlert: OpenIceAlert;
    readonly TechnicalAlert: OpenIceAlert;
    readonly Patient: OpenIcePatient;
}
export type OpenIceTopic = keyof OpenIceTopicTypes;
/** Exact disposed-instance key fields;measurement values are never available as disposed keys. */
export interface OpenIceTopicKeys {
    readonly HeartBeat: Pick<OpenIceHeartBeat, "unique_device_identifier">;
    readonly TimeSync: Pick<OpenIceTimeSync, "heartbeat_source" | "heartbeat_recipient">;
    readonly DeviceIdentity: Pick<OpenIceDeviceIdentity, "unique_device_identifier">;
    readonly DeviceConnectivity: Pick<OpenIceDeviceConnectivity, "unique_device_identifier">;
    readonly MDSConnectivity: Pick<OpenIceMDSConnectivity, "unique_device_identifier">;
    readonly Numeric: Pick<OpenIceNumeric, "unique_device_identifier" | "metric_id" | "vendor_metric_id" | "instance_id" | "unit_id">;
    readonly SampleArray: Pick<OpenIceSampleArray, "unique_device_identifier" | "metric_id" | "vendor_metric_id" | "instance_id" | "unit_id" | "frequency">;
    readonly InfusionStatus: Pick<OpenIceInfusionStatus, "unique_device_identifier">;
    readonly AlarmLimit: Pick<OpenIceAlarmLimit, "unique_device_identifier" | "metric_id" | "limit_type">;
    readonly DeviceAlertCondition: Pick<OpenIceDeviceAlertCondition, "unique_device_identifier">;
    readonly PatientAlert: Pick<OpenIceAlert, "unique_device_identifier" | "identifier">;
    readonly TechnicalAlert: Pick<OpenIceAlert, "unique_device_identifier" | "identifier">;
    readonly Patient: Pick<OpenIcePatient, "mrn">;
}
