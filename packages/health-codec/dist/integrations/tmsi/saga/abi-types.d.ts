/** Reviewed SAGA C declaration DTOs,pack2. Fixed arrays remain owned raw bytes. */
/** Original TMSiDevList,pack2. */
export interface TMSiDevList {
    /** Unsigned16 native field. No implicit normalization or sentinel replacement. */
    readonly TMSiDeviceID: number;
    /** Unsigned32 native field. No implicit normalization or sentinel replacement. */
    readonly DSSerialNr: number;
    /** Unsigned16 native field. No implicit normalization or sentinel replacement. */
    readonly DRAvailable: number;
    /** Unsigned32 native field. No implicit normalization or sentinel replacement. */
    readonly DRSerialNr: number;
}
/** Original TMSiDevStatReport,pack2. */
export interface TMSiDevStatReport {
    /** Unsigned32 native field. No implicit normalization or sentinel replacement. */
    readonly DSSerialNr: number;
    /** Unsigned32 native field. No implicit normalization or sentinel replacement. */
    readonly DRSerialNr: number;
    /** Unsigned16 native field. No implicit normalization or sentinel replacement. */
    readonly DSInterface: number;
    /** Unsigned16 native field. No implicit normalization or sentinel replacement. */
    readonly DRInterface: number;
    /** Unsigned16 native field. No implicit normalization or sentinel replacement. */
    readonly DSDevAPIVersion: number;
    /** Unsigned16 native field. No implicit normalization or sentinel replacement. */
    readonly DRAvailable: number;
    /** Unsigned16 native field. No implicit normalization or sentinel replacement. */
    readonly NrOfBatteries: number;
    /** Unsigned16 native field. No implicit normalization or sentinel replacement. */
    readonly NrOfChannels: number;
}
/** Original TMSiDevFullStatReport,pack2. */
export interface TMSiDevFullStatReport {
    /** Unsigned32 native field. No implicit normalization or sentinel replacement. */
    readonly DSSerialNr: number;
    /** Unsigned32 native field. No implicit normalization or sentinel replacement. */
    readonly DRSerialNr: number;
    /** Unsigned32 native field. No implicit normalization or sentinel replacement. */
    readonly DRWiFiPaired: number;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly KeepAliveTimeout: number;
    /** Unsigned16 native field. No implicit normalization or sentinel replacement. */
    readonly PowerState: number;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly DSTemp: number;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly DRTemp: number;
}
/** Original TMSiDevBatReport,pack2. */
export interface TMSiDevBatReport {
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly BatID: number;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly BatTemp: number;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly BatVoltage: number;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly BatRemainingCapacity: number;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly BatFullChargeCapacity: number;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly BatAverageCurrent: number;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly BatTimeToEmpty: number;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly BatStateOfCharge: number;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly BatStateOfHealth: number;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly BatCycleCount: number;
}
/** Original TMSiTime,pack2. */
export interface TMSiTime {
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly Seconds: number;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly Minutes: number;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly Hours: number;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly DayOfMonth: number;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly Month: number;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly Year: number;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly WeekDay: number;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly YearDay: number;
}
/** Original TMSiDevStorageReport,pack2. */
export interface TMSiDevStorageReport {
    /** Unsigned32 native field. No implicit normalization or sentinel replacement. */
    readonly TotalSizeMB: number;
    /** Unsigned32 native field. No implicit normalization or sentinel replacement. */
    readonly UsedSizeMB: number;
}
/** Original TMSiDevGetConfig,pack2. */
export interface TMSiDevGetConfig {
    /** Unsigned32 native field. No implicit normalization or sentinel replacement. */
    readonly DRSerialNumber: number;
    /** Unsigned16 native field. No implicit normalization or sentinel replacement. */
    readonly DRDevID: number;
    /** Unsigned16 native field. No implicit normalization or sentinel replacement. */
    readonly NrOfHWChannels: number;
    /** Unsigned16 native field. No implicit normalization or sentinel replacement. */
    readonly NrOfChannels: number;
    /** Unsigned16 native field. No implicit normalization or sentinel replacement. */
    readonly NrOfSensors: number;
    /** Unsigned16 native field. No implicit normalization or sentinel replacement. */
    readonly BaseSampleRateHz: number;
    /** Unsigned16 native field. No implicit normalization or sentinel replacement. */
    readonly AltBaseSampleRateHz: number;
    /** Unsigned16 native field. No implicit normalization or sentinel replacement. */
    readonly ConfiguredInterface: number;
    /** Signed32 native field. No implicit normalization or sentinel replacement. */
    readonly InterFaceBandWidth: number;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly TriggersEnabled: number;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly RefMethod: number;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly AutoRefMethod: number;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly DRSyncOutDiv: number;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly DRSyncOutDutyCycl: number;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly DSSyncOutDiv: number;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly DSSyncOutDutyCycl: number;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly RepairLogging: number;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly AmbRecording: number;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly AvailableRecordings: number;
    /** Original fixed18-byte storage,including padding/NUL. No implicit normalization or sentinel replacement. */
    readonly DeviceName: Uint8Array;
}
/** Original TMSiDevChDesc,pack2. */
export interface TMSiDevChDesc {
    /** Unsigned16 native field. No implicit normalization or sentinel replacement. */
    readonly ChannelType: number;
    /** Unsigned16 native field. No implicit normalization or sentinel replacement. */
    readonly ChannelFormat: number;
    /** Signed16 native field. Native signal divider,-1 disabled. */
    readonly ChanDivider: number;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly ImpDivider: number;
    /** Signed32 native field. No implicit normalization or sentinel replacement. */
    readonly ChannelBandWidth: number;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly Exp: number;
    /** Original fixed10-byte storage,including padding/NUL. No implicit normalization or sentinel replacement. */
    readonly UnitName: Uint8Array;
    /** Original fixed10-byte storage,including padding/NUL. No implicit normalization or sentinel replacement. */
    readonly DefChanName: Uint8Array;
    /** Original fixed10-byte storage,including padding/NUL. No implicit normalization or sentinel replacement. */
    readonly AltChanName: Uint8Array;
}
/** Original TMSiDevGetSens,pack2. */
export interface TMSiDevGetSens {
    /** Unsigned16 native field. Original native channel position. */
    readonly ChanNr: number;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly IOMode: number;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly SensorID: number;
    /** Original fixed128-byte storage,including padding/NUL. No implicit normalization or sentinel replacement. */
    readonly SensorMetaData: Uint8Array;
}
/** Original TMSiDevSampleReq,pack2. */
export interface TMSiDevSampleReq {
    /** Unsigned16 native field. No implicit normalization or sentinel replacement. */
    readonly SetSamplingMode: number;
    /** Unsigned16 native field. No implicit normalization or sentinel replacement. */
    readonly DisableAutoswitch: number;
    /** Unsigned16 native field. No implicit normalization or sentinel replacement. */
    readonly DisableRepairLogging: number;
    /** Unsigned16 native field. No implicit normalization or sentinel replacement. */
    readonly DisableAvrRefCalc: number;
}
/** Original TMSiDevImpReq,pack2. */
export interface TMSiDevImpReq {
    /** Unsigned16 native field. No implicit normalization or sentinel replacement. */
    readonly SetImpedanceMode: number;
}
/** Original TMSiDevSetConfig,pack2. */
export interface TMSiDevSetConfig {
    /** Unsigned32 native field. No implicit normalization or sentinel replacement. */
    readonly DRSerialNumber: number;
    /** Unsigned16 native field. No implicit normalization or sentinel replacement. */
    readonly NrOfChannels: number;
    /** Unsigned16 native field. No implicit normalization or sentinel replacement. */
    readonly SetBaseSampleRateHz: number;
    /** Unsigned16 native field. Native recorder interface choice;may change connectivity after the call. */
    readonly SetConfiguredInterface: number;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly SetTriggers: number;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly SetRefMethod: number;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly SetAutoRefMethod: number;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly SetDRSyncOutDiv: number;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly DRSyncOutDutyCycl: number;
    /** Signed16 native field. Native backup logging choice;enabling may disable ambulatory recording. */
    readonly SetRepairLogging: number;
    /** Signed16 native field. Explicit native factory-reset flag;nonzero ignores other settings. Never set implicitly. */
    readonly PerformFactoryReset: number;
    /** Signed16 native field. Explicit persistent startup-config choice;never forced by this adapter. */
    readonly StoreAsDefault: number;
    /** Unsigned16 native field. No implicit normalization or sentinel replacement. */
    readonly WebIfCtrl: number;
    /** Original fixed4-byte storage,including padding/NUL. Exact4-byte native pairing PIN storage;never replaced with a default. */
    readonly PinKey: Uint8Array;
}
/** Original TMSiDevSetChCfg,pack2. */
export interface TMSiDevSetChCfg {
    /** Unsigned16 native field. Original native channel position. */
    readonly ChanNr: number;
    /** Signed16 native field. Native signal divider,-1 disabled. */
    readonly ChanDivider: number;
    /** Original fixed10-byte storage,including padding/NUL. No implicit normalization or sentinel replacement. */
    readonly AltChanName: Uint8Array;
}
/** Original TMSiDevRecList,pack2. */
export interface TMSiDevRecList {
    /** Unsigned16 native field. Native file ID;record details use signed16 storage even though selection is unsigned16. */
    readonly RecFileID: number;
    /** Original fixed32-byte storage,including padding/NUL. No implicit normalization or sentinel replacement. */
    readonly RecFileName: Uint8Array;
    /** Nested TMSiTime native field. Native civil clock structure;not UTC. */
    readonly StartTime: TMSiTime;
    /** Nested TMSiTime native field. Native civil clock structure;not UTC. */
    readonly StopTime: TMSiTime;
}
/** Original TMSiDevRecDetails,pack2. */
export interface TMSiDevRecDetails {
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly StructID: number;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly ProtoVer: number;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly RecFileType: number;
    /** Signed16 native field. Native file ID;record details use signed16 storage even though selection is unsigned16. */
    readonly RecFileID: number;
    /** Signed32 native field. No implicit normalization or sentinel replacement. */
    readonly StorageStatus: number;
    /** Signed32 native field. Original signed32 metadata count;no EOF or layout inferred solely from this word. */
    readonly NoOfSamples: number;
    /** Original fixed32-byte storage,including padding/NUL. No implicit normalization or sentinel replacement. */
    readonly RecFileName: Uint8Array;
    /** Nested TMSiTime native field. Native civil clock structure;not UTC. */
    readonly StartTime: TMSiTime;
    /** Nested TMSiTime native field. Native civil clock structure;not UTC. */
    readonly StopTime: TMSiTime;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly ImpAvailable: number;
    /** Original fixed128-byte storage,including padding/NUL. Original fixed patient metadata bytes;may contain identifying information. */
    readonly PatientID: Uint8Array;
    /** Original fixed64-byte storage,including padding/NUL. No implicit normalization or sentinel replacement. */
    readonly UserString1: Uint8Array;
    /** Original fixed64-byte storage,including padding/NUL. No implicit normalization or sentinel replacement. */
    readonly UserString2: Uint8Array;
}
/** Original TMSiDevImpReport,pack2. */
export interface TMSiDevImpReport {
    /** Unsigned16 native field. Original native channel position. */
    readonly ChanNr: number;
    /** IEEE754 float32 native field. Original native float32 impedance value;unit/calibration not inferred. */
    readonly Impedance: number;
}
/** Original TMSiDevRecCfg,pack2. */
export interface TMSiDevRecCfg {
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly ProtoVer: number;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly FileType: number;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly StartControl: number;
    /** Signed32 native field. No implicit normalization or sentinel replacement. */
    readonly EndControl: number;
    /** Signed32 native field. No implicit normalization or sentinel replacement. */
    readonly StorageStatus: number;
    /** Signed32 native field. No implicit normalization or sentinel replacement. */
    readonly InitIdentifier: number;
    /** Original fixed16-byte storage,including padding/NUL. No implicit normalization or sentinel replacement. */
    readonly PrefixFileName: Uint8Array;
    /** Nested TMSiTime native field. Native civil clock structure;not UTC. */
    readonly StartTime: TMSiTime;
    /** Nested TMSiTime native field. Native civil clock structure;not UTC. */
    readonly StopTime: TMSiTime;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly IntervalSeconds: number;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly IntervalMinutes: number;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly IntervalHours: number;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly IntervalDays: number;
    /** Signed32 native field. No implicit normalization or sentinel replacement. */
    readonly AlarmTimeCount: number;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly PreImp: number;
    /** Signed16 native field. No implicit normalization or sentinel replacement. */
    readonly PreImpSec: number;
    /** Original fixed128-byte storage,including padding/NUL. Original fixed patient metadata bytes;may contain identifying information. */
    readonly PatientID: Uint8Array;
    /** Original fixed64-byte storage,including padding/NUL. No implicit normalization or sentinel replacement. */
    readonly UserString1: Uint8Array;
    /** Original fixed64-byte storage,including padding/NUL. No implicit normalization or sentinel replacement. */
    readonly UserString2: Uint8Array;
}
export interface TmsiSagaStructures {
    TMSiDevList: TMSiDevList;
    TMSiDevStatReport: TMSiDevStatReport;
    TMSiDevFullStatReport: TMSiDevFullStatReport;
    TMSiDevBatReport: TMSiDevBatReport;
    TMSiTime: TMSiTime;
    TMSiDevStorageReport: TMSiDevStorageReport;
    TMSiDevGetConfig: TMSiDevGetConfig;
    TMSiDevChDesc: TMSiDevChDesc;
    TMSiDevGetSens: TMSiDevGetSens;
    TMSiDevSampleReq: TMSiDevSampleReq;
    TMSiDevImpReq: TMSiDevImpReq;
    TMSiDevSetConfig: TMSiDevSetConfig;
    TMSiDevSetChCfg: TMSiDevSetChCfg;
    TMSiDevRecList: TMSiDevRecList;
    TMSiDevRecDetails: TMSiDevRecDetails;
    TMSiDevImpReport: TMSiDevImpReport;
    TMSiDevRecCfg: TMSiDevRecCfg;
}
