export declare const sagaStructures: {
    readonly TMSiDevList: {
        readonly pack: 2;
        readonly fields: readonly [readonly ["TMSiDeviceID", "u16"], readonly ["DSSerialNr", "u32"], readonly ["DRAvailable", "u16"], readonly ["DRSerialNr", "u32"]];
    };
    readonly TMSiDevStatReport: {
        readonly pack: 2;
        readonly fields: readonly [readonly ["DSSerialNr", "u32"], readonly ["DRSerialNr", "u32"], readonly ["DSInterface", "u16"], readonly ["DRInterface", "u16"], readonly ["DSDevAPIVersion", "u16"], readonly ["DRAvailable", "u16"], readonly ["NrOfBatteries", "u16"], readonly ["NrOfChannels", "u16"]];
    };
    readonly TMSiDevFullStatReport: {
        readonly pack: 2;
        readonly fields: readonly [readonly ["DSSerialNr", "u32"], readonly ["DRSerialNr", "u32"], readonly ["DRWiFiPaired", "u32"], readonly ["KeepAliveTimeout", "i16"], readonly ["PowerState", "u16"], readonly ["DSTemp", "i16"], readonly ["DRTemp", "i16"]];
    };
    readonly TMSiDevBatReport: {
        readonly pack: 2;
        readonly fields: readonly [readonly ["BatID", "i16"], readonly ["BatTemp", "i16"], readonly ["BatVoltage", "i16"], readonly ["BatRemainingCapacity", "i16"], readonly ["BatFullChargeCapacity", "i16"], readonly ["BatAverageCurrent", "i16"], readonly ["BatTimeToEmpty", "i16"], readonly ["BatStateOfCharge", "i16"], readonly ["BatStateOfHealth", "i16"], readonly ["BatCycleCount", "i16"]];
    };
    readonly TMSiTime: {
        readonly pack: 2;
        readonly fields: readonly [readonly ["Seconds", "i16"], readonly ["Minutes", "i16"], readonly ["Hours", "i16"], readonly ["DayOfMonth", "i16"], readonly ["Month", "i16"], readonly ["Year", "i16"], readonly ["WeekDay", "i16"], readonly ["YearDay", "i16"]];
    };
    readonly TMSiDevStorageReport: {
        readonly pack: 2;
        readonly fields: readonly [readonly ["TotalSizeMB", "u32"], readonly ["UsedSizeMB", "u32"]];
    };
    readonly TMSiDevGetConfig: {
        readonly pack: 2;
        readonly fields: readonly [readonly ["DRSerialNumber", "u32"], readonly ["DRDevID", "u16"], readonly ["NrOfHWChannels", "u16"], readonly ["NrOfChannels", "u16"], readonly ["NrOfSensors", "u16"], readonly ["BaseSampleRateHz", "u16"], readonly ["AltBaseSampleRateHz", "u16"], readonly ["ConfiguredInterface", "u16"], readonly ["InterFaceBandWidth", "i32"], readonly ["TriggersEnabled", "i16"], readonly ["RefMethod", "i16"], readonly ["AutoRefMethod", "i16"], readonly ["DRSyncOutDiv", "i16"], readonly ["DRSyncOutDutyCycl", "i16"], readonly ["DSSyncOutDiv", "i16"], readonly ["DSSyncOutDutyCycl", "i16"], readonly ["RepairLogging", "i16"], readonly ["AmbRecording", "i16"], readonly ["AvailableRecordings", "i16"], readonly ["DeviceName", readonly ["char", 18]]];
    };
    readonly TMSiDevChDesc: {
        readonly pack: 2;
        readonly fields: readonly [readonly ["ChannelType", "u16"], readonly ["ChannelFormat", "u16"], readonly ["ChanDivider", "i16"], readonly ["ImpDivider", "i16"], readonly ["ChannelBandWidth", "i32"], readonly ["Exp", "i16"], readonly ["UnitName", readonly ["char", 10]], readonly ["DefChanName", readonly ["char", 10]], readonly ["AltChanName", readonly ["char", 10]]];
    };
    readonly TMSiDevGetSens: {
        readonly pack: 2;
        readonly fields: readonly [readonly ["ChanNr", "u16"], readonly ["IOMode", "i16"], readonly ["SensorID", "i16"], readonly ["SensorMetaData", readonly ["i8", 128]]];
    };
    readonly TMSiDevSampleReq: {
        readonly pack: 2;
        readonly fields: readonly [readonly ["SetSamplingMode", "u16"], readonly ["DisableAutoswitch", "u16"], readonly ["DisableRepairLogging", "u16"], readonly ["DisableAvrRefCalc", "u16"]];
    };
    readonly TMSiDevImpReq: {
        readonly pack: 2;
        readonly fields: readonly [readonly ["SetImpedanceMode", "u16"]];
    };
    readonly TMSiDevSetConfig: {
        readonly pack: 2;
        readonly fields: readonly [readonly ["DRSerialNumber", "u32"], readonly ["NrOfChannels", "u16"], readonly ["SetBaseSampleRateHz", "u16"], readonly ["SetConfiguredInterface", "u16"], readonly ["SetTriggers", "i16"], readonly ["SetRefMethod", "i16"], readonly ["SetAutoRefMethod", "i16"], readonly ["SetDRSyncOutDiv", "i16"], readonly ["DRSyncOutDutyCycl", "i16"], readonly ["SetRepairLogging", "i16"], readonly ["PerformFactoryReset", "i16"], readonly ["StoreAsDefault", "i16"], readonly ["WebIfCtrl", "u16"], readonly ["PinKey", readonly ["i8", 4]]];
    };
    readonly TMSiDevSetChCfg: {
        readonly pack: 2;
        readonly fields: readonly [readonly ["ChanNr", "u16"], readonly ["ChanDivider", "i16"], readonly ["AltChanName", readonly ["i8", 10]]];
    };
    readonly TMSiDevRecList: {
        readonly pack: 2;
        readonly fields: readonly [readonly ["RecFileID", "u16"], readonly ["RecFileName", readonly ["char", 32]], readonly ["StartTime", "TMSiTime"], readonly ["StopTime", "TMSiTime"]];
    };
    readonly TMSiDevRecDetails: {
        readonly pack: 2;
        readonly fields: readonly [readonly ["StructID", "i16"], readonly ["ProtoVer", "i16"], readonly ["RecFileType", "i16"], readonly ["RecFileID", "i16"], readonly ["StorageStatus", "i32"], readonly ["NoOfSamples", "i32"], readonly ["RecFileName", readonly ["char", 32]], readonly ["StartTime", "TMSiTime"], readonly ["StopTime", "TMSiTime"], readonly ["ImpAvailable", "i16"], readonly ["PatientID", readonly ["char", 128]], readonly ["UserString1", readonly ["char", 64]], readonly ["UserString2", readonly ["char", 64]]];
    };
    readonly TMSiDevImpReport: {
        readonly pack: 2;
        readonly fields: readonly [readonly ["ChanNr", "u16"], readonly ["Impedance", "f32"]];
    };
    readonly TMSiDevRecCfg: {
        readonly pack: 2;
        readonly fields: readonly [readonly ["ProtoVer", "i16"], readonly ["FileType", "i16"], readonly ["StartControl", "i16"], readonly ["EndControl", "i32"], readonly ["StorageStatus", "i32"], readonly ["InitIdentifier", "i32"], readonly ["PrefixFileName", readonly ["i8", 16]], readonly ["StartTime", "TMSiTime"], readonly ["StopTime", "TMSiTime"], readonly ["IntervalSeconds", "i16"], readonly ["IntervalMinutes", "i16"], readonly ["IntervalHours", "i16"], readonly ["IntervalDays", "i16"], readonly ["AlarmTimeCount", "i32"], readonly ["PreImp", "i16"], readonly ["PreImpSec", "i16"], readonly ["PatientID", readonly ["i8", 128]], readonly ["UserString1", readonly ["i8", 64]], readonly ["UserString2", readonly ["i8", 64]]];
    };
};
