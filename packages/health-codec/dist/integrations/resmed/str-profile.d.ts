/** Exact selected English STR label facts from the pinned source in docs/home-health/RESMED.md.
 * All matching channels survive in header order, including repeated Max PS/Min PS.
 * Labels are not a model, mode, generation, UTC or clinical compatibility detector.
 * Every setting is a reported native numeric field: no enum remapping, sentinel repair,
 * boolean coercion, implicit defaults or setting writes. Unknown labels remain native.
 */
declare const profiles: {
    readonly mask: {
        /** Raw signed on/off slot counts. Reference semantics are device-noon minutes, with sentinels unchanged; no epoch intervals. */
        readonly on: readonly ["Mask On", "MaskOn"];
        readonly off: readonly ["Mask Off", "MaskOff"];
        /** Native event-count channel, not a list of clinical events. No on/off-count consistency is assumed. */
        readonly events: readonly ["Mask Events", "MaskEvents"];
        /** Reported duration in the header's unit/calibration, not independently measured sleep time. */
        readonly duration: readonly ["Mask Dur", "Duration"];
    };
    readonly respiration: {
        readonly leakMedian: readonly ["Leak Med", "Leak.50"];
        readonly leakMaximum: readonly ["Leak Max", "Leak.Max"];
        readonly leak95: readonly ["Leak 95", "Leak.95"];
        readonly respiratoryRateMedian: readonly ["RR Med", "RespRate.50"];
        readonly respiratoryRateMaximum: readonly ["RR Max", "RespRate.Max"];
        readonly respiratoryRate95: readonly ["RR 95", "RespRate.95"];
        readonly minuteVentilationMedian: readonly ["Min Vent Med", "MinVent.50"];
        readonly minuteVentilationMaximum: readonly ["Min Vent Max", "MinVent.Max"];
        readonly minuteVentilation95: readonly ["Min Vent 95", "MinVent.95"];
        readonly tidalVolumeMedian: readonly ["Tid Vol Med", "TidVol.50"];
        readonly tidalVolumeMaximum: readonly ["Tid Vol Max", "TidVol.Max"];
        readonly tidalVolume95: readonly ["Tid Vol 95", "TidVol.95"];
        readonly inspiratoryExpiratoryRatioMedian: readonly ["I:E Med"];
        readonly inspiratoryExpiratoryRatioMaximum: readonly ["I:E Max"];
        readonly inspiratoryExpiratoryRatio95: readonly ["I:E 95"];
        /** Reported native indices, not recomputed AHI or a clinical assessment. Header units/offsets are retained. */
        readonly reportedAHI: readonly ["AHI"];
        readonly reportedAI: readonly ["AI"];
        readonly reportedHI: readonly ["HI"];
        readonly reportedUAI: readonly ["UAI"];
        readonly reportedCAI: readonly ["CAI"];
        readonly reportedOAI: readonly ["OAI"];
        readonly reportedCSR: readonly ["CSR"];
    };
    readonly pressure: {
        readonly maskPressureMedian: readonly ["Mask Pres Med", "MaskPress.50"];
        readonly maskPressureMaximum: readonly ["Mask Pres Max", "MaskPress.Max"];
        readonly maskPressure95: readonly ["Mask Pres 95", "MaskPress.95"];
        readonly targetExpiratoryPressureMedian: readonly ["Exp Pres Med", "TgtEPAP.50"];
        readonly targetExpiratoryPressureMaximum: readonly ["Exp Pres Max", "TgtEPAP.Max"];
        readonly targetExpiratoryPressure95: readonly ["Exp Pres 95", "TgtEPAP.95"];
        readonly targetInspiratoryPressureMedian: readonly ["Insp Pres Med", "TgtIPAP.50"];
        readonly targetInspiratoryPressureMaximum: readonly ["Insp Pres Max", "TgtIPAP.Max"];
        readonly targetInspiratoryPressure95: readonly ["Insp Pres 95", "TgtIPAP.95"];
    };
    readonly settings: {
        /** Original numeric code, without AirSense-generation remapping or automatic mode/feature selection. */
        readonly mode: readonly ["Mode"];
        readonly inspiratoryPressure: readonly ["Insp Pres", "IPAP", "S.BL.IPAP", "S.S.IPAP"];
        readonly expiratoryPressure: readonly ["Exp Pres", "EPAP", "S.BL.EPAP", "S.S.EPAP"];
        readonly maximumPressure: readonly ["Max Pressure", "S.AS.MaxPress", "S.A.MaxPress"];
        readonly minimumPressure: readonly ["Min Pressure", "S.AS.MinPress", "S.A.MinPress"];
        readonly setPressure: readonly ["Set Pressure", "S.C.Press"];
        readonly maximumExpiratoryPressure: readonly ["Max EPAP"];
        readonly minimumExpiratoryPressure: readonly ["Min EPAP", "S.VA.MinEPAP"];
        readonly maximumInspiratoryPressure: readonly ["Max IPAP", "S.VA.MaxIPAP"];
        readonly minimumInspiratoryPressure: readonly ["Min IPAP"];
        readonly pressureSupport: readonly ["PS", "S.VA.PS"];
        /** Can occur more than once for different modes; all occurrences remain in header order. */
        readonly minimumPressureSupport: readonly ["Min PS"];
        /** Can occur more than once for different modes; all occurrences remain in header order. */
        readonly maximumPressureSupport: readonly ["Max PS"];
        readonly epr: readonly ["EPR"];
        /** Native level is preserved even when EPR-enabled flags disagree; no gating/default is applied. */
        readonly eprLevel: readonly ["EPR Level", "S.EPR.Level"];
        readonly cpapStartPressure: readonly ["S.C.StartPress"];
        readonly autosetStartPressure: readonly ["S.AS.StartPress"];
        readonly autoStartPressure: readonly ["S.A.StartPress"];
        readonly forHerStartPressure: readonly ["S.AFH.StartPress"];
        readonly bilevelStartPressure: readonly ["S.BL.StartPress"];
        readonly vAutoStartPressure: readonly ["S.VA.StartPress"];
        readonly ivapsStartPressure: readonly ["S.i.StartPress"];
        readonly asvStartPressure: readonly ["S.AV.StartPress"];
        readonly asvAutoStartPressure: readonly ["S.AA.StartPress"];
        readonly ivapsExpiratoryPressure: readonly ["S.i.EPAP"];
        readonly ivapsAutoExpiratoryPressure: readonly ["S.i.EPAPAuto"];
        readonly ivapsMinimumPressureSupport: readonly ["S.i.MinPS"];
        readonly ivapsMinimumExpiratoryPressure: readonly ["S.i.MinEPAP"];
        readonly ivapsMaximumExpiratoryPressure: readonly ["S.i.MaxEPAP"];
        readonly ivapsMaximumPressureSupport: readonly ["S.i.MaxPS"];
        readonly ivapsHeight: readonly ["S.i.Height"];
        readonly ivapsAlveolarMinuteVentilation: readonly ["S.i.AlvMinVent"];
        readonly ivapsRespiratoryRate: readonly ["S.i.RespRate"];
        readonly asvExpiratoryPressure: readonly ["S.AV.EPAP"];
        readonly asvMinimumPressureSupport: readonly ["S.AV.MinPS"];
        readonly asvMaximumPressureSupport: readonly ["S.AV.MaxPS"];
        readonly asvAutoMinimumExpiratoryPressure: readonly ["S.AA.MinEPAP"];
        readonly asvAutoMaximumExpiratoryPressure: readonly ["S.AA.MaxEPAP"];
        readonly asvAutoMinimumPressureSupport: readonly ["S.AA.MinPS"];
        readonly asvAutoMaximumPressureSupport: readonly ["S.AA.MaxPS"];
        readonly forHerMaximumPressure: readonly ["S.AFH.MaxPress"];
        readonly forHerMinimumPressure: readonly ["S.AFH.MinPress"];
        readonly autosetComfort: readonly ["S.AS.Comfort"];
        readonly eprType: readonly ["S.EPR.EPRType"];
        /** Native numeric flag, including zero/unknown values; never coerced to boolean or generation-adjusted. */
        readonly eprEnabled: readonly ["S.EPR.EPREnable"];
        readonly eprClinicalEnabled: readonly ["S.EPR.ClinEnable"];
        /** Native ramp value/sentinel. Auto-ramp codes are not converted to durations or repaired. */
        readonly rampTime: readonly ["S.RampTime"];
        readonly rampEnabled: readonly ["S.RampEnable"];
        readonly rampDownEnabled: readonly ["S.RampDownEnable"];
        readonly bilevelIbr: readonly ["S.BL.IBR"];
        readonly bilevelTargetRespiratoryRate: readonly ["S.BL.TgtRR"];
        readonly bilevelBackupRate: readonly ["S.BL.BackupRate"];
        readonly bilevelRespiratoryRate: readonly ["S.BL.RespRate"];
        readonly antibacterialFilter: readonly ["S.ABFilter"];
        readonly climateControl: readonly ["S.ClimateControl"];
        readonly mask: readonly ["S.Mask"];
        readonly patientAccess: readonly ["S.PtAccess"];
        readonly smartStart: readonly ["S.SmartStart"];
        readonly smartStop: readonly ["S.SmartStop"];
        readonly humidifierEnabled: readonly ["S.HumEnable"];
        readonly humidifierLevel: readonly ["S.HumLevel"];
        readonly temperatureEnabled: readonly ["S.TempEnable"];
        readonly temperature: readonly ["S.Temp"];
        readonly tube: readonly ["S.Tube"];
        /** Exact S.* timing labels shared by several reference modes; no mode is selected from their presence. */
        readonly sharedTimingEasyBreathe: readonly ["S.EasyBreathe"];
        readonly sharedTimingRiseEnable: readonly ["S.RiseEnable"];
        readonly sharedTimingRiseTime: readonly ["S.RiseTime"];
        readonly sharedTimingCycle: readonly ["S.Cycle"];
        readonly sharedTimingTrigger: readonly ["S.Trigger"];
        readonly sharedTimingTiMax: readonly ["S.TiMax"];
        readonly sharedTimingTiMin: readonly ["S.TiMin"];
        /** Separate exact S.S.* fields; codes are not generation-adjusted or merged with S.* values. */
        readonly sTimingEasyBreathe: readonly ["S.S.EasyBreathe"];
        readonly sTimingRiseEnable: readonly ["S.S.RiseEnable"];
        readonly sTimingRiseTime: readonly ["S.S.RiseTime"];
        readonly sTimingCycle: readonly ["S.S.Cycle"];
        readonly sTimingTrigger: readonly ["S.S.Trigger"];
        readonly sTimingTiMax: readonly ["S.S.TiMax"];
        readonly sTimingTiMin: readonly ["S.S.TiMin"];
        readonly vAutoTimingCycle: readonly ["S.VA.Cycle"];
        readonly vAutoTimingTrigger: readonly ["S.VA.Trigger"];
        readonly vAutoTimingTiMax: readonly ["S.VA.TiMax"];
        readonly vAutoTimingTiMin: readonly ["S.VA.TiMin"];
    };
};
/** Discover exact STR roles and labels. Median/95/maximum and reported indices are vendor summaries, never waveforms or recalculated diagnoses. */
export declare const resmedStrProfiles: Readonly<{
    readonly mask: {
        /** Raw signed on/off slot counts. Reference semantics are device-noon minutes, with sentinels unchanged; no epoch intervals. */
        readonly on: readonly ["Mask On", "MaskOn"];
        readonly off: readonly ["Mask Off", "MaskOff"];
        /** Native event-count channel, not a list of clinical events. No on/off-count consistency is assumed. */
        readonly events: readonly ["Mask Events", "MaskEvents"];
        /** Reported duration in the header's unit/calibration, not independently measured sleep time. */
        readonly duration: readonly ["Mask Dur", "Duration"];
    };
    readonly respiration: {
        readonly leakMedian: readonly ["Leak Med", "Leak.50"];
        readonly leakMaximum: readonly ["Leak Max", "Leak.Max"];
        readonly leak95: readonly ["Leak 95", "Leak.95"];
        readonly respiratoryRateMedian: readonly ["RR Med", "RespRate.50"];
        readonly respiratoryRateMaximum: readonly ["RR Max", "RespRate.Max"];
        readonly respiratoryRate95: readonly ["RR 95", "RespRate.95"];
        readonly minuteVentilationMedian: readonly ["Min Vent Med", "MinVent.50"];
        readonly minuteVentilationMaximum: readonly ["Min Vent Max", "MinVent.Max"];
        readonly minuteVentilation95: readonly ["Min Vent 95", "MinVent.95"];
        readonly tidalVolumeMedian: readonly ["Tid Vol Med", "TidVol.50"];
        readonly tidalVolumeMaximum: readonly ["Tid Vol Max", "TidVol.Max"];
        readonly tidalVolume95: readonly ["Tid Vol 95", "TidVol.95"];
        readonly inspiratoryExpiratoryRatioMedian: readonly ["I:E Med"];
        readonly inspiratoryExpiratoryRatioMaximum: readonly ["I:E Max"];
        readonly inspiratoryExpiratoryRatio95: readonly ["I:E 95"];
        /** Reported native indices, not recomputed AHI or a clinical assessment. Header units/offsets are retained. */
        readonly reportedAHI: readonly ["AHI"];
        readonly reportedAI: readonly ["AI"];
        readonly reportedHI: readonly ["HI"];
        readonly reportedUAI: readonly ["UAI"];
        readonly reportedCAI: readonly ["CAI"];
        readonly reportedOAI: readonly ["OAI"];
        readonly reportedCSR: readonly ["CSR"];
    };
    readonly pressure: {
        readonly maskPressureMedian: readonly ["Mask Pres Med", "MaskPress.50"];
        readonly maskPressureMaximum: readonly ["Mask Pres Max", "MaskPress.Max"];
        readonly maskPressure95: readonly ["Mask Pres 95", "MaskPress.95"];
        readonly targetExpiratoryPressureMedian: readonly ["Exp Pres Med", "TgtEPAP.50"];
        readonly targetExpiratoryPressureMaximum: readonly ["Exp Pres Max", "TgtEPAP.Max"];
        readonly targetExpiratoryPressure95: readonly ["Exp Pres 95", "TgtEPAP.95"];
        readonly targetInspiratoryPressureMedian: readonly ["Insp Pres Med", "TgtIPAP.50"];
        readonly targetInspiratoryPressureMaximum: readonly ["Insp Pres Max", "TgtIPAP.Max"];
        readonly targetInspiratoryPressure95: readonly ["Insp Pres 95", "TgtIPAP.95"];
    };
    readonly settings: {
        /** Original numeric code, without AirSense-generation remapping or automatic mode/feature selection. */
        readonly mode: readonly ["Mode"];
        readonly inspiratoryPressure: readonly ["Insp Pres", "IPAP", "S.BL.IPAP", "S.S.IPAP"];
        readonly expiratoryPressure: readonly ["Exp Pres", "EPAP", "S.BL.EPAP", "S.S.EPAP"];
        readonly maximumPressure: readonly ["Max Pressure", "S.AS.MaxPress", "S.A.MaxPress"];
        readonly minimumPressure: readonly ["Min Pressure", "S.AS.MinPress", "S.A.MinPress"];
        readonly setPressure: readonly ["Set Pressure", "S.C.Press"];
        readonly maximumExpiratoryPressure: readonly ["Max EPAP"];
        readonly minimumExpiratoryPressure: readonly ["Min EPAP", "S.VA.MinEPAP"];
        readonly maximumInspiratoryPressure: readonly ["Max IPAP", "S.VA.MaxIPAP"];
        readonly minimumInspiratoryPressure: readonly ["Min IPAP"];
        readonly pressureSupport: readonly ["PS", "S.VA.PS"];
        /** Can occur more than once for different modes; all occurrences remain in header order. */
        readonly minimumPressureSupport: readonly ["Min PS"];
        /** Can occur more than once for different modes; all occurrences remain in header order. */
        readonly maximumPressureSupport: readonly ["Max PS"];
        readonly epr: readonly ["EPR"];
        /** Native level is preserved even when EPR-enabled flags disagree; no gating/default is applied. */
        readonly eprLevel: readonly ["EPR Level", "S.EPR.Level"];
        readonly cpapStartPressure: readonly ["S.C.StartPress"];
        readonly autosetStartPressure: readonly ["S.AS.StartPress"];
        readonly autoStartPressure: readonly ["S.A.StartPress"];
        readonly forHerStartPressure: readonly ["S.AFH.StartPress"];
        readonly bilevelStartPressure: readonly ["S.BL.StartPress"];
        readonly vAutoStartPressure: readonly ["S.VA.StartPress"];
        readonly ivapsStartPressure: readonly ["S.i.StartPress"];
        readonly asvStartPressure: readonly ["S.AV.StartPress"];
        readonly asvAutoStartPressure: readonly ["S.AA.StartPress"];
        readonly ivapsExpiratoryPressure: readonly ["S.i.EPAP"];
        readonly ivapsAutoExpiratoryPressure: readonly ["S.i.EPAPAuto"];
        readonly ivapsMinimumPressureSupport: readonly ["S.i.MinPS"];
        readonly ivapsMinimumExpiratoryPressure: readonly ["S.i.MinEPAP"];
        readonly ivapsMaximumExpiratoryPressure: readonly ["S.i.MaxEPAP"];
        readonly ivapsMaximumPressureSupport: readonly ["S.i.MaxPS"];
        readonly ivapsHeight: readonly ["S.i.Height"];
        readonly ivapsAlveolarMinuteVentilation: readonly ["S.i.AlvMinVent"];
        readonly ivapsRespiratoryRate: readonly ["S.i.RespRate"];
        readonly asvExpiratoryPressure: readonly ["S.AV.EPAP"];
        readonly asvMinimumPressureSupport: readonly ["S.AV.MinPS"];
        readonly asvMaximumPressureSupport: readonly ["S.AV.MaxPS"];
        readonly asvAutoMinimumExpiratoryPressure: readonly ["S.AA.MinEPAP"];
        readonly asvAutoMaximumExpiratoryPressure: readonly ["S.AA.MaxEPAP"];
        readonly asvAutoMinimumPressureSupport: readonly ["S.AA.MinPS"];
        readonly asvAutoMaximumPressureSupport: readonly ["S.AA.MaxPS"];
        readonly forHerMaximumPressure: readonly ["S.AFH.MaxPress"];
        readonly forHerMinimumPressure: readonly ["S.AFH.MinPress"];
        readonly autosetComfort: readonly ["S.AS.Comfort"];
        readonly eprType: readonly ["S.EPR.EPRType"];
        /** Native numeric flag, including zero/unknown values; never coerced to boolean or generation-adjusted. */
        readonly eprEnabled: readonly ["S.EPR.EPREnable"];
        readonly eprClinicalEnabled: readonly ["S.EPR.ClinEnable"];
        /** Native ramp value/sentinel. Auto-ramp codes are not converted to durations or repaired. */
        readonly rampTime: readonly ["S.RampTime"];
        readonly rampEnabled: readonly ["S.RampEnable"];
        readonly rampDownEnabled: readonly ["S.RampDownEnable"];
        readonly bilevelIbr: readonly ["S.BL.IBR"];
        readonly bilevelTargetRespiratoryRate: readonly ["S.BL.TgtRR"];
        readonly bilevelBackupRate: readonly ["S.BL.BackupRate"];
        readonly bilevelRespiratoryRate: readonly ["S.BL.RespRate"];
        readonly antibacterialFilter: readonly ["S.ABFilter"];
        readonly climateControl: readonly ["S.ClimateControl"];
        readonly mask: readonly ["S.Mask"];
        readonly patientAccess: readonly ["S.PtAccess"];
        readonly smartStart: readonly ["S.SmartStart"];
        readonly smartStop: readonly ["S.SmartStop"];
        readonly humidifierEnabled: readonly ["S.HumEnable"];
        readonly humidifierLevel: readonly ["S.HumLevel"];
        readonly temperatureEnabled: readonly ["S.TempEnable"];
        readonly temperature: readonly ["S.Temp"];
        readonly tube: readonly ["S.Tube"];
        /** Exact S.* timing labels shared by several reference modes; no mode is selected from their presence. */
        readonly sharedTimingEasyBreathe: readonly ["S.EasyBreathe"];
        readonly sharedTimingRiseEnable: readonly ["S.RiseEnable"];
        readonly sharedTimingRiseTime: readonly ["S.RiseTime"];
        readonly sharedTimingCycle: readonly ["S.Cycle"];
        readonly sharedTimingTrigger: readonly ["S.Trigger"];
        readonly sharedTimingTiMax: readonly ["S.TiMax"];
        readonly sharedTimingTiMin: readonly ["S.TiMin"];
        /** Separate exact S.S.* fields; codes are not generation-adjusted or merged with S.* values. */
        readonly sTimingEasyBreathe: readonly ["S.S.EasyBreathe"];
        readonly sTimingRiseEnable: readonly ["S.S.RiseEnable"];
        readonly sTimingRiseTime: readonly ["S.S.RiseTime"];
        readonly sTimingCycle: readonly ["S.S.Cycle"];
        readonly sTimingTrigger: readonly ["S.S.Trigger"];
        readonly sTimingTiMax: readonly ["S.S.TiMax"];
        readonly sTimingTiMin: readonly ["S.S.TiMin"];
        readonly vAutoTimingCycle: readonly ["S.VA.Cycle"];
        readonly vAutoTimingTrigger: readonly ["S.VA.Trigger"];
        readonly vAutoTimingTiMax: readonly ["S.VA.TiMax"];
        readonly vAutoTimingTiMin: readonly ["S.VA.TiMin"];
    };
}>;
export type ResmedStrGroup = keyof typeof profiles;
export type ResmedStrRole<G extends ResmedStrGroup> = keyof (typeof profiles)[G] & string;
export {};
