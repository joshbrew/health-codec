export declare const apexStructures: {
    readonly TMSiDevList: {
        readonly pack: 1;
        readonly fields: readonly [readonly ["TMSiDeviceID", "u16"], readonly ["SerialNumberDataRecorder", "u32"], readonly ["PairingStatus", "u8"], readonly ["SerialNumberDongle", "u32"]];
    };
    readonly TMSiDongleList: {
        readonly pack: 1;
        readonly fields: readonly [readonly ["TMSiDongleID", "u16"], readonly ["SerialNumber", "u32"]];
    };
    readonly TMSiDevInfoReport: {
        readonly pack: 1;
        readonly fields: readonly [readonly ["SerialNumber", "u32"], readonly ["DevID", "u16"], readonly ["APIVersion", "u16"], readonly ["APIVersionString", readonly ["char", 18]], readonly ["FWMCUVersion", "u16"], readonly ["FWMCUVersionString", readonly ["char", 18]], readonly ["FWBTPCVersion", "u16"], readonly ["FWBTPCVersionString", readonly ["char", 18]], readonly ["FWBTSensorVersion", "u16"], readonly ["FWBTSensorVersionString", readonly ["char", 18]], readonly ["NrOfHWChannels", "u16"], readonly ["NrOfChannels", "u16"], readonly ["NrOfImpChannels", "u16"], readonly ["NrOfCyclingStates", "u16"], readonly ["DeviceName", readonly ["char", 18]]];
    };
    readonly TMSiDevPowerStatus: {
        readonly pack: 1;
        readonly fields: readonly [readonly ["BatTemp", "i16"], readonly ["BatVoltage", "i16"], readonly ["BatRemainingCapacity", "i16"], readonly ["BatFullChargeCapacity", "i16"], readonly ["BatAverageCurrent", "i16"], readonly ["BatTimeToEmpty", "i16"], readonly ["BatStateOfCharge", "i16"], readonly ["BatStateOfHealth", "i16"], readonly ["BatCycleCount", "i16"], readonly ["ChargeStatus", "i16"], readonly ["ExternalPowerState", "i16"]];
    };
    readonly TMSiTime: {
        readonly pack: 1;
        readonly fields: readonly [readonly ["Seconds", "i16"], readonly ["Minutes", "i16"], readonly ["Hours", "i16"], readonly ["DayOfMonth", "i16"], readonly ["Month", "i16"], readonly ["Year", "i16"], readonly ["WeekDay", "i16"], readonly ["YearDay", "i16"]];
    };
    readonly TMSiInterfaceStatus: {
        readonly pack: 1;
        readonly fields: readonly [readonly ["InterfaceControl", "i8"], readonly ["InterfaceStatus", "i8"]];
    };
    readonly TMSiDevSamplingCfg: {
        readonly pack: 1;
        readonly fields: readonly [readonly ["BaseSampleRate", "u16"], readonly ["ImpedanceLimit", "i16"], readonly ["LiveImpedance", "i8"]];
    };
    readonly TMSiDevChanRef: {
        readonly pack: 1;
        readonly fields: readonly [readonly ["ChanIdx", "u16"], readonly ["ChanRefStatus", "i8"]];
    };
    readonly TMSiSampleMetadataHeader: {
        readonly pack: 1;
        readonly fields: readonly [readonly ["BaseFS", "u16"], readonly ["NrOfChannels", "u16"], readonly ["NrOfCyclingStates", "u16"], readonly ["Interface", "i8"]];
    };
    readonly TMSiChannelMetadata: {
        readonly pack: 1;
        readonly fields: readonly [readonly ["ChanIdx", "u16"], readonly ["ChannelType", "u16"], readonly ["ChannelFormat", "u16"], readonly ["ChanDivider", "i16"], readonly ["ImpDivider", "i16"], readonly ["ChannelBandWidth", "i32"], readonly ["Unitconva", "f32"], readonly ["Unitconvb", "f32"], readonly ["Exp", "i16"], readonly ["UnitName", readonly ["char", 10]], readonly ["ChanName", readonly ["char", 10]], readonly ["AltChanName", readonly ["char", 10]]];
    };
    readonly TMSiCyclingStateMetadata: {
        readonly pack: 1;
        readonly fields: readonly [readonly ["CyclingIdx", "u16"], readonly ["ST1Format", "u16"], readonly ["ST2Format", "u16"], readonly ["ST1Unitconva", "f32"], readonly ["ST1Unitconvb", "f32"], readonly ["ST2Unitconva", "f32"], readonly ["ST2Unitconvb", "f32"], readonly ["ST1Exp", "i16"], readonly ["ST2Exp", "i16"], readonly ["ST1UnitName", readonly ["char", 10]], readonly ["ST1ChanName", readonly ["char", 10]], readonly ["ST1AltChanName", readonly ["char", 10]], readonly ["ST2UnitName", readonly ["char", 10]], readonly ["ST2ChanName", readonly ["char", 10]], readonly ["ST2AltChanName", readonly ["char", 10]]];
    };
    readonly TMSiImpedanceMetadata: {
        readonly pack: 1;
        readonly fields: readonly [readonly ["ChanIdx", "u16"], readonly ["ChanName", readonly ["char", 10]], readonly ["ImpedanceReUnit", readonly ["char", 10]], readonly ["ImpedanceImUnit", readonly ["char", 10]]];
    };
    readonly TMSiImpedanceSample: {
        readonly pack: 1;
        readonly fields: readonly [readonly ["ChanIdx", "u16"], readonly ["ImpedanceRe", "i16"], readonly ["ImpedanceIm", "i16"]];
    };
    readonly TMSiDevSampleRequest: {
        readonly pack: 1;
        readonly fields: readonly [readonly ["StartStop", "i8"], readonly ["DisableLiveImp", "i8"], readonly ["DisableAvrRefCalc", "i8"]];
    };
    readonly TMSiDevImpedanceRequest: {
        readonly pack: 1;
        readonly fields: readonly [readonly ["StartStop", "i8"]];
    };
    readonly TMSiDevCardStatus: {
        readonly pack: 1;
        readonly fields: readonly [readonly ["NrOfRecordings", "u16"], readonly ["TotalSpace", "u32"], readonly ["AvailableSpace", "u32"]];
    };
    readonly TMSiDeviceDriverVersionInfo: {
        readonly pack: 1;
        readonly fields: readonly [readonly ["DllVersion", "u32"], readonly ["DllVersionString", readonly ["char", 18]], readonly ["LibUsbVersion", "u32"], readonly ["LibUsbVersionString", readonly ["char", 18]]];
    };
    readonly TMSiDevChName: {
        readonly pack: 1;
        readonly fields: readonly [readonly ["ChanIdx", "u16"], readonly ["ChanName", readonly ["char", 10]]];
    };
    readonly TMSiDevAltChName: {
        readonly pack: 1;
        readonly fields: readonly [readonly ["ChanIdx", "u16"], readonly ["AltChanName", readonly ["char", 10]]];
    };
    readonly TMSiDevCardRecCfg: {
        readonly pack: 1;
        readonly fields: readonly [readonly ["ProtoVer", "i16"], readonly ["FileType", "i16"], readonly ["StartControl", "i16"], readonly ["EndControl", "i32"], readonly ["StorageStatus", "i32"], readonly ["InitIdentifier", "i32"], readonly ["PrefixFileName", readonly ["char", 16]], readonly ["StartTime", "TMSiTime"], readonly ["StopTime", "TMSiTime"], readonly ["PreImp", "i16"], readonly ["PreImpSec", "i16"], readonly ["UserString1", readonly ["char", 64]], readonly ["UserString2", readonly ["char", 64]]];
    };
    readonly TMSiDevCardFileInfo: {
        readonly pack: 1;
        readonly fields: readonly [readonly ["RecFileID", "u16"], readonly ["RecFileName", readonly ["char", 32]], readonly ["StartTime", "TMSiTime"], readonly ["StopTime", "TMSiTime"]];
    };
    readonly TMSiFileMetadataHeader: {
        readonly pack: 1;
        readonly fields: readonly [readonly ["BaseFS", "u16"], readonly ["NrOfChannels", "u16"], readonly ["NrOfCyclingStates", "u16"], readonly ["NrOfImpReportChannels", "u16"], readonly ["Interface", "i8"]];
    };
    readonly TMSiDevCardFileDetails: {
        readonly pack: 1;
        readonly fields: readonly [readonly ["RecFileID", "u16"], readonly ["StorageStatus", "i32"], readonly ["NumberOfSamples", "u32"], readonly ["RecFileName", readonly ["char", 32]], readonly ["StartTime", "TMSiTime"], readonly ["StopTime", "TMSiTime"], readonly ["ImpAvailable", "i16"], readonly ["UserString1", readonly ["char", 64]], readonly ["UserString2", readonly ["char", 64]]];
    };
    readonly TMSiDevImpReportMetadata: {
        readonly pack: 1;
        readonly fields: readonly [readonly ["NrOfImpReportChannels", "u16"], readonly ["ImpedanceReUnit", readonly ["char", 10]], readonly ["ImpedanceImUnit", readonly ["char", 10]]];
    };
    readonly TMSiDevImpReport: {
        readonly pack: 1;
        readonly fields: readonly [readonly ["ChanIdx", "u16"], readonly ["ChanName", readonly ["char", 10]], readonly ["ImpedanceRe", "i16"], readonly ["ImpedanceIm", "i16"]];
    };
    readonly TMSiDevSetCardFileReq: {
        readonly pack: 1;
        readonly fields: readonly [readonly ["StartStop", "u16"], readonly ["RecFileID", "u16"], readonly ["StartCounter", "u32"], readonly ["NumberOfSamples", "u32"]];
    };
    readonly TMSiEvent: {
        readonly pack: 1;
        readonly fields: readonly [readonly ["EventID", "u32"], readonly ["Code", "u32"], readonly ["TMSiDeviceID", "u16"], readonly ["TMSiDongleID", "u16"]];
    };
};
