import type { XmlNode } from "../../files/xml.js";
/** Root object that comprises the capability description of the represented MDSs in pm:MdDescription (descriptive part) as well as the current state in pm:MdState (state part). */
export interface SdcPmMdib {
    readonly type: "pm:Mdib";
    readonly attributes: {
        /** The unique change version number of the MDIB. The implied value of the initial version SHALL be "0". */
        readonly "MdibVersion"?: SdcPmVersionCounter;
        /** SequenceId identifies a sequence within the context of ./@InstanceId.
         *
         * __R5029: SequenceId SHALL be compared per RFC 3986 Section 6.2.1 Simple String Comparison [RFC3986].__ */
        readonly "SequenceId": string;
        /** Value that indicates an instantiation counter.
         *
         * __R5004: If InstanceId is used, it SHALL be incremented by a positive value (>= 1) when the SequenceId has changed.__
         *
         * NOTE—This occurs each time the POC MEDICAL DEVICE has gone down, lost state, and came back up again.
         *
         * __R5005: InstanceId SHOULD NOT be incremented otherwise than defined in R5004.__
         *
         * NOTE 1—Means to set this value include, but are not limited to:
         *
         * - A counter that is incremented on each cold boot
         * - The boot time of the POC MEDICAL DEVICE, expressed as seconds elapsed since midnight January 1, 1970
         *
         * NOTE 2—The MDIB version's instance id is different to the pm:InstanceIdentifier data type. */
        readonly "InstanceId"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        readonly "MdDescription"?: SdcPmMdDescription;
        readonly "MdState"?: SdcPmMdState;
    };
}
/** MdDescription is the root container to represent the descriptive part of the MDIB. The descriptive part describes the capabilities provided by a POC MEDICAL DEVICE, e.g., which measurements, alerts and settings it provides. As the descriptive part does not change as frequently as the state part, it is well-known as the (almost) static part of the MDIB. The MdDescription's counterpart is pm:MdState. */
export interface SdcPmMdDescription {
    readonly type: "pm:MdDescription";
    readonly attributes: {
        /** Version number of the description. The version number is incremented by one every time the descriptive part changes. The implied value SHALL be "0". */
        readonly "DescriptionVersion"?: SdcPmVersionCounter;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** List of MDSs that are contained in the MDIB. */
        readonly "Mds": readonly (SdcPmMdsDescriptor)[];
    };
}
/** MdState is the root container to represent the state part of the MDIB. The state part describes the values provided by a POC MEDICAL DEVICE, e.g., which measurement or alert values as well as patient demographics it provides. As the state part most often changes very frequently, it is well-known as the dynamic part of the MDIB. The MdState's counterpart is pm:MdDescription. */
export interface SdcPmMdState {
    readonly type: "pm:MdState";
    readonly attributes: {
        /** Version number of the states. The version number is incremented by one every time the state part changes. The implied value SHALL be "0". */
        readonly "StateVersion"?: SdcPmVersionCounter;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** List of states that describe the volatile status of the objects in the MDIB. */
        readonly "State": readonly (SdcPmAbstractState | SdcPmAbstractMultiState | SdcPmAbstractDeviceComponentState | SdcPmAbstractComplexDeviceComponentState | SdcPmMdsState | SdcPmVmdState | SdcPmChannelState | SdcPmAbstractAlertState | SdcPmAlertSystemState | SdcPmAlertConditionState | SdcPmLimitAlertConditionState | SdcPmAlertSignalState | SdcPmAbstractMetricState | SdcPmNumericMetricState | SdcPmStringMetricState | SdcPmEnumStringMetricState | SdcPmRealTimeSampleArrayMetricState | SdcPmDistributionSampleArrayMetricState | SdcPmScoState | SdcPmAbstractOperationState | SdcPmSetValueOperationState | SdcPmSetStringOperationState | SdcPmActivateOperationState | SdcPmSetContextStateOperationState | SdcPmSetMetricStateOperationState | SdcPmSetComponentStateOperationState | SdcPmSetAlertStateOperationState | SdcPmClockState | SdcPmBatteryState | SdcPmSystemContextState | SdcPmAbstractContextState | SdcPmPatientContextState | SdcPmLocationContextState | SdcPmWorkflowContextState | SdcPmOperatorContextState | SdcPmMeansContextState | SdcPmEnsembleContextState)[];
    };
}
/** Level of validity of a measured value. */
export type SdcPmMeasurementValidity = "Vld" | "Vldated" | "Ong" | "Qst" | "Calib" | "Inv" | "Oflw" | "Uflw" | "NA";
/** An unsigned 64-bit integer value that represents a timestamp.
 *
 * __R5001: A timestamp SHALL count the milliseconds between the current time and midnight, January 1, 1970 UTC without leap seconds.__
 *
 * __R5002: Timestamps are an optional feature of the MDIB. If anywhere in the MDIB a timestamp is used, the SERVICE PROVIDER SHALL provide a pm:ClockDescriptor ELEMENT.__
 *
 * NOTE 1—Typically all systems assume that a day has 86400 seconds.
 * NOTE 2—While the unit of time of pm:Timestamp is a millisecond, the granularity of the value depends on the hardware/software system and might be larger (e.g., tens of milliseconds). */
export type SdcPmTimestamp = string;
/** A version counter to provide versionized MDIB objects. The initial value of a version counter SHALL be "0".
 *
 * __R5003: VersionCounter values SHALL never be decremented.__ */
export type SdcPmVersionCounter = string;
/** In contrast to pm:VersionCounter, ReferencedVersion does not represent a version of an MDIB object, but a reference to a particular version of an MDIB object. */
export type SdcPmReferencedVersion = string;
/** CodeIdentifier defines an arbitrary CODE identifier with a minimum length of 1 character. */
export type SdcPmCodeIdentifier = string;
/** SymbolicCodeName is a symbolic, programmatic form of a pm:CodeIdentifier term.
 *
 * NOTE—SymbolicCodeName is the equivalent of the Reference ID attribute that is defined in IEEE 11073-10101. */
export type SdcPmSymbolicCodeName = string;
/** LocalizedTextRef defines a reference to a localized text. */
export type SdcPmLocalizedTextRef = string;
/** Content restriction for pm:LocalizedText ELEMENTs. */
export type SdcPmLocalizedTextContent = string;
/** LocalizedTextWidth indicates the width of a localized text based on the number of fullwidth characters in order to allow a SERVICE CONSUMER an effective filtering and querying for translations.
 *
 * In the following, a line is defined as the content of the text from either the beginning of the text or the beginning of a previous line until the next occurance of period mark, question mark, exclamation mark, or paragraph. */
export type SdcPmLocalizedTextWidth = "xs" | "s" | "m" | "l" | "xl" | "xxl";
/** LocalizedText is a bundled ELEMENT to reference texts in different languages or to provide a text in a specific language.
 *
 * The goal of text references is to shrink the overall size of the MDIB by only providing a single reference to a text file that translates a text into multiple languages instead of flooding the MDIB with all translated texts. Referenced texts can be requested by the LOCALIZATION SERVICE. If no LOCALIZATION SERVICE exist, the application can make use of LocalizedText to represent a text in a single language.
 *
 * __R5047: If ./@Lang and ./@Ref are present, then the text SHALL be only available in the language specified by ./@Lang.__
 *
 * __R5048: If ./@Lang is present and ./@Ref is not present, then ./@Lang SHALL specify the language of the LocalizedText's content. The Text is not available through the LOCALIZATION SERVICE.__
 *
 * __R5049: If ./@Lang is not present and ./@Ref is present, then the text SHALL be available through the LOCALIZATION SERVICE.__
 *
 * __R5050: If ./@Lang and ./@Ref are not present, then the language of the LocalizedText's content is unknown. The text SHALL NOT be available through the LOCALIZATION SERVICE.__ */
export interface SdcPmLocalizedText {
    readonly type: "pm:LocalizedText";
    readonly attributes: {
        /** References a text in a localized text file.
         *
         * Text references SHALL be unique regardless of any HANDLE name. */
        readonly "Ref"?: SdcPmLocalizedTextRef;
        /** Lang specifies the language of the localized text. */
        readonly "Lang"?: string;
        /** Version defines the current revision of the referenced text in the localized text file.
         *
         * __R5006: Texts might change over time, but references are per definition unique and typically do not change. To check if a text that is referenced by ./@Ref has changed, pm:LocalizedText SHALL include Version if ./@Ref is set.
         *
         * NOTE—This saves to query a localized text file if the referencing ELEMENT has changed, but the referenced text has not. If Version is not given, a client has to assume that the text changes every time the referencing ELEMENT changes. In this case, the client is encouraged to query the localized text file on each modification.__
         *
         * __R5007: To keep things simple, every translated text in a localized text file that belongs to a particular reference SHALL share the same version number.__
         *
         * NOTE—From this it follows that if Version has changed, every translation of a referenced text is obsolete even if only a single translation has changed. */
        readonly "Version"?: SdcPmReferencedVersion;
        /** Text width as defined in pm:LocalizedTextWidth. */
        readonly "TextWidth"?: SdcPmLocalizedTextWidth;
    };
    readonly elements: {};
    readonly text: string;
}
/** In general, in an interoperability format, objects, attributes, and methods are identified by nomenclature codes. CodedValue offers the ability to represent such nomenclature codes.
 *
 * Two CodedValue objects C1 and C2 are equivalent, if
 *
 * - C1/@Code equals C2/@Code
 * - C1/@CodingSystem equals C2/@CodingSystem, both with expanded default values
 * - C1/@CodingSystemVersion equals C2/@CodingSystemVersion
 * - If there exists a CodedValue object T1 in C1/pm:Translation and a CodedValue object T2 in C2/pm:Translation such that T1 and T2 are equivalent, C1 and T2 are equivalent, or C2 and T1 are equivalent.
 *
 * NOTE 1—In case that ./@CodingSystem is not explicitly defined in CodedValue, it is replaced implicitly by a default identifier. The ./@CodingSystem ATTRIBUTE is then called "expanded".
 * NOTE 2—As prescribed in ./@CodingSystemVersion, a version is set only if a unique version identification by ./@CodingSystem is not possible. Hence, there can be no implicit version mismatch.
 * NOTE 3—Equivalence between CodedValue objects is not necessarily transitive. */
export interface SdcPmCodedValue {
    readonly type: "pm:CodedValue";
    readonly attributes: {
        /** REQUIRED unique identifier of the CODE in the CODING SYSTEM.
         *
         * Example: as "20720" from Block 2, of IEEE 11073-10101:2004, is the id for "MDC_PRESS_AWAY", the context-free CODE (CF_Code10) is "151792" which represents the unique identifier used within IEEE 11073-10101:2004. */
        readonly "Code": SdcPmCodeIdentifier;
        /** Unique identifier of a CODING SYSTEM that pm:CodedValue/@Code originating from.
         *
         * If no CODING SYSTEM is defined, the implied value SHALL be "urn:oid:1.2.840.10004.1.1.1.0.0.1", which refers to ISO/IEC 11073-10101.
         *
         * Example: "urn:oid:1.2.840.10004.1.1.1.0.0.1" for the ISO/IEC 11073-10101. */
        readonly "CodingSystem"?: string;
        /** CodingSystemVersion is a particular version of the CODING SYSTEM defined by pm:CodedValue/@CodingSystem. CodingSystemVersion SHALL be set if multiple versions of the underlying CODING SYSTEM exist and a unique identification of the CODED VALUE is not possible by other means.
         *
         * Example: "20041215" for the ISO/IEC 11073-10101:2004, as it is the release date of the standard's first edition. */
        readonly "CodingSystemVersion"?: string;
        /** See pm:SymbolicCodeName. */
        readonly "SymbolicCodeName"?: SdcPmSymbolicCodeName;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Human-readable name of the CODING SYSTEM that is described by pm:CodedValue/@CodingSystem. */
        readonly "CodingSystemName": readonly (SdcPmLocalizedText)[];
        /** Multiple OPTIONAL human-readable texts that describe the CODE in more detail. */
        readonly "ConceptDescription": readonly (SdcPmLocalizedText)[];
        /** Set of alternative or equivalent representations. */
        readonly "Translation": readonly (SdcPmCodedValueTranslation)[];
    };
}
export interface SdcPmCodedValueTranslation {
    readonly type: "pm:CodedValue_Translation";
    readonly attributes: {
        /** A code as defined by pm:CodedValue/@Code. */
        readonly "Code": SdcPmCodeIdentifier;
        /** A coding system as defined by pm:CodedValue/@CodingSystem. */
        readonly "CodingSystem"?: string;
        /** A coding system version as defined by pm:CodedValue/@CodingSystemVersion. */
        readonly "CodingSystemVersion"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
    };
}
/** An identifier that uniquely identifies a thing or object.
 *
 * Examples: object identifiers for medical record numbers, order ids, location ids, etc. InstanceIdentifier is defined in accordance to [InstanceIdentifier].
 *
 * ./@Root and ./@Extension of an instance identifier do not identify the type of the object being identified, or the type of the association between the object and the identifier - they only form the identifier itself. The identifier type SHALL be expressed by ./Type. */
export interface SdcPmInstanceIdentifier {
    readonly type: "pm:InstanceIdentifier";
    readonly attributes: {
        /** A unique identifier that guarantees the global uniqueness of the instance identifier. Root alone is allowed to build the entire instance identifier.
         *
         * If ./@Extension is present, Root is the unique identifier for the "namespace" of the identifier in ./@Extension.
         *
         * In situations where ./@Extension is known, but Root is not known, the implied value of a non-existent Root SHALL match the value defined in R0135.
         *
         * NOTE—Example: a POC MEDICAL DEVICE with an attached simple bar code scanner could create a new instance identifier with an unknown root and an extension that is set to the bar code number. Root is then applied later in time. */
        readonly "Root"?: SdcPmInstanceIdentifierRoot;
        /** A character string as a unique identifier within the scope of pm:InstanceIdentifier/pm:Root.
         * If a non-null Extension exists, pm:InstanceIdentifier/pm:Root specifies a namespace ("assigning authority" or "identifier type").
         *
         * __R5008: Extension MAY be empty if pm:InstanceIdentifier/pm:Root is the complete unique identifier.__
         *
         * __R5009: If pm:InstanceIdentifier/pm:Root is not a complete unique identifier and Extension is not known, then Extension SHALL be populated with a null-flavor "Unknown".__
         *
         * NOTE—How the null-flavor "Unknown" is encoded, depends on the use-case and type of pm:InstanceIdentifier/pm:Root URI. */
        readonly "Extension"?: SdcPmInstanceIdentifierExtension;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Type designates the type of the instance identifier, e.g., whether it is an MRN, license number, visit number etc.
         *
         * Since it is possible that semantic meaning of an instance identifier is comprehensively conveyed using the encompassing XML ELEMENTs, Type is OPTIONAL. */
        readonly "Type"?: SdcPmCodedValue;
        /** IdentifierName is a localized human-readable name for the namespace represented in ./@Root.
         *
         * NOTE—IdentifierName has no computational value and hence can never modify the meaning of ./@Root. The purpose of IdentifierName is to assist an unaided human interpreter of an instance identifier value to interpret the identifier. Applications ought not to perform any decision-making, matching, filtering or other processing based on this presence or value of this property. It is for display and development assistance only. */
        readonly "IdentifierName": readonly (SdcPmLocalizedText)[];
    };
}
export type SdcPmInstanceIdentifierRoot = string;
export type SdcPmInstanceIdentifierExtension = string;
/** A range of decimal values which provides a lower and an upper bound as well as a step width. */
export interface SdcPmRange {
    readonly type: "pm:Range";
    readonly attributes: {
        /** The including lower bound of the range. */
        readonly "Lower"?: string;
        /** The including upper bound of the range. */
        readonly "Upper"?: string;
        /** The numerical distance between two values in the range of the given upper and lower bound. */
        readonly "StepWidth"?: string;
        /** Maximum relative error in relation to the correct value within the given range. */
        readonly "RelativeAccuracy"?: string;
        /** Maximum absolute error in relation to the correct value within the given range. */
        readonly "AbsoluteAccuracy"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
    };
}
/** Measurement describes a measurement and is used only for stateful object attributes that do not have a reference to a descriptor object.
 *
 * Example: Weight of a patient. */
export interface SdcPmMeasurement {
    readonly type: "pm:Measurement";
    readonly attributes: {
        /** The value of pm:Measurement. */
        readonly "MeasuredValue": string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** The unit (dimension) of pm:Measurement. */
        readonly "MeasurementUnit": SdcPmCodedValue;
    };
}
/** SafetyClassification allows POC MEDICAL DEVICE manufacturers to limit their responsibility for the provided objects that allow informational use or use in clinical functions. It reflects the quality of the respective data from the risk management perspective of the data provider.
 *
 * Enumeration values prefixed with "Med" indicate that the manufacturer has considered a clinical function related to the object in its development process, particularly the risk management, software development, usability, and verification process. */
export type SdcPmSafetyClassification = "Inf" | "MedA" | "MedB" | "MedC";
/** Activation state of a component, i.e., any type that is derived from pm:AbstractComponentState and pm:AbstractMetricState. */
export type SdcPmComponentActivation = "On" | "NotRdy" | "StndBy" | "Off" | "Shtdn" | "Fail";
/** List of regions in which a DEVICE COMPONENT is approved to be operated. If the list does not contain any entries, then the DEVICE COMPONENT is not approved for any region. */
export interface SdcPmApprovedJurisdictions {
    readonly type: "pm:ApprovedJurisdictions";
    readonly attributes: {};
    readonly elements: {
        /** Region in which the DEVICE COMPONENT is approved to be operated.
         *
         * NOTE—See also: https://unstats.un.org/unsd/methodology/m49/ */
        readonly "ApprovedJurisdiction": readonly (SdcPmInstanceIdentifier | SdcPmOperatingJurisdiction)[];
    };
}
/** The current region information that is configured for a component. The preferred root SHOULD be https://unstats.un.org/unsd/methodology/m49, which addresses the "Standard country or area codes for statistical use (M49)". Example: a root of "https://unstats.un.org/unsd/methodology/m49" with an extension value of "276" addresses Germany. */
export interface SdcPmOperatingJurisdiction {
    readonly type: "pm:OperatingJurisdiction";
    readonly attributes: {
        /** A unique identifier that guarantees the global uniqueness of the instance identifier. Root alone is allowed to build the entire instance identifier.
         *
         * If ./@Extension is present, Root is the unique identifier for the "namespace" of the identifier in ./@Extension.
         *
         * In situations where ./@Extension is known, but Root is not known, the implied value of a non-existent Root SHALL match the value defined in R0135.
         *
         * NOTE—Example: a POC MEDICAL DEVICE with an attached simple bar code scanner could create a new instance identifier with an unknown root and an extension that is set to the bar code number. Root is then applied later in time. */
        readonly "Root"?: SdcPmInstanceIdentifierRoot;
        /** A character string as a unique identifier within the scope of pm:InstanceIdentifier/pm:Root.
         * If a non-null Extension exists, pm:InstanceIdentifier/pm:Root specifies a namespace ("assigning authority" or "identifier type").
         *
         * __R5008: Extension MAY be empty if pm:InstanceIdentifier/pm:Root is the complete unique identifier.__
         *
         * __R5009: If pm:InstanceIdentifier/pm:Root is not a complete unique identifier and Extension is not known, then Extension SHALL be populated with a null-flavor "Unknown".__
         *
         * NOTE—How the null-flavor "Unknown" is encoded, depends on the use-case and type of pm:InstanceIdentifier/pm:Root URI. */
        readonly "Extension"?: SdcPmInstanceIdentifierExtension;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Type designates the type of the instance identifier, e.g., whether it is an MRN, license number, visit number etc.
         *
         * Since it is possible that semantic meaning of an instance identifier is comprehensively conveyed using the encompassing XML ELEMENTs, Type is OPTIONAL. */
        readonly "Type"?: SdcPmCodedValue;
        /** IdentifierName is a localized human-readable name for the namespace represented in ./@Root.
         *
         * NOTE—IdentifierName has no computational value and hence can never modify the meaning of ./@Root. The purpose of IdentifierName is to assist an unaided human interpreter of an instance identifier value to interpret the identifier. Applications ought not to perform any decision-making, matching, filtering or other processing based on this presence or value of this property. It is for display and development assistance only. */
        readonly "IdentifierName": readonly (SdcPmLocalizedText)[];
    };
}
/** A HANDLE is used to efficiently identify an object in the MDIB. */
export type SdcPmHandle = string;
/** HandleRef describes a HANDLE reference. It is used to form logical connections to ELEMENTs that possess a pm:Handle ATTRIBUTE.
 *
 * Example: a METRIC state is associated with a METRIC descriptor (pm:AbstractDescriptor/@Handle) by means of an ATTRIBUTE of type pm:HandleRef (see pm:AbstractState/@DescriptorHandle). */
export type SdcPmHandleRef = string;
/** PhysicalConnectorInfo defines a number in order to allow to guide the clinical user for a failure, e.g., in case of a disconnection of a sensor or an ultrasonic handpiece. */
export interface SdcPmPhysicalConnectorInfo {
    readonly type: "pm:PhysicalConnectorInfo";
    readonly attributes: {
        /** Number designates the connector number of the physical connector. */
        readonly "Number"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** A human-readable label that describes the physical connector. */
        readonly "Label": readonly (SdcPmLocalizedText)[];
    };
}
/** AbstractDescriptor defines foundational meta information of any object that is included in the descriptive part of the MDIB. Any descriptor object is derived from pm:AbstractDescriptor. The AbstractDescriptor's counterpart is pm:AbstractState. */
export interface SdcPmAbstractDescriptor {
    readonly type: "pm:AbstractDescriptor";
    readonly attributes: {
        /** The unique HANDLE of the descriptor. The HANDLE can be used by pm:AbstractState to reference the descriptor. */
        readonly "Handle": SdcPmHandle;
        /** DescriptorVersion is incremented by one with every descriptor modification. The implied value for the initial descriptor instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmVersionCounter;
        /** The safety classification of the data that is described with this descriptor. The implied value SHALL be "Inf". */
        readonly "SafetyClassification"?: SdcPmSafetyClassification;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** The descriptor type that provides specific information about the descriptor instance, e.g., an pm:MdsDescriptor that designates an anesthesia workstation. */
        readonly "Type"?: SdcPmCodedValue;
    };
}
/** AbstractState defines foundational meta information of any object that is included in the state part of the MDIB. Any state object is derived from pm:AbstractState. The pm:AbstractState's counterpart is pm:AbstractDescriptor. */
export interface SdcPmAbstractState {
    readonly type: "pm:AbstractState";
    readonly attributes: {
        /** StateVersion is incremented by one with every state modification. The implied value for the initial state instance SHALL be "0". */
        readonly "StateVersion"?: SdcPmVersionCounter;
        /** The HANDLE reference of a descriptor to which the state belongs. */
        readonly "DescriptorHandle": SdcPmHandleRef;
        /** The current version of the descriptor to that the state belongs to. The implied value for the initial state instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmReferencedVersion;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
    };
}
/** AbstractMultiState is derived from pm:AbstractState. In contrast to pm:AbstractState, AbstractMultiState possesses a HANDLE name. The HANDLE name uniquely identifies the state, which is required if the relation to a descriptor is ambiguous. */
export interface SdcPmAbstractMultiState {
    readonly type: "pm:AbstractMultiState";
    readonly attributes: {
        /** StateVersion is incremented by one with every state modification. The implied value for the initial state instance SHALL be "0". */
        readonly "StateVersion"?: SdcPmVersionCounter;
        /** The HANDLE reference of a descriptor to which the state belongs. */
        readonly "DescriptorHandle": SdcPmHandleRef;
        /** The current version of the descriptor to that the state belongs to. The implied value for the initial state instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmReferencedVersion;
        /** A name to uniquely identify the state. */
        readonly "Handle": SdcPmHandle;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** A CODED VALUE that allows to categorize a multi state inside the set of multi states that belong to a descriptor of a certain type.
         * NOTE—By using the pm:AbstractMultiState/pm:Category it is possible to represent, e.g., different steps in a workflow (multiple states) with different association states. This is in contrast to the pm:WorkflowContextDescriptor/pm:Type where different workflow types are described that the POC MEDICAL DEVICE supports. See Clause 5.2.6 for more details. */
        readonly "Category"?: SdcPmCodedValue;
    };
}
/** AbstractDeviceComponentDescriptor describes a basic DEVICE COMPONENT. */
export interface SdcPmAbstractDeviceComponentDescriptor {
    readonly type: "pm:AbstractDeviceComponentDescriptor";
    readonly attributes: {
        /** The unique HANDLE of the descriptor. The HANDLE can be used by pm:AbstractState to reference the descriptor. */
        readonly "Handle": SdcPmHandle;
        /** DescriptorVersion is incremented by one with every descriptor modification. The implied value for the initial descriptor instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmVersionCounter;
        /** The safety classification of the data that is described with this descriptor. The implied value SHALL be "Inf". */
        readonly "SafetyClassification"?: SdcPmSafetyClassification;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** The descriptor type that provides specific information about the descriptor instance, e.g., an pm:MdsDescriptor that designates an anesthesia workstation. */
        readonly "Type"?: SdcPmCodedValue;
        /** List of production specifications of the component. The production specification describes ELEMENTs such as part numbers, serial numbers, revisions, etc. */
        readonly "ProductionSpecification": readonly (SdcPmAbstractDeviceComponentDescriptorProductionSpecification)[];
    };
}
export interface SdcPmAbstractDeviceComponentDescriptorProductionSpecification {
    readonly type: "pm:AbstractDeviceComponentDescriptor_ProductionSpecification";
    readonly attributes: {};
    readonly elements: {
        /** SpecType is the specification type, such as serial number, part number, hardware revision, software revision, etc. */
        readonly "SpecType": SdcPmCodedValue;
        /** ProductionSpec describes the printable string of the production specification ELEMENT. */
        readonly "ProductionSpec": string;
        /** Describes the internal component unique identification. This is a provision for manufacturer specific standard components using a private object identifier (OID). */
        readonly "ComponentId"?: SdcPmInstanceIdentifier | SdcPmOperatingJurisdiction;
    };
}
/** AbstractComplexDeviceComponentDescriptor adds an OPTIONAL pm:AlertSystemDescriptor and pm:ScoDescriptor to pm:AbstractDeviceComponentDescriptor. */
export interface SdcPmAbstractComplexDeviceComponentDescriptor {
    readonly type: "pm:AbstractComplexDeviceComponentDescriptor";
    readonly attributes: {
        /** The unique HANDLE of the descriptor. The HANDLE can be used by pm:AbstractState to reference the descriptor. */
        readonly "Handle": SdcPmHandle;
        /** DescriptorVersion is incremented by one with every descriptor modification. The implied value for the initial descriptor instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmVersionCounter;
        /** The safety classification of the data that is described with this descriptor. The implied value SHALL be "Inf". */
        readonly "SafetyClassification"?: SdcPmSafetyClassification;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** The descriptor type that provides specific information about the descriptor instance, e.g., an pm:MdsDescriptor that designates an anesthesia workstation. */
        readonly "Type"?: SdcPmCodedValue;
        /** List of production specifications of the component. The production specification describes ELEMENTs such as part numbers, serial numbers, revisions, etc. */
        readonly "ProductionSpecification": readonly (SdcPmAbstractDeviceComponentDescriptorProductionSpecification)[];
        /** An OPTIONAL ALERT SYSTEM that supervises conditions for all sublevels in the hierarchy including the ALERT SYSTEM hosting node itself. */
        readonly "AlertSystem"?: SdcPmAlertSystemDescriptor;
        /** A service control object to define remote control operations. Any pm:AbstractOperationDescriptor/@OperationTarget within this SCO SHALL only reference this or child descriptors within the CONTAINMENT TREE.
         *
         * NOTE—In modular systems, dynamically plugged-in modules would typically be modeled as VMDs. Such VMDs potentially have their own SCO. In every other case, SCO operations are modeled in pm:MdsDescriptor/pm:Sco. */
        readonly "Sco"?: SdcPmScoDescriptor;
    };
}
/** Calibration state of a component. */
export type SdcPmCalibrationState = "No" | "Req" | "Run" | "Cal" | "Oth";
/** Type of a calibration method. */
export type SdcPmCalibrationType = "Offset" | "Gain" | "TP" | "Unspec";
/** Provides information in terms of component calibration. By default, it only maintains a calibration flag. */
export interface SdcPmCalibrationInfo {
    readonly type: "pm:CalibrationInfo";
    readonly attributes: {
        /** ATTRIBUTE definition of ComponentCalibration. */
        readonly "ComponentCalibrationState"?: SdcPmCalibrationState;
        /** Type of the calibration. The implied value SHALL be "Unspec". */
        readonly "Type"?: SdcPmCalibrationType;
        /** Time of the calibration. */
        readonly "Time"?: SdcPmTimestamp;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** CalibrationDocumentation provides information regarding necessary or performed calibration steps including potential calibration results like accuracy. */
        readonly "CalibrationDocumentation": readonly (SdcPmCalibrationInfoCalibrationDocumentation)[];
    };
}
export interface SdcPmCalibrationInfoCalibrationDocumentation {
    readonly type: "pm:CalibrationInfo_CalibrationDocumentation";
    readonly attributes: {};
    readonly elements: {
        /** Human-readable documentation of a CalibrationDocumentation entry. */
        readonly "Documentation": readonly (SdcPmLocalizedText)[];
        readonly "CalibrationResult": readonly (SdcPmCalibrationInfoCalibrationDocumentationCalibrationResult)[];
    };
}
export interface SdcPmCalibrationInfoCalibrationDocumentationCalibrationResult {
    readonly type: "pm:CalibrationInfo_CalibrationDocumentation_CalibrationResult";
    readonly attributes: {};
    readonly elements: {
        /** Code that semantically describes the calibration result. */
        readonly "Code": SdcPmCodedValue;
        /** Measurement that represents the value related to that specific calibration result. */
        readonly "Value": SdcPmMeasurement;
    };
}
/** State of a component that is part of an MDS. */
export interface SdcPmAbstractDeviceComponentState {
    readonly type: "pm:AbstractDeviceComponentState";
    readonly attributes: {
        /** StateVersion is incremented by one with every state modification. The implied value for the initial state instance SHALL be "0". */
        readonly "StateVersion"?: SdcPmVersionCounter;
        /** The HANDLE reference of a descriptor to which the state belongs. */
        readonly "DescriptorHandle": SdcPmHandleRef;
        /** The current version of the descriptor to that the state belongs to. The implied value for the initial state instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmReferencedVersion;
        /** See pm:ComponentActivation. The implied value SHALL be "On". */
        readonly "ActivationState"?: SdcPmComponentActivation;
        /** OPTIONAL amount of operating hours (e.g., an OR light). There are no further semantics defined. */
        readonly "OperatingHours"?: string;
        /** OPTIONAL amount of operarting cycles, e.g., the number of measurements taken within the component. There are no further semantics defined. */
        readonly "OperatingCycles"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Provides information about the last calibration that was performed. */
        readonly "CalibrationInfo"?: SdcPmCalibrationInfo;
        /** Provides information about the next calibration that will be performed. */
        readonly "NextCalibration"?: SdcPmCalibrationInfo;
        /** The physical connector number for this component, see pm:PhysicalConnectorInfo. */
        readonly "PhysicalConnector"?: SdcPmPhysicalConnectorInfo;
    };
}
/** AbstractComplexDeviceComponentState acts as a base class for DEVICE COMPONENT states that have alerting and SCO capabilities. */
export interface SdcPmAbstractComplexDeviceComponentState {
    readonly type: "pm:AbstractComplexDeviceComponentState";
    readonly attributes: {
        /** StateVersion is incremented by one with every state modification. The implied value for the initial state instance SHALL be "0". */
        readonly "StateVersion"?: SdcPmVersionCounter;
        /** The HANDLE reference of a descriptor to which the state belongs. */
        readonly "DescriptorHandle": SdcPmHandleRef;
        /** The current version of the descriptor to that the state belongs to. The implied value for the initial state instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmReferencedVersion;
        /** See pm:ComponentActivation. The implied value SHALL be "On". */
        readonly "ActivationState"?: SdcPmComponentActivation;
        /** OPTIONAL amount of operating hours (e.g., an OR light). There are no further semantics defined. */
        readonly "OperatingHours"?: string;
        /** OPTIONAL amount of operarting cycles, e.g., the number of measurements taken within the component. There are no further semantics defined. */
        readonly "OperatingCycles"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Provides information about the last calibration that was performed. */
        readonly "CalibrationInfo"?: SdcPmCalibrationInfo;
        /** Provides information about the next calibration that will be performed. */
        readonly "NextCalibration"?: SdcPmCalibrationInfo;
        /** The physical connector number for this component, see pm:PhysicalConnectorInfo. */
        readonly "PhysicalConnector"?: SdcPmPhysicalConnectorInfo;
    };
}
/** MdsDescriptor represents an MDS that in turn represents a POC MEDICAL DEVICE such as an anesthesia workstation. It contains an abstraction of the hardware specification of a POC MEDICAL DEVICE plus a list of VMDs, contextual information and clock object.
 *
 * NOTE—The IEEE 11073-10201 has different specializations that are all representable by MdsDescriptor. */
export interface SdcPmMdsDescriptor {
    readonly type: "pm:MdsDescriptor";
    readonly attributes: {
        /** The unique HANDLE of the descriptor. The HANDLE can be used by pm:AbstractState to reference the descriptor. */
        readonly "Handle": SdcPmHandle;
        /** DescriptorVersion is incremented by one with every descriptor modification. The implied value for the initial descriptor instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmVersionCounter;
        /** The safety classification of the data that is described with this descriptor. The implied value SHALL be "Inf". */
        readonly "SafetyClassification"?: SdcPmSafetyClassification;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** The descriptor type that provides specific information about the descriptor instance, e.g., an pm:MdsDescriptor that designates an anesthesia workstation. */
        readonly "Type"?: SdcPmCodedValue;
        /** List of production specifications of the component. The production specification describes ELEMENTs such as part numbers, serial numbers, revisions, etc. */
        readonly "ProductionSpecification": readonly (SdcPmAbstractDeviceComponentDescriptorProductionSpecification)[];
        /** An OPTIONAL ALERT SYSTEM that supervises conditions for all sublevels in the hierarchy including the ALERT SYSTEM hosting node itself. */
        readonly "AlertSystem"?: SdcPmAlertSystemDescriptor;
        /** A service control object to define remote control operations. Any pm:AbstractOperationDescriptor/@OperationTarget within this SCO SHALL only reference this or child descriptors within the CONTAINMENT TREE.
         *
         * NOTE—In modular systems, dynamically plugged-in modules would typically be modeled as VMDs. Such VMDs potentially have their own SCO. In every other case, SCO operations are modeled in pm:MdsDescriptor/pm:Sco. */
        readonly "Sco"?: SdcPmScoDescriptor;
        /** Describes POC MEDICAL DEVICE meta data. */
        readonly "MetaData"?: SdcPmMdsDescriptorMetaData;
        /** See pm:SystemContextDescriptor. */
        readonly "SystemContext"?: SdcPmSystemContextDescriptor;
        /** If supported, an MDS inserts date/time capabilities here. */
        readonly "Clock"?: SdcPmClockDescriptor;
        /** If supported, an MDS inserts battery capabilities here. */
        readonly "Battery": readonly (SdcPmBatteryDescriptor)[];
        /** List of regions in which the the MDS is approved to be operated. If the list does not contain any entries, then the MDS is not approved for any region. If the list is not specified, then the MDS is approved to be operated in any region. */
        readonly "ApprovedJurisdictions"?: SdcPmApprovedJurisdictions;
        /** Ordered list of VMDs that belongs to the MDS. The list is ordered by the position of the VMD in the list where the ELEMENT with a lower list index has a higher clinical relevance than any entry with a higher list index. The SERVICE PROVIDER defines the clinical relevance and MAY reorder the list at any time. */
        readonly "Vmd": readonly (SdcPmVmdDescriptor)[];
    };
}
export interface SdcPmMdsDescriptorMetaData {
    readonly type: "pm:MdsDescriptor_MetaData";
    readonly attributes: {};
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** UDI fragments as defined by the FDA.
         *
         * NOTE 1—The amount of ELEMENTs is unbounded in order to support the provision of UDIs from different jurisdictions.
         * NOTE 2—If needed, the UDI's distinct identification code can be inserted as an extension to the MetaData object. */
        readonly "Udi": readonly (SdcPmMdsDescriptorMetaDataUdi)[];
        /** OPTIONAL lot number of manufacturer. */
        readonly "LotNumber"?: string;
        /** OPTIONAL texts that describe the manufacturer name. */
        readonly "Manufacturer": readonly (SdcPmLocalizedText)[];
        /** OPTIONAL date when the device was made. */
        readonly "ManufactureDate"?: string;
        /** OPTIONAL date and time of expiry of the device (if applicable). */
        readonly "ExpirationDate"?: string;
        /** OPTIONAL texts that describe the model name. */
        readonly "ModelName": readonly (SdcPmLocalizedText)[];
        /** OPTIONAL model number of the MDS. */
        readonly "ModelNumber"?: string;
        /** OPTIONAL serial numbers of the system. */
        readonly "SerialNumber": readonly (string)[];
    };
}
export interface SdcPmMdsDescriptorMetaDataUdi {
    readonly type: "pm:MdsDescriptor_MetaData_Udi";
    readonly attributes: {};
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** A mandatory, fixed portion of a UDI that identifies the labeler and the specific version or model of a device. */
        readonly "DeviceIdentifier": string;
        /** UDI human readable form as printed on the barcode. */
        readonly "HumanReadableForm": string;
        /** Organization that has issued the UDI. */
        readonly "Issuer": SdcPmInstanceIdentifier | SdcPmOperatingJurisdiction;
        /** Jurisdiction that the UDI is valid for. If no value is defined, then the UDI is not bound to a specific jurisdiction. */
        readonly "Jurisdiction"?: SdcPmInstanceIdentifier | SdcPmOperatingJurisdiction;
    };
}
/** MdsOperatingMode defines the interpretation constraints of the data that is provided by an MDS. */
export type SdcPmMdsOperatingMode = "Nml" | "Dmo" | "Srv" | "Mtn";
/** Definition of the state of an pm:MdsDescriptor. */
export interface SdcPmMdsState {
    readonly type: "pm:MdsState";
    readonly attributes: {
        /** StateVersion is incremented by one with every state modification. The implied value for the initial state instance SHALL be "0". */
        readonly "StateVersion"?: SdcPmVersionCounter;
        /** The HANDLE reference of a descriptor to which the state belongs. */
        readonly "DescriptorHandle": SdcPmHandleRef;
        /** The current version of the descriptor to that the state belongs to. The implied value for the initial state instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmReferencedVersion;
        /** See pm:ComponentActivation. The implied value SHALL be "On". */
        readonly "ActivationState"?: SdcPmComponentActivation;
        /** OPTIONAL amount of operating hours (e.g., an OR light). There are no further semantics defined. */
        readonly "OperatingHours"?: string;
        /** OPTIONAL amount of operarting cycles, e.g., the number of measurements taken within the component. There are no further semantics defined. */
        readonly "OperatingCycles"?: string;
        /** The current locale information that is configured for an MDS in accordance with RFC 5646 (see http://tools.ietf.org/html/rfc5646). For example, this is the language that is used for display purposes on the UI. The implied value SHALL be "en". */
        readonly "Lang"?: string;
        /** The operating mode of an MDS. Typically, an MDS operates in normal mode, so the implied value SHALL be "Nml". */
        readonly "OperatingMode"?: SdcPmMdsOperatingMode;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Provides information about the last calibration that was performed. */
        readonly "CalibrationInfo"?: SdcPmCalibrationInfo;
        /** Provides information about the next calibration that will be performed. */
        readonly "NextCalibration"?: SdcPmCalibrationInfo;
        /** The physical connector number for this component, see pm:PhysicalConnectorInfo. */
        readonly "PhysicalConnector"?: SdcPmPhysicalConnectorInfo;
        /** The current region information that is configured for the MDS. See also pm:OperatingJurisdiction. OperatingJurisdiction SHALL NOT be inserted if there is no pm:MdsDescriptor/pm:ApprovedJurisdictions list present. */
        readonly "OperatingJurisdiction"?: SdcPmOperatingJurisdiction;
    };
}
/** VmdDescriptor describes a VMD. A VMD is an abstraction for a module (medical-related subsystem) of an MDS. According to IEEE 11073-10201, an MDS with one VMD is a single purpose POC MEDICAL DEVICE in contrast to an MDS with multiple VMDs that has multiple purposes.
 *
 * Example of a multiple purpose POC MEDICAL DEVICE: an anesthesia workstation (one MDS) with a ventilation unit (one VMD), a patient monitoring unit (another VMD), and gas delivery/monitor system (another VMD). In the IEEE 11073-10201 a VMD might not be a hardware module, it also can be pure software. */
export interface SdcPmVmdDescriptor {
    readonly type: "pm:VmdDescriptor";
    readonly attributes: {
        /** The unique HANDLE of the descriptor. The HANDLE can be used by pm:AbstractState to reference the descriptor. */
        readonly "Handle": SdcPmHandle;
        /** DescriptorVersion is incremented by one with every descriptor modification. The implied value for the initial descriptor instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmVersionCounter;
        /** The safety classification of the data that is described with this descriptor. The implied value SHALL be "Inf". */
        readonly "SafetyClassification"?: SdcPmSafetyClassification;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** The descriptor type that provides specific information about the descriptor instance, e.g., an pm:MdsDescriptor that designates an anesthesia workstation. */
        readonly "Type"?: SdcPmCodedValue;
        /** List of production specifications of the component. The production specification describes ELEMENTs such as part numbers, serial numbers, revisions, etc. */
        readonly "ProductionSpecification": readonly (SdcPmAbstractDeviceComponentDescriptorProductionSpecification)[];
        /** An OPTIONAL ALERT SYSTEM that supervises conditions for all sublevels in the hierarchy including the ALERT SYSTEM hosting node itself. */
        readonly "AlertSystem"?: SdcPmAlertSystemDescriptor;
        /** A service control object to define remote control operations. Any pm:AbstractOperationDescriptor/@OperationTarget within this SCO SHALL only reference this or child descriptors within the CONTAINMENT TREE.
         *
         * NOTE—In modular systems, dynamically plugged-in modules would typically be modeled as VMDs. Such VMDs potentially have their own SCO. In every other case, SCO operations are modeled in pm:MdsDescriptor/pm:Sco. */
        readonly "Sco"?: SdcPmScoDescriptor;
        /** List of regions in which the the VMD is approved to be operated. If the list does not contain any entries, then the VMD is not approved for any region. If the list is not specified, then the VMD is approved to be operated in any region. */
        readonly "ApprovedJurisdictions"?: SdcPmApprovedJurisdictions;
        /** Ordered list of CHANNELs that allow hierarchical information organization of METRICs or ALERT SYSTEMs. The list is ordered by the position of the CHANNEL in the list where the ELEMENT with a lower list index has a higher clinical relevance than any entry with a higher list index. The SERVICE PROVIDER defines the clinical relevance and MAY reorder the list at any time. */
        readonly "Channel": readonly (SdcPmChannelDescriptor)[];
    };
}
/** The state of a VMD. */
export interface SdcPmVmdState {
    readonly type: "pm:VmdState";
    readonly attributes: {
        /** StateVersion is incremented by one with every state modification. The implied value for the initial state instance SHALL be "0". */
        readonly "StateVersion"?: SdcPmVersionCounter;
        /** The HANDLE reference of a descriptor to which the state belongs. */
        readonly "DescriptorHandle": SdcPmHandleRef;
        /** The current version of the descriptor to that the state belongs to. The implied value for the initial state instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmReferencedVersion;
        /** See pm:ComponentActivation. The implied value SHALL be "On". */
        readonly "ActivationState"?: SdcPmComponentActivation;
        /** OPTIONAL amount of operating hours (e.g., an OR light). There are no further semantics defined. */
        readonly "OperatingHours"?: string;
        /** OPTIONAL amount of operarting cycles, e.g., the number of measurements taken within the component. There are no further semantics defined. */
        readonly "OperatingCycles"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Provides information about the last calibration that was performed. */
        readonly "CalibrationInfo"?: SdcPmCalibrationInfo;
        /** Provides information about the next calibration that will be performed. */
        readonly "NextCalibration"?: SdcPmCalibrationInfo;
        /** The physical connector number for this component, see pm:PhysicalConnectorInfo. */
        readonly "PhysicalConnector"?: SdcPmPhysicalConnectorInfo;
        /** The current region information that is configured for the VMD. See also pm:OperatingJurisdiction. OperatingJurisdiction SHALL NOT be inserted if there is no pm:VmdDescriptor/pm:ApprovedJurisdictions list present. */
        readonly "OperatingJurisdiction"?: SdcPmOperatingJurisdiction;
    };
}
/** ChannelDescriptor describes a CHANNEL to group METRICs and alerts. It is used for organizational purposes only.
 *
 * Example: an example would be a blood pressure VMD with one CHANNEL to group together all METRICs that deal with the blood pressure (e.g., pressure value, pressure waveform). A second CHANNEL object could be used to group together METRICs that deal with heart rate. */
export interface SdcPmChannelDescriptor {
    readonly type: "pm:ChannelDescriptor";
    readonly attributes: {
        /** The unique HANDLE of the descriptor. The HANDLE can be used by pm:AbstractState to reference the descriptor. */
        readonly "Handle": SdcPmHandle;
        /** DescriptorVersion is incremented by one with every descriptor modification. The implied value for the initial descriptor instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmVersionCounter;
        /** The safety classification of the data that is described with this descriptor. The implied value SHALL be "Inf". */
        readonly "SafetyClassification"?: SdcPmSafetyClassification;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** The descriptor type that provides specific information about the descriptor instance, e.g., an pm:MdsDescriptor that designates an anesthesia workstation. */
        readonly "Type"?: SdcPmCodedValue;
        /** List of production specifications of the component. The production specification describes ELEMENTs such as part numbers, serial numbers, revisions, etc. */
        readonly "ProductionSpecification": readonly (SdcPmAbstractDeviceComponentDescriptorProductionSpecification)[];
        /** List of METRICs that are grouped into the CHANNEL. The list is ordered by the position of the METRIC in the list where the ELEMENT with a lower list index has a higher clinical relevance than any entry with a higher list index. The SERVICE PROVIDER defines the clinical relevance and MAY reorder the list at any time. */
        readonly "Metric": readonly (SdcPmAbstractMetricDescriptor | SdcPmNumericMetricDescriptor | SdcPmStringMetricDescriptor | SdcPmEnumStringMetricDescriptor | SdcPmRealTimeSampleArrayMetricDescriptor | SdcPmDistributionSampleArrayMetricDescriptor)[];
    };
}
/** The state of a CHANNEL. */
export interface SdcPmChannelState {
    readonly type: "pm:ChannelState";
    readonly attributes: {
        /** StateVersion is incremented by one with every state modification. The implied value for the initial state instance SHALL be "0". */
        readonly "StateVersion"?: SdcPmVersionCounter;
        /** The HANDLE reference of a descriptor to which the state belongs. */
        readonly "DescriptorHandle": SdcPmHandleRef;
        /** The current version of the descriptor to that the state belongs to. The implied value for the initial state instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmReferencedVersion;
        /** See pm:ComponentActivation. The implied value SHALL be "On". */
        readonly "ActivationState"?: SdcPmComponentActivation;
        /** OPTIONAL amount of operating hours (e.g., an OR light). There are no further semantics defined. */
        readonly "OperatingHours"?: string;
        /** OPTIONAL amount of operarting cycles, e.g., the number of measurements taken within the component. There are no further semantics defined. */
        readonly "OperatingCycles"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Provides information about the last calibration that was performed. */
        readonly "CalibrationInfo"?: SdcPmCalibrationInfo;
        /** Provides information about the next calibration that will be performed. */
        readonly "NextCalibration"?: SdcPmCalibrationInfo;
        /** The physical connector number for this component, see pm:PhysicalConnectorInfo. */
        readonly "PhysicalConnector"?: SdcPmPhysicalConnectorInfo;
    };
}
/** AbstractAlertDescriptor acts as a base class for all alert descriptors that contain static alert meta information. */
export interface SdcPmAbstractAlertDescriptor {
    readonly type: "pm:AbstractAlertDescriptor";
    readonly attributes: {
        /** The unique HANDLE of the descriptor. The HANDLE can be used by pm:AbstractState to reference the descriptor. */
        readonly "Handle": SdcPmHandle;
        /** DescriptorVersion is incremented by one with every descriptor modification. The implied value for the initial descriptor instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmVersionCounter;
        /** The safety classification of the data that is described with this descriptor. The implied value SHALL be "Inf". */
        readonly "SafetyClassification"?: SdcPmSafetyClassification;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** The descriptor type that provides specific information about the descriptor instance, e.g., an pm:MdsDescriptor that designates an anesthesia workstation. */
        readonly "Type"?: SdcPmCodedValue;
    };
}
/** AbstractAlertState acts as a base class for all alert states that contain dynamic/volatile alert meta information. */
export interface SdcPmAbstractAlertState {
    readonly type: "pm:AbstractAlertState";
    readonly attributes: {
        /** StateVersion is incremented by one with every state modification. The implied value for the initial state instance SHALL be "0". */
        readonly "StateVersion"?: SdcPmVersionCounter;
        /** The HANDLE reference of a descriptor to which the state belongs. */
        readonly "DescriptorHandle": SdcPmHandleRef;
        /** The current version of the descriptor to that the state belongs to. The implied value for the initial state instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmReferencedVersion;
        /** See pm:AlertActivation. */
        readonly "ActivationState": SdcPmAlertActivation;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
    };
}
/** The activation state of any ALERT SYSTEM ELEMENT, i.e., pm:AlertSystemState, pm:AlertConditionState, pm:LimitAlertConditionState, and pm:AlertSignalState.
 *
 * Special meanings MAY apply depending on the ALERT SYSTEM ELEMENT. */
export type SdcPmAlertActivation = "On" | "Off" | "Psd";
/** Defines a tuple consisting of an pm:AlertSignalManifestation and an pm:AlertActivation to describe the alert activation state of a certain ALERT SIGNAL manifestation.
 *
 * Example: ./@Manifestation is "Aud" and ./@State is "Psd" means that any audible alert activation is paused. */
export interface SdcPmSystemSignalActivation {
    readonly type: "pm:SystemSignalActivation";
    readonly attributes: {
        /** See pm:AlertSignalManifestation. */
        readonly "Manifestation": SdcPmAlertSignalManifestation;
        /** See pm:AlertActivation. */
        readonly "State": SdcPmAlertActivation;
    };
    readonly elements: {};
}
/** AlertSystemDescriptor describes an ALERT SYSTEM to detect ALERT CONDITIONs and generate ALERT SIGNALs, which belong to specific ALERT CONDITIONs.
 *
 * ALERT CONDITIONs are represented by a list of pm:AlertConditionDescriptor ELEMENTs and ALERT SIGNALs are represented by a list of pm:AlertSignalDescriptor ELEMENTs. */
export interface SdcPmAlertSystemDescriptor {
    readonly type: "pm:AlertSystemDescriptor";
    readonly attributes: {
        /** The unique HANDLE of the descriptor. The HANDLE can be used by pm:AbstractState to reference the descriptor. */
        readonly "Handle": SdcPmHandle;
        /** DescriptorVersion is incremented by one with every descriptor modification. The implied value for the initial descriptor instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmVersionCounter;
        /** The safety classification of the data that is described with this descriptor. The implied value SHALL be "Inf". */
        readonly "SafetyClassification"?: SdcPmSafetyClassification;
        /** The maximum number of physiological alarm conditions that can be present at a point of time. If no value is given, an unlimited number SHALL be assumed. */
        readonly "MaxPhysiologicalParallelAlarms"?: string;
        /** The maximum number of technical alarm conditions that can be present at a point of time. If no value is given, an unlimited number SHALL be assumed. */
        readonly "MaxTechnicalParallelAlarms"?: string;
        /** The self check time period defines the value after which a self test of the ALERT SYSTEM is performed. This self check period MAY be used to detect if an ALERT SYSTEM is still operating. */
        readonly "SelfCheckPeriod"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** The descriptor type that provides specific information about the descriptor instance, e.g., an pm:MdsDescriptor that designates an anesthesia workstation. */
        readonly "Type"?: SdcPmCodedValue;
        /** Description of all ALERT CONDITIONs that can be detected by the surrounding ALERT SYSTEM. */
        readonly "AlertCondition": readonly (SdcPmAlertConditionDescriptor | SdcPmLimitAlertConditionDescriptor)[];
        /** Description of all ALERT SIGNALs that MAY be generated by the surrounding ALERT SYSTEM as a consequence of a detected ALERT CONDITIONs. */
        readonly "AlertSignal": readonly (SdcPmAlertSignalDescriptor)[];
    };
}
/** AlertSystemState contains the dynamic/volatile information of an ALERT SYSTEM. See pm:AlertSystemDescriptor for static information. */
export interface SdcPmAlertSystemState {
    readonly type: "pm:AlertSystemState";
    readonly attributes: {
        /** StateVersion is incremented by one with every state modification. The implied value for the initial state instance SHALL be "0". */
        readonly "StateVersion"?: SdcPmVersionCounter;
        /** The HANDLE reference of a descriptor to which the state belongs. */
        readonly "DescriptorHandle": SdcPmHandleRef;
        /** The current version of the descriptor to that the state belongs to. The implied value for the initial state instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmReferencedVersion;
        /** See pm:AlertActivation. */
        readonly "ActivationState": SdcPmAlertActivation;
        /** Timepoint when the ALERT SYSTEM has performed a self check the last time. LastSelfCheck SHALL be updated on every pm:AlertSystemDescriptor/pm:SelfCheckPeriod. */
        readonly "LastSelfCheck"?: SdcPmTimestamp;
        /** Number of self checks performed.
         *
         * This specification does not prescribe the origin of the value, i.e., whether the counter is incremented since the last boot or whether the counter represents the self checks ever performed. */
        readonly "SelfCheckCount"?: string;
        /** List of HANDLE references to the present physiological alarm conditions that have been determined by the ALERT SYSTEM. */
        readonly "PresentPhysiologicalAlarmConditions"?: SdcPmAlertConditionReference;
        /** List of HANDLE references to the present technical alarm conditions that have been determined by the ALERT SYSTEM. */
        readonly "PresentTechnicalAlarmConditions"?: SdcPmAlertConditionReference;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Describes a compound ALERT SIGNAL activation for local audible, visible, and tangible ALERT SIGNALs within the ALERT SYSTEM.
         *
         * If a SystemSignalActivation SSA is set for any ALERT SIGNAL manifestation within an ALERT SYSTEM, then the following rules SHALL apply for any local ALERT SIGNAL ASi within the ALERT SYSTEM where SSA/@Manifestation is equal to ASi/@Manifestation:
         *
         * - If SSA/@State is "On", any ASi/@ActivationState is "On", "Off", or "Psd"
         * - If SSA/@State is "Psd", any ASi/@ActivationState is "Psd" or "Off"
         * - If SSA/@State is "Off", all ASi/@ActivationState are "Off"
         * - If any ASi/@ActivationState is "On" then SSA/@State is "On"
         * - If all ASi/@ActivationState are "Psd" then SSA/@State is "Psd"
         * - If all ASi/@ActivationState are "Off" then SSA/@State is "Off"
         *
         * NOTE 1—A local ALERT SIGNAL is an ALERT SIGNAL where pm:AlertSignalState/@Location is set to "Loc", whereas a remote ALERT SIGNAL is an ALERT SIGNAL where pm:AlertSignalState/@Location is set to "Rem".
         * NOTE 2—Remote signals are not considered by SystemSignalActivation. */
        readonly "SystemSignalActivation": readonly (SdcPmSystemSignalActivation)[];
    };
}
/** Cause information for an ALERT CONDITION. */
export interface SdcPmCauseInfo {
    readonly type: "pm:CauseInfo";
    readonly attributes: {};
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** OPTIONAL information on how to remedy the ALERT CONDITION. */
        readonly "RemedyInfo"?: SdcPmRemedyInfo;
        /** OPTIONAL human-readable texts that describe the cause. */
        readonly "Description": readonly (SdcPmLocalizedText)[];
    };
}
/** Remedy information for a cause of an ALERT CONDITION. */
export interface SdcPmRemedyInfo {
    readonly type: "pm:RemedyInfo";
    readonly attributes: {};
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** OPTIONAL human-readable texts that describe the remedy information. */
        readonly "Description": readonly (SdcPmLocalizedText)[];
    };
}
/** AlertConditionKind categorizes ALERT CONDITIONs by their origin. */
export type SdcPmAlertConditionKind = "Phy" | "Tec" | "Oth";
/** AlertConditionPriority categorizes ALERT CONDITIONs into priorities.
 *
 * AlertConditionPriority can be used to distinguish the severity of the potential or actual hazard that exists if an ALERT CONDITION is present.
 *
 * NOTE—The priority is assigned through risk analysis. */
export type SdcPmAlertConditionPriority = "Lo" | "Me" | "Hi" | "None";
/** An ALERT CONDITION contains the information about a potentially or actually HAZARDOUS SITUATION.
 *
 * Examples: a physiological alarm limit has been exceeded or a sensor has been unplugged. */
export interface SdcPmAlertConditionDescriptor {
    readonly type: "pm:AlertConditionDescriptor";
    readonly attributes: {
        /** The unique HANDLE of the descriptor. The HANDLE can be used by pm:AbstractState to reference the descriptor. */
        readonly "Handle": SdcPmHandle;
        /** DescriptorVersion is incremented by one with every descriptor modification. The implied value for the initial descriptor instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmVersionCounter;
        /** The safety classification of the data that is described with this descriptor. The implied value SHALL be "Inf". */
        readonly "SafetyClassification"?: SdcPmSafetyClassification;
        /** See pm:AlertConditionKind. */
        readonly "Kind": SdcPmAlertConditionKind;
        /** See pm:AlertConditionPriority.
         *
         * NOTE—If the ATTRIBUTE pm:AlertConditionState/@ActualPriority is present, the priority defined for pm:AlertConditionDescriptor MAY not reflect the current severity of the potential or actual hazard that exists if the ALERT CONDITION is present. */
        readonly "Priority": SdcPmAlertConditionPriority;
        /** DefaultConditionGenerationDelay is the period that describes delay from the physical fullfilment of an ALERT CONDITION to the generation of the ALERT CONDITION on the POC MEDICAL DEVICE. The implied value SHALL be "PT0S". */
        readonly "DefaultConditionGenerationDelay"?: string;
        /** Indicates if an alert condition can escalate from one priority to another. */
        readonly "CanEscalate"?: SdcPmAlertConditionDescriptorCanEscalate;
        /** Indicates if an alert condition can deescalate from one priority to another. */
        readonly "CanDeescalate"?: SdcPmAlertConditionDescriptorCanDeescalate;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** The descriptor type that provides specific information about the descriptor instance, e.g., an pm:MdsDescriptor that designates an anesthesia workstation. */
        readonly "Type"?: SdcPmCodedValue;
        /** A list of HANDLE references to sources (e.g., METRICs) that cause the ALERT CONDITION.
         *
         * Example if a source is present: the heart rate METRIC is the source for a "heart rate high" ALERT CONDITION.
         * Example if no source is present: a "cable disconnection" ALERT CONDITION has no source. */
        readonly "Source": readonly (SdcPmHandleRef)[];
        /** Information about possible causes if the ALERT CONDITION is present. */
        readonly "CauseInfo": readonly (SdcPmCauseInfo)[];
    };
}
export type SdcPmAlertConditionDescriptorCanEscalate = "Lo" | "Me" | "Hi";
export type SdcPmAlertConditionDescriptorCanDeescalate = "Me" | "Lo" | "None";
/** A list of HANDLE references that point to ALERT CONDITIONs. */
export type SdcPmAlertConditionReference = readonly (SdcPmHandleRef)[];
/** AlertConditionState contains the dynamic/volatile information of an ALERT CONDITION. See pm:AlertConditionDescriptor for static information. */
export interface SdcPmAlertConditionState {
    readonly type: "pm:AlertConditionState";
    readonly attributes: {
        /** StateVersion is incremented by one with every state modification. The implied value for the initial state instance SHALL be "0". */
        readonly "StateVersion"?: SdcPmVersionCounter;
        /** The HANDLE reference of a descriptor to which the state belongs. */
        readonly "DescriptorHandle": SdcPmHandleRef;
        /** The current version of the descriptor to that the state belongs to. The implied value for the initial state instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmReferencedVersion;
        /** See pm:AlertActivation. */
        readonly "ActivationState": SdcPmAlertActivation;
        /** ActualConditionGenerationDelay overrides pm:AlertConditionDescriptor/@DefaultConditionGenerationDelay. */
        readonly "ActualConditionGenerationDelay"?: string;
        /** The current priority of the ALERT CONDITION that has been modified by an escalation or de-escalation process.
         *
         * NOTE—If this ATTRIBUTE is present in an pm:AlertConditonState ELEMENT, the related pm:AlertConditionDescritptor/pm:Priority ELEMENT MAY NOT reflect the current severity of the potential or actual hazard that exists if this ALERT CONDITION is present. */
        readonly "ActualPriority"?: SdcPmAlertConditionPriority;
        /** The rank is an optional ATTRIBUTE allowing finer distinction of ALERT CONDITION priorities. A ranking is a relationship between a set of items such that, for any two items, the first is either "ranked higher than", "ranked lower than" or "ranked equal to" the second. */
        readonly "Rank"?: string;
        /** The Presence ATTRIBUTE is set to "true" if the ALERT CONDITION has been detected and is still present. Otherwise it is set to "false". The implied value SHALL be "false". */
        readonly "Presence"?: string;
        /** Timepoint when the ALERT CONDITION has changed its presence the last time. */
        readonly "DeterminationTime"?: SdcPmTimestamp;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
    };
}
/** LimitAlertConditionDescriptor is a specialization of an ALERT CONDITION that is active if at least one limit for a referenced METRIC has been violated. */
export interface SdcPmLimitAlertConditionDescriptor {
    readonly type: "pm:LimitAlertConditionDescriptor";
    readonly attributes: {
        /** The unique HANDLE of the descriptor. The HANDLE can be used by pm:AbstractState to reference the descriptor. */
        readonly "Handle": SdcPmHandle;
        /** DescriptorVersion is incremented by one with every descriptor modification. The implied value for the initial descriptor instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmVersionCounter;
        /** The safety classification of the data that is described with this descriptor. The implied value SHALL be "Inf". */
        readonly "SafetyClassification"?: SdcPmSafetyClassification;
        /** See pm:AlertConditionKind. */
        readonly "Kind": SdcPmAlertConditionKind;
        /** See pm:AlertConditionPriority.
         *
         * NOTE—If the ATTRIBUTE pm:AlertConditionState/@ActualPriority is present, the priority defined for pm:AlertConditionDescriptor MAY not reflect the current severity of the potential or actual hazard that exists if the ALERT CONDITION is present. */
        readonly "Priority": SdcPmAlertConditionPriority;
        /** DefaultConditionGenerationDelay is the period that describes delay from the physical fullfilment of an ALERT CONDITION to the generation of the ALERT CONDITION on the POC MEDICAL DEVICE. The implied value SHALL be "PT0S". */
        readonly "DefaultConditionGenerationDelay"?: string;
        /** Indicates if an alert condition can escalate from one priority to another. */
        readonly "CanEscalate"?: SdcPmAlertConditionDescriptorCanEscalate;
        /** Indicates if an alert condition can deescalate from one priority to another. */
        readonly "CanDeescalate"?: SdcPmAlertConditionDescriptorCanDeescalate;
        /** AutoLimitSupported indicates whether (true) or not (false) a limit ALERT CONDITION provides support for automatic limit adaption. The implied value SHALL be "false". */
        readonly "AutoLimitSupported"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** The descriptor type that provides specific information about the descriptor instance, e.g., an pm:MdsDescriptor that designates an anesthesia workstation. */
        readonly "Type"?: SdcPmCodedValue;
        /** A list of HANDLE references to sources (e.g., METRICs) that cause the ALERT CONDITION.
         *
         * Example if a source is present: the heart rate METRIC is the source for a "heart rate high" ALERT CONDITION.
         * Example if no source is present: a "cable disconnection" ALERT CONDITION has no source. */
        readonly "Source": readonly (SdcPmHandleRef)[];
        /** Information about possible causes if the ALERT CONDITION is present. */
        readonly "CauseInfo": readonly (SdcPmCauseInfo)[];
        /** The maximum possible range for the limit bounds.
         *
         * Example: the ECG values can be measured in a specific range. At some point the measured values are afflicted with noise, which makes them not valid for limits. Therefore, the maximum allowed range can be restricted.
         *
         * The unit of the limits in pm:Range SHALL be the unit of the referenced pm:AlertConditionDescriptor/pm:Source. */
        readonly "MaxLimits": SdcPmRange;
    };
}
/** Indicates which limits of a pm:LimitAlertCondition ELEMENT are monitored to trigger ALERT SIGNALs. */
export type SdcPmAlertConditionMonitoredLimits = "All" | "LoOff" | "HiOff" | "None";
/** A state of a limit ALERT CONDITION. */
export interface SdcPmLimitAlertConditionState {
    readonly type: "pm:LimitAlertConditionState";
    readonly attributes: {
        /** StateVersion is incremented by one with every state modification. The implied value for the initial state instance SHALL be "0". */
        readonly "StateVersion"?: SdcPmVersionCounter;
        /** The HANDLE reference of a descriptor to which the state belongs. */
        readonly "DescriptorHandle": SdcPmHandleRef;
        /** The current version of the descriptor to that the state belongs to. The implied value for the initial state instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmReferencedVersion;
        /** See pm:AlertActivation. */
        readonly "ActivationState": SdcPmAlertActivation;
        /** ActualConditionGenerationDelay overrides pm:AlertConditionDescriptor/@DefaultConditionGenerationDelay. */
        readonly "ActualConditionGenerationDelay"?: string;
        /** The current priority of the ALERT CONDITION that has been modified by an escalation or de-escalation process.
         *
         * NOTE—If this ATTRIBUTE is present in an pm:AlertConditonState ELEMENT, the related pm:AlertConditionDescritptor/pm:Priority ELEMENT MAY NOT reflect the current severity of the potential or actual hazard that exists if this ALERT CONDITION is present. */
        readonly "ActualPriority"?: SdcPmAlertConditionPriority;
        /** The rank is an optional ATTRIBUTE allowing finer distinction of ALERT CONDITION priorities. A ranking is a relationship between a set of items such that, for any two items, the first is either "ranked higher than", "ranked lower than" or "ranked equal to" the second. */
        readonly "Rank"?: string;
        /** The Presence ATTRIBUTE is set to "true" if the ALERT CONDITION has been detected and is still present. Otherwise it is set to "false". The implied value SHALL be "false". */
        readonly "Presence"?: string;
        /** Timepoint when the ALERT CONDITION has changed its presence the last time. */
        readonly "DeterminationTime"?: SdcPmTimestamp;
        /** Monitored alert limits of the limit ALERT CONDITION. See pm:AlertConditionMonitoredLimits
         *
         * NOTE—If the pm:AlertConditionState/@ActivationState ATTRIBUTE is not set to "On", the presence of the limit ALERT CONDITION is not detected. From a consumer perspective this is equivalent to the case when the pm:AlertConditionState/@ActivationState ATTRIBUTE is "On" and pm:AlertConditionState/@MonitoredAlertLimits is "None". The difference is that in the latter case the source for the ALERT CONDITION is still supervised, but the presence flag is not generated even if the limits are violated. */
        readonly "MonitoredAlertLimits": SdcPmAlertConditionMonitoredLimits;
        /** Indicates if the limits for the limit ALERT CONDITION are adjusted automatically.
         *
         * "On": limit is adjusted automatically
         * "Off": limit is not adjusted automatically
         * "Psd": limit is temporarily not adjusted automatically */
        readonly "AutoLimitActivationState"?: SdcPmAlertActivation;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Limit values for the pm:LimitAlertConditionState type.
         *
         * The unit of the limits in pm:Range SHALL be the unit of the referenced pm:AlertConditionDescriptor/pm:Source. */
        readonly "Limits": SdcPmRange;
    };
}
/** AlertSignalManifestation categorizes ALERT SIGNALs by the way they can be recognized by the alerted human, e.g., the nurse. */
export type SdcPmAlertSignalManifestation = "Aud" | "Vis" | "Tan" | "Oth";
/** AlertSignalDescriptor represents an ALERT SIGNAL. An ALERT SIGNAL contains information about the way an ALERT CONDITION is communicated to a human. It is generated by an ALERT SYSTEM to indicate the presence or occurrence of an ALERT CONDITION.
 *
 * Example: a signal could be a lamp (see pm:AlertSignalDescriptor/pm:Manifestation) on a remote POC MEDICAL DEVICE, such as the nurses handheld device (see pm:AlertSignalDescriptor/pm:SignalDelegationSupported), which starts flashing when the heart rate is exceeding 150bmp (see pm:AlertSignalDescriptor/pm:ConditionSignaled) for more than 2 seconds (see pm:AlertSignalDescriptor/pm:DefaultSignalGenerationDelay), and keeps flashing until the nurse confirms the alarm, even if the alarm condition is not present anymore (see pm:AlertSignalDescriptor/pm:Latching). */
export interface SdcPmAlertSignalDescriptor {
    readonly type: "pm:AlertSignalDescriptor";
    readonly attributes: {
        /** The unique HANDLE of the descriptor. The HANDLE can be used by pm:AbstractState to reference the descriptor. */
        readonly "Handle": SdcPmHandle;
        /** DescriptorVersion is incremented by one with every descriptor modification. The implied value for the initial descriptor instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmVersionCounter;
        /** The safety classification of the data that is described with this descriptor. The implied value SHALL be "Inf". */
        readonly "SafetyClassification"?: SdcPmSafetyClassification;
        /** Reference to an ALERT CONDITION communicated by the ALERT SIGNAL. The ALERT CONDITION signaled has to be in the same ALERT SYSTEM or in an ALERT SYSTEM that is underneath the ALERT SYSTEM of this ALERT SIGNAL in the CONTAINMENT TREE.
         *
         * Example: assume an MDS possesses two VMDs and an ALERT SYSTEM A, and each of these VMDs possess itself an ALERT SYSTEM (B and C). An ALERT SIGNAL from the ALERT SYSTEM A of the MDS is allowed to reference an ALERT CONDITION from the ALERT SYSTEMs A, B and C. In contrast to this an ALERT SIGNAL from the ALERT SYSTEM B is allowed to reference only ALERT CONDITIONs from the ALERT SYSTEM B and not from the ALERT SYSTEM A or C. */
        readonly "ConditionSignaled"?: SdcPmHandleRef;
        /** See pm:AlertSignalManifestation. */
        readonly "Manifestation": SdcPmAlertSignalManifestation;
        /** An ALERT SIGNAL is latching if it outlives its triggering ALERT CONDITION until it is stopped by deliberate action.
         *
         * Example: if the patient's heart rate exceeds a given limit for a certain time, but then normalizes such that the ALERT CONDITION no longer exists, it might be desirable to keep the ALERT SIGNAL alive until, e.g., the nurse confirms it. Otherwise the ALERT CONDITION could pass unnoticed. */
        readonly "Latching": string;
        /** DefaultSignalGenerationDelay is the default period from the onset of an ALERT CONDITION to the generation of the ALERT SIGNAL. The implied value SHALL be "PT0S".
         *
         * Example: if the heart rate exceeds a limit periodically as the actual rate oscillates around the limit value, it might be desirable to not directly generate the ALERT SIGNAL whenever the limit is exceeded, but to wait for the given delay first.
         *
         * In the case of a FALLBACK ALERT SIGNAL, DefaultSignalGenerationDelay is the default period of time from when a PARTICIPANT last retriggered the SetAlertStateOperation to the generation of the FALLBACK ALERT SIGNAL. */
        readonly "DefaultSignalGenerationDelay"?: string;
        /** OPTIONAL minimum delay of pm:AlertSignalState/@ActualSignalGenerationDelay. */
        readonly "MinSignalGenerationDelay"?: string;
        /** OPTIONAL maximum delay of pm:AlertSignalState/@ActualSignalGenerationDelay. */
        readonly "MaxSignalGenerationDelay"?: string;
        /** SignalDelegationSupported is set to "true" to indicate if the signal can be generated at another PARTICIPANT as primary ALERT SIGNAL, otherwise "false". The implied value SHALL be "false". */
        readonly "SignalDelegationSupported"?: string;
        /** AcknowledgementSupported is set to "true" to indicate if the ALERT SIGNAL supports acknowledgment. The implied value SHALL be "false". */
        readonly "AcknowledgementSupported"?: string;
        /** Indicates the acknowledgment timeout if the signal supports acknowledgment. If no duration is defined, an indefinite acknowledgment timeout SHALL be supported. */
        readonly "AcknowledgeTimeout"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** The descriptor type that provides specific information about the descriptor instance, e.g., an pm:MdsDescriptor that designates an anesthesia workstation. */
        readonly "Type"?: SdcPmCodedValue;
    };
}
/** Generation state of an ALERT SIGNAL. */
export type SdcPmAlertSignalPresence = "On" | "Off" | "Latch" | "Ack";
/** AlertSignalPrimaryLocation defines where the primary ALERT SIGNAL is generated. */
export type SdcPmAlertSignalPrimaryLocation = "Loc" | "Rem";
/** AlertSignalState contains the dynamic/volatile information of an ALERT SIGNAL. See pm:AlertSignalDescriptor for static information. */
export interface SdcPmAlertSignalState {
    readonly type: "pm:AlertSignalState";
    readonly attributes: {
        /** StateVersion is incremented by one with every state modification. The implied value for the initial state instance SHALL be "0". */
        readonly "StateVersion"?: SdcPmVersionCounter;
        /** The HANDLE reference of a descriptor to which the state belongs. */
        readonly "DescriptorHandle": SdcPmHandleRef;
        /** The current version of the descriptor to that the state belongs to. The implied value for the initial state instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmReferencedVersion;
        /** See pm:AlertActivation. */
        readonly "ActivationState": SdcPmAlertActivation;
        /** ActualSignalGenerationDelay overrides pm:AlertSignalDescriptor/@DefaultSignalGenerationDelay. */
        readonly "ActualSignalGenerationDelay"?: string;
        /** See pm:AlertSignalPresence. The implied value SHALL be "Off". */
        readonly "Presence"?: SdcPmAlertSignalPresence;
        /** See pm:AlertSignalPrimaryLocation. The implied value SHALL be "Loc". */
        readonly "Location"?: SdcPmAlertSignalPrimaryLocation;
        /** The slot is a 0-based index that allows a prioritization of the ALERT SIGNAL w.r.t. signal tangibility. The Slot SHOULD be used if the medium for signal generation has only a limited capability of parallel signal generation. The smaller the slot index, the higher is the priority in generation of the signal.
         *
         * Example: if a signal is audible and there are different audio signals for different ALERT SIGNALs, and more than one ALERT SIGNAL has to be generated, the generating system has to decide which of the ALERT SIGNALs it generates as overlaying audio signals might not be desirable. For example, if the first ALERT SIGNAL has a slot number of 0 and the second ALERT SIGNAL has a slot number 1 and both signals are active, than the ALERT SYSTEM generates only the ALERT SIGNAL with the slot number 0. */
        readonly "Slot"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
    };
}
/** Indicates the quality of a determined value, where 0 means lowest quality and 1 means high quality w.r.t. to the validity level. */
export type SdcPmQualityIndicator = string;
/** Describes whether METRIC data is generated by real measurements or under unreal settings (demo or test data). */
export type SdcPmGenerationMode = "Real" | "Test" | "Demo";
/** Abstract value of a METRIC. */
export interface SdcPmAbstractMetricValue {
    readonly type: "pm:AbstractMetricValue";
    readonly attributes: {
        /** Time when measurement activity was started. */
        readonly "StartTime"?: SdcPmTimestamp;
        /** Time when measurement activity was stopped. */
        readonly "StopTime"?: SdcPmTimestamp;
        /** Time when determined value has been derived from measurement. */
        readonly "DeterminationTime"?: SdcPmTimestamp;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** The quality state of the determined value of a METRIC. */
        readonly "MetricQuality": SdcPmAbstractMetricValueMetricQuality;
        /** Annotation of a METRIC state value. */
        readonly "Annotation": readonly (SdcPmAbstractMetricValueAnnotation)[];
    };
}
export interface SdcPmAbstractMetricValueMetricQuality {
    readonly type: "pm:AbstractMetricValue_MetricQuality";
    readonly attributes: {
        /** While Validity is "Ong" or "NA", the enclosing METRIC value SHALL not possess a determined value. See also pm:MeasurementValidity.
         *
         * NOTE—In case of other values the enclosing METRIC is allowed to possess a determined value. */
        readonly "Validity": SdcPmMeasurementValidity;
        /** Describes whether data is generated by a real METRIC source or is part of any test or demo data. The implied value SHALL be "Real". */
        readonly "Mode"?: SdcPmGenerationMode;
        /** See pm:QualityIndicator. The implied value SHALL be "1". */
        readonly "Qi"?: SdcPmQualityIndicator;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
    };
}
export interface SdcPmAbstractMetricValueAnnotation {
    readonly type: "pm:AbstractMetricValue_Annotation";
    readonly attributes: {};
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** The CODED VALUE that describes the annotation of the ELEMENT.
         *
         * Example: attach triggers in waveform curves. */
        readonly "Type": SdcPmCodedValue;
    };
}
/** Numeric value of a METRIC state. */
export interface SdcPmNumericMetricValue {
    readonly type: "pm:NumericMetricValue";
    readonly attributes: {
        /** Time when measurement activity was started. */
        readonly "StartTime"?: SdcPmTimestamp;
        /** Time when measurement activity was stopped. */
        readonly "StopTime"?: SdcPmTimestamp;
        /** Time when determined value has been derived from measurement. */
        readonly "DeterminationTime"?: SdcPmTimestamp;
        readonly "Value"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** The quality state of the determined value of a METRIC. */
        readonly "MetricQuality": SdcPmAbstractMetricValueMetricQuality;
        /** Annotation of a METRIC state value. */
        readonly "Annotation": readonly (SdcPmAbstractMetricValueAnnotation)[];
    };
}
/** String value of a METRIC state. */
export interface SdcPmStringMetricValue {
    readonly type: "pm:StringMetricValue";
    readonly attributes: {
        /** Time when measurement activity was started. */
        readonly "StartTime"?: SdcPmTimestamp;
        /** Time when measurement activity was stopped. */
        readonly "StopTime"?: SdcPmTimestamp;
        /** Time when determined value has been derived from measurement. */
        readonly "DeterminationTime"?: SdcPmTimestamp;
        readonly "Value"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** The quality state of the determined value of a METRIC. */
        readonly "MetricQuality": SdcPmAbstractMetricValueMetricQuality;
        /** Annotation of a METRIC state value. */
        readonly "Annotation": readonly (SdcPmAbstractMetricValueAnnotation)[];
    };
}
/** Defines the real-time sample array value type comprising a whitespace separated list of decimal numbers. */
export type SdcPmRealTimeValueType = readonly (string)[];
/** Type that contains sequences of values, i.e., sample arrays.
 *
 * The ./pmMetricQuality ELEMENT relates to all samples.
 *
 * NOTE 1—pm:Timestamp (see base: pm:AbstractMetricValue) refers to the first value of the array. The individual timestamps of the values can thus be computed from the sample rate (see pm:RealTimeSampleArrayMetricDescriptor).
 * NOTE 2—If ./pmMetricQuality cannot be applied to all samples due to, e.g., some invalid values, a SERVICE PROVIDER can decide to set ./pmMetricQuality/@Validity to "Qst" or "Inv". */
export interface SdcPmSampleArrayValue {
    readonly type: "pm:SampleArrayValue";
    readonly attributes: {
        /** Time when measurement activity was started. */
        readonly "StartTime"?: SdcPmTimestamp;
        /** Time when measurement activity was stopped. */
        readonly "StopTime"?: SdcPmTimestamp;
        /** Time when determined value has been derived from measurement. */
        readonly "DeterminationTime"?: SdcPmTimestamp;
        readonly "Samples"?: SdcPmRealTimeValueType;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** The quality state of the determined value of a METRIC. */
        readonly "MetricQuality": SdcPmAbstractMetricValueMetricQuality;
        /** Annotation of a METRIC state value. */
        readonly "Annotation": readonly (SdcPmAbstractMetricValueAnnotation)[];
        /** Annotations MAY only apply to specific values in the real-time sample array. The ApplyAnnotation set relates annotations to sample indices. If no ApplyAnnotation ELEMENT is provided all annotations are valid for all values in the context. */
        readonly "ApplyAnnotation": readonly (SdcPmSampleArrayValueApplyAnnotation)[];
    };
}
export interface SdcPmSampleArrayValueApplyAnnotation {
    readonly type: "pm:SampleArrayValue_ApplyAnnotation";
    readonly attributes: {
        /** Index number of the annotation that is addressed by the ApplyAnnotation ELEMENT. The index number refers to the (n+1)-nth pm:AbstractMetricValue/pm:Annotation ELEMENT. Hence, numbering is zero-based. */
        readonly "AnnotationIndex": string;
        /** Index number of the sample the defined annotation refers to. The index number addresses the (n+1)-nth number in the pm:RealTimeSampleArrayValue/pm:Samples ATTRIBUTE. Hence, numbering is zero-based. */
        readonly "SampleIndex": string;
    };
    readonly elements: {};
}
/** The METRIC category makes it possible to distinguish between different manifestations of a METRIC like measurements, settings or recommendations.
 *
 * Example: if the respiratory rate can be adjusted and the ventilator is smart and provides a recommendation, there are likely be at least three METRICs with a type of "Respiratory Rate":
 *
 * - 1 METRIC with MetricCategory set to Measurement. This METRIC is the actual measured value.
 * - 1 METRIC with MetricCategory set to Setting. This METRIC is the adjustable value.
 * - 1 METRIC with MetricCategory set to Recommendation. This METRIC is the recommended value derived from some smart algorithm. */
export type SdcPmMetricCategory = "Unspec" | "Msrmt" | "Clc" | "Set" | "Preset" | "Rcmm";
/** In some circumstances, e.g., in spot-check situations or when dealing with settings, METRIC values might be entered manually. DerivationMethod provides an enumeration to designate if a METRIC is set automatically or manually. */
export type SdcPmDerivationMethod = "Auto" | "Man";
/** Availability of the means that derives the METRIC state. */
export type SdcPmMetricAvailability = "Intr" | "Cont";
/** A list of CONTAINMENT TREE ENTRY handle references. */
export type SdcPmEntryRef = readonly (SdcPmHandleRef)[];
/** An abstract descriptor for a METRIC. */
export interface SdcPmAbstractMetricDescriptor {
    readonly type: "pm:AbstractMetricDescriptor";
    readonly attributes: {
        /** The unique HANDLE of the descriptor. The HANDLE can be used by pm:AbstractState to reference the descriptor. */
        readonly "Handle": SdcPmHandle;
        /** DescriptorVersion is incremented by one with every descriptor modification. The implied value for the initial descriptor instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmVersionCounter;
        /** The safety classification of the data that is described with this descriptor. The implied value SHALL be "Inf". */
        readonly "SafetyClassification"?: SdcPmSafetyClassification;
        /** See pm:MetricCategory. */
        readonly "MetricCategory": SdcPmMetricCategory;
        /** See pm:DerivationMethod. The default value SHALL be applied, depending on pm:AbstractDescriptor/@MetricCategory.
         *
         * - If pm:AbstractDescriptor/@MetricCategory is "Set" or "Preset", then the default value of DerivationMethod is "Man"
         * - If pm:AbstractDescriptor/@MetricCategory is "Clc", "Msrmt", "Rcmm", then the default value of DerivationMethod is "Auto"
         * - If pm:AbstractDescriptor/@MetricCategory is "Unspec", then no default value is being implied */
        readonly "DerivationMethod"?: SdcPmDerivationMethod;
        /** See pm:MetricAvailability. */
        readonly "MetricAvailability": SdcPmMetricAvailability;
        /** Maximum duration between start and stop time of measurment. */
        readonly "MaxMeasurementTime"?: string;
        /** Maximum delay to real time.
         * For a measurement or calculation, the maximum delay to real time is the estimated or known maximum difference between the point in time when a physical variable value has been present and when the value has been computed and is ready for communication. This MAY include an averaging period, but it does not include the communication delay.
         * For a setting, the maximum delay to real time is the estimated or known maximum difference between the point in time when a setting has been confirmed to be applicable and the time when the setting becomes effective on the actuator. This does not include any communication delay. */
        readonly "MaxDelayTime"?: string;
        /** The maximum time interval between two determination steps of determined values under normal conditions.
         *
         * - For METRICs with sample arrays as determined values where the availability is not continuous, this is the period of time between two determination steps, e.g., waveform snippets that are periodically determined.
         * - For METRICs with sample arrays as determined values where the availability is continuous, this is the period of time until the next waveform frame is generated.
         *
         * NOTE—The determination period that is defined in the descriptor, might not be the currently active determination period. The active determination period is part of the METRIC state. */
        readonly "DeterminationPeriod"?: string;
        /** Given the timestamp of a measured METRIC value. The OPTIONAL ATTRIBUTE LifeTimePeriod defines the duration after the measured METRIC value is not useful anymore.
         *
         * Example: a non-invasive blood pressure measured intermittently might only be considered useful for 24 hours. Hence, LifeTimePeriod would be "PT24H". */
        readonly "LifeTimePeriod"?: string;
        /** ActivationDuration defines the maximum time period pm:AbstractMetricState/@Activation is "On" before it changes to any other state.
         *
         * NOTE—ActivationDuration is used to indicate the time that a measurement is performed after it has been activated. Example: if automatically measured NIBP is limited to a certain time period only in order to ensure that blood flow in the arm is ensured, then ActivationDuration could have a value of, e.g., five minutes. */
        readonly "ActivationDuration"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** The descriptor type that provides specific information about the descriptor instance, e.g., an pm:MdsDescriptor that designates an anesthesia workstation. */
        readonly "Type"?: SdcPmCodedValue;
        /** CODED VALUE for the unit of a METRIC.
         *
         * NOTE—If the METRIC is dimensionless and has no unit, use the corresponding CODE from the CODING SYSTEM (e.g., 262656 (4::512) for IEEE 11073-10101 MDC_DIM_DIMLESS). */
        readonly "Unit": SdcPmCodedValue;
        /** OPTIONAL list of CODED VALUEs that describe the body sites where the METRIC is derived from or where it is applied to. */
        readonly "BodySite": readonly (SdcPmCodedValue)[];
        /** Relation allows the modelling of relationships between a metric and other containtment tree entries. Related containment tree entries are defined in ./@Entries, whereby the flavor of a relationship can be set up in ./@Kind.
         *
         * The cardinality of Relation is zero or more in order to express relations of different flavors for the same METRIC.
         *
         * NOTE—Example: some settings of high frequency cutting devices cause changes in measurements (e.g., current form can influences the maximum emitted power). If such a setting is controllable by external means, presumably the SERVICE CONSUMER wants to be able to gain knowledge of affected measurements, which might be then accessed through the Relation element. */
        readonly "Relation": readonly (SdcPmAbstractMetricDescriptorRelation)[];
    };
}
export interface SdcPmAbstractMetricDescriptorRelation {
    readonly type: "pm:AbstractMetricDescriptor_Relation";
    readonly attributes: {
        /** Kind specifies the relationship between the METRIC and referenced containment tree entries. Referenced containment tree entries are defined in ./pm:Relation/@Entries. */
        readonly "Kind": SdcPmAbstractMetricDescriptorRelationKind;
        /** List of HANDLE references that relate to the METRIC. The relationship flavor is defined in ./pm:Relation/@Kind. */
        readonly "Entries": SdcPmEntryRef;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Code allows to semantically describe the relationship between the METRIC and the list of related containment tree entries defined in ./pm:Relation/@Entries. */
        readonly "Code"?: SdcPmCodedValue;
        /** Identification allow relations to be grouped by instance identifiers.
         *
         * NOTE—By that a SERVICE PROVIDER can, e.g., group sets of recommendations or presettings in order to allow easy identification. */
        readonly "Identification"?: SdcPmInstanceIdentifier | SdcPmOperatingJurisdiction;
    };
}
export type SdcPmAbstractMetricDescriptorRelationKind = "Rcm" | "PS" | "SST" | "ECE" | "DCE" | "Oth";
/** Abstract state of a METRIC. */
export interface SdcPmAbstractMetricState {
    readonly type: "pm:AbstractMetricState";
    readonly attributes: {
        /** StateVersion is incremented by one with every state modification. The implied value for the initial state instance SHALL be "0". */
        readonly "StateVersion"?: SdcPmVersionCounter;
        /** The HANDLE reference of a descriptor to which the state belongs. */
        readonly "DescriptorHandle": SdcPmHandleRef;
        /** The current version of the descriptor to that the state belongs to. The implied value for the initial state instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmReferencedVersion;
        /** The activation state of a METRIC. The implied value SHALL be "On". */
        readonly "ActivationState"?: SdcPmComponentActivation;
        /** OPTIONAL information of the currently active determination repetition time if it is different from the default determination time that is defined in the descriptive part. ActiveDeterminationPeriod is not necessarily the same as the update period of the periodic event service. */
        readonly "ActiveDeterminationPeriod"?: string;
        /** OPTIONAL currently active life-time period that supersedes pm:AbstractMetricDescriptor/@LifeTimePeriod. */
        readonly "LifeTimePeriod"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** OPTIONAL list of CODED VALUEs that describe the body sites where the measurement is performed or where the setting is applied to.
         * This list of body sites MAY provide more details to location of the measurement or setting that are be available at runtime only or that changes at runtime of the POC MEDICAL DEVICE. It SHOULD NOT contradict the location that has been listed in the descriptor.
         *
         * Example: if in the descriptor the location "Upper Abdomen" is defined, than the state's body site give more details to where the measurement is performed like "Upper Right Quadrant" and "Liver". */
        readonly "BodySite": readonly (SdcPmCodedValue)[];
        /** The physical connector number for this METRIC, see pm:PhysicalConnectorInfo. */
        readonly "PhysicalConnector"?: SdcPmPhysicalConnectorInfo;
    };
}
/** Specification of a METRIC descriptor type that represents a single numerical measurement and status information. Example: a heart rate measurement. */
export interface SdcPmNumericMetricDescriptor {
    readonly type: "pm:NumericMetricDescriptor";
    readonly attributes: {
        /** The unique HANDLE of the descriptor. The HANDLE can be used by pm:AbstractState to reference the descriptor. */
        readonly "Handle": SdcPmHandle;
        /** DescriptorVersion is incremented by one with every descriptor modification. The implied value for the initial descriptor instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmVersionCounter;
        /** The safety classification of the data that is described with this descriptor. The implied value SHALL be "Inf". */
        readonly "SafetyClassification"?: SdcPmSafetyClassification;
        /** See pm:MetricCategory. */
        readonly "MetricCategory": SdcPmMetricCategory;
        /** See pm:DerivationMethod. The default value SHALL be applied, depending on pm:AbstractDescriptor/@MetricCategory.
         *
         * - If pm:AbstractDescriptor/@MetricCategory is "Set" or "Preset", then the default value of DerivationMethod is "Man"
         * - If pm:AbstractDescriptor/@MetricCategory is "Clc", "Msrmt", "Rcmm", then the default value of DerivationMethod is "Auto"
         * - If pm:AbstractDescriptor/@MetricCategory is "Unspec", then no default value is being implied */
        readonly "DerivationMethod"?: SdcPmDerivationMethod;
        /** See pm:MetricAvailability. */
        readonly "MetricAvailability": SdcPmMetricAvailability;
        /** Maximum duration between start and stop time of measurment. */
        readonly "MaxMeasurementTime"?: string;
        /** Maximum delay to real time.
         * For a measurement or calculation, the maximum delay to real time is the estimated or known maximum difference between the point in time when a physical variable value has been present and when the value has been computed and is ready for communication. This MAY include an averaging period, but it does not include the communication delay.
         * For a setting, the maximum delay to real time is the estimated or known maximum difference between the point in time when a setting has been confirmed to be applicable and the time when the setting becomes effective on the actuator. This does not include any communication delay. */
        readonly "MaxDelayTime"?: string;
        /** The maximum time interval between two determination steps of determined values under normal conditions.
         *
         * - For METRICs with sample arrays as determined values where the availability is not continuous, this is the period of time between two determination steps, e.g., waveform snippets that are periodically determined.
         * - For METRICs with sample arrays as determined values where the availability is continuous, this is the period of time until the next waveform frame is generated.
         *
         * NOTE—The determination period that is defined in the descriptor, might not be the currently active determination period. The active determination period is part of the METRIC state. */
        readonly "DeterminationPeriod"?: string;
        /** Given the timestamp of a measured METRIC value. The OPTIONAL ATTRIBUTE LifeTimePeriod defines the duration after the measured METRIC value is not useful anymore.
         *
         * Example: a non-invasive blood pressure measured intermittently might only be considered useful for 24 hours. Hence, LifeTimePeriod would be "PT24H". */
        readonly "LifeTimePeriod"?: string;
        /** ActivationDuration defines the maximum time period pm:AbstractMetricState/@Activation is "On" before it changes to any other state.
         *
         * NOTE—ActivationDuration is used to indicate the time that a measurement is performed after it has been activated. Example: if automatically measured NIBP is limited to a certain time period only in order to ensure that blood flow in the arm is ensured, then ActivationDuration could have a value of, e.g., five minutes. */
        readonly "ActivationDuration"?: string;
        /** The resolution of the means to determine the METRIC's value. The resolution is the minimum determinable difference between two determined values. */
        readonly "Resolution": string;
        /** Timespan from where the measured values are used to determine the METRIC's value by averaging with some algorithm.
         *
         * NOTE—The averaging period defined in the descriptor might be not the currently active averaging period. The active averaging period is part of pm:NumericMetricState. */
        readonly "AveragingPeriod"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** The descriptor type that provides specific information about the descriptor instance, e.g., an pm:MdsDescriptor that designates an anesthesia workstation. */
        readonly "Type"?: SdcPmCodedValue;
        /** CODED VALUE for the unit of a METRIC.
         *
         * NOTE—If the METRIC is dimensionless and has no unit, use the corresponding CODE from the CODING SYSTEM (e.g., 262656 (4::512) for IEEE 11073-10101 MDC_DIM_DIMLESS). */
        readonly "Unit": SdcPmCodedValue;
        /** OPTIONAL list of CODED VALUEs that describe the body sites where the METRIC is derived from or where it is applied to. */
        readonly "BodySite": readonly (SdcPmCodedValue)[];
        /** Relation allows the modelling of relationships between a metric and other containtment tree entries. Related containment tree entries are defined in ./@Entries, whereby the flavor of a relationship can be set up in ./@Kind.
         *
         * The cardinality of Relation is zero or more in order to express relations of different flavors for the same METRIC.
         *
         * NOTE—Example: some settings of high frequency cutting devices cause changes in measurements (e.g., current form can influences the maximum emitted power). If such a setting is controllable by external means, presumably the SERVICE CONSUMER wants to be able to gain knowledge of affected measurements, which might be then accessed through the Relation element. */
        readonly "Relation": readonly (SdcPmAbstractMetricDescriptorRelation)[];
        /** The technical possible range of determined values. */
        readonly "TechnicalRange": readonly (SdcPmRange)[];
    };
}
/** State of a numeric METRIC. */
export interface SdcPmNumericMetricState {
    readonly type: "pm:NumericMetricState";
    readonly attributes: {
        /** StateVersion is incremented by one with every state modification. The implied value for the initial state instance SHALL be "0". */
        readonly "StateVersion"?: SdcPmVersionCounter;
        /** The HANDLE reference of a descriptor to which the state belongs. */
        readonly "DescriptorHandle": SdcPmHandleRef;
        /** The current version of the descriptor to that the state belongs to. The implied value for the initial state instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmReferencedVersion;
        /** The activation state of a METRIC. The implied value SHALL be "On". */
        readonly "ActivationState"?: SdcPmComponentActivation;
        /** OPTIONAL information of the currently active determination repetition time if it is different from the default determination time that is defined in the descriptive part. ActiveDeterminationPeriod is not necessarily the same as the update period of the periodic event service. */
        readonly "ActiveDeterminationPeriod"?: string;
        /** OPTIONAL currently active life-time period that supersedes pm:AbstractMetricDescriptor/@LifeTimePeriod. */
        readonly "LifeTimePeriod"?: string;
        /** OPTIONAL information of the currently active time period used to average values if it is different from the default value that is defined in the descriptor. */
        readonly "ActiveAveragingPeriod"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** OPTIONAL list of CODED VALUEs that describe the body sites where the measurement is performed or where the setting is applied to.
         * This list of body sites MAY provide more details to location of the measurement or setting that are be available at runtime only or that changes at runtime of the POC MEDICAL DEVICE. It SHOULD NOT contradict the location that has been listed in the descriptor.
         *
         * Example: if in the descriptor the location "Upper Abdomen" is defined, than the state's body site give more details to where the measurement is performed like "Upper Right Quadrant" and "Liver". */
        readonly "BodySite": readonly (SdcPmCodedValue)[];
        /** The physical connector number for this METRIC, see pm:PhysicalConnectorInfo. */
        readonly "PhysicalConnector"?: SdcPmPhysicalConnectorInfo;
        /** OPTIONAL current value of the METRIC. */
        readonly "MetricValue"?: SdcPmNumericMetricValue;
        /** The physiological reasonable range of determined values.
         *
         * NOTE—This is not an alarming range. */
        readonly "PhysiologicalRange": readonly (SdcPmRange)[];
    };
}
/** A string METRIC represents a textual status or annotation information. */
export interface SdcPmStringMetricDescriptor {
    readonly type: "pm:StringMetricDescriptor";
    readonly attributes: {
        /** The unique HANDLE of the descriptor. The HANDLE can be used by pm:AbstractState to reference the descriptor. */
        readonly "Handle": SdcPmHandle;
        /** DescriptorVersion is incremented by one with every descriptor modification. The implied value for the initial descriptor instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmVersionCounter;
        /** The safety classification of the data that is described with this descriptor. The implied value SHALL be "Inf". */
        readonly "SafetyClassification"?: SdcPmSafetyClassification;
        /** See pm:MetricCategory. */
        readonly "MetricCategory": SdcPmMetricCategory;
        /** See pm:DerivationMethod. The default value SHALL be applied, depending on pm:AbstractDescriptor/@MetricCategory.
         *
         * - If pm:AbstractDescriptor/@MetricCategory is "Set" or "Preset", then the default value of DerivationMethod is "Man"
         * - If pm:AbstractDescriptor/@MetricCategory is "Clc", "Msrmt", "Rcmm", then the default value of DerivationMethod is "Auto"
         * - If pm:AbstractDescriptor/@MetricCategory is "Unspec", then no default value is being implied */
        readonly "DerivationMethod"?: SdcPmDerivationMethod;
        /** See pm:MetricAvailability. */
        readonly "MetricAvailability": SdcPmMetricAvailability;
        /** Maximum duration between start and stop time of measurment. */
        readonly "MaxMeasurementTime"?: string;
        /** Maximum delay to real time.
         * For a measurement or calculation, the maximum delay to real time is the estimated or known maximum difference between the point in time when a physical variable value has been present and when the value has been computed and is ready for communication. This MAY include an averaging period, but it does not include the communication delay.
         * For a setting, the maximum delay to real time is the estimated or known maximum difference between the point in time when a setting has been confirmed to be applicable and the time when the setting becomes effective on the actuator. This does not include any communication delay. */
        readonly "MaxDelayTime"?: string;
        /** The maximum time interval between two determination steps of determined values under normal conditions.
         *
         * - For METRICs with sample arrays as determined values where the availability is not continuous, this is the period of time between two determination steps, e.g., waveform snippets that are periodically determined.
         * - For METRICs with sample arrays as determined values where the availability is continuous, this is the period of time until the next waveform frame is generated.
         *
         * NOTE—The determination period that is defined in the descriptor, might not be the currently active determination period. The active determination period is part of the METRIC state. */
        readonly "DeterminationPeriod"?: string;
        /** Given the timestamp of a measured METRIC value. The OPTIONAL ATTRIBUTE LifeTimePeriod defines the duration after the measured METRIC value is not useful anymore.
         *
         * Example: a non-invasive blood pressure measured intermittently might only be considered useful for 24 hours. Hence, LifeTimePeriod would be "PT24H". */
        readonly "LifeTimePeriod"?: string;
        /** ActivationDuration defines the maximum time period pm:AbstractMetricState/@Activation is "On" before it changes to any other state.
         *
         * NOTE—ActivationDuration is used to indicate the time that a measurement is performed after it has been activated. Example: if automatically measured NIBP is limited to a certain time period only in order to ensure that blood flow in the arm is ensured, then ActivationDuration could have a value of, e.g., five minutes. */
        readonly "ActivationDuration"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** The descriptor type that provides specific information about the descriptor instance, e.g., an pm:MdsDescriptor that designates an anesthesia workstation. */
        readonly "Type"?: SdcPmCodedValue;
        /** CODED VALUE for the unit of a METRIC.
         *
         * NOTE—If the METRIC is dimensionless and has no unit, use the corresponding CODE from the CODING SYSTEM (e.g., 262656 (4::512) for IEEE 11073-10101 MDC_DIM_DIMLESS). */
        readonly "Unit": SdcPmCodedValue;
        /** OPTIONAL list of CODED VALUEs that describe the body sites where the METRIC is derived from or where it is applied to. */
        readonly "BodySite": readonly (SdcPmCodedValue)[];
        /** Relation allows the modelling of relationships between a metric and other containtment tree entries. Related containment tree entries are defined in ./@Entries, whereby the flavor of a relationship can be set up in ./@Kind.
         *
         * The cardinality of Relation is zero or more in order to express relations of different flavors for the same METRIC.
         *
         * NOTE—Example: some settings of high frequency cutting devices cause changes in measurements (e.g., current form can influences the maximum emitted power). If such a setting is controllable by external means, presumably the SERVICE CONSUMER wants to be able to gain knowledge of affected measurements, which might be then accessed through the Relation element. */
        readonly "Relation": readonly (SdcPmAbstractMetricDescriptorRelation)[];
    };
}
/** State of a string METRIC. */
export interface SdcPmStringMetricState {
    readonly type: "pm:StringMetricState";
    readonly attributes: {
        /** StateVersion is incremented by one with every state modification. The implied value for the initial state instance SHALL be "0". */
        readonly "StateVersion"?: SdcPmVersionCounter;
        /** The HANDLE reference of a descriptor to which the state belongs. */
        readonly "DescriptorHandle": SdcPmHandleRef;
        /** The current version of the descriptor to that the state belongs to. The implied value for the initial state instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmReferencedVersion;
        /** The activation state of a METRIC. The implied value SHALL be "On". */
        readonly "ActivationState"?: SdcPmComponentActivation;
        /** OPTIONAL information of the currently active determination repetition time if it is different from the default determination time that is defined in the descriptive part. ActiveDeterminationPeriod is not necessarily the same as the update period of the periodic event service. */
        readonly "ActiveDeterminationPeriod"?: string;
        /** OPTIONAL currently active life-time period that supersedes pm:AbstractMetricDescriptor/@LifeTimePeriod. */
        readonly "LifeTimePeriod"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** OPTIONAL list of CODED VALUEs that describe the body sites where the measurement is performed or where the setting is applied to.
         * This list of body sites MAY provide more details to location of the measurement or setting that are be available at runtime only or that changes at runtime of the POC MEDICAL DEVICE. It SHOULD NOT contradict the location that has been listed in the descriptor.
         *
         * Example: if in the descriptor the location "Upper Abdomen" is defined, than the state's body site give more details to where the measurement is performed like "Upper Right Quadrant" and "Liver". */
        readonly "BodySite": readonly (SdcPmCodedValue)[];
        /** The physical connector number for this METRIC, see pm:PhysicalConnectorInfo. */
        readonly "PhysicalConnector"?: SdcPmPhysicalConnectorInfo;
        /** OPTIONAL current value of the METRIC. */
        readonly "MetricValue"?: SdcPmStringMetricValue;
    };
}
/** An enumerated string METRIC represents a textual status or annotation information with a constrained set of possible values.
 *
 * Example: a ventilation mode. */
export interface SdcPmEnumStringMetricDescriptor {
    readonly type: "pm:EnumStringMetricDescriptor";
    readonly attributes: {
        /** The unique HANDLE of the descriptor. The HANDLE can be used by pm:AbstractState to reference the descriptor. */
        readonly "Handle": SdcPmHandle;
        /** DescriptorVersion is incremented by one with every descriptor modification. The implied value for the initial descriptor instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmVersionCounter;
        /** The safety classification of the data that is described with this descriptor. The implied value SHALL be "Inf". */
        readonly "SafetyClassification"?: SdcPmSafetyClassification;
        /** See pm:MetricCategory. */
        readonly "MetricCategory": SdcPmMetricCategory;
        /** See pm:DerivationMethod. The default value SHALL be applied, depending on pm:AbstractDescriptor/@MetricCategory.
         *
         * - If pm:AbstractDescriptor/@MetricCategory is "Set" or "Preset", then the default value of DerivationMethod is "Man"
         * - If pm:AbstractDescriptor/@MetricCategory is "Clc", "Msrmt", "Rcmm", then the default value of DerivationMethod is "Auto"
         * - If pm:AbstractDescriptor/@MetricCategory is "Unspec", then no default value is being implied */
        readonly "DerivationMethod"?: SdcPmDerivationMethod;
        /** See pm:MetricAvailability. */
        readonly "MetricAvailability": SdcPmMetricAvailability;
        /** Maximum duration between start and stop time of measurment. */
        readonly "MaxMeasurementTime"?: string;
        /** Maximum delay to real time.
         * For a measurement or calculation, the maximum delay to real time is the estimated or known maximum difference between the point in time when a physical variable value has been present and when the value has been computed and is ready for communication. This MAY include an averaging period, but it does not include the communication delay.
         * For a setting, the maximum delay to real time is the estimated or known maximum difference between the point in time when a setting has been confirmed to be applicable and the time when the setting becomes effective on the actuator. This does not include any communication delay. */
        readonly "MaxDelayTime"?: string;
        /** The maximum time interval between two determination steps of determined values under normal conditions.
         *
         * - For METRICs with sample arrays as determined values where the availability is not continuous, this is the period of time between two determination steps, e.g., waveform snippets that are periodically determined.
         * - For METRICs with sample arrays as determined values where the availability is continuous, this is the period of time until the next waveform frame is generated.
         *
         * NOTE—The determination period that is defined in the descriptor, might not be the currently active determination period. The active determination period is part of the METRIC state. */
        readonly "DeterminationPeriod"?: string;
        /** Given the timestamp of a measured METRIC value. The OPTIONAL ATTRIBUTE LifeTimePeriod defines the duration after the measured METRIC value is not useful anymore.
         *
         * Example: a non-invasive blood pressure measured intermittently might only be considered useful for 24 hours. Hence, LifeTimePeriod would be "PT24H". */
        readonly "LifeTimePeriod"?: string;
        /** ActivationDuration defines the maximum time period pm:AbstractMetricState/@Activation is "On" before it changes to any other state.
         *
         * NOTE—ActivationDuration is used to indicate the time that a measurement is performed after it has been activated. Example: if automatically measured NIBP is limited to a certain time period only in order to ensure that blood flow in the arm is ensured, then ActivationDuration could have a value of, e.g., five minutes. */
        readonly "ActivationDuration"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** The descriptor type that provides specific information about the descriptor instance, e.g., an pm:MdsDescriptor that designates an anesthesia workstation. */
        readonly "Type"?: SdcPmCodedValue;
        /** CODED VALUE for the unit of a METRIC.
         *
         * NOTE—If the METRIC is dimensionless and has no unit, use the corresponding CODE from the CODING SYSTEM (e.g., 262656 (4::512) for IEEE 11073-10101 MDC_DIM_DIMLESS). */
        readonly "Unit": SdcPmCodedValue;
        /** OPTIONAL list of CODED VALUEs that describe the body sites where the METRIC is derived from or where it is applied to. */
        readonly "BodySite": readonly (SdcPmCodedValue)[];
        /** Relation allows the modelling of relationships between a metric and other containtment tree entries. Related containment tree entries are defined in ./@Entries, whereby the flavor of a relationship can be set up in ./@Kind.
         *
         * The cardinality of Relation is zero or more in order to express relations of different flavors for the same METRIC.
         *
         * NOTE—Example: some settings of high frequency cutting devices cause changes in measurements (e.g., current form can influences the maximum emitted power). If such a setting is controllable by external means, presumably the SERVICE CONSUMER wants to be able to gain knowledge of affected measurements, which might be then accessed through the Relation element. */
        readonly "Relation": readonly (SdcPmAbstractMetricDescriptorRelation)[];
        /** List of values that the enumerated string METRIC accepts as a valid value. */
        readonly "AllowedValue": readonly (SdcPmEnumStringMetricDescriptorAllowedValue)[];
    };
}
export interface SdcPmEnumStringMetricDescriptorAllowedValue {
    readonly type: "pm:EnumStringMetricDescriptor_AllowedValue";
    readonly attributes: {};
    readonly elements: {
        /** Accepted string value. */
        readonly "Value": string;
        /** OPTIONAL pm:CodedValue to semantically describe the allowed value. */
        readonly "Type"?: SdcPmCodedValue;
        /** OPTIONAL identification to apply instance identifiers to each allowed value. */
        readonly "Identification"?: SdcPmInstanceIdentifier | SdcPmOperatingJurisdiction;
        /** OPTIONAL field to attach a dimensional measurement to each allowed value. */
        readonly "Characteristic"?: SdcPmMeasurement;
    };
}
/** State of an enumerated string METRIC. */
export interface SdcPmEnumStringMetricState {
    readonly type: "pm:EnumStringMetricState";
    readonly attributes: {
        /** StateVersion is incremented by one with every state modification. The implied value for the initial state instance SHALL be "0". */
        readonly "StateVersion"?: SdcPmVersionCounter;
        /** The HANDLE reference of a descriptor to which the state belongs. */
        readonly "DescriptorHandle": SdcPmHandleRef;
        /** The current version of the descriptor to that the state belongs to. The implied value for the initial state instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmReferencedVersion;
        /** The activation state of a METRIC. The implied value SHALL be "On". */
        readonly "ActivationState"?: SdcPmComponentActivation;
        /** OPTIONAL information of the currently active determination repetition time if it is different from the default determination time that is defined in the descriptive part. ActiveDeterminationPeriod is not necessarily the same as the update period of the periodic event service. */
        readonly "ActiveDeterminationPeriod"?: string;
        /** OPTIONAL currently active life-time period that supersedes pm:AbstractMetricDescriptor/@LifeTimePeriod. */
        readonly "LifeTimePeriod"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** OPTIONAL list of CODED VALUEs that describe the body sites where the measurement is performed or where the setting is applied to.
         * This list of body sites MAY provide more details to location of the measurement or setting that are be available at runtime only or that changes at runtime of the POC MEDICAL DEVICE. It SHOULD NOT contradict the location that has been listed in the descriptor.
         *
         * Example: if in the descriptor the location "Upper Abdomen" is defined, than the state's body site give more details to where the measurement is performed like "Upper Right Quadrant" and "Liver". */
        readonly "BodySite": readonly (SdcPmCodedValue)[];
        /** The physical connector number for this METRIC, see pm:PhysicalConnectorInfo. */
        readonly "PhysicalConnector"?: SdcPmPhysicalConnectorInfo;
        /** OPTIONAL current value of the METRIC. */
        readonly "MetricValue"?: SdcPmStringMetricValue;
    };
}
/** Declares a sample array that represents a real-time continuous waveform. An example would be an electrocardiogram (ECG) real-time wave. */
export interface SdcPmRealTimeSampleArrayMetricDescriptor {
    readonly type: "pm:RealTimeSampleArrayMetricDescriptor";
    readonly attributes: {
        /** The unique HANDLE of the descriptor. The HANDLE can be used by pm:AbstractState to reference the descriptor. */
        readonly "Handle": SdcPmHandle;
        /** DescriptorVersion is incremented by one with every descriptor modification. The implied value for the initial descriptor instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmVersionCounter;
        /** The safety classification of the data that is described with this descriptor. The implied value SHALL be "Inf". */
        readonly "SafetyClassification"?: SdcPmSafetyClassification;
        /** See pm:MetricCategory. */
        readonly "MetricCategory": SdcPmMetricCategory;
        /** See pm:DerivationMethod. The default value SHALL be applied, depending on pm:AbstractDescriptor/@MetricCategory.
         *
         * - If pm:AbstractDescriptor/@MetricCategory is "Set" or "Preset", then the default value of DerivationMethod is "Man"
         * - If pm:AbstractDescriptor/@MetricCategory is "Clc", "Msrmt", "Rcmm", then the default value of DerivationMethod is "Auto"
         * - If pm:AbstractDescriptor/@MetricCategory is "Unspec", then no default value is being implied */
        readonly "DerivationMethod"?: SdcPmDerivationMethod;
        /** See pm:MetricAvailability. */
        readonly "MetricAvailability": SdcPmMetricAvailability;
        /** Maximum duration between start and stop time of measurment. */
        readonly "MaxMeasurementTime"?: string;
        /** Maximum delay to real time.
         * For a measurement or calculation, the maximum delay to real time is the estimated or known maximum difference between the point in time when a physical variable value has been present and when the value has been computed and is ready for communication. This MAY include an averaging period, but it does not include the communication delay.
         * For a setting, the maximum delay to real time is the estimated or known maximum difference between the point in time when a setting has been confirmed to be applicable and the time when the setting becomes effective on the actuator. This does not include any communication delay. */
        readonly "MaxDelayTime"?: string;
        /** The maximum time interval between two determination steps of determined values under normal conditions.
         *
         * - For METRICs with sample arrays as determined values where the availability is not continuous, this is the period of time between two determination steps, e.g., waveform snippets that are periodically determined.
         * - For METRICs with sample arrays as determined values where the availability is continuous, this is the period of time until the next waveform frame is generated.
         *
         * NOTE—The determination period that is defined in the descriptor, might not be the currently active determination period. The active determination period is part of the METRIC state. */
        readonly "DeterminationPeriod"?: string;
        /** Given the timestamp of a measured METRIC value. The OPTIONAL ATTRIBUTE LifeTimePeriod defines the duration after the measured METRIC value is not useful anymore.
         *
         * Example: a non-invasive blood pressure measured intermittently might only be considered useful for 24 hours. Hence, LifeTimePeriod would be "PT24H". */
        readonly "LifeTimePeriod"?: string;
        /** ActivationDuration defines the maximum time period pm:AbstractMetricState/@Activation is "On" before it changes to any other state.
         *
         * NOTE—ActivationDuration is used to indicate the time that a measurement is performed after it has been activated. Example: if automatically measured NIBP is limited to a certain time period only in order to ensure that blood flow in the arm is ensured, then ActivationDuration could have a value of, e.g., five minutes. */
        readonly "ActivationDuration"?: string;
        /** The resolution of the means to determine the METRIC's value. The Resolution is the minimum determinable difference between two determined values. */
        readonly "Resolution": string;
        /** The sample period of the real-time sample array, i.e., how often waveform samples are generated. SamplePeriod is always given as a period between samples, e.g., 5 milliseconds. */
        readonly "SamplePeriod": string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** The descriptor type that provides specific information about the descriptor instance, e.g., an pm:MdsDescriptor that designates an anesthesia workstation. */
        readonly "Type"?: SdcPmCodedValue;
        /** CODED VALUE for the unit of a METRIC.
         *
         * NOTE—If the METRIC is dimensionless and has no unit, use the corresponding CODE from the CODING SYSTEM (e.g., 262656 (4::512) for IEEE 11073-10101 MDC_DIM_DIMLESS). */
        readonly "Unit": SdcPmCodedValue;
        /** OPTIONAL list of CODED VALUEs that describe the body sites where the METRIC is derived from or where it is applied to. */
        readonly "BodySite": readonly (SdcPmCodedValue)[];
        /** Relation allows the modelling of relationships between a metric and other containtment tree entries. Related containment tree entries are defined in ./@Entries, whereby the flavor of a relationship can be set up in ./@Kind.
         *
         * The cardinality of Relation is zero or more in order to express relations of different flavors for the same METRIC.
         *
         * NOTE—Example: some settings of high frequency cutting devices cause changes in measurements (e.g., current form can influences the maximum emitted power). If such a setting is controllable by external means, presumably the SERVICE CONSUMER wants to be able to gain knowledge of affected measurements, which might be then accessed through the Relation element. */
        readonly "Relation": readonly (SdcPmAbstractMetricDescriptorRelation)[];
        /** The maximum range of the values of the real-time sample array. */
        readonly "TechnicalRange": readonly (SdcPmRange)[];
    };
}
/** State of a stream METRIC descriptor. It contains a list of sample values. This sample array is used to transport waveform stream information. */
export interface SdcPmRealTimeSampleArrayMetricState {
    readonly type: "pm:RealTimeSampleArrayMetricState";
    readonly attributes: {
        /** StateVersion is incremented by one with every state modification. The implied value for the initial state instance SHALL be "0". */
        readonly "StateVersion"?: SdcPmVersionCounter;
        /** The HANDLE reference of a descriptor to which the state belongs. */
        readonly "DescriptorHandle": SdcPmHandleRef;
        /** The current version of the descriptor to that the state belongs to. The implied value for the initial state instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmReferencedVersion;
        /** The activation state of a METRIC. The implied value SHALL be "On". */
        readonly "ActivationState"?: SdcPmComponentActivation;
        /** OPTIONAL information of the currently active determination repetition time if it is different from the default determination time that is defined in the descriptive part. ActiveDeterminationPeriod is not necessarily the same as the update period of the periodic event service. */
        readonly "ActiveDeterminationPeriod"?: string;
        /** OPTIONAL currently active life-time period that supersedes pm:AbstractMetricDescriptor/@LifeTimePeriod. */
        readonly "LifeTimePeriod"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** OPTIONAL list of CODED VALUEs that describe the body sites where the measurement is performed or where the setting is applied to.
         * This list of body sites MAY provide more details to location of the measurement or setting that are be available at runtime only or that changes at runtime of the POC MEDICAL DEVICE. It SHOULD NOT contradict the location that has been listed in the descriptor.
         *
         * Example: if in the descriptor the location "Upper Abdomen" is defined, than the state's body site give more details to where the measurement is performed like "Upper Right Quadrant" and "Liver". */
        readonly "BodySite": readonly (SdcPmCodedValue)[];
        /** The physical connector number for this METRIC, see pm:PhysicalConnectorInfo. */
        readonly "PhysicalConnector"?: SdcPmPhysicalConnectorInfo;
        /** OPTIONAL current value of the METRIC. */
        readonly "MetricValue"?: SdcPmSampleArrayValue;
        /** The physiological reasonable range of determined values.
         *
         * NOTE—This is not an alarming range. */
        readonly "PhysiologicalRange": readonly (SdcPmRange)[];
    };
}
/** Declares a sample array that represents linear value distributions in the form of arrays containing scaled sample values. In contrast to real-time sample arrays, distribution sample arrays provide observed spatial values, not time points.
 *
 * NOTE—An example for a distribution sample array metric might be a fourier-transformed electroencephalogram to derive frequency distribution. */
export interface SdcPmDistributionSampleArrayMetricDescriptor {
    readonly type: "pm:DistributionSampleArrayMetricDescriptor";
    readonly attributes: {
        /** The unique HANDLE of the descriptor. The HANDLE can be used by pm:AbstractState to reference the descriptor. */
        readonly "Handle": SdcPmHandle;
        /** DescriptorVersion is incremented by one with every descriptor modification. The implied value for the initial descriptor instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmVersionCounter;
        /** The safety classification of the data that is described with this descriptor. The implied value SHALL be "Inf". */
        readonly "SafetyClassification"?: SdcPmSafetyClassification;
        /** See pm:MetricCategory. */
        readonly "MetricCategory": SdcPmMetricCategory;
        /** See pm:DerivationMethod. The default value SHALL be applied, depending on pm:AbstractDescriptor/@MetricCategory.
         *
         * - If pm:AbstractDescriptor/@MetricCategory is "Set" or "Preset", then the default value of DerivationMethod is "Man"
         * - If pm:AbstractDescriptor/@MetricCategory is "Clc", "Msrmt", "Rcmm", then the default value of DerivationMethod is "Auto"
         * - If pm:AbstractDescriptor/@MetricCategory is "Unspec", then no default value is being implied */
        readonly "DerivationMethod"?: SdcPmDerivationMethod;
        /** See pm:MetricAvailability. */
        readonly "MetricAvailability": SdcPmMetricAvailability;
        /** Maximum duration between start and stop time of measurment. */
        readonly "MaxMeasurementTime"?: string;
        /** Maximum delay to real time.
         * For a measurement or calculation, the maximum delay to real time is the estimated or known maximum difference between the point in time when a physical variable value has been present and when the value has been computed and is ready for communication. This MAY include an averaging period, but it does not include the communication delay.
         * For a setting, the maximum delay to real time is the estimated or known maximum difference between the point in time when a setting has been confirmed to be applicable and the time when the setting becomes effective on the actuator. This does not include any communication delay. */
        readonly "MaxDelayTime"?: string;
        /** The maximum time interval between two determination steps of determined values under normal conditions.
         *
         * - For METRICs with sample arrays as determined values where the availability is not continuous, this is the period of time between two determination steps, e.g., waveform snippets that are periodically determined.
         * - For METRICs with sample arrays as determined values where the availability is continuous, this is the period of time until the next waveform frame is generated.
         *
         * NOTE—The determination period that is defined in the descriptor, might not be the currently active determination period. The active determination period is part of the METRIC state. */
        readonly "DeterminationPeriod"?: string;
        /** Given the timestamp of a measured METRIC value. The OPTIONAL ATTRIBUTE LifeTimePeriod defines the duration after the measured METRIC value is not useful anymore.
         *
         * Example: a non-invasive blood pressure measured intermittently might only be considered useful for 24 hours. Hence, LifeTimePeriod would be "PT24H". */
        readonly "LifeTimePeriod"?: string;
        /** ActivationDuration defines the maximum time period pm:AbstractMetricState/@Activation is "On" before it changes to any other state.
         *
         * NOTE—ActivationDuration is used to indicate the time that a measurement is performed after it has been activated. Example: if automatically measured NIBP is limited to a certain time period only in order to ensure that blood flow in the arm is ensured, then ActivationDuration could have a value of, e.g., five minutes. */
        readonly "ActivationDuration"?: string;
        /** The resolution of the means to determine the METRIC's value. Resolution is the minimum determinable difference between two determined values. */
        readonly "Resolution": string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** The descriptor type that provides specific information about the descriptor instance, e.g., an pm:MdsDescriptor that designates an anesthesia workstation. */
        readonly "Type"?: SdcPmCodedValue;
        /** CODED VALUE for the unit of a METRIC.
         *
         * NOTE—If the METRIC is dimensionless and has no unit, use the corresponding CODE from the CODING SYSTEM (e.g., 262656 (4::512) for IEEE 11073-10101 MDC_DIM_DIMLESS). */
        readonly "Unit": SdcPmCodedValue;
        /** OPTIONAL list of CODED VALUEs that describe the body sites where the METRIC is derived from or where it is applied to. */
        readonly "BodySite": readonly (SdcPmCodedValue)[];
        /** Relation allows the modelling of relationships between a metric and other containtment tree entries. Related containment tree entries are defined in ./@Entries, whereby the flavor of a relationship can be set up in ./@Kind.
         *
         * The cardinality of Relation is zero or more in order to express relations of different flavors for the same METRIC.
         *
         * NOTE—Example: some settings of high frequency cutting devices cause changes in measurements (e.g., current form can influences the maximum emitted power). If such a setting is controllable by external means, presumably the SERVICE CONSUMER wants to be able to gain knowledge of affected measurements, which might be then accessed through the Relation element. */
        readonly "Relation": readonly (SdcPmAbstractMetricDescriptorRelation)[];
        /** The maximum range of the values of the distribution sample array. */
        readonly "TechnicalRange": readonly (SdcPmRange)[];
        /** The CODED VALUE that is used for domain values (x axis). */
        readonly "DomainUnit": SdcPmCodedValue;
        /** Minimum and maximum domain values. A linear scale is assumed unless a step width is given. */
        readonly "DistributionRange": SdcPmRange;
    };
}
/** State of a distribution sample array METRIC descriptor. It contains a list of sample values. This sample array is used to transport spatial range information. */
export interface SdcPmDistributionSampleArrayMetricState {
    readonly type: "pm:DistributionSampleArrayMetricState";
    readonly attributes: {
        /** StateVersion is incremented by one with every state modification. The implied value for the initial state instance SHALL be "0". */
        readonly "StateVersion"?: SdcPmVersionCounter;
        /** The HANDLE reference of a descriptor to which the state belongs. */
        readonly "DescriptorHandle": SdcPmHandleRef;
        /** The current version of the descriptor to that the state belongs to. The implied value for the initial state instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmReferencedVersion;
        /** The activation state of a METRIC. The implied value SHALL be "On". */
        readonly "ActivationState"?: SdcPmComponentActivation;
        /** OPTIONAL information of the currently active determination repetition time if it is different from the default determination time that is defined in the descriptive part. ActiveDeterminationPeriod is not necessarily the same as the update period of the periodic event service. */
        readonly "ActiveDeterminationPeriod"?: string;
        /** OPTIONAL currently active life-time period that supersedes pm:AbstractMetricDescriptor/@LifeTimePeriod. */
        readonly "LifeTimePeriod"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** OPTIONAL list of CODED VALUEs that describe the body sites where the measurement is performed or where the setting is applied to.
         * This list of body sites MAY provide more details to location of the measurement or setting that are be available at runtime only or that changes at runtime of the POC MEDICAL DEVICE. It SHOULD NOT contradict the location that has been listed in the descriptor.
         *
         * Example: if in the descriptor the location "Upper Abdomen" is defined, than the state's body site give more details to where the measurement is performed like "Upper Right Quadrant" and "Liver". */
        readonly "BodySite": readonly (SdcPmCodedValue)[];
        /** The physical connector number for this METRIC, see pm:PhysicalConnectorInfo. */
        readonly "PhysicalConnector"?: SdcPmPhysicalConnectorInfo;
        /** OPTIONAL current value of the METRIC. */
        readonly "MetricValue"?: SdcPmSampleArrayValue;
        /** The physiological reasonable range of determined values.
         *
         * NOTE—This is not an alarming range. */
        readonly "PhysiologicalRange": readonly (SdcPmRange)[];
    };
}
/** A list of operation handle references. */
export type SdcPmOperationRef = readonly (SdcPmHandleRef)[];
/** ScoDescriptor describes the capabilities of the SCO. */
export interface SdcPmScoDescriptor {
    readonly type: "pm:ScoDescriptor";
    readonly attributes: {
        /** The unique HANDLE of the descriptor. The HANDLE can be used by pm:AbstractState to reference the descriptor. */
        readonly "Handle": SdcPmHandle;
        /** DescriptorVersion is incremented by one with every descriptor modification. The implied value for the initial descriptor instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmVersionCounter;
        /** The safety classification of the data that is described with this descriptor. The implied value SHALL be "Inf". */
        readonly "SafetyClassification"?: SdcPmSafetyClassification;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** The descriptor type that provides specific information about the descriptor instance, e.g., an pm:MdsDescriptor that designates an anesthesia workstation. */
        readonly "Type"?: SdcPmCodedValue;
        /** List of production specifications of the component. The production specification describes ELEMENTs such as part numbers, serial numbers, revisions, etc. */
        readonly "ProductionSpecification": readonly (SdcPmAbstractDeviceComponentDescriptorProductionSpecification)[];
        /** A list of operations that are provided by the SCO. The list is ordered by the position of the operation in the list where the ELEMENT with a lower list index has a higher clinical relevance than any entry with a higher list index. The SERVICE PROVIDER defines the clinical relevance and MAY reorder the list at any time. */
        readonly "Operation": readonly (SdcPmAbstractOperationDescriptor | SdcPmAbstractSetStateOperationDescriptor | SdcPmSetValueOperationDescriptor | SdcPmSetStringOperationDescriptor | SdcPmActivateOperationDescriptor | SdcPmSetContextStateOperationDescriptor | SdcPmSetMetricStateOperationDescriptor | SdcPmSetComponentStateOperationDescriptor | SdcPmSetAlertStateOperationDescriptor)[];
    };
}
/** Corresponding state of pm:ScoDescriptor. */
export interface SdcPmScoState {
    readonly type: "pm:ScoState";
    readonly attributes: {
        /** StateVersion is incremented by one with every state modification. The implied value for the initial state instance SHALL be "0". */
        readonly "StateVersion"?: SdcPmVersionCounter;
        /** The HANDLE reference of a descriptor to which the state belongs. */
        readonly "DescriptorHandle": SdcPmHandleRef;
        /** The current version of the descriptor to that the state belongs to. The implied value for the initial state instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmReferencedVersion;
        /** See pm:ComponentActivation. The implied value SHALL be "On". */
        readonly "ActivationState"?: SdcPmComponentActivation;
        /** OPTIONAL amount of operating hours (e.g., an OR light). There are no further semantics defined. */
        readonly "OperatingHours"?: string;
        /** OPTIONAL amount of operarting cycles, e.g., the number of measurements taken within the component. There are no further semantics defined. */
        readonly "OperatingCycles"?: string;
        /** Prioritized list of operations that are requested to be invoked by a SERVICE CONSUMER. */
        readonly "InvocationRequested"?: SdcPmOperationRef;
        /** Prioritized list of operations that are required to be invoked by a SERVICE CONSUMER. */
        readonly "InvocationRequired"?: SdcPmOperationRef;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Provides information about the last calibration that was performed. */
        readonly "CalibrationInfo"?: SdcPmCalibrationInfo;
        /** Provides information about the next calibration that will be performed. */
        readonly "NextCalibration"?: SdcPmCalibrationInfo;
        /** The physical connector number for this component, see pm:PhysicalConnectorInfo. */
        readonly "PhysicalConnector"?: SdcPmPhysicalConnectorInfo;
        /** OperationGroup defines groups of operations in order to allow clinical grouping and prioritization of operations. */
        readonly "OperationGroup": readonly (SdcPmScoStateOperationGroup)[];
    };
}
export interface SdcPmScoStateOperationGroup {
    readonly type: "pm:ScoState_OperationGroup";
    readonly attributes: {
        /** OperatingMode defines the operating mode of the whole operation group, see also pm:OperatingMode. */
        readonly "OperatingMode"?: SdcPmOperatingMode;
        /** Handle references to all operations enclosed by the operation group. The list is ordered such that the entry with a lower list index has a higher clinical relevance than any entry with a higher list index. The SERVICE PROVIDER defines the clinical relevance and MAY reorder the list at any time. */
        readonly "Operations"?: SdcPmOperationRef;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Type sematically describes the operation group. */
        readonly "Type": SdcPmCodedValue;
    };
}
/** Abstract description of an operation that is exposed on the SCO. */
export interface SdcPmAbstractOperationDescriptor {
    readonly type: "pm:AbstractOperationDescriptor";
    readonly attributes: {
        /** The unique HANDLE of the descriptor. The HANDLE can be used by pm:AbstractState to reference the descriptor. */
        readonly "Handle": SdcPmHandle;
        /** DescriptorVersion is incremented by one with every descriptor modification. The implied value for the initial descriptor instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmVersionCounter;
        /** The safety classification of the data that is described with this descriptor. The implied value SHALL be "Inf". */
        readonly "SafetyClassification"?: SdcPmSafetyClassification;
        /** A HANDLE reference this operation is targeted to. In case of a single state this is the HANDLE of the descriptor. In case that multiple states may belong to one descriptor (pm:AbstractMultiState), OperationTarget is the HANDLE of one of the state instances (if the state is modified by the operation). */
        readonly "OperationTarget": SdcPmHandleRef;
        /** MaxTimeToFinish defines the maximum time an operation takes to get from the initial receiving of the command to a successful end. */
        readonly "MaxTimeToFinish"?: string;
        /** InvocationEffectiveTimeout defines a time period in which the result of an invocation is effective after it has been successfully finished. When the time is up and the operation has not been retriggered, then the SERVICE PROVIDER MAY revert the operation target to another state.
         *
         * NOTE—Example: if an arbitrary client remotely controls the cutter of a high frequency cutting device, due to safety reasons the cutter trigger might have a timeout until it stops automatically. To enable continuous activation, the client has to send repeated triggers within the given InvocationEffectiveTimeout duration. */
        readonly "InvocationEffectiveTimeout"?: string;
        /** Retriggerable is only applicable if ./@InvocationEffectiveTimeout is set. If set to "true", then Retriggerable indicates that a call to the activate operation resets the current ./@InvocationEffectiveTimeout, otherwise it will be left as it is until ./@InvocationEffectiveTimeout times out.
         *
         * The implied value SHALL be "true". */
        readonly "Retriggerable"?: string;
        /** AccessLevel defines a user group to whom access to the operation is granted. The implied value SHALL be "Usr".
         *
         * __R5054: Access to the invocation of the operation SHALL be restricted to the defined user group by a SERVICE CONSUMER.__ */
        readonly "AccessLevel"?: SdcPmAbstractOperationDescriptorAccessLevel;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** The descriptor type that provides specific information about the descriptor instance, e.g., an pm:MdsDescriptor that designates an anesthesia workstation. */
        readonly "Type"?: SdcPmCodedValue;
    };
}
export type SdcPmAbstractOperationDescriptorAccessLevel = "Usr" | "CSUsr" | "RO" | "SP" | "Oth";
/** Abstract description of an operation that is exposed on the SCO and is intended to be used to set a complete state. */
export interface SdcPmAbstractSetStateOperationDescriptor {
    readonly type: "pm:AbstractSetStateOperationDescriptor";
    readonly attributes: {
        /** The unique HANDLE of the descriptor. The HANDLE can be used by pm:AbstractState to reference the descriptor. */
        readonly "Handle": SdcPmHandle;
        /** DescriptorVersion is incremented by one with every descriptor modification. The implied value for the initial descriptor instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmVersionCounter;
        /** The safety classification of the data that is described with this descriptor. The implied value SHALL be "Inf". */
        readonly "SafetyClassification"?: SdcPmSafetyClassification;
        /** A HANDLE reference this operation is targeted to. In case of a single state this is the HANDLE of the descriptor. In case that multiple states may belong to one descriptor (pm:AbstractMultiState), OperationTarget is the HANDLE of one of the state instances (if the state is modified by the operation). */
        readonly "OperationTarget": SdcPmHandleRef;
        /** MaxTimeToFinish defines the maximum time an operation takes to get from the initial receiving of the command to a successful end. */
        readonly "MaxTimeToFinish"?: string;
        /** InvocationEffectiveTimeout defines a time period in which the result of an invocation is effective after it has been successfully finished. When the time is up and the operation has not been retriggered, then the SERVICE PROVIDER MAY revert the operation target to another state.
         *
         * NOTE—Example: if an arbitrary client remotely controls the cutter of a high frequency cutting device, due to safety reasons the cutter trigger might have a timeout until it stops automatically. To enable continuous activation, the client has to send repeated triggers within the given InvocationEffectiveTimeout duration. */
        readonly "InvocationEffectiveTimeout"?: string;
        /** Retriggerable is only applicable if ./@InvocationEffectiveTimeout is set. If set to "true", then Retriggerable indicates that a call to the activate operation resets the current ./@InvocationEffectiveTimeout, otherwise it will be left as it is until ./@InvocationEffectiveTimeout times out.
         *
         * The implied value SHALL be "true". */
        readonly "Retriggerable"?: string;
        /** AccessLevel defines a user group to whom access to the operation is granted. The implied value SHALL be "Usr".
         *
         * __R5054: Access to the invocation of the operation SHALL be restricted to the defined user group by a SERVICE CONSUMER.__ */
        readonly "AccessLevel"?: SdcPmAbstractOperationDescriptorAccessLevel;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** The descriptor type that provides specific information about the descriptor instance, e.g., an pm:MdsDescriptor that designates an anesthesia workstation. */
        readonly "Type"?: SdcPmCodedValue;
        /** ModifiableData describes a list of ATTRIBUTEs and ELEMENTs the underlying operation modifies on invocation by means of XPath expressions.
         *
         * __R5010: If the ModifiableData list is empty, then all ELEMENTs/ATTRIBUTEs SHALL be modifiable except for pm:AbstractMultiState/@Handle, pm:AbstractState/@DescriptorHandle, pm:AbstractState/@StateVersion, and pm:AbstractState/@DescriptorVersion.__
         *
         * __R5011: The root ELEMENT of the XPath expressions SHALL be the state of the CONTAINMENT TREE ENTRY referenced by pm:AbstractOperationDescriptor/@OperationTarget.__ */
        readonly "ModifiableData": readonly (string)[];
    };
}
/** Mode of an operation state. */
export type SdcPmOperatingMode = "Dis" | "En" | "NA";
/** State of an operation that is exposed on the SCO. */
export interface SdcPmAbstractOperationState {
    readonly type: "pm:AbstractOperationState";
    readonly attributes: {
        /** StateVersion is incremented by one with every state modification. The implied value for the initial state instance SHALL be "0". */
        readonly "StateVersion"?: SdcPmVersionCounter;
        /** The HANDLE reference of a descriptor to which the state belongs. */
        readonly "DescriptorHandle": SdcPmHandleRef;
        /** The current version of the descriptor to that the state belongs to. The implied value for the initial state instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmReferencedVersion;
        /** Operating mode that defines if the operation is accessible. */
        readonly "OperatingMode": SdcPmOperatingMode;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
    };
}
/** Describes a numeric set operation for a specific object state in the MDIB that is exposed on the SCO. */
export interface SdcPmSetValueOperationDescriptor {
    readonly type: "pm:SetValueOperationDescriptor";
    readonly attributes: {
        /** The unique HANDLE of the descriptor. The HANDLE can be used by pm:AbstractState to reference the descriptor. */
        readonly "Handle": SdcPmHandle;
        /** DescriptorVersion is incremented by one with every descriptor modification. The implied value for the initial descriptor instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmVersionCounter;
        /** The safety classification of the data that is described with this descriptor. The implied value SHALL be "Inf". */
        readonly "SafetyClassification"?: SdcPmSafetyClassification;
        /** A HANDLE reference this operation is targeted to. In case of a single state this is the HANDLE of the descriptor. In case that multiple states may belong to one descriptor (pm:AbstractMultiState), OperationTarget is the HANDLE of one of the state instances (if the state is modified by the operation). */
        readonly "OperationTarget": SdcPmHandleRef;
        /** MaxTimeToFinish defines the maximum time an operation takes to get from the initial receiving of the command to a successful end. */
        readonly "MaxTimeToFinish"?: string;
        /** InvocationEffectiveTimeout defines a time period in which the result of an invocation is effective after it has been successfully finished. When the time is up and the operation has not been retriggered, then the SERVICE PROVIDER MAY revert the operation target to another state.
         *
         * NOTE—Example: if an arbitrary client remotely controls the cutter of a high frequency cutting device, due to safety reasons the cutter trigger might have a timeout until it stops automatically. To enable continuous activation, the client has to send repeated triggers within the given InvocationEffectiveTimeout duration. */
        readonly "InvocationEffectiveTimeout"?: string;
        /** Retriggerable is only applicable if ./@InvocationEffectiveTimeout is set. If set to "true", then Retriggerable indicates that a call to the activate operation resets the current ./@InvocationEffectiveTimeout, otherwise it will be left as it is until ./@InvocationEffectiveTimeout times out.
         *
         * The implied value SHALL be "true". */
        readonly "Retriggerable"?: string;
        /** AccessLevel defines a user group to whom access to the operation is granted. The implied value SHALL be "Usr".
         *
         * __R5054: Access to the invocation of the operation SHALL be restricted to the defined user group by a SERVICE CONSUMER.__ */
        readonly "AccessLevel"?: SdcPmAbstractOperationDescriptorAccessLevel;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** The descriptor type that provides specific information about the descriptor instance, e.g., an pm:MdsDescriptor that designates an anesthesia workstation. */
        readonly "Type"?: SdcPmCodedValue;
    };
}
/** State of a numeric set operation that is exposed on the SCO. */
export interface SdcPmSetValueOperationState {
    readonly type: "pm:SetValueOperationState";
    readonly attributes: {
        /** StateVersion is incremented by one with every state modification. The implied value for the initial state instance SHALL be "0". */
        readonly "StateVersion"?: SdcPmVersionCounter;
        /** The HANDLE reference of a descriptor to which the state belongs. */
        readonly "DescriptorHandle": SdcPmHandleRef;
        /** The current version of the descriptor to that the state belongs to. The implied value for the initial state instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmReferencedVersion;
        /** Operating mode that defines if the operation is accessible. */
        readonly "OperatingMode": SdcPmOperatingMode;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** The currently allowed ranges that can be requested.
         *
         * NOTE—The given ranges need to be a (strict or non-strict) subset of the technical range of the referenced descriptor. */
        readonly "AllowedRange": readonly (SdcPmRange)[];
    };
}
/** Describes a string set operation for a specific object state in the MDIB that is exposed on the SCO. */
export interface SdcPmSetStringOperationDescriptor {
    readonly type: "pm:SetStringOperationDescriptor";
    readonly attributes: {
        /** The unique HANDLE of the descriptor. The HANDLE can be used by pm:AbstractState to reference the descriptor. */
        readonly "Handle": SdcPmHandle;
        /** DescriptorVersion is incremented by one with every descriptor modification. The implied value for the initial descriptor instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmVersionCounter;
        /** The safety classification of the data that is described with this descriptor. The implied value SHALL be "Inf". */
        readonly "SafetyClassification"?: SdcPmSafetyClassification;
        /** A HANDLE reference this operation is targeted to. In case of a single state this is the HANDLE of the descriptor. In case that multiple states may belong to one descriptor (pm:AbstractMultiState), OperationTarget is the HANDLE of one of the state instances (if the state is modified by the operation). */
        readonly "OperationTarget": SdcPmHandleRef;
        /** MaxTimeToFinish defines the maximum time an operation takes to get from the initial receiving of the command to a successful end. */
        readonly "MaxTimeToFinish"?: string;
        /** InvocationEffectiveTimeout defines a time period in which the result of an invocation is effective after it has been successfully finished. When the time is up and the operation has not been retriggered, then the SERVICE PROVIDER MAY revert the operation target to another state.
         *
         * NOTE—Example: if an arbitrary client remotely controls the cutter of a high frequency cutting device, due to safety reasons the cutter trigger might have a timeout until it stops automatically. To enable continuous activation, the client has to send repeated triggers within the given InvocationEffectiveTimeout duration. */
        readonly "InvocationEffectiveTimeout"?: string;
        /** Retriggerable is only applicable if ./@InvocationEffectiveTimeout is set. If set to "true", then Retriggerable indicates that a call to the activate operation resets the current ./@InvocationEffectiveTimeout, otherwise it will be left as it is until ./@InvocationEffectiveTimeout times out.
         *
         * The implied value SHALL be "true". */
        readonly "Retriggerable"?: string;
        /** AccessLevel defines a user group to whom access to the operation is granted. The implied value SHALL be "Usr".
         *
         * __R5054: Access to the invocation of the operation SHALL be restricted to the defined user group by a SERVICE CONSUMER.__ */
        readonly "AccessLevel"?: SdcPmAbstractOperationDescriptorAccessLevel;
        /** An optional parameter that gives the maximum length of the input string that is supported by the operation. */
        readonly "MaxLength"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** The descriptor type that provides specific information about the descriptor instance, e.g., an pm:MdsDescriptor that designates an anesthesia workstation. */
        readonly "Type"?: SdcPmCodedValue;
    };
}
/** State of a string set operation that is exposed on the SCO. */
export interface SdcPmSetStringOperationState {
    readonly type: "pm:SetStringOperationState";
    readonly attributes: {
        /** StateVersion is incremented by one with every state modification. The implied value for the initial state instance SHALL be "0". */
        readonly "StateVersion"?: SdcPmVersionCounter;
        /** The HANDLE reference of a descriptor to which the state belongs. */
        readonly "DescriptorHandle": SdcPmHandleRef;
        /** The current version of the descriptor to that the state belongs to. The implied value for the initial state instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmReferencedVersion;
        /** Operating mode that defines if the operation is accessible. */
        readonly "OperatingMode": SdcPmOperatingMode;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** An OPTIONAL list of currently allowed string values that can be requested. If the list is empty, then there is not limitation. */
        readonly "AllowedValues"?: SdcPmSetStringOperationStateAllowedValues;
    };
}
export interface SdcPmSetStringOperationStateAllowedValues {
    readonly type: "pm:SetStringOperationState_AllowedValues";
    readonly attributes: {};
    readonly elements: {
        /** A single allowed value that can be requested. */
        readonly "Value": readonly (string)[];
    };
}
/** Describes an activate operation that is exposed on the SCO. Activate operations are any parameterized operations that trigger an arbitrary action. The action that is triggered SHALL be defined by the pm:AbstractDescriptor/pm:Type ELEMENT. */
export interface SdcPmActivateOperationDescriptor {
    readonly type: "pm:ActivateOperationDescriptor";
    readonly attributes: {
        /** The unique HANDLE of the descriptor. The HANDLE can be used by pm:AbstractState to reference the descriptor. */
        readonly "Handle": SdcPmHandle;
        /** DescriptorVersion is incremented by one with every descriptor modification. The implied value for the initial descriptor instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmVersionCounter;
        /** The safety classification of the data that is described with this descriptor. The implied value SHALL be "Inf". */
        readonly "SafetyClassification"?: SdcPmSafetyClassification;
        /** A HANDLE reference this operation is targeted to. In case of a single state this is the HANDLE of the descriptor. In case that multiple states may belong to one descriptor (pm:AbstractMultiState), OperationTarget is the HANDLE of one of the state instances (if the state is modified by the operation). */
        readonly "OperationTarget": SdcPmHandleRef;
        /** MaxTimeToFinish defines the maximum time an operation takes to get from the initial receiving of the command to a successful end. */
        readonly "MaxTimeToFinish"?: string;
        /** InvocationEffectiveTimeout defines a time period in which the result of an invocation is effective after it has been successfully finished. When the time is up and the operation has not been retriggered, then the SERVICE PROVIDER MAY revert the operation target to another state.
         *
         * NOTE—Example: if an arbitrary client remotely controls the cutter of a high frequency cutting device, due to safety reasons the cutter trigger might have a timeout until it stops automatically. To enable continuous activation, the client has to send repeated triggers within the given InvocationEffectiveTimeout duration. */
        readonly "InvocationEffectiveTimeout"?: string;
        /** Retriggerable is only applicable if ./@InvocationEffectiveTimeout is set. If set to "true", then Retriggerable indicates that a call to the activate operation resets the current ./@InvocationEffectiveTimeout, otherwise it will be left as it is until ./@InvocationEffectiveTimeout times out.
         *
         * The implied value SHALL be "true". */
        readonly "Retriggerable"?: string;
        /** AccessLevel defines a user group to whom access to the operation is granted. The implied value SHALL be "Usr".
         *
         * __R5054: Access to the invocation of the operation SHALL be restricted to the defined user group by a SERVICE CONSUMER.__ */
        readonly "AccessLevel"?: SdcPmAbstractOperationDescriptorAccessLevel;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** The descriptor type that provides specific information about the descriptor instance, e.g., an pm:MdsDescriptor that designates an anesthesia workstation. */
        readonly "Type"?: SdcPmCodedValue;
        /** ModifiableData describes a list of ATTRIBUTEs and ELEMENTs the underlying operation modifies on invocation by means of XPath expressions.
         *
         * __R5010: If the ModifiableData list is empty, then all ELEMENTs/ATTRIBUTEs SHALL be modifiable except for pm:AbstractMultiState/@Handle, pm:AbstractState/@DescriptorHandle, pm:AbstractState/@StateVersion, and pm:AbstractState/@DescriptorVersion.__
         *
         * __R5011: The root ELEMENT of the XPath expressions SHALL be the state of the CONTAINMENT TREE ENTRY referenced by pm:AbstractOperationDescriptor/@OperationTarget.__ */
        readonly "ModifiableData": readonly (string)[];
        /** Argument description for an activate operation. */
        readonly "Argument": readonly (SdcPmActivateOperationDescriptorArgument)[];
    };
}
export interface SdcPmActivateOperationDescriptorArgument {
    readonly type: "pm:ActivateOperationDescriptor_Argument";
    readonly attributes: {};
    readonly elements: {
        /** CODED VALUE that describes this argument. */
        readonly "ArgName": SdcPmCodedValue;
        /** Data type of the argument, defined by a qualified name. */
        readonly "Arg": string;
    };
}
/** State of an activate operation that is exposed on the SCO. */
export interface SdcPmActivateOperationState {
    readonly type: "pm:ActivateOperationState";
    readonly attributes: {
        /** StateVersion is incremented by one with every state modification. The implied value for the initial state instance SHALL be "0". */
        readonly "StateVersion"?: SdcPmVersionCounter;
        /** The HANDLE reference of a descriptor to which the state belongs. */
        readonly "DescriptorHandle": SdcPmHandleRef;
        /** The current version of the descriptor to that the state belongs to. The implied value for the initial state instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmReferencedVersion;
        /** Operating mode that defines if the operation is accessible. */
        readonly "OperatingMode": SdcPmOperatingMode;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
    };
}
/** Describes a context state set operation for a specific context state in the MDIB that is exposed on SCO. */
export interface SdcPmSetContextStateOperationDescriptor {
    readonly type: "pm:SetContextStateOperationDescriptor";
    readonly attributes: {
        /** The unique HANDLE of the descriptor. The HANDLE can be used by pm:AbstractState to reference the descriptor. */
        readonly "Handle": SdcPmHandle;
        /** DescriptorVersion is incremented by one with every descriptor modification. The implied value for the initial descriptor instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmVersionCounter;
        /** The safety classification of the data that is described with this descriptor. The implied value SHALL be "Inf". */
        readonly "SafetyClassification"?: SdcPmSafetyClassification;
        /** A HANDLE reference this operation is targeted to. In case of a single state this is the HANDLE of the descriptor. In case that multiple states may belong to one descriptor (pm:AbstractMultiState), OperationTarget is the HANDLE of one of the state instances (if the state is modified by the operation). */
        readonly "OperationTarget": SdcPmHandleRef;
        /** MaxTimeToFinish defines the maximum time an operation takes to get from the initial receiving of the command to a successful end. */
        readonly "MaxTimeToFinish"?: string;
        /** InvocationEffectiveTimeout defines a time period in which the result of an invocation is effective after it has been successfully finished. When the time is up and the operation has not been retriggered, then the SERVICE PROVIDER MAY revert the operation target to another state.
         *
         * NOTE—Example: if an arbitrary client remotely controls the cutter of a high frequency cutting device, due to safety reasons the cutter trigger might have a timeout until it stops automatically. To enable continuous activation, the client has to send repeated triggers within the given InvocationEffectiveTimeout duration. */
        readonly "InvocationEffectiveTimeout"?: string;
        /** Retriggerable is only applicable if ./@InvocationEffectiveTimeout is set. If set to "true", then Retriggerable indicates that a call to the activate operation resets the current ./@InvocationEffectiveTimeout, otherwise it will be left as it is until ./@InvocationEffectiveTimeout times out.
         *
         * The implied value SHALL be "true". */
        readonly "Retriggerable"?: string;
        /** AccessLevel defines a user group to whom access to the operation is granted. The implied value SHALL be "Usr".
         *
         * __R5054: Access to the invocation of the operation SHALL be restricted to the defined user group by a SERVICE CONSUMER.__ */
        readonly "AccessLevel"?: SdcPmAbstractOperationDescriptorAccessLevel;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** The descriptor type that provides specific information about the descriptor instance, e.g., an pm:MdsDescriptor that designates an anesthesia workstation. */
        readonly "Type"?: SdcPmCodedValue;
        /** ModifiableData describes a list of ATTRIBUTEs and ELEMENTs the underlying operation modifies on invocation by means of XPath expressions.
         *
         * __R5010: If the ModifiableData list is empty, then all ELEMENTs/ATTRIBUTEs SHALL be modifiable except for pm:AbstractMultiState/@Handle, pm:AbstractState/@DescriptorHandle, pm:AbstractState/@StateVersion, and pm:AbstractState/@DescriptorVersion.__
         *
         * __R5011: The root ELEMENT of the XPath expressions SHALL be the state of the CONTAINMENT TREE ENTRY referenced by pm:AbstractOperationDescriptor/@OperationTarget.__ */
        readonly "ModifiableData": readonly (string)[];
    };
}
/** State of a context state set operation that is exposed on the SCO. */
export interface SdcPmSetContextStateOperationState {
    readonly type: "pm:SetContextStateOperationState";
    readonly attributes: {
        /** StateVersion is incremented by one with every state modification. The implied value for the initial state instance SHALL be "0". */
        readonly "StateVersion"?: SdcPmVersionCounter;
        /** The HANDLE reference of a descriptor to which the state belongs. */
        readonly "DescriptorHandle": SdcPmHandleRef;
        /** The current version of the descriptor to that the state belongs to. The implied value for the initial state instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmReferencedVersion;
        /** Operating mode that defines if the operation is accessible. */
        readonly "OperatingMode": SdcPmOperatingMode;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
    };
}
/** Describes a METRIC state set operation for a specific METRIC state in the MDIB that is exposed on the SCO. */
export interface SdcPmSetMetricStateOperationDescriptor {
    readonly type: "pm:SetMetricStateOperationDescriptor";
    readonly attributes: {
        /** The unique HANDLE of the descriptor. The HANDLE can be used by pm:AbstractState to reference the descriptor. */
        readonly "Handle": SdcPmHandle;
        /** DescriptorVersion is incremented by one with every descriptor modification. The implied value for the initial descriptor instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmVersionCounter;
        /** The safety classification of the data that is described with this descriptor. The implied value SHALL be "Inf". */
        readonly "SafetyClassification"?: SdcPmSafetyClassification;
        /** A HANDLE reference this operation is targeted to. In case of a single state this is the HANDLE of the descriptor. In case that multiple states may belong to one descriptor (pm:AbstractMultiState), OperationTarget is the HANDLE of one of the state instances (if the state is modified by the operation). */
        readonly "OperationTarget": SdcPmHandleRef;
        /** MaxTimeToFinish defines the maximum time an operation takes to get from the initial receiving of the command to a successful end. */
        readonly "MaxTimeToFinish"?: string;
        /** InvocationEffectiveTimeout defines a time period in which the result of an invocation is effective after it has been successfully finished. When the time is up and the operation has not been retriggered, then the SERVICE PROVIDER MAY revert the operation target to another state.
         *
         * NOTE—Example: if an arbitrary client remotely controls the cutter of a high frequency cutting device, due to safety reasons the cutter trigger might have a timeout until it stops automatically. To enable continuous activation, the client has to send repeated triggers within the given InvocationEffectiveTimeout duration. */
        readonly "InvocationEffectiveTimeout"?: string;
        /** Retriggerable is only applicable if ./@InvocationEffectiveTimeout is set. If set to "true", then Retriggerable indicates that a call to the activate operation resets the current ./@InvocationEffectiveTimeout, otherwise it will be left as it is until ./@InvocationEffectiveTimeout times out.
         *
         * The implied value SHALL be "true". */
        readonly "Retriggerable"?: string;
        /** AccessLevel defines a user group to whom access to the operation is granted. The implied value SHALL be "Usr".
         *
         * __R5054: Access to the invocation of the operation SHALL be restricted to the defined user group by a SERVICE CONSUMER.__ */
        readonly "AccessLevel"?: SdcPmAbstractOperationDescriptorAccessLevel;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** The descriptor type that provides specific information about the descriptor instance, e.g., an pm:MdsDescriptor that designates an anesthesia workstation. */
        readonly "Type"?: SdcPmCodedValue;
        /** ModifiableData describes a list of ATTRIBUTEs and ELEMENTs the underlying operation modifies on invocation by means of XPath expressions.
         *
         * __R5010: If the ModifiableData list is empty, then all ELEMENTs/ATTRIBUTEs SHALL be modifiable except for pm:AbstractMultiState/@Handle, pm:AbstractState/@DescriptorHandle, pm:AbstractState/@StateVersion, and pm:AbstractState/@DescriptorVersion.__
         *
         * __R5011: The root ELEMENT of the XPath expressions SHALL be the state of the CONTAINMENT TREE ENTRY referenced by pm:AbstractOperationDescriptor/@OperationTarget.__ */
        readonly "ModifiableData": readonly (string)[];
    };
}
/** State of a METRIC state set operation that is exposed on the SCO. */
export interface SdcPmSetMetricStateOperationState {
    readonly type: "pm:SetMetricStateOperationState";
    readonly attributes: {
        /** StateVersion is incremented by one with every state modification. The implied value for the initial state instance SHALL be "0". */
        readonly "StateVersion"?: SdcPmVersionCounter;
        /** The HANDLE reference of a descriptor to which the state belongs. */
        readonly "DescriptorHandle": SdcPmHandleRef;
        /** The current version of the descriptor to that the state belongs to. The implied value for the initial state instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmReferencedVersion;
        /** Operating mode that defines if the operation is accessible. */
        readonly "OperatingMode": SdcPmOperatingMode;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
    };
}
/** Describes a component state set operation for a specific component state in the MDIB that is exposed on the SCO. */
export interface SdcPmSetComponentStateOperationDescriptor {
    readonly type: "pm:SetComponentStateOperationDescriptor";
    readonly attributes: {
        /** The unique HANDLE of the descriptor. The HANDLE can be used by pm:AbstractState to reference the descriptor. */
        readonly "Handle": SdcPmHandle;
        /** DescriptorVersion is incremented by one with every descriptor modification. The implied value for the initial descriptor instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmVersionCounter;
        /** The safety classification of the data that is described with this descriptor. The implied value SHALL be "Inf". */
        readonly "SafetyClassification"?: SdcPmSafetyClassification;
        /** A HANDLE reference this operation is targeted to. In case of a single state this is the HANDLE of the descriptor. In case that multiple states may belong to one descriptor (pm:AbstractMultiState), OperationTarget is the HANDLE of one of the state instances (if the state is modified by the operation). */
        readonly "OperationTarget": SdcPmHandleRef;
        /** MaxTimeToFinish defines the maximum time an operation takes to get from the initial receiving of the command to a successful end. */
        readonly "MaxTimeToFinish"?: string;
        /** InvocationEffectiveTimeout defines a time period in which the result of an invocation is effective after it has been successfully finished. When the time is up and the operation has not been retriggered, then the SERVICE PROVIDER MAY revert the operation target to another state.
         *
         * NOTE—Example: if an arbitrary client remotely controls the cutter of a high frequency cutting device, due to safety reasons the cutter trigger might have a timeout until it stops automatically. To enable continuous activation, the client has to send repeated triggers within the given InvocationEffectiveTimeout duration. */
        readonly "InvocationEffectiveTimeout"?: string;
        /** Retriggerable is only applicable if ./@InvocationEffectiveTimeout is set. If set to "true", then Retriggerable indicates that a call to the activate operation resets the current ./@InvocationEffectiveTimeout, otherwise it will be left as it is until ./@InvocationEffectiveTimeout times out.
         *
         * The implied value SHALL be "true". */
        readonly "Retriggerable"?: string;
        /** AccessLevel defines a user group to whom access to the operation is granted. The implied value SHALL be "Usr".
         *
         * __R5054: Access to the invocation of the operation SHALL be restricted to the defined user group by a SERVICE CONSUMER.__ */
        readonly "AccessLevel"?: SdcPmAbstractOperationDescriptorAccessLevel;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** The descriptor type that provides specific information about the descriptor instance, e.g., an pm:MdsDescriptor that designates an anesthesia workstation. */
        readonly "Type"?: SdcPmCodedValue;
        /** ModifiableData describes a list of ATTRIBUTEs and ELEMENTs the underlying operation modifies on invocation by means of XPath expressions.
         *
         * __R5010: If the ModifiableData list is empty, then all ELEMENTs/ATTRIBUTEs SHALL be modifiable except for pm:AbstractMultiState/@Handle, pm:AbstractState/@DescriptorHandle, pm:AbstractState/@StateVersion, and pm:AbstractState/@DescriptorVersion.__
         *
         * __R5011: The root ELEMENT of the XPath expressions SHALL be the state of the CONTAINMENT TREE ENTRY referenced by pm:AbstractOperationDescriptor/@OperationTarget.__ */
        readonly "ModifiableData": readonly (string)[];
    };
}
/** State of a component state set operation that is exposed on the SCO. */
export interface SdcPmSetComponentStateOperationState {
    readonly type: "pm:SetComponentStateOperationState";
    readonly attributes: {
        /** StateVersion is incremented by one with every state modification. The implied value for the initial state instance SHALL be "0". */
        readonly "StateVersion"?: SdcPmVersionCounter;
        /** The HANDLE reference of a descriptor to which the state belongs. */
        readonly "DescriptorHandle": SdcPmHandleRef;
        /** The current version of the descriptor to that the state belongs to. The implied value for the initial state instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmReferencedVersion;
        /** Operating mode that defines if the operation is accessible. */
        readonly "OperatingMode": SdcPmOperatingMode;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
    };
}
/** Describes an alert state set operation for a specific alert state in the MDIB that is exposed on the SCO. */
export interface SdcPmSetAlertStateOperationDescriptor {
    readonly type: "pm:SetAlertStateOperationDescriptor";
    readonly attributes: {
        /** The unique HANDLE of the descriptor. The HANDLE can be used by pm:AbstractState to reference the descriptor. */
        readonly "Handle": SdcPmHandle;
        /** DescriptorVersion is incremented by one with every descriptor modification. The implied value for the initial descriptor instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmVersionCounter;
        /** The safety classification of the data that is described with this descriptor. The implied value SHALL be "Inf". */
        readonly "SafetyClassification"?: SdcPmSafetyClassification;
        /** A HANDLE reference this operation is targeted to. In case of a single state this is the HANDLE of the descriptor. In case that multiple states may belong to one descriptor (pm:AbstractMultiState), OperationTarget is the HANDLE of one of the state instances (if the state is modified by the operation). */
        readonly "OperationTarget": SdcPmHandleRef;
        /** MaxTimeToFinish defines the maximum time an operation takes to get from the initial receiving of the command to a successful end. */
        readonly "MaxTimeToFinish"?: string;
        /** InvocationEffectiveTimeout defines a time period in which the result of an invocation is effective after it has been successfully finished. When the time is up and the operation has not been retriggered, then the SERVICE PROVIDER MAY revert the operation target to another state.
         *
         * NOTE—Example: if an arbitrary client remotely controls the cutter of a high frequency cutting device, due to safety reasons the cutter trigger might have a timeout until it stops automatically. To enable continuous activation, the client has to send repeated triggers within the given InvocationEffectiveTimeout duration. */
        readonly "InvocationEffectiveTimeout"?: string;
        /** Retriggerable is only applicable if ./@InvocationEffectiveTimeout is set. If set to "true", then Retriggerable indicates that a call to the activate operation resets the current ./@InvocationEffectiveTimeout, otherwise it will be left as it is until ./@InvocationEffectiveTimeout times out.
         *
         * The implied value SHALL be "true". */
        readonly "Retriggerable"?: string;
        /** AccessLevel defines a user group to whom access to the operation is granted. The implied value SHALL be "Usr".
         *
         * __R5054: Access to the invocation of the operation SHALL be restricted to the defined user group by a SERVICE CONSUMER.__ */
        readonly "AccessLevel"?: SdcPmAbstractOperationDescriptorAccessLevel;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** The descriptor type that provides specific information about the descriptor instance, e.g., an pm:MdsDescriptor that designates an anesthesia workstation. */
        readonly "Type"?: SdcPmCodedValue;
        /** ModifiableData describes a list of ATTRIBUTEs and ELEMENTs the underlying operation modifies on invocation by means of XPath expressions.
         *
         * __R5010: If the ModifiableData list is empty, then all ELEMENTs/ATTRIBUTEs SHALL be modifiable except for pm:AbstractMultiState/@Handle, pm:AbstractState/@DescriptorHandle, pm:AbstractState/@StateVersion, and pm:AbstractState/@DescriptorVersion.__
         *
         * __R5011: The root ELEMENT of the XPath expressions SHALL be the state of the CONTAINMENT TREE ENTRY referenced by pm:AbstractOperationDescriptor/@OperationTarget.__ */
        readonly "ModifiableData": readonly (string)[];
    };
}
/** State of an alert state set operation that is exposed on the SCO. */
export interface SdcPmSetAlertStateOperationState {
    readonly type: "pm:SetAlertStateOperationState";
    readonly attributes: {
        /** StateVersion is incremented by one with every state modification. The implied value for the initial state instance SHALL be "0". */
        readonly "StateVersion"?: SdcPmVersionCounter;
        /** The HANDLE reference of a descriptor to which the state belongs. */
        readonly "DescriptorHandle": SdcPmHandleRef;
        /** The current version of the descriptor to that the state belongs to. The implied value for the initial state instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmReferencedVersion;
        /** Operating mode that defines if the operation is accessible. */
        readonly "OperatingMode": SdcPmOperatingMode;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
    };
}
/** TimeZone describes the time zone and DST setting of a clock in POSIX format (ISO/IEC/IEEE 9945).
 *
 * Example: CST6CDT,M3.2.0/2:00:00,M11.1.0/2:00:00, which would effect a change to daylight saving time at 2:00 AM on the second Sunday in March and change back at 2:00 AM on the first Sunday in November, and keep 6 hours time offset from GMT every year. */
export type SdcPmTimeZone = string;
/** ClockDescriptor describes the capabilities of an MDS regarding date/time handling and synchronization. The presense of a ClockDescriptor does not imply any specific hardware or software support. */
export interface SdcPmClockDescriptor {
    readonly type: "pm:ClockDescriptor";
    readonly attributes: {
        /** The unique HANDLE of the descriptor. The HANDLE can be used by pm:AbstractState to reference the descriptor. */
        readonly "Handle": SdcPmHandle;
        /** DescriptorVersion is incremented by one with every descriptor modification. The implied value for the initial descriptor instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmVersionCounter;
        /** The safety classification of the data that is described with this descriptor. The implied value SHALL be "Inf". */
        readonly "SafetyClassification"?: SdcPmSafetyClassification;
        /** Time between actual ticks of the clock in microseconds. If none is given, the resolution is unknown. */
        readonly "Resolution"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** The descriptor type that provides specific information about the descriptor instance, e.g., an pm:MdsDescriptor that designates an anesthesia workstation. */
        readonly "Type"?: SdcPmCodedValue;
        /** List of production specifications of the component. The production specification describes ELEMENTs such as part numbers, serial numbers, revisions, etc. */
        readonly "ProductionSpecification": readonly (SdcPmAbstractDeviceComponentDescriptorProductionSpecification)[];
        /** OPTIONAL list of protocols that can be used to set the POC MEDICAL DEVICE's clock. An empty list implies that the clock cannot be set and is therefore uncalibrated and unsynchronized (e.g., equal to MDC:MDC_TIME_SYNC_NONE).
         * Example: {MDC:MDC_TIME_SYNC_EBWW, MDC:MDC_TIME_SYNC_SNTPV4, MDC:MDC_TIME_SYNC_NTPV3} if the clock supports synchronization using manually setting on the POC MEDICAL DEVICE, SNTP v4.0 (RFC 2030) and NTP v3.0 (RFC 1305). */
        readonly "TimeProtocol": readonly (SdcPmCodedValue)[];
    };
}
/** State of a clock of an MDS. */
export interface SdcPmClockState {
    readonly type: "pm:ClockState";
    readonly attributes: {
        /** StateVersion is incremented by one with every state modification. The implied value for the initial state instance SHALL be "0". */
        readonly "StateVersion"?: SdcPmVersionCounter;
        /** The HANDLE reference of a descriptor to which the state belongs. */
        readonly "DescriptorHandle": SdcPmHandleRef;
        /** The current version of the descriptor to that the state belongs to. The implied value for the initial state instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmReferencedVersion;
        /** See pm:ComponentActivation. The implied value SHALL be "On". */
        readonly "ActivationState"?: SdcPmComponentActivation;
        /** OPTIONAL amount of operating hours (e.g., an OR light). There are no further semantics defined. */
        readonly "OperatingHours"?: string;
        /** OPTIONAL amount of operarting cycles, e.g., the number of measurements taken within the component. There are no further semantics defined. */
        readonly "OperatingCycles"?: string;
        /** Current date/time setting. As the current date/time changes at a high frequency, a change of this value SHALL NOT cause an update of the state version unless it has been synchronized either remotely or manually.
         *
         * NOTE—DateAndTime could be filled when the clock is explicitly requested. */
        readonly "DateAndTime"?: SdcPmTimestamp;
        /** Indicates if the time is synchronized to an external source or set by an operator. */
        readonly "RemoteSync": string;
        /** Accuracy is a decimal number indicating the maximum error in seconds of the absolute time relative to a primary reference clock source.
         *
         * In systems where time synchronization is not used and the clock is set manually by "eyeball and wristwatch" (EBWW), this SHALL be initialized to three minutes when the clock time is set. If NTP is used, this is equivalent to Root Dispersion + 1⁄2 Root Delay. */
        readonly "Accuracy"?: string;
        /** Time point when the absolute time was set or synchronized.
         *
         * NOTE 1—If a time synchronization protocol is used that "changes" the time and date at a high frequency, it is proposed to update this value at a lower periodicity (e.g., once every 10 minutes or once an hour), so as not to consume communications bandwidth unnecessarily.
         * NOTE 2—Synchronization might be achieved by slewing the time. This means that the virtual frequency of the software clock is adjusted to make the clock go faster or slower until it is corrected. */
        readonly "LastSet"?: SdcPmTimestamp;
        /** Identifies the time zone and DST of the clock. */
        readonly "TimeZone"?: SdcPmTimeZone;
        /** Identifies that the clock information is actively being used in care delivery algorithms/protocols. The implied value SHALL be "false". */
        readonly "CriticalUse"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Provides information about the last calibration that was performed. */
        readonly "CalibrationInfo"?: SdcPmCalibrationInfo;
        /** Provides information about the next calibration that will be performed. */
        readonly "NextCalibration"?: SdcPmCalibrationInfo;
        /** The physical connector number for this component, see pm:PhysicalConnectorInfo. */
        readonly "PhysicalConnector"?: SdcPmPhysicalConnectorInfo;
        /** Protocol that is actively being used for time sync.
         *
         * Examples: MDC:MDC_TIME_SYNC_NTPV3 if the clock is synchronized using NTP v3.0 (RFC 1305) or MDC:MDC_TIME_SYNC_NONE if the clock is not synchronized. */
        readonly "ActiveSyncProtocol"?: SdcPmCodedValue;
        /** Identifies the clock's external reference source(s), e.g., NTP server addresses. */
        readonly "ReferenceSource": readonly (string)[];
    };
}
/** For battery-powered devices, battery information can be contained in this object. */
export interface SdcPmBatteryDescriptor {
    readonly type: "pm:BatteryDescriptor";
    readonly attributes: {
        /** The unique HANDLE of the descriptor. The HANDLE can be used by pm:AbstractState to reference the descriptor. */
        readonly "Handle": SdcPmHandle;
        /** DescriptorVersion is incremented by one with every descriptor modification. The implied value for the initial descriptor instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmVersionCounter;
        /** The safety classification of the data that is described with this descriptor. The implied value SHALL be "Inf". */
        readonly "SafetyClassification"?: SdcPmSafetyClassification;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** The descriptor type that provides specific information about the descriptor instance, e.g., an pm:MdsDescriptor that designates an anesthesia workstation. */
        readonly "Type"?: SdcPmCodedValue;
        /** List of production specifications of the component. The production specification describes ELEMENTs such as part numbers, serial numbers, revisions, etc. */
        readonly "ProductionSpecification": readonly (SdcPmAbstractDeviceComponentDescriptorProductionSpecification)[];
        /** Current battery capacity after a full charge. */
        readonly "CapacityFullCharge"?: SdcPmMeasurement;
        /** Rated capacity the manufacturer claims for the battery. */
        readonly "CapacitySpecified"?: SdcPmMeasurement;
        /** Specified battery voltage. */
        readonly "VoltageSpecified"?: SdcPmMeasurement;
    };
}
/** State of a battery of an MDS.
 *
 * The current power source is designated by ./@ActivationState:
 *
 * - If ./@ActivationState equals "On", the device is running on battery
 * - If ./@ActivationState equals "Off", the device is in mains operation and currently not able to be run on battery
 * - If ./@ActivationState equals "StndBy", the device is in mains operation and can be switched to run on battery
 * - If ./@ActivationState equals "Fail", the battery has a malfunction. Detailed error information SHOULD be communicated by using an ALERT SYSTEM.
 *
 * Enumerations "Shtdn" and "NotRdy" are undefined for BatteryState. */
export interface SdcPmBatteryState {
    readonly type: "pm:BatteryState";
    readonly attributes: {
        /** StateVersion is incremented by one with every state modification. The implied value for the initial state instance SHALL be "0". */
        readonly "StateVersion"?: SdcPmVersionCounter;
        /** The HANDLE reference of a descriptor to which the state belongs. */
        readonly "DescriptorHandle": SdcPmHandleRef;
        /** The current version of the descriptor to that the state belongs to. The implied value for the initial state instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmReferencedVersion;
        /** See pm:ComponentActivation. The implied value SHALL be "On". */
        readonly "ActivationState"?: SdcPmComponentActivation;
        /** OPTIONAL amount of operating hours (e.g., an OR light). There are no further semantics defined. */
        readonly "OperatingHours"?: string;
        /** OPTIONAL amount of operarting cycles, e.g., the number of measurements taken within the component. There are no further semantics defined. */
        readonly "OperatingCycles"?: string;
        /** Current charge status of the battery. */
        readonly "ChargeStatus"?: SdcPmBatteryStateChargeStatus;
        /** Number of charge/discharge cycles. */
        readonly "ChargeCycles"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Provides information about the last calibration that was performed. */
        readonly "CalibrationInfo"?: SdcPmCalibrationInfo;
        /** Provides information about the next calibration that will be performed. */
        readonly "NextCalibration"?: SdcPmCalibrationInfo;
        /** The physical connector number for this component, see pm:PhysicalConnectorInfo. */
        readonly "PhysicalConnector"?: SdcPmPhysicalConnectorInfo;
        /** Remaining capacity at current load. */
        readonly "CapacityRemaining"?: SdcPmMeasurement;
        /** Voltage between the terminals of a cell or battery when being discharged. See also IEC 60050-482 International Electrotechnical Vocabulary, 482-03-28. */
        readonly "Voltage"?: SdcPmMeasurement;
        /** Electric current delivered by a battery during its discharge; negative if battery is charge. See also IEC 60050-482 International Electrotechnical Vocabulary, 482-03-24. */
        readonly "Current"?: SdcPmMeasurement;
        /** Current battery temperature. */
        readonly "Temperature"?: SdcPmMeasurement;
        /** Current remaining time until battery is discharged. */
        readonly "RemainingBatteryTime"?: SdcPmMeasurement;
    };
}
export type SdcPmBatteryStateChargeStatus = "Ful" | "ChB" | "DisChB" | "DEB";
/** The context of an MDS that lists the possible relationship of a POC MEDICAL DEVICE into its usage environment by means of context descriptors. Context descriptors do not contain any stateful information. They only assert that the underlying MDS can provide corresponding context state information. */
export interface SdcPmSystemContextDescriptor {
    readonly type: "pm:SystemContextDescriptor";
    readonly attributes: {
        /** The unique HANDLE of the descriptor. The HANDLE can be used by pm:AbstractState to reference the descriptor. */
        readonly "Handle": SdcPmHandle;
        /** DescriptorVersion is incremented by one with every descriptor modification. The implied value for the initial descriptor instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmVersionCounter;
        /** The safety classification of the data that is described with this descriptor. The implied value SHALL be "Inf". */
        readonly "SafetyClassification"?: SdcPmSafetyClassification;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** The descriptor type that provides specific information about the descriptor instance, e.g., an pm:MdsDescriptor that designates an anesthesia workstation. */
        readonly "Type"?: SdcPmCodedValue;
        /** List of production specifications of the component. The production specification describes ELEMENTs such as part numbers, serial numbers, revisions, etc. */
        readonly "ProductionSpecification": readonly (SdcPmAbstractDeviceComponentDescriptorProductionSpecification)[];
        /** The patient context indicates that the POC MEDICAL DEVICE is able to process information about the patient that it is associated with.
         *
         * A SERVICE PROVIDER SHALL NOT insert or delete the context descriptor ELEMENT during runtime, except when the whole MDS appears/disappears. */
        readonly "PatientContext"?: SdcPmPatientContextDescriptor;
        /** The location context indicates that the POC MEDICAL DEVICE can provide information about the location(s) that it is associated with.
         *
         * A SERVICE PROVIDER SHALL NOT insert or delete the context descriptor ELEMENT during runtime, except when the whole MDS appears/disappears. */
        readonly "LocationContext"?: SdcPmLocationContextDescriptor;
        /** The ensemble context indicates that the POC MEDICAL DEVICE can provide information about the ensemble(s) that it is associated with. An ensemble represents an arbitrary grouping of POC MEDICAL DEVICE. The semantics depend on the ensemble itself.
         *
         * A SERVICE PROVIDER SHALL NOT insert or delete the context descriptor ELEMENT during runtime, except when the whole MDS appears/disappears. */
        readonly "EnsembleContext": readonly (SdcPmEnsembleContextDescriptor)[];
        /** The operator context indicates that the POC MEDICAL DEVICE can provide information about the operator(s) that it is associated with.
         *
         * A SERVICE PROVIDER SHALL NOT insert or delete the context descriptor ELEMENT during runtime, except when the whole MDS appears/disappears. */
        readonly "OperatorContext": readonly (SdcPmOperatorContextDescriptor)[];
        /** The workflow context indicates that the POC MEDICAL DEVICE can provide information about the workflow step(s) that it is associated with.
         *
         * A SERVICE PROVIDER SHALL NOT insert or delete the context descriptor ELEMENT during runtime, except when the whole MDS appears/disappears. */
        readonly "WorkflowContext": readonly (SdcPmWorkflowContextDescriptor)[];
        /** The means context indicates that the POC MEDICAL DEVICE can provide information about utilized means.
         *
         * A SERVICE PROVIDER SHALL NOT insert or delete the context descriptor ELEMENT during runtime, except when the whole MDS appears/disappears. */
        readonly "MeansContext": readonly (SdcPmMeansContextDescriptor)[];
    };
}
/** Corresponding state of pm:SystemContextDescriptor. This state comes with no additional attributes. */
export interface SdcPmSystemContextState {
    readonly type: "pm:SystemContextState";
    readonly attributes: {
        /** StateVersion is incremented by one with every state modification. The implied value for the initial state instance SHALL be "0". */
        readonly "StateVersion"?: SdcPmVersionCounter;
        /** The HANDLE reference of a descriptor to which the state belongs. */
        readonly "DescriptorHandle": SdcPmHandleRef;
        /** The current version of the descriptor to that the state belongs to. The implied value for the initial state instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmReferencedVersion;
        /** See pm:ComponentActivation. The implied value SHALL be "On". */
        readonly "ActivationState"?: SdcPmComponentActivation;
        /** OPTIONAL amount of operating hours (e.g., an OR light). There are no further semantics defined. */
        readonly "OperatingHours"?: string;
        /** OPTIONAL amount of operarting cycles, e.g., the number of measurements taken within the component. There are no further semantics defined. */
        readonly "OperatingCycles"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Provides information about the last calibration that was performed. */
        readonly "CalibrationInfo"?: SdcPmCalibrationInfo;
        /** Provides information about the next calibration that will be performed. */
        readonly "NextCalibration"?: SdcPmCalibrationInfo;
        /** The physical connector number for this component, see pm:PhysicalConnectorInfo. */
        readonly "PhysicalConnector"?: SdcPmPhysicalConnectorInfo;
    };
}
/** Abstract base class for objects that specify that the MDS is able to provide context information that MAY be of relevance for the state data that is present at the communication interface at a certain point of time or time period. */
export interface SdcPmAbstractContextDescriptor {
    readonly type: "pm:AbstractContextDescriptor";
    readonly attributes: {
        /** The unique HANDLE of the descriptor. The HANDLE can be used by pm:AbstractState to reference the descriptor. */
        readonly "Handle": SdcPmHandle;
        /** DescriptorVersion is incremented by one with every descriptor modification. The implied value for the initial descriptor instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmVersionCounter;
        /** The safety classification of the data that is described with this descriptor. The implied value SHALL be "Inf". */
        readonly "SafetyClassification"?: SdcPmSafetyClassification;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** The descriptor type that provides specific information about the descriptor instance, e.g., an pm:MdsDescriptor that designates an anesthesia workstation. */
        readonly "Type"?: SdcPmCodedValue;
    };
}
/** Defines an association between an arbitrary context and an MDS. */
export type SdcPmContextAssociation = "No" | "Pre" | "Assoc" | "Dis";
/** Base type of a context state. Every context state can be identified as valid by a validator instance. Moreover, a context state's lifecycle is determined by a start and end. AbstractContextState bundles these information. */
export interface SdcPmAbstractContextState {
    readonly type: "pm:AbstractContextState";
    readonly attributes: {
        /** StateVersion is incremented by one with every state modification. The implied value for the initial state instance SHALL be "0". */
        readonly "StateVersion"?: SdcPmVersionCounter;
        /** The HANDLE reference of a descriptor to which the state belongs. */
        readonly "DescriptorHandle": SdcPmHandleRef;
        /** The current version of the descriptor to that the state belongs to. The implied value for the initial state instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmReferencedVersion;
        /** A name to uniquely identify the state. */
        readonly "Handle": SdcPmHandle;
        /** Association of a context. The implied value SHALL be "No".
         *
         * __R5027: Before a SERVICE PROVIDER decides to remove a specific context state from its MDIB, it SHALL change the context association of that context state to "No".__
         *
         * NOTE—BICEPS supports no special state removal flag. Therefore, a SERVICE CONSUMER has to rely on the context association in order to decide if a context state can be kept in memory or removed from memory. */
        readonly "ContextAssociation"?: SdcPmContextAssociation;
        /** BindingMdibVersion points to the version of an MDIB when a binding of the context state to an MDS starts. */
        readonly "BindingMdibVersion"?: SdcPmReferencedVersion;
        /** UnbindingMdibVersion points to the version of an MDIB when a binding of a context state to an MDS ends (i.e., the version where the context association was disassociated the first time). */
        readonly "UnbindingMdibVersion"?: SdcPmReferencedVersion;
        /** Point in time when a binding of a context state to an MDS starts. */
        readonly "BindingStartTime"?: SdcPmTimestamp;
        /** Point in time when a binding of a context state to an MDS ends. */
        readonly "BindingEndTime"?: SdcPmTimestamp;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** A CODED VALUE that allows to categorize a multi state inside the set of multi states that belong to a descriptor of a certain type.
         * NOTE—By using the pm:AbstractMultiState/pm:Category it is possible to represent, e.g., different steps in a workflow (multiple states) with different association states. This is in contrast to the pm:WorkflowContextDescriptor/pm:Type where different workflow types are described that the POC MEDICAL DEVICE supports. See Clause 5.2.6 for more details. */
        readonly "Category"?: SdcPmCodedValue;
        /** OPTIONAL list of actors (e.g., persons, devices or any identifiable systems) which have confirmed that a binding of a context state to an MDS is correct. */
        readonly "Validator": readonly (SdcPmInstanceIdentifier | SdcPmOperatingJurisdiction)[];
        /** OPTIONAL ordered list of identifiers for the context. The list is ordered by the position of the identifiers in the list where the ELEMENT with the lower list index has a higher relevance than any entry with a higher list index. The SERVICE PROVIDER defines the relevance and MAY reorder the list at any time.
         *
         * NOTE 1—Identification can be used to span a communication context between SERVICE PROVIDERs and SERVICE CONSUMERs.
         * NOTE 2—Identification can be empty, e.g., if pm:AbstractContextState/@ContextAssociation is "No". */
        readonly "Identification": readonly (SdcPmInstanceIdentifier | SdcPmOperatingJurisdiction)[];
    };
}
/** Definition of basic demographic information. */
export interface SdcPmBaseDemographics {
    readonly type: "pm:BaseDemographics";
    readonly attributes: {};
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Given name of a person. */
        readonly "Givenname"?: string;
        /** Middle name of a person. */
        readonly "Middlename": readonly (string)[];
        /** Family name of a person. */
        readonly "Familyname"?: string;
        /** Birth name of a person. */
        readonly "Birthname"?: string;
        /** Title of a person. */
        readonly "Title"?: string;
    };
}
/** A reference to an identifiable person with a name. */
export interface SdcPmPersonReference {
    readonly type: "pm:PersonReference";
    readonly attributes: {};
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** The list of identifiers for the person. */
        readonly "Identification": readonly (SdcPmInstanceIdentifier | SdcPmOperatingJurisdiction)[];
        /** The name of the person. */
        readonly "Name"?: SdcPmBaseDemographics | SdcPmPatientDemographicsCoreData | SdcPmNeonatalPatientDemographicsCoreData;
    };
}
/** Details about a location. This information is derived from the HL7 PV1-3 PL. */
export interface SdcPmLocationDetail {
    readonly type: "pm:LocationDetail";
    readonly attributes: {
        /** Name of a point of care unit, e.g., nursing unit, department, or clinic. */
        readonly "PoC"?: string;
        /** Name of the room of a location. */
        readonly "Room"?: string;
        /** Name of the bed of a location. */
        readonly "Bed"?: string;
        /** Name of the facility of a location. */
        readonly "Facility"?: string;
        /** Name of the building of a location. */
        readonly "Building"?: string;
        /** Name of the floor of a building. */
        readonly "Floor"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
    };
}
/** Context descriptor to specify that the MDS possesses a patient-device association. */
export interface SdcPmPatientContextDescriptor {
    readonly type: "pm:PatientContextDescriptor";
    readonly attributes: {
        /** The unique HANDLE of the descriptor. The HANDLE can be used by pm:AbstractState to reference the descriptor. */
        readonly "Handle": SdcPmHandle;
        /** DescriptorVersion is incremented by one with every descriptor modification. The implied value for the initial descriptor instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmVersionCounter;
        /** The safety classification of the data that is described with this descriptor. The implied value SHALL be "Inf". */
        readonly "SafetyClassification"?: SdcPmSafetyClassification;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** The descriptor type that provides specific information about the descriptor instance, e.g., an pm:MdsDescriptor that designates an anesthesia workstation. */
        readonly "Type"?: SdcPmCodedValue;
    };
}
/** Sex of a human.
 *
 * "Sex" refers to the biological and physiological characteristics that define men and women, while "Gender" refers to the socially constructed roles, behaviors, activities, and attributes that a given society considers appropriate for men and women. See http://www.who.int/gender/whatisgender/en/index.html.
 *
 * NOTE—ISO/IEC 5218:2004 defines four CODEs that represent human sexes. */
export type SdcPmSex = "Unspec" | "M" | "F" | "Unkn";
/** Type of a patient. */
export type SdcPmPatientType = "Unspec" | "Ad" | "Ado" | "Ped" | "Inf" | "Neo" | "Oth";
/** The patient demographics data as defined in ISO/IEEE 11073-10201:2004 (6.10.1 Patient Demographics object).
 *
 * __R5012: If the POC MEDICAL DEVICE itself has patient-related observations (e.g., weight, height, etc.) as in- or output, these SHOULD be modelled as METRICs.__
 *
 * NOTE—In contrast to PatientDemographicsCoreData, METRICs provide a sophisticated observation description, e.g., regarding quality and time-related attributes.
 *
 * __R5013: The pm:PatientDemographicsCoreData type is intended to be used for information purposes only. Whenever a value is available, it is considered as valid. Invalid values SHALL not be transmitted.__ */
export interface SdcPmPatientDemographicsCoreData {
    readonly type: "pm:PatientDemographicsCoreData";
    readonly attributes: {};
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Given name of a person. */
        readonly "Givenname"?: string;
        /** Middle name of a person. */
        readonly "Middlename": readonly (string)[];
        /** Family name of a person. */
        readonly "Familyname"?: string;
        /** Birth name of a person. */
        readonly "Birthname"?: string;
        /** Title of a person. */
        readonly "Title"?: string;
        /** Sex of the patient. */
        readonly "Sex"?: SdcPmSex;
        /** Category of the patient. It refers to the ISO/IEEE 11073-10201:2004 PatientType. */
        readonly "PatientType"?: SdcPmPatientType;
        /** Date of birth of the patient.
         *
         * If the timepoint of birth matters, the value SHALL be populated with a time zone. */
        readonly "DateOfBirth"?: SdcPmPatientDemographicsCoreDataDateOfBirth;
        /** Height of the patient. */
        readonly "Height"?: SdcPmMeasurement;
        /** Weight of the patient. */
        readonly "Weight"?: SdcPmMeasurement;
        /** Race of the patient. */
        readonly "Race"?: SdcPmCodedValue;
    };
}
export type SdcPmPatientDemographicsCoreDataDateOfBirth = string;
/** NeonatalPatientDemographicsCoreData constitutes patient demographics for neonates. */
export interface SdcPmNeonatalPatientDemographicsCoreData {
    readonly type: "pm:NeonatalPatientDemographicsCoreData";
    readonly attributes: {};
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Given name of a person. */
        readonly "Givenname"?: string;
        /** Middle name of a person. */
        readonly "Middlename": readonly (string)[];
        /** Family name of a person. */
        readonly "Familyname"?: string;
        /** Birth name of a person. */
        readonly "Birthname"?: string;
        /** Title of a person. */
        readonly "Title"?: string;
        /** Sex of the patient. */
        readonly "Sex"?: SdcPmSex;
        /** Category of the patient. It refers to the ISO/IEEE 11073-10201:2004 PatientType. */
        readonly "PatientType"?: SdcPmPatientType;
        /** Date of birth of the patient.
         *
         * If the timepoint of birth matters, the value SHALL be populated with a time zone. */
        readonly "DateOfBirth"?: SdcPmPatientDemographicsCoreDataDateOfBirth;
        /** Height of the patient. */
        readonly "Height"?: SdcPmMeasurement;
        /** Weight of the patient. */
        readonly "Weight"?: SdcPmMeasurement;
        /** Race of the patient. */
        readonly "Race"?: SdcPmCodedValue;
        /** Gestational age. */
        readonly "GestationalAge"?: SdcPmMeasurement;
        /** Patient length at birth time. */
        readonly "BirthLength"?: SdcPmMeasurement;
        /** Patient weight at birth time. */
        readonly "BirthWeight"?: SdcPmMeasurement;
        /** Head circumference at birth time. */
        readonly "HeadCircumference"?: SdcPmMeasurement;
        /** Information about the mother of the neonate. */
        readonly "Mother"?: SdcPmPersonReference | SdcPmPersonParticipation;
    };
}
/** Observed information about a patient, e.g., demographics.
 *
 * NOTE—PatientContextState contains information that is typical for a header in an anamnesis questionnaire. */
export interface SdcPmPatientContextState {
    readonly type: "pm:PatientContextState";
    readonly attributes: {
        /** StateVersion is incremented by one with every state modification. The implied value for the initial state instance SHALL be "0". */
        readonly "StateVersion"?: SdcPmVersionCounter;
        /** The HANDLE reference of a descriptor to which the state belongs. */
        readonly "DescriptorHandle": SdcPmHandleRef;
        /** The current version of the descriptor to that the state belongs to. The implied value for the initial state instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmReferencedVersion;
        /** A name to uniquely identify the state. */
        readonly "Handle": SdcPmHandle;
        /** Association of a context. The implied value SHALL be "No".
         *
         * __R5027: Before a SERVICE PROVIDER decides to remove a specific context state from its MDIB, it SHALL change the context association of that context state to "No".__
         *
         * NOTE—BICEPS supports no special state removal flag. Therefore, a SERVICE CONSUMER has to rely on the context association in order to decide if a context state can be kept in memory or removed from memory. */
        readonly "ContextAssociation"?: SdcPmContextAssociation;
        /** BindingMdibVersion points to the version of an MDIB when a binding of the context state to an MDS starts. */
        readonly "BindingMdibVersion"?: SdcPmReferencedVersion;
        /** UnbindingMdibVersion points to the version of an MDIB when a binding of a context state to an MDS ends (i.e., the version where the context association was disassociated the first time). */
        readonly "UnbindingMdibVersion"?: SdcPmReferencedVersion;
        /** Point in time when a binding of a context state to an MDS starts. */
        readonly "BindingStartTime"?: SdcPmTimestamp;
        /** Point in time when a binding of a context state to an MDS ends. */
        readonly "BindingEndTime"?: SdcPmTimestamp;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** A CODED VALUE that allows to categorize a multi state inside the set of multi states that belong to a descriptor of a certain type.
         * NOTE—By using the pm:AbstractMultiState/pm:Category it is possible to represent, e.g., different steps in a workflow (multiple states) with different association states. This is in contrast to the pm:WorkflowContextDescriptor/pm:Type where different workflow types are described that the POC MEDICAL DEVICE supports. See Clause 5.2.6 for more details. */
        readonly "Category"?: SdcPmCodedValue;
        /** OPTIONAL list of actors (e.g., persons, devices or any identifiable systems) which have confirmed that a binding of a context state to an MDS is correct. */
        readonly "Validator": readonly (SdcPmInstanceIdentifier | SdcPmOperatingJurisdiction)[];
        /** OPTIONAL ordered list of identifiers for the context. The list is ordered by the position of the identifiers in the list where the ELEMENT with the lower list index has a higher relevance than any entry with a higher list index. The SERVICE PROVIDER defines the relevance and MAY reorder the list at any time.
         *
         * NOTE 1—Identification can be used to span a communication context between SERVICE PROVIDERs and SERVICE CONSUMERs.
         * NOTE 2—Identification can be empty, e.g., if pm:AbstractContextState/@ContextAssociation is "No". */
        readonly "Identification": readonly (SdcPmInstanceIdentifier | SdcPmOperatingJurisdiction)[];
        readonly "CoreData"?: SdcPmPatientDemographicsCoreData | SdcPmNeonatalPatientDemographicsCoreData;
    };
}
/** Context descriptor to specify that the MDS is able to provide information regarding the current spatial position. */
export interface SdcPmLocationContextDescriptor {
    readonly type: "pm:LocationContextDescriptor";
    readonly attributes: {
        /** The unique HANDLE of the descriptor. The HANDLE can be used by pm:AbstractState to reference the descriptor. */
        readonly "Handle": SdcPmHandle;
        /** DescriptorVersion is incremented by one with every descriptor modification. The implied value for the initial descriptor instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmVersionCounter;
        /** The safety classification of the data that is described with this descriptor. The implied value SHALL be "Inf". */
        readonly "SafetyClassification"?: SdcPmSafetyClassification;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** The descriptor type that provides specific information about the descriptor instance, e.g., an pm:MdsDescriptor that designates an anesthesia workstation. */
        readonly "Type"?: SdcPmCodedValue;
    };
}
/** A context state that identifies a location in a hospital. */
export interface SdcPmLocationContextState {
    readonly type: "pm:LocationContextState";
    readonly attributes: {
        /** StateVersion is incremented by one with every state modification. The implied value for the initial state instance SHALL be "0". */
        readonly "StateVersion"?: SdcPmVersionCounter;
        /** The HANDLE reference of a descriptor to which the state belongs. */
        readonly "DescriptorHandle": SdcPmHandleRef;
        /** The current version of the descriptor to that the state belongs to. The implied value for the initial state instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmReferencedVersion;
        /** A name to uniquely identify the state. */
        readonly "Handle": SdcPmHandle;
        /** Association of a context. The implied value SHALL be "No".
         *
         * __R5027: Before a SERVICE PROVIDER decides to remove a specific context state from its MDIB, it SHALL change the context association of that context state to "No".__
         *
         * NOTE—BICEPS supports no special state removal flag. Therefore, a SERVICE CONSUMER has to rely on the context association in order to decide if a context state can be kept in memory or removed from memory. */
        readonly "ContextAssociation"?: SdcPmContextAssociation;
        /** BindingMdibVersion points to the version of an MDIB when a binding of the context state to an MDS starts. */
        readonly "BindingMdibVersion"?: SdcPmReferencedVersion;
        /** UnbindingMdibVersion points to the version of an MDIB when a binding of a context state to an MDS ends (i.e., the version where the context association was disassociated the first time). */
        readonly "UnbindingMdibVersion"?: SdcPmReferencedVersion;
        /** Point in time when a binding of a context state to an MDS starts. */
        readonly "BindingStartTime"?: SdcPmTimestamp;
        /** Point in time when a binding of a context state to an MDS ends. */
        readonly "BindingEndTime"?: SdcPmTimestamp;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** A CODED VALUE that allows to categorize a multi state inside the set of multi states that belong to a descriptor of a certain type.
         * NOTE—By using the pm:AbstractMultiState/pm:Category it is possible to represent, e.g., different steps in a workflow (multiple states) with different association states. This is in contrast to the pm:WorkflowContextDescriptor/pm:Type where different workflow types are described that the POC MEDICAL DEVICE supports. See Clause 5.2.6 for more details. */
        readonly "Category"?: SdcPmCodedValue;
        /** OPTIONAL list of actors (e.g., persons, devices or any identifiable systems) which have confirmed that a binding of a context state to an MDS is correct. */
        readonly "Validator": readonly (SdcPmInstanceIdentifier | SdcPmOperatingJurisdiction)[];
        /** OPTIONAL ordered list of identifiers for the context. The list is ordered by the position of the identifiers in the list where the ELEMENT with the lower list index has a higher relevance than any entry with a higher list index. The SERVICE PROVIDER defines the relevance and MAY reorder the list at any time.
         *
         * NOTE 1—Identification can be used to span a communication context between SERVICE PROVIDERs and SERVICE CONSUMERs.
         * NOTE 2—Identification can be empty, e.g., if pm:AbstractContextState/@ContextAssociation is "No". */
        readonly "Identification": readonly (SdcPmInstanceIdentifier | SdcPmOperatingJurisdiction)[];
        /** LocationDetail provides human-readable detailed location information. LocationDetail SHOULD NOT be used to form location-based logical systems of devices.
         *
         * NOTE—Instead, pm:AbstractContextState/pm:Identification can be used to build logical groupings. */
        readonly "LocationDetail"?: SdcPmLocationDetail;
    };
}
/** Context descriptor to specify that the MDS is able to provide workflow information. */
export interface SdcPmWorkflowContextDescriptor {
    readonly type: "pm:WorkflowContextDescriptor";
    readonly attributes: {
        /** The unique HANDLE of the descriptor. The HANDLE can be used by pm:AbstractState to reference the descriptor. */
        readonly "Handle": SdcPmHandle;
        /** DescriptorVersion is incremented by one with every descriptor modification. The implied value for the initial descriptor instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmVersionCounter;
        /** The safety classification of the data that is described with this descriptor. The implied value SHALL be "Inf". */
        readonly "SafetyClassification"?: SdcPmSafetyClassification;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** The descriptor type that provides specific information about the descriptor instance, e.g., an pm:MdsDescriptor that designates an anesthesia workstation. */
        readonly "Type"?: SdcPmCodedValue;
    };
}
/** This type describes a minimal clinical observation. */
export interface SdcPmClinicalInfo {
    readonly type: "pm:ClinicalInfo";
    readonly attributes: {};
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Type of clinical information, e.g., allergy, intolerance, clinical condition, diagnosis, problem, etc. */
        readonly "Type"?: SdcPmCodedValue;
        /** Code that specifies the kind of the type of observation, e.g., a specific allergy or a specific diagnosis. */
        readonly "Code"?: SdcPmCodedValue;
        /** Potential clinical harm if this clinical information is not considered while treating the patient. The implied value SHALL be "Lo". */
        readonly "Criticality"?: SdcPmClinicalInfoCriticality;
        /** List of possible (localized) free text descriptions of the clinical information.
         *
         * If a pm:CodedValue for this clinical information is available, it is encouraged to be set as pm:ClinicalInfo/pm:Code. */
        readonly "Description": readonly (SdcPmLocalizedText)[];
        /** Related measurements for this clinical observation if applicable. */
        readonly "RelatedMeasurement": readonly (SdcPmClinicalInfoRelatedMeasurement)[];
    };
}
export type SdcPmClinicalInfoCriticality = "Lo" | "Hi";
export interface SdcPmClinicalInfoRelatedMeasurement {
    readonly type: "pm:ClinicalInfo_RelatedMeasurement";
    readonly attributes: {
        /** Validity of the related measurement. See also pm:MeasurementValidity. */
        readonly "Validity"?: SdcPmMeasurementValidity;
    };
    readonly elements: {
        /** The related measurement's value. */
        readonly "Value": SdcPmMeasurement;
        /** Representation of the normal or abnormal reference range for the measurement. */
        readonly "ReferenceRange": readonly (SdcPmClinicalInfoRelatedMeasurementReferenceRange)[];
    };
}
export interface SdcPmClinicalInfoRelatedMeasurementReferenceRange {
    readonly type: "pm:ClinicalInfo_RelatedMeasurement_ReferenceRange";
    readonly attributes: {};
    readonly elements: {
        /** Range that SHALL be populated at least with ./@Lower or ./@Upper. */
        readonly "Range": SdcPmRange;
        /** Indicates the meaning of the reference range. */
        readonly "Meaning"?: SdcPmCodedValue;
    };
}
/** ImagingProcedure provides identifiers used by the DICOM and HL7 standard to identify the requested imaging procedures resulting from an order in a the hospital. Often these identifiers are created/assigned by the main hospital information system or departmental information systems and are taken over into any medical images by DICOM equipment in the context of this procedure.
 * The listed ELEMENTs have been taken over from the IHE Radiology Technical Framework's RAD-4 transaction ("Procedure Scheduled") and re-uses the identifiers listed for the HL7 Version 2.5.1 IPC segment group of the OBR segment. Therefore, it is recommended to comply to the underlying HL7 and DICOM data types in order to have seamless integration with other clinical IT such as DICOM modalities or image archives (PACS).
 *
 * In order to comply to the hierarchy behind the given identifiers, the following rules (taken from IHE) SHALL apply: if a Requested Procedure is comprised of multiple Scheduled Procedure Steps and/or if a Scheduled Procedure Step is comprised of multiple Protocol Codes, each applicable Scheduled Procedure Step / Protocol Code combination is included as a separate ProcedureDetails structure, i.e., the complex type "ProcedureDetails" occurs the same amount of times as there are different Scheduled Procedure Step IDs plus the amount of different Scheduled Procedure Step / Protocol Code combinations. */
export interface SdcPmImagingProcedure {
    readonly type: "pm:ImagingProcedure";
    readonly attributes: {};
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** The Accession Identifier (in DICOM "Accession ID") is an identifier of an "Imaging Service Request", and is (in this ProcedureDetails context) at the top of the hierarchy. A limit of sixteen (16) characters is required to allow compatibility with DICOM. */
        readonly "AccessionIdentifier": SdcPmInstanceIdentifier | SdcPmOperatingJurisdiction;
        /** An pm:ImagingProcedure/pm:AccessionIdentifier can result in various Requested Procedures, each identified uniquely (within the context of the pm:ImagingProcedure/pm:AccessionIdentifier) through a RequestedProcedureID. A limit of sixteen (16) characters is required to allow compatibility with DICOM. */
        readonly "RequestedProcedureId": SdcPmInstanceIdentifier | SdcPmOperatingJurisdiction;
        /** The Study Instance UID is a world-wide unique identifier used by DICOM modalities to group together images in a so-called Study. This grouping is REQUIRED. Under the Study, the modality creates one or more so-called Series which again contain the images. The Series identification ("Series Instance UID") is part of the Procedure Details which refer to a planning process, since a modality is responsible to decide how many Series are created and how their identifiers should look like.
         * A limit of sixty-four (64) characters is required to allow compatibility with DICOM, with only numbers and dot characters permitted (e.g. 1.2.134124.4.12.34). */
        readonly "StudyInstanceUid": SdcPmInstanceIdentifier | SdcPmOperatingJurisdiction;
        /** Under a Study (i.e. a Study Instance UID), a Procedure reflected by these ProcedureDetails can be planned in a finer granularity by scheduling different steps that should be performed (usually at a DICOM modality), the so-called "Scheduled Procedure Step"s. Each of these steps is identified by a Scheduled Procedure Step ID. A limit of sixteen (16) characters is required to allow compatibility with DICOM. */
        readonly "ScheduledProcedureStepId": SdcPmInstanceIdentifier | SdcPmOperatingJurisdiction;
        /** The field modality describes the type of equipment (usually DICOM equipment) used. DICOM offers a list of short identifiers for different device categories, e.g. CT for "Computer Tomography" or US for "Ultrasound". It is advised to follow the list of terms defined in the DICOM standard part 3. A limit of sixteen (16) characters for the first component is required to allow compatibility with DICOM. */
        readonly "Modality"?: SdcPmCodedValue;
        /** Below each Scheduled Procedure Step the work can be defined in more detail by defining one or more Protocol Codes under it. A limit of sixteen (16) characters for the first component and sixty-four (64) characters for the second component is required to allow compatibility with DICOM. */
        readonly "ProtocolCode"?: SdcPmCodedValue;
    };
}
/** A reference to an identifiable location with human readable location details. */
export interface SdcPmLocationReference {
    readonly type: "pm:LocationReference";
    readonly attributes: {};
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** The list of identifiers for the location. */
        readonly "Identification": readonly (SdcPmInstanceIdentifier | SdcPmOperatingJurisdiction)[];
        /** Human readable location details which are intended for information purposes only. */
        readonly "LocationDetail"?: SdcPmLocationDetail;
    };
}
/** Details of an order that will be performed or that has been performed. */
export interface SdcPmOrderDetail {
    readonly type: "pm:OrderDetail";
    readonly attributes: {};
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Data for start of requested/performed procedure. */
        readonly "Start"?: string;
        /** Data for end of requested/performed procedure. */
        readonly "End"?: string;
        /** Names with roles of attending staff. */
        readonly "Performer": readonly (SdcPmPersonParticipation)[];
        /** Identifier and textual descriptions of requested/performed procedures */
        readonly "Service": readonly (SdcPmCodedValue)[];
        /** ImagingProcedure provide identifiers used by the DICOM and HL7 standard to identify the requested imaging procedures resulting from an order in a the hospital. */
        readonly "ImagingProcedure": readonly (SdcPmImagingProcedure)[];
    };
}
/** A reference to an identifiable person with a name that participates in a role. */
export interface SdcPmPersonParticipation {
    readonly type: "pm:PersonParticipation";
    readonly attributes: {};
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** The list of identifiers for the person. */
        readonly "Identification": readonly (SdcPmInstanceIdentifier | SdcPmOperatingJurisdiction)[];
        /** The name of the person. */
        readonly "Name"?: SdcPmBaseDemographics | SdcPmPatientDemographicsCoreData | SdcPmNeonatalPatientDemographicsCoreData;
        /** Roles the referenced person acts in the relationship. */
        readonly "Role": readonly (SdcPmCodedValue)[];
    };
}
/** A context state to identify a step in a clinical workflow. */
export interface SdcPmWorkflowContextState {
    readonly type: "pm:WorkflowContextState";
    readonly attributes: {
        /** StateVersion is incremented by one with every state modification. The implied value for the initial state instance SHALL be "0". */
        readonly "StateVersion"?: SdcPmVersionCounter;
        /** The HANDLE reference of a descriptor to which the state belongs. */
        readonly "DescriptorHandle": SdcPmHandleRef;
        /** The current version of the descriptor to that the state belongs to. The implied value for the initial state instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmReferencedVersion;
        /** A name to uniquely identify the state. */
        readonly "Handle": SdcPmHandle;
        /** Association of a context. The implied value SHALL be "No".
         *
         * __R5027: Before a SERVICE PROVIDER decides to remove a specific context state from its MDIB, it SHALL change the context association of that context state to "No".__
         *
         * NOTE—BICEPS supports no special state removal flag. Therefore, a SERVICE CONSUMER has to rely on the context association in order to decide if a context state can be kept in memory or removed from memory. */
        readonly "ContextAssociation"?: SdcPmContextAssociation;
        /** BindingMdibVersion points to the version of an MDIB when a binding of the context state to an MDS starts. */
        readonly "BindingMdibVersion"?: SdcPmReferencedVersion;
        /** UnbindingMdibVersion points to the version of an MDIB when a binding of a context state to an MDS ends (i.e., the version where the context association was disassociated the first time). */
        readonly "UnbindingMdibVersion"?: SdcPmReferencedVersion;
        /** Point in time when a binding of a context state to an MDS starts. */
        readonly "BindingStartTime"?: SdcPmTimestamp;
        /** Point in time when a binding of a context state to an MDS ends. */
        readonly "BindingEndTime"?: SdcPmTimestamp;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** A CODED VALUE that allows to categorize a multi state inside the set of multi states that belong to a descriptor of a certain type.
         * NOTE—By using the pm:AbstractMultiState/pm:Category it is possible to represent, e.g., different steps in a workflow (multiple states) with different association states. This is in contrast to the pm:WorkflowContextDescriptor/pm:Type where different workflow types are described that the POC MEDICAL DEVICE supports. See Clause 5.2.6 for more details. */
        readonly "Category"?: SdcPmCodedValue;
        /** OPTIONAL list of actors (e.g., persons, devices or any identifiable systems) which have confirmed that a binding of a context state to an MDS is correct. */
        readonly "Validator": readonly (SdcPmInstanceIdentifier | SdcPmOperatingJurisdiction)[];
        /** OPTIONAL ordered list of identifiers for the context. The list is ordered by the position of the identifiers in the list where the ELEMENT with the lower list index has a higher relevance than any entry with a higher list index. The SERVICE PROVIDER defines the relevance and MAY reorder the list at any time.
         *
         * NOTE 1—Identification can be used to span a communication context between SERVICE PROVIDERs and SERVICE CONSUMERs.
         * NOTE 2—Identification can be empty, e.g., if pm:AbstractContextState/@ContextAssociation is "No". */
        readonly "Identification": readonly (SdcPmInstanceIdentifier | SdcPmOperatingJurisdiction)[];
        /** A workflow step for a clinical treatment or diagnostic procedure or monitoring procedure. */
        readonly "WorkflowDetail"?: SdcPmWorkflowContextStateWorkflowDetail;
    };
}
export interface SdcPmWorkflowContextStateWorkflowDetail {
    readonly type: "pm:WorkflowContextState_WorkflowDetail";
    readonly attributes: {};
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Subject of the order. */
        readonly "Patient": SdcPmPersonReference | SdcPmPersonParticipation;
        /** Location the order assigned to. */
        readonly "AssignedLocation"?: SdcPmLocationReference;
        /** Reference key of inpatient stay or outpatient visit of the patient administration system. */
        readonly "VisitNumber"?: SdcPmInstanceIdentifier | SdcPmOperatingJurisdiction;
        /** Identifier and textual descriptions of patient immanent risks, e.g., infectious diseases. */
        readonly "DangerCode": readonly (SdcPmCodedValue)[];
        /** Clinical information that is relevant for the order. */
        readonly "RelevantClinicalInfo": readonly (SdcPmClinicalInfo)[];
        /** Initial order details at the time of order release. */
        readonly "RequestedOrderDetail"?: SdcPmWorkflowContextStateWorkflowDetailRequestedOrderDetail;
        /** Recent state of order details after order has been performed. */
        readonly "PerformedOrderDetail"?: SdcPmWorkflowContextStateWorkflowDetailPerformedOrderDetail;
    };
}
export interface SdcPmWorkflowContextStateWorkflowDetailRequestedOrderDetail {
    readonly type: "pm:WorkflowContextState_WorkflowDetail_RequestedOrderDetail";
    readonly attributes: {};
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Data for start of requested/performed procedure. */
        readonly "Start"?: string;
        /** Data for end of requested/performed procedure. */
        readonly "End"?: string;
        /** Names with roles of attending staff. */
        readonly "Performer": readonly (SdcPmPersonParticipation)[];
        /** Identifier and textual descriptions of requested/performed procedures */
        readonly "Service": readonly (SdcPmCodedValue)[];
        /** ImagingProcedure provide identifiers used by the DICOM and HL7 standard to identify the requested imaging procedures resulting from an order in a the hospital. */
        readonly "ImagingProcedure": readonly (SdcPmImagingProcedure)[];
        /** Physician as the initiator of the clinical process, e.g. the general practitioner. */
        readonly "ReferringPhysician"?: SdcPmPersonReference | SdcPmPersonParticipation;
        /** Source that initiated the order. */
        readonly "RequestingPhysician"?: SdcPmPersonReference | SdcPmPersonParticipation;
        /** Reference key of the order generating system. */
        readonly "PlacerOrderNumber": SdcPmInstanceIdentifier | SdcPmOperatingJurisdiction;
    };
}
export interface SdcPmWorkflowContextStateWorkflowDetailPerformedOrderDetail {
    readonly type: "pm:WorkflowContextState_WorkflowDetail_PerformedOrderDetail";
    readonly attributes: {};
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Data for start of requested/performed procedure. */
        readonly "Start"?: string;
        /** Data for end of requested/performed procedure. */
        readonly "End"?: string;
        /** Names with roles of attending staff. */
        readonly "Performer": readonly (SdcPmPersonParticipation)[];
        /** Identifier and textual descriptions of requested/performed procedures */
        readonly "Service": readonly (SdcPmCodedValue)[];
        /** ImagingProcedure provide identifiers used by the DICOM and HL7 standard to identify the requested imaging procedures resulting from an order in a the hospital. */
        readonly "ImagingProcedure": readonly (SdcPmImagingProcedure)[];
        /** Reference key of the order filler system/ departmental system completing or changing order details. */
        readonly "FillerOrderNumber"?: SdcPmInstanceIdentifier | SdcPmOperatingJurisdiction;
        /** Clinical information resulting from the service. */
        readonly "ResultingClinicalInfo": readonly (SdcPmClinicalInfo)[];
    };
}
/** Context descriptor to specify that the MDS is able to provide operator information. */
export interface SdcPmOperatorContextDescriptor {
    readonly type: "pm:OperatorContextDescriptor";
    readonly attributes: {
        /** The unique HANDLE of the descriptor. The HANDLE can be used by pm:AbstractState to reference the descriptor. */
        readonly "Handle": SdcPmHandle;
        /** DescriptorVersion is incremented by one with every descriptor modification. The implied value for the initial descriptor instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmVersionCounter;
        /** The safety classification of the data that is described with this descriptor. The implied value SHALL be "Inf". */
        readonly "SafetyClassification"?: SdcPmSafetyClassification;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** The descriptor type that provides specific information about the descriptor instance, e.g., an pm:MdsDescriptor that designates an anesthesia workstation. */
        readonly "Type"?: SdcPmCodedValue;
    };
}
/** A context state that identifies an operator of an MDS or a part of it. */
export interface SdcPmOperatorContextState {
    readonly type: "pm:OperatorContextState";
    readonly attributes: {
        /** StateVersion is incremented by one with every state modification. The implied value for the initial state instance SHALL be "0". */
        readonly "StateVersion"?: SdcPmVersionCounter;
        /** The HANDLE reference of a descriptor to which the state belongs. */
        readonly "DescriptorHandle": SdcPmHandleRef;
        /** The current version of the descriptor to that the state belongs to. The implied value for the initial state instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmReferencedVersion;
        /** A name to uniquely identify the state. */
        readonly "Handle": SdcPmHandle;
        /** Association of a context. The implied value SHALL be "No".
         *
         * __R5027: Before a SERVICE PROVIDER decides to remove a specific context state from its MDIB, it SHALL change the context association of that context state to "No".__
         *
         * NOTE—BICEPS supports no special state removal flag. Therefore, a SERVICE CONSUMER has to rely on the context association in order to decide if a context state can be kept in memory or removed from memory. */
        readonly "ContextAssociation"?: SdcPmContextAssociation;
        /** BindingMdibVersion points to the version of an MDIB when a binding of the context state to an MDS starts. */
        readonly "BindingMdibVersion"?: SdcPmReferencedVersion;
        /** UnbindingMdibVersion points to the version of an MDIB when a binding of a context state to an MDS ends (i.e., the version where the context association was disassociated the first time). */
        readonly "UnbindingMdibVersion"?: SdcPmReferencedVersion;
        /** Point in time when a binding of a context state to an MDS starts. */
        readonly "BindingStartTime"?: SdcPmTimestamp;
        /** Point in time when a binding of a context state to an MDS ends. */
        readonly "BindingEndTime"?: SdcPmTimestamp;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** A CODED VALUE that allows to categorize a multi state inside the set of multi states that belong to a descriptor of a certain type.
         * NOTE—By using the pm:AbstractMultiState/pm:Category it is possible to represent, e.g., different steps in a workflow (multiple states) with different association states. This is in contrast to the pm:WorkflowContextDescriptor/pm:Type where different workflow types are described that the POC MEDICAL DEVICE supports. See Clause 5.2.6 for more details. */
        readonly "Category"?: SdcPmCodedValue;
        /** OPTIONAL list of actors (e.g., persons, devices or any identifiable systems) which have confirmed that a binding of a context state to an MDS is correct. */
        readonly "Validator": readonly (SdcPmInstanceIdentifier | SdcPmOperatingJurisdiction)[];
        /** OPTIONAL ordered list of identifiers for the context. The list is ordered by the position of the identifiers in the list where the ELEMENT with the lower list index has a higher relevance than any entry with a higher list index. The SERVICE PROVIDER defines the relevance and MAY reorder the list at any time.
         *
         * NOTE 1—Identification can be used to span a communication context between SERVICE PROVIDERs and SERVICE CONSUMERs.
         * NOTE 2—Identification can be empty, e.g., if pm:AbstractContextState/@ContextAssociation is "No". */
        readonly "Identification": readonly (SdcPmInstanceIdentifier | SdcPmOperatingJurisdiction)[];
        /** Human-readable details (i.e., name) about the operator. */
        readonly "OperatorDetails"?: SdcPmBaseDemographics | SdcPmPatientDemographicsCoreData | SdcPmNeonatalPatientDemographicsCoreData;
    };
}
/** Context descriptor to specify that the MDS is able to provide information about utilized means. */
export interface SdcPmMeansContextDescriptor {
    readonly type: "pm:MeansContextDescriptor";
    readonly attributes: {
        /** The unique HANDLE of the descriptor. The HANDLE can be used by pm:AbstractState to reference the descriptor. */
        readonly "Handle": SdcPmHandle;
        /** DescriptorVersion is incremented by one with every descriptor modification. The implied value for the initial descriptor instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmVersionCounter;
        /** The safety classification of the data that is described with this descriptor. The implied value SHALL be "Inf". */
        readonly "SafetyClassification"?: SdcPmSafetyClassification;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** The descriptor type that provides specific information about the descriptor instance, e.g., an pm:MdsDescriptor that designates an anesthesia workstation. */
        readonly "Type"?: SdcPmCodedValue;
    };
}
/** A context state to identify a means that is utilized by an MDS or a part of it. */
export interface SdcPmMeansContextState {
    readonly type: "pm:MeansContextState";
    readonly attributes: {
        /** StateVersion is incremented by one with every state modification. The implied value for the initial state instance SHALL be "0". */
        readonly "StateVersion"?: SdcPmVersionCounter;
        /** The HANDLE reference of a descriptor to which the state belongs. */
        readonly "DescriptorHandle": SdcPmHandleRef;
        /** The current version of the descriptor to that the state belongs to. The implied value for the initial state instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmReferencedVersion;
        /** A name to uniquely identify the state. */
        readonly "Handle": SdcPmHandle;
        /** Association of a context. The implied value SHALL be "No".
         *
         * __R5027: Before a SERVICE PROVIDER decides to remove a specific context state from its MDIB, it SHALL change the context association of that context state to "No".__
         *
         * NOTE—BICEPS supports no special state removal flag. Therefore, a SERVICE CONSUMER has to rely on the context association in order to decide if a context state can be kept in memory or removed from memory. */
        readonly "ContextAssociation"?: SdcPmContextAssociation;
        /** BindingMdibVersion points to the version of an MDIB when a binding of the context state to an MDS starts. */
        readonly "BindingMdibVersion"?: SdcPmReferencedVersion;
        /** UnbindingMdibVersion points to the version of an MDIB when a binding of a context state to an MDS ends (i.e., the version where the context association was disassociated the first time). */
        readonly "UnbindingMdibVersion"?: SdcPmReferencedVersion;
        /** Point in time when a binding of a context state to an MDS starts. */
        readonly "BindingStartTime"?: SdcPmTimestamp;
        /** Point in time when a binding of a context state to an MDS ends. */
        readonly "BindingEndTime"?: SdcPmTimestamp;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** A CODED VALUE that allows to categorize a multi state inside the set of multi states that belong to a descriptor of a certain type.
         * NOTE—By using the pm:AbstractMultiState/pm:Category it is possible to represent, e.g., different steps in a workflow (multiple states) with different association states. This is in contrast to the pm:WorkflowContextDescriptor/pm:Type where different workflow types are described that the POC MEDICAL DEVICE supports. See Clause 5.2.6 for more details. */
        readonly "Category"?: SdcPmCodedValue;
        /** OPTIONAL list of actors (e.g., persons, devices or any identifiable systems) which have confirmed that a binding of a context state to an MDS is correct. */
        readonly "Validator": readonly (SdcPmInstanceIdentifier | SdcPmOperatingJurisdiction)[];
        /** OPTIONAL ordered list of identifiers for the context. The list is ordered by the position of the identifiers in the list where the ELEMENT with the lower list index has a higher relevance than any entry with a higher list index. The SERVICE PROVIDER defines the relevance and MAY reorder the list at any time.
         *
         * NOTE 1—Identification can be used to span a communication context between SERVICE PROVIDERs and SERVICE CONSUMERs.
         * NOTE 2—Identification can be empty, e.g., if pm:AbstractContextState/@ContextAssociation is "No". */
        readonly "Identification": readonly (SdcPmInstanceIdentifier | SdcPmOperatingJurisdiction)[];
    };
}
/** Context descriptor to specify that the MDS is able to provide ensemble information. */
export interface SdcPmEnsembleContextDescriptor {
    readonly type: "pm:EnsembleContextDescriptor";
    readonly attributes: {
        /** The unique HANDLE of the descriptor. The HANDLE can be used by pm:AbstractState to reference the descriptor. */
        readonly "Handle": SdcPmHandle;
        /** DescriptorVersion is incremented by one with every descriptor modification. The implied value for the initial descriptor instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmVersionCounter;
        /** The safety classification of the data that is described with this descriptor. The implied value SHALL be "Inf". */
        readonly "SafetyClassification"?: SdcPmSafetyClassification;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** The descriptor type that provides specific information about the descriptor instance, e.g., an pm:MdsDescriptor that designates an anesthesia workstation. */
        readonly "Type"?: SdcPmCodedValue;
    };
}
/** A context state that identifies an ensemble of POC MEDICAL DEVICEs. How the ensemble is grouped and what meaning is conveyed by the ensemble, is determined by other means. */
export interface SdcPmEnsembleContextState {
    readonly type: "pm:EnsembleContextState";
    readonly attributes: {
        /** StateVersion is incremented by one with every state modification. The implied value for the initial state instance SHALL be "0". */
        readonly "StateVersion"?: SdcPmVersionCounter;
        /** The HANDLE reference of a descriptor to which the state belongs. */
        readonly "DescriptorHandle": SdcPmHandleRef;
        /** The current version of the descriptor to that the state belongs to. The implied value for the initial state instance SHALL be "0". */
        readonly "DescriptorVersion"?: SdcPmReferencedVersion;
        /** A name to uniquely identify the state. */
        readonly "Handle": SdcPmHandle;
        /** Association of a context. The implied value SHALL be "No".
         *
         * __R5027: Before a SERVICE PROVIDER decides to remove a specific context state from its MDIB, it SHALL change the context association of that context state to "No".__
         *
         * NOTE—BICEPS supports no special state removal flag. Therefore, a SERVICE CONSUMER has to rely on the context association in order to decide if a context state can be kept in memory or removed from memory. */
        readonly "ContextAssociation"?: SdcPmContextAssociation;
        /** BindingMdibVersion points to the version of an MDIB when a binding of the context state to an MDS starts. */
        readonly "BindingMdibVersion"?: SdcPmReferencedVersion;
        /** UnbindingMdibVersion points to the version of an MDIB when a binding of a context state to an MDS ends (i.e., the version where the context association was disassociated the first time). */
        readonly "UnbindingMdibVersion"?: SdcPmReferencedVersion;
        /** Point in time when a binding of a context state to an MDS starts. */
        readonly "BindingStartTime"?: SdcPmTimestamp;
        /** Point in time when a binding of a context state to an MDS ends. */
        readonly "BindingEndTime"?: SdcPmTimestamp;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** A CODED VALUE that allows to categorize a multi state inside the set of multi states that belong to a descriptor of a certain type.
         * NOTE—By using the pm:AbstractMultiState/pm:Category it is possible to represent, e.g., different steps in a workflow (multiple states) with different association states. This is in contrast to the pm:WorkflowContextDescriptor/pm:Type where different workflow types are described that the POC MEDICAL DEVICE supports. See Clause 5.2.6 for more details. */
        readonly "Category"?: SdcPmCodedValue;
        /** OPTIONAL list of actors (e.g., persons, devices or any identifiable systems) which have confirmed that a binding of a context state to an MDS is correct. */
        readonly "Validator": readonly (SdcPmInstanceIdentifier | SdcPmOperatingJurisdiction)[];
        /** OPTIONAL ordered list of identifiers for the context. The list is ordered by the position of the identifiers in the list where the ELEMENT with the lower list index has a higher relevance than any entry with a higher list index. The SERVICE PROVIDER defines the relevance and MAY reorder the list at any time.
         *
         * NOTE 1—Identification can be used to span a communication context between SERVICE PROVIDERs and SERVICE CONSUMERs.
         * NOTE 2—Identification can be empty, e.g., if pm:AbstractContextState/@ContextAssociation is "No". */
        readonly "Identification": readonly (SdcPmInstanceIdentifier | SdcPmOperatingJurisdiction)[];
    };
}
/** CONTAINMENT TREE part of an ELEMENT of an MDS CONTAINMENT TREE. */
export interface SdcPmContainmentTree {
    readonly type: "pm:ContainmentTree";
    readonly attributes: {
        /** Handle reference to the descriptor that the CONTAINMENT TREE entry represents. */
        readonly "HandleRef"?: SdcPmHandleRef;
        /** Handle reference to the parent descriptor of the descriptor that this CONTAINMENT TREE entry represents. */
        readonly "ParentHandleRef"?: SdcPmHandleRef;
        /** Qualified name of the descriptor that the CONTAINMENT TREE entry represents. */
        readonly "EntryType"?: string;
        /** Number of child ELEMENTs that the CONTAINMENT TREE entry possesses. */
        readonly "ChildrenCount"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** An entry of a CONTAINMENT TREE ENTRY. */
        readonly "Entry": readonly (SdcPmContainmentTreeEntry)[];
    };
}
/** An entry in a CONTAINMENT TREE. */
export interface SdcPmContainmentTreeEntry {
    readonly type: "pm:ContainmentTreeEntry";
    readonly attributes: {
        /** Handle reference to the descriptor that the CONTAINMENT TREE entry represents. */
        readonly "HandleRef"?: SdcPmHandleRef;
        /** Handle reference to the parent descriptor of the descriptor that this CONTAINMENT TREE entry represents. */
        readonly "ParentHandleRef"?: SdcPmHandleRef;
        /** Qualified name of the descriptor that the CONTAINMENT TREE entry represents. */
        readonly "EntryType"?: string;
        /** Number of child ELEMENTs that the CONTAINMENT TREE entry possesses. */
        readonly "ChildrenCount"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** If given, pm:AbstractDescriptor/pm:Type of the descriptor that is conveyed with the CONTAINMENT TREE entry. */
        readonly "Type"?: SdcPmCodedValue;
    };
}
/** TransactionId is a transaction identifier that SHALL be unique among an operation invocation transaction. */
export type SdcMsgTransactionId = string;
/** Transaction state of an invoked operation. */
export type SdcMsgInvocationState = "Wait" | "Start" | "Cnclld" | "CnclldMan" | "Fin" | "FinMod" | "Fail";
/** InvocationError conveys details with respect to the origin of an operation invocation failure. */
export type SdcMsgInvocationError = "Unspec" | "Unkn" | "Inv" | "Oth";
/** InvocationInfo conveys information to describe a transaction operation. */
export interface SdcMsgInvocationInfo {
    readonly type: "msg:InvocationInfo";
    readonly attributes: {};
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Transaction identifier that has been assigned to the processing of a set operation.
         *
         * The transaction identifier SHALL be used to identify a set operation transaction status that is delivered via msg:OperationInvokedReport MESSAGEs. The transaction's initial identifier is tramsmitted in the response of a set operation request. */
        readonly "TransactionId": SdcMsgTransactionId;
        /** Processing state of an invoked operation. */
        readonly "InvocationState": SdcMsgInvocationState;
        /** If ./msg:InvocationState indicates a failure, InvocationError may convey more information about the error. */
        readonly "InvocationError"?: SdcMsgInvocationError;
        /** If ./msg:InvocationState indicates a failure, InvocationErrorMessage may convey a MESSAGE for a user with information about the error. */
        readonly "InvocationErrorMessage": readonly (SdcPmLocalizedText)[];
    };
}
/** The GET SERVICE provides a set of request and response MESSAGEs. AbstractGet is the building block for any GET SERVICE request MESSAGE. */
export interface SdcMsgAbstractGet {
    readonly type: "msg:AbstractGet";
    readonly attributes: {};
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
    };
}
/** The GET SERVICE provides a set of request and response MESSAGEs. AbstractGetResponse is the building block for any GET SERVICE response MESSAGE.
 *
 * Per convention any response MESSAGE ends up with "Response", whereas request MESSAGEs possess no specific suffix. */
export interface SdcMsgAbstractGetResponse {
    readonly type: "msg:AbstractGetResponse";
    readonly attributes: {
        /** The unique change version number of the MDIB. The implied value of the initial version SHALL be "0". */
        readonly "MdibVersion"?: SdcPmVersionCounter;
        /** SequenceId identifies a sequence within the context of ./@InstanceId.
         *
         * __R5029: SequenceId SHALL be compared per RFC 3986 Section 6.2.1 Simple String Comparison [RFC3986].__ */
        readonly "SequenceId": string;
        /** Value that indicates an instantiation counter.
         *
         * __R5004: If InstanceId is used, it SHALL be incremented by a positive value (>= 1) when the SequenceId has changed.__
         *
         * NOTE—This occurs each time the POC MEDICAL DEVICE has gone down, lost state, and came back up again.
         *
         * __R5005: InstanceId SHOULD NOT be incremented otherwise than defined in R5004.__
         *
         * NOTE 1—Means to set this value include, but are not limited to:
         *
         * - A counter that is incremented on each cold boot
         * - The boot time of the POC MEDICAL DEVICE, expressed as seconds elapsed since midnight January 1, 1970
         *
         * NOTE 2—The MDIB version's instance id is different to the pm:InstanceIdentifier data type. */
        readonly "InstanceId"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
    };
}
/** Any report that is delivered using msg:AbstractReport MAY consist of multiple report parts. AbstractReport is the building block for a single report part in a msg:AbstractReport. */
export interface SdcMsgAbstractReportPart {
    readonly type: "msg:AbstractReportPart";
    readonly attributes: {};
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Reference to the MDS that has triggered the sending of the report part. An event sink MAY use this HANDLE reference for filtering.
         *
         * - If the MDIB includes a single MDS only, SourceMds is OPTIONAL.
         * - If the MDIB includes multiple MDSs, SourceMds is REQUIRED. */
        readonly "SourceMds"?: SdcPmHandleRef;
    };
}
/** Event report services provide a set of MESSAGEs, which are distributed using a publish subscribe mechanism. AbstractReport is the building block for any event MESSAGE that is delivered to an event sink. */
export interface SdcMsgAbstractReport {
    readonly type: "msg:AbstractReport";
    readonly attributes: {
        /** The unique change version number of the MDIB. The implied value of the initial version SHALL be "0". */
        readonly "MdibVersion"?: SdcPmVersionCounter;
        /** SequenceId identifies a sequence within the context of ./@InstanceId.
         *
         * __R5029: SequenceId SHALL be compared per RFC 3986 Section 6.2.1 Simple String Comparison [RFC3986].__ */
        readonly "SequenceId": string;
        /** Value that indicates an instantiation counter.
         *
         * __R5004: If InstanceId is used, it SHALL be incremented by a positive value (>= 1) when the SequenceId has changed.__
         *
         * NOTE—This occurs each time the POC MEDICAL DEVICE has gone down, lost state, and came back up again.
         *
         * __R5005: InstanceId SHOULD NOT be incremented otherwise than defined in R5004.__
         *
         * NOTE 1—Means to set this value include, but are not limited to:
         *
         * - A counter that is incremented on each cold boot
         * - The boot time of the POC MEDICAL DEVICE, expressed as seconds elapsed since midnight January 1, 1970
         *
         * NOTE 2—The MDIB version's instance id is different to the pm:InstanceIdentifier data type. */
        readonly "InstanceId"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
    };
}
/** The SET SERVICE provides a set of request and response MESSAGEs. AbstractSet is the building block for any SET SERVICE request MESSAGE. */
export interface SdcMsgAbstractSet {
    readonly type: "msg:AbstractSet";
    readonly attributes: {};
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Handle of the set operation to invoke.
         *
         * A SERVICE PROVIDER SHALL accept a set request only if at least the operation target HANDLE is valid and the operation is enabled according to the POC MEDICAL DEVICE's MDIB. A target HANDLE is valid if the operation to invoke can be applied on the object referenced by the target HANDLE. An operation can be considered as enabled if pm:AbstractOperationStateType/@OperatingMode equals "En". */
        readonly "OperationHandleRef": SdcPmHandleRef;
    };
}
/** The SET SERVICE provides a set of request and response MESSAGEs. AbstractSetResponse is the building block for any SET SERVICE response MESSAGE.
 *
 * Per convention any response MESSAGE ends up with "Response", whereas request MESSAGEs possess no specific suffix. */
export interface SdcMsgAbstractSetResponse {
    readonly type: "msg:AbstractSetResponse";
    readonly attributes: {
        /** The unique change version number of the MDIB. The implied value of the initial version SHALL be "0". */
        readonly "MdibVersion"?: SdcPmVersionCounter;
        /** SequenceId identifies a sequence within the context of ./@InstanceId.
         *
         * __R5029: SequenceId SHALL be compared per RFC 3986 Section 6.2.1 Simple String Comparison [RFC3986].__ */
        readonly "SequenceId": string;
        /** Value that indicates an instantiation counter.
         *
         * __R5004: If InstanceId is used, it SHALL be incremented by a positive value (>= 1) when the SequenceId has changed.__
         *
         * NOTE—This occurs each time the POC MEDICAL DEVICE has gone down, lost state, and came back up again.
         *
         * __R5005: InstanceId SHOULD NOT be incremented otherwise than defined in R5004.__
         *
         * NOTE 1—Means to set this value include, but are not limited to:
         *
         * - A counter that is incremented on each cold boot
         * - The boot time of the POC MEDICAL DEVICE, expressed as seconds elapsed since midnight January 1, 1970
         *
         * NOTE 2—The MDIB version's instance id is different to the pm:InstanceIdentifier data type. */
        readonly "InstanceId"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Information set regarding the returned transaction. See pm:InvocationInfo. */
        readonly "InvocationInfo": SdcMsgInvocationInfo;
    };
}
export interface SdcMsgGetMdib {
    readonly type: "msg:GetMdib";
    readonly attributes: {};
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
    };
}
export interface SdcMsgGetMdibResponse {
    readonly type: "msg:GetMdibResponse";
    readonly attributes: {
        /** The unique change version number of the MDIB. The implied value of the initial version SHALL be "0". */
        readonly "MdibVersion"?: SdcPmVersionCounter;
        /** SequenceId identifies a sequence within the context of ./@InstanceId.
         *
         * __R5029: SequenceId SHALL be compared per RFC 3986 Section 6.2.1 Simple String Comparison [RFC3986].__ */
        readonly "SequenceId": string;
        /** Value that indicates an instantiation counter.
         *
         * __R5004: If InstanceId is used, it SHALL be incremented by a positive value (>= 1) when the SequenceId has changed.__
         *
         * NOTE—This occurs each time the POC MEDICAL DEVICE has gone down, lost state, and came back up again.
         *
         * __R5005: InstanceId SHOULD NOT be incremented otherwise than defined in R5004.__
         *
         * NOTE 1—Means to set this value include, but are not limited to:
         *
         * - A counter that is incremented on each cold boot
         * - The boot time of the POC MEDICAL DEVICE, expressed as seconds elapsed since midnight January 1, 1970
         *
         * NOTE 2—The MDIB version's instance id is different to the pm:InstanceIdentifier data type. */
        readonly "InstanceId"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Current snapshot of the MDIB. */
        readonly "Mdib": SdcPmMdib;
    };
}
export interface SdcMsgGetMdDescription {
    readonly type: "msg:GetMdDescription";
    readonly attributes: {};
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** List of HANDLEs that specify which descriptors are requested. See msg:GetMdDescriptionResponse/msg:MdDescription. */
        readonly "HandleRef": readonly (SdcPmHandleRef)[];
    };
}
export interface SdcMsgGetMdDescriptionResponse {
    readonly type: "msg:GetMdDescriptionResponse";
    readonly attributes: {
        /** The unique change version number of the MDIB. The implied value of the initial version SHALL be "0". */
        readonly "MdibVersion"?: SdcPmVersionCounter;
        /** SequenceId identifies a sequence within the context of ./@InstanceId.
         *
         * __R5029: SequenceId SHALL be compared per RFC 3986 Section 6.2.1 Simple String Comparison [RFC3986].__ */
        readonly "SequenceId": string;
        /** Value that indicates an instantiation counter.
         *
         * __R5004: If InstanceId is used, it SHALL be incremented by a positive value (>= 1) when the SequenceId has changed.__
         *
         * NOTE—This occurs each time the POC MEDICAL DEVICE has gone down, lost state, and came back up again.
         *
         * __R5005: InstanceId SHOULD NOT be incremented otherwise than defined in R5004.__
         *
         * NOTE 1—Means to set this value include, but are not limited to:
         *
         * - A counter that is incremented on each cold boot
         * - The boot time of the POC MEDICAL DEVICE, expressed as seconds elapsed since midnight January 1, 1970
         *
         * NOTE 2—The MDIB version's instance id is different to the pm:InstanceIdentifier data type. */
        readonly "InstanceId"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** MdDescription comprises the requested set of MDS descriptors. Which MDS descriptors SHALL be included depends on the msg:GetMdDescription/msg:HandleRef list:
         *
         * - If the HANDLE reference list is empty, all MDS descriptors are included in the result list.
         * - If a HANDLE reference does match an MDS descriptor, it is included in the result list.
         * - If a HANDLE reference does not match an MDS descriptor (i.e., any other descriptor), the MDS descriptor that is in the parent tree of the HANDLE reference is included in the result list. */
        readonly "MdDescription": SdcPmMdDescription;
    };
}
export interface SdcMsgGetMdState {
    readonly type: "msg:GetMdState";
    readonly attributes: {};
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** List of HANDLEs that specify which states are requested. See msg:GetMdStateResponse/msg:MdState. */
        readonly "HandleRef": readonly (SdcPmHandleRef)[];
    };
}
export interface SdcMsgGetMdStateResponse {
    readonly type: "msg:GetMdStateResponse";
    readonly attributes: {
        /** The unique change version number of the MDIB. The implied value of the initial version SHALL be "0". */
        readonly "MdibVersion"?: SdcPmVersionCounter;
        /** SequenceId identifies a sequence within the context of ./@InstanceId.
         *
         * __R5029: SequenceId SHALL be compared per RFC 3986 Section 6.2.1 Simple String Comparison [RFC3986].__ */
        readonly "SequenceId": string;
        /** Value that indicates an instantiation counter.
         *
         * __R5004: If InstanceId is used, it SHALL be incremented by a positive value (>= 1) when the SequenceId has changed.__
         *
         * NOTE—This occurs each time the POC MEDICAL DEVICE has gone down, lost state, and came back up again.
         *
         * __R5005: InstanceId SHOULD NOT be incremented otherwise than defined in R5004.__
         *
         * NOTE 1—Means to set this value include, but are not limited to:
         *
         * - A counter that is incremented on each cold boot
         * - The boot time of the POC MEDICAL DEVICE, expressed as seconds elapsed since midnight January 1, 1970
         *
         * NOTE 2—The MDIB version's instance id is different to the pm:InstanceIdentifier data type. */
        readonly "InstanceId"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** MdState comprises the requested set of MDS states. Which MDS states SHALL be included depends on the msg:GetMdState/msg:HandleRef list:
         *
         * - If the HANDLE reference list is empty, all states in the MDIB are included in the result list.
         * - If a HANDLE reference does match a multi state HANDLE, the corresponding multi state is included in the result list.
         * - If a HANDLE reference does match a descriptor HANDLE, all states that belong to the corresponding descriptor are included in the result list.
         *
         * Since context states might include privacy-related information, a SERVICE PROVIDER can decide to skip any contexts states. Context states have to be requested by sending a msg:GetContextStates request. */
        readonly "MdState": SdcPmMdState;
    };
}
export interface SdcMsgGetContextStates {
    readonly type: "msg:GetContextStates";
    readonly attributes: {};
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** List of HANDLEs that specify which context states are requested. See msg:GetContextStatesResponse/msg:ContextState. */
        readonly "HandleRef": readonly (SdcPmHandleRef)[];
    };
}
export interface SdcMsgGetContextStatesResponse {
    readonly type: "msg:GetContextStatesResponse";
    readonly attributes: {
        /** The unique change version number of the MDIB. The implied value of the initial version SHALL be "0". */
        readonly "MdibVersion"?: SdcPmVersionCounter;
        /** SequenceId identifies a sequence within the context of ./@InstanceId.
         *
         * __R5029: SequenceId SHALL be compared per RFC 3986 Section 6.2.1 Simple String Comparison [RFC3986].__ */
        readonly "SequenceId": string;
        /** Value that indicates an instantiation counter.
         *
         * __R5004: If InstanceId is used, it SHALL be incremented by a positive value (>= 1) when the SequenceId has changed.__
         *
         * NOTE—This occurs each time the POC MEDICAL DEVICE has gone down, lost state, and came back up again.
         *
         * __R5005: InstanceId SHOULD NOT be incremented otherwise than defined in R5004.__
         *
         * NOTE 1—Means to set this value include, but are not limited to:
         *
         * - A counter that is incremented on each cold boot
         * - The boot time of the POC MEDICAL DEVICE, expressed as seconds elapsed since midnight January 1, 1970
         *
         * NOTE 2—The MDIB version's instance id is different to the pm:InstanceIdentifier data type. */
        readonly "InstanceId"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** ContextState comprises the requested set of context states.
         *
         * __R5039: If the msg:GetContextStates/msg:HandleRef list is empty, all context states in the MDIB SHALL be included in the result list.__
         *
         * __R5040: If a HANDLE reference from the msg:GetContextStates/msg:HandleRef list does match a context descriptor HANDLE, then all context states that belong to the corresponding context descriptor SHALL be included in the result list.__
         *
         * __R5041: If a HANDLE reference from the msg:GetContextStates/msg:HandleRef list does match a context state HANDLE, then the corresponding context state SHALL be included in the result list.__
         *
         * __R5042: If a HANDLE reference from the msg:GetContextStates/msg:HandleRef list does match an MDS descriptor, then all context states that are part of this MDS SHALL be included in the result list.__ */
        readonly "ContextState": readonly (SdcPmAbstractContextState | SdcPmPatientContextState | SdcPmLocationContextState | SdcPmWorkflowContextState | SdcPmOperatorContextState | SdcPmMeansContextState | SdcPmEnsembleContextState)[];
    };
}
export interface SdcMsgGetContextStatesByIdentification {
    readonly type: "msg:GetContextStatesByIdentification";
    readonly attributes: {
        /** ContextType defines the type of context to return (e.g., pm:LocationContextState or pm:PatientContextState). */
        readonly "ContextType"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** List of pm:InstanceIdentifier ELEMENTs that specify which context states are requested based on their pm:AbstractContextState/pm:Identification. See msg:GetContextStatesByIdentificationResponse/msg:ContextState. */
        readonly "Identification": readonly (SdcPmInstanceIdentifier | SdcPmOperatingJurisdiction)[];
    };
}
export interface SdcMsgGetContextStatesByIdentificationResponse {
    readonly type: "msg:GetContextStatesByIdentificationResponse";
    readonly attributes: {
        /** The unique change version number of the MDIB. The implied value of the initial version SHALL be "0". */
        readonly "MdibVersion"?: SdcPmVersionCounter;
        /** SequenceId identifies a sequence within the context of ./@InstanceId.
         *
         * __R5029: SequenceId SHALL be compared per RFC 3986 Section 6.2.1 Simple String Comparison [RFC3986].__ */
        readonly "SequenceId": string;
        /** Value that indicates an instantiation counter.
         *
         * __R5004: If InstanceId is used, it SHALL be incremented by a positive value (>= 1) when the SequenceId has changed.__
         *
         * NOTE—This occurs each time the POC MEDICAL DEVICE has gone down, lost state, and came back up again.
         *
         * __R5005: InstanceId SHOULD NOT be incremented otherwise than defined in R5004.__
         *
         * NOTE 1—Means to set this value include, but are not limited to:
         *
         * - A counter that is incremented on each cold boot
         * - The boot time of the POC MEDICAL DEVICE, expressed as seconds elapsed since midnight January 1, 1970
         *
         * NOTE 2—The MDIB version's instance id is different to the pm:InstanceIdentifier data type. */
        readonly "InstanceId"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** ContextState comprises the requested set of context states.
         *
         * __R5036: If the msg:GetContextStates/msg:Identification list is empty, then no context states SHALL be included in the result list.__
         *
         * __R5037: The result list SHALL enclose all context states of the requested msg:GetContextStates/@ContextType that match at least all ELEMENTs from the msg:GetContextStates/msg:Identification list.__ */
        readonly "ContextState": readonly (SdcPmAbstractContextState | SdcPmPatientContextState | SdcPmLocationContextState | SdcPmWorkflowContextState | SdcPmOperatorContextState | SdcPmMeansContextState | SdcPmEnsembleContextState)[];
    };
}
export interface SdcMsgGetContextStatesByFilter {
    readonly type: "msg:GetContextStatesByFilter";
    readonly attributes: {
        /** ContextType defines the type of context to return (e.g., pm:LocationContextState or pm:PatientContextState). */
        readonly "ContextType"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** List of XPath expressions that specify which context states are requested based on XPath expressions. See msg:GetContextStatesByFilterResponse/msg:ContextState.
         *
         * __R5045: The root node of the XPath expression SHALL be the pm:MdState ELEMENT of the target MDIB.__ */
        readonly "Filter": readonly (string)[];
    };
}
export interface SdcMsgGetContextStatesByFilterResponse {
    readonly type: "msg:GetContextStatesByFilterResponse";
    readonly attributes: {
        /** The unique change version number of the MDIB. The implied value of the initial version SHALL be "0". */
        readonly "MdibVersion"?: SdcPmVersionCounter;
        /** SequenceId identifies a sequence within the context of ./@InstanceId.
         *
         * __R5029: SequenceId SHALL be compared per RFC 3986 Section 6.2.1 Simple String Comparison [RFC3986].__ */
        readonly "SequenceId": string;
        /** Value that indicates an instantiation counter.
         *
         * __R5004: If InstanceId is used, it SHALL be incremented by a positive value (>= 1) when the SequenceId has changed.__
         *
         * NOTE—This occurs each time the POC MEDICAL DEVICE has gone down, lost state, and came back up again.
         *
         * __R5005: InstanceId SHOULD NOT be incremented otherwise than defined in R5004.__
         *
         * NOTE 1—Means to set this value include, but are not limited to:
         *
         * - A counter that is incremented on each cold boot
         * - The boot time of the POC MEDICAL DEVICE, expressed as seconds elapsed since midnight January 1, 1970
         *
         * NOTE 2—The MDIB version's instance id is different to the pm:InstanceIdentifier data type. */
        readonly "InstanceId"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** ContextState comprises the requested set of context states.
         *
         * __R5043: If the msg:GetContextStates/msg:Filter list is empty, then no context states SHALL be included in the result list.__
         *
         * __R5044: The result SHALL enclose all context states of the requested msg:GetContextStates/@ContextType that match the filter criteria from the msg:GetContextStates/msg:Filter list where all filter criteria are concatenated by a logical "and".__
         *
         * NOTE—For a logical "or" concatenation a SERVICE CONSUMER has to send multiple requests. This is similar to the Types and Scopes filtering mechanism of WS-Discovery [WS-Discovery]. */
        readonly "ContextState": readonly (SdcPmAbstractContextState | SdcPmPatientContextState | SdcPmLocationContextState | SdcPmWorkflowContextState | SdcPmOperatorContextState | SdcPmMeansContextState | SdcPmEnsembleContextState)[];
    };
}
export interface SdcMsgSetContextState {
    readonly type: "msg:SetContextState";
    readonly attributes: {};
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Handle of the set operation to invoke.
         *
         * A SERVICE PROVIDER SHALL accept a set request only if at least the operation target HANDLE is valid and the operation is enabled according to the POC MEDICAL DEVICE's MDIB. A target HANDLE is valid if the operation to invoke can be applied on the object referenced by the target HANDLE. An operation can be considered as enabled if pm:AbstractOperationStateType/@OperatingMode equals "En". */
        readonly "OperationHandleRef": SdcPmHandleRef;
        /** ProposedContextState comprises the context states that have to be inserted or updated:
         *
         * - If ProposedContextState/@Handle is equal ProposedContextState/@DescriptorHandle, the proposed object SHOULD be created as a new context state.
         * - If ProposedContextState/@Handle is not equal ProposedContextState/@DescriptorHandle, the proposed object SHOULD be modified. */
        readonly "ProposedContextState": readonly (SdcPmAbstractContextState | SdcPmPatientContextState | SdcPmLocationContextState | SdcPmWorkflowContextState | SdcPmOperatorContextState | SdcPmMeansContextState | SdcPmEnsembleContextState)[];
    };
}
export interface SdcMsgSetContextStateResponse {
    readonly type: "msg:SetContextStateResponse";
    readonly attributes: {
        /** The unique change version number of the MDIB. The implied value of the initial version SHALL be "0". */
        readonly "MdibVersion"?: SdcPmVersionCounter;
        /** SequenceId identifies a sequence within the context of ./@InstanceId.
         *
         * __R5029: SequenceId SHALL be compared per RFC 3986 Section 6.2.1 Simple String Comparison [RFC3986].__ */
        readonly "SequenceId": string;
        /** Value that indicates an instantiation counter.
         *
         * __R5004: If InstanceId is used, it SHALL be incremented by a positive value (>= 1) when the SequenceId has changed.__
         *
         * NOTE—This occurs each time the POC MEDICAL DEVICE has gone down, lost state, and came back up again.
         *
         * __R5005: InstanceId SHOULD NOT be incremented otherwise than defined in R5004.__
         *
         * NOTE 1—Means to set this value include, but are not limited to:
         *
         * - A counter that is incremented on each cold boot
         * - The boot time of the POC MEDICAL DEVICE, expressed as seconds elapsed since midnight January 1, 1970
         *
         * NOTE 2—The MDIB version's instance id is different to the pm:InstanceIdentifier data type. */
        readonly "InstanceId"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Information set regarding the returned transaction. See pm:InvocationInfo. */
        readonly "InvocationInfo": SdcMsgInvocationInfo;
    };
}
/** AbstractContextReport is a change report that contains updated pm:AbstractContextState instances. */
export interface SdcMsgAbstractContextReport {
    readonly type: "msg:AbstractContextReport";
    readonly attributes: {
        /** The unique change version number of the MDIB. The implied value of the initial version SHALL be "0". */
        readonly "MdibVersion"?: SdcPmVersionCounter;
        /** SequenceId identifies a sequence within the context of ./@InstanceId.
         *
         * __R5029: SequenceId SHALL be compared per RFC 3986 Section 6.2.1 Simple String Comparison [RFC3986].__ */
        readonly "SequenceId": string;
        /** Value that indicates an instantiation counter.
         *
         * __R5004: If InstanceId is used, it SHALL be incremented by a positive value (>= 1) when the SequenceId has changed.__
         *
         * NOTE—This occurs each time the POC MEDICAL DEVICE has gone down, lost state, and came back up again.
         *
         * __R5005: InstanceId SHOULD NOT be incremented otherwise than defined in R5004.__
         *
         * NOTE 1—Means to set this value include, but are not limited to:
         *
         * - A counter that is incremented on each cold boot
         * - The boot time of the POC MEDICAL DEVICE, expressed as seconds elapsed since midnight January 1, 1970
         *
         * NOTE 2—The MDIB version's instance id is different to the pm:InstanceIdentifier data type. */
        readonly "InstanceId"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** List of report containers associated to one MDS. */
        readonly "ReportPart": readonly (SdcMsgAbstractContextReportReportPart)[];
    };
}
export interface SdcMsgAbstractContextReportReportPart {
    readonly type: "msg:AbstractContextReport_ReportPart";
    readonly attributes: {};
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Reference to the MDS that has triggered the sending of the report part. An event sink MAY use this HANDLE reference for filtering.
         *
         * - If the MDIB includes a single MDS only, SourceMds is OPTIONAL.
         * - If the MDIB includes multiple MDSs, SourceMds is REQUIRED. */
        readonly "SourceMds"?: SdcPmHandleRef;
        /** List of changed pm:AbstractContextState instances. */
        readonly "ContextState": readonly (SdcPmAbstractContextState | SdcPmPatientContextState | SdcPmLocationContextState | SdcPmWorkflowContextState | SdcPmOperatorContextState | SdcPmMeansContextState | SdcPmEnsembleContextState)[];
    };
}
export interface SdcMsgPeriodicContextReport {
    readonly type: "msg:PeriodicContextReport";
    readonly attributes: {
        /** The unique change version number of the MDIB. The implied value of the initial version SHALL be "0". */
        readonly "MdibVersion"?: SdcPmVersionCounter;
        /** SequenceId identifies a sequence within the context of ./@InstanceId.
         *
         * __R5029: SequenceId SHALL be compared per RFC 3986 Section 6.2.1 Simple String Comparison [RFC3986].__ */
        readonly "SequenceId": string;
        /** Value that indicates an instantiation counter.
         *
         * __R5004: If InstanceId is used, it SHALL be incremented by a positive value (>= 1) when the SequenceId has changed.__
         *
         * NOTE—This occurs each time the POC MEDICAL DEVICE has gone down, lost state, and came back up again.
         *
         * __R5005: InstanceId SHOULD NOT be incremented otherwise than defined in R5004.__
         *
         * NOTE 1—Means to set this value include, but are not limited to:
         *
         * - A counter that is incremented on each cold boot
         * - The boot time of the POC MEDICAL DEVICE, expressed as seconds elapsed since midnight January 1, 1970
         *
         * NOTE 2—The MDIB version's instance id is different to the pm:InstanceIdentifier data type. */
        readonly "InstanceId"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** List of report containers associated to one MDS. */
        readonly "ReportPart": readonly (SdcMsgAbstractContextReportReportPart)[];
    };
}
export interface SdcMsgEpisodicContextReport {
    readonly type: "msg:EpisodicContextReport";
    readonly attributes: {
        /** The unique change version number of the MDIB. The implied value of the initial version SHALL be "0". */
        readonly "MdibVersion"?: SdcPmVersionCounter;
        /** SequenceId identifies a sequence within the context of ./@InstanceId.
         *
         * __R5029: SequenceId SHALL be compared per RFC 3986 Section 6.2.1 Simple String Comparison [RFC3986].__ */
        readonly "SequenceId": string;
        /** Value that indicates an instantiation counter.
         *
         * __R5004: If InstanceId is used, it SHALL be incremented by a positive value (>= 1) when the SequenceId has changed.__
         *
         * NOTE—This occurs each time the POC MEDICAL DEVICE has gone down, lost state, and came back up again.
         *
         * __R5005: InstanceId SHOULD NOT be incremented otherwise than defined in R5004.__
         *
         * NOTE 1—Means to set this value include, but are not limited to:
         *
         * - A counter that is incremented on each cold boot
         * - The boot time of the POC MEDICAL DEVICE, expressed as seconds elapsed since midnight January 1, 1970
         *
         * NOTE 2—The MDIB version's instance id is different to the pm:InstanceIdentifier data type. */
        readonly "InstanceId"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** List of report containers associated to one MDS. */
        readonly "ReportPart": readonly (SdcMsgAbstractContextReportReportPart)[];
    };
}
export interface SdcMsgGetLocalizedText {
    readonly type: "msg:GetLocalizedText";
    readonly attributes: {};
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Zero or more reference names of the texts that are requested. The ELEMENT SHALL have the following impacts on the information conveyed in msg:GetLocalizedTextResponse/msg:Text:
         *
         * - If there is no Ref ELEMENT given in the request MESSAGE, then all texts are returned in msg:GetLocalizedTextResponse/msg:Text.
         * - If there is at least one Ref ELEMENT given, then msg:GetLocalizedTextResponse/msg:Text contains all texts that match the Ref ELEMENTs of the msg:GetLocalizedText request MESSAGE. */
        readonly "Ref": readonly (SdcPmLocalizedTextRef)[];
        /** Revision of the referenced text that is requested. The ELEMENT SHALL have the following impacts on the information conveyed in msg:GetLocalizedTextResponse/msg:Text:
         *
         * - If the referenced text is not available in the specific version, then msg:GetLocalizedTextResponse/msg:Text is empty.
         * - If Version is not specified, then msg:GetLocalizedTextResponse contains the latest version of the text in msg:GetLocalizedTextResponse/msg:Text. */
        readonly "Version"?: SdcPmReferencedVersion;
        /** Zero or more language identifiers according to RFC 5646 (see http://tools.ietf.org/html/rfc5646) to get different translations of the requested text. The ELEMENT SHALL have the following impacts on the information conveyed in msg:GetLocalizedTextResponse/msg:Text:
         *
         * - If there is no Lang ELEMENT given in the request MESSAGE, then all translations are returned in msg:GetLocalizedTextResponse/msg:Text.
         * - If there is at least one Lang ELEMENT given, then msg:GetLocalizedTextResponse/msg:Text contains translations in all languages matching the Lang ELEMENTs of the msg:GetLocalizedText request MESSAGE. If a text is not available in a specific language, the result for that specific language is omitted.
         *
         * NOTE—A set of supported languages is retrievable using msg:GetSupportedLanguages. */
        readonly "Lang": readonly (string)[];
        /** Zero or more pm:LocalizedTextWidth itentifiers to filter for different text widths. The ELEMENT SHALL have the following impacts on the information conveyed in msg:GetLocalizedTextResponse/msg:Text:
         *
         * - If there is no TextWidth ELEMENT given in the request MESSAGE, then all text widths are returned in msg:GetLocalizedTextResponse/msg:Text.
         * - If there is at least one TextWidth ELEMENT given, then msg:GetLocalizedTextResponse/msg:Text contains texts with all text widths matching the TextWidth ELEMENTs of the msg:GetLocalizedText request MESSAGE. Matching in this case means that the number of full width characters in the text is less or equal to the TextWidth ELEMENTs. */
        readonly "TextWidth": readonly (SdcPmLocalizedTextWidth)[];
        /** Zero or more numbers to filter for number of lines. The ELEMENT SHALL have the following impacts on the information conveyed in msg:GetLocalizedTextResponse/msg:Text:
         *
         * - If there is no NumberOfLines ELEMENT given in the request MESSAGE, then all texts independent of the number of lines are returned in msg:GetLocalizedTextResponse/msg:Text.
         * - If there is at least one NumberOfLines ELEMENT given, msg:GetLocalizedTextResponse/msg:Text contains texts that match the number of lines defined by the NumberOfLines ELEMENTs of the msg:GetLocalizedText request MESSAGE. Matching in this case means that the number of lines in the text is less or equal to the NumberOfLines ELEMENTs. */
        readonly "NumberOfLines": readonly (string)[];
    };
}
export interface SdcMsgGetLocalizedTextResponse {
    readonly type: "msg:GetLocalizedTextResponse";
    readonly attributes: {
        /** The unique change version number of the MDIB. The implied value of the initial version SHALL be "0". */
        readonly "MdibVersion"?: SdcPmVersionCounter;
        /** SequenceId identifies a sequence within the context of ./@InstanceId.
         *
         * __R5029: SequenceId SHALL be compared per RFC 3986 Section 6.2.1 Simple String Comparison [RFC3986].__ */
        readonly "SequenceId": string;
        /** Value that indicates an instantiation counter.
         *
         * __R5004: If InstanceId is used, it SHALL be incremented by a positive value (>= 1) when the SequenceId has changed.__
         *
         * NOTE—This occurs each time the POC MEDICAL DEVICE has gone down, lost state, and came back up again.
         *
         * __R5005: InstanceId SHOULD NOT be incremented otherwise than defined in R5004.__
         *
         * NOTE 1—Means to set this value include, but are not limited to:
         *
         * - A counter that is incremented on each cold boot
         * - The boot time of the POC MEDICAL DEVICE, expressed as seconds elapsed since midnight January 1, 1970
         *
         * NOTE 2—The MDIB version's instance id is different to the pm:InstanceIdentifier data type. */
        readonly "InstanceId"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** A list of texts that SHALL contain a result according to the selection constituted by msg:GetLocalizedText/msg:Ref, msg:GetLocalizedText/msg:Version, and msg:GetLocalizedText/msg:Lang. */
        readonly "Text": readonly (SdcPmLocalizedText)[];
    };
}
export interface SdcMsgGetSupportedLanguages {
    readonly type: "msg:GetSupportedLanguages";
    readonly attributes: {};
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
    };
}
export interface SdcMsgGetSupportedLanguagesResponse {
    readonly type: "msg:GetSupportedLanguagesResponse";
    readonly attributes: {
        /** The unique change version number of the MDIB. The implied value of the initial version SHALL be "0". */
        readonly "MdibVersion"?: SdcPmVersionCounter;
        /** SequenceId identifies a sequence within the context of ./@InstanceId.
         *
         * __R5029: SequenceId SHALL be compared per RFC 3986 Section 6.2.1 Simple String Comparison [RFC3986].__ */
        readonly "SequenceId": string;
        /** Value that indicates an instantiation counter.
         *
         * __R5004: If InstanceId is used, it SHALL be incremented by a positive value (>= 1) when the SequenceId has changed.__
         *
         * NOTE—This occurs each time the POC MEDICAL DEVICE has gone down, lost state, and came back up again.
         *
         * __R5005: InstanceId SHOULD NOT be incremented otherwise than defined in R5004.__
         *
         * NOTE 1—Means to set this value include, but are not limited to:
         *
         * - A counter that is incremented on each cold boot
         * - The boot time of the POC MEDICAL DEVICE, expressed as seconds elapsed since midnight January 1, 1970
         *
         * NOTE 2—The MDIB version's instance id is different to the pm:InstanceIdentifier data type. */
        readonly "InstanceId"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** List of language identifiers available to request referenced localized texts. The format is given in accordance to RFC 5646 (see http://tools.ietf.org/html/rfc5646). */
        readonly "Lang": readonly (string)[];
    };
}
/** VersionFrame constitutes a version frame by defining ./@Start and ./@End, whereby ./@Start is REQUIRED to be lesser than or equal to ./@End. */
export interface SdcMsgVersionFrame {
    readonly type: "msg:VersionFrame";
    readonly attributes: {
        /** The start version of the version frame. */
        readonly "Start"?: SdcPmReferencedVersion;
        /** The end version of the version frame. */
        readonly "End"?: SdcPmReferencedVersion;
    };
    readonly elements: {};
}
/** TimeFrame constitutes a time frame by defining ./@Start and ./@End, whereby ./@Start is REQUIRED to be lesser than ./@End. */
export interface SdcMsgTimeFrame {
    readonly type: "msg:TimeFrame";
    readonly attributes: {
        /** The start time of the time frame. */
        readonly "Start"?: SdcPmTimestamp;
        /** The end time of the time frame. */
        readonly "End"?: SdcPmTimestamp;
    };
    readonly elements: {};
}
export interface SdcMsgGetDescriptorsFromArchive {
    readonly type: "msg:GetDescriptorsFromArchive";
    readonly attributes: {};
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** DescriptorRevisions is a version-based filter. It designates the referenced descriptor version frame that is requested. By adding this optional ELEMENT to the request, msg:GetDescriptorsFromArchiveResponse SHALL only respond with descriptors that match this version frame. */
        readonly "DescriptorRevisions"?: SdcMsgVersionFrame;
        /** TimeFrame defines a time-based filter. By adding this ELEMENT to the request, msg:GetDescriptorsFromArchiveResponse SHALL only respond with descriptors that matches this time frame. */
        readonly "TimeFrame"?: SdcMsgTimeFrame;
        /** A list of HANDLE references that serve as a filter for the response.
         *
         * __R5017: If one or more HANDLE references are defined, msg:GetDescriptorsFromArchiveResponse SHALL respond only with descriptors that match these HANDLE references at the given revision and/or time frame.__
         *
         * __R5018: If no HANDLE references are defined, msg:GetDescriptorsFromArchiveResponse SHALL respond with all descriptors at the given revision and/or time frame.__ */
        readonly "Handle": readonly (SdcPmHandleRef)[];
    };
}
export interface SdcMsgGetDescriptorsFromArchiveResponse {
    readonly type: "msg:GetDescriptorsFromArchiveResponse";
    readonly attributes: {
        /** The unique change version number of the MDIB. The implied value of the initial version SHALL be "0". */
        readonly "MdibVersion"?: SdcPmVersionCounter;
        /** SequenceId identifies a sequence within the context of ./@InstanceId.
         *
         * __R5029: SequenceId SHALL be compared per RFC 3986 Section 6.2.1 Simple String Comparison [RFC3986].__ */
        readonly "SequenceId": string;
        /** Value that indicates an instantiation counter.
         *
         * __R5004: If InstanceId is used, it SHALL be incremented by a positive value (>= 1) when the SequenceId has changed.__
         *
         * NOTE—This occurs each time the POC MEDICAL DEVICE has gone down, lost state, and came back up again.
         *
         * __R5005: InstanceId SHOULD NOT be incremented otherwise than defined in R5004.__
         *
         * NOTE 1—Means to set this value include, but are not limited to:
         *
         * - A counter that is incremented on each cold boot
         * - The boot time of the POC MEDICAL DEVICE, expressed as seconds elapsed since midnight January 1, 1970
         *
         * NOTE 2—The MDIB version's instance id is different to the pm:InstanceIdentifier data type. */
        readonly "InstanceId"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** A list of descriptors. The descriptors SHALL match the time frame as well as the version and HANDLE references of the GetDescriptorsFromArchive request MESSAGE. */
        readonly "Descriptor": readonly (SdcPmAbstractDescriptor | SdcPmAbstractDeviceComponentDescriptor | SdcPmAbstractComplexDeviceComponentDescriptor | SdcPmMdsDescriptor | SdcPmVmdDescriptor | SdcPmChannelDescriptor | SdcPmAbstractAlertDescriptor | SdcPmAlertSystemDescriptor | SdcPmAlertConditionDescriptor | SdcPmLimitAlertConditionDescriptor | SdcPmAlertSignalDescriptor | SdcPmAbstractMetricDescriptor | SdcPmNumericMetricDescriptor | SdcPmStringMetricDescriptor | SdcPmEnumStringMetricDescriptor | SdcPmRealTimeSampleArrayMetricDescriptor | SdcPmDistributionSampleArrayMetricDescriptor | SdcPmScoDescriptor | SdcPmAbstractOperationDescriptor | SdcPmAbstractSetStateOperationDescriptor | SdcPmSetValueOperationDescriptor | SdcPmSetStringOperationDescriptor | SdcPmActivateOperationDescriptor | SdcPmSetContextStateOperationDescriptor | SdcPmSetMetricStateOperationDescriptor | SdcPmSetComponentStateOperationDescriptor | SdcPmSetAlertStateOperationDescriptor | SdcPmClockDescriptor | SdcPmBatteryDescriptor | SdcPmSystemContextDescriptor | SdcPmAbstractContextDescriptor | SdcPmPatientContextDescriptor | SdcPmLocationContextDescriptor | SdcPmWorkflowContextDescriptor | SdcPmOperatorContextDescriptor | SdcPmMeansContextDescriptor | SdcPmEnsembleContextDescriptor)[];
    };
}
export interface SdcMsgGetStatesFromArchive {
    readonly type: "msg:GetStatesFromArchive";
    readonly attributes: {};
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** StateRevisions is a version filter. It designates the referenced state version frame that is requested. By adding this optional ELEMENT to the request, GetStatesFromArchiveResponse SHALL only respond with states matching this version frame. */
        readonly "StateRevisions"?: SdcMsgVersionFrame;
        /** TimeFrame defines a time-based filter. By adding this optional ELEMENT to the request, GetStatesFromArchiveResponse SHALL only respond with states matching this time frame. */
        readonly "TimeFrame"?: SdcMsgTimeFrame;
        /** A list of HANDLE references which serve as a filter for the response.
         *
         * __R5021: If one or more HANDLE references are defined, GetStatesFromArchiveResponse SHALL respond only with states matching these HANDLE references at the given revision and/or time frame.__
         *
         * __R5022: If no HANDLE references are defined, GetStatesFromArchiveResponse SHALL respond with all states at the given revision and/or time frame.__
         *
         * __R5023: If a HANDLE is a descriptor HANDLE that points to a multi state, GetStatesFromArchiveResponse SHALL respond with all states referring to the descriptor HANDLE.__ */
        readonly "Handle": readonly (SdcPmHandleRef)[];
    };
}
export interface SdcMsgGetStatesFromArchiveResponse {
    readonly type: "msg:GetStatesFromArchiveResponse";
    readonly attributes: {
        /** The unique change version number of the MDIB. The implied value of the initial version SHALL be "0". */
        readonly "MdibVersion"?: SdcPmVersionCounter;
        /** SequenceId identifies a sequence within the context of ./@InstanceId.
         *
         * __R5029: SequenceId SHALL be compared per RFC 3986 Section 6.2.1 Simple String Comparison [RFC3986].__ */
        readonly "SequenceId": string;
        /** Value that indicates an instantiation counter.
         *
         * __R5004: If InstanceId is used, it SHALL be incremented by a positive value (>= 1) when the SequenceId has changed.__
         *
         * NOTE—This occurs each time the POC MEDICAL DEVICE has gone down, lost state, and came back up again.
         *
         * __R5005: InstanceId SHOULD NOT be incremented otherwise than defined in R5004.__
         *
         * NOTE 1—Means to set this value include, but are not limited to:
         *
         * - A counter that is incremented on each cold boot
         * - The boot time of the POC MEDICAL DEVICE, expressed as seconds elapsed since midnight January 1, 1970
         *
         * NOTE 2—The MDIB version's instance id is different to the pm:InstanceIdentifier data type. */
        readonly "InstanceId"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** A list of states. The states SHALL match the time frame as well as the version and HANDLE references of the GetStatesFromArchive request MESSAGE. */
        readonly "State": readonly (SdcPmAbstractState | SdcPmAbstractMultiState | SdcPmAbstractDeviceComponentState | SdcPmAbstractComplexDeviceComponentState | SdcPmMdsState | SdcPmVmdState | SdcPmChannelState | SdcPmAbstractAlertState | SdcPmAlertSystemState | SdcPmAlertConditionState | SdcPmLimitAlertConditionState | SdcPmAlertSignalState | SdcPmAbstractMetricState | SdcPmNumericMetricState | SdcPmStringMetricState | SdcPmEnumStringMetricState | SdcPmRealTimeSampleArrayMetricState | SdcPmDistributionSampleArrayMetricState | SdcPmScoState | SdcPmAbstractOperationState | SdcPmSetValueOperationState | SdcPmSetStringOperationState | SdcPmActivateOperationState | SdcPmSetContextStateOperationState | SdcPmSetMetricStateOperationState | SdcPmSetComponentStateOperationState | SdcPmSetAlertStateOperationState | SdcPmClockState | SdcPmBatteryState | SdcPmSystemContextState | SdcPmAbstractContextState | SdcPmPatientContextState | SdcPmLocationContextState | SdcPmWorkflowContextState | SdcPmOperatorContextState | SdcPmMeansContextState | SdcPmEnsembleContextState)[];
    };
}
export interface SdcMsgSetValue {
    readonly type: "msg:SetValue";
    readonly attributes: {};
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Handle of the set operation to invoke.
         *
         * A SERVICE PROVIDER SHALL accept a set request only if at least the operation target HANDLE is valid and the operation is enabled according to the POC MEDICAL DEVICE's MDIB. A target HANDLE is valid if the operation to invoke can be applied on the object referenced by the target HANDLE. An operation can be considered as enabled if pm:AbstractOperationStateType/@OperatingMode equals "En". */
        readonly "OperationHandleRef": SdcPmHandleRef;
        /** Value of pm:NumericMetricState/pm:ObservedValue/@Value to set. */
        readonly "RequestedNumericValue": string;
    };
}
export interface SdcMsgSetValueResponse {
    readonly type: "msg:SetValueResponse";
    readonly attributes: {
        /** The unique change version number of the MDIB. The implied value of the initial version SHALL be "0". */
        readonly "MdibVersion"?: SdcPmVersionCounter;
        /** SequenceId identifies a sequence within the context of ./@InstanceId.
         *
         * __R5029: SequenceId SHALL be compared per RFC 3986 Section 6.2.1 Simple String Comparison [RFC3986].__ */
        readonly "SequenceId": string;
        /** Value that indicates an instantiation counter.
         *
         * __R5004: If InstanceId is used, it SHALL be incremented by a positive value (>= 1) when the SequenceId has changed.__
         *
         * NOTE—This occurs each time the POC MEDICAL DEVICE has gone down, lost state, and came back up again.
         *
         * __R5005: InstanceId SHOULD NOT be incremented otherwise than defined in R5004.__
         *
         * NOTE 1—Means to set this value include, but are not limited to:
         *
         * - A counter that is incremented on each cold boot
         * - The boot time of the POC MEDICAL DEVICE, expressed as seconds elapsed since midnight January 1, 1970
         *
         * NOTE 2—The MDIB version's instance id is different to the pm:InstanceIdentifier data type. */
        readonly "InstanceId"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Information set regarding the returned transaction. See pm:InvocationInfo. */
        readonly "InvocationInfo": SdcMsgInvocationInfo;
    };
}
export interface SdcMsgSetString {
    readonly type: "msg:SetString";
    readonly attributes: {};
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Handle of the set operation to invoke.
         *
         * A SERVICE PROVIDER SHALL accept a set request only if at least the operation target HANDLE is valid and the operation is enabled according to the POC MEDICAL DEVICE's MDIB. A target HANDLE is valid if the operation to invoke can be applied on the object referenced by the target HANDLE. An operation can be considered as enabled if pm:AbstractOperationStateType/@OperatingMode equals "En". */
        readonly "OperationHandleRef": SdcPmHandleRef;
        /** Value of pm:StringMetricState/pm:ObservedValue/@Value to set. */
        readonly "RequestedStringValue": string;
    };
}
export interface SdcMsgSetStringResponse {
    readonly type: "msg:SetStringResponse";
    readonly attributes: {
        /** The unique change version number of the MDIB. The implied value of the initial version SHALL be "0". */
        readonly "MdibVersion"?: SdcPmVersionCounter;
        /** SequenceId identifies a sequence within the context of ./@InstanceId.
         *
         * __R5029: SequenceId SHALL be compared per RFC 3986 Section 6.2.1 Simple String Comparison [RFC3986].__ */
        readonly "SequenceId": string;
        /** Value that indicates an instantiation counter.
         *
         * __R5004: If InstanceId is used, it SHALL be incremented by a positive value (>= 1) when the SequenceId has changed.__
         *
         * NOTE—This occurs each time the POC MEDICAL DEVICE has gone down, lost state, and came back up again.
         *
         * __R5005: InstanceId SHOULD NOT be incremented otherwise than defined in R5004.__
         *
         * NOTE 1—Means to set this value include, but are not limited to:
         *
         * - A counter that is incremented on each cold boot
         * - The boot time of the POC MEDICAL DEVICE, expressed as seconds elapsed since midnight January 1, 1970
         *
         * NOTE 2—The MDIB version's instance id is different to the pm:InstanceIdentifier data type. */
        readonly "InstanceId"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Information set regarding the returned transaction. See pm:InvocationInfo. */
        readonly "InvocationInfo": SdcMsgInvocationInfo;
    };
}
export interface SdcMsgActivate {
    readonly type: "msg:Activate";
    readonly attributes: {};
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Handle of the set operation to invoke.
         *
         * A SERVICE PROVIDER SHALL accept a set request only if at least the operation target HANDLE is valid and the operation is enabled according to the POC MEDICAL DEVICE's MDIB. A target HANDLE is valid if the operation to invoke can be applied on the object referenced by the target HANDLE. An operation can be considered as enabled if pm:AbstractOperationStateType/@OperatingMode equals "En". */
        readonly "OperationHandleRef": SdcPmHandleRef;
        /** List of arguments that can be used for invocation. The type list of the arguments can be obtained by the operation description in the MDIB. Furthermore, the ordering of Argument SHALL match the ordering in pm:ActivateOperationDescriptor/pm:Argument. */
        readonly "Argument": readonly (SdcMsgActivateArgument)[];
    };
}
export interface SdcMsgActivateArgument {
    readonly type: "msg:Activate_Argument";
    readonly attributes: {};
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Argument value. */
        readonly "ArgValue": string;
    };
}
export interface SdcMsgActivateResponse {
    readonly type: "msg:ActivateResponse";
    readonly attributes: {
        /** The unique change version number of the MDIB. The implied value of the initial version SHALL be "0". */
        readonly "MdibVersion"?: SdcPmVersionCounter;
        /** SequenceId identifies a sequence within the context of ./@InstanceId.
         *
         * __R5029: SequenceId SHALL be compared per RFC 3986 Section 6.2.1 Simple String Comparison [RFC3986].__ */
        readonly "SequenceId": string;
        /** Value that indicates an instantiation counter.
         *
         * __R5004: If InstanceId is used, it SHALL be incremented by a positive value (>= 1) when the SequenceId has changed.__
         *
         * NOTE—This occurs each time the POC MEDICAL DEVICE has gone down, lost state, and came back up again.
         *
         * __R5005: InstanceId SHOULD NOT be incremented otherwise than defined in R5004.__
         *
         * NOTE 1—Means to set this value include, but are not limited to:
         *
         * - A counter that is incremented on each cold boot
         * - The boot time of the POC MEDICAL DEVICE, expressed as seconds elapsed since midnight January 1, 1970
         *
         * NOTE 2—The MDIB version's instance id is different to the pm:InstanceIdentifier data type. */
        readonly "InstanceId"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Information set regarding the returned transaction. See pm:InvocationInfo. */
        readonly "InvocationInfo": SdcMsgInvocationInfo;
    };
}
export interface SdcMsgSetAlertState {
    readonly type: "msg:SetAlertState";
    readonly attributes: {};
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Handle of the set operation to invoke.
         *
         * A SERVICE PROVIDER SHALL accept a set request only if at least the operation target HANDLE is valid and the operation is enabled according to the POC MEDICAL DEVICE's MDIB. A target HANDLE is valid if the operation to invoke can be applied on the object referenced by the target HANDLE. An operation can be considered as enabled if pm:AbstractOperationStateType/@OperatingMode equals "En". */
        readonly "OperationHandleRef": SdcPmHandleRef;
        /** ProposedAlertState comprises the alert states that have to be updated. */
        readonly "ProposedAlertState": SdcPmAbstractAlertState | SdcPmAlertSystemState | SdcPmAlertConditionState | SdcPmLimitAlertConditionState | SdcPmAlertSignalState;
    };
}
export interface SdcMsgSetAlertStateResponse {
    readonly type: "msg:SetAlertStateResponse";
    readonly attributes: {
        /** The unique change version number of the MDIB. The implied value of the initial version SHALL be "0". */
        readonly "MdibVersion"?: SdcPmVersionCounter;
        /** SequenceId identifies a sequence within the context of ./@InstanceId.
         *
         * __R5029: SequenceId SHALL be compared per RFC 3986 Section 6.2.1 Simple String Comparison [RFC3986].__ */
        readonly "SequenceId": string;
        /** Value that indicates an instantiation counter.
         *
         * __R5004: If InstanceId is used, it SHALL be incremented by a positive value (>= 1) when the SequenceId has changed.__
         *
         * NOTE—This occurs each time the POC MEDICAL DEVICE has gone down, lost state, and came back up again.
         *
         * __R5005: InstanceId SHOULD NOT be incremented otherwise than defined in R5004.__
         *
         * NOTE 1—Means to set this value include, but are not limited to:
         *
         * - A counter that is incremented on each cold boot
         * - The boot time of the POC MEDICAL DEVICE, expressed as seconds elapsed since midnight January 1, 1970
         *
         * NOTE 2—The MDIB version's instance id is different to the pm:InstanceIdentifier data type. */
        readonly "InstanceId"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Information set regarding the returned transaction. See pm:InvocationInfo. */
        readonly "InvocationInfo": SdcMsgInvocationInfo;
    };
}
export interface SdcMsgSetComponentState {
    readonly type: "msg:SetComponentState";
    readonly attributes: {};
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Handle of the set operation to invoke.
         *
         * A SERVICE PROVIDER SHALL accept a set request only if at least the operation target HANDLE is valid and the operation is enabled according to the POC MEDICAL DEVICE's MDIB. A target HANDLE is valid if the operation to invoke can be applied on the object referenced by the target HANDLE. An operation can be considered as enabled if pm:AbstractOperationStateType/@OperatingMode equals "En". */
        readonly "OperationHandleRef": SdcPmHandleRef;
        /** ProposedComponentState comprises the component states that have to be updated. */
        readonly "ProposedComponentState": readonly (SdcPmAbstractDeviceComponentState | SdcPmAbstractComplexDeviceComponentState | SdcPmMdsState | SdcPmVmdState | SdcPmChannelState | SdcPmScoState | SdcPmClockState | SdcPmBatteryState | SdcPmSystemContextState)[];
    };
}
export interface SdcMsgSetComponentStateResponse {
    readonly type: "msg:SetComponentStateResponse";
    readonly attributes: {
        /** The unique change version number of the MDIB. The implied value of the initial version SHALL be "0". */
        readonly "MdibVersion"?: SdcPmVersionCounter;
        /** SequenceId identifies a sequence within the context of ./@InstanceId.
         *
         * __R5029: SequenceId SHALL be compared per RFC 3986 Section 6.2.1 Simple String Comparison [RFC3986].__ */
        readonly "SequenceId": string;
        /** Value that indicates an instantiation counter.
         *
         * __R5004: If InstanceId is used, it SHALL be incremented by a positive value (>= 1) when the SequenceId has changed.__
         *
         * NOTE—This occurs each time the POC MEDICAL DEVICE has gone down, lost state, and came back up again.
         *
         * __R5005: InstanceId SHOULD NOT be incremented otherwise than defined in R5004.__
         *
         * NOTE 1—Means to set this value include, but are not limited to:
         *
         * - A counter that is incremented on each cold boot
         * - The boot time of the POC MEDICAL DEVICE, expressed as seconds elapsed since midnight January 1, 1970
         *
         * NOTE 2—The MDIB version's instance id is different to the pm:InstanceIdentifier data type. */
        readonly "InstanceId"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Information set regarding the returned transaction. See pm:InvocationInfo. */
        readonly "InvocationInfo": SdcMsgInvocationInfo;
    };
}
export interface SdcMsgSetMetricState {
    readonly type: "msg:SetMetricState";
    readonly attributes: {};
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Handle of the set operation to invoke.
         *
         * A SERVICE PROVIDER SHALL accept a set request only if at least the operation target HANDLE is valid and the operation is enabled according to the POC MEDICAL DEVICE's MDIB. A target HANDLE is valid if the operation to invoke can be applied on the object referenced by the target HANDLE. An operation can be considered as enabled if pm:AbstractOperationStateType/@OperatingMode equals "En". */
        readonly "OperationHandleRef": SdcPmHandleRef;
        /** ProposedMetricState comprises the METRIC states that have to be updated. */
        readonly "ProposedMetricState": readonly (SdcPmAbstractMetricState | SdcPmNumericMetricState | SdcPmStringMetricState | SdcPmEnumStringMetricState | SdcPmRealTimeSampleArrayMetricState | SdcPmDistributionSampleArrayMetricState)[];
    };
}
export interface SdcMsgSetMetricStateResponse {
    readonly type: "msg:SetMetricStateResponse";
    readonly attributes: {
        /** The unique change version number of the MDIB. The implied value of the initial version SHALL be "0". */
        readonly "MdibVersion"?: SdcPmVersionCounter;
        /** SequenceId identifies a sequence within the context of ./@InstanceId.
         *
         * __R5029: SequenceId SHALL be compared per RFC 3986 Section 6.2.1 Simple String Comparison [RFC3986].__ */
        readonly "SequenceId": string;
        /** Value that indicates an instantiation counter.
         *
         * __R5004: If InstanceId is used, it SHALL be incremented by a positive value (>= 1) when the SequenceId has changed.__
         *
         * NOTE—This occurs each time the POC MEDICAL DEVICE has gone down, lost state, and came back up again.
         *
         * __R5005: InstanceId SHOULD NOT be incremented otherwise than defined in R5004.__
         *
         * NOTE 1—Means to set this value include, but are not limited to:
         *
         * - A counter that is incremented on each cold boot
         * - The boot time of the POC MEDICAL DEVICE, expressed as seconds elapsed since midnight January 1, 1970
         *
         * NOTE 2—The MDIB version's instance id is different to the pm:InstanceIdentifier data type. */
        readonly "InstanceId"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Information set regarding the returned transaction. See pm:InvocationInfo. */
        readonly "InvocationInfo": SdcMsgInvocationInfo;
    };
}
export interface SdcMsgOperationInvokedReport {
    readonly type: "msg:OperationInvokedReport";
    readonly attributes: {
        /** The unique change version number of the MDIB. The implied value of the initial version SHALL be "0". */
        readonly "MdibVersion"?: SdcPmVersionCounter;
        /** SequenceId identifies a sequence within the context of ./@InstanceId.
         *
         * __R5029: SequenceId SHALL be compared per RFC 3986 Section 6.2.1 Simple String Comparison [RFC3986].__ */
        readonly "SequenceId": string;
        /** Value that indicates an instantiation counter.
         *
         * __R5004: If InstanceId is used, it SHALL be incremented by a positive value (>= 1) when the SequenceId has changed.__
         *
         * NOTE—This occurs each time the POC MEDICAL DEVICE has gone down, lost state, and came back up again.
         *
         * __R5005: InstanceId SHOULD NOT be incremented otherwise than defined in R5004.__
         *
         * NOTE 1—Means to set this value include, but are not limited to:
         *
         * - A counter that is incremented on each cold boot
         * - The boot time of the POC MEDICAL DEVICE, expressed as seconds elapsed since midnight January 1, 1970
         *
         * NOTE 2—The MDIB version's instance id is different to the pm:InstanceIdentifier data type. */
        readonly "InstanceId"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** List of report containers associated to one MDS. */
        readonly "ReportPart": readonly (SdcMsgOperationInvokedReportReportPart)[];
    };
}
export interface SdcMsgOperationInvokedReportReportPart {
    readonly type: "msg:OperationInvokedReport_ReportPart";
    readonly attributes: {
        /** A REQUIRED HANDLE reference that provides a link to the set operation processed by the transaction. */
        readonly "OperationHandleRef": SdcPmHandleRef;
        /** An OPTIONAL HANDLE reference that provides a link to the CONTAINMENT TREE ENTRY affected by the transaction. */
        readonly "OperationTarget"?: SdcPmHandleRef;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Reference to the MDS that has triggered the sending of the report part. An event sink MAY use this HANDLE reference for filtering.
         *
         * - If the MDIB includes a single MDS only, SourceMds is OPTIONAL.
         * - If the MDIB includes multiple MDSs, SourceMds is REQUIRED. */
        readonly "SourceMds"?: SdcPmHandleRef;
        /** Information set regarding the report's transaction status. See pm:InvocationInfo. */
        readonly "InvocationInfo": SdcMsgInvocationInfo;
        /** Identifies the PARTICIPANT that has requested the execution of the operation.
         *
         * NOTE—If another PARTICIPANT is interested in who requested a certain operation, it is able to track that information by means of InvocationSource. */
        readonly "InvocationSource": SdcPmInstanceIdentifier | SdcPmOperatingJurisdiction;
    };
}
export interface SdcMsgGetContainmentTree {
    readonly type: "msg:GetContainmentTree";
    readonly attributes: {};
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** List of HANDLE references that specify which CONTAINMENT TREE ENTRYs are requested.
         *
         * __R5030: All HANDLE references SHALL share the same parent. Otherwise, the result of GetContainmentTree is undefined.__ */
        readonly "HandleRef": readonly (SdcPmHandleRef)[];
    };
}
export interface SdcMsgGetContainmentTreeResponse {
    readonly type: "msg:GetContainmentTreeResponse";
    readonly attributes: {
        /** The unique change version number of the MDIB. The implied value of the initial version SHALL be "0". */
        readonly "MdibVersion"?: SdcPmVersionCounter;
        /** SequenceId identifies a sequence within the context of ./@InstanceId.
         *
         * __R5029: SequenceId SHALL be compared per RFC 3986 Section 6.2.1 Simple String Comparison [RFC3986].__ */
        readonly "SequenceId": string;
        /** Value that indicates an instantiation counter.
         *
         * __R5004: If InstanceId is used, it SHALL be incremented by a positive value (>= 1) when the SequenceId has changed.__
         *
         * NOTE—This occurs each time the POC MEDICAL DEVICE has gone down, lost state, and came back up again.
         *
         * __R5005: InstanceId SHOULD NOT be incremented otherwise than defined in R5004.__
         *
         * NOTE 1—Means to set this value include, but are not limited to:
         *
         * - A counter that is incremented on each cold boot
         * - The boot time of the POC MEDICAL DEVICE, expressed as seconds elapsed since midnight January 1, 1970
         *
         * NOTE 2—The MDIB version's instance id is different to the pm:InstanceIdentifier data type. */
        readonly "InstanceId"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** ContainmentTreeInfo as described in pm:ContainmentTree.
         *
         * __R5031: The result SHALL contain CONTAINMENT TREE information of all ELEMENTs that are matched by msg:GetContainmentTree/msg:HandleRef.__
         *
         * __R5032: If no HANDLE reference is provided, all CONTAINMENT TREE ELEMENTs on MDS level SHALL be returned.__ */
        readonly "ContainmentTree": SdcPmContainmentTree;
    };
}
export interface SdcMsgGetDescriptor {
    readonly type: "msg:GetDescriptor";
    readonly attributes: {};
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** List of HANDLE references that specify which descriptors are requested. */
        readonly "HandleRef": readonly (SdcPmHandleRef)[];
    };
}
export interface SdcMsgGetDescriptorResponse {
    readonly type: "msg:GetDescriptorResponse";
    readonly attributes: {
        /** The unique change version number of the MDIB. The implied value of the initial version SHALL be "0". */
        readonly "MdibVersion"?: SdcPmVersionCounter;
        /** SequenceId identifies a sequence within the context of ./@InstanceId.
         *
         * __R5029: SequenceId SHALL be compared per RFC 3986 Section 6.2.1 Simple String Comparison [RFC3986].__ */
        readonly "SequenceId": string;
        /** Value that indicates an instantiation counter.
         *
         * __R5004: If InstanceId is used, it SHALL be incremented by a positive value (>= 1) when the SequenceId has changed.__
         *
         * NOTE—This occurs each time the POC MEDICAL DEVICE has gone down, lost state, and came back up again.
         *
         * __R5005: InstanceId SHOULD NOT be incremented otherwise than defined in R5004.__
         *
         * NOTE 1—Means to set this value include, but are not limited to:
         *
         * - A counter that is incremented on each cold boot
         * - The boot time of the POC MEDICAL DEVICE, expressed as seconds elapsed since midnight January 1, 1970
         *
         * NOTE 2—The MDIB version's instance id is different to the pm:InstanceIdentifier data type. */
        readonly "InstanceId"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** List of pm:AbstractDescriptor ELEMENTs.
         *
         * __R5033: Resulting descriptors SHALL NOT contain child descriptors.__
         *
         * __R5034: The result SHALL contain CONTAINMENT TREE information of all descriptors that are matched by msg:GetDescriptor/msg:HandleRef.__
         *
         * __R5035: If no HANDLE is provided, all descriptors SHALL be returned.__ */
        readonly "Descriptor": readonly (SdcPmAbstractDescriptor | SdcPmAbstractDeviceComponentDescriptor | SdcPmAbstractComplexDeviceComponentDescriptor | SdcPmMdsDescriptor | SdcPmVmdDescriptor | SdcPmChannelDescriptor | SdcPmAbstractAlertDescriptor | SdcPmAlertSystemDescriptor | SdcPmAlertConditionDescriptor | SdcPmLimitAlertConditionDescriptor | SdcPmAlertSignalDescriptor | SdcPmAbstractMetricDescriptor | SdcPmNumericMetricDescriptor | SdcPmStringMetricDescriptor | SdcPmEnumStringMetricDescriptor | SdcPmRealTimeSampleArrayMetricDescriptor | SdcPmDistributionSampleArrayMetricDescriptor | SdcPmScoDescriptor | SdcPmAbstractOperationDescriptor | SdcPmAbstractSetStateOperationDescriptor | SdcPmSetValueOperationDescriptor | SdcPmSetStringOperationDescriptor | SdcPmActivateOperationDescriptor | SdcPmSetContextStateOperationDescriptor | SdcPmSetMetricStateOperationDescriptor | SdcPmSetComponentStateOperationDescriptor | SdcPmSetAlertStateOperationDescriptor | SdcPmClockDescriptor | SdcPmBatteryDescriptor | SdcPmSystemContextDescriptor | SdcPmAbstractContextDescriptor | SdcPmPatientContextDescriptor | SdcPmLocationContextDescriptor | SdcPmWorkflowContextDescriptor | SdcPmOperatorContextDescriptor | SdcPmMeansContextDescriptor | SdcPmEnsembleContextDescriptor)[];
    };
}
/** AbstractMetricReport is a change report that contains updated pm:AbstractMetricState instances. */
export interface SdcMsgAbstractMetricReport {
    readonly type: "msg:AbstractMetricReport";
    readonly attributes: {
        /** The unique change version number of the MDIB. The implied value of the initial version SHALL be "0". */
        readonly "MdibVersion"?: SdcPmVersionCounter;
        /** SequenceId identifies a sequence within the context of ./@InstanceId.
         *
         * __R5029: SequenceId SHALL be compared per RFC 3986 Section 6.2.1 Simple String Comparison [RFC3986].__ */
        readonly "SequenceId": string;
        /** Value that indicates an instantiation counter.
         *
         * __R5004: If InstanceId is used, it SHALL be incremented by a positive value (>= 1) when the SequenceId has changed.__
         *
         * NOTE—This occurs each time the POC MEDICAL DEVICE has gone down, lost state, and came back up again.
         *
         * __R5005: InstanceId SHOULD NOT be incremented otherwise than defined in R5004.__
         *
         * NOTE 1—Means to set this value include, but are not limited to:
         *
         * - A counter that is incremented on each cold boot
         * - The boot time of the POC MEDICAL DEVICE, expressed as seconds elapsed since midnight January 1, 1970
         *
         * NOTE 2—The MDIB version's instance id is different to the pm:InstanceIdentifier data type. */
        readonly "InstanceId"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** List of report containers associated to one MDS. */
        readonly "ReportPart": readonly (SdcMsgAbstractMetricReportReportPart)[];
    };
}
export interface SdcMsgAbstractMetricReportReportPart {
    readonly type: "msg:AbstractMetricReport_ReportPart";
    readonly attributes: {};
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Reference to the MDS that has triggered the sending of the report part. An event sink MAY use this HANDLE reference for filtering.
         *
         * - If the MDIB includes a single MDS only, SourceMds is OPTIONAL.
         * - If the MDIB includes multiple MDSs, SourceMds is REQUIRED. */
        readonly "SourceMds"?: SdcPmHandleRef;
        /** List of changed pm:AbstractMetricState instances. */
        readonly "MetricState": readonly (SdcPmAbstractMetricState | SdcPmNumericMetricState | SdcPmStringMetricState | SdcPmEnumStringMetricState | SdcPmRealTimeSampleArrayMetricState | SdcPmDistributionSampleArrayMetricState)[];
    };
}
export interface SdcMsgEpisodicMetricReport {
    readonly type: "msg:EpisodicMetricReport";
    readonly attributes: {
        /** The unique change version number of the MDIB. The implied value of the initial version SHALL be "0". */
        readonly "MdibVersion"?: SdcPmVersionCounter;
        /** SequenceId identifies a sequence within the context of ./@InstanceId.
         *
         * __R5029: SequenceId SHALL be compared per RFC 3986 Section 6.2.1 Simple String Comparison [RFC3986].__ */
        readonly "SequenceId": string;
        /** Value that indicates an instantiation counter.
         *
         * __R5004: If InstanceId is used, it SHALL be incremented by a positive value (>= 1) when the SequenceId has changed.__
         *
         * NOTE—This occurs each time the POC MEDICAL DEVICE has gone down, lost state, and came back up again.
         *
         * __R5005: InstanceId SHOULD NOT be incremented otherwise than defined in R5004.__
         *
         * NOTE 1—Means to set this value include, but are not limited to:
         *
         * - A counter that is incremented on each cold boot
         * - The boot time of the POC MEDICAL DEVICE, expressed as seconds elapsed since midnight January 1, 1970
         *
         * NOTE 2—The MDIB version's instance id is different to the pm:InstanceIdentifier data type. */
        readonly "InstanceId"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** List of report containers associated to one MDS. */
        readonly "ReportPart": readonly (SdcMsgAbstractMetricReportReportPart)[];
    };
}
export interface SdcMsgPeriodicMetricReport {
    readonly type: "msg:PeriodicMetricReport";
    readonly attributes: {
        /** The unique change version number of the MDIB. The implied value of the initial version SHALL be "0". */
        readonly "MdibVersion"?: SdcPmVersionCounter;
        /** SequenceId identifies a sequence within the context of ./@InstanceId.
         *
         * __R5029: SequenceId SHALL be compared per RFC 3986 Section 6.2.1 Simple String Comparison [RFC3986].__ */
        readonly "SequenceId": string;
        /** Value that indicates an instantiation counter.
         *
         * __R5004: If InstanceId is used, it SHALL be incremented by a positive value (>= 1) when the SequenceId has changed.__
         *
         * NOTE—This occurs each time the POC MEDICAL DEVICE has gone down, lost state, and came back up again.
         *
         * __R5005: InstanceId SHOULD NOT be incremented otherwise than defined in R5004.__
         *
         * NOTE 1—Means to set this value include, but are not limited to:
         *
         * - A counter that is incremented on each cold boot
         * - The boot time of the POC MEDICAL DEVICE, expressed as seconds elapsed since midnight January 1, 1970
         *
         * NOTE 2—The MDIB version's instance id is different to the pm:InstanceIdentifier data type. */
        readonly "InstanceId"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** List of report containers associated to one MDS. */
        readonly "ReportPart": readonly (SdcMsgAbstractMetricReportReportPart)[];
    };
}
/** AbstractComponentReport is a change report that contains updated pm:AbstractComponentState instances. */
export interface SdcMsgAbstractComponentReport {
    readonly type: "msg:AbstractComponentReport";
    readonly attributes: {
        /** The unique change version number of the MDIB. The implied value of the initial version SHALL be "0". */
        readonly "MdibVersion"?: SdcPmVersionCounter;
        /** SequenceId identifies a sequence within the context of ./@InstanceId.
         *
         * __R5029: SequenceId SHALL be compared per RFC 3986 Section 6.2.1 Simple String Comparison [RFC3986].__ */
        readonly "SequenceId": string;
        /** Value that indicates an instantiation counter.
         *
         * __R5004: If InstanceId is used, it SHALL be incremented by a positive value (>= 1) when the SequenceId has changed.__
         *
         * NOTE—This occurs each time the POC MEDICAL DEVICE has gone down, lost state, and came back up again.
         *
         * __R5005: InstanceId SHOULD NOT be incremented otherwise than defined in R5004.__
         *
         * NOTE 1—Means to set this value include, but are not limited to:
         *
         * - A counter that is incremented on each cold boot
         * - The boot time of the POC MEDICAL DEVICE, expressed as seconds elapsed since midnight January 1, 1970
         *
         * NOTE 2—The MDIB version's instance id is different to the pm:InstanceIdentifier data type. */
        readonly "InstanceId"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** List of report containers associated to one MDS. */
        readonly "ReportPart": readonly (SdcMsgAbstractComponentReportReportPart)[];
    };
}
export interface SdcMsgAbstractComponentReportReportPart {
    readonly type: "msg:AbstractComponentReport_ReportPart";
    readonly attributes: {};
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Reference to the MDS that has triggered the sending of the report part. An event sink MAY use this HANDLE reference for filtering.
         *
         * - If the MDIB includes a single MDS only, SourceMds is OPTIONAL.
         * - If the MDIB includes multiple MDSs, SourceMds is REQUIRED. */
        readonly "SourceMds"?: SdcPmHandleRef;
        /** List of changed pm:AbstractComponentState instances. */
        readonly "ComponentState": readonly (SdcPmAbstractDeviceComponentState | SdcPmAbstractComplexDeviceComponentState | SdcPmMdsState | SdcPmVmdState | SdcPmChannelState | SdcPmScoState | SdcPmClockState | SdcPmBatteryState | SdcPmSystemContextState)[];
    };
}
export interface SdcMsgEpisodicComponentReport {
    readonly type: "msg:EpisodicComponentReport";
    readonly attributes: {
        /** The unique change version number of the MDIB. The implied value of the initial version SHALL be "0". */
        readonly "MdibVersion"?: SdcPmVersionCounter;
        /** SequenceId identifies a sequence within the context of ./@InstanceId.
         *
         * __R5029: SequenceId SHALL be compared per RFC 3986 Section 6.2.1 Simple String Comparison [RFC3986].__ */
        readonly "SequenceId": string;
        /** Value that indicates an instantiation counter.
         *
         * __R5004: If InstanceId is used, it SHALL be incremented by a positive value (>= 1) when the SequenceId has changed.__
         *
         * NOTE—This occurs each time the POC MEDICAL DEVICE has gone down, lost state, and came back up again.
         *
         * __R5005: InstanceId SHOULD NOT be incremented otherwise than defined in R5004.__
         *
         * NOTE 1—Means to set this value include, but are not limited to:
         *
         * - A counter that is incremented on each cold boot
         * - The boot time of the POC MEDICAL DEVICE, expressed as seconds elapsed since midnight January 1, 1970
         *
         * NOTE 2—The MDIB version's instance id is different to the pm:InstanceIdentifier data type. */
        readonly "InstanceId"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** List of report containers associated to one MDS. */
        readonly "ReportPart": readonly (SdcMsgAbstractComponentReportReportPart)[];
    };
}
export interface SdcMsgPeriodicComponentReport {
    readonly type: "msg:PeriodicComponentReport";
    readonly attributes: {
        /** The unique change version number of the MDIB. The implied value of the initial version SHALL be "0". */
        readonly "MdibVersion"?: SdcPmVersionCounter;
        /** SequenceId identifies a sequence within the context of ./@InstanceId.
         *
         * __R5029: SequenceId SHALL be compared per RFC 3986 Section 6.2.1 Simple String Comparison [RFC3986].__ */
        readonly "SequenceId": string;
        /** Value that indicates an instantiation counter.
         *
         * __R5004: If InstanceId is used, it SHALL be incremented by a positive value (>= 1) when the SequenceId has changed.__
         *
         * NOTE—This occurs each time the POC MEDICAL DEVICE has gone down, lost state, and came back up again.
         *
         * __R5005: InstanceId SHOULD NOT be incremented otherwise than defined in R5004.__
         *
         * NOTE 1—Means to set this value include, but are not limited to:
         *
         * - A counter that is incremented on each cold boot
         * - The boot time of the POC MEDICAL DEVICE, expressed as seconds elapsed since midnight January 1, 1970
         *
         * NOTE 2—The MDIB version's instance id is different to the pm:InstanceIdentifier data type. */
        readonly "InstanceId"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** List of report containers associated to one MDS. */
        readonly "ReportPart": readonly (SdcMsgAbstractComponentReportReportPart)[];
    };
}
/** AbstractAlertReport is a change report that contains updated pm:AbstractAlertState instances. */
export interface SdcMsgAbstractAlertReport {
    readonly type: "msg:AbstractAlertReport";
    readonly attributes: {
        /** The unique change version number of the MDIB. The implied value of the initial version SHALL be "0". */
        readonly "MdibVersion"?: SdcPmVersionCounter;
        /** SequenceId identifies a sequence within the context of ./@InstanceId.
         *
         * __R5029: SequenceId SHALL be compared per RFC 3986 Section 6.2.1 Simple String Comparison [RFC3986].__ */
        readonly "SequenceId": string;
        /** Value that indicates an instantiation counter.
         *
         * __R5004: If InstanceId is used, it SHALL be incremented by a positive value (>= 1) when the SequenceId has changed.__
         *
         * NOTE—This occurs each time the POC MEDICAL DEVICE has gone down, lost state, and came back up again.
         *
         * __R5005: InstanceId SHOULD NOT be incremented otherwise than defined in R5004.__
         *
         * NOTE 1—Means to set this value include, but are not limited to:
         *
         * - A counter that is incremented on each cold boot
         * - The boot time of the POC MEDICAL DEVICE, expressed as seconds elapsed since midnight January 1, 1970
         *
         * NOTE 2—The MDIB version's instance id is different to the pm:InstanceIdentifier data type. */
        readonly "InstanceId"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** List of report containers associated to one MDS. */
        readonly "ReportPart": readonly (SdcMsgAbstractAlertReportReportPart)[];
    };
}
export interface SdcMsgAbstractAlertReportReportPart {
    readonly type: "msg:AbstractAlertReport_ReportPart";
    readonly attributes: {};
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Reference to the MDS that has triggered the sending of the report part. An event sink MAY use this HANDLE reference for filtering.
         *
         * - If the MDIB includes a single MDS only, SourceMds is OPTIONAL.
         * - If the MDIB includes multiple MDSs, SourceMds is REQUIRED. */
        readonly "SourceMds"?: SdcPmHandleRef;
        /** List of changed pm:AbstractAlertState instances. */
        readonly "AlertState": readonly (SdcPmAbstractAlertState | SdcPmAlertSystemState | SdcPmAlertConditionState | SdcPmLimitAlertConditionState | SdcPmAlertSignalState)[];
    };
}
export interface SdcMsgEpisodicAlertReport {
    readonly type: "msg:EpisodicAlertReport";
    readonly attributes: {
        /** The unique change version number of the MDIB. The implied value of the initial version SHALL be "0". */
        readonly "MdibVersion"?: SdcPmVersionCounter;
        /** SequenceId identifies a sequence within the context of ./@InstanceId.
         *
         * __R5029: SequenceId SHALL be compared per RFC 3986 Section 6.2.1 Simple String Comparison [RFC3986].__ */
        readonly "SequenceId": string;
        /** Value that indicates an instantiation counter.
         *
         * __R5004: If InstanceId is used, it SHALL be incremented by a positive value (>= 1) when the SequenceId has changed.__
         *
         * NOTE—This occurs each time the POC MEDICAL DEVICE has gone down, lost state, and came back up again.
         *
         * __R5005: InstanceId SHOULD NOT be incremented otherwise than defined in R5004.__
         *
         * NOTE 1—Means to set this value include, but are not limited to:
         *
         * - A counter that is incremented on each cold boot
         * - The boot time of the POC MEDICAL DEVICE, expressed as seconds elapsed since midnight January 1, 1970
         *
         * NOTE 2—The MDIB version's instance id is different to the pm:InstanceIdentifier data type. */
        readonly "InstanceId"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** List of report containers associated to one MDS. */
        readonly "ReportPart": readonly (SdcMsgAbstractAlertReportReportPart)[];
    };
}
export interface SdcMsgPeriodicAlertReport {
    readonly type: "msg:PeriodicAlertReport";
    readonly attributes: {
        /** The unique change version number of the MDIB. The implied value of the initial version SHALL be "0". */
        readonly "MdibVersion"?: SdcPmVersionCounter;
        /** SequenceId identifies a sequence within the context of ./@InstanceId.
         *
         * __R5029: SequenceId SHALL be compared per RFC 3986 Section 6.2.1 Simple String Comparison [RFC3986].__ */
        readonly "SequenceId": string;
        /** Value that indicates an instantiation counter.
         *
         * __R5004: If InstanceId is used, it SHALL be incremented by a positive value (>= 1) when the SequenceId has changed.__
         *
         * NOTE—This occurs each time the POC MEDICAL DEVICE has gone down, lost state, and came back up again.
         *
         * __R5005: InstanceId SHOULD NOT be incremented otherwise than defined in R5004.__
         *
         * NOTE 1—Means to set this value include, but are not limited to:
         *
         * - A counter that is incremented on each cold boot
         * - The boot time of the POC MEDICAL DEVICE, expressed as seconds elapsed since midnight January 1, 1970
         *
         * NOTE 2—The MDIB version's instance id is different to the pm:InstanceIdentifier data type. */
        readonly "InstanceId"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** List of report containers associated to one MDS. */
        readonly "ReportPart": readonly (SdcMsgAbstractAlertReportReportPart)[];
    };
}
/** AbstractOperationalStateReport is a change report that contains updated pm:AbstractOperationState instances. */
export interface SdcMsgAbstractOperationalStateReport {
    readonly type: "msg:AbstractOperationalStateReport";
    readonly attributes: {
        /** The unique change version number of the MDIB. The implied value of the initial version SHALL be "0". */
        readonly "MdibVersion"?: SdcPmVersionCounter;
        /** SequenceId identifies a sequence within the context of ./@InstanceId.
         *
         * __R5029: SequenceId SHALL be compared per RFC 3986 Section 6.2.1 Simple String Comparison [RFC3986].__ */
        readonly "SequenceId": string;
        /** Value that indicates an instantiation counter.
         *
         * __R5004: If InstanceId is used, it SHALL be incremented by a positive value (>= 1) when the SequenceId has changed.__
         *
         * NOTE—This occurs each time the POC MEDICAL DEVICE has gone down, lost state, and came back up again.
         *
         * __R5005: InstanceId SHOULD NOT be incremented otherwise than defined in R5004.__
         *
         * NOTE 1—Means to set this value include, but are not limited to:
         *
         * - A counter that is incremented on each cold boot
         * - The boot time of the POC MEDICAL DEVICE, expressed as seconds elapsed since midnight January 1, 1970
         *
         * NOTE 2—The MDIB version's instance id is different to the pm:InstanceIdentifier data type. */
        readonly "InstanceId"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** List of report containers associated to one MDS. */
        readonly "ReportPart": readonly (SdcMsgAbstractOperationalStateReportReportPart)[];
    };
}
export interface SdcMsgAbstractOperationalStateReportReportPart {
    readonly type: "msg:AbstractOperationalStateReport_ReportPart";
    readonly attributes: {};
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Reference to the MDS that has triggered the sending of the report part. An event sink MAY use this HANDLE reference for filtering.
         *
         * - If the MDIB includes a single MDS only, SourceMds is OPTIONAL.
         * - If the MDIB includes multiple MDSs, SourceMds is REQUIRED. */
        readonly "SourceMds"?: SdcPmHandleRef;
        /** List of changed pm:AbstractOperationState instances. */
        readonly "OperationState": readonly (SdcPmAbstractOperationState | SdcPmSetValueOperationState | SdcPmSetStringOperationState | SdcPmActivateOperationState | SdcPmSetContextStateOperationState | SdcPmSetMetricStateOperationState | SdcPmSetComponentStateOperationState | SdcPmSetAlertStateOperationState)[];
    };
}
export interface SdcMsgEpisodicOperationalStateReport {
    readonly type: "msg:EpisodicOperationalStateReport";
    readonly attributes: {
        /** The unique change version number of the MDIB. The implied value of the initial version SHALL be "0". */
        readonly "MdibVersion"?: SdcPmVersionCounter;
        /** SequenceId identifies a sequence within the context of ./@InstanceId.
         *
         * __R5029: SequenceId SHALL be compared per RFC 3986 Section 6.2.1 Simple String Comparison [RFC3986].__ */
        readonly "SequenceId": string;
        /** Value that indicates an instantiation counter.
         *
         * __R5004: If InstanceId is used, it SHALL be incremented by a positive value (>= 1) when the SequenceId has changed.__
         *
         * NOTE—This occurs each time the POC MEDICAL DEVICE has gone down, lost state, and came back up again.
         *
         * __R5005: InstanceId SHOULD NOT be incremented otherwise than defined in R5004.__
         *
         * NOTE 1—Means to set this value include, but are not limited to:
         *
         * - A counter that is incremented on each cold boot
         * - The boot time of the POC MEDICAL DEVICE, expressed as seconds elapsed since midnight January 1, 1970
         *
         * NOTE 2—The MDIB version's instance id is different to the pm:InstanceIdentifier data type. */
        readonly "InstanceId"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** List of report containers associated to one MDS. */
        readonly "ReportPart": readonly (SdcMsgAbstractOperationalStateReportReportPart)[];
    };
}
export interface SdcMsgPeriodicOperationalStateReport {
    readonly type: "msg:PeriodicOperationalStateReport";
    readonly attributes: {
        /** The unique change version number of the MDIB. The implied value of the initial version SHALL be "0". */
        readonly "MdibVersion"?: SdcPmVersionCounter;
        /** SequenceId identifies a sequence within the context of ./@InstanceId.
         *
         * __R5029: SequenceId SHALL be compared per RFC 3986 Section 6.2.1 Simple String Comparison [RFC3986].__ */
        readonly "SequenceId": string;
        /** Value that indicates an instantiation counter.
         *
         * __R5004: If InstanceId is used, it SHALL be incremented by a positive value (>= 1) when the SequenceId has changed.__
         *
         * NOTE—This occurs each time the POC MEDICAL DEVICE has gone down, lost state, and came back up again.
         *
         * __R5005: InstanceId SHOULD NOT be incremented otherwise than defined in R5004.__
         *
         * NOTE 1—Means to set this value include, but are not limited to:
         *
         * - A counter that is incremented on each cold boot
         * - The boot time of the POC MEDICAL DEVICE, expressed as seconds elapsed since midnight January 1, 1970
         *
         * NOTE 2—The MDIB version's instance id is different to the pm:InstanceIdentifier data type. */
        readonly "InstanceId"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** List of report containers associated to one MDS. */
        readonly "ReportPart": readonly (SdcMsgAbstractOperationalStateReportReportPart)[];
    };
}
export interface SdcMsgSystemErrorReport {
    readonly type: "msg:SystemErrorReport";
    readonly attributes: {
        /** The unique change version number of the MDIB. The implied value of the initial version SHALL be "0". */
        readonly "MdibVersion"?: SdcPmVersionCounter;
        /** SequenceId identifies a sequence within the context of ./@InstanceId.
         *
         * __R5029: SequenceId SHALL be compared per RFC 3986 Section 6.2.1 Simple String Comparison [RFC3986].__ */
        readonly "SequenceId": string;
        /** Value that indicates an instantiation counter.
         *
         * __R5004: If InstanceId is used, it SHALL be incremented by a positive value (>= 1) when the SequenceId has changed.__
         *
         * NOTE—This occurs each time the POC MEDICAL DEVICE has gone down, lost state, and came back up again.
         *
         * __R5005: InstanceId SHOULD NOT be incremented otherwise than defined in R5004.__
         *
         * NOTE 1—Means to set this value include, but are not limited to:
         *
         * - A counter that is incremented on each cold boot
         * - The boot time of the POC MEDICAL DEVICE, expressed as seconds elapsed since midnight January 1, 1970
         *
         * NOTE 2—The MDIB version's instance id is different to the pm:InstanceIdentifier data type. */
        readonly "InstanceId"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** List of report containers associated to one MDS. Every report part contains an error code plus an OPTIONAL, human-readable description. */
        readonly "ReportPart": readonly (SdcMsgSystemErrorReportReportPart)[];
    };
}
export interface SdcMsgSystemErrorReportReportPart {
    readonly type: "msg:SystemErrorReport_ReportPart";
    readonly attributes: {};
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Reference to the MDS that has triggered the sending of the report part. An event sink MAY use this HANDLE reference for filtering.
         *
         * - If the MDIB includes a single MDS only, SourceMds is OPTIONAL.
         * - If the MDIB includes multiple MDSs, SourceMds is REQUIRED. */
        readonly "SourceMds"?: SdcPmHandleRef;
        /** CODED VALUE of the error. */
        readonly "ErrorCode": SdcPmCodedValue;
        /** Additional textual information. ErrorInfo SHALL NOT make use of the pm:LocalizedTextType/@Ref ATTRIBUTE. */
        readonly "ErrorInfo"?: SdcPmLocalizedText;
    };
}
/** DescriptionModificationType designates the modification mode when a msg:DescriptionModificationReport is sent. */
export type SdcMsgDescriptionModificationType = "Crt" | "Upt" | "Del";
export interface SdcMsgDescriptionModificationReport {
    readonly type: "msg:DescriptionModificationReport";
    readonly attributes: {
        /** The unique change version number of the MDIB. The implied value of the initial version SHALL be "0". */
        readonly "MdibVersion"?: SdcPmVersionCounter;
        /** SequenceId identifies a sequence within the context of ./@InstanceId.
         *
         * __R5029: SequenceId SHALL be compared per RFC 3986 Section 6.2.1 Simple String Comparison [RFC3986].__ */
        readonly "SequenceId": string;
        /** Value that indicates an instantiation counter.
         *
         * __R5004: If InstanceId is used, it SHALL be incremented by a positive value (>= 1) when the SequenceId has changed.__
         *
         * NOTE—This occurs each time the POC MEDICAL DEVICE has gone down, lost state, and came back up again.
         *
         * __R5005: InstanceId SHOULD NOT be incremented otherwise than defined in R5004.__
         *
         * NOTE 1—Means to set this value include, but are not limited to:
         *
         * - A counter that is incremented on each cold boot
         * - The boot time of the POC MEDICAL DEVICE, expressed as seconds elapsed since midnight January 1, 1970
         *
         * NOTE 2—The MDIB version's instance id is different to the pm:InstanceIdentifier data type. */
        readonly "InstanceId"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        readonly "ReportPart": readonly (SdcMsgDescriptionModificationReportReportPart)[];
    };
}
/** List of report containers associated to one MDS. */
export interface SdcMsgDescriptionModificationReportReportPart {
    readonly type: "msg:DescriptionModificationReport_ReportPart";
    readonly attributes: {
        /** The HANDLE reference of the parent descriptor. The HANDLE reference SHALL be empty if an pm:MdsDescriptor is inserted, updated or deleted. */
        readonly "ParentDescriptor"?: SdcPmHandleRef;
        /** Determines if the descriptor stored in ./msg:Descriptor has been inserted into, updated from or deleted from the MDIB. The implied value SHALL be "Upt". */
        readonly "ModificationType"?: SdcMsgDescriptionModificationType;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** Reference to the MDS that has triggered the sending of the report part. An event sink MAY use this HANDLE reference for filtering.
         *
         * - If the MDIB includes a single MDS only, SourceMds is OPTIONAL.
         * - If the MDIB includes multiple MDSs, SourceMds is REQUIRED. */
        readonly "SourceMds"?: SdcPmHandleRef;
        /** Descriptor that was inserted into, updated from or deleted from the MDIB. The mode is stored in the ./@ModificationType ATTRIBUTE.
         *
         * __R5024: Descriptors in this list SHALL not include nested descriptors.__
         *
         * NOTE—If nested descriptors are also modified, then they can be included as children of the report part.
         *
         * __R5025: Updated descriptors SHALL be ordered in the way that parent descriptors appear before child descriptors.__
         *
         * __R5046: If a parent descriptor is deleted, then all child descriptors of that parent SHALL communicated as deleted in advance.__ */
        readonly "Descriptor": readonly (SdcPmAbstractDescriptor | SdcPmAbstractDeviceComponentDescriptor | SdcPmAbstractComplexDeviceComponentDescriptor | SdcPmMdsDescriptor | SdcPmVmdDescriptor | SdcPmChannelDescriptor | SdcPmAbstractAlertDescriptor | SdcPmAlertSystemDescriptor | SdcPmAlertConditionDescriptor | SdcPmLimitAlertConditionDescriptor | SdcPmAlertSignalDescriptor | SdcPmAbstractMetricDescriptor | SdcPmNumericMetricDescriptor | SdcPmStringMetricDescriptor | SdcPmEnumStringMetricDescriptor | SdcPmRealTimeSampleArrayMetricDescriptor | SdcPmDistributionSampleArrayMetricDescriptor | SdcPmScoDescriptor | SdcPmAbstractOperationDescriptor | SdcPmAbstractSetStateOperationDescriptor | SdcPmSetValueOperationDescriptor | SdcPmSetStringOperationDescriptor | SdcPmActivateOperationDescriptor | SdcPmSetContextStateOperationDescriptor | SdcPmSetMetricStateOperationDescriptor | SdcPmSetComponentStateOperationDescriptor | SdcPmSetAlertStateOperationDescriptor | SdcPmClockDescriptor | SdcPmBatteryDescriptor | SdcPmSystemContextDescriptor | SdcPmAbstractContextDescriptor | SdcPmPatientContextDescriptor | SdcPmLocationContextDescriptor | SdcPmWorkflowContextDescriptor | SdcPmOperatorContextDescriptor | SdcPmMeansContextDescriptor | SdcPmEnsembleContextDescriptor)[];
        /** The descriptor's corresponding state(s).
         *
         * __R5051: If ./@ModificationType is "Crt", then the descriptor version referenced by State SHALL match the descriptor given in ./Descriptor.__
         *
         * __R5052: If ./@ModificationType is "Upt", then the descriptor version referenced by State SHALL match the descriptor given in ./Descriptor.__
         *
         * __R5053: If ./@ModificationType is "Del", then State SHALL be omitted from the MESSAGE.__ */
        readonly "State": readonly (SdcPmAbstractState | SdcPmAbstractMultiState | SdcPmAbstractDeviceComponentState | SdcPmAbstractComplexDeviceComponentState | SdcPmMdsState | SdcPmVmdState | SdcPmChannelState | SdcPmAbstractAlertState | SdcPmAlertSystemState | SdcPmAlertConditionState | SdcPmLimitAlertConditionState | SdcPmAlertSignalState | SdcPmAbstractMetricState | SdcPmNumericMetricState | SdcPmStringMetricState | SdcPmEnumStringMetricState | SdcPmRealTimeSampleArrayMetricState | SdcPmDistributionSampleArrayMetricState | SdcPmScoState | SdcPmAbstractOperationState | SdcPmSetValueOperationState | SdcPmSetStringOperationState | SdcPmActivateOperationState | SdcPmSetContextStateOperationState | SdcPmSetMetricStateOperationState | SdcPmSetComponentStateOperationState | SdcPmSetAlertStateOperationState | SdcPmClockState | SdcPmBatteryState | SdcPmSystemContextState | SdcPmAbstractContextState | SdcPmPatientContextState | SdcPmLocationContextState | SdcPmWorkflowContextState | SdcPmOperatorContextState | SdcPmMeansContextState | SdcPmEnsembleContextState)[];
    };
}
export interface SdcMsgWaveformStream {
    readonly type: "msg:WaveformStream";
    readonly attributes: {
        /** The unique change version number of the MDIB. The implied value of the initial version SHALL be "0". */
        readonly "MdibVersion"?: SdcPmVersionCounter;
        /** SequenceId identifies a sequence within the context of ./@InstanceId.
         *
         * __R5029: SequenceId SHALL be compared per RFC 3986 Section 6.2.1 Simple String Comparison [RFC3986].__ */
        readonly "SequenceId": string;
        /** Value that indicates an instantiation counter.
         *
         * __R5004: If InstanceId is used, it SHALL be incremented by a positive value (>= 1) when the SequenceId has changed.__
         *
         * NOTE—This occurs each time the POC MEDICAL DEVICE has gone down, lost state, and came back up again.
         *
         * __R5005: InstanceId SHOULD NOT be incremented otherwise than defined in R5004.__
         *
         * NOTE 1—Means to set this value include, but are not limited to:
         *
         * - A counter that is incremented on each cold boot
         * - The boot time of the POC MEDICAL DEVICE, expressed as seconds elapsed since midnight January 1, 1970
         *
         * NOTE 2—The MDIB version's instance id is different to the pm:InstanceIdentifier data type. */
        readonly "InstanceId"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        /** State represents a list of sample arrays of a waveform. */
        readonly "State": readonly (SdcPmRealTimeSampleArrayMetricState)[];
    };
}
export interface SdcMsgObservedValueStream {
    readonly type: "msg:ObservedValueStream";
    readonly attributes: {
        /** The unique change version number of the MDIB. The implied value of the initial version SHALL be "0". */
        readonly "MdibVersion"?: SdcPmVersionCounter;
        /** SequenceId identifies a sequence within the context of ./@InstanceId.
         *
         * __R5029: SequenceId SHALL be compared per RFC 3986 Section 6.2.1 Simple String Comparison [RFC3986].__ */
        readonly "SequenceId": string;
        /** Value that indicates an instantiation counter.
         *
         * __R5004: If InstanceId is used, it SHALL be incremented by a positive value (>= 1) when the SequenceId has changed.__
         *
         * NOTE—This occurs each time the POC MEDICAL DEVICE has gone down, lost state, and came back up again.
         *
         * __R5005: InstanceId SHOULD NOT be incremented otherwise than defined in R5004.__
         *
         * NOTE 1—Means to set this value include, but are not limited to:
         *
         * - A counter that is incremented on each cold boot
         * - The boot time of the POC MEDICAL DEVICE, expressed as seconds elapsed since midnight January 1, 1970
         *
         * NOTE 2—The MDIB version's instance id is different to the pm:InstanceIdentifier data type. */
        readonly "InstanceId"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
        readonly "Value": readonly (SdcMsgObservedValueStreamValue)[];
    };
}
/** A stream ELEMENT that contains observed values of a stream-able state. */
export interface SdcMsgObservedValueStreamValue {
    readonly type: "msg:ObservedValueStream_Value";
    readonly attributes: {
        /** Handle reference to the descriptor the observed values belong to. */
        readonly "Metric": SdcPmHandleRef;
        /** Version number of the state. The implied value SHALL be "0". */
        readonly "StateVersion"?: SdcPmVersionCounter;
    };
    readonly elements: {
        readonly "Value"?: SdcPmSampleArrayValue;
    };
}
/** The method on how it is retrieve the information about a state. */
export type SdcMsgRetrievabilityMethod = "Get" | "Per" | "Ep" | "Strm";
/** Retrievability provides information on how it is possible to access a state. */
export interface SdcMsgRetrievabilityInfo {
    readonly type: "msg:RetrievabilityInfo";
    readonly attributes: {
        /** The method on how to retrieve a state. */
        readonly "Method": SdcMsgRetrievabilityMethod;
        /** The periodicity in which updates can be expected to be communicated as a periodic event. The implied value SHALL be "PT1S". */
        readonly "UpdatePeriod"?: string;
    };
    readonly elements: {
        readonly "Extension"?: SdcExtExtensionType;
    };
}
export interface SdcMsgRetrievability {
    readonly type: "msg:Retrievability";
    readonly attributes: {};
    readonly elements: {
        /** Retrievability information set. */
        readonly "By": readonly (SdcMsgRetrievabilityInfo)[];
    };
}
export interface SdcExtExtensionType {
    readonly type: "ext:ExtensionType";
    readonly attributes: {};
    readonly elements: {};
    /** Opaque foreign extensions. MustUnderstand remains explicit. */ readonly extensions: readonly XmlNode[];
}
export declare const sdcStateTypes: readonly ["pm:AbstractState", "pm:AbstractMultiState", "pm:AbstractDeviceComponentState", "pm:AbstractComplexDeviceComponentState", "pm:MdsState", "pm:VmdState", "pm:ChannelState", "pm:AbstractAlertState", "pm:AlertSystemState", "pm:AlertConditionState", "pm:LimitAlertConditionState", "pm:AlertSignalState", "pm:AbstractMetricState", "pm:NumericMetricState", "pm:StringMetricState", "pm:EnumStringMetricState", "pm:RealTimeSampleArrayMetricState", "pm:DistributionSampleArrayMetricState", "pm:ScoState", "pm:AbstractOperationState", "pm:SetValueOperationState", "pm:SetStringOperationState", "pm:ActivateOperationState", "pm:SetContextStateOperationState", "pm:SetMetricStateOperationState", "pm:SetComponentStateOperationState", "pm:SetAlertStateOperationState", "pm:ClockState", "pm:BatteryState", "pm:SystemContextState", "pm:AbstractContextState", "pm:PatientContextState", "pm:LocationContextState", "pm:WorkflowContextState", "pm:OperatorContextState", "pm:MeansContextState", "pm:EnsembleContextState"];
export interface SdcTypeMap {
    readonly "pm:Mdib": SdcPmMdib;
    readonly "pm:MdDescription": SdcPmMdDescription;
    readonly "pm:MdState": SdcPmMdState;
    readonly "pm:MeasurementValidity": SdcPmMeasurementValidity;
    readonly "pm:Timestamp": SdcPmTimestamp;
    readonly "pm:VersionCounter": SdcPmVersionCounter;
    readonly "pm:ReferencedVersion": SdcPmReferencedVersion;
    readonly "pm:CodeIdentifier": SdcPmCodeIdentifier;
    readonly "pm:SymbolicCodeName": SdcPmSymbolicCodeName;
    readonly "pm:LocalizedTextRef": SdcPmLocalizedTextRef;
    readonly "pm:LocalizedTextContent": SdcPmLocalizedTextContent;
    readonly "pm:LocalizedTextWidth": SdcPmLocalizedTextWidth;
    readonly "pm:LocalizedText": SdcPmLocalizedText;
    readonly "pm:CodedValue": SdcPmCodedValue;
    readonly "pm:CodedValue_Translation": SdcPmCodedValueTranslation;
    readonly "pm:InstanceIdentifier": SdcPmInstanceIdentifier;
    readonly "pm:InstanceIdentifier_Root": SdcPmInstanceIdentifierRoot;
    readonly "pm:InstanceIdentifier_Extension": SdcPmInstanceIdentifierExtension;
    readonly "pm:Range": SdcPmRange;
    readonly "pm:Measurement": SdcPmMeasurement;
    readonly "pm:SafetyClassification": SdcPmSafetyClassification;
    readonly "pm:ComponentActivation": SdcPmComponentActivation;
    readonly "pm:ApprovedJurisdictions": SdcPmApprovedJurisdictions;
    readonly "pm:OperatingJurisdiction": SdcPmOperatingJurisdiction;
    readonly "pm:Handle": SdcPmHandle;
    readonly "pm:HandleRef": SdcPmHandleRef;
    readonly "pm:PhysicalConnectorInfo": SdcPmPhysicalConnectorInfo;
    readonly "pm:AbstractDescriptor": SdcPmAbstractDescriptor;
    readonly "pm:AbstractState": SdcPmAbstractState;
    readonly "pm:AbstractMultiState": SdcPmAbstractMultiState;
    readonly "pm:AbstractDeviceComponentDescriptor": SdcPmAbstractDeviceComponentDescriptor;
    readonly "pm:AbstractDeviceComponentDescriptor_ProductionSpecification": SdcPmAbstractDeviceComponentDescriptorProductionSpecification;
    readonly "pm:AbstractComplexDeviceComponentDescriptor": SdcPmAbstractComplexDeviceComponentDescriptor;
    readonly "pm:CalibrationState": SdcPmCalibrationState;
    readonly "pm:CalibrationType": SdcPmCalibrationType;
    readonly "pm:CalibrationInfo": SdcPmCalibrationInfo;
    readonly "pm:CalibrationInfo_CalibrationDocumentation": SdcPmCalibrationInfoCalibrationDocumentation;
    readonly "pm:CalibrationInfo_CalibrationDocumentation_CalibrationResult": SdcPmCalibrationInfoCalibrationDocumentationCalibrationResult;
    readonly "pm:AbstractDeviceComponentState": SdcPmAbstractDeviceComponentState;
    readonly "pm:AbstractComplexDeviceComponentState": SdcPmAbstractComplexDeviceComponentState;
    readonly "pm:MdsDescriptor": SdcPmMdsDescriptor;
    readonly "pm:MdsDescriptor_MetaData": SdcPmMdsDescriptorMetaData;
    readonly "pm:MdsDescriptor_MetaData_Udi": SdcPmMdsDescriptorMetaDataUdi;
    readonly "pm:MdsOperatingMode": SdcPmMdsOperatingMode;
    readonly "pm:MdsState": SdcPmMdsState;
    readonly "pm:VmdDescriptor": SdcPmVmdDescriptor;
    readonly "pm:VmdState": SdcPmVmdState;
    readonly "pm:ChannelDescriptor": SdcPmChannelDescriptor;
    readonly "pm:ChannelState": SdcPmChannelState;
    readonly "pm:AbstractAlertDescriptor": SdcPmAbstractAlertDescriptor;
    readonly "pm:AbstractAlertState": SdcPmAbstractAlertState;
    readonly "pm:AlertActivation": SdcPmAlertActivation;
    readonly "pm:SystemSignalActivation": SdcPmSystemSignalActivation;
    readonly "pm:AlertSystemDescriptor": SdcPmAlertSystemDescriptor;
    readonly "pm:AlertSystemState": SdcPmAlertSystemState;
    readonly "pm:CauseInfo": SdcPmCauseInfo;
    readonly "pm:RemedyInfo": SdcPmRemedyInfo;
    readonly "pm:AlertConditionKind": SdcPmAlertConditionKind;
    readonly "pm:AlertConditionPriority": SdcPmAlertConditionPriority;
    readonly "pm:AlertConditionDescriptor": SdcPmAlertConditionDescriptor;
    readonly "pm:AlertConditionDescriptor_CanEscalate": SdcPmAlertConditionDescriptorCanEscalate;
    readonly "pm:AlertConditionDescriptor_CanDeescalate": SdcPmAlertConditionDescriptorCanDeescalate;
    readonly "pm:AlertConditionReference": SdcPmAlertConditionReference;
    readonly "pm:AlertConditionState": SdcPmAlertConditionState;
    readonly "pm:LimitAlertConditionDescriptor": SdcPmLimitAlertConditionDescriptor;
    readonly "pm:AlertConditionMonitoredLimits": SdcPmAlertConditionMonitoredLimits;
    readonly "pm:LimitAlertConditionState": SdcPmLimitAlertConditionState;
    readonly "pm:AlertSignalManifestation": SdcPmAlertSignalManifestation;
    readonly "pm:AlertSignalDescriptor": SdcPmAlertSignalDescriptor;
    readonly "pm:AlertSignalPresence": SdcPmAlertSignalPresence;
    readonly "pm:AlertSignalPrimaryLocation": SdcPmAlertSignalPrimaryLocation;
    readonly "pm:AlertSignalState": SdcPmAlertSignalState;
    readonly "pm:QualityIndicator": SdcPmQualityIndicator;
    readonly "pm:GenerationMode": SdcPmGenerationMode;
    readonly "pm:AbstractMetricValue": SdcPmAbstractMetricValue;
    readonly "pm:AbstractMetricValue_MetricQuality": SdcPmAbstractMetricValueMetricQuality;
    readonly "pm:AbstractMetricValue_Annotation": SdcPmAbstractMetricValueAnnotation;
    readonly "pm:NumericMetricValue": SdcPmNumericMetricValue;
    readonly "pm:StringMetricValue": SdcPmStringMetricValue;
    readonly "pm:RealTimeValueType": SdcPmRealTimeValueType;
    readonly "pm:SampleArrayValue": SdcPmSampleArrayValue;
    readonly "pm:SampleArrayValue_ApplyAnnotation": SdcPmSampleArrayValueApplyAnnotation;
    readonly "pm:MetricCategory": SdcPmMetricCategory;
    readonly "pm:DerivationMethod": SdcPmDerivationMethod;
    readonly "pm:MetricAvailability": SdcPmMetricAvailability;
    readonly "pm:EntryRef": SdcPmEntryRef;
    readonly "pm:AbstractMetricDescriptor": SdcPmAbstractMetricDescriptor;
    readonly "pm:AbstractMetricDescriptor_Relation": SdcPmAbstractMetricDescriptorRelation;
    readonly "pm:AbstractMetricDescriptor_Relation_Kind": SdcPmAbstractMetricDescriptorRelationKind;
    readonly "pm:AbstractMetricState": SdcPmAbstractMetricState;
    readonly "pm:NumericMetricDescriptor": SdcPmNumericMetricDescriptor;
    readonly "pm:NumericMetricState": SdcPmNumericMetricState;
    readonly "pm:StringMetricDescriptor": SdcPmStringMetricDescriptor;
    readonly "pm:StringMetricState": SdcPmStringMetricState;
    readonly "pm:EnumStringMetricDescriptor": SdcPmEnumStringMetricDescriptor;
    readonly "pm:EnumStringMetricDescriptor_AllowedValue": SdcPmEnumStringMetricDescriptorAllowedValue;
    readonly "pm:EnumStringMetricState": SdcPmEnumStringMetricState;
    readonly "pm:RealTimeSampleArrayMetricDescriptor": SdcPmRealTimeSampleArrayMetricDescriptor;
    readonly "pm:RealTimeSampleArrayMetricState": SdcPmRealTimeSampleArrayMetricState;
    readonly "pm:DistributionSampleArrayMetricDescriptor": SdcPmDistributionSampleArrayMetricDescriptor;
    readonly "pm:DistributionSampleArrayMetricState": SdcPmDistributionSampleArrayMetricState;
    readonly "pm:OperationRef": SdcPmOperationRef;
    readonly "pm:ScoDescriptor": SdcPmScoDescriptor;
    readonly "pm:ScoState": SdcPmScoState;
    readonly "pm:ScoState_OperationGroup": SdcPmScoStateOperationGroup;
    readonly "pm:AbstractOperationDescriptor": SdcPmAbstractOperationDescriptor;
    readonly "pm:AbstractOperationDescriptor_AccessLevel": SdcPmAbstractOperationDescriptorAccessLevel;
    readonly "pm:AbstractSetStateOperationDescriptor": SdcPmAbstractSetStateOperationDescriptor;
    readonly "pm:OperatingMode": SdcPmOperatingMode;
    readonly "pm:AbstractOperationState": SdcPmAbstractOperationState;
    readonly "pm:SetValueOperationDescriptor": SdcPmSetValueOperationDescriptor;
    readonly "pm:SetValueOperationState": SdcPmSetValueOperationState;
    readonly "pm:SetStringOperationDescriptor": SdcPmSetStringOperationDescriptor;
    readonly "pm:SetStringOperationState": SdcPmSetStringOperationState;
    readonly "pm:SetStringOperationState_AllowedValues": SdcPmSetStringOperationStateAllowedValues;
    readonly "pm:ActivateOperationDescriptor": SdcPmActivateOperationDescriptor;
    readonly "pm:ActivateOperationDescriptor_Argument": SdcPmActivateOperationDescriptorArgument;
    readonly "pm:ActivateOperationState": SdcPmActivateOperationState;
    readonly "pm:SetContextStateOperationDescriptor": SdcPmSetContextStateOperationDescriptor;
    readonly "pm:SetContextStateOperationState": SdcPmSetContextStateOperationState;
    readonly "pm:SetMetricStateOperationDescriptor": SdcPmSetMetricStateOperationDescriptor;
    readonly "pm:SetMetricStateOperationState": SdcPmSetMetricStateOperationState;
    readonly "pm:SetComponentStateOperationDescriptor": SdcPmSetComponentStateOperationDescriptor;
    readonly "pm:SetComponentStateOperationState": SdcPmSetComponentStateOperationState;
    readonly "pm:SetAlertStateOperationDescriptor": SdcPmSetAlertStateOperationDescriptor;
    readonly "pm:SetAlertStateOperationState": SdcPmSetAlertStateOperationState;
    readonly "pm:TimeZone": SdcPmTimeZone;
    readonly "pm:ClockDescriptor": SdcPmClockDescriptor;
    readonly "pm:ClockState": SdcPmClockState;
    readonly "pm:BatteryDescriptor": SdcPmBatteryDescriptor;
    readonly "pm:BatteryState": SdcPmBatteryState;
    readonly "pm:BatteryState_ChargeStatus": SdcPmBatteryStateChargeStatus;
    readonly "pm:SystemContextDescriptor": SdcPmSystemContextDescriptor;
    readonly "pm:SystemContextState": SdcPmSystemContextState;
    readonly "pm:AbstractContextDescriptor": SdcPmAbstractContextDescriptor;
    readonly "pm:ContextAssociation": SdcPmContextAssociation;
    readonly "pm:AbstractContextState": SdcPmAbstractContextState;
    readonly "pm:BaseDemographics": SdcPmBaseDemographics;
    readonly "pm:PersonReference": SdcPmPersonReference;
    readonly "pm:LocationDetail": SdcPmLocationDetail;
    readonly "pm:PatientContextDescriptor": SdcPmPatientContextDescriptor;
    readonly "pm:Sex": SdcPmSex;
    readonly "pm:PatientType": SdcPmPatientType;
    readonly "pm:PatientDemographicsCoreData": SdcPmPatientDemographicsCoreData;
    readonly "pm:PatientDemographicsCoreData_DateOfBirth": SdcPmPatientDemographicsCoreDataDateOfBirth;
    readonly "pm:NeonatalPatientDemographicsCoreData": SdcPmNeonatalPatientDemographicsCoreData;
    readonly "pm:PatientContextState": SdcPmPatientContextState;
    readonly "pm:LocationContextDescriptor": SdcPmLocationContextDescriptor;
    readonly "pm:LocationContextState": SdcPmLocationContextState;
    readonly "pm:WorkflowContextDescriptor": SdcPmWorkflowContextDescriptor;
    readonly "pm:ClinicalInfo": SdcPmClinicalInfo;
    readonly "pm:ClinicalInfo_Criticality": SdcPmClinicalInfoCriticality;
    readonly "pm:ClinicalInfo_RelatedMeasurement": SdcPmClinicalInfoRelatedMeasurement;
    readonly "pm:ClinicalInfo_RelatedMeasurement_ReferenceRange": SdcPmClinicalInfoRelatedMeasurementReferenceRange;
    readonly "pm:ImagingProcedure": SdcPmImagingProcedure;
    readonly "pm:LocationReference": SdcPmLocationReference;
    readonly "pm:OrderDetail": SdcPmOrderDetail;
    readonly "pm:PersonParticipation": SdcPmPersonParticipation;
    readonly "pm:WorkflowContextState": SdcPmWorkflowContextState;
    readonly "pm:WorkflowContextState_WorkflowDetail": SdcPmWorkflowContextStateWorkflowDetail;
    readonly "pm:WorkflowContextState_WorkflowDetail_RequestedOrderDetail": SdcPmWorkflowContextStateWorkflowDetailRequestedOrderDetail;
    readonly "pm:WorkflowContextState_WorkflowDetail_PerformedOrderDetail": SdcPmWorkflowContextStateWorkflowDetailPerformedOrderDetail;
    readonly "pm:OperatorContextDescriptor": SdcPmOperatorContextDescriptor;
    readonly "pm:OperatorContextState": SdcPmOperatorContextState;
    readonly "pm:MeansContextDescriptor": SdcPmMeansContextDescriptor;
    readonly "pm:MeansContextState": SdcPmMeansContextState;
    readonly "pm:EnsembleContextDescriptor": SdcPmEnsembleContextDescriptor;
    readonly "pm:EnsembleContextState": SdcPmEnsembleContextState;
    readonly "pm:ContainmentTree": SdcPmContainmentTree;
    readonly "pm:ContainmentTreeEntry": SdcPmContainmentTreeEntry;
    readonly "msg:TransactionId": SdcMsgTransactionId;
    readonly "msg:InvocationState": SdcMsgInvocationState;
    readonly "msg:InvocationError": SdcMsgInvocationError;
    readonly "msg:InvocationInfo": SdcMsgInvocationInfo;
    readonly "msg:AbstractGet": SdcMsgAbstractGet;
    readonly "msg:AbstractGetResponse": SdcMsgAbstractGetResponse;
    readonly "msg:AbstractReportPart": SdcMsgAbstractReportPart;
    readonly "msg:AbstractReport": SdcMsgAbstractReport;
    readonly "msg:AbstractSet": SdcMsgAbstractSet;
    readonly "msg:AbstractSetResponse": SdcMsgAbstractSetResponse;
    readonly "msg:GetMdib": SdcMsgGetMdib;
    readonly "msg:GetMdibResponse": SdcMsgGetMdibResponse;
    readonly "msg:GetMdDescription": SdcMsgGetMdDescription;
    readonly "msg:GetMdDescriptionResponse": SdcMsgGetMdDescriptionResponse;
    readonly "msg:GetMdState": SdcMsgGetMdState;
    readonly "msg:GetMdStateResponse": SdcMsgGetMdStateResponse;
    readonly "msg:GetContextStates": SdcMsgGetContextStates;
    readonly "msg:GetContextStatesResponse": SdcMsgGetContextStatesResponse;
    readonly "msg:GetContextStatesByIdentification": SdcMsgGetContextStatesByIdentification;
    readonly "msg:GetContextStatesByIdentificationResponse": SdcMsgGetContextStatesByIdentificationResponse;
    readonly "msg:GetContextStatesByFilter": SdcMsgGetContextStatesByFilter;
    readonly "msg:GetContextStatesByFilterResponse": SdcMsgGetContextStatesByFilterResponse;
    readonly "msg:SetContextState": SdcMsgSetContextState;
    readonly "msg:SetContextStateResponse": SdcMsgSetContextStateResponse;
    readonly "msg:AbstractContextReport": SdcMsgAbstractContextReport;
    readonly "msg:AbstractContextReport_ReportPart": SdcMsgAbstractContextReportReportPart;
    readonly "msg:PeriodicContextReport": SdcMsgPeriodicContextReport;
    readonly "msg:EpisodicContextReport": SdcMsgEpisodicContextReport;
    readonly "msg:GetLocalizedText": SdcMsgGetLocalizedText;
    readonly "msg:GetLocalizedTextResponse": SdcMsgGetLocalizedTextResponse;
    readonly "msg:GetSupportedLanguages": SdcMsgGetSupportedLanguages;
    readonly "msg:GetSupportedLanguagesResponse": SdcMsgGetSupportedLanguagesResponse;
    readonly "msg:VersionFrame": SdcMsgVersionFrame;
    readonly "msg:TimeFrame": SdcMsgTimeFrame;
    readonly "msg:GetDescriptorsFromArchive": SdcMsgGetDescriptorsFromArchive;
    readonly "msg:GetDescriptorsFromArchiveResponse": SdcMsgGetDescriptorsFromArchiveResponse;
    readonly "msg:GetStatesFromArchive": SdcMsgGetStatesFromArchive;
    readonly "msg:GetStatesFromArchiveResponse": SdcMsgGetStatesFromArchiveResponse;
    readonly "msg:SetValue": SdcMsgSetValue;
    readonly "msg:SetValueResponse": SdcMsgSetValueResponse;
    readonly "msg:SetString": SdcMsgSetString;
    readonly "msg:SetStringResponse": SdcMsgSetStringResponse;
    readonly "msg:Activate": SdcMsgActivate;
    readonly "msg:Activate_Argument": SdcMsgActivateArgument;
    readonly "msg:ActivateResponse": SdcMsgActivateResponse;
    readonly "msg:SetAlertState": SdcMsgSetAlertState;
    readonly "msg:SetAlertStateResponse": SdcMsgSetAlertStateResponse;
    readonly "msg:SetComponentState": SdcMsgSetComponentState;
    readonly "msg:SetComponentStateResponse": SdcMsgSetComponentStateResponse;
    readonly "msg:SetMetricState": SdcMsgSetMetricState;
    readonly "msg:SetMetricStateResponse": SdcMsgSetMetricStateResponse;
    readonly "msg:OperationInvokedReport": SdcMsgOperationInvokedReport;
    readonly "msg:OperationInvokedReport_ReportPart": SdcMsgOperationInvokedReportReportPart;
    readonly "msg:GetContainmentTree": SdcMsgGetContainmentTree;
    readonly "msg:GetContainmentTreeResponse": SdcMsgGetContainmentTreeResponse;
    readonly "msg:GetDescriptor": SdcMsgGetDescriptor;
    readonly "msg:GetDescriptorResponse": SdcMsgGetDescriptorResponse;
    readonly "msg:AbstractMetricReport": SdcMsgAbstractMetricReport;
    readonly "msg:AbstractMetricReport_ReportPart": SdcMsgAbstractMetricReportReportPart;
    readonly "msg:EpisodicMetricReport": SdcMsgEpisodicMetricReport;
    readonly "msg:PeriodicMetricReport": SdcMsgPeriodicMetricReport;
    readonly "msg:AbstractComponentReport": SdcMsgAbstractComponentReport;
    readonly "msg:AbstractComponentReport_ReportPart": SdcMsgAbstractComponentReportReportPart;
    readonly "msg:EpisodicComponentReport": SdcMsgEpisodicComponentReport;
    readonly "msg:PeriodicComponentReport": SdcMsgPeriodicComponentReport;
    readonly "msg:AbstractAlertReport": SdcMsgAbstractAlertReport;
    readonly "msg:AbstractAlertReport_ReportPart": SdcMsgAbstractAlertReportReportPart;
    readonly "msg:EpisodicAlertReport": SdcMsgEpisodicAlertReport;
    readonly "msg:PeriodicAlertReport": SdcMsgPeriodicAlertReport;
    readonly "msg:AbstractOperationalStateReport": SdcMsgAbstractOperationalStateReport;
    readonly "msg:AbstractOperationalStateReport_ReportPart": SdcMsgAbstractOperationalStateReportReportPart;
    readonly "msg:EpisodicOperationalStateReport": SdcMsgEpisodicOperationalStateReport;
    readonly "msg:PeriodicOperationalStateReport": SdcMsgPeriodicOperationalStateReport;
    readonly "msg:SystemErrorReport": SdcMsgSystemErrorReport;
    readonly "msg:SystemErrorReport_ReportPart": SdcMsgSystemErrorReportReportPart;
    readonly "msg:DescriptionModificationType": SdcMsgDescriptionModificationType;
    readonly "msg:DescriptionModificationReport": SdcMsgDescriptionModificationReport;
    readonly "msg:DescriptionModificationReport_ReportPart": SdcMsgDescriptionModificationReportReportPart;
    readonly "msg:WaveformStream": SdcMsgWaveformStream;
    readonly "msg:ObservedValueStream": SdcMsgObservedValueStream;
    readonly "msg:ObservedValueStream_Value": SdcMsgObservedValueStreamValue;
    readonly "msg:RetrievabilityMethod": SdcMsgRetrievabilityMethod;
    readonly "msg:RetrievabilityInfo": SdcMsgRetrievabilityInfo;
    readonly "msg:Retrievability": SdcMsgRetrievability;
    readonly "ext:ExtensionType": SdcExtExtensionType;
}
export interface SdcMessageMap {
    readonly "GetMdib": SdcMsgGetMdib;
    readonly "GetMdibResponse": SdcMsgGetMdibResponse;
    readonly "GetMdDescription": SdcMsgGetMdDescription;
    readonly "GetMdDescriptionResponse": SdcMsgGetMdDescriptionResponse;
    readonly "GetMdState": SdcMsgGetMdState;
    readonly "GetMdStateResponse": SdcMsgGetMdStateResponse;
    readonly "GetContextStates": SdcMsgGetContextStates;
    readonly "GetContextStatesResponse": SdcMsgGetContextStatesResponse;
    readonly "GetContextStatesByIdentification": SdcMsgGetContextStatesByIdentification;
    readonly "GetContextStatesByIdentificationResponse": SdcMsgGetContextStatesByIdentificationResponse;
    readonly "GetContextStatesByFilter": SdcMsgGetContextStatesByFilter;
    readonly "GetContextStatesByFilterResponse": SdcMsgGetContextStatesByFilterResponse;
    readonly "SetContextState": SdcMsgSetContextState;
    readonly "SetContextStateResponse": SdcMsgSetContextStateResponse;
    readonly "PeriodicContextReport": SdcMsgPeriodicContextReport;
    readonly "EpisodicContextReport": SdcMsgEpisodicContextReport;
    readonly "GetLocalizedText": SdcMsgGetLocalizedText;
    readonly "GetLocalizedTextResponse": SdcMsgGetLocalizedTextResponse;
    readonly "GetSupportedLanguages": SdcMsgGetSupportedLanguages;
    readonly "GetSupportedLanguagesResponse": SdcMsgGetSupportedLanguagesResponse;
    readonly "GetDescriptorsFromArchive": SdcMsgGetDescriptorsFromArchive;
    readonly "GetDescriptorsFromArchiveResponse": SdcMsgGetDescriptorsFromArchiveResponse;
    readonly "GetStatesFromArchive": SdcMsgGetStatesFromArchive;
    readonly "GetStatesFromArchiveResponse": SdcMsgGetStatesFromArchiveResponse;
    readonly "SetValue": SdcMsgSetValue;
    readonly "SetValueResponse": SdcMsgSetValueResponse;
    readonly "SetString": SdcMsgSetString;
    readonly "SetStringResponse": SdcMsgSetStringResponse;
    readonly "Activate": SdcMsgActivate;
    readonly "ActivateResponse": SdcMsgActivateResponse;
    readonly "SetAlertState": SdcMsgSetAlertState;
    readonly "SetAlertStateResponse": SdcMsgSetAlertStateResponse;
    readonly "SetComponentState": SdcMsgSetComponentState;
    readonly "SetComponentStateResponse": SdcMsgSetComponentStateResponse;
    readonly "SetMetricState": SdcMsgSetMetricState;
    readonly "SetMetricStateResponse": SdcMsgSetMetricStateResponse;
    readonly "OperationInvokedReport": SdcMsgOperationInvokedReport;
    readonly "GetContainmentTree": SdcMsgGetContainmentTree;
    readonly "GetContainmentTreeResponse": SdcMsgGetContainmentTreeResponse;
    readonly "GetDescriptor": SdcMsgGetDescriptor;
    readonly "GetDescriptorResponse": SdcMsgGetDescriptorResponse;
    readonly "EpisodicMetricReport": SdcMsgEpisodicMetricReport;
    readonly "PeriodicMetricReport": SdcMsgPeriodicMetricReport;
    readonly "EpisodicComponentReport": SdcMsgEpisodicComponentReport;
    readonly "PeriodicComponentReport": SdcMsgPeriodicComponentReport;
    readonly "EpisodicAlertReport": SdcMsgEpisodicAlertReport;
    readonly "PeriodicAlertReport": SdcMsgPeriodicAlertReport;
    readonly "EpisodicOperationalStateReport": SdcMsgEpisodicOperationalStateReport;
    readonly "PeriodicOperationalStateReport": SdcMsgPeriodicOperationalStateReport;
    readonly "SystemErrorReport": SdcMsgSystemErrorReport;
    readonly "DescriptionModificationReport": SdcMsgDescriptionModificationReport;
    readonly "WaveformStream": SdcMsgWaveformStream;
    readonly "ObservedValueStream": SdcMsgObservedValueStream;
    readonly "Retrievability": SdcMsgRetrievability;
}
export type SdcStateType = "pm:AbstractState" | "pm:AbstractMultiState" | "pm:AbstractDeviceComponentState" | "pm:AbstractComplexDeviceComponentState" | "pm:MdsState" | "pm:VmdState" | "pm:ChannelState" | "pm:AbstractAlertState" | "pm:AlertSystemState" | "pm:AlertConditionState" | "pm:LimitAlertConditionState" | "pm:AlertSignalState" | "pm:AbstractMetricState" | "pm:NumericMetricState" | "pm:StringMetricState" | "pm:EnumStringMetricState" | "pm:RealTimeSampleArrayMetricState" | "pm:DistributionSampleArrayMetricState" | "pm:ScoState" | "pm:AbstractOperationState" | "pm:SetValueOperationState" | "pm:SetStringOperationState" | "pm:ActivateOperationState" | "pm:SetContextStateOperationState" | "pm:SetMetricStateOperationState" | "pm:SetComponentStateOperationState" | "pm:SetAlertStateOperationState" | "pm:ClockState" | "pm:BatteryState" | "pm:SystemContextState" | "pm:AbstractContextState" | "pm:PatientContextState" | "pm:LocationContextState" | "pm:WorkflowContextState" | "pm:OperatorContextState" | "pm:MeansContextState" | "pm:EnsembleContextState";
export type SdcDescriptorType = "pm:AbstractDescriptor" | "pm:AbstractDeviceComponentDescriptor" | "pm:AbstractComplexDeviceComponentDescriptor" | "pm:MdsDescriptor" | "pm:VmdDescriptor" | "pm:ChannelDescriptor" | "pm:AbstractAlertDescriptor" | "pm:AlertSystemDescriptor" | "pm:AlertConditionDescriptor" | "pm:LimitAlertConditionDescriptor" | "pm:AlertSignalDescriptor" | "pm:AbstractMetricDescriptor" | "pm:NumericMetricDescriptor" | "pm:StringMetricDescriptor" | "pm:EnumStringMetricDescriptor" | "pm:RealTimeSampleArrayMetricDescriptor" | "pm:DistributionSampleArrayMetricDescriptor" | "pm:ScoDescriptor" | "pm:AbstractOperationDescriptor" | "pm:AbstractSetStateOperationDescriptor" | "pm:SetValueOperationDescriptor" | "pm:SetStringOperationDescriptor" | "pm:ActivateOperationDescriptor" | "pm:SetContextStateOperationDescriptor" | "pm:SetMetricStateOperationDescriptor" | "pm:SetComponentStateOperationDescriptor" | "pm:SetAlertStateOperationDescriptor" | "pm:ClockDescriptor" | "pm:BatteryDescriptor" | "pm:SystemContextDescriptor" | "pm:AbstractContextDescriptor" | "pm:PatientContextDescriptor" | "pm:LocationContextDescriptor" | "pm:WorkflowContextDescriptor" | "pm:OperatorContextDescriptor" | "pm:MeansContextDescriptor" | "pm:EnsembleContextDescriptor";
export type SdcMessageName = keyof SdcMessageMap;
export type SdcMessage = SdcMessageMap[SdcMessageName];
