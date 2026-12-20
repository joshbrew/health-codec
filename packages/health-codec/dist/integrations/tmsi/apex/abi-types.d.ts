/** Independent reviewed APEX packed C declaration DTOs. See docs/eeg/TMSI-APEX.md and evidence/audits/tmsi-apex-native-audit.json. */
/** Original TMSiDevList,pack1. All fields remain native;fixed strings stay owned bytes. */
export interface TMSiDevList {
    /** Unsigned16 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly TMSiDeviceID: number;
    /** Unsigned32 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly SerialNumberDataRecorder: number;
    /** Unsigned8 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly PairingStatus: number;
    /** Unsigned32 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly SerialNumberDongle: number;
}
/** Original TMSiDongleList,pack1. All fields remain native;fixed strings stay owned bytes. */
export interface TMSiDongleList {
    /** Unsigned16 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly TMSiDongleID: number;
    /** Unsigned32 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly SerialNumber: number;
}
/** Original TMSiDevInfoReport,pack1. All fields remain native;fixed strings stay owned bytes. */
export interface TMSiDevInfoReport {
    /** Unsigned32 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly SerialNumber: number;
    /** Unsigned16 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly DevID: number;
    /** Unsigned16 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly APIVersion: number;
    /** Original fixed 18-byte storage,including NUL/padding;no implicit string decoding. */
    readonly APIVersionString: Uint8Array;
    /** Unsigned16 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly FWMCUVersion: number;
    /** Original fixed 18-byte storage,including NUL/padding;no implicit string decoding. */
    readonly FWMCUVersionString: Uint8Array;
    /** Unsigned16 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly FWBTPCVersion: number;
    /** Original fixed 18-byte storage,including NUL/padding;no implicit string decoding. */
    readonly FWBTPCVersionString: Uint8Array;
    /** Unsigned16 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly FWBTSensorVersion: number;
    /** Original fixed 18-byte storage,including NUL/padding;no implicit string decoding. */
    readonly FWBTSensorVersionString: Uint8Array;
    /** Unsigned16 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly NrOfHWChannels: number;
    /** Unsigned16 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly NrOfChannels: number;
    /** Unsigned16 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly NrOfImpChannels: number;
    /** Unsigned16 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly NrOfCyclingStates: number;
    /** Original fixed 18-byte storage,including NUL/padding;no implicit string decoding. */
    readonly DeviceName: Uint8Array;
}
/** Original TMSiDevPowerStatus,pack1. All fields remain native;fixed strings stay owned bytes. */
export interface TMSiDevPowerStatus {
    /** Signed16 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly BatTemp: number;
    /** Signed16 native field. Native signed battery voltage,mV. */
    readonly BatVoltage: number;
    /** Signed16 native field. Native signed remaining capacity,mAh. */
    readonly BatRemainingCapacity: number;
    /** Signed16 native field. Native signed full-charge capacity,mAh. */
    readonly BatFullChargeCapacity: number;
    /** Signed16 native field. Native signed battery current,mA. */
    readonly BatAverageCurrent: number;
    /** Signed16 native field. Native signed estimated minutes;sentinels remain unchanged. */
    readonly BatTimeToEmpty: number;
    /** Signed16 native field. Native signed state-of-charge percentage;sentinels remain unchanged. */
    readonly BatStateOfCharge: number;
    /** Signed16 native field. Native signed health percentage;sentinels remain unchanged. */
    readonly BatStateOfHealth: number;
    /** Signed16 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly BatCycleCount: number;
    /** Signed16 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly ChargeStatus: number;
    /** Signed16 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly ExternalPowerState: number;
}
/** Original TMSiTime,pack1. All fields remain native;fixed strings stay owned bytes. */
export interface TMSiTime {
    /** Signed16 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly Seconds: number;
    /** Signed16 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly Minutes: number;
    /** Signed16 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly Hours: number;
    /** Signed16 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly DayOfMonth: number;
    /** Signed16 native field. Native civil month word;no UTC/date inference. */
    readonly Month: number;
    /** Signed16 native field. Native years since1900 convention;retained without UTC conversion. */
    readonly Year: number;
    /** Signed16 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly WeekDay: number;
    /** Signed16 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly YearDay: number;
}
/** Original TMSiInterfaceStatus,pack1. All fields remain native;fixed strings stay owned bytes. */
export interface TMSiInterfaceStatus {
    /** Signed8 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly InterfaceControl: number;
    /** Signed8 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly InterfaceStatus: number;
}
/** Original TMSiDevSamplingCfg,pack1. All fields remain native;fixed strings stay owned bytes. */
export interface TMSiDevSamplingCfg {
    /** Unsigned16 native sampling base rate:1000(decimal) or1024(binary) in this SDK. Actual firmware validates requests. */
    readonly BaseSampleRate: number;
    /** Signed16 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly ImpedanceLimit: number;
    /** Signed8 native live-impedance control:0disabled,1enabled. Original reported values/sentinels stay raw. */
    readonly LiveImpedance: number;
}
/** Original TMSiDevChanRef,pack1. All fields remain native;fixed strings stay owned bytes. */
export interface TMSiDevChanRef {
    /** Unsigned16 native field. Original native channel ID;not the Python positional i+1 alias. */
    readonly ChanIdx: number;
    /** Signed8 native reference state:-1disabled,0excluded,1included;uses original ChanIdx. */
    readonly ChanRefStatus: number;
}
/** Original TMSiSampleMetadataHeader,pack1. All fields remain native;fixed strings stay owned bytes. */
export interface TMSiSampleMetadataHeader {
    /** Unsigned16 native field. Native emitted header base rate;generic rate uses this divided by 2^ChanDivider. */
    readonly BaseFS: number;
    /** Unsigned16 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly NrOfChannels: number;
    /** Unsigned16 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly NrOfCyclingStates: number;
    /** Signed8 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly Interface: number;
}
/** Original TMSiChannelMetadata,pack1. All fields remain native;fixed strings stay owned bytes. */
export interface TMSiChannelMetadata {
    /** Unsigned16 native field. Original native channel ID;not the Python positional i+1 alias. */
    readonly ChanIdx: number;
    /** Unsigned16 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly ChannelType: number;
    /** Unsigned16 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly ChannelFormat: number;
    /** Signed16 native field. Native rate divider,-1 disables signal;raw metadata order still defines C buffer width. */
    readonly ChanDivider: number;
    /** Signed16 native field. Native impedance divider,-1 disabled;not a signal-channel filter. */
    readonly ImpDivider: number;
    /** Signed32 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly ChannelBandWidth: number;
    /** IEEE754 float32 native field. Original float32 conversion multiplier;not applied by the raw acquisition route. */
    readonly Unitconva: number;
    /** IEEE754 float32 native field. Original float32 conversion offset;not applied by the raw acquisition route. */
    readonly Unitconvb: number;
    /** Signed16 native field. Original signed decimal exponent;no automatic physical-unit scaling. */
    readonly Exp: number;
    /** Original fixed 10-byte storage,including NUL/padding;no implicit string decoding. */
    readonly UnitName: Uint8Array;
    /** Original fixed 10-byte storage,including NUL/padding;no implicit string decoding. */
    readonly ChanName: Uint8Array;
    /** Original fixed 10-byte storage,including NUL/padding;no implicit string decoding. */
    readonly AltChanName: Uint8Array;
}
/** Original TMSiCyclingStateMetadata,pack1. All fields remain native;fixed strings stay owned bytes. */
export interface TMSiCyclingStateMetadata {
    /** Unsigned16 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly CyclingIdx: number;
    /** Unsigned16 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly ST1Format: number;
    /** Unsigned16 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly ST2Format: number;
    /** IEEE754 float32 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly ST1Unitconva: number;
    /** IEEE754 float32 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly ST1Unitconvb: number;
    /** IEEE754 float32 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly ST2Unitconva: number;
    /** IEEE754 float32 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly ST2Unitconvb: number;
    /** Signed16 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly ST1Exp: number;
    /** Signed16 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly ST2Exp: number;
    /** Original fixed 10-byte storage,including NUL/padding;no implicit string decoding. */
    readonly ST1UnitName: Uint8Array;
    /** Original fixed 10-byte storage,including NUL/padding;no implicit string decoding. */
    readonly ST1ChanName: Uint8Array;
    /** Original fixed 10-byte storage,including NUL/padding;no implicit string decoding. */
    readonly ST1AltChanName: Uint8Array;
    /** Original fixed 10-byte storage,including NUL/padding;no implicit string decoding. */
    readonly ST2UnitName: Uint8Array;
    /** Original fixed 10-byte storage,including NUL/padding;no implicit string decoding. */
    readonly ST2ChanName: Uint8Array;
    /** Original fixed 10-byte storage,including NUL/padding;no implicit string decoding. */
    readonly ST2AltChanName: Uint8Array;
}
/** Original TMSiImpedanceMetadata,pack1. All fields remain native;fixed strings stay owned bytes. */
export interface TMSiImpedanceMetadata {
    /** Unsigned16 native field. Original native channel ID;not the Python positional i+1 alias. */
    readonly ChanIdx: number;
    /** Original fixed 10-byte storage,including NUL/padding;no implicit string decoding. */
    readonly ChanName: Uint8Array;
    /** Original fixed 10-byte storage,including NUL/padding;no implicit string decoding. */
    readonly ImpedanceReUnit: Uint8Array;
    /** Original fixed 10-byte storage,including NUL/padding;no implicit string decoding. */
    readonly ImpedanceImUnit: Uint8Array;
}
/** Original TMSiImpedanceSample,pack1. All fields remain native;fixed strings stay owned bytes. */
export interface TMSiImpedanceSample {
    /** Unsigned16 native field. Original native channel ID;not the Python positional i+1 alias. */
    readonly ChanIdx: number;
    /** Signed16 native field. Original signed real component;see matching channel impedance metadata for its declared unit. */
    readonly ImpedanceRe: number;
    /** Signed16 native field. Original signed imaginary component;no magnitude/phase conversion. */
    readonly ImpedanceIm: number;
}
/** Original TMSiDevSampleRequest,pack1. All fields remain native;fixed strings stay owned bytes. */
export interface TMSiDevSampleRequest {
    /** Signed8 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly StartStop: number;
    /** Signed8 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly DisableLiveImp: number;
    /** Signed8 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly DisableAvrRefCalc: number;
}
/** Original TMSiDevImpedanceRequest,pack1. All fields remain native;fixed strings stay owned bytes. */
export interface TMSiDevImpedanceRequest {
    /** Signed8 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly StartStop: number;
}
/** Original TMSiDevCardStatus,pack1. All fields remain native;fixed strings stay owned bytes. */
export interface TMSiDevCardStatus {
    /** Unsigned16 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly NrOfRecordings: number;
    /** Unsigned32 native field. Native reported card capacity word;no unit reinterpretation. */
    readonly TotalSpace: number;
    /** Unsigned32 native field. Native reported available card space word;no unit reinterpretation. */
    readonly AvailableSpace: number;
}
/** Original TMSiDeviceDriverVersionInfo,pack1. All fields remain native;fixed strings stay owned bytes. */
export interface TMSiDeviceDriverVersionInfo {
    /** Unsigned32 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly DllVersion: number;
    /** Original fixed 18-byte storage,including NUL/padding;no implicit string decoding. */
    readonly DllVersionString: Uint8Array;
    /** Unsigned32 native field. Original SDK value;no normalization or sentinel replacement. */
    readonly LibUsbVersion: number;
    /** Original fixed 18-byte storage,including NUL/padding;no implicit string decoding. */
    readonly LibUsbVersionString: Uint8Array;
}
/** Original TMSiDevChName,pack1. Fixed strings/clocks remain native. */
export interface TMSiDevChName {
    /** Unsigned16 native field. Original native channel ID,not a positional alias. */
    readonly ChanIdx: number;
    /** Original fixed10-byte storage,including NUL/padding. No normalization or sentinel replacement. */
    readonly ChanName: Uint8Array;
}
/** Original TMSiDevAltChName,pack1. Fixed strings/clocks remain native. */
export interface TMSiDevAltChName {
    /** Unsigned16 native field. Original native channel ID,not a positional alias. */
    readonly ChanIdx: number;
    /** Original fixed10-byte storage,including NUL/padding. No normalization or sentinel replacement. */
    readonly AltChanName: Uint8Array;
}
/** Original TMSiDevCardRecCfg,pack1. Fixed strings/clocks remain native. */
export interface TMSiDevCardRecCfg {
    /** Signed16 native field. No normalization or sentinel replacement. */
    readonly ProtoVer: number;
    /** Signed16 native field. No normalization or sentinel replacement. */
    readonly FileType: number;
    /** Signed16 native field. No normalization or sentinel replacement. */
    readonly StartControl: number;
    /** Signed32 native field. No normalization or sentinel replacement. */
    readonly EndControl: number;
    /** Signed32 native field. No normalization or sentinel replacement. */
    readonly StorageStatus: number;
    /** Signed32 native field. No normalization or sentinel replacement. */
    readonly InitIdentifier: number;
    /** Original fixed16-byte storage,including NUL/padding. No normalization or sentinel replacement. */
    readonly PrefixFileName: Uint8Array;
    /** Nested TMSiTime native field. No normalization or sentinel replacement. */
    readonly StartTime: TMSiTime;
    /** Nested TMSiTime native field. No normalization or sentinel replacement. */
    readonly StopTime: TMSiTime;
    /** Signed16 native field. No normalization or sentinel replacement. */
    readonly PreImp: number;
    /** Signed16 native field. No normalization or sentinel replacement. */
    readonly PreImpSec: number;
    /** Original fixed64-byte storage,including NUL/padding. No normalization or sentinel replacement. */
    readonly UserString1: Uint8Array;
    /** Original fixed64-byte storage,including NUL/padding. No normalization or sentinel replacement. */
    readonly UserString2: Uint8Array;
}
/** Original TMSiDevCardFileInfo,pack1. Fixed strings/clocks remain native. */
export interface TMSiDevCardFileInfo {
    /** Unsigned16 native field. Original unsigned16 card file ID. */
    readonly RecFileID: number;
    /** Original fixed32-byte storage,including NUL/padding. No normalization or sentinel replacement. */
    readonly RecFileName: Uint8Array;
    /** Nested TMSiTime native field. No normalization or sentinel replacement. */
    readonly StartTime: TMSiTime;
    /** Nested TMSiTime native field. No normalization or sentinel replacement. */
    readonly StopTime: TMSiTime;
}
/** Original TMSiFileMetadataHeader,pack1. Fixed strings/clocks remain native. */
export interface TMSiFileMetadataHeader {
    /** Unsigned16 native field. No normalization or sentinel replacement. */
    readonly BaseFS: number;
    /** Unsigned16 native field. No normalization or sentinel replacement. */
    readonly NrOfChannels: number;
    /** Unsigned16 native field. No normalization or sentinel replacement. */
    readonly NrOfCyclingStates: number;
    /** Unsigned16 native field. Native returned impedance report count;independent from live channels. */
    readonly NrOfImpReportChannels: number;
    /** Signed8 native field. No normalization or sentinel replacement. */
    readonly Interface: number;
}
/** Original TMSiDevCardFileDetails,pack1. Fixed strings/clocks remain native. */
export interface TMSiDevCardFileDetails {
    /** Unsigned16 native field. Original unsigned16 card file ID. */
    readonly RecFileID: number;
    /** Signed32 native field. No normalization or sentinel replacement. */
    readonly StorageStatus: number;
    /** Unsigned32 native field. Original unsigned32 native sample-set count/request,not an inferred EOF receipt. */
    readonly NumberOfSamples: number;
    /** Original fixed32-byte storage,including NUL/padding. No normalization or sentinel replacement. */
    readonly RecFileName: Uint8Array;
    /** Nested TMSiTime native field. No normalization or sentinel replacement. */
    readonly StartTime: TMSiTime;
    /** Nested TMSiTime native field. No normalization or sentinel replacement. */
    readonly StopTime: TMSiTime;
    /** Signed16 native field. No normalization or sentinel replacement. */
    readonly ImpAvailable: number;
    /** Original fixed64-byte storage,including NUL/padding. No normalization or sentinel replacement. */
    readonly UserString1: Uint8Array;
    /** Original fixed64-byte storage,including NUL/padding. No normalization or sentinel replacement. */
    readonly UserString2: Uint8Array;
}
/** Original TMSiDevImpReportMetadata,pack1. Fixed strings/clocks remain native. */
export interface TMSiDevImpReportMetadata {
    /** Unsigned16 native field. Native returned impedance report count;independent from live channels. */
    readonly NrOfImpReportChannels: number;
    /** Original fixed10-byte storage,including NUL/padding. No normalization or sentinel replacement. */
    readonly ImpedanceReUnit: Uint8Array;
    /** Original fixed10-byte storage,including NUL/padding. No normalization or sentinel replacement. */
    readonly ImpedanceImUnit: Uint8Array;
}
/** Original TMSiDevImpReport,pack1. Fixed strings/clocks remain native. */
export interface TMSiDevImpReport {
    /** Unsigned16 native field. Original native channel ID,not a positional alias. */
    readonly ChanIdx: number;
    /** Original fixed10-byte storage,including NUL/padding. No normalization or sentinel replacement. */
    readonly ChanName: Uint8Array;
    /** Signed16 native field. No normalization or sentinel replacement. */
    readonly ImpedanceRe: number;
    /** Signed16 native field. No normalization or sentinel replacement. */
    readonly ImpedanceIm: number;
}
/** Original TMSiDevSetCardFileReq,pack1. Fixed strings/clocks remain native. */
export interface TMSiDevSetCardFileReq {
    /** Unsigned16 native field. No normalization or sentinel replacement. */
    readonly StartStop: number;
    /** Unsigned16 native field. Original unsigned16 card file ID. */
    readonly RecFileID: number;
    /** Unsigned32 native field. Original native file request counter;no clock/UTC/offset reinterpretation. */
    readonly StartCounter: number;
    /** Unsigned32 native field. Original unsigned32 native sample-set count/request,not an inferred EOF receipt. */
    readonly NumberOfSamples: number;
}
/** Original TMSiEvent,pack1. Fixed strings/clocks remain native. */
export interface TMSiEvent {
    /** Unsigned32 native field. Driver-global connection/pairing event kind;not a physiological sample timestamp. */
    readonly EventID: number;
    /** Unsigned32 native field. Original driver-global event outcome code. */
    readonly Code: number;
    /** Unsigned16 native field. Original native discovery ID reported by this event;may identify another device. */
    readonly TMSiDeviceID: number;
    /** Unsigned16 native field. Original native dongle ID reported by this event. */
    readonly TMSiDongleID: number;
}
export interface TmsiApexStructures {
    TMSiDevList: TMSiDevList;
    TMSiDongleList: TMSiDongleList;
    TMSiDevInfoReport: TMSiDevInfoReport;
    TMSiDevPowerStatus: TMSiDevPowerStatus;
    TMSiTime: TMSiTime;
    TMSiInterfaceStatus: TMSiInterfaceStatus;
    TMSiDevSamplingCfg: TMSiDevSamplingCfg;
    TMSiDevChanRef: TMSiDevChanRef;
    TMSiSampleMetadataHeader: TMSiSampleMetadataHeader;
    TMSiChannelMetadata: TMSiChannelMetadata;
    TMSiCyclingStateMetadata: TMSiCyclingStateMetadata;
    TMSiImpedanceMetadata: TMSiImpedanceMetadata;
    TMSiImpedanceSample: TMSiImpedanceSample;
    TMSiDevSampleRequest: TMSiDevSampleRequest;
    TMSiDevImpedanceRequest: TMSiDevImpedanceRequest;
    TMSiDevCardStatus: TMSiDevCardStatus;
    TMSiDeviceDriverVersionInfo: TMSiDeviceDriverVersionInfo;
    TMSiDevChName: TMSiDevChName;
    TMSiDevAltChName: TMSiDevAltChName;
    TMSiDevCardRecCfg: TMSiDevCardRecCfg;
    TMSiDevCardFileInfo: TMSiDevCardFileInfo;
    TMSiFileMetadataHeader: TMSiFileMetadataHeader;
    TMSiDevCardFileDetails: TMSiDevCardFileDetails;
    TMSiDevImpReportMetadata: TMSiDevImpReportMetadata;
    TMSiDevImpReport: TMSiDevImpReport;
    TMSiDevSetCardFileReq: TMSiDevSetCardFileReq;
    TMSiEvent: TMSiEvent;
}
