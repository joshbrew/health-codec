export declare const sdcSchema: {
    readonly namespaces: {
        readonly pm: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
        readonly msg: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        readonly ext: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
        readonly xsd: "http://www.w3.org/2001/XMLSchema";
    };
    readonly hashes: {
        readonly "BICEPS_ParticipantModel.xsd": "9739592697f093ab9857b5fc9ae438872de112574478a8b9cd34c86645b217e4";
        readonly "BICEPS_MessageModel.xsd": "f3370e5a4e8c5207d91ae4025d3c836ec7e34fc9201f5c2aadd1deae1e427274";
        readonly "ExtensionPoint.xsd": "2fb77c9a0818fd1c1f0c9187df4193a46b2d1a517391655d0d93620eb734c712";
    };
    readonly types: {
        readonly "pm:Mdib": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "MdibVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SequenceId";
                readonly required: true;
                readonly type: "xsd:anyURI";
            }, {
                readonly name: "InstanceId";
                readonly required: false;
                readonly type: "xsd:unsignedLong";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "MdDescription";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:MdDescription";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "MdState";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:MdState";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly groups: readonly ["pm:MdibVersionGroup"];
        };
        readonly "pm:MdDescription": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "DescriptionVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Mds";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:MdsDescriptor";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
        };
        readonly "pm:MdState": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "StateVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "State";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:AbstractState";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
        };
        readonly "pm:MeasurementValidity": {
            readonly kind: "simple";
            readonly base: "xsd:string";
            readonly enum: readonly ["Vld", "Vldated", "Ong", "Qst", "Calib", "Inv", "Oflw", "Uflw", "NA"];
        };
        readonly "pm:Timestamp": {
            readonly kind: "simple";
            readonly base: "xsd:unsignedLong";
        };
        readonly "pm:VersionCounter": {
            readonly kind: "simple";
            readonly base: "xsd:unsignedLong";
        };
        readonly "pm:ReferencedVersion": {
            readonly kind: "simple";
            readonly base: "pm:VersionCounter";
        };
        readonly "pm:CodeIdentifier": {
            readonly kind: "simple";
            readonly base: "xsd:string";
            readonly minLength: "1";
        };
        readonly "pm:SymbolicCodeName": {
            readonly kind: "simple";
            readonly base: "xsd:string";
            readonly minLength: "1";
        };
        readonly "pm:LocalizedTextRef": {
            readonly kind: "simple";
            readonly base: "xsd:string";
            readonly minLength: "1";
        };
        readonly "pm:LocalizedTextContent": {
            readonly kind: "simple";
            readonly base: "xsd:string";
            readonly minLength: "0";
        };
        readonly "pm:LocalizedTextWidth": {
            readonly kind: "simple";
            readonly base: "xsd:string";
            readonly enum: readonly ["xs", "s", "m", "l", "xl", "xxl"];
        };
        readonly "pm:LocalizedText": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Ref";
                readonly required: false;
                readonly type: "pm:LocalizedTextRef";
            }, {
                readonly name: "Lang";
                readonly required: false;
                readonly type: "xsd:language";
            }, {
                readonly name: "Version";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "TextWidth";
                readonly required: false;
                readonly type: "pm:LocalizedTextWidth";
            }];
            readonly elements: readonly [];
            readonly base: "pm:LocalizedTextContent";
            readonly text: true;
        };
        readonly "pm:CodedValue": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Code";
                readonly required: true;
                readonly type: "pm:CodeIdentifier";
            }, {
                readonly name: "CodingSystem";
                readonly required: false;
                readonly type: "xsd:anyURI";
            }, {
                readonly name: "CodingSystemVersion";
                readonly required: false;
                readonly type: "xsd:string";
            }, {
                readonly name: "SymbolicCodeName";
                readonly required: false;
                readonly type: "pm:SymbolicCodeName";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "CodingSystemName";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:LocalizedText";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "ConceptDescription";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:LocalizedText";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Translation";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:CodedValue_Translation";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
        };
        readonly "pm:CodedValue_Translation": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Code";
                readonly required: true;
                readonly type: "pm:CodeIdentifier";
            }, {
                readonly name: "CodingSystem";
                readonly required: false;
                readonly type: "xsd:anyURI";
            }, {
                readonly name: "CodingSystemVersion";
                readonly required: false;
                readonly type: "xsd:string";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }];
        };
        readonly "pm:InstanceIdentifier": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Root";
                readonly required: false;
                readonly type: "pm:InstanceIdentifier_Root";
            }, {
                readonly name: "Extension";
                readonly required: false;
                readonly type: "pm:InstanceIdentifier_Extension";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Type";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "IdentifierName";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:LocalizedText";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
        };
        readonly "pm:InstanceIdentifier_Root": {
            readonly kind: "simple";
            readonly base: "xsd:anyURI";
            readonly minLength: "1";
        };
        readonly "pm:InstanceIdentifier_Extension": {
            readonly kind: "simple";
            readonly base: "xsd:string";
            readonly minLength: "1";
        };
        readonly "pm:Range": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Lower";
                readonly required: false;
                readonly type: "xsd:decimal";
            }, {
                readonly name: "Upper";
                readonly required: false;
                readonly type: "xsd:decimal";
            }, {
                readonly name: "StepWidth";
                readonly required: false;
                readonly type: "xsd:decimal";
            }, {
                readonly name: "RelativeAccuracy";
                readonly required: false;
                readonly type: "xsd:decimal";
            }, {
                readonly name: "AbsoluteAccuracy";
                readonly required: false;
                readonly type: "xsd:decimal";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }];
        };
        readonly "pm:Measurement": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "MeasuredValue";
                readonly required: true;
                readonly type: "xsd:decimal";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "MeasurementUnit";
                readonly min: 1;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
        };
        readonly "pm:SafetyClassification": {
            readonly kind: "simple";
            readonly base: "xsd:string";
            readonly enum: readonly ["Inf", "MedA", "MedB", "MedC"];
        };
        readonly "pm:ComponentActivation": {
            readonly kind: "simple";
            readonly base: "xsd:string";
            readonly enum: readonly ["On", "NotRdy", "StndBy", "Off", "Shtdn", "Fail"];
        };
        readonly "pm:ApprovedJurisdictions": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "ApprovedJurisdiction";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:InstanceIdentifier";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
        };
        readonly "pm:OperatingJurisdiction": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Root";
                readonly required: false;
                readonly type: "pm:InstanceIdentifier_Root";
            }, {
                readonly name: "Extension";
                readonly required: false;
                readonly type: "pm:InstanceIdentifier_Extension";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Type";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "IdentifierName";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:LocalizedText";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:InstanceIdentifier";
            readonly text: false;
        };
        readonly "pm:Handle": {
            readonly kind: "simple";
            readonly base: "xsd:string";
            readonly minLength: "1";
        };
        readonly "pm:HandleRef": {
            readonly kind: "simple";
            readonly base: "xsd:string";
            readonly minLength: "1";
        };
        readonly "pm:PhysicalConnectorInfo": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Number";
                readonly required: false;
                readonly type: "xsd:int";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Label";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:LocalizedText";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
        };
        readonly "pm:AbstractDescriptor": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Handle";
                readonly required: true;
                readonly type: "pm:Handle";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SafetyClassification";
                readonly required: false;
                readonly type: "pm:SafetyClassification";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Type";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
        };
        readonly "pm:AbstractState": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "StateVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "DescriptorHandle";
                readonly required: true;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }];
        };
        readonly "pm:AbstractMultiState": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "StateVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "DescriptorHandle";
                readonly required: true;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "Handle";
                readonly required: true;
                readonly type: "pm:Handle";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Category";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractState";
            readonly text: false;
        };
        readonly "pm:AbstractDeviceComponentDescriptor": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Handle";
                readonly required: true;
                readonly type: "pm:Handle";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SafetyClassification";
                readonly required: false;
                readonly type: "pm:SafetyClassification";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Type";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "ProductionSpecification";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:AbstractDeviceComponentDescriptor_ProductionSpecification";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractDescriptor";
            readonly text: false;
        };
        readonly "pm:AbstractDeviceComponentDescriptor_ProductionSpecification": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "SpecType";
                readonly min: 1;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "ProductionSpec";
                readonly min: 1;
                readonly max: 1;
                readonly type: "xsd:string";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "ComponentId";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:InstanceIdentifier";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
        };
        readonly "pm:AbstractComplexDeviceComponentDescriptor": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Handle";
                readonly required: true;
                readonly type: "pm:Handle";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SafetyClassification";
                readonly required: false;
                readonly type: "pm:SafetyClassification";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Type";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "ProductionSpecification";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:AbstractDeviceComponentDescriptor_ProductionSpecification";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "AlertSystem";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:AlertSystemDescriptor";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Sco";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:ScoDescriptor";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractDeviceComponentDescriptor";
            readonly text: false;
        };
        readonly "pm:CalibrationState": {
            readonly kind: "simple";
            readonly base: "xsd:string";
            readonly enum: readonly ["No", "Req", "Run", "Cal", "Oth"];
        };
        readonly "pm:CalibrationType": {
            readonly kind: "simple";
            readonly base: "xsd:string";
            readonly enum: readonly ["Offset", "Gain", "TP", "Unspec"];
        };
        readonly "pm:CalibrationInfo": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "ComponentCalibrationState";
                readonly required: false;
                readonly type: "pm:CalibrationState";
            }, {
                readonly name: "Type";
                readonly required: false;
                readonly type: "pm:CalibrationType";
            }, {
                readonly name: "Time";
                readonly required: false;
                readonly type: "pm:Timestamp";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "CalibrationDocumentation";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:CalibrationInfo_CalibrationDocumentation";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
        };
        readonly "pm:CalibrationInfo_CalibrationDocumentation": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Documentation";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:LocalizedText";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "CalibrationResult";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:CalibrationInfo_CalibrationDocumentation_CalibrationResult";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
        };
        readonly "pm:CalibrationInfo_CalibrationDocumentation_CalibrationResult": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Code";
                readonly min: 1;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Value";
                readonly min: 1;
                readonly max: 1;
                readonly type: "pm:Measurement";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
        };
        readonly "pm:AbstractDeviceComponentState": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "StateVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "DescriptorHandle";
                readonly required: true;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "ActivationState";
                readonly required: false;
                readonly type: "pm:ComponentActivation";
            }, {
                readonly name: "OperatingHours";
                readonly required: false;
                readonly type: "xsd:unsignedInt";
            }, {
                readonly name: "OperatingCycles";
                readonly required: false;
                readonly type: "xsd:int";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "CalibrationInfo";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CalibrationInfo";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "NextCalibration";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CalibrationInfo";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "PhysicalConnector";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:PhysicalConnectorInfo";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractState";
            readonly text: false;
        };
        readonly "pm:AbstractComplexDeviceComponentState": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "StateVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "DescriptorHandle";
                readonly required: true;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "ActivationState";
                readonly required: false;
                readonly type: "pm:ComponentActivation";
            }, {
                readonly name: "OperatingHours";
                readonly required: false;
                readonly type: "xsd:unsignedInt";
            }, {
                readonly name: "OperatingCycles";
                readonly required: false;
                readonly type: "xsd:int";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "CalibrationInfo";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CalibrationInfo";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "NextCalibration";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CalibrationInfo";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "PhysicalConnector";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:PhysicalConnectorInfo";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractDeviceComponentState";
            readonly text: false;
        };
        readonly "pm:MdsDescriptor": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Handle";
                readonly required: true;
                readonly type: "pm:Handle";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SafetyClassification";
                readonly required: false;
                readonly type: "pm:SafetyClassification";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Type";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "ProductionSpecification";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:AbstractDeviceComponentDescriptor_ProductionSpecification";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "AlertSystem";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:AlertSystemDescriptor";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Sco";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:ScoDescriptor";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "MetaData";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:MdsDescriptor_MetaData";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "SystemContext";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:SystemContextDescriptor";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Clock";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:ClockDescriptor";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Battery";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:BatteryDescriptor";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "ApprovedJurisdictions";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:ApprovedJurisdictions";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Vmd";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:VmdDescriptor";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractComplexDeviceComponentDescriptor";
            readonly text: false;
        };
        readonly "pm:MdsDescriptor_MetaData": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Udi";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:MdsDescriptor_MetaData_Udi";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "LotNumber";
                readonly min: 0;
                readonly max: 1;
                readonly type: "xsd:string";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Manufacturer";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:LocalizedText";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "ManufactureDate";
                readonly min: 0;
                readonly max: 1;
                readonly type: "xsd:dateTime";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "ExpirationDate";
                readonly min: 0;
                readonly max: 1;
                readonly type: "xsd:dateTime";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "ModelName";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:LocalizedText";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "ModelNumber";
                readonly min: 0;
                readonly max: 1;
                readonly type: "xsd:string";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "SerialNumber";
                readonly min: 0;
                readonly max: null;
                readonly type: "xsd:string";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
        };
        readonly "pm:MdsDescriptor_MetaData_Udi": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "DeviceIdentifier";
                readonly min: 1;
                readonly max: 1;
                readonly type: "xsd:string";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "HumanReadableForm";
                readonly min: 1;
                readonly max: 1;
                readonly type: "xsd:string";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Issuer";
                readonly min: 1;
                readonly max: 1;
                readonly type: "pm:InstanceIdentifier";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Jurisdiction";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:InstanceIdentifier";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
        };
        readonly "pm:MdsOperatingMode": {
            readonly kind: "simple";
            readonly base: "xsd:string";
            readonly enum: readonly ["Nml", "Dmo", "Srv", "Mtn"];
        };
        readonly "pm:MdsState": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "StateVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "DescriptorHandle";
                readonly required: true;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "ActivationState";
                readonly required: false;
                readonly type: "pm:ComponentActivation";
            }, {
                readonly name: "OperatingHours";
                readonly required: false;
                readonly type: "xsd:unsignedInt";
            }, {
                readonly name: "OperatingCycles";
                readonly required: false;
                readonly type: "xsd:int";
            }, {
                readonly name: "Lang";
                readonly required: false;
                readonly type: "xsd:language";
            }, {
                readonly name: "OperatingMode";
                readonly required: false;
                readonly type: "pm:MdsOperatingMode";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "CalibrationInfo";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CalibrationInfo";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "NextCalibration";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CalibrationInfo";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "PhysicalConnector";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:PhysicalConnectorInfo";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "OperatingJurisdiction";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:OperatingJurisdiction";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractComplexDeviceComponentState";
            readonly text: false;
        };
        readonly "pm:VmdDescriptor": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Handle";
                readonly required: true;
                readonly type: "pm:Handle";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SafetyClassification";
                readonly required: false;
                readonly type: "pm:SafetyClassification";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Type";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "ProductionSpecification";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:AbstractDeviceComponentDescriptor_ProductionSpecification";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "AlertSystem";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:AlertSystemDescriptor";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Sco";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:ScoDescriptor";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "ApprovedJurisdictions";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:ApprovedJurisdictions";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Channel";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:ChannelDescriptor";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractComplexDeviceComponentDescriptor";
            readonly text: false;
        };
        readonly "pm:VmdState": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "StateVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "DescriptorHandle";
                readonly required: true;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "ActivationState";
                readonly required: false;
                readonly type: "pm:ComponentActivation";
            }, {
                readonly name: "OperatingHours";
                readonly required: false;
                readonly type: "xsd:unsignedInt";
            }, {
                readonly name: "OperatingCycles";
                readonly required: false;
                readonly type: "xsd:int";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "CalibrationInfo";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CalibrationInfo";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "NextCalibration";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CalibrationInfo";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "PhysicalConnector";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:PhysicalConnectorInfo";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "OperatingJurisdiction";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:OperatingJurisdiction";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractComplexDeviceComponentState";
            readonly text: false;
        };
        readonly "pm:ChannelDescriptor": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Handle";
                readonly required: true;
                readonly type: "pm:Handle";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SafetyClassification";
                readonly required: false;
                readonly type: "pm:SafetyClassification";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Type";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "ProductionSpecification";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:AbstractDeviceComponentDescriptor_ProductionSpecification";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Metric";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:AbstractMetricDescriptor";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractDeviceComponentDescriptor";
            readonly text: false;
        };
        readonly "pm:ChannelState": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "StateVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "DescriptorHandle";
                readonly required: true;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "ActivationState";
                readonly required: false;
                readonly type: "pm:ComponentActivation";
            }, {
                readonly name: "OperatingHours";
                readonly required: false;
                readonly type: "xsd:unsignedInt";
            }, {
                readonly name: "OperatingCycles";
                readonly required: false;
                readonly type: "xsd:int";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "CalibrationInfo";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CalibrationInfo";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "NextCalibration";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CalibrationInfo";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "PhysicalConnector";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:PhysicalConnectorInfo";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractDeviceComponentState";
            readonly text: false;
        };
        readonly "pm:AbstractAlertDescriptor": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Handle";
                readonly required: true;
                readonly type: "pm:Handle";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SafetyClassification";
                readonly required: false;
                readonly type: "pm:SafetyClassification";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Type";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractDescriptor";
            readonly text: false;
        };
        readonly "pm:AbstractAlertState": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "StateVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "DescriptorHandle";
                readonly required: true;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "ActivationState";
                readonly required: true;
                readonly type: "pm:AlertActivation";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }];
            readonly base: "pm:AbstractState";
            readonly text: false;
        };
        readonly "pm:AlertActivation": {
            readonly kind: "simple";
            readonly base: "xsd:string";
            readonly enum: readonly ["On", "Off", "Psd"];
        };
        readonly "pm:SystemSignalActivation": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Manifestation";
                readonly required: true;
                readonly type: "pm:AlertSignalManifestation";
            }, {
                readonly name: "State";
                readonly required: true;
                readonly type: "pm:AlertActivation";
            }];
            readonly elements: readonly [];
        };
        readonly "pm:AlertSystemDescriptor": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Handle";
                readonly required: true;
                readonly type: "pm:Handle";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SafetyClassification";
                readonly required: false;
                readonly type: "pm:SafetyClassification";
            }, {
                readonly name: "MaxPhysiologicalParallelAlarms";
                readonly required: false;
                readonly type: "xsd:unsignedInt";
            }, {
                readonly name: "MaxTechnicalParallelAlarms";
                readonly required: false;
                readonly type: "xsd:unsignedInt";
            }, {
                readonly name: "SelfCheckPeriod";
                readonly required: false;
                readonly type: "xsd:duration";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Type";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "AlertCondition";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:AlertConditionDescriptor";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "AlertSignal";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:AlertSignalDescriptor";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractAlertDescriptor";
            readonly text: false;
        };
        readonly "pm:AlertSystemState": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "StateVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "DescriptorHandle";
                readonly required: true;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "ActivationState";
                readonly required: true;
                readonly type: "pm:AlertActivation";
            }, {
                readonly name: "LastSelfCheck";
                readonly required: false;
                readonly type: "pm:Timestamp";
            }, {
                readonly name: "SelfCheckCount";
                readonly required: false;
                readonly type: "xsd:long";
            }, {
                readonly name: "PresentPhysiologicalAlarmConditions";
                readonly required: false;
                readonly type: "pm:AlertConditionReference";
            }, {
                readonly name: "PresentTechnicalAlarmConditions";
                readonly required: false;
                readonly type: "pm:AlertConditionReference";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "SystemSignalActivation";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:SystemSignalActivation";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractAlertState";
            readonly text: false;
        };
        readonly "pm:CauseInfo": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "RemedyInfo";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:RemedyInfo";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Description";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:LocalizedText";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
        };
        readonly "pm:RemedyInfo": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Description";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:LocalizedText";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
        };
        readonly "pm:AlertConditionKind": {
            readonly kind: "simple";
            readonly base: "xsd:string";
            readonly enum: readonly ["Phy", "Tec", "Oth"];
        };
        readonly "pm:AlertConditionPriority": {
            readonly kind: "simple";
            readonly base: "xsd:string";
            readonly enum: readonly ["Lo", "Me", "Hi", "None"];
        };
        readonly "pm:AlertConditionDescriptor": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Handle";
                readonly required: true;
                readonly type: "pm:Handle";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SafetyClassification";
                readonly required: false;
                readonly type: "pm:SafetyClassification";
            }, {
                readonly name: "Kind";
                readonly required: true;
                readonly type: "pm:AlertConditionKind";
            }, {
                readonly name: "Priority";
                readonly required: true;
                readonly type: "pm:AlertConditionPriority";
            }, {
                readonly name: "DefaultConditionGenerationDelay";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "CanEscalate";
                readonly required: false;
                readonly type: "pm:AlertConditionDescriptor_CanEscalate";
            }, {
                readonly name: "CanDeescalate";
                readonly required: false;
                readonly type: "pm:AlertConditionDescriptor_CanDeescalate";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Type";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Source";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:HandleRef";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "CauseInfo";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:CauseInfo";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractAlertDescriptor";
            readonly text: false;
        };
        readonly "pm:AlertConditionDescriptor_CanEscalate": {
            readonly kind: "simple";
            readonly base: "pm:AlertConditionPriority";
            readonly enum: readonly ["Lo", "Me", "Hi"];
        };
        readonly "pm:AlertConditionDescriptor_CanDeescalate": {
            readonly kind: "simple";
            readonly base: "pm:AlertConditionPriority";
            readonly enum: readonly ["Me", "Lo", "None"];
        };
        readonly "pm:AlertConditionReference": {
            readonly kind: "simple";
            readonly list: "pm:HandleRef";
        };
        readonly "pm:AlertConditionState": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "StateVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "DescriptorHandle";
                readonly required: true;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "ActivationState";
                readonly required: true;
                readonly type: "pm:AlertActivation";
            }, {
                readonly name: "ActualConditionGenerationDelay";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "ActualPriority";
                readonly required: false;
                readonly type: "pm:AlertConditionPriority";
            }, {
                readonly name: "Rank";
                readonly required: false;
                readonly type: "xsd:int";
            }, {
                readonly name: "Presence";
                readonly required: false;
                readonly type: "xsd:boolean";
            }, {
                readonly name: "DeterminationTime";
                readonly required: false;
                readonly type: "pm:Timestamp";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }];
            readonly base: "pm:AbstractAlertState";
            readonly text: false;
        };
        readonly "pm:LimitAlertConditionDescriptor": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Handle";
                readonly required: true;
                readonly type: "pm:Handle";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SafetyClassification";
                readonly required: false;
                readonly type: "pm:SafetyClassification";
            }, {
                readonly name: "Kind";
                readonly required: true;
                readonly type: "pm:AlertConditionKind";
            }, {
                readonly name: "Priority";
                readonly required: true;
                readonly type: "pm:AlertConditionPriority";
            }, {
                readonly name: "DefaultConditionGenerationDelay";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "CanEscalate";
                readonly required: false;
                readonly type: "pm:AlertConditionDescriptor_CanEscalate";
            }, {
                readonly name: "CanDeescalate";
                readonly required: false;
                readonly type: "pm:AlertConditionDescriptor_CanDeescalate";
            }, {
                readonly name: "AutoLimitSupported";
                readonly required: false;
                readonly type: "xsd:boolean";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Type";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Source";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:HandleRef";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "CauseInfo";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:CauseInfo";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "MaxLimits";
                readonly min: 1;
                readonly max: 1;
                readonly type: "pm:Range";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AlertConditionDescriptor";
            readonly text: false;
        };
        readonly "pm:AlertConditionMonitoredLimits": {
            readonly kind: "simple";
            readonly base: "xsd:string";
            readonly enum: readonly ["All", "LoOff", "HiOff", "None"];
        };
        readonly "pm:LimitAlertConditionState": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "StateVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "DescriptorHandle";
                readonly required: true;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "ActivationState";
                readonly required: true;
                readonly type: "pm:AlertActivation";
            }, {
                readonly name: "ActualConditionGenerationDelay";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "ActualPriority";
                readonly required: false;
                readonly type: "pm:AlertConditionPriority";
            }, {
                readonly name: "Rank";
                readonly required: false;
                readonly type: "xsd:int";
            }, {
                readonly name: "Presence";
                readonly required: false;
                readonly type: "xsd:boolean";
            }, {
                readonly name: "DeterminationTime";
                readonly required: false;
                readonly type: "pm:Timestamp";
            }, {
                readonly name: "MonitoredAlertLimits";
                readonly required: true;
                readonly type: "pm:AlertConditionMonitoredLimits";
            }, {
                readonly name: "AutoLimitActivationState";
                readonly required: false;
                readonly type: "pm:AlertActivation";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Limits";
                readonly min: 1;
                readonly max: 1;
                readonly type: "pm:Range";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AlertConditionState";
            readonly text: false;
        };
        readonly "pm:AlertSignalManifestation": {
            readonly kind: "simple";
            readonly base: "xsd:string";
            readonly enum: readonly ["Aud", "Vis", "Tan", "Oth"];
        };
        readonly "pm:AlertSignalDescriptor": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Handle";
                readonly required: true;
                readonly type: "pm:Handle";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SafetyClassification";
                readonly required: false;
                readonly type: "pm:SafetyClassification";
            }, {
                readonly name: "ConditionSignaled";
                readonly required: false;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "Manifestation";
                readonly required: true;
                readonly type: "pm:AlertSignalManifestation";
            }, {
                readonly name: "Latching";
                readonly required: true;
                readonly type: "xsd:boolean";
            }, {
                readonly name: "DefaultSignalGenerationDelay";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "MinSignalGenerationDelay";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "MaxSignalGenerationDelay";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "SignalDelegationSupported";
                readonly required: false;
                readonly type: "xsd:boolean";
            }, {
                readonly name: "AcknowledgementSupported";
                readonly required: false;
                readonly type: "xsd:boolean";
            }, {
                readonly name: "AcknowledgeTimeout";
                readonly required: false;
                readonly type: "xsd:duration";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Type";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractAlertDescriptor";
            readonly text: false;
        };
        readonly "pm:AlertSignalPresence": {
            readonly kind: "simple";
            readonly base: "xsd:string";
            readonly enum: readonly ["On", "Off", "Latch", "Ack"];
        };
        readonly "pm:AlertSignalPrimaryLocation": {
            readonly kind: "simple";
            readonly base: "xsd:string";
            readonly enum: readonly ["Loc", "Rem"];
        };
        readonly "pm:AlertSignalState": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "StateVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "DescriptorHandle";
                readonly required: true;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "ActivationState";
                readonly required: true;
                readonly type: "pm:AlertActivation";
            }, {
                readonly name: "ActualSignalGenerationDelay";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "Presence";
                readonly required: false;
                readonly type: "pm:AlertSignalPresence";
            }, {
                readonly name: "Location";
                readonly required: false;
                readonly type: "pm:AlertSignalPrimaryLocation";
            }, {
                readonly name: "Slot";
                readonly required: false;
                readonly type: "xsd:unsignedInt";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }];
            readonly base: "pm:AbstractAlertState";
            readonly text: false;
        };
        readonly "pm:QualityIndicator": {
            readonly kind: "simple";
            readonly base: "xsd:decimal";
            readonly minInclusive: "0";
            readonly maxInclusive: "1";
        };
        readonly "pm:GenerationMode": {
            readonly kind: "simple";
            readonly base: "xsd:string";
            readonly enum: readonly ["Real", "Test", "Demo"];
        };
        readonly "pm:AbstractMetricValue": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "StartTime";
                readonly required: false;
                readonly type: "pm:Timestamp";
            }, {
                readonly name: "StopTime";
                readonly required: false;
                readonly type: "pm:Timestamp";
            }, {
                readonly name: "DeterminationTime";
                readonly required: false;
                readonly type: "pm:Timestamp";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "MetricQuality";
                readonly min: 1;
                readonly max: 1;
                readonly type: "pm:AbstractMetricValue_MetricQuality";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Annotation";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:AbstractMetricValue_Annotation";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
        };
        readonly "pm:AbstractMetricValue_MetricQuality": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Validity";
                readonly required: true;
                readonly type: "pm:MeasurementValidity";
            }, {
                readonly name: "Mode";
                readonly required: false;
                readonly type: "pm:GenerationMode";
            }, {
                readonly name: "Qi";
                readonly required: false;
                readonly type: "pm:QualityIndicator";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }];
        };
        readonly "pm:AbstractMetricValue_Annotation": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Type";
                readonly min: 1;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
        };
        readonly "pm:NumericMetricValue": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "StartTime";
                readonly required: false;
                readonly type: "pm:Timestamp";
            }, {
                readonly name: "StopTime";
                readonly required: false;
                readonly type: "pm:Timestamp";
            }, {
                readonly name: "DeterminationTime";
                readonly required: false;
                readonly type: "pm:Timestamp";
            }, {
                readonly name: "Value";
                readonly required: false;
                readonly type: "xsd:decimal";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "MetricQuality";
                readonly min: 1;
                readonly max: 1;
                readonly type: "pm:AbstractMetricValue_MetricQuality";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Annotation";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:AbstractMetricValue_Annotation";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractMetricValue";
            readonly text: false;
        };
        readonly "pm:StringMetricValue": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "StartTime";
                readonly required: false;
                readonly type: "pm:Timestamp";
            }, {
                readonly name: "StopTime";
                readonly required: false;
                readonly type: "pm:Timestamp";
            }, {
                readonly name: "DeterminationTime";
                readonly required: false;
                readonly type: "pm:Timestamp";
            }, {
                readonly name: "Value";
                readonly required: false;
                readonly type: "xsd:string";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "MetricQuality";
                readonly min: 1;
                readonly max: 1;
                readonly type: "pm:AbstractMetricValue_MetricQuality";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Annotation";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:AbstractMetricValue_Annotation";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractMetricValue";
            readonly text: false;
        };
        readonly "pm:RealTimeValueType": {
            readonly kind: "simple";
            readonly list: "xsd:decimal";
        };
        readonly "pm:SampleArrayValue": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "StartTime";
                readonly required: false;
                readonly type: "pm:Timestamp";
            }, {
                readonly name: "StopTime";
                readonly required: false;
                readonly type: "pm:Timestamp";
            }, {
                readonly name: "DeterminationTime";
                readonly required: false;
                readonly type: "pm:Timestamp";
            }, {
                readonly name: "Samples";
                readonly required: false;
                readonly type: "pm:RealTimeValueType";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "MetricQuality";
                readonly min: 1;
                readonly max: 1;
                readonly type: "pm:AbstractMetricValue_MetricQuality";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Annotation";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:AbstractMetricValue_Annotation";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "ApplyAnnotation";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:SampleArrayValue_ApplyAnnotation";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractMetricValue";
            readonly text: false;
        };
        readonly "pm:SampleArrayValue_ApplyAnnotation": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "AnnotationIndex";
                readonly required: true;
                readonly type: "xsd:unsignedInt";
            }, {
                readonly name: "SampleIndex";
                readonly required: true;
                readonly type: "xsd:unsignedInt";
            }];
            readonly elements: readonly [];
        };
        readonly "pm:MetricCategory": {
            readonly kind: "simple";
            readonly base: "xsd:string";
            readonly enum: readonly ["Unspec", "Msrmt", "Clc", "Set", "Preset", "Rcmm"];
        };
        readonly "pm:DerivationMethod": {
            readonly kind: "simple";
            readonly base: "xsd:string";
            readonly enum: readonly ["Auto", "Man"];
        };
        readonly "pm:MetricAvailability": {
            readonly kind: "simple";
            readonly base: "xsd:string";
            readonly enum: readonly ["Intr", "Cont"];
        };
        readonly "pm:EntryRef": {
            readonly kind: "simple";
            readonly list: "pm:HandleRef";
        };
        readonly "pm:AbstractMetricDescriptor": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Handle";
                readonly required: true;
                readonly type: "pm:Handle";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SafetyClassification";
                readonly required: false;
                readonly type: "pm:SafetyClassification";
            }, {
                readonly name: "MetricCategory";
                readonly required: true;
                readonly type: "pm:MetricCategory";
            }, {
                readonly name: "DerivationMethod";
                readonly required: false;
                readonly type: "pm:DerivationMethod";
            }, {
                readonly name: "MetricAvailability";
                readonly required: true;
                readonly type: "pm:MetricAvailability";
            }, {
                readonly name: "MaxMeasurementTime";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "MaxDelayTime";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "DeterminationPeriod";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "LifeTimePeriod";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "ActivationDuration";
                readonly required: false;
                readonly type: "xsd:duration";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Type";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Unit";
                readonly min: 1;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "BodySite";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Relation";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:AbstractMetricDescriptor_Relation";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractDescriptor";
            readonly text: false;
        };
        readonly "pm:AbstractMetricDescriptor_Relation": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Kind";
                readonly required: true;
                readonly type: "pm:AbstractMetricDescriptor_Relation_Kind";
            }, {
                readonly name: "Entries";
                readonly required: true;
                readonly type: "pm:EntryRef";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Code";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Identification";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:InstanceIdentifier";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
        };
        readonly "pm:AbstractMetricDescriptor_Relation_Kind": {
            readonly kind: "simple";
            readonly base: "xsd:string";
            readonly enum: readonly ["Rcm", "PS", "SST", "ECE", "DCE", "Oth"];
        };
        readonly "pm:AbstractMetricState": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "StateVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "DescriptorHandle";
                readonly required: true;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "ActivationState";
                readonly required: false;
                readonly type: "pm:ComponentActivation";
            }, {
                readonly name: "ActiveDeterminationPeriod";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "LifeTimePeriod";
                readonly required: false;
                readonly type: "xsd:duration";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "BodySite";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "PhysicalConnector";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:PhysicalConnectorInfo";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractState";
            readonly text: false;
        };
        readonly "pm:NumericMetricDescriptor": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Handle";
                readonly required: true;
                readonly type: "pm:Handle";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SafetyClassification";
                readonly required: false;
                readonly type: "pm:SafetyClassification";
            }, {
                readonly name: "MetricCategory";
                readonly required: true;
                readonly type: "pm:MetricCategory";
            }, {
                readonly name: "DerivationMethod";
                readonly required: false;
                readonly type: "pm:DerivationMethod";
            }, {
                readonly name: "MetricAvailability";
                readonly required: true;
                readonly type: "pm:MetricAvailability";
            }, {
                readonly name: "MaxMeasurementTime";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "MaxDelayTime";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "DeterminationPeriod";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "LifeTimePeriod";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "ActivationDuration";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "Resolution";
                readonly required: true;
                readonly type: "xsd:decimal";
            }, {
                readonly name: "AveragingPeriod";
                readonly required: false;
                readonly type: "xsd:duration";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Type";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Unit";
                readonly min: 1;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "BodySite";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Relation";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:AbstractMetricDescriptor_Relation";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "TechnicalRange";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:Range";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractMetricDescriptor";
            readonly text: false;
        };
        readonly "pm:NumericMetricState": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "StateVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "DescriptorHandle";
                readonly required: true;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "ActivationState";
                readonly required: false;
                readonly type: "pm:ComponentActivation";
            }, {
                readonly name: "ActiveDeterminationPeriod";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "LifeTimePeriod";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "ActiveAveragingPeriod";
                readonly required: false;
                readonly type: "xsd:duration";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "BodySite";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "PhysicalConnector";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:PhysicalConnectorInfo";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "MetricValue";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:NumericMetricValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "PhysiologicalRange";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:Range";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractMetricState";
            readonly text: false;
        };
        readonly "pm:StringMetricDescriptor": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Handle";
                readonly required: true;
                readonly type: "pm:Handle";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SafetyClassification";
                readonly required: false;
                readonly type: "pm:SafetyClassification";
            }, {
                readonly name: "MetricCategory";
                readonly required: true;
                readonly type: "pm:MetricCategory";
            }, {
                readonly name: "DerivationMethod";
                readonly required: false;
                readonly type: "pm:DerivationMethod";
            }, {
                readonly name: "MetricAvailability";
                readonly required: true;
                readonly type: "pm:MetricAvailability";
            }, {
                readonly name: "MaxMeasurementTime";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "MaxDelayTime";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "DeterminationPeriod";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "LifeTimePeriod";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "ActivationDuration";
                readonly required: false;
                readonly type: "xsd:duration";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Type";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Unit";
                readonly min: 1;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "BodySite";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Relation";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:AbstractMetricDescriptor_Relation";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractMetricDescriptor";
            readonly text: false;
        };
        readonly "pm:StringMetricState": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "StateVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "DescriptorHandle";
                readonly required: true;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "ActivationState";
                readonly required: false;
                readonly type: "pm:ComponentActivation";
            }, {
                readonly name: "ActiveDeterminationPeriod";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "LifeTimePeriod";
                readonly required: false;
                readonly type: "xsd:duration";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "BodySite";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "PhysicalConnector";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:PhysicalConnectorInfo";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "MetricValue";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:StringMetricValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractMetricState";
            readonly text: false;
        };
        readonly "pm:EnumStringMetricDescriptor": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Handle";
                readonly required: true;
                readonly type: "pm:Handle";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SafetyClassification";
                readonly required: false;
                readonly type: "pm:SafetyClassification";
            }, {
                readonly name: "MetricCategory";
                readonly required: true;
                readonly type: "pm:MetricCategory";
            }, {
                readonly name: "DerivationMethod";
                readonly required: false;
                readonly type: "pm:DerivationMethod";
            }, {
                readonly name: "MetricAvailability";
                readonly required: true;
                readonly type: "pm:MetricAvailability";
            }, {
                readonly name: "MaxMeasurementTime";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "MaxDelayTime";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "DeterminationPeriod";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "LifeTimePeriod";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "ActivationDuration";
                readonly required: false;
                readonly type: "xsd:duration";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Type";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Unit";
                readonly min: 1;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "BodySite";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Relation";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:AbstractMetricDescriptor_Relation";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "AllowedValue";
                readonly min: 1;
                readonly max: null;
                readonly type: "pm:EnumStringMetricDescriptor_AllowedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:StringMetricDescriptor";
            readonly text: false;
        };
        readonly "pm:EnumStringMetricDescriptor_AllowedValue": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Value";
                readonly min: 1;
                readonly max: 1;
                readonly type: "xsd:string";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Type";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Identification";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:InstanceIdentifier";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Characteristic";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:Measurement";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
        };
        readonly "pm:EnumStringMetricState": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "StateVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "DescriptorHandle";
                readonly required: true;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "ActivationState";
                readonly required: false;
                readonly type: "pm:ComponentActivation";
            }, {
                readonly name: "ActiveDeterminationPeriod";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "LifeTimePeriod";
                readonly required: false;
                readonly type: "xsd:duration";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "BodySite";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "PhysicalConnector";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:PhysicalConnectorInfo";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "MetricValue";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:StringMetricValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:StringMetricState";
            readonly text: false;
        };
        readonly "pm:RealTimeSampleArrayMetricDescriptor": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Handle";
                readonly required: true;
                readonly type: "pm:Handle";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SafetyClassification";
                readonly required: false;
                readonly type: "pm:SafetyClassification";
            }, {
                readonly name: "MetricCategory";
                readonly required: true;
                readonly type: "pm:MetricCategory";
            }, {
                readonly name: "DerivationMethod";
                readonly required: false;
                readonly type: "pm:DerivationMethod";
            }, {
                readonly name: "MetricAvailability";
                readonly required: true;
                readonly type: "pm:MetricAvailability";
            }, {
                readonly name: "MaxMeasurementTime";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "MaxDelayTime";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "DeterminationPeriod";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "LifeTimePeriod";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "ActivationDuration";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "Resolution";
                readonly required: true;
                readonly type: "xsd:decimal";
            }, {
                readonly name: "SamplePeriod";
                readonly required: true;
                readonly type: "xsd:duration";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Type";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Unit";
                readonly min: 1;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "BodySite";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Relation";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:AbstractMetricDescriptor_Relation";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "TechnicalRange";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:Range";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractMetricDescriptor";
            readonly text: false;
        };
        readonly "pm:RealTimeSampleArrayMetricState": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "StateVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "DescriptorHandle";
                readonly required: true;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "ActivationState";
                readonly required: false;
                readonly type: "pm:ComponentActivation";
            }, {
                readonly name: "ActiveDeterminationPeriod";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "LifeTimePeriod";
                readonly required: false;
                readonly type: "xsd:duration";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "BodySite";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "PhysicalConnector";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:PhysicalConnectorInfo";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "MetricValue";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:SampleArrayValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "PhysiologicalRange";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:Range";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractMetricState";
            readonly text: false;
        };
        readonly "pm:DistributionSampleArrayMetricDescriptor": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Handle";
                readonly required: true;
                readonly type: "pm:Handle";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SafetyClassification";
                readonly required: false;
                readonly type: "pm:SafetyClassification";
            }, {
                readonly name: "MetricCategory";
                readonly required: true;
                readonly type: "pm:MetricCategory";
            }, {
                readonly name: "DerivationMethod";
                readonly required: false;
                readonly type: "pm:DerivationMethod";
            }, {
                readonly name: "MetricAvailability";
                readonly required: true;
                readonly type: "pm:MetricAvailability";
            }, {
                readonly name: "MaxMeasurementTime";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "MaxDelayTime";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "DeterminationPeriod";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "LifeTimePeriod";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "ActivationDuration";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "Resolution";
                readonly required: true;
                readonly type: "xsd:decimal";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Type";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Unit";
                readonly min: 1;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "BodySite";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Relation";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:AbstractMetricDescriptor_Relation";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "TechnicalRange";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:Range";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "DomainUnit";
                readonly min: 1;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "DistributionRange";
                readonly min: 1;
                readonly max: 1;
                readonly type: "pm:Range";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractMetricDescriptor";
            readonly text: false;
        };
        readonly "pm:DistributionSampleArrayMetricState": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "StateVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "DescriptorHandle";
                readonly required: true;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "ActivationState";
                readonly required: false;
                readonly type: "pm:ComponentActivation";
            }, {
                readonly name: "ActiveDeterminationPeriod";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "LifeTimePeriod";
                readonly required: false;
                readonly type: "xsd:duration";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "BodySite";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "PhysicalConnector";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:PhysicalConnectorInfo";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "MetricValue";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:SampleArrayValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "PhysiologicalRange";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:Range";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractMetricState";
            readonly text: false;
        };
        readonly "pm:OperationRef": {
            readonly kind: "simple";
            readonly list: "pm:HandleRef";
        };
        readonly "pm:ScoDescriptor": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Handle";
                readonly required: true;
                readonly type: "pm:Handle";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SafetyClassification";
                readonly required: false;
                readonly type: "pm:SafetyClassification";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Type";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "ProductionSpecification";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:AbstractDeviceComponentDescriptor_ProductionSpecification";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Operation";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:AbstractOperationDescriptor";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractDeviceComponentDescriptor";
            readonly text: false;
        };
        readonly "pm:ScoState": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "StateVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "DescriptorHandle";
                readonly required: true;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "ActivationState";
                readonly required: false;
                readonly type: "pm:ComponentActivation";
            }, {
                readonly name: "OperatingHours";
                readonly required: false;
                readonly type: "xsd:unsignedInt";
            }, {
                readonly name: "OperatingCycles";
                readonly required: false;
                readonly type: "xsd:int";
            }, {
                readonly name: "InvocationRequested";
                readonly required: false;
                readonly type: "pm:OperationRef";
            }, {
                readonly name: "InvocationRequired";
                readonly required: false;
                readonly type: "pm:OperationRef";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "CalibrationInfo";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CalibrationInfo";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "NextCalibration";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CalibrationInfo";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "PhysicalConnector";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:PhysicalConnectorInfo";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "OperationGroup";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:ScoState_OperationGroup";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractDeviceComponentState";
            readonly text: false;
        };
        readonly "pm:ScoState_OperationGroup": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "OperatingMode";
                readonly required: false;
                readonly type: "pm:OperatingMode";
            }, {
                readonly name: "Operations";
                readonly required: false;
                readonly type: "pm:OperationRef";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Type";
                readonly min: 1;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
        };
        readonly "pm:AbstractOperationDescriptor": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Handle";
                readonly required: true;
                readonly type: "pm:Handle";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SafetyClassification";
                readonly required: false;
                readonly type: "pm:SafetyClassification";
            }, {
                readonly name: "OperationTarget";
                readonly required: true;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "MaxTimeToFinish";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "InvocationEffectiveTimeout";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "Retriggerable";
                readonly required: false;
                readonly type: "xsd:boolean";
            }, {
                readonly name: "AccessLevel";
                readonly required: false;
                readonly type: "pm:AbstractOperationDescriptor_AccessLevel";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Type";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractDescriptor";
            readonly text: false;
        };
        readonly "pm:AbstractOperationDescriptor_AccessLevel": {
            readonly kind: "simple";
            readonly base: "xsd:string";
            readonly enum: readonly ["Usr", "CSUsr", "RO", "SP", "Oth"];
        };
        readonly "pm:AbstractSetStateOperationDescriptor": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Handle";
                readonly required: true;
                readonly type: "pm:Handle";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SafetyClassification";
                readonly required: false;
                readonly type: "pm:SafetyClassification";
            }, {
                readonly name: "OperationTarget";
                readonly required: true;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "MaxTimeToFinish";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "InvocationEffectiveTimeout";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "Retriggerable";
                readonly required: false;
                readonly type: "xsd:boolean";
            }, {
                readonly name: "AccessLevel";
                readonly required: false;
                readonly type: "pm:AbstractOperationDescriptor_AccessLevel";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Type";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "ModifiableData";
                readonly min: 0;
                readonly max: null;
                readonly type: "xsd:string";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractOperationDescriptor";
            readonly text: false;
        };
        readonly "pm:OperatingMode": {
            readonly kind: "simple";
            readonly base: "xsd:string";
            readonly enum: readonly ["Dis", "En", "NA"];
        };
        readonly "pm:AbstractOperationState": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "StateVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "DescriptorHandle";
                readonly required: true;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "OperatingMode";
                readonly required: true;
                readonly type: "pm:OperatingMode";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }];
            readonly base: "pm:AbstractState";
            readonly text: false;
        };
        readonly "pm:SetValueOperationDescriptor": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Handle";
                readonly required: true;
                readonly type: "pm:Handle";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SafetyClassification";
                readonly required: false;
                readonly type: "pm:SafetyClassification";
            }, {
                readonly name: "OperationTarget";
                readonly required: true;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "MaxTimeToFinish";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "InvocationEffectiveTimeout";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "Retriggerable";
                readonly required: false;
                readonly type: "xsd:boolean";
            }, {
                readonly name: "AccessLevel";
                readonly required: false;
                readonly type: "pm:AbstractOperationDescriptor_AccessLevel";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Type";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractOperationDescriptor";
            readonly text: false;
        };
        readonly "pm:SetValueOperationState": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "StateVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "DescriptorHandle";
                readonly required: true;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "OperatingMode";
                readonly required: true;
                readonly type: "pm:OperatingMode";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "AllowedRange";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:Range";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractOperationState";
            readonly text: false;
        };
        readonly "pm:SetStringOperationDescriptor": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Handle";
                readonly required: true;
                readonly type: "pm:Handle";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SafetyClassification";
                readonly required: false;
                readonly type: "pm:SafetyClassification";
            }, {
                readonly name: "OperationTarget";
                readonly required: true;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "MaxTimeToFinish";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "InvocationEffectiveTimeout";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "Retriggerable";
                readonly required: false;
                readonly type: "xsd:boolean";
            }, {
                readonly name: "AccessLevel";
                readonly required: false;
                readonly type: "pm:AbstractOperationDescriptor_AccessLevel";
            }, {
                readonly name: "MaxLength";
                readonly required: false;
                readonly type: "xsd:unsignedLong";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Type";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractOperationDescriptor";
            readonly text: false;
        };
        readonly "pm:SetStringOperationState": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "StateVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "DescriptorHandle";
                readonly required: true;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "OperatingMode";
                readonly required: true;
                readonly type: "pm:OperatingMode";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "AllowedValues";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:SetStringOperationState_AllowedValues";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractOperationState";
            readonly text: false;
        };
        readonly "pm:SetStringOperationState_AllowedValues": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Value";
                readonly min: 1;
                readonly max: null;
                readonly type: "xsd:string";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
        };
        readonly "pm:ActivateOperationDescriptor": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Handle";
                readonly required: true;
                readonly type: "pm:Handle";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SafetyClassification";
                readonly required: false;
                readonly type: "pm:SafetyClassification";
            }, {
                readonly name: "OperationTarget";
                readonly required: true;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "MaxTimeToFinish";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "InvocationEffectiveTimeout";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "Retriggerable";
                readonly required: false;
                readonly type: "xsd:boolean";
            }, {
                readonly name: "AccessLevel";
                readonly required: false;
                readonly type: "pm:AbstractOperationDescriptor_AccessLevel";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Type";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "ModifiableData";
                readonly min: 0;
                readonly max: null;
                readonly type: "xsd:string";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Argument";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:ActivateOperationDescriptor_Argument";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractSetStateOperationDescriptor";
            readonly text: false;
        };
        readonly "pm:ActivateOperationDescriptor_Argument": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "ArgName";
                readonly min: 1;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Arg";
                readonly min: 1;
                readonly max: 1;
                readonly type: "xsd:QName";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
        };
        readonly "pm:ActivateOperationState": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "StateVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "DescriptorHandle";
                readonly required: true;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "OperatingMode";
                readonly required: true;
                readonly type: "pm:OperatingMode";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }];
            readonly base: "pm:AbstractOperationState";
            readonly text: false;
        };
        readonly "pm:SetContextStateOperationDescriptor": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Handle";
                readonly required: true;
                readonly type: "pm:Handle";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SafetyClassification";
                readonly required: false;
                readonly type: "pm:SafetyClassification";
            }, {
                readonly name: "OperationTarget";
                readonly required: true;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "MaxTimeToFinish";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "InvocationEffectiveTimeout";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "Retriggerable";
                readonly required: false;
                readonly type: "xsd:boolean";
            }, {
                readonly name: "AccessLevel";
                readonly required: false;
                readonly type: "pm:AbstractOperationDescriptor_AccessLevel";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Type";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "ModifiableData";
                readonly min: 0;
                readonly max: null;
                readonly type: "xsd:string";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractSetStateOperationDescriptor";
            readonly text: false;
        };
        readonly "pm:SetContextStateOperationState": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "StateVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "DescriptorHandle";
                readonly required: true;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "OperatingMode";
                readonly required: true;
                readonly type: "pm:OperatingMode";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }];
            readonly base: "pm:AbstractOperationState";
            readonly text: false;
        };
        readonly "pm:SetMetricStateOperationDescriptor": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Handle";
                readonly required: true;
                readonly type: "pm:Handle";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SafetyClassification";
                readonly required: false;
                readonly type: "pm:SafetyClassification";
            }, {
                readonly name: "OperationTarget";
                readonly required: true;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "MaxTimeToFinish";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "InvocationEffectiveTimeout";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "Retriggerable";
                readonly required: false;
                readonly type: "xsd:boolean";
            }, {
                readonly name: "AccessLevel";
                readonly required: false;
                readonly type: "pm:AbstractOperationDescriptor_AccessLevel";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Type";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "ModifiableData";
                readonly min: 0;
                readonly max: null;
                readonly type: "xsd:string";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractSetStateOperationDescriptor";
            readonly text: false;
        };
        readonly "pm:SetMetricStateOperationState": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "StateVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "DescriptorHandle";
                readonly required: true;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "OperatingMode";
                readonly required: true;
                readonly type: "pm:OperatingMode";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }];
            readonly base: "pm:AbstractOperationState";
            readonly text: false;
        };
        readonly "pm:SetComponentStateOperationDescriptor": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Handle";
                readonly required: true;
                readonly type: "pm:Handle";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SafetyClassification";
                readonly required: false;
                readonly type: "pm:SafetyClassification";
            }, {
                readonly name: "OperationTarget";
                readonly required: true;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "MaxTimeToFinish";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "InvocationEffectiveTimeout";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "Retriggerable";
                readonly required: false;
                readonly type: "xsd:boolean";
            }, {
                readonly name: "AccessLevel";
                readonly required: false;
                readonly type: "pm:AbstractOperationDescriptor_AccessLevel";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Type";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "ModifiableData";
                readonly min: 0;
                readonly max: null;
                readonly type: "xsd:string";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractSetStateOperationDescriptor";
            readonly text: false;
        };
        readonly "pm:SetComponentStateOperationState": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "StateVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "DescriptorHandle";
                readonly required: true;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "OperatingMode";
                readonly required: true;
                readonly type: "pm:OperatingMode";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }];
            readonly base: "pm:AbstractOperationState";
            readonly text: false;
        };
        readonly "pm:SetAlertStateOperationDescriptor": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Handle";
                readonly required: true;
                readonly type: "pm:Handle";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SafetyClassification";
                readonly required: false;
                readonly type: "pm:SafetyClassification";
            }, {
                readonly name: "OperationTarget";
                readonly required: true;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "MaxTimeToFinish";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "InvocationEffectiveTimeout";
                readonly required: false;
                readonly type: "xsd:duration";
            }, {
                readonly name: "Retriggerable";
                readonly required: false;
                readonly type: "xsd:boolean";
            }, {
                readonly name: "AccessLevel";
                readonly required: false;
                readonly type: "pm:AbstractOperationDescriptor_AccessLevel";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Type";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "ModifiableData";
                readonly min: 0;
                readonly max: null;
                readonly type: "xsd:string";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractSetStateOperationDescriptor";
            readonly text: false;
        };
        readonly "pm:SetAlertStateOperationState": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "StateVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "DescriptorHandle";
                readonly required: true;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "OperatingMode";
                readonly required: true;
                readonly type: "pm:OperatingMode";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }];
            readonly base: "pm:AbstractOperationState";
            readonly text: false;
        };
        readonly "pm:TimeZone": {
            readonly kind: "simple";
            readonly base: "xsd:string";
        };
        readonly "pm:ClockDescriptor": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Handle";
                readonly required: true;
                readonly type: "pm:Handle";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SafetyClassification";
                readonly required: false;
                readonly type: "pm:SafetyClassification";
            }, {
                readonly name: "Resolution";
                readonly required: false;
                readonly type: "xsd:duration";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Type";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "ProductionSpecification";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:AbstractDeviceComponentDescriptor_ProductionSpecification";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "TimeProtocol";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractDeviceComponentDescriptor";
            readonly text: false;
        };
        readonly "pm:ClockState": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "StateVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "DescriptorHandle";
                readonly required: true;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "ActivationState";
                readonly required: false;
                readonly type: "pm:ComponentActivation";
            }, {
                readonly name: "OperatingHours";
                readonly required: false;
                readonly type: "xsd:unsignedInt";
            }, {
                readonly name: "OperatingCycles";
                readonly required: false;
                readonly type: "xsd:int";
            }, {
                readonly name: "DateAndTime";
                readonly required: false;
                readonly type: "pm:Timestamp";
            }, {
                readonly name: "RemoteSync";
                readonly required: true;
                readonly type: "xsd:boolean";
            }, {
                readonly name: "Accuracy";
                readonly required: false;
                readonly type: "xsd:decimal";
            }, {
                readonly name: "LastSet";
                readonly required: false;
                readonly type: "pm:Timestamp";
            }, {
                readonly name: "TimeZone";
                readonly required: false;
                readonly type: "pm:TimeZone";
            }, {
                readonly name: "CriticalUse";
                readonly required: false;
                readonly type: "xsd:boolean";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "CalibrationInfo";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CalibrationInfo";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "NextCalibration";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CalibrationInfo";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "PhysicalConnector";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:PhysicalConnectorInfo";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "ActiveSyncProtocol";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "ReferenceSource";
                readonly min: 0;
                readonly max: null;
                readonly type: "xsd:string";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractDeviceComponentState";
            readonly text: false;
        };
        readonly "pm:BatteryDescriptor": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Handle";
                readonly required: true;
                readonly type: "pm:Handle";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SafetyClassification";
                readonly required: false;
                readonly type: "pm:SafetyClassification";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Type";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "ProductionSpecification";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:AbstractDeviceComponentDescriptor_ProductionSpecification";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "CapacityFullCharge";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:Measurement";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "CapacitySpecified";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:Measurement";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "VoltageSpecified";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:Measurement";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractDeviceComponentDescriptor";
            readonly text: false;
        };
        readonly "pm:BatteryState": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "StateVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "DescriptorHandle";
                readonly required: true;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "ActivationState";
                readonly required: false;
                readonly type: "pm:ComponentActivation";
            }, {
                readonly name: "OperatingHours";
                readonly required: false;
                readonly type: "xsd:unsignedInt";
            }, {
                readonly name: "OperatingCycles";
                readonly required: false;
                readonly type: "xsd:int";
            }, {
                readonly name: "ChargeStatus";
                readonly required: false;
                readonly type: "pm:BatteryState_ChargeStatus";
            }, {
                readonly name: "ChargeCycles";
                readonly required: false;
                readonly type: "xsd:unsignedInt";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "CalibrationInfo";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CalibrationInfo";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "NextCalibration";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CalibrationInfo";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "PhysicalConnector";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:PhysicalConnectorInfo";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "CapacityRemaining";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:Measurement";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Voltage";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:Measurement";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Current";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:Measurement";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Temperature";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:Measurement";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "RemainingBatteryTime";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:Measurement";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractDeviceComponentState";
            readonly text: false;
        };
        readonly "pm:BatteryState_ChargeStatus": {
            readonly kind: "simple";
            readonly base: "xsd:string";
            readonly enum: readonly ["Ful", "ChB", "DisChB", "DEB"];
        };
        readonly "pm:SystemContextDescriptor": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Handle";
                readonly required: true;
                readonly type: "pm:Handle";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SafetyClassification";
                readonly required: false;
                readonly type: "pm:SafetyClassification";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Type";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "ProductionSpecification";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:AbstractDeviceComponentDescriptor_ProductionSpecification";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "PatientContext";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:PatientContextDescriptor";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "LocationContext";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:LocationContextDescriptor";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "EnsembleContext";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:EnsembleContextDescriptor";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "OperatorContext";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:OperatorContextDescriptor";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "WorkflowContext";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:WorkflowContextDescriptor";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "MeansContext";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:MeansContextDescriptor";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractDeviceComponentDescriptor";
            readonly text: false;
        };
        readonly "pm:SystemContextState": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "StateVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "DescriptorHandle";
                readonly required: true;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "ActivationState";
                readonly required: false;
                readonly type: "pm:ComponentActivation";
            }, {
                readonly name: "OperatingHours";
                readonly required: false;
                readonly type: "xsd:unsignedInt";
            }, {
                readonly name: "OperatingCycles";
                readonly required: false;
                readonly type: "xsd:int";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "CalibrationInfo";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CalibrationInfo";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "NextCalibration";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CalibrationInfo";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "PhysicalConnector";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:PhysicalConnectorInfo";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractDeviceComponentState";
            readonly text: false;
        };
        readonly "pm:AbstractContextDescriptor": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Handle";
                readonly required: true;
                readonly type: "pm:Handle";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SafetyClassification";
                readonly required: false;
                readonly type: "pm:SafetyClassification";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Type";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractDescriptor";
            readonly text: false;
        };
        readonly "pm:ContextAssociation": {
            readonly kind: "simple";
            readonly base: "xsd:string";
            readonly enum: readonly ["No", "Pre", "Assoc", "Dis"];
        };
        readonly "pm:AbstractContextState": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "StateVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "DescriptorHandle";
                readonly required: true;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "Handle";
                readonly required: true;
                readonly type: "pm:Handle";
            }, {
                readonly name: "ContextAssociation";
                readonly required: false;
                readonly type: "pm:ContextAssociation";
            }, {
                readonly name: "BindingMdibVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "UnbindingMdibVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "BindingStartTime";
                readonly required: false;
                readonly type: "pm:Timestamp";
            }, {
                readonly name: "BindingEndTime";
                readonly required: false;
                readonly type: "pm:Timestamp";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Category";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Validator";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:InstanceIdentifier";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Identification";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:InstanceIdentifier";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractMultiState";
            readonly text: false;
        };
        readonly "pm:BaseDemographics": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Givenname";
                readonly min: 0;
                readonly max: 1;
                readonly type: "xsd:string";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Middlename";
                readonly min: 0;
                readonly max: null;
                readonly type: "xsd:string";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Familyname";
                readonly min: 0;
                readonly max: 1;
                readonly type: "xsd:string";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Birthname";
                readonly min: 0;
                readonly max: 1;
                readonly type: "xsd:string";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Title";
                readonly min: 0;
                readonly max: 1;
                readonly type: "xsd:string";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
        };
        readonly "pm:PersonReference": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Identification";
                readonly min: 1;
                readonly max: null;
                readonly type: "pm:InstanceIdentifier";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Name";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:BaseDemographics";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
        };
        readonly "pm:LocationDetail": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "PoC";
                readonly required: false;
                readonly type: "xsd:string";
            }, {
                readonly name: "Room";
                readonly required: false;
                readonly type: "xsd:string";
            }, {
                readonly name: "Bed";
                readonly required: false;
                readonly type: "xsd:string";
            }, {
                readonly name: "Facility";
                readonly required: false;
                readonly type: "xsd:string";
            }, {
                readonly name: "Building";
                readonly required: false;
                readonly type: "xsd:string";
            }, {
                readonly name: "Floor";
                readonly required: false;
                readonly type: "xsd:string";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }];
        };
        readonly "pm:PatientContextDescriptor": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Handle";
                readonly required: true;
                readonly type: "pm:Handle";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SafetyClassification";
                readonly required: false;
                readonly type: "pm:SafetyClassification";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Type";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractContextDescriptor";
            readonly text: false;
        };
        readonly "pm:Sex": {
            readonly kind: "simple";
            readonly base: "xsd:string";
            readonly enum: readonly ["Unspec", "M", "F", "Unkn"];
        };
        readonly "pm:PatientType": {
            readonly kind: "simple";
            readonly base: "xsd:string";
            readonly enum: readonly ["Unspec", "Ad", "Ado", "Ped", "Inf", "Neo", "Oth"];
        };
        readonly "pm:PatientDemographicsCoreData": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Givenname";
                readonly min: 0;
                readonly max: 1;
                readonly type: "xsd:string";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Middlename";
                readonly min: 0;
                readonly max: null;
                readonly type: "xsd:string";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Familyname";
                readonly min: 0;
                readonly max: 1;
                readonly type: "xsd:string";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Birthname";
                readonly min: 0;
                readonly max: 1;
                readonly type: "xsd:string";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Title";
                readonly min: 0;
                readonly max: 1;
                readonly type: "xsd:string";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Sex";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:Sex";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "PatientType";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:PatientType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "DateOfBirth";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:PatientDemographicsCoreData_DateOfBirth";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Height";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:Measurement";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Weight";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:Measurement";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Race";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:BaseDemographics";
            readonly text: false;
        };
        readonly "pm:PatientDemographicsCoreData_DateOfBirth": {
            readonly kind: "simple";
            readonly union: readonly ["xsd:dateTime", "xsd:date", "xsd:gYearMonth", "xsd:gYear"];
        };
        readonly "pm:NeonatalPatientDemographicsCoreData": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Givenname";
                readonly min: 0;
                readonly max: 1;
                readonly type: "xsd:string";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Middlename";
                readonly min: 0;
                readonly max: null;
                readonly type: "xsd:string";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Familyname";
                readonly min: 0;
                readonly max: 1;
                readonly type: "xsd:string";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Birthname";
                readonly min: 0;
                readonly max: 1;
                readonly type: "xsd:string";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Title";
                readonly min: 0;
                readonly max: 1;
                readonly type: "xsd:string";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Sex";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:Sex";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "PatientType";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:PatientType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "DateOfBirth";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:PatientDemographicsCoreData_DateOfBirth";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Height";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:Measurement";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Weight";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:Measurement";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Race";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "GestationalAge";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:Measurement";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "BirthLength";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:Measurement";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "BirthWeight";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:Measurement";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "HeadCircumference";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:Measurement";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Mother";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:PersonReference";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:PatientDemographicsCoreData";
            readonly text: false;
        };
        readonly "pm:PatientContextState": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "StateVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "DescriptorHandle";
                readonly required: true;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "Handle";
                readonly required: true;
                readonly type: "pm:Handle";
            }, {
                readonly name: "ContextAssociation";
                readonly required: false;
                readonly type: "pm:ContextAssociation";
            }, {
                readonly name: "BindingMdibVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "UnbindingMdibVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "BindingStartTime";
                readonly required: false;
                readonly type: "pm:Timestamp";
            }, {
                readonly name: "BindingEndTime";
                readonly required: false;
                readonly type: "pm:Timestamp";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Category";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Validator";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:InstanceIdentifier";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Identification";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:InstanceIdentifier";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "CoreData";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:PatientDemographicsCoreData";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractContextState";
            readonly text: false;
        };
        readonly "pm:LocationContextDescriptor": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Handle";
                readonly required: true;
                readonly type: "pm:Handle";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SafetyClassification";
                readonly required: false;
                readonly type: "pm:SafetyClassification";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Type";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractContextDescriptor";
            readonly text: false;
        };
        readonly "pm:LocationContextState": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "StateVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "DescriptorHandle";
                readonly required: true;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "Handle";
                readonly required: true;
                readonly type: "pm:Handle";
            }, {
                readonly name: "ContextAssociation";
                readonly required: false;
                readonly type: "pm:ContextAssociation";
            }, {
                readonly name: "BindingMdibVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "UnbindingMdibVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "BindingStartTime";
                readonly required: false;
                readonly type: "pm:Timestamp";
            }, {
                readonly name: "BindingEndTime";
                readonly required: false;
                readonly type: "pm:Timestamp";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Category";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Validator";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:InstanceIdentifier";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Identification";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:InstanceIdentifier";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "LocationDetail";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:LocationDetail";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractContextState";
            readonly text: false;
        };
        readonly "pm:WorkflowContextDescriptor": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Handle";
                readonly required: true;
                readonly type: "pm:Handle";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SafetyClassification";
                readonly required: false;
                readonly type: "pm:SafetyClassification";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Type";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractContextDescriptor";
            readonly text: false;
        };
        readonly "pm:ClinicalInfo": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Type";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Code";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Criticality";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:ClinicalInfo_Criticality";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Description";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:LocalizedText";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "RelatedMeasurement";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:ClinicalInfo_RelatedMeasurement";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
        };
        readonly "pm:ClinicalInfo_Criticality": {
            readonly kind: "simple";
            readonly base: "xsd:string";
            readonly enum: readonly ["Lo", "Hi"];
        };
        readonly "pm:ClinicalInfo_RelatedMeasurement": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Validity";
                readonly required: false;
                readonly type: "pm:MeasurementValidity";
            }];
            readonly elements: readonly [{
                readonly name: "Value";
                readonly min: 1;
                readonly max: 1;
                readonly type: "pm:Measurement";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "ReferenceRange";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:ClinicalInfo_RelatedMeasurement_ReferenceRange";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
        };
        readonly "pm:ClinicalInfo_RelatedMeasurement_ReferenceRange": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Range";
                readonly min: 1;
                readonly max: 1;
                readonly type: "pm:Range";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Meaning";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
        };
        readonly "pm:ImagingProcedure": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "AccessionIdentifier";
                readonly min: 1;
                readonly max: 1;
                readonly type: "pm:InstanceIdentifier";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "RequestedProcedureId";
                readonly min: 1;
                readonly max: 1;
                readonly type: "pm:InstanceIdentifier";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "StudyInstanceUid";
                readonly min: 1;
                readonly max: 1;
                readonly type: "pm:InstanceIdentifier";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "ScheduledProcedureStepId";
                readonly min: 1;
                readonly max: 1;
                readonly type: "pm:InstanceIdentifier";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Modality";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "ProtocolCode";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
        };
        readonly "pm:LocationReference": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Identification";
                readonly min: 1;
                readonly max: null;
                readonly type: "pm:InstanceIdentifier";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "LocationDetail";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:LocationDetail";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
        };
        readonly "pm:OrderDetail": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Start";
                readonly min: 0;
                readonly max: 1;
                readonly type: "xsd:dateTime";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "End";
                readonly min: 0;
                readonly max: 1;
                readonly type: "xsd:dateTime";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Performer";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:PersonParticipation";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Service";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "ImagingProcedure";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:ImagingProcedure";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
        };
        readonly "pm:PersonParticipation": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Identification";
                readonly min: 1;
                readonly max: null;
                readonly type: "pm:InstanceIdentifier";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Name";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:BaseDemographics";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Role";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:PersonReference";
            readonly text: false;
        };
        readonly "pm:WorkflowContextState": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "StateVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "DescriptorHandle";
                readonly required: true;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "Handle";
                readonly required: true;
                readonly type: "pm:Handle";
            }, {
                readonly name: "ContextAssociation";
                readonly required: false;
                readonly type: "pm:ContextAssociation";
            }, {
                readonly name: "BindingMdibVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "UnbindingMdibVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "BindingStartTime";
                readonly required: false;
                readonly type: "pm:Timestamp";
            }, {
                readonly name: "BindingEndTime";
                readonly required: false;
                readonly type: "pm:Timestamp";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Category";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Validator";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:InstanceIdentifier";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Identification";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:InstanceIdentifier";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "WorkflowDetail";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:WorkflowContextState_WorkflowDetail";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractContextState";
            readonly text: false;
        };
        readonly "pm:WorkflowContextState_WorkflowDetail": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Patient";
                readonly min: 1;
                readonly max: 1;
                readonly type: "pm:PersonReference";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "AssignedLocation";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:LocationReference";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "VisitNumber";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:InstanceIdentifier";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "DangerCode";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "RelevantClinicalInfo";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:ClinicalInfo";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "RequestedOrderDetail";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:WorkflowContextState_WorkflowDetail_RequestedOrderDetail";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "PerformedOrderDetail";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:WorkflowContextState_WorkflowDetail_PerformedOrderDetail";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
        };
        readonly "pm:WorkflowContextState_WorkflowDetail_RequestedOrderDetail": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Start";
                readonly min: 0;
                readonly max: 1;
                readonly type: "xsd:dateTime";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "End";
                readonly min: 0;
                readonly max: 1;
                readonly type: "xsd:dateTime";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Performer";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:PersonParticipation";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Service";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "ImagingProcedure";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:ImagingProcedure";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "ReferringPhysician";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:PersonReference";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "RequestingPhysician";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:PersonReference";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "PlacerOrderNumber";
                readonly min: 1;
                readonly max: 1;
                readonly type: "pm:InstanceIdentifier";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:OrderDetail";
            readonly text: false;
        };
        readonly "pm:WorkflowContextState_WorkflowDetail_PerformedOrderDetail": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Start";
                readonly min: 0;
                readonly max: 1;
                readonly type: "xsd:dateTime";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "End";
                readonly min: 0;
                readonly max: 1;
                readonly type: "xsd:dateTime";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Performer";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:PersonParticipation";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Service";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "ImagingProcedure";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:ImagingProcedure";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "FillerOrderNumber";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:InstanceIdentifier";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "ResultingClinicalInfo";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:ClinicalInfo";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:OrderDetail";
            readonly text: false;
        };
        readonly "pm:OperatorContextDescriptor": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Handle";
                readonly required: true;
                readonly type: "pm:Handle";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SafetyClassification";
                readonly required: false;
                readonly type: "pm:SafetyClassification";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Type";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractContextDescriptor";
            readonly text: false;
        };
        readonly "pm:OperatorContextState": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "StateVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "DescriptorHandle";
                readonly required: true;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "Handle";
                readonly required: true;
                readonly type: "pm:Handle";
            }, {
                readonly name: "ContextAssociation";
                readonly required: false;
                readonly type: "pm:ContextAssociation";
            }, {
                readonly name: "BindingMdibVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "UnbindingMdibVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "BindingStartTime";
                readonly required: false;
                readonly type: "pm:Timestamp";
            }, {
                readonly name: "BindingEndTime";
                readonly required: false;
                readonly type: "pm:Timestamp";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Category";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Validator";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:InstanceIdentifier";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Identification";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:InstanceIdentifier";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "OperatorDetails";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:BaseDemographics";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractContextState";
            readonly text: false;
        };
        readonly "pm:MeansContextDescriptor": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Handle";
                readonly required: true;
                readonly type: "pm:Handle";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SafetyClassification";
                readonly required: false;
                readonly type: "pm:SafetyClassification";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Type";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractContextDescriptor";
            readonly text: false;
        };
        readonly "pm:MeansContextState": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "StateVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "DescriptorHandle";
                readonly required: true;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "Handle";
                readonly required: true;
                readonly type: "pm:Handle";
            }, {
                readonly name: "ContextAssociation";
                readonly required: false;
                readonly type: "pm:ContextAssociation";
            }, {
                readonly name: "BindingMdibVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "UnbindingMdibVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "BindingStartTime";
                readonly required: false;
                readonly type: "pm:Timestamp";
            }, {
                readonly name: "BindingEndTime";
                readonly required: false;
                readonly type: "pm:Timestamp";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Category";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Validator";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:InstanceIdentifier";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Identification";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:InstanceIdentifier";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractContextState";
            readonly text: false;
        };
        readonly "pm:EnsembleContextDescriptor": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Handle";
                readonly required: true;
                readonly type: "pm:Handle";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SafetyClassification";
                readonly required: false;
                readonly type: "pm:SafetyClassification";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Type";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractContextDescriptor";
            readonly text: false;
        };
        readonly "pm:EnsembleContextState": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "StateVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "DescriptorHandle";
                readonly required: true;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "DescriptorVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "Handle";
                readonly required: true;
                readonly type: "pm:Handle";
            }, {
                readonly name: "ContextAssociation";
                readonly required: false;
                readonly type: "pm:ContextAssociation";
            }, {
                readonly name: "BindingMdibVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "UnbindingMdibVersion";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "BindingStartTime";
                readonly required: false;
                readonly type: "pm:Timestamp";
            }, {
                readonly name: "BindingEndTime";
                readonly required: false;
                readonly type: "pm:Timestamp";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Category";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Validator";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:InstanceIdentifier";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }, {
                readonly name: "Identification";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:InstanceIdentifier";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly base: "pm:AbstractContextState";
            readonly text: false;
        };
        readonly "pm:ContainmentTree": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "HandleRef";
                readonly required: false;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "ParentHandleRef";
                readonly required: false;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "EntryType";
                readonly required: false;
                readonly type: "xsd:QName";
            }, {
                readonly name: "ChildrenCount";
                readonly required: false;
                readonly type: "xsd:int";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Entry";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:ContainmentTreeEntry";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly groups: readonly ["pm:ContainmentTreeInfo"];
        };
        readonly "pm:ContainmentTreeEntry": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "HandleRef";
                readonly required: false;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "ParentHandleRef";
                readonly required: false;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "EntryType";
                readonly required: false;
                readonly type: "xsd:QName";
            }, {
                readonly name: "ChildrenCount";
                readonly required: false;
                readonly type: "xsd:int";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Type";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
            }];
            readonly groups: readonly ["pm:ContainmentTreeInfo"];
        };
        readonly "msg:TransactionId": {
            readonly kind: "simple";
            readonly base: "xsd:unsignedInt";
        };
        readonly "msg:InvocationState": {
            readonly kind: "simple";
            readonly base: "xsd:string";
            readonly enum: readonly ["Wait", "Start", "Cnclld", "CnclldMan", "Fin", "FinMod", "Fail"];
        };
        readonly "msg:InvocationError": {
            readonly kind: "simple";
            readonly base: "xsd:string";
            readonly enum: readonly ["Unspec", "Unkn", "Inv", "Oth"];
        };
        readonly "msg:InvocationInfo": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "TransactionId";
                readonly min: 1;
                readonly max: 1;
                readonly type: "msg:TransactionId";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }, {
                readonly name: "InvocationState";
                readonly min: 1;
                readonly max: 1;
                readonly type: "msg:InvocationState";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }, {
                readonly name: "InvocationError";
                readonly min: 0;
                readonly max: 1;
                readonly type: "msg:InvocationError";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }, {
                readonly name: "InvocationErrorMessage";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:LocalizedText";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
        };
        readonly "msg:AbstractGet": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }];
        };
        readonly "msg:AbstractGetResponse": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "MdibVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SequenceId";
                readonly required: true;
                readonly type: "xsd:anyURI";
            }, {
                readonly name: "InstanceId";
                readonly required: false;
                readonly type: "xsd:unsignedLong";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }];
            readonly groups: readonly ["pm:MdibVersionGroup"];
        };
        readonly "msg:AbstractReportPart": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "SourceMds";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:HandleRef";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
        };
        readonly "msg:AbstractReport": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "MdibVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SequenceId";
                readonly required: true;
                readonly type: "xsd:anyURI";
            }, {
                readonly name: "InstanceId";
                readonly required: false;
                readonly type: "xsd:unsignedLong";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }];
            readonly groups: readonly ["pm:MdibVersionGroup"];
        };
        readonly "msg:AbstractSet": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "OperationHandleRef";
                readonly min: 1;
                readonly max: 1;
                readonly type: "pm:HandleRef";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
        };
        readonly "msg:AbstractSetResponse": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "MdibVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SequenceId";
                readonly required: true;
                readonly type: "xsd:anyURI";
            }, {
                readonly name: "InstanceId";
                readonly required: false;
                readonly type: "xsd:unsignedLong";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "InvocationInfo";
                readonly min: 1;
                readonly max: 1;
                readonly type: "msg:InvocationInfo";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly groups: readonly ["pm:MdibVersionGroup"];
        };
        readonly "msg:GetMdib": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }];
            readonly base: "msg:AbstractGet";
            readonly text: false;
        };
        readonly "msg:GetMdibResponse": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "MdibVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SequenceId";
                readonly required: true;
                readonly type: "xsd:anyURI";
            }, {
                readonly name: "InstanceId";
                readonly required: false;
                readonly type: "xsd:unsignedLong";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Mdib";
                readonly min: 1;
                readonly max: 1;
                readonly type: "pm:Mdib";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractGetResponse";
            readonly text: false;
        };
        readonly "msg:GetMdDescription": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "HandleRef";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:HandleRef";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractGet";
            readonly text: false;
        };
        readonly "msg:GetMdDescriptionResponse": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "MdibVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SequenceId";
                readonly required: true;
                readonly type: "xsd:anyURI";
            }, {
                readonly name: "InstanceId";
                readonly required: false;
                readonly type: "xsd:unsignedLong";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "MdDescription";
                readonly min: 1;
                readonly max: 1;
                readonly type: "pm:MdDescription";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractGetResponse";
            readonly text: false;
        };
        readonly "msg:GetMdState": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "HandleRef";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:HandleRef";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractGet";
            readonly text: false;
        };
        readonly "msg:GetMdStateResponse": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "MdibVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SequenceId";
                readonly required: true;
                readonly type: "xsd:anyURI";
            }, {
                readonly name: "InstanceId";
                readonly required: false;
                readonly type: "xsd:unsignedLong";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "MdState";
                readonly min: 1;
                readonly max: 1;
                readonly type: "pm:MdState";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractGetResponse";
            readonly text: false;
        };
        readonly "msg:GetContextStates": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "HandleRef";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:HandleRef";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractGet";
            readonly text: false;
        };
        readonly "msg:GetContextStatesResponse": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "MdibVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SequenceId";
                readonly required: true;
                readonly type: "xsd:anyURI";
            }, {
                readonly name: "InstanceId";
                readonly required: false;
                readonly type: "xsd:unsignedLong";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "ContextState";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:AbstractContextState";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractGetResponse";
            readonly text: false;
        };
        readonly "msg:GetContextStatesByIdentification": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "ContextType";
                readonly required: false;
                readonly type: "xsd:QName";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Identification";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:InstanceIdentifier";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractGet";
            readonly text: false;
        };
        readonly "msg:GetContextStatesByIdentificationResponse": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "MdibVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SequenceId";
                readonly required: true;
                readonly type: "xsd:anyURI";
            }, {
                readonly name: "InstanceId";
                readonly required: false;
                readonly type: "xsd:unsignedLong";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "ContextState";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:AbstractContextState";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractGetResponse";
            readonly text: false;
        };
        readonly "msg:GetContextStatesByFilter": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "ContextType";
                readonly required: false;
                readonly type: "xsd:QName";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Filter";
                readonly min: 0;
                readonly max: null;
                readonly type: "xsd:string";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractGet";
            readonly text: false;
        };
        readonly "msg:GetContextStatesByFilterResponse": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "MdibVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SequenceId";
                readonly required: true;
                readonly type: "xsd:anyURI";
            }, {
                readonly name: "InstanceId";
                readonly required: false;
                readonly type: "xsd:unsignedLong";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "ContextState";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:AbstractContextState";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractGetResponse";
            readonly text: false;
        };
        readonly "msg:SetContextState": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "OperationHandleRef";
                readonly min: 1;
                readonly max: 1;
                readonly type: "pm:HandleRef";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }, {
                readonly name: "ProposedContextState";
                readonly min: 1;
                readonly max: null;
                readonly type: "pm:AbstractContextState";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractSet";
            readonly text: false;
        };
        readonly "msg:SetContextStateResponse": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "MdibVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SequenceId";
                readonly required: true;
                readonly type: "xsd:anyURI";
            }, {
                readonly name: "InstanceId";
                readonly required: false;
                readonly type: "xsd:unsignedLong";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "InvocationInfo";
                readonly min: 1;
                readonly max: 1;
                readonly type: "msg:InvocationInfo";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractSetResponse";
            readonly text: false;
        };
        readonly "msg:AbstractContextReport": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "MdibVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SequenceId";
                readonly required: true;
                readonly type: "xsd:anyURI";
            }, {
                readonly name: "InstanceId";
                readonly required: false;
                readonly type: "xsd:unsignedLong";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "ReportPart";
                readonly min: 0;
                readonly max: null;
                readonly type: "msg:AbstractContextReport_ReportPart";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractReport";
            readonly text: false;
        };
        readonly "msg:AbstractContextReport_ReportPart": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "SourceMds";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:HandleRef";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }, {
                readonly name: "ContextState";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:AbstractContextState";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractReportPart";
            readonly text: false;
        };
        readonly "msg:PeriodicContextReport": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "MdibVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SequenceId";
                readonly required: true;
                readonly type: "xsd:anyURI";
            }, {
                readonly name: "InstanceId";
                readonly required: false;
                readonly type: "xsd:unsignedLong";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "ReportPart";
                readonly min: 0;
                readonly max: null;
                readonly type: "msg:AbstractContextReport_ReportPart";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractContextReport";
            readonly text: false;
        };
        readonly "msg:EpisodicContextReport": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "MdibVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SequenceId";
                readonly required: true;
                readonly type: "xsd:anyURI";
            }, {
                readonly name: "InstanceId";
                readonly required: false;
                readonly type: "xsd:unsignedLong";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "ReportPart";
                readonly min: 0;
                readonly max: null;
                readonly type: "msg:AbstractContextReport_ReportPart";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractContextReport";
            readonly text: false;
        };
        readonly "msg:GetLocalizedText": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Ref";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:LocalizedTextRef";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }, {
                readonly name: "Version";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:ReferencedVersion";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }, {
                readonly name: "Lang";
                readonly min: 0;
                readonly max: null;
                readonly type: "xsd:language";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }, {
                readonly name: "TextWidth";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:LocalizedTextWidth";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }, {
                readonly name: "NumberOfLines";
                readonly min: 0;
                readonly max: null;
                readonly type: "xsd:integer";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractGet";
            readonly text: false;
        };
        readonly "msg:GetLocalizedTextResponse": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "MdibVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SequenceId";
                readonly required: true;
                readonly type: "xsd:anyURI";
            }, {
                readonly name: "InstanceId";
                readonly required: false;
                readonly type: "xsd:unsignedLong";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Text";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:LocalizedText";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractGetResponse";
            readonly text: false;
        };
        readonly "msg:GetSupportedLanguages": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }];
            readonly base: "msg:AbstractGet";
            readonly text: false;
        };
        readonly "msg:GetSupportedLanguagesResponse": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "MdibVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SequenceId";
                readonly required: true;
                readonly type: "xsd:anyURI";
            }, {
                readonly name: "InstanceId";
                readonly required: false;
                readonly type: "xsd:unsignedLong";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Lang";
                readonly min: 0;
                readonly max: null;
                readonly type: "xsd:language";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractGetResponse";
            readonly text: false;
        };
        readonly "msg:VersionFrame": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Start";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }, {
                readonly name: "End";
                readonly required: false;
                readonly type: "pm:ReferencedVersion";
            }];
            readonly elements: readonly [];
        };
        readonly "msg:TimeFrame": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Start";
                readonly required: false;
                readonly type: "pm:Timestamp";
            }, {
                readonly name: "End";
                readonly required: false;
                readonly type: "pm:Timestamp";
            }];
            readonly elements: readonly [];
        };
        readonly "msg:GetDescriptorsFromArchive": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "DescriptorRevisions";
                readonly min: 0;
                readonly max: 1;
                readonly type: "msg:VersionFrame";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }, {
                readonly name: "TimeFrame";
                readonly min: 0;
                readonly max: 1;
                readonly type: "msg:TimeFrame";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }, {
                readonly name: "Handle";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:HandleRef";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractGet";
            readonly text: false;
        };
        readonly "msg:GetDescriptorsFromArchiveResponse": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "MdibVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SequenceId";
                readonly required: true;
                readonly type: "xsd:anyURI";
            }, {
                readonly name: "InstanceId";
                readonly required: false;
                readonly type: "xsd:unsignedLong";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Descriptor";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:AbstractDescriptor";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractGetResponse";
            readonly text: false;
        };
        readonly "msg:GetStatesFromArchive": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "StateRevisions";
                readonly min: 0;
                readonly max: 1;
                readonly type: "msg:VersionFrame";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }, {
                readonly name: "TimeFrame";
                readonly min: 0;
                readonly max: 1;
                readonly type: "msg:TimeFrame";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }, {
                readonly name: "Handle";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:HandleRef";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractGet";
            readonly text: false;
        };
        readonly "msg:GetStatesFromArchiveResponse": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "MdibVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SequenceId";
                readonly required: true;
                readonly type: "xsd:anyURI";
            }, {
                readonly name: "InstanceId";
                readonly required: false;
                readonly type: "xsd:unsignedLong";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "State";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:AbstractState";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractGetResponse";
            readonly text: false;
        };
        readonly "msg:SetValue": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "OperationHandleRef";
                readonly min: 1;
                readonly max: 1;
                readonly type: "pm:HandleRef";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }, {
                readonly name: "RequestedNumericValue";
                readonly min: 1;
                readonly max: 1;
                readonly type: "xsd:decimal";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractSet";
            readonly text: false;
        };
        readonly "msg:SetValueResponse": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "MdibVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SequenceId";
                readonly required: true;
                readonly type: "xsd:anyURI";
            }, {
                readonly name: "InstanceId";
                readonly required: false;
                readonly type: "xsd:unsignedLong";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "InvocationInfo";
                readonly min: 1;
                readonly max: 1;
                readonly type: "msg:InvocationInfo";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractSetResponse";
            readonly text: false;
        };
        readonly "msg:SetString": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "OperationHandleRef";
                readonly min: 1;
                readonly max: 1;
                readonly type: "pm:HandleRef";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }, {
                readonly name: "RequestedStringValue";
                readonly min: 1;
                readonly max: 1;
                readonly type: "xsd:string";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractSet";
            readonly text: false;
        };
        readonly "msg:SetStringResponse": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "MdibVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SequenceId";
                readonly required: true;
                readonly type: "xsd:anyURI";
            }, {
                readonly name: "InstanceId";
                readonly required: false;
                readonly type: "xsd:unsignedLong";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "InvocationInfo";
                readonly min: 1;
                readonly max: 1;
                readonly type: "msg:InvocationInfo";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractSetResponse";
            readonly text: false;
        };
        readonly "msg:Activate": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "OperationHandleRef";
                readonly min: 1;
                readonly max: 1;
                readonly type: "pm:HandleRef";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }, {
                readonly name: "Argument";
                readonly min: 0;
                readonly max: null;
                readonly type: "msg:Activate_Argument";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractSet";
            readonly text: false;
        };
        readonly "msg:Activate_Argument": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "ArgValue";
                readonly min: 1;
                readonly max: 1;
                readonly type: "xsd:anySimpleType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
        };
        readonly "msg:ActivateResponse": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "MdibVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SequenceId";
                readonly required: true;
                readonly type: "xsd:anyURI";
            }, {
                readonly name: "InstanceId";
                readonly required: false;
                readonly type: "xsd:unsignedLong";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "InvocationInfo";
                readonly min: 1;
                readonly max: 1;
                readonly type: "msg:InvocationInfo";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractSetResponse";
            readonly text: false;
        };
        readonly "msg:SetAlertState": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "OperationHandleRef";
                readonly min: 1;
                readonly max: 1;
                readonly type: "pm:HandleRef";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }, {
                readonly name: "ProposedAlertState";
                readonly min: 1;
                readonly max: 1;
                readonly type: "pm:AbstractAlertState";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractSet";
            readonly text: false;
        };
        readonly "msg:SetAlertStateResponse": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "MdibVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SequenceId";
                readonly required: true;
                readonly type: "xsd:anyURI";
            }, {
                readonly name: "InstanceId";
                readonly required: false;
                readonly type: "xsd:unsignedLong";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "InvocationInfo";
                readonly min: 1;
                readonly max: 1;
                readonly type: "msg:InvocationInfo";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractSetResponse";
            readonly text: false;
        };
        readonly "msg:SetComponentState": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "OperationHandleRef";
                readonly min: 1;
                readonly max: 1;
                readonly type: "pm:HandleRef";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }, {
                readonly name: "ProposedComponentState";
                readonly min: 1;
                readonly max: null;
                readonly type: "pm:AbstractDeviceComponentState";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractSet";
            readonly text: false;
        };
        readonly "msg:SetComponentStateResponse": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "MdibVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SequenceId";
                readonly required: true;
                readonly type: "xsd:anyURI";
            }, {
                readonly name: "InstanceId";
                readonly required: false;
                readonly type: "xsd:unsignedLong";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "InvocationInfo";
                readonly min: 1;
                readonly max: 1;
                readonly type: "msg:InvocationInfo";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractSetResponse";
            readonly text: false;
        };
        readonly "msg:SetMetricState": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "OperationHandleRef";
                readonly min: 1;
                readonly max: 1;
                readonly type: "pm:HandleRef";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }, {
                readonly name: "ProposedMetricState";
                readonly min: 1;
                readonly max: null;
                readonly type: "pm:AbstractMetricState";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractSet";
            readonly text: false;
        };
        readonly "msg:SetMetricStateResponse": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "MdibVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SequenceId";
                readonly required: true;
                readonly type: "xsd:anyURI";
            }, {
                readonly name: "InstanceId";
                readonly required: false;
                readonly type: "xsd:unsignedLong";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "InvocationInfo";
                readonly min: 1;
                readonly max: 1;
                readonly type: "msg:InvocationInfo";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractSetResponse";
            readonly text: false;
        };
        readonly "msg:OperationInvokedReport": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "MdibVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SequenceId";
                readonly required: true;
                readonly type: "xsd:anyURI";
            }, {
                readonly name: "InstanceId";
                readonly required: false;
                readonly type: "xsd:unsignedLong";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "ReportPart";
                readonly min: 1;
                readonly max: null;
                readonly type: "msg:OperationInvokedReport_ReportPart";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractReport";
            readonly text: false;
        };
        readonly "msg:OperationInvokedReport_ReportPart": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "OperationHandleRef";
                readonly required: true;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "OperationTarget";
                readonly required: false;
                readonly type: "pm:HandleRef";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "SourceMds";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:HandleRef";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }, {
                readonly name: "InvocationInfo";
                readonly min: 1;
                readonly max: 1;
                readonly type: "msg:InvocationInfo";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }, {
                readonly name: "InvocationSource";
                readonly min: 1;
                readonly max: 1;
                readonly type: "pm:InstanceIdentifier";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractReportPart";
            readonly text: false;
        };
        readonly "msg:GetContainmentTree": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "HandleRef";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:HandleRef";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractGet";
            readonly text: false;
        };
        readonly "msg:GetContainmentTreeResponse": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "MdibVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SequenceId";
                readonly required: true;
                readonly type: "xsd:anyURI";
            }, {
                readonly name: "InstanceId";
                readonly required: false;
                readonly type: "xsd:unsignedLong";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "ContainmentTree";
                readonly min: 1;
                readonly max: 1;
                readonly type: "pm:ContainmentTree";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractGetResponse";
            readonly text: false;
        };
        readonly "msg:GetDescriptor": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "HandleRef";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:HandleRef";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractGet";
            readonly text: false;
        };
        readonly "msg:GetDescriptorResponse": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "MdibVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SequenceId";
                readonly required: true;
                readonly type: "xsd:anyURI";
            }, {
                readonly name: "InstanceId";
                readonly required: false;
                readonly type: "xsd:unsignedLong";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Descriptor";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:AbstractDescriptor";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractGetResponse";
            readonly text: false;
        };
        readonly "msg:AbstractMetricReport": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "MdibVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SequenceId";
                readonly required: true;
                readonly type: "xsd:anyURI";
            }, {
                readonly name: "InstanceId";
                readonly required: false;
                readonly type: "xsd:unsignedLong";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "ReportPart";
                readonly min: 0;
                readonly max: null;
                readonly type: "msg:AbstractMetricReport_ReportPart";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractReport";
            readonly text: false;
        };
        readonly "msg:AbstractMetricReport_ReportPart": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "SourceMds";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:HandleRef";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }, {
                readonly name: "MetricState";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:AbstractMetricState";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractReportPart";
            readonly text: false;
        };
        readonly "msg:EpisodicMetricReport": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "MdibVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SequenceId";
                readonly required: true;
                readonly type: "xsd:anyURI";
            }, {
                readonly name: "InstanceId";
                readonly required: false;
                readonly type: "xsd:unsignedLong";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "ReportPart";
                readonly min: 0;
                readonly max: null;
                readonly type: "msg:AbstractMetricReport_ReportPart";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractMetricReport";
            readonly text: false;
        };
        readonly "msg:PeriodicMetricReport": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "MdibVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SequenceId";
                readonly required: true;
                readonly type: "xsd:anyURI";
            }, {
                readonly name: "InstanceId";
                readonly required: false;
                readonly type: "xsd:unsignedLong";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "ReportPart";
                readonly min: 0;
                readonly max: null;
                readonly type: "msg:AbstractMetricReport_ReportPart";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractMetricReport";
            readonly text: false;
        };
        readonly "msg:AbstractComponentReport": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "MdibVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SequenceId";
                readonly required: true;
                readonly type: "xsd:anyURI";
            }, {
                readonly name: "InstanceId";
                readonly required: false;
                readonly type: "xsd:unsignedLong";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "ReportPart";
                readonly min: 0;
                readonly max: null;
                readonly type: "msg:AbstractComponentReport_ReportPart";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractReport";
            readonly text: false;
        };
        readonly "msg:AbstractComponentReport_ReportPart": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "SourceMds";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:HandleRef";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }, {
                readonly name: "ComponentState";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:AbstractDeviceComponentState";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractReportPart";
            readonly text: false;
        };
        readonly "msg:EpisodicComponentReport": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "MdibVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SequenceId";
                readonly required: true;
                readonly type: "xsd:anyURI";
            }, {
                readonly name: "InstanceId";
                readonly required: false;
                readonly type: "xsd:unsignedLong";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "ReportPart";
                readonly min: 0;
                readonly max: null;
                readonly type: "msg:AbstractComponentReport_ReportPart";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractComponentReport";
            readonly text: false;
        };
        readonly "msg:PeriodicComponentReport": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "MdibVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SequenceId";
                readonly required: true;
                readonly type: "xsd:anyURI";
            }, {
                readonly name: "InstanceId";
                readonly required: false;
                readonly type: "xsd:unsignedLong";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "ReportPart";
                readonly min: 0;
                readonly max: null;
                readonly type: "msg:AbstractComponentReport_ReportPart";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractComponentReport";
            readonly text: false;
        };
        readonly "msg:AbstractAlertReport": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "MdibVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SequenceId";
                readonly required: true;
                readonly type: "xsd:anyURI";
            }, {
                readonly name: "InstanceId";
                readonly required: false;
                readonly type: "xsd:unsignedLong";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "ReportPart";
                readonly min: 0;
                readonly max: null;
                readonly type: "msg:AbstractAlertReport_ReportPart";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractReport";
            readonly text: false;
        };
        readonly "msg:AbstractAlertReport_ReportPart": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "SourceMds";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:HandleRef";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }, {
                readonly name: "AlertState";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:AbstractAlertState";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractReportPart";
            readonly text: false;
        };
        readonly "msg:EpisodicAlertReport": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "MdibVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SequenceId";
                readonly required: true;
                readonly type: "xsd:anyURI";
            }, {
                readonly name: "InstanceId";
                readonly required: false;
                readonly type: "xsd:unsignedLong";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "ReportPart";
                readonly min: 0;
                readonly max: null;
                readonly type: "msg:AbstractAlertReport_ReportPart";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractAlertReport";
            readonly text: false;
        };
        readonly "msg:PeriodicAlertReport": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "MdibVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SequenceId";
                readonly required: true;
                readonly type: "xsd:anyURI";
            }, {
                readonly name: "InstanceId";
                readonly required: false;
                readonly type: "xsd:unsignedLong";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "ReportPart";
                readonly min: 0;
                readonly max: null;
                readonly type: "msg:AbstractAlertReport_ReportPart";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractAlertReport";
            readonly text: false;
        };
        readonly "msg:AbstractOperationalStateReport": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "MdibVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SequenceId";
                readonly required: true;
                readonly type: "xsd:anyURI";
            }, {
                readonly name: "InstanceId";
                readonly required: false;
                readonly type: "xsd:unsignedLong";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "ReportPart";
                readonly min: 0;
                readonly max: null;
                readonly type: "msg:AbstractOperationalStateReport_ReportPart";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractReport";
            readonly text: false;
        };
        readonly "msg:AbstractOperationalStateReport_ReportPart": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "SourceMds";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:HandleRef";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }, {
                readonly name: "OperationState";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:AbstractOperationState";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractReportPart";
            readonly text: false;
        };
        readonly "msg:EpisodicOperationalStateReport": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "MdibVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SequenceId";
                readonly required: true;
                readonly type: "xsd:anyURI";
            }, {
                readonly name: "InstanceId";
                readonly required: false;
                readonly type: "xsd:unsignedLong";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "ReportPart";
                readonly min: 0;
                readonly max: null;
                readonly type: "msg:AbstractOperationalStateReport_ReportPart";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractOperationalStateReport";
            readonly text: false;
        };
        readonly "msg:PeriodicOperationalStateReport": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "MdibVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SequenceId";
                readonly required: true;
                readonly type: "xsd:anyURI";
            }, {
                readonly name: "InstanceId";
                readonly required: false;
                readonly type: "xsd:unsignedLong";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "ReportPart";
                readonly min: 0;
                readonly max: null;
                readonly type: "msg:AbstractOperationalStateReport_ReportPart";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractOperationalStateReport";
            readonly text: false;
        };
        readonly "msg:SystemErrorReport": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "MdibVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SequenceId";
                readonly required: true;
                readonly type: "xsd:anyURI";
            }, {
                readonly name: "InstanceId";
                readonly required: false;
                readonly type: "xsd:unsignedLong";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "ReportPart";
                readonly min: 1;
                readonly max: null;
                readonly type: "msg:SystemErrorReport_ReportPart";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractReport";
            readonly text: false;
        };
        readonly "msg:SystemErrorReport_ReportPart": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "SourceMds";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:HandleRef";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }, {
                readonly name: "ErrorCode";
                readonly min: 1;
                readonly max: 1;
                readonly type: "pm:CodedValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }, {
                readonly name: "ErrorInfo";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:LocalizedText";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractReportPart";
            readonly text: false;
        };
        readonly "msg:DescriptionModificationType": {
            readonly kind: "simple";
            readonly base: "xsd:string";
            readonly enum: readonly ["Crt", "Upt", "Del"];
        };
        readonly "msg:DescriptionModificationReport": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "MdibVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SequenceId";
                readonly required: true;
                readonly type: "xsd:anyURI";
            }, {
                readonly name: "InstanceId";
                readonly required: false;
                readonly type: "xsd:unsignedLong";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "ReportPart";
                readonly min: 1;
                readonly max: null;
                readonly type: "msg:DescriptionModificationReport_ReportPart";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractReport";
            readonly text: false;
        };
        readonly "msg:DescriptionModificationReport_ReportPart": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "ParentDescriptor";
                readonly required: false;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "ModificationType";
                readonly required: false;
                readonly type: "msg:DescriptionModificationType";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "SourceMds";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:HandleRef";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }, {
                readonly name: "Descriptor";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:AbstractDescriptor";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }, {
                readonly name: "State";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:AbstractState";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractReportPart";
            readonly text: false;
        };
        readonly "msg:WaveformStream": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "MdibVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SequenceId";
                readonly required: true;
                readonly type: "xsd:anyURI";
            }, {
                readonly name: "InstanceId";
                readonly required: false;
                readonly type: "xsd:unsignedLong";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "State";
                readonly min: 0;
                readonly max: null;
                readonly type: "pm:RealTimeSampleArrayMetricState";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractReport";
            readonly text: false;
        };
        readonly "msg:ObservedValueStream": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "MdibVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }, {
                readonly name: "SequenceId";
                readonly required: true;
                readonly type: "xsd:anyURI";
            }, {
                readonly name: "InstanceId";
                readonly required: false;
                readonly type: "xsd:unsignedLong";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }, {
                readonly name: "Value";
                readonly min: 0;
                readonly max: null;
                readonly type: "msg:ObservedValueStream_Value";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
            readonly base: "msg:AbstractReport";
            readonly text: false;
        };
        readonly "msg:ObservedValueStream_Value": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Metric";
                readonly required: true;
                readonly type: "pm:HandleRef";
            }, {
                readonly name: "StateVersion";
                readonly required: false;
                readonly type: "pm:VersionCounter";
            }];
            readonly elements: readonly [{
                readonly name: "Value";
                readonly min: 0;
                readonly max: 1;
                readonly type: "pm:SampleArrayValue";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
        };
        readonly "msg:RetrievabilityMethod": {
            readonly kind: "simple";
            readonly base: "xsd:string";
            readonly enum: readonly ["Get", "Per", "Ep", "Strm"];
        };
        readonly "msg:RetrievabilityInfo": {
            readonly kind: "complex";
            readonly attributes: readonly [{
                readonly name: "Method";
                readonly required: true;
                readonly type: "msg:RetrievabilityMethod";
            }, {
                readonly name: "UpdatePeriod";
                readonly required: false;
                readonly type: "xsd:duration";
            }];
            readonly elements: readonly [{
                readonly name: "Extension";
                readonly ref: "ext:Extension";
                readonly min: 0;
                readonly max: 1;
                readonly type: "ext:ExtensionType";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
            }];
        };
        readonly "msg:Retrievability": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [{
                readonly name: "By";
                readonly min: 0;
                readonly max: null;
                readonly type: "msg:RetrievabilityInfo";
                readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
            }];
        };
        readonly "ext:ExtensionType": {
            readonly kind: "complex";
            readonly attributes: readonly [];
            readonly elements: readonly [];
            readonly any: true;
        };
    };
    readonly elements: {
        readonly "msg:GetMdib": {
            readonly type: "msg:GetMdib";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:GetMdibResponse": {
            readonly type: "msg:GetMdibResponse";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:GetMdDescription": {
            readonly type: "msg:GetMdDescription";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:GetMdDescriptionResponse": {
            readonly type: "msg:GetMdDescriptionResponse";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:GetMdState": {
            readonly type: "msg:GetMdState";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:GetMdStateResponse": {
            readonly type: "msg:GetMdStateResponse";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:GetContextStates": {
            readonly type: "msg:GetContextStates";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:GetContextStatesResponse": {
            readonly type: "msg:GetContextStatesResponse";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:GetContextStatesByIdentification": {
            readonly type: "msg:GetContextStatesByIdentification";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:GetContextStatesByIdentificationResponse": {
            readonly type: "msg:GetContextStatesByIdentificationResponse";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:GetContextStatesByFilter": {
            readonly type: "msg:GetContextStatesByFilter";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:GetContextStatesByFilterResponse": {
            readonly type: "msg:GetContextStatesByFilterResponse";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:SetContextState": {
            readonly type: "msg:SetContextState";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:SetContextStateResponse": {
            readonly type: "msg:SetContextStateResponse";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:PeriodicContextReport": {
            readonly type: "msg:PeriodicContextReport";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:EpisodicContextReport": {
            readonly type: "msg:EpisodicContextReport";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:GetLocalizedText": {
            readonly type: "msg:GetLocalizedText";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:GetLocalizedTextResponse": {
            readonly type: "msg:GetLocalizedTextResponse";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:GetSupportedLanguages": {
            readonly type: "msg:GetSupportedLanguages";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:GetSupportedLanguagesResponse": {
            readonly type: "msg:GetSupportedLanguagesResponse";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:GetDescriptorsFromArchive": {
            readonly type: "msg:GetDescriptorsFromArchive";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:GetDescriptorsFromArchiveResponse": {
            readonly type: "msg:GetDescriptorsFromArchiveResponse";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:GetStatesFromArchive": {
            readonly type: "msg:GetStatesFromArchive";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:GetStatesFromArchiveResponse": {
            readonly type: "msg:GetStatesFromArchiveResponse";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:SetValue": {
            readonly type: "msg:SetValue";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:SetValueResponse": {
            readonly type: "msg:SetValueResponse";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:SetString": {
            readonly type: "msg:SetString";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:SetStringResponse": {
            readonly type: "msg:SetStringResponse";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:Activate": {
            readonly type: "msg:Activate";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:ActivateResponse": {
            readonly type: "msg:ActivateResponse";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:SetAlertState": {
            readonly type: "msg:SetAlertState";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:SetAlertStateResponse": {
            readonly type: "msg:SetAlertStateResponse";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:SetComponentState": {
            readonly type: "msg:SetComponentState";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:SetComponentStateResponse": {
            readonly type: "msg:SetComponentStateResponse";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:SetMetricState": {
            readonly type: "msg:SetMetricState";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:SetMetricStateResponse": {
            readonly type: "msg:SetMetricStateResponse";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:OperationInvokedReport": {
            readonly type: "msg:OperationInvokedReport";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:GetContainmentTree": {
            readonly type: "msg:GetContainmentTree";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:GetContainmentTreeResponse": {
            readonly type: "msg:GetContainmentTreeResponse";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:GetDescriptor": {
            readonly type: "msg:GetDescriptor";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:GetDescriptorResponse": {
            readonly type: "msg:GetDescriptorResponse";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:EpisodicMetricReport": {
            readonly type: "msg:EpisodicMetricReport";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:PeriodicMetricReport": {
            readonly type: "msg:PeriodicMetricReport";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:EpisodicComponentReport": {
            readonly type: "msg:EpisodicComponentReport";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:PeriodicComponentReport": {
            readonly type: "msg:PeriodicComponentReport";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:EpisodicAlertReport": {
            readonly type: "msg:EpisodicAlertReport";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:PeriodicAlertReport": {
            readonly type: "msg:PeriodicAlertReport";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:EpisodicOperationalStateReport": {
            readonly type: "msg:EpisodicOperationalStateReport";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:PeriodicOperationalStateReport": {
            readonly type: "msg:PeriodicOperationalStateReport";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:SystemErrorReport": {
            readonly type: "msg:SystemErrorReport";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:DescriptionModificationReport": {
            readonly type: "msg:DescriptionModificationReport";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:WaveformStream": {
            readonly type: "msg:WaveformStream";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:ObservedValueStream": {
            readonly type: "msg:ObservedValueStream";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "msg:Retrievability": {
            readonly type: "msg:Retrievability";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
        };
        readonly "ext:Extension": {
            readonly type: "ext:ExtensionType";
            readonly namespace: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
        };
    };
};
