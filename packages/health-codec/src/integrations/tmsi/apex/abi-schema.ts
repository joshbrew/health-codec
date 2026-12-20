// Independent reviewed APEX packed declaration facts;see source audit.
export const apexStructures = {
  TMSiDevList: {
    pack: 1,
    fields: [
      ["TMSiDeviceID", "u16"],
      ["SerialNumberDataRecorder", "u32"],
      ["PairingStatus", "u8"],
      ["SerialNumberDongle", "u32"],
    ],
  },
  TMSiDongleList: {
    pack: 1,
    fields: [
      ["TMSiDongleID", "u16"],
      ["SerialNumber", "u32"],
    ],
  },
  TMSiDevInfoReport: {
    pack: 1,
    fields: [
      ["SerialNumber", "u32"],
      ["DevID", "u16"],
      ["APIVersion", "u16"],
      ["APIVersionString", ["char", 18]],
      ["FWMCUVersion", "u16"],
      ["FWMCUVersionString", ["char", 18]],
      ["FWBTPCVersion", "u16"],
      ["FWBTPCVersionString", ["char", 18]],
      ["FWBTSensorVersion", "u16"],
      ["FWBTSensorVersionString", ["char", 18]],
      ["NrOfHWChannels", "u16"],
      ["NrOfChannels", "u16"],
      ["NrOfImpChannels", "u16"],
      ["NrOfCyclingStates", "u16"],
      ["DeviceName", ["char", 18]],
    ],
  },
  TMSiDevPowerStatus: {
    pack: 1,
    fields: [
      ["BatTemp", "i16"],
      ["BatVoltage", "i16"],
      ["BatRemainingCapacity", "i16"],
      ["BatFullChargeCapacity", "i16"],
      ["BatAverageCurrent", "i16"],
      ["BatTimeToEmpty", "i16"],
      ["BatStateOfCharge", "i16"],
      ["BatStateOfHealth", "i16"],
      ["BatCycleCount", "i16"],
      ["ChargeStatus", "i16"],
      ["ExternalPowerState", "i16"],
    ],
  },
  TMSiTime: {
    pack: 1,
    fields: [
      ["Seconds", "i16"],
      ["Minutes", "i16"],
      ["Hours", "i16"],
      ["DayOfMonth", "i16"],
      ["Month", "i16"],
      ["Year", "i16"],
      ["WeekDay", "i16"],
      ["YearDay", "i16"],
    ],
  },
  TMSiInterfaceStatus: {
    pack: 1,
    fields: [
      ["InterfaceControl", "i8"],
      ["InterfaceStatus", "i8"],
    ],
  },
  TMSiDevSamplingCfg: {
    pack: 1,
    fields: [
      ["BaseSampleRate", "u16"],
      ["ImpedanceLimit", "i16"],
      ["LiveImpedance", "i8"],
    ],
  },
  TMSiDevChanRef: {
    pack: 1,
    fields: [
      ["ChanIdx", "u16"],
      ["ChanRefStatus", "i8"],
    ],
  },
  TMSiSampleMetadataHeader: {
    pack: 1,
    fields: [
      ["BaseFS", "u16"],
      ["NrOfChannels", "u16"],
      ["NrOfCyclingStates", "u16"],
      ["Interface", "i8"],
    ],
  },
  TMSiChannelMetadata: {
    pack: 1,
    fields: [
      ["ChanIdx", "u16"],
      ["ChannelType", "u16"],
      ["ChannelFormat", "u16"],
      ["ChanDivider", "i16"],
      ["ImpDivider", "i16"],
      ["ChannelBandWidth", "i32"],
      ["Unitconva", "f32"],
      ["Unitconvb", "f32"],
      ["Exp", "i16"],
      ["UnitName", ["char", 10]],
      ["ChanName", ["char", 10]],
      ["AltChanName", ["char", 10]],
    ],
  },
  TMSiCyclingStateMetadata: {
    pack: 1,
    fields: [
      ["CyclingIdx", "u16"],
      ["ST1Format", "u16"],
      ["ST2Format", "u16"],
      ["ST1Unitconva", "f32"],
      ["ST1Unitconvb", "f32"],
      ["ST2Unitconva", "f32"],
      ["ST2Unitconvb", "f32"],
      ["ST1Exp", "i16"],
      ["ST2Exp", "i16"],
      ["ST1UnitName", ["char", 10]],
      ["ST1ChanName", ["char", 10]],
      ["ST1AltChanName", ["char", 10]],
      ["ST2UnitName", ["char", 10]],
      ["ST2ChanName", ["char", 10]],
      ["ST2AltChanName", ["char", 10]],
    ],
  },
  TMSiImpedanceMetadata: {
    pack: 1,
    fields: [
      ["ChanIdx", "u16"],
      ["ChanName", ["char", 10]],
      ["ImpedanceReUnit", ["char", 10]],
      ["ImpedanceImUnit", ["char", 10]],
    ],
  },
  TMSiImpedanceSample: {
    pack: 1,
    fields: [
      ["ChanIdx", "u16"],
      ["ImpedanceRe", "i16"],
      ["ImpedanceIm", "i16"],
    ],
  },
  TMSiDevSampleRequest: {
    pack: 1,
    fields: [
      ["StartStop", "i8"],
      ["DisableLiveImp", "i8"],
      ["DisableAvrRefCalc", "i8"],
    ],
  },
  TMSiDevImpedanceRequest: {
    pack: 1,
    fields: [["StartStop", "i8"]],
  },
  TMSiDevCardStatus: {
    pack: 1,
    fields: [
      ["NrOfRecordings", "u16"],
      ["TotalSpace", "u32"],
      ["AvailableSpace", "u32"],
    ],
  },
  TMSiDeviceDriverVersionInfo: {
    pack: 1,
    fields: [
      ["DllVersion", "u32"],
      ["DllVersionString", ["char", 18]],
      ["LibUsbVersion", "u32"],
      ["LibUsbVersionString", ["char", 18]],
    ],
  },
  TMSiDevChName: {
    pack: 1,
    fields: [
      ["ChanIdx", "u16"],
      ["ChanName", ["char", 10]],
    ],
  },
  TMSiDevAltChName: {
    pack: 1,
    fields: [
      ["ChanIdx", "u16"],
      ["AltChanName", ["char", 10]],
    ],
  },
  TMSiDevCardRecCfg: {
    pack: 1,
    fields: [
      ["ProtoVer", "i16"],
      ["FileType", "i16"],
      ["StartControl", "i16"],
      ["EndControl", "i32"],
      ["StorageStatus", "i32"],
      ["InitIdentifier", "i32"],
      ["PrefixFileName", ["char", 16]],
      ["StartTime", "TMSiTime"],
      ["StopTime", "TMSiTime"],
      ["PreImp", "i16"],
      ["PreImpSec", "i16"],
      ["UserString1", ["char", 64]],
      ["UserString2", ["char", 64]],
    ],
  },
  TMSiDevCardFileInfo: {
    pack: 1,
    fields: [
      ["RecFileID", "u16"],
      ["RecFileName", ["char", 32]],
      ["StartTime", "TMSiTime"],
      ["StopTime", "TMSiTime"],
    ],
  },
  TMSiFileMetadataHeader: {
    pack: 1,
    fields: [
      ["BaseFS", "u16"],
      ["NrOfChannels", "u16"],
      ["NrOfCyclingStates", "u16"],
      ["NrOfImpReportChannels", "u16"],
      ["Interface", "i8"],
    ],
  },
  TMSiDevCardFileDetails: {
    pack: 1,
    fields: [
      ["RecFileID", "u16"],
      ["StorageStatus", "i32"],
      ["NumberOfSamples", "u32"],
      ["RecFileName", ["char", 32]],
      ["StartTime", "TMSiTime"],
      ["StopTime", "TMSiTime"],
      ["ImpAvailable", "i16"],
      ["UserString1", ["char", 64]],
      ["UserString2", ["char", 64]],
    ],
  },
  TMSiDevImpReportMetadata: {
    pack: 1,
    fields: [
      ["NrOfImpReportChannels", "u16"],
      ["ImpedanceReUnit", ["char", 10]],
      ["ImpedanceImUnit", ["char", 10]],
    ],
  },
  TMSiDevImpReport: {
    pack: 1,
    fields: [
      ["ChanIdx", "u16"],
      ["ChanName", ["char", 10]],
      ["ImpedanceRe", "i16"],
      ["ImpedanceIm", "i16"],
    ],
  },
  TMSiDevSetCardFileReq: {
    pack: 1,
    fields: [
      ["StartStop", "u16"],
      ["RecFileID", "u16"],
      ["StartCounter", "u32"],
      ["NumberOfSamples", "u32"],
    ],
  },
  TMSiEvent: {
    pack: 1,
    fields: [
      ["EventID", "u32"],
      ["Code", "u32"],
      ["TMSiDeviceID", "u16"],
      ["TMSiDongleID", "u16"],
    ],
  },
} as const;
