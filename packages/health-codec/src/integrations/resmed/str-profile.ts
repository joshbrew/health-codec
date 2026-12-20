/** Exact selected English STR label facts from the pinned source in docs/home-health/RESMED.md.
 * All matching channels survive in header order, including repeated Max PS/Min PS.
 * Labels are not a model, mode, generation, UTC or clinical compatibility detector.
 * Every setting is a reported native numeric field: no enum remapping, sentinel repair,
 * boolean coercion, implicit defaults or setting writes. Unknown labels remain native.
 */
const profiles = {
  mask: {
    /** Raw signed on/off slot counts. Reference semantics are device-noon minutes, with sentinels unchanged; no epoch intervals. */
    on: ["Mask On", "MaskOn"],
    off: ["Mask Off", "MaskOff"],
    /** Native event-count channel, not a list of clinical events. No on/off-count consistency is assumed. */
    events: ["Mask Events", "MaskEvents"],
    /** Reported duration in the header's unit/calibration, not independently measured sleep time. */
    duration: ["Mask Dur", "Duration"],
  },
  respiration: {
    leakMedian: ["Leak Med", "Leak.50"],
    leakMaximum: ["Leak Max", "Leak.Max"],
    leak95: ["Leak 95", "Leak.95"],
    respiratoryRateMedian: ["RR Med", "RespRate.50"],
    respiratoryRateMaximum: ["RR Max", "RespRate.Max"],
    respiratoryRate95: ["RR 95", "RespRate.95"],
    minuteVentilationMedian: ["Min Vent Med", "MinVent.50"],
    minuteVentilationMaximum: ["Min Vent Max", "MinVent.Max"],
    minuteVentilation95: ["Min Vent 95", "MinVent.95"],
    tidalVolumeMedian: ["Tid Vol Med", "TidVol.50"],
    tidalVolumeMaximum: ["Tid Vol Max", "TidVol.Max"],
    tidalVolume95: ["Tid Vol 95", "TidVol.95"],
    inspiratoryExpiratoryRatioMedian: ["I:E Med"],
    inspiratoryExpiratoryRatioMaximum: ["I:E Max"],
    inspiratoryExpiratoryRatio95: ["I:E 95"],
    /** Reported native indices, not recomputed AHI or a clinical assessment. Header units/offsets are retained. */
    reportedAHI: ["AHI"],
    reportedAI: ["AI"],
    reportedHI: ["HI"],
    reportedUAI: ["UAI"],
    reportedCAI: ["CAI"],
    reportedOAI: ["OAI"],
    reportedCSR: ["CSR"],
  },
  pressure: {
    maskPressureMedian: ["Mask Pres Med", "MaskPress.50"],
    maskPressureMaximum: ["Mask Pres Max", "MaskPress.Max"],
    maskPressure95: ["Mask Pres 95", "MaskPress.95"],
    targetExpiratoryPressureMedian: ["Exp Pres Med", "TgtEPAP.50"],
    targetExpiratoryPressureMaximum: ["Exp Pres Max", "TgtEPAP.Max"],
    targetExpiratoryPressure95: ["Exp Pres 95", "TgtEPAP.95"],
    targetInspiratoryPressureMedian: ["Insp Pres Med", "TgtIPAP.50"],
    targetInspiratoryPressureMaximum: ["Insp Pres Max", "TgtIPAP.Max"],
    targetInspiratoryPressure95: ["Insp Pres 95", "TgtIPAP.95"],
  },
  settings: {
    /** Original numeric code, without AirSense-generation remapping or automatic mode/feature selection. */
    mode: ["Mode"],
    inspiratoryPressure: ["Insp Pres", "IPAP", "S.BL.IPAP", "S.S.IPAP"],
    expiratoryPressure: ["Exp Pres", "EPAP", "S.BL.EPAP", "S.S.EPAP"],
    maximumPressure: ["Max Pressure", "S.AS.MaxPress", "S.A.MaxPress"],
    minimumPressure: ["Min Pressure", "S.AS.MinPress", "S.A.MinPress"],
    setPressure: ["Set Pressure", "S.C.Press"],
    maximumExpiratoryPressure: ["Max EPAP"],
    minimumExpiratoryPressure: ["Min EPAP", "S.VA.MinEPAP"],
    maximumInspiratoryPressure: ["Max IPAP", "S.VA.MaxIPAP"],
    minimumInspiratoryPressure: ["Min IPAP"],
    pressureSupport: ["PS", "S.VA.PS"],
    /** Can occur more than once for different modes; all occurrences remain in header order. */
    minimumPressureSupport: ["Min PS"],
    /** Can occur more than once for different modes; all occurrences remain in header order. */
    maximumPressureSupport: ["Max PS"],
    epr: ["EPR"],
    /** Native level is preserved even when EPR-enabled flags disagree; no gating/default is applied. */
    eprLevel: ["EPR Level", "S.EPR.Level"],
    cpapStartPressure: ["S.C.StartPress"],
    autosetStartPressure: ["S.AS.StartPress"],
    autoStartPressure: ["S.A.StartPress"],
    forHerStartPressure: ["S.AFH.StartPress"],
    bilevelStartPressure: ["S.BL.StartPress"],
    vAutoStartPressure: ["S.VA.StartPress"],
    ivapsStartPressure: ["S.i.StartPress"],
    asvStartPressure: ["S.AV.StartPress"],
    asvAutoStartPressure: ["S.AA.StartPress"],
    ivapsExpiratoryPressure: ["S.i.EPAP"],
    ivapsAutoExpiratoryPressure: ["S.i.EPAPAuto"],
    ivapsMinimumPressureSupport: ["S.i.MinPS"],
    ivapsMinimumExpiratoryPressure: ["S.i.MinEPAP"],
    ivapsMaximumExpiratoryPressure: ["S.i.MaxEPAP"],
    ivapsMaximumPressureSupport: ["S.i.MaxPS"],
    ivapsHeight: ["S.i.Height"],
    ivapsAlveolarMinuteVentilation: ["S.i.AlvMinVent"],
    ivapsRespiratoryRate: ["S.i.RespRate"],
    asvExpiratoryPressure: ["S.AV.EPAP"],
    asvMinimumPressureSupport: ["S.AV.MinPS"],
    asvMaximumPressureSupport: ["S.AV.MaxPS"],
    asvAutoMinimumExpiratoryPressure: ["S.AA.MinEPAP"],
    asvAutoMaximumExpiratoryPressure: ["S.AA.MaxEPAP"],
    asvAutoMinimumPressureSupport: ["S.AA.MinPS"],
    asvAutoMaximumPressureSupport: ["S.AA.MaxPS"],
    forHerMaximumPressure: ["S.AFH.MaxPress"],
    forHerMinimumPressure: ["S.AFH.MinPress"],
    autosetComfort: ["S.AS.Comfort"],
    eprType: ["S.EPR.EPRType"],
    /** Native numeric flag, including zero/unknown values; never coerced to boolean or generation-adjusted. */
    eprEnabled: ["S.EPR.EPREnable"],
    eprClinicalEnabled: ["S.EPR.ClinEnable"],
    /** Native ramp value/sentinel. Auto-ramp codes are not converted to durations or repaired. */
    rampTime: ["S.RampTime"],
    rampEnabled: ["S.RampEnable"],
    rampDownEnabled: ["S.RampDownEnable"],
    bilevelIbr: ["S.BL.IBR"],
    bilevelTargetRespiratoryRate: ["S.BL.TgtRR"],
    bilevelBackupRate: ["S.BL.BackupRate"],
    bilevelRespiratoryRate: ["S.BL.RespRate"],
    antibacterialFilter: ["S.ABFilter"],
    climateControl: ["S.ClimateControl"],
    mask: ["S.Mask"],
    patientAccess: ["S.PtAccess"],
    smartStart: ["S.SmartStart"],
    smartStop: ["S.SmartStop"],
    humidifierEnabled: ["S.HumEnable"],
    humidifierLevel: ["S.HumLevel"],
    temperatureEnabled: ["S.TempEnable"],
    temperature: ["S.Temp"],
    tube: ["S.Tube"],
    /** Exact S.* timing labels shared by several reference modes; no mode is selected from their presence. */
    sharedTimingEasyBreathe: ["S.EasyBreathe"],
    sharedTimingRiseEnable: ["S.RiseEnable"],
    sharedTimingRiseTime: ["S.RiseTime"],
    sharedTimingCycle: ["S.Cycle"],
    sharedTimingTrigger: ["S.Trigger"],
    sharedTimingTiMax: ["S.TiMax"],
    sharedTimingTiMin: ["S.TiMin"],
    /** Separate exact S.S.* fields; codes are not generation-adjusted or merged with S.* values. */
    sTimingEasyBreathe: ["S.S.EasyBreathe"],
    sTimingRiseEnable: ["S.S.RiseEnable"],
    sTimingRiseTime: ["S.S.RiseTime"],
    sTimingCycle: ["S.S.Cycle"],
    sTimingTrigger: ["S.S.Trigger"],
    sTimingTiMax: ["S.S.TiMax"],
    sTimingTiMin: ["S.S.TiMin"],
    vAutoTimingCycle: ["S.VA.Cycle"],
    vAutoTimingTrigger: ["S.VA.Trigger"],
    vAutoTimingTiMax: ["S.VA.TiMax"],
    vAutoTimingTiMin: ["S.VA.TiMin"],
  },
} as const;
for (const group of Object.values(profiles)) {
  for (const labels of Object.values(group)) Object.freeze(labels);
  Object.freeze(group);
}
/** Discover exact STR roles and labels. Median/95/maximum and reported indices are vendor summaries, never waveforms or recalculated diagnoses. */
export const resmedStrProfiles = Object.freeze(profiles);
export type ResmedStrGroup = keyof typeof profiles;
export type ResmedStrRole<G extends ResmedStrGroup> =
  keyof (typeof profiles)[G] & string;
