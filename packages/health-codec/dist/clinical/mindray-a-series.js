// src/integrations/mindray-a-series/types.ts
var mindrayAseriesSerialSettings = Object.freeze({
  baudRate: 115200,
  dataBits: 8,
  stopBits: 1,
  parity: "none",
  flowControl: "none"
});
var MindrayAseriesError = class extends Error {
  constructor(code) {
    super(`Mindray A-Series ${code}`);
    this.code = code;
  }
  code;
  name = "MindrayAseriesError";
};

// src/integrations/mindray-a-series/catalog-data.ts
var aSeriesTermRecords = [
  {
    kind: "unit",
    identifier: "265216",
    referenceId: "MDC_DIM_L_PER_MIN",
    codingSystem: "MDC",
    path: null,
    threshold: null,
    sourcePages: [52]
  },
  {
    kind: "unit",
    identifier: "263762",
    referenceId: "MDC_DIM_MILLI_L",
    codingSystem: "MDC",
    path: null,
    threshold: null,
    sourcePages: [52]
  },
  {
    kind: "unit",
    identifier: "266048",
    referenceId: "MDC_DIM_CM_H2O",
    codingSystem: "MDC",
    path: null,
    threshold: null,
    sourcePages: [52]
  },
  {
    kind: "unit",
    identifier: "264320",
    referenceId: "MDC_DIM_SEC",
    codingSystem: "MDC",
    path: null,
    threshold: null,
    sourcePages: [52]
  },
  {
    kind: "unit",
    identifier: "263875",
    referenceId: "MDC_DIM_KILO_G",
    codingSystem: "MDC",
    path: null,
    threshold: null,
    sourcePages: [52]
  },
  {
    kind: "unit",
    identifier: "268064",
    referenceId: "MDC_DIM_CM_H2O_PER_L_PER_SEC",
    codingSystem: "MDC",
    path: null,
    threshold: null,
    sourcePages: [52]
  },
  {
    kind: "unit",
    identifier: "268050",
    referenceId: "MDC_DIM_MILLI_L_PER_CM_H2O",
    codingSystem: "MDC",
    path: null,
    threshold: null,
    sourcePages: [52]
  },
  {
    kind: "unit",
    identifier: "266016",
    referenceId: "MDC_DIM_MMHG",
    codingSystem: "MDC",
    path: null,
    threshold: null,
    sourcePages: [52]
  },
  {
    kind: "unit",
    identifier: "264640",
    referenceId: "MDC_DIM_HZ",
    codingSystem: "MDC",
    path: null,
    threshold: null,
    sourcePages: [52]
  },
  {
    kind: "unit",
    identifier: "264672",
    referenceId: "MDC_DIM_PER_MIN",
    codingSystem: "MDC",
    path: null,
    threshold: null,
    sourcePages: [52]
  },
  {
    kind: "unit",
    identifier: "264928",
    referenceId: "MDC_DIM_RESP_PER_MIN",
    codingSystem: "MDC",
    path: null,
    threshold: null,
    sourcePages: [52]
  },
  {
    kind: "unit",
    identifier: "264864",
    referenceId: "MDC_DIM_BEAT_PER_MIN",
    codingSystem: "MDC",
    path: null,
    threshold: null,
    sourcePages: [52]
  },
  {
    kind: "unit",
    identifier: "268576",
    referenceId: "MDC_DIM_DECIBEL",
    codingSystem: "MDC",
    path: null,
    threshold: null,
    sourcePages: [53]
  },
  {
    kind: "unit",
    identifier: "262656",
    referenceId: "MDC_DIM_DIMLESS",
    codingSystem: "MDC",
    path: null,
    threshold: null,
    sourcePages: [53]
  },
  {
    kind: "unit",
    identifier: "262688",
    referenceId: "MDC_DIM_PERCENT",
    codingSystem: "MDC",
    path: null,
    threshold: null,
    sourcePages: [53]
  },
  {
    kind: "unit",
    identifier: "266419",
    referenceId: "MDC_DIM_MICRO_VOLT",
    codingSystem: "MDC",
    path: null,
    threshold: null,
    sourcePages: [53]
  },
  {
    kind: "unit",
    identifier: "265266",
    referenceId: "MDC_DIM_MILLI_L_PER_HR",
    codingSystem: "MDC",
    path: null,
    threshold: null,
    sourcePages: [53]
  },
  {
    kind: "unit",
    identifier: "263441",
    referenceId: "MDC_DIM_CENTI_M",
    codingSystem: "MDC",
    path: null,
    threshold: null,
    sourcePages: [53]
  },
  {
    kind: "setting",
    identifier: "16929048",
    referenceId: "MDC_RATIO_IE_SETTING",
    codingSystem: "MDC",
    path: "1.3.2.16929048",
    threshold: null,
    sourcePages: [53]
  },
  {
    kind: "setting",
    identifier: "16930020",
    referenceId: "MDC_VENT_FLOW_TRIG_SENS_SETTING",
    codingSystem: "MDC",
    path: "1.3.2.16930020",
    threshold: null,
    sourcePages: [53]
  },
  {
    kind: "setting",
    identifier: "16929196",
    referenceId: "MDC_VENT_VOL_TIDAL_SETTING",
    codingSystem: "MDC",
    path: "1.3.2.16929196",
    threshold: null,
    sourcePages: [53]
  },
  {
    kind: "setting",
    identifier: "16928802",
    referenceId: "MDC_VENT_RESP_RATE_SETTING",
    codingSystem: "MDC",
    path: "1.3.2.16928802",
    threshold: null,
    sourcePages: [53]
  },
  {
    kind: "setting",
    identifier: "16929698",
    referenceId: "MDC_VENT_RESP_BACKUP_RATE_SETTING",
    codingSystem: "MDC",
    path: "1.3.2.16929698",
    threshold: null,
    sourcePages: [53]
  },
  {
    kind: "setting",
    identifier: "16929192",
    referenceId: "MDC_VENT_PRESS_AWAY_END_EXP_POS_SETTING",
    codingSystem: "MDC",
    path: "1.3.2.16929192",
    threshold: null,
    sourcePages: [53]
  },
  {
    kind: "setting",
    identifier: "16929964",
    referenceId: "MDC_VENT_PRESS_AWAY_LIMIT_SETTING",
    codingSystem: "MDC",
    path: "1.3.2.16929964",
    threshold: null,
    sourcePages: [53]
  },
  {
    kind: "setting",
    identifier: "16929188",
    referenceId: "MDC_VENT_PRESS_AWAY_SETTING",
    codingSystem: "MDC",
    path: "1.3.2.16929188",
    threshold: null,
    sourcePages: [53]
  },
  {
    kind: "setting",
    identifier: "16929952",
    referenceId: "MDC_VENT_PRESS_AWAY_DELTA_SUPP_SETTING",
    codingSystem: "MDC",
    path: "1.3.2.16929952",
    threshold: null,
    sourcePages: [53]
  },
  {
    kind: "setting",
    identifier: "16929632",
    referenceId: "MDC_VENT_TIME_PD_INSP_SETTING",
    codingSystem: "MDC",
    path: "1.3.2.16929632",
    threshold: null,
    sourcePages: [53]
  },
  {
    kind: "setting",
    identifier: "16929984",
    referenceId: "MDC_VENT_PRESS_AWAY_RISETIME_CTLD_SETTING",
    codingSystem: "MDC",
    path: "1.3.2.16929984",
    threshold: null,
    sourcePages: [53]
  },
  {
    kind: "setting",
    identifier: "16929844",
    referenceId: "MDC_VENT_TIME_PD_INSP_PAUSE_PERCENT_SETTING",
    codingSystem: "MDC",
    path: "1.3.2.16929844",
    threshold: null,
    sourcePages: [54]
  },
  {
    kind: "setting",
    identifier: "16929832",
    referenceId: "MDC_VENT_TIME_PD_INSP_BACKUP_SETTING",
    codingSystem: "MDC",
    path: "1.3.2.16929832",
    threshold: null,
    sourcePages: [54]
  },
  {
    kind: "setting",
    identifier: "16930372",
    referenceId: "MDC_FLOW_O2_FG_SETTING",
    codingSystem: "MDC",
    path: "1.3.3.16930372",
    threshold: null,
    sourcePages: [54]
  },
  {
    kind: "setting",
    identifier: "16930308",
    referenceId: "MDC_FLOW_N2O_FG_SETTING",
    codingSystem: "MDC",
    path: "1.3.3.16930308",
    threshold: null,
    sourcePages: [54]
  },
  {
    kind: "setting",
    identifier: "16930092",
    referenceId: "MDC_FLOW_AIR_FG_SETTING",
    codingSystem: "MDC",
    path: "1.3.3.16930092",
    threshold: null,
    sourcePages: [54]
  },
  {
    kind: "setting",
    identifier: "20043",
    referenceId: "MNDRY_VENT_APNEA_RATIO_IE_SETTING",
    codingSystem: "99MNDRY",
    path: "1.3.2.20043",
    threshold: null,
    sourcePages: [54]
  },
  {
    kind: "setting",
    identifier: "20026",
    referenceId: "MNDRY_VENT_EXP_TRIGGER_SETTING",
    codingSystem: "99MNDRY",
    path: "1.3.2.20026",
    threshold: null,
    sourcePages: [54]
  },
  {
    kind: "setting",
    identifier: "16929644",
    referenceId: "MDC_VENT_PRESS_TRIG_SENS_SETTING",
    codingSystem: "MDC",
    path: "1.3.2.16929644",
    threshold: null,
    sourcePages: [54]
  },
  {
    kind: "setting",
    identifier: "20044",
    referenceId: "MNDRY_VENT_TRIGGER_WINDOW_SETTING",
    codingSystem: "99MNDRY",
    path: "1.3.2.20044",
    threshold: null,
    sourcePages: [54]
  },
  {
    kind: "setting",
    identifier: "16929944",
    referenceId: "MDC_VENT_PRESS_AWAY_DELTA_BACKUP_SETTING",
    codingSystem: "MDC",
    path: "1.3.2.16929944",
    threshold: null,
    sourcePages: [54]
  },
  {
    kind: "setting",
    identifier: "16929956",
    referenceId: "MDC_VENT_PRESS_AWAY_INSP_PHIGH_SETTING",
    codingSystem: "MDC",
    path: "1.3.2.16929956",
    threshold: null,
    sourcePages: [54]
  },
  {
    kind: "setting",
    identifier: "16929960",
    referenceId: "MDC_VENT_PRESS_AWAY_EXP_PLOW_SETTING",
    codingSystem: "MDC",
    path: "1.3.2.16929960",
    threshold: null,
    sourcePages: [54]
  },
  {
    kind: "setting",
    identifier: "16929860",
    referenceId: "MDC_VENT_TIME_PD_INSP_THIGH_SETTING",
    codingSystem: "MDC",
    path: "1.3.2.16929860",
    threshold: null,
    sourcePages: [54]
  },
  {
    kind: "setting",
    identifier: "16929864",
    referenceId: "MDC_VENT_TIME_PD_EXP_TLOW_SETTING",
    codingSystem: "MDC",
    path: "1.3.2.16929864",
    threshold: null,
    sourcePages: [55]
  },
  {
    kind: "setting",
    identifier: "20046",
    referenceId: "MNDRY_RM_AUTO_MODE_BREATHS_SETTING",
    codingSystem: "99MNDRY",
    path: "1.3.2.20046",
    threshold: null,
    sourcePages: [55]
  },
  {
    kind: "setting",
    identifier: "20089",
    referenceId: "MNDRY_RM_MANUAL_HOLD_PRESS_SETTING",
    codingSystem: "99MNDRY",
    path: "1.3.2.20089",
    threshold: null,
    sourcePages: [55]
  },
  {
    kind: "setting",
    identifier: "20090",
    referenceId: "MNDRY_RM_MANUAL_PD_HOLD_SETTING",
    codingSystem: "99MNDRY",
    path: "1.3.2.20090",
    threshold: null,
    sourcePages: [55]
  },
  {
    kind: "ventilation-mode",
    identifier: "184352",
    referenceId: "MDC_VENT_MODE",
    codingSystem: "MDC",
    path: "1.3.1.184352",
    threshold: null,
    sourcePages: [55]
  },
  {
    kind: "ventilation-mode-value",
    identifier: "50000",
    referenceId: "MNDRY_VENT_MODE_MANUAL",
    codingSystem: "99MNDRY",
    path: null,
    threshold: null,
    sourcePages: [55]
  },
  {
    kind: "ventilation-mode-value",
    identifier: "50001",
    referenceId: "MNDRY_VENT_MODE_ACGO",
    codingSystem: "99MNDRY",
    path: null,
    threshold: null,
    sourcePages: [55]
  },
  {
    kind: "ventilation-mode-value",
    identifier: "50002",
    referenceId: "MNDRY_VENT_MODE_MANUAL_PLUS_ALM_OFF",
    codingSystem: "99MNDRY",
    path: null,
    threshold: null,
    sourcePages: [55]
  },
  {
    kind: "ventilation-mode-value",
    identifier: "50003",
    referenceId: "MNDRY_VENT_MODE_MANUAL_PLUS_BYPASS",
    codingSystem: "99MNDRY",
    path: null,
    threshold: null,
    sourcePages: [55]
  },
  {
    kind: "ventilation-mode-value",
    identifier: "50004",
    referenceId: "MNDRY_VENT_MODE_MANUAL_PLUS_MONITOR",
    codingSystem: "99MNDRY",
    path: null,
    threshold: null,
    sourcePages: [55]
  },
  {
    kind: "ventilation-mode-value",
    identifier: "50005",
    referenceId: "MNDRY_VENT_MODE_VCV",
    codingSystem: "99MNDRY",
    path: null,
    threshold: null,
    sourcePages: [55]
  },
  {
    kind: "ventilation-mode-value",
    identifier: "50006",
    referenceId: "MNDRY_VENT_MODE_PS",
    codingSystem: "99MNDRY",
    path: null,
    threshold: null,
    sourcePages: [55]
  },
  {
    kind: "ventilation-mode-value",
    identifier: "50008",
    referenceId: "MNDRY_VENT_MODE_SIMVVC_PLUS_PS",
    codingSystem: "99MNDRY",
    path: null,
    threshold: null,
    sourcePages: [55]
  },
  {
    kind: "ventilation-mode-value",
    identifier: "50010",
    referenceId: "MNDRY_VENT_MODE_SIMVPC_PLUS_PS",
    codingSystem: "99MNDRY",
    path: null,
    threshold: null,
    sourcePages: [56]
  },
  {
    kind: "ventilation-mode-value",
    identifier: "50011",
    referenceId: "MNDRY_VENT_MODE_PCV",
    codingSystem: "99MNDRY",
    path: null,
    threshold: null,
    sourcePages: [56]
  },
  {
    kind: "ventilation-mode-value",
    identifier: "50012",
    referenceId: "MNDRY_VENT_MODE_PCV_PLUS_VG",
    codingSystem: "99MNDRY",
    path: null,
    threshold: null,
    sourcePages: [56]
  },
  {
    kind: "ventilation-mode-value",
    identifier: "50013",
    referenceId: "MNDRY_MODE_AVNF",
    codingSystem: "99MNDRY",
    path: null,
    threshold: null,
    sourcePages: [56]
  },
  {
    kind: "ventilation-mode-value",
    identifier: "50021",
    referenceId: "MNDRY_VENT_MODE_CPAP_PLUS_PS",
    codingSystem: "99MNDRY",
    path: null,
    threshold: null,
    sourcePages: [56]
  },
  {
    kind: "ventilation-mode-value",
    identifier: "50017",
    referenceId: "MNDRY_VENT_MODE_APRV",
    codingSystem: "99MNDRY",
    path: null,
    threshold: null,
    sourcePages: [56]
  },
  {
    kind: "ventilation-mode-value",
    identifier: "50023",
    referenceId: "MNDRY_VENT_MODE_RM",
    codingSystem: "99MNDRY",
    path: null,
    threshold: null,
    sourcePages: [56]
  },
  {
    kind: "ventilation-mode-value",
    identifier: "50035",
    referenceId: "MNDRY_VENT_MODE_SIMVVG_PLUS_PS",
    codingSystem: "99MNDRY",
    path: null,
    threshold: null,
    sourcePages: [56]
  },
  {
    kind: "ventilation-mode-value",
    identifier: "50063",
    referenceId: "MNDRY_VENT_MODE_VCV_PLUS_BYPASS",
    codingSystem: "99MNDRY",
    path: null,
    threshold: null,
    sourcePages: [56]
  },
  {
    kind: "status",
    identifier: "202886",
    referenceId: "MDC_EVT_STAT_DEV",
    codingSystem: "MDC",
    path: "1.1.1.202886",
    threshold: null,
    sourcePages: [56]
  },
  {
    kind: "status",
    identifier: "30002",
    referenceId: "MNDRY_EVT_STAT_MODE_DEV",
    codingSystem: "99MNDRY",
    path: "1.1.1.30002",
    threshold: null,
    sourcePages: [56]
  },
  {
    kind: "status",
    identifier: "30005",
    referenceId: "MNDRY_EVT_PATIENT_TYPE",
    codingSystem: "99MNDRY",
    path: "1.1.1.30005",
    threshold: null,
    sourcePages: [56]
  },
  {
    kind: "status",
    identifier: "30007",
    referenceId: "MNDRY_EVT_STAT_WARMER_ON_BOOL",
    codingSystem: "99MNDRY",
    path: "1.3.1.30007",
    threshold: null,
    sourcePages: [56]
  },
  {
    kind: "device-status-value",
    identifier: "202834",
    referenceId: "MDC_EVT_STAT_OFF",
    codingSystem: "MDC",
    path: null,
    threshold: null,
    sourcePages: [57]
  },
  {
    kind: "device-status-value",
    identifier: "202902",
    referenceId: "MDC_EVT_STAT_RUNNING",
    codingSystem: "MDC",
    path: null,
    threshold: null,
    sourcePages: [57]
  },
  {
    kind: "device-status-value",
    identifier: "202836",
    referenceId: "MDC_EVT_STAT_STANDBY",
    codingSystem: "MDC",
    path: null,
    threshold: null,
    sourcePages: [57]
  },
  {
    kind: "device-mode-value",
    identifier: "30003",
    referenceId: "MNDRY_EVT_STAT_MODE_NORMAL",
    codingSystem: "99MNDRY",
    path: null,
    threshold: null,
    sourcePages: [57]
  },
  {
    kind: "device-mode-value",
    identifier: "202840",
    referenceId: "MDC_EVT_STAT_MODE_TEST",
    codingSystem: "MDC",
    path: null,
    threshold: null,
    sourcePages: [57]
  },
  {
    kind: "device-mode-value",
    identifier: "30004",
    referenceId: "MNDRY_EVT_STAT_MODE_DEMO",
    codingSystem: "99MNDRY",
    path: null,
    threshold: null,
    sourcePages: [57]
  },
  {
    kind: "patient-type-value",
    identifier: "202890",
    referenceId: "MDC_EVT_STAT_DEV_MODE_ADULT",
    codingSystem: "MDC",
    path: null,
    threshold: null,
    sourcePages: [57]
  },
  {
    kind: "patient-type-value",
    identifier: "202888",
    referenceId: "MDC_EVT_STAT_DEV_MODE_PEDIATRIC",
    codingSystem: "MDC",
    path: null,
    threshold: null,
    sourcePages: [57]
  },
  {
    kind: "patient-type-value",
    identifier: "30006",
    referenceId: "MNDRY_EVT_STAT_DEV_MODE_INFANT",
    codingSystem: "99MNDRY",
    path: null,
    threshold: null,
    sourcePages: [57]
  },
  {
    kind: "boolean-value",
    identifier: "30000",
    referenceId: "MDC_TRUE",
    codingSystem: "99MNDRY",
    path: null,
    threshold: null,
    sourcePages: [57]
  },
  {
    kind: "boolean-value",
    identifier: "30001",
    referenceId: "MDC_FALSE",
    codingSystem: "99MNDRY",
    path: null,
    threshold: null,
    sourcePages: [57]
  },
  {
    kind: "measurement",
    identifier: "188736",
    referenceId: "MDC_MASS_BODY_ACTUAL",
    codingSystem: "MDC",
    path: "1.2.1.188736",
    threshold: null,
    sourcePages: [58]
  },
  {
    kind: "measurement",
    identifier: "151832",
    referenceId: "MDC_RATIO_IE",
    codingSystem: "MDC",
    path: "1.3.2.151832",
    threshold: null,
    sourcePages: [58]
  },
  {
    kind: "measurement",
    identifier: "151793",
    referenceId: "MDC_PRESS_AWAY_MAX",
    codingSystem: "MDC",
    path: "1.3.2.151793",
    threshold: null,
    sourcePages: [58]
  },
  {
    kind: "measurement",
    identifier: "151819",
    referenceId: "MDC_PRESS_AWAY_INSP_MEAN",
    codingSystem: "MDC",
    path: "1.3.2.151819",
    threshold: null,
    sourcePages: [58]
  },
  {
    kind: "measurement",
    identifier: "151784",
    referenceId: "MDC_PRESS_RESP_PLAT",
    codingSystem: "MDC",
    path: "1.3.2.151784",
    threshold: null,
    sourcePages: [58]
  },
  {
    kind: "measurement",
    identifier: "151976",
    referenceId: "MDC_VENT_PRESS_AWAY_END_EXP_POS",
    codingSystem: "MDC",
    path: "1.3.2.151976",
    threshold: null,
    sourcePages: [58]
  },
  {
    kind: "measurement",
    identifier: "151880",
    referenceId: "MDC_VOL_MINUTE_AWAY",
    codingSystem: "MDC",
    path: "1.3.2.151880",
    threshold: null,
    sourcePages: [58]
  },
  {
    kind: "measurement",
    identifier: "152664",
    referenceId: "MDC_VOL_AWAY_TIDAL_EXP",
    codingSystem: "MDC",
    path: "1.3.2.152664",
    threshold: null,
    sourcePages: [58]
  },
  {
    kind: "measurement",
    identifier: "152660",
    referenceId: "MDC_VOL_AWAY_TIDAL_INSP",
    codingSystem: "MDC",
    path: "1.3.2.152660",
    threshold: null,
    sourcePages: [58]
  },
  {
    kind: "measurement",
    identifier: "550",
    referenceId: "MNDRY_VOL_AWAY_TIDAL_DELTA",
    codingSystem: "99MNDRY",
    path: "1.3.2.550",
    threshold: null,
    sourcePages: [58]
  },
  {
    kind: "measurement",
    identifier: "151570",
    referenceId: "MDC_AWAY_RESP_RATE",
    codingSystem: "MDC",
    path: "1.3.2.151570",
    threshold: null,
    sourcePages: [58]
  },
  {
    kind: "measurement",
    identifier: "151840",
    referenceId: "MDC_RES_AWAY",
    codingSystem: "MDC",
    path: "1.3.2.151840",
    threshold: null,
    sourcePages: [58]
  },
  {
    kind: "measurement",
    identifier: "151688",
    referenceId: "MDC_COMPL_LUNG",
    codingSystem: "MDC",
    path: "1.3.2.151688",
    threshold: null,
    sourcePages: [58]
  },
  {
    kind: "measurement",
    identifier: "153156",
    referenceId: "MDC_FLOW_O2_FG",
    codingSystem: "MDC",
    path: "1.3.3.153156",
    threshold: null,
    sourcePages: [58]
  },
  {
    kind: "measurement",
    identifier: "153092",
    referenceId: "MDC_FLOW_N2O_FG",
    codingSystem: "MDC",
    path: "1.3.3.153092",
    threshold: null,
    sourcePages: [58]
  },
  {
    kind: "measurement",
    identifier: "152876",
    referenceId: "MDC_FLOW_AIR_FG",
    codingSystem: "MDC",
    path: "1.3.3.152876",
    threshold: null,
    sourcePages: [58]
  },
  {
    kind: "measurement",
    identifier: "499",
    referenceId: "MNDRY_RM_AUTO_MODE_STEP",
    codingSystem: "99MNDRY",
    path: "1.3.2.499",
    threshold: null,
    sourcePages: [59]
  },
  {
    kind: "measurement",
    identifier: "152440",
    referenceId: "MDC_CONC_AWAY_O2_ET",
    codingSystem: "MDC",
    path: "1.4.1.152440",
    threshold: null,
    sourcePages: [59]
  },
  {
    kind: "measurement",
    identifier: "152196",
    referenceId: "MDC_CONC_AWAY_O2_INSP",
    codingSystem: "MDC",
    path: "1.4.1.152196",
    threshold: null,
    sourcePages: [59]
  },
  {
    kind: "measurement",
    identifier: "151708",
    referenceId: "MDC_CONC_AWAY_CO2_ET",
    codingSystem: "MDC",
    path: "1.4.1.151708",
    threshold: null,
    sourcePages: [59]
  },
  {
    kind: "measurement",
    identifier: "151716",
    referenceId: "MDC_CONC_AWAY_CO2_INSP",
    codingSystem: "MDC",
    path: "1.4.1.151716",
    threshold: null,
    sourcePages: [59]
  },
  {
    kind: "measurement",
    identifier: "151594",
    referenceId: "MDC_CO2_RESP_RATE",
    codingSystem: "MDC",
    path: "1.4.1.151594",
    threshold: null,
    sourcePages: [59]
  },
  {
    kind: "measurement",
    identifier: "152108",
    referenceId: "MDC_CONC_AWAY_N2O_ET",
    codingSystem: "MDC",
    path: "1.4.1.152108",
    threshold: null,
    sourcePages: [59]
  },
  {
    kind: "measurement",
    identifier: "152192",
    referenceId: "MDC_CONC_AWAY_N2O_INSP",
    codingSystem: "MDC",
    path: "1.4.1.152192",
    threshold: null,
    sourcePages: [59]
  },
  {
    kind: "measurement",
    identifier: "152460",
    referenceId: "MDC_CONC_AWAY_AGENT_ET",
    codingSystem: "MDC",
    path: "1.4.1.152460",
    threshold: null,
    sourcePages: [59]
  },
  {
    kind: "measurement",
    identifier: "152464",
    referenceId: "MDC_CONC_AWAY_AGENT_INSP",
    codingSystem: "MDC",
    path: "1.4.1.152464",
    threshold: null,
    sourcePages: [59]
  },
  {
    kind: "measurement",
    identifier: "152092",
    referenceId: "MDC_CONC_AWAY_HALOTH_ET",
    codingSystem: "MDC",
    path: "1.4.1.152092",
    threshold: null,
    sourcePages: [59]
  },
  {
    kind: "measurement",
    identifier: "152176",
    referenceId: "MDC_CONC_AWAY_HALOTH_INSP",
    codingSystem: "MDC",
    path: "1.4.1.152176",
    threshold: null,
    sourcePages: [59]
  },
  {
    kind: "measurement",
    identifier: "152932",
    referenceId: "MDC_VOL_DELIV_HALOTH_LIQUID_CASE",
    codingSystem: "MDC",
    path: "1.4.1.152932",
    threshold: null,
    sourcePages: [59]
  },
  {
    kind: "measurement",
    identifier: "152088",
    referenceId: "MDC_CONC_AWAY_ENFL_ET",
    codingSystem: "MDC",
    path: "1.4.1.152088",
    threshold: null,
    sourcePages: [59]
  },
  {
    kind: "measurement",
    identifier: "152172",
    referenceId: "MDC_CONC_AWAY_ENFL_INSP",
    codingSystem: "MDC",
    path: "1.4.1.152172",
    threshold: null,
    sourcePages: [59]
  },
  {
    kind: "measurement",
    identifier: "152916",
    referenceId: "MDC_VOL_DELIV_ENFL_LIQUID_CASE",
    codingSystem: "MDC",
    path: "1.4.1.152916",
    threshold: null,
    sourcePages: [59]
  },
  {
    kind: "measurement",
    identifier: "152100",
    referenceId: "MDC_CONC_AWAY_ISOFL_ET",
    codingSystem: "MDC",
    path: "1.4.1.152100",
    threshold: null,
    sourcePages: [59, 60]
  },
  {
    kind: "measurement",
    identifier: "152184",
    referenceId: "MDC_CONC_AWAY_ISOFL_INSP",
    codingSystem: "MDC",
    path: "1.4.1.152184",
    threshold: null,
    sourcePages: [60]
  },
  {
    kind: "measurement",
    identifier: "152948",
    referenceId: "MDC_VOL_DELIV_ISOFL_LIQUID_CASE",
    codingSystem: "MDC",
    path: "1.4.1.152948",
    threshold: null,
    sourcePages: [60]
  },
  {
    kind: "measurement",
    identifier: "152096",
    referenceId: "MDC_CONC_AWAY_SEVOFL_ET",
    codingSystem: "MDC",
    path: "1.4.1.152096",
    threshold: null,
    sourcePages: [60]
  },
  {
    kind: "measurement",
    identifier: "152180",
    referenceId: "MDC_CONC_AWAY_SEVOFL_INSP",
    codingSystem: "MDC",
    path: "1.4.1.152180",
    threshold: null,
    sourcePages: [60]
  },
  {
    kind: "measurement",
    identifier: "152980",
    referenceId: "MDC_VOL_DELIV_SEVOFL_LIQUID_CASE",
    codingSystem: "MDC",
    path: "1.4.1.152980",
    threshold: null,
    sourcePages: [60]
  },
  {
    kind: "measurement",
    identifier: "152084",
    referenceId: "MDC_CONC_AWAY_DESFL_ET",
    codingSystem: "MDC",
    path: "1.4.1.152084",
    threshold: null,
    sourcePages: [60]
  },
  {
    kind: "measurement",
    identifier: "152168",
    referenceId: "MDC_CONC_AWAY_DESFL_INSP",
    codingSystem: "MDC",
    path: "1.4.1.152168",
    threshold: null,
    sourcePages: [60]
  },
  {
    kind: "measurement",
    identifier: "152900",
    referenceId: "MDC_VOL_DELIV_DESFL_LIQUID_CASE",
    codingSystem: "MDC",
    path: "1.4.1.152900",
    threshold: null,
    sourcePages: [60]
  },
  {
    kind: "measurement",
    identifier: "152872",
    referenceId: "MDC_CONC_MAC",
    codingSystem: "MDC",
    path: "1.4.1.152872",
    threshold: null,
    sourcePages: [60]
  },
  {
    kind: "measurement",
    identifier: "293",
    referenceId: "MNDRY_FLOW_DELIV_HALOTH_LIQUID",
    codingSystem: "99MNDRY",
    path: "1.4.1.293",
    threshold: null,
    sourcePages: [60]
  },
  {
    kind: "measurement",
    identifier: "294",
    referenceId: "MNDRY_FLOW_DELIV_ENFL_LIQUID",
    codingSystem: "99MNDRY",
    path: "1.4.1.294",
    threshold: null,
    sourcePages: [60]
  },
  {
    kind: "measurement",
    identifier: "295",
    referenceId: "MNDRY_FLOW_DELIV_ISOFL_LIQUID",
    codingSystem: "99MNDRY",
    path: "1.4.1.295",
    threshold: null,
    sourcePages: [60]
  },
  {
    kind: "measurement",
    identifier: "296",
    referenceId: "MNDRY_FLOW_DELIV_SEVOFL_LIQUID",
    codingSystem: "99MNDRY",
    path: "1.4.1.296",
    threshold: null,
    sourcePages: [60]
  },
  {
    kind: "measurement",
    identifier: "297",
    referenceId: "MNDRY_FLOW_DELIV_DESFL_LIQUID",
    codingSystem: "99MNDRY",
    path: "1.4.1.297",
    threshold: null,
    sourcePages: [60]
  },
  {
    kind: "waveform",
    identifier: "151700",
    referenceId: "MDC_CONC_AWAY_CO2",
    codingSystem: "MDC",
    path: "1.8.1.151700",
    threshold: null,
    sourcePages: [61]
  },
  {
    kind: "waveform",
    identifier: "151908",
    referenceId: "MDC_CONC_AWAY_O2",
    codingSystem: "MDC",
    path: "1.9.1.151908",
    threshold: null,
    sourcePages: [61]
  },
  {
    kind: "waveform",
    identifier: "152048",
    referenceId: "MDC_CONC_AWAY_N2O",
    codingSystem: "MDC",
    path: "1.9.1.152048",
    threshold: null,
    sourcePages: [61]
  },
  {
    kind: "waveform",
    identifier: "152456",
    referenceId: "MDC_CONC_AWAY_AGENT",
    codingSystem: "MDC",
    path: "1.9.1.152456",
    threshold: null,
    sourcePages: [61]
  },
  {
    kind: "waveform",
    identifier: "152024",
    referenceId: "MDC_CONC_AWAY_DESFL",
    codingSystem: "MDC",
    path: "1.9.1.152024",
    threshold: null,
    sourcePages: [61]
  },
  {
    kind: "waveform",
    identifier: "152028",
    referenceId: "MDC_CONC_AWAY_ENFL",
    codingSystem: "MDC",
    path: "1.9.1.152028",
    threshold: null,
    sourcePages: [61]
  },
  {
    kind: "waveform",
    identifier: "152032",
    referenceId: "MDC_CONC_AWAY_HALOTH",
    codingSystem: "MDC",
    path: "1.9.1.152032",
    threshold: null,
    sourcePages: [61]
  },
  {
    kind: "waveform",
    identifier: "152036",
    referenceId: "MDC_CONC_AWAY_SEVOFL",
    codingSystem: "MDC",
    path: "1.9.1.152036",
    threshold: null,
    sourcePages: [61]
  },
  {
    kind: "waveform",
    identifier: "152040",
    referenceId: "MDC_CONC_AWAY_ISOFL",
    codingSystem: "MDC",
    path: "1.9.1.152040",
    threshold: null,
    sourcePages: [61]
  },
  {
    kind: "waveform",
    identifier: "151792",
    referenceId: "MDC_PRESS_AWAY",
    codingSystem: "MDC",
    path: "1.11.1.151792",
    threshold: null,
    sourcePages: [61]
  },
  {
    kind: "waveform",
    identifier: "151764",
    referenceId: "MDC_FLOW_AWAY",
    codingSystem: "MDC",
    path: "1.11.2.151764",
    threshold: null,
    sourcePages: [61]
  },
  {
    kind: "waveform",
    identifier: "152708",
    referenceId: "MDC_VOL_AWAY",
    codingSystem: "MDC",
    path: "1.11.3.152708",
    threshold: null,
    sourcePages: [61]
  },
  {
    kind: "threshold-source",
    identifier: "151880",
    referenceId: "MDC_VOL_MINUTE_AWAY",
    codingSystem: "MDC",
    path: "1.3.2.151880",
    threshold: "high",
    sourcePages: [61]
  },
  {
    kind: "threshold-source",
    identifier: "151880",
    referenceId: "MDC_VOL_MINUTE_AWAY",
    codingSystem: "MDC",
    path: "1.3.2.151880",
    threshold: "low",
    sourcePages: [62]
  },
  {
    kind: "threshold-source",
    identifier: "151972",
    referenceId: "MDC_PRESS_AWAY",
    codingSystem: "MDC",
    path: "1.3.2.151972",
    threshold: "high",
    sourcePages: [62]
  },
  {
    kind: "threshold-source",
    identifier: "151972",
    referenceId: "MDC_PRESS_AWAY",
    codingSystem: "MDC",
    path: "1.3.2.151972",
    threshold: "low",
    sourcePages: [62]
  },
  {
    kind: "threshold-source",
    identifier: "151708",
    referenceId: "MDC_CONC_AWAY_CO2_ET",
    codingSystem: "MDC",
    path: "1.4.1.151708",
    threshold: "high",
    sourcePages: [62]
  },
  {
    kind: "threshold-source",
    identifier: "151708",
    referenceId: "MDC_CONC_AWAY_CO2_ET",
    codingSystem: "MDC",
    path: "1.4.1.151708",
    threshold: "low",
    sourcePages: [62]
  },
  {
    kind: "threshold-source",
    identifier: "151716",
    referenceId: "MDC_CONC_AWAY_CO2_INSP",
    codingSystem: "MDC",
    path: "1.4.1.151716",
    threshold: "high",
    sourcePages: [62]
  },
  {
    kind: "threshold-source",
    identifier: "151716",
    referenceId: "MDC_CONC_AWAY_CO2_INSP",
    codingSystem: "MDC",
    path: "1.4.1.151716",
    threshold: "low",
    sourcePages: [62]
  },
  {
    kind: "threshold-source",
    identifier: "152108",
    referenceId: "MDC_CONC_AWAY_N2O_ET",
    codingSystem: "MDC",
    path: "1.4.1.152108",
    threshold: "high",
    sourcePages: [62]
  },
  {
    kind: "threshold-source",
    identifier: "152108",
    referenceId: "MDC_CONC_AWAY_N2O_ET",
    codingSystem: "MDC",
    path: "1.4.1.152108",
    threshold: "low",
    sourcePages: [62]
  },
  {
    kind: "threshold-source",
    identifier: "152192",
    referenceId: "MDC_CONC_AWAY_N2O_INSP",
    codingSystem: "MDC",
    path: "1.4.1.152192",
    threshold: "high",
    sourcePages: [62]
  },
  {
    kind: "threshold-source",
    identifier: "152192",
    referenceId: "MDC_CONC_AWAY_N2O_INSP",
    codingSystem: "MDC",
    path: "1.4.1.152192",
    threshold: "low",
    sourcePages: [63]
  },
  {
    kind: "threshold-source",
    identifier: "152440",
    referenceId: "MDC_CONC_AWAY_O2_ET",
    codingSystem: "MDC",
    path: "1.4.1.152440",
    threshold: "high",
    sourcePages: [63]
  },
  {
    kind: "threshold-source",
    identifier: "152440",
    referenceId: "MDC_CONC_AWAY_O2_ET",
    codingSystem: "MDC",
    path: "1.4.1.152440",
    threshold: "low",
    sourcePages: [63]
  },
  {
    kind: "threshold-source",
    identifier: "152196",
    referenceId: "MDC_CONC_AWAY_O2_INSP",
    codingSystem: "MDC",
    path: "1.4.1.152196",
    threshold: "high",
    sourcePages: [63]
  },
  {
    kind: "threshold-source",
    identifier: "152196",
    referenceId: "MDC_CONC_AWAY_O2_INSP",
    codingSystem: "MDC",
    path: "1.4.1.152196",
    threshold: "low",
    sourcePages: [63]
  },
  {
    kind: "threshold-source",
    identifier: "152092",
    referenceId: "MDC_CONC_AWAY_HALOTH_ET",
    codingSystem: "MDC",
    path: "1.4.1.152092",
    threshold: "high",
    sourcePages: [63]
  },
  {
    kind: "threshold-source",
    identifier: "152092",
    referenceId: "MDC_CONC_AWAY_HALOTH_ET",
    codingSystem: "MDC",
    path: "1.4.1.152092",
    threshold: "low",
    sourcePages: [63]
  },
  {
    kind: "threshold-source",
    identifier: "152176",
    referenceId: "MDC_CONC_AWAY_HALOTH_INSP",
    codingSystem: "MDC",
    path: "1.4.1.152176",
    threshold: "high",
    sourcePages: [63]
  },
  {
    kind: "threshold-source",
    identifier: "152176",
    referenceId: "MDC_CONC_AWAY_HALOTH_INSP",
    codingSystem: "MDC",
    path: "1.4.1.152176",
    threshold: "low",
    sourcePages: [63]
  },
  {
    kind: "threshold-source",
    identifier: "152084",
    referenceId: "MDC_CONC_AWAY_DESFL_ET",
    codingSystem: "MDC",
    path: "1.4.1.152084",
    threshold: "high",
    sourcePages: [63]
  },
  {
    kind: "threshold-source",
    identifier: "152084",
    referenceId: "MDC_CONC_AWAY_DESFL_ET",
    codingSystem: "MDC",
    path: "1.4.1.152084",
    threshold: "low",
    sourcePages: [63]
  },
  {
    kind: "threshold-source",
    identifier: "152168",
    referenceId: "MDC_CONC_AWAY_DESFL_INSP",
    codingSystem: "MDC",
    path: "1.4.1.152168",
    threshold: "high",
    sourcePages: [63]
  },
  {
    kind: "threshold-source",
    identifier: "152168",
    referenceId: "MDC_CONC_AWAY_DESFL_INSP",
    codingSystem: "MDC",
    path: "1.4.1.152168",
    threshold: "low",
    sourcePages: [64]
  },
  {
    kind: "threshold-source",
    identifier: "152088",
    referenceId: "MDC_CONC_AWAY_ENFL_ET",
    codingSystem: "MDC",
    path: "1.4.1.152088",
    threshold: "high",
    sourcePages: [64]
  },
  {
    kind: "threshold-source",
    identifier: "152088",
    referenceId: "MDC_CONC_AWAY_ENFL_ET",
    codingSystem: "MDC",
    path: "1.4.1.152088",
    threshold: "low",
    sourcePages: [64]
  },
  {
    kind: "threshold-source",
    identifier: "152172",
    referenceId: "MDC_CONC_AWAY_ENFL_INSP",
    codingSystem: "MDC",
    path: "1.4.1.152172",
    threshold: "high",
    sourcePages: [64]
  },
  {
    kind: "threshold-source",
    identifier: "152172",
    referenceId: "MDC_CONC_AWAY_ENFL_INSP",
    codingSystem: "MDC",
    path: "1.4.1.152172",
    threshold: "low",
    sourcePages: [64]
  },
  {
    kind: "threshold-source",
    identifier: "152096",
    referenceId: "MDC_CONC_AWAY_SEVOFL_ET",
    codingSystem: "MDC",
    path: "1.4.1.152096",
    threshold: "high",
    sourcePages: [64]
  },
  {
    kind: "threshold-source",
    identifier: "152096",
    referenceId: "MDC_CONC_AWAY_SEVOFL_ET",
    codingSystem: "MDC",
    path: "1.4.1.152096",
    threshold: "low",
    sourcePages: [64]
  },
  {
    kind: "threshold-source",
    identifier: "152180",
    referenceId: "MDC_CONC_AWAY_SEVOFL_INSP",
    codingSystem: "MDC",
    path: "1.4.1.152180",
    threshold: "high",
    sourcePages: [64]
  },
  {
    kind: "threshold-source",
    identifier: "152180",
    referenceId: "MDC_CONC_AWAY_SEVOFL_INSP",
    codingSystem: "MDC",
    path: "1.4.1.152180",
    threshold: "low",
    sourcePages: [64]
  },
  {
    kind: "threshold-source",
    identifier: "152100",
    referenceId: "MDC_CONC_AWAY_ISOFL_ET",
    codingSystem: "MDC",
    path: "1.4.1.152100",
    threshold: "high",
    sourcePages: [64]
  },
  {
    kind: "threshold-source",
    identifier: "152100",
    referenceId: "MDC_CONC_AWAY_ISOFL_ET",
    codingSystem: "MDC",
    path: "1.4.1.152100",
    threshold: "low",
    sourcePages: [64]
  },
  {
    kind: "threshold-source",
    identifier: "152184",
    referenceId: "MDC_CONC_AWAY_ISOFL_INSP",
    codingSystem: "MDC",
    path: "1.4.1.152184",
    threshold: "high",
    sourcePages: [64]
  },
  {
    kind: "threshold-source",
    identifier: "152184",
    referenceId: "MDC_CONC_AWAY_ISOFL_INSP",
    codingSystem: "MDC",
    path: "1.4.1.152184",
    threshold: "low",
    sourcePages: [65]
  },
  {
    kind: "threshold-source",
    identifier: "152664",
    referenceId: "MDC_VOL_AWAY_TIDAL_EXP",
    codingSystem: "MDC",
    path: "1.3.2.152664",
    threshold: "high",
    sourcePages: [65]
  },
  {
    kind: "threshold-source",
    identifier: "152664",
    referenceId: "MDC_VOL_AWAY_TIDAL_EXP",
    codingSystem: "MDC",
    path: "1.3.2.152664",
    threshold: "low",
    sourcePages: [65]
  },
  {
    kind: "threshold-source",
    identifier: "151570",
    referenceId: "MDC_AWAY_RESP_RATE",
    codingSystem: "MDC",
    path: "1.3.2.151570",
    threshold: "high",
    sourcePages: [65]
  },
  {
    kind: "threshold-source",
    identifier: "151570",
    referenceId: "MDC_AWAY_RESP_RATE",
    codingSystem: "MDC",
    path: "1.3.2.151570",
    threshold: "low",
    sourcePages: [65]
  },
  {
    kind: "alert-event",
    identifier: "199680",
    referenceId: "MDC_EVT_APNEA",
    codingSystem: "MDC",
    path: "1.14.0.199680",
    threshold: null,
    sourcePages: [65]
  },
  {
    kind: "alert-event",
    identifier: "30018",
    referenceId: "MNDRY_EVT_VENT_RESP_APNEA_2_MIN",
    codingSystem: "99MNDRY",
    path: "1.14.0.30018",
    threshold: null,
    sourcePages: [65]
  },
  {
    kind: "alert-event",
    identifier: "199680",
    referenceId: "MDC_EVT_APNEA",
    codingSystem: "MDC",
    path: "1.8.1.199680",
    threshold: null,
    sourcePages: [65]
  },
  {
    kind: "alert-event",
    identifier: "30111",
    referenceId: "MNDRY_EVT_PRESSURE_LIMITING",
    codingSystem: "99MNDRY",
    path: "1.14.0.30111",
    threshold: null,
    sourcePages: [66]
  },
  {
    kind: "alert-event",
    identifier: "30022",
    referenceId: "MNDRY_EVT_CONT_PRES_15_SEC",
    codingSystem: "99MNDRY",
    path: "1.14.0.30022",
    threshold: null,
    sourcePages: [66]
  },
  {
    kind: "alert-event",
    identifier: "30020",
    referenceId: "MNDRY_EVT_PRESS_AWAY_PSA",
    codingSystem: "99MNDRY",
    path: "1.14.0.30020",
    threshold: null,
    sourcePages: [66]
  },
  {
    kind: "alert-event",
    identifier: "30883",
    referenceId: "MNDRY_EVT_BUNDLE_VER_ERR",
    codingSystem: "99MNDRY",
    path: "1.14.0.30883",
    threshold: null,
    sourcePages: [66]
  },
  {
    kind: "alert-event",
    identifier: "30884",
    referenceId: "MNDRY_EVT_BUNDLE_VER_TIMEOUT",
    codingSystem: "99MNDRY",
    path: "1.14.0.30884",
    threshold: null,
    sourcePages: [66]
  },
  {
    kind: "alert-event",
    identifier: "30720",
    referenceId: "MNDRY_EVT_ANES_FLOWMETER_VOLTAGE_ERR",
    codingSystem: "99MNDRY",
    path: "1.14.0.30720",
    threshold: null,
    sourcePages: [66]
  },
  {
    kind: "alert-event",
    identifier: "30190",
    referenceId: "MNDRY_EVT_SELFTEST_ERROR",
    codingSystem: "99MNDRY",
    path: "1.14.0.30190",
    threshold: null,
    sourcePages: [66, 67, 68, 70]
  },
  {
    kind: "alert-event",
    identifier: "30738",
    referenceId: "MNDRY_EVT_ANES_FLOW_SENSOR_SELFT_TIMEOUT",
    codingSystem: "99MNDRY",
    path: "1.14.0.30738",
    threshold: null,
    sourcePages: [66, 67, 78]
  },
  {
    kind: "alert-event",
    identifier: "30657",
    referenceId: "MNDRY_EVT_ANES_VENTILATOR_VOLTAGE_ERR",
    codingSystem: "99MNDRY",
    path: "1.14.0.30657",
    threshold: null,
    sourcePages: [68, 79]
  },
  {
    kind: "alert-event",
    identifier: "30658",
    referenceId: "MNDRY_EVT_ANES_PEEP_VAVLE_FAILURE",
    codingSystem: "99MNDRY",
    path: "1.14.0.30658",
    threshold: null,
    sourcePages: [68, 79]
  },
  {
    kind: "alert-event",
    identifier: "30661",
    referenceId: "MNDRY_EVT_ANES_INSP_VALVE_FAILURE",
    codingSystem: "99MNDRY",
    path: "1.14.0.30661",
    threshold: null,
    sourcePages: [68, 79]
  },
  {
    kind: "alert-event",
    identifier: "30662",
    referenceId: "MNDRY_EVT_ANES_PEEP_SAFETY_VALVE_FAILURE",
    codingSystem: "99MNDRY",
    path: "1.14.0.30662",
    threshold: null,
    sourcePages: [68, 79]
  },
  {
    kind: "alert-event",
    identifier: "30663",
    referenceId: "MNDRY_EVT_ANES_FLOW_SENSOR_FAILURE",
    codingSystem: "99MNDRY",
    path: "1.14.0.30663",
    threshold: null,
    sourcePages: [68, 79]
  },
  {
    kind: "alert-event",
    identifier: "30724",
    referenceId: "MNDRY_EVT_ANES_CAL_DATA_ERR",
    codingSystem: "99MNDRY",
    path: "1.14.0.30724",
    threshold: null,
    sourcePages: [68, 69]
  },
  {
    kind: "alert-event",
    identifier: "30670",
    referenceId: "MNDRY_EVT_ANES_CALIBRATE_O2_SENSOR",
    codingSystem: "99MNDRY",
    path: "1.14.0.30670",
    threshold: null,
    sourcePages: [69]
  },
  {
    kind: "alert-event",
    identifier: "30885",
    referenceId: "MNDRY_EVT_VENT_INIT_ERR",
    codingSystem: "99MNDRY",
    path: "1.14.0.30885",
    threshold: null,
    sourcePages: [69]
  },
  {
    kind: "alert-event",
    identifier: "30886",
    referenceId: "MNDRY_EVT_VENT_INIT_TIMEOUT",
    codingSystem: "99MNDRY",
    path: "1.14.0.30886",
    threshold: null,
    sourcePages: [69]
  },
  {
    kind: "alert-event",
    identifier: "30591",
    referenceId: "MNDRY_EVT_ANES_DIRVE_GAS_PRESSURE_LOW",
    codingSystem: "99MNDRY",
    path: "1.14.0.30591",
    threshold: null,
    sourcePages: [69, 81]
  },
  {
    kind: "alert-event",
    identifier: "30592",
    referenceId: "MNDRY_EVT_ANES_O2_SUPPLY_FAILURE",
    codingSystem: "99MNDRY",
    path: "1.14.0.30592",
    threshold: null,
    sourcePages: [69, 81]
  },
  {
    kind: "alert-event",
    identifier: "30428",
    referenceId: "MNDRY_EVT_POWER_BOARD_VOL_ERROR",
    codingSystem: "99MNDRY",
    path: "1.14.0.30428",
    threshold: null,
    sourcePages: [69, 71, 85]
  },
  {
    kind: "alert-event",
    identifier: "30887",
    referenceId: "MNDRY_EVT_RT_CLOCK_BATT_FAIL",
    codingSystem: "99MNDRY",
    path: "1.14.0.30887",
    threshold: null,
    sourcePages: [69]
  },
  {
    kind: "alert-event",
    identifier: "30433",
    referenceId: "MNDRY_EVT_RT_CLOCK_ERROR",
    codingSystem: "99MNDRY",
    path: "1.14.0.30433",
    threshold: null,
    sourcePages: [70]
  },
  {
    kind: "alert-event",
    identifier: "30699",
    referenceId: "MNDRY_EVT_ANES_KEY_ERR",
    codingSystem: "99MNDRY",
    path: "1.14.0.30699",
    threshold: null,
    sourcePages: [70, 78]
  },
  {
    kind: "alert-event",
    identifier: "30190",
    referenceId: "MNDRY_EVT_SELFTEST_ERROR",
    codingSystem: "99MNDRY",
    path: "1.9.0.30190",
    threshold: null,
    sourcePages: [70, 82]
  },
  {
    kind: "alert-event",
    identifier: "30740",
    referenceId: "MNDRY_EVT_ANES_INTERNAL_AG_ERR",
    codingSystem: "99MNDRY",
    path: "1.14.0.30740",
    threshold: null,
    sourcePages: [70, 84]
  },
  {
    kind: "alert-event",
    identifier: "30381",
    referenceId: "MNDRY_EVT_IP_CONFLICT",
    codingSystem: "99MNDRY",
    path: "1.14.0.30381",
    threshold: null,
    sourcePages: [70]
  },
  {
    kind: "alert-event",
    identifier: "30888",
    referenceId: "MNDRY_EVT_FAN_FAILURE",
    codingSystem: "99MNDRY",
    path: "1.14.0.30888",
    threshold: null,
    sourcePages: [71]
  },
  {
    kind: "alert-event",
    identifier: "30687",
    referenceId: "MNDRY_EVT_ANES_ACGO_FAILURE",
    codingSystem: "99MNDRY",
    path: "1.14.0.30687",
    threshold: null,
    sourcePages: [71]
  },
  {
    kind: "alert-event",
    identifier: "30889",
    referenceId: "MNDRY_EVT_POWER_SUPPLY_COMM_STOP",
    codingSystem: "99MNDRY",
    path: "1.14.0.30889",
    threshold: null,
    sourcePages: [71]
  },
  {
    kind: "alert-event",
    identifier: "30412",
    referenceId: "MNDRY_EVT_POWER_VOL_TOO_LOW",
    codingSystem: "99MNDRY",
    path: "1.14.0.30412",
    threshold: null,
    sourcePages: [71]
  },
  {
    kind: "alert-event",
    identifier: "196802",
    referenceId: "MDC_EVT_BATT_LO",
    codingSystem: "MDC",
    path: "1.14.0.196802",
    threshold: null,
    sourcePages: [71]
  },
  {
    kind: "alert-event",
    identifier: "30429",
    referenceId: "MNDRY_EVT_NO_BATTERY",
    codingSystem: "99MNDRY",
    path: "1.14.0.30429",
    threshold: null,
    sourcePages: [71]
  },
  {
    kind: "alert-event",
    identifier: "202884",
    referenceId: "MDC_EVT_STAT_DEV_BATT_OPERATED",
    codingSystem: "MDC",
    path: "1.14.0.202884",
    threshold: null,
    sourcePages: [71]
  },
  {
    kind: "alert-event",
    identifier: "30890",
    referenceId: "MNDRY_EVT_POWER_SUPPLY_TEMP_HI",
    codingSystem: "99MNDRY",
    path: "1.14.0.30890",
    threshold: null,
    sourcePages: [71]
  },
  {
    kind: "alert-event",
    identifier: "30714",
    referenceId: "MNDRY_EVT_ANES_HEATING_MODULE_FAILURE",
    codingSystem: "99MNDRY",
    path: "1.14.0.30714",
    threshold: null,
    sourcePages: [72]
  },
  {
    kind: "alert-event",
    identifier: "30714",
    referenceId: "MNDRY_EVT_ANES_POWER_CIRCUIT_NO_MOUNT",
    codingSystem: "99MNDRY",
    path: "1.14.0.30714",
    threshold: null,
    sourcePages: [72]
  },
  {
    kind: "alert-event",
    identifier: "30715",
    referenceId: "MNDRY_EVT_ANES_FLOWMETER_VOLTAGE_ERR",
    codingSystem: "99MNDRY",
    path: "1.14.0.30715",
    threshold: null,
    sourcePages: [72]
  },
  {
    kind: "alert-event",
    identifier: "30716",
    referenceId: "MNDRY_EVT_ANES_N2O_FLOW_HI",
    codingSystem: "99MNDRY",
    path: "1.14.0.30716",
    threshold: null,
    sourcePages: [72]
  },
  {
    kind: "alert-event",
    identifier: "30717",
    referenceId: "MNDRY_EVT_ANES_O2_FLOW_HI",
    codingSystem: "99MNDRY",
    path: "1.14.0.30717",
    threshold: null,
    sourcePages: [72]
  },
  {
    kind: "alert-event",
    identifier: "30718",
    referenceId: "MNDRY_EVT_ANES_AIR_FLOW_HI",
    codingSystem: "99MNDRY",
    path: "1.14.0.30718",
    threshold: null,
    sourcePages: [72]
  },
  {
    kind: "alert-event",
    identifier: "30719",
    referenceId: "MNDRY_EVT_ANES_O2_N2O_RATIO_ERR",
    codingSystem: "99MNDRY",
    path: "1.14.0.30719",
    threshold: null,
    sourcePages: [72]
  },
  {
    kind: "alert-event",
    identifier: "30720",
    referenceId: "MNDRY_EVT_ANES_FLOWMETER_COMM_STOP",
    codingSystem: "99MNDRY",
    path: "1.14.0.30720",
    threshold: null,
    sourcePages: [72, 78]
  },
  {
    kind: "alert-event",
    identifier: "30597",
    referenceId: "MNDRY_EVT_ANES_NO_FRESH_GAS",
    codingSystem: "99MNDRY",
    path: "1.14.0.30597",
    threshold: null,
    sourcePages: [73, 76]
  },
  {
    kind: "alert-event",
    identifier: "30721",
    referenceId: "MNDRY_EVT_ANES_INTERNAL_N2O_SENSOR_ERR",
    codingSystem: "99MNDRY",
    path: "1.14.0.30721",
    threshold: null,
    sourcePages: [73, 75]
  },
  {
    kind: "alert-event",
    identifier: "30722",
    referenceId: "MNDRY_EVT_ANES_INTERNAL_O2_SENSOR_ERR",
    codingSystem: "99MNDRY",
    path: "1.14.0.30722",
    threshold: null,
    sourcePages: [73, 75]
  },
  {
    kind: "alert-event",
    identifier: "30723",
    referenceId: "MNDRY_EVT_ANES_INTERNAL_AIR_SENSOR_ERR",
    codingSystem: "99MNDRY",
    path: "1.14.0.30723",
    threshold: null,
    sourcePages: [73, 75]
  },
  {
    kind: "alert-event",
    identifier: "30727",
    referenceId: "MNDRY_EVT_ANES_ELEC_FLOW_CTRL_ERR",
    codingSystem: "99MNDRY",
    path: "1.14.0.30727",
    threshold: null,
    sourcePages: [73, 74, 75, 76]
  },
  {
    kind: "alert-event",
    identifier: "30891",
    referenceId: "MNDRY_EVT_EFC_BFC_3WAY_VALVE_ERROR",
    codingSystem: "99MNDRY",
    path: "1.14.0.30891",
    threshold: null,
    sourcePages: [75]
  },
  {
    kind: "alert-event",
    identifier: "30736",
    referenceId: "MNDRY_EVT_ANES_O2_FLOW_UNACHIEVED",
    codingSystem: "99MNDRY",
    path: "1.14.0.30736",
    threshold: null,
    sourcePages: [75, 76]
  },
  {
    kind: "alert-event",
    identifier: "30737",
    referenceId: "MNDRY_EVT_ANES_GAS_FLOW_UNACHIEVED",
    codingSystem: "99MNDRY",
    path: "1.14.0.30737",
    threshold: null,
    sourcePages: [75, 77]
  },
  {
    kind: "alert-event",
    identifier: "30792",
    referenceId: "MNDRY_EVT_BAL_GAS_BRANCH_TEMP_HI",
    codingSystem: "99MNDRY",
    path: "1.14.0.30792",
    threshold: null,
    sourcePages: [75]
  },
  {
    kind: "alert-event",
    identifier: "30793",
    referenceId: "MNDRY_EVT_O2_BRANCH_TEMP_HI",
    codingSystem: "99MNDRY",
    path: "1.14.0.30793",
    threshold: null,
    sourcePages: [76]
  },
  {
    kind: "alert-event",
    identifier: "30894",
    referenceId: "MNDRY_EVT_AUTO_TOTAL_FLOW_SENSOR_SELFTEST_FAIL",
    codingSystem: "99MNDRY",
    path: "1.14.0.30894",
    threshold: null,
    sourcePages: [76]
  },
  {
    kind: "alert-event",
    identifier: "30730",
    referenceId: "MNDRY_EVT_ANES_BACKUP_FLOW_DEP_ERR",
    codingSystem: "99MNDRY",
    path: "1.14.0.30730",
    threshold: null,
    sourcePages: [77]
  },
  {
    kind: "alert-event",
    identifier: "30731",
    referenceId: "MNDRY_EVT_ANES_BACKUP_FLOW_RET_ERR",
    codingSystem: "99MNDRY",
    path: "1.14.0.30731",
    threshold: null,
    sourcePages: [77]
  },
  {
    kind: "alert-event",
    identifier: "30732",
    referenceId: "MNDRY_EVT_ANES_AIR_SUPPLY_FAIL",
    codingSystem: "99MNDRY",
    path: "1.14.0.30732",
    threshold: null,
    sourcePages: [77]
  },
  {
    kind: "alert-event",
    identifier: "30733",
    referenceId: "MNDRY_EVT_ANES_N2O_SUPPLY_FAIL",
    codingSystem: "99MNDRY",
    path: "1.14.0.30733",
    threshold: null,
    sourcePages: [77]
  },
  {
    kind: "alert-event",
    identifier: "30734",
    referenceId: "MNDRY_EVT_ANES_BACKUP_FLOW_VALVE_OPEN",
    codingSystem: "99MNDRY",
    path: "1.14.0.30734",
    threshold: null,
    sourcePages: [77]
  },
  {
    kind: "alert-event",
    identifier: "30735",
    referenceId: "MNDRY_EVT_ANES_BACKUP_FLOW_ENABLED",
    codingSystem: "99MNDRY",
    path: "1.14.0.30735",
    threshold: null,
    sourcePages: [77]
  },
  {
    kind: "alert-event",
    identifier: "30728",
    referenceId: "MNDRY_EVT_ANES_BACKUP_FLOW_CRTL_ERR",
    codingSystem: "99MNDRY",
    path: "1.14.0.30728",
    threshold: null,
    sourcePages: [78]
  },
  {
    kind: "alert-event",
    identifier: "30688",
    referenceId: "MNDRY_EVT_ANES_AUX_MODULE_COMM_STOP",
    codingSystem: "99MNDRY",
    path: "1.14.0.30688",
    threshold: null,
    sourcePages: [79]
  },
  {
    kind: "alert-event",
    identifier: "30664",
    referenceId: "MNDRY_EVT_ANES_CHECK_FLOW_SENSORS",
    codingSystem: "99MNDRY",
    path: "1.14.0.30664",
    threshold: null,
    sourcePages: [79]
  },
  {
    kind: "alert-event",
    identifier: "30665",
    referenceId: "MNDRY_EVT_ANES_PINSP_NOT_ACHIEVED",
    codingSystem: "99MNDRY",
    path: "1.14.0.30665",
    threshold: null,
    sourcePages: [79]
  },
  {
    kind: "alert-event",
    identifier: "30666",
    referenceId: "MNDRY_EVT_ANES_VT_NOT_ACHIEVED",
    codingSystem: "99MNDRY",
    path: "1.14.0.30666",
    threshold: null,
    sourcePages: [79]
  },
  {
    kind: "alert-event",
    identifier: "30687",
    referenceId: "MNDRY_EVT_ANES_ACGO_3WAY_VALVE_FAILURE",
    codingSystem: "99MNDRY",
    path: "1.14.0.30687",
    threshold: null,
    sourcePages: [80]
  },
  {
    kind: "alert-event",
    identifier: "30694",
    referenceId: "MNDRY_EVT_ANES_AUTOMATIC_VENT_DISABLED",
    codingSystem: "99MNDRY",
    path: "1.14.0.30694",
    threshold: null,
    sourcePages: [80]
  },
  {
    kind: "alert-event",
    identifier: "30695",
    referenceId: "MNDRY_EVT_ANES_AUTO_VENT_DISABLED_LEAK_FAIL",
    codingSystem: "99MNDRY",
    path: "1.14.0.30695",
    threshold: null,
    sourcePages: [80]
  },
  {
    kind: "alert-event",
    identifier: "30696",
    referenceId: "MNDRY_EVT_ANES_AUTO_VENT_NON_FUNCTIONAL",
    codingSystem: "99MNDRY",
    path: "1.14.0.30696",
    threshold: null,
    sourcePages: [80]
  },
  {
    kind: "alert-event",
    identifier: "30698",
    referenceId: "MNDRY_EVT_ANES_NO_ELEC_ACGO",
    codingSystem: "99MNDRY",
    path: "1.14.0.30698",
    threshold: null,
    sourcePages: [80]
  },
  {
    kind: "alert-event",
    identifier: "30589",
    referenceId: "MNDRY_EVT_ANES_PAT_CIRCUIT_LEAK",
    codingSystem: "99MNDRY",
    path: "1.14.0.30589",
    threshold: null,
    sourcePages: [80]
  },
  {
    kind: "alert-event",
    identifier: "30667",
    referenceId: "MNDRY_EVT_ANES_CO2_CANISTER_NOT_MOUNTED",
    codingSystem: "99MNDRY",
    path: "1.14.0.30667",
    threshold: null,
    sourcePages: [81]
  },
  {
    kind: "alert-event",
    identifier: "30590",
    referenceId: "MNDRY_EVT_ANES_NO_O2_SENSOR",
    codingSystem: "99MNDRY",
    path: "1.14.0.30590",
    threshold: null,
    sourcePages: [81]
  },
  {
    kind: "alert-event",
    identifier: "30668",
    referenceId: "MNDRY_EVT_ANES_REPLACE_O2_SENSOR",
    codingSystem: "99MNDRY",
    path: "1.14.0.30668",
    threshold: null,
    sourcePages: [81]
  },
  {
    kind: "alert-event",
    identifier: "30708",
    referenceId: "MNDRY_EVT_ANES_CAL_O2_FOR_100",
    codingSystem: "99MNDRY",
    path: "1.14.0.30708",
    threshold: null,
    sourcePages: [81]
  },
  {
    kind: "alert-event",
    identifier: "30671",
    referenceId: "MNDRY_EVT_ANES_VENTILATOR_COMM_STOP",
    codingSystem: "99MNDRY",
    path: "1.14.0.30671",
    threshold: null,
    sourcePages: [81]
  },
  {
    kind: "alert-event",
    identifier: "30685",
    referenceId: "MNDRY_EVT_ANES_FRESH_GAS_FLOW_HI",
    codingSystem: "99MNDRY",
    path: "1.14.0.30685",
    threshold: null,
    sourcePages: [81]
  },
  {
    kind: "alert-event",
    identifier: "30349",
    referenceId: "MNDRY_EVT_AG_HARDWARE_ERROR",
    codingSystem: "99MNDRY",
    path: "1.9.0.30349",
    threshold: null,
    sourcePages: [82]
  },
  {
    kind: "alert-event",
    identifier: "30744",
    referenceId: "MNDRY_EVT_ANES_O2_SENSOR_ERR",
    codingSystem: "99MNDRY",
    path: "1.9.0.30744",
    threshold: null,
    sourcePages: [82]
  },
  {
    kind: "alert-event",
    identifier: "30745",
    referenceId: "MNDRY_EVT_ANES_AG_HARDWARE_MALFUNCION",
    codingSystem: "99MNDRY",
    path: "1.9.0.30745",
    threshold: null,
    sourcePages: [82]
  },
  {
    kind: "alert-event",
    identifier: "30189",
    referenceId: "MNDRY_EVT_INIT_ERROR",
    codingSystem: "99MNDRY",
    path: "1.9.0.30189",
    threshold: null,
    sourcePages: [82]
  },
  {
    kind: "alert-event",
    identifier: "30345",
    referenceId: "MNDRY_EVT_AG_NO_WATERTRAP",
    codingSystem: "99MNDRY",
    path: "1.9.0.30345",
    threshold: null,
    sourcePages: [82]
  },
  {
    kind: "alert-event",
    identifier: "30347",
    referenceId: "MNDRY_EVT_AG_WRONG_WATERTRAP",
    codingSystem: "99MNDRY",
    path: "1.9.0.30347",
    threshold: null,
    sourcePages: [82]
  },
  {
    kind: "alert-event",
    identifier: "30346",
    referenceId: "MNDRY_EVT_AG_CHANGE_WATERTRAP",
    codingSystem: "99MNDRY",
    path: "1.9.0.30346",
    threshold: null,
    sourcePages: [82]
  },
  {
    kind: "alert-event",
    identifier: "30191",
    referenceId: "MNDRY_EVT_COMM_STOP",
    codingSystem: "99MNDRY",
    path: "1.9.0.30191",
    threshold: null,
    sourcePages: [82]
  },
  {
    kind: "alert-event",
    identifier: "30348",
    referenceId: "MNDRY_EVT_AG_OCCLUSION",
    codingSystem: "99MNDRY",
    path: "1.9.0.30348",
    threshold: null,
    sourcePages: [82]
  },
  {
    kind: "alert-event",
    identifier: "30356",
    referenceId: "MNDRY_EVT_AG_ZEROING_FAILED",
    codingSystem: "99MNDRY",
    path: "1.9.0.30356",
    threshold: null,
    sourcePages: [83]
  },
  {
    kind: "alert-event",
    identifier: "30128",
    referenceId: "MNDRY_EVT_MIX_GAS",
    codingSystem: "99MNDRY",
    path: "1.9.0.30128",
    threshold: null,
    sourcePages: [83]
  },
  {
    kind: "alert-event",
    identifier: "30743",
    referenceId: "MNDRY_EVT_ANES_INVALID_MAC_VALUE",
    codingSystem: "99MNDRY",
    path: "1.14.0.30743",
    threshold: null,
    sourcePages: [83]
  },
  {
    kind: "alert-event",
    identifier: "30368",
    referenceId: "MNDRY_EVT_AG_NOT_CONNECTED",
    codingSystem: "99MNDRY",
    path: "1.9.0.30368",
    threshold: null,
    sourcePages: [83]
  },
  {
    kind: "alert-event",
    identifier: "30697",
    referenceId: "MNDRY_EVT_ANES_INCOMPATIBLE_AG_SW",
    codingSystem: "99MNDRY",
    path: "1.14.0.30697",
    threshold: null,
    sourcePages: [83]
  },
  {
    kind: "alert-event",
    identifier: "30895",
    referenceId: "MNDRY_EVT_CO2_OUT_OF_RANGE",
    codingSystem: "99MNDRY",
    path: "1.14.0.30895",
    threshold: null,
    sourcePages: [83]
  },
  {
    kind: "alert-event",
    identifier: "30896",
    referenceId: "MNDRY_EVT_N2O_OUT_OF_RANGE",
    codingSystem: "99MNDRY",
    path: "1.14.0.30896",
    threshold: null,
    sourcePages: [83]
  },
  {
    kind: "alert-event",
    identifier: "30898",
    referenceId: "MNDRY_EVT_HAL_OUT_OF_RANGE",
    codingSystem: "99MNDRY",
    path: "1.14.0.30898",
    threshold: null,
    sourcePages: [83]
  },
  {
    kind: "alert-event",
    identifier: "30899",
    referenceId: "MNDRY_EVT_ENF_OUT_OF_RANGE",
    codingSystem: "99MNDRY",
    path: "1.14.0.30899",
    threshold: null,
    sourcePages: [83]
  },
  {
    kind: "alert-event",
    identifier: "30900",
    referenceId: "MNDRY_EVT_ISO_OUT_OF_RANGE",
    codingSystem: "99MNDRY",
    path: "1.14.0.30900",
    threshold: null,
    sourcePages: [84]
  },
  {
    kind: "alert-event",
    identifier: "30901",
    referenceId: "MNDRY_EVT_SEV_OUT_OF_RANGE",
    codingSystem: "99MNDRY",
    path: "1.14.0.30901",
    threshold: null,
    sourcePages: [84]
  },
  {
    kind: "alert-event",
    identifier: "30902",
    referenceId: "MNDRY_EVT_DES_OUT_OF_RANGE",
    codingSystem: "99MNDRY",
    path: "1.14.0.30902",
    threshold: null,
    sourcePages: [84]
  },
  {
    kind: "alert-event",
    identifier: "30897",
    referenceId: "MNDRY_EVT_O2_OUT_OF_RANGE",
    codingSystem: "99MNDRY",
    path: "1.14.0.30897",
    threshold: null,
    sourcePages: [84]
  },
  {
    kind: "alert-event",
    identifier: "30746",
    referenceId: "MNDRY_EVT_ANES_RATE_OVER_RANGE",
    codingSystem: "99MNDRY",
    path: "1.14.0.30746",
    threshold: null,
    sourcePages: [84]
  },
  {
    kind: "alert-event",
    identifier: "30349",
    referenceId: "MNDRY_EVT_AG_HARDWARE_ERROR",
    codingSystem: "99MNDRY",
    path: "1.14.0.30349",
    threshold: null,
    sourcePages: [84]
  },
  {
    kind: "alert-event",
    identifier: "30356",
    referenceId: "MNDRY_EVT_AG_ZEROING_FAILED",
    codingSystem: "99MNDRY",
    path: "1.14.0.30356",
    threshold: null,
    sourcePages: [85]
  },
  {
    kind: "alert-event",
    identifier: "30345",
    referenceId: "MNDRY_EVT_AG_NO_WATERTRAP",
    codingSystem: "99MNDRY",
    path: "1.14.0.30345",
    threshold: null,
    sourcePages: [85]
  },
  {
    kind: "alert-event",
    identifier: "30348",
    referenceId: "MNDRY_EVT_AG_OCCLUSION",
    codingSystem: "99MNDRY",
    path: "1.14.0.30348",
    threshold: null,
    sourcePages: [85]
  },
  {
    kind: "alert-event",
    identifier: "30346",
    referenceId: "MNDRY_EVT_AG_CHANGE_WATERTRAP",
    codingSystem: "99MNDRY",
    path: "1.14.0.30346",
    threshold: null,
    sourcePages: [85]
  },
  {
    kind: "alert-event",
    identifier: "31015",
    referenceId: "MNDRY_EVT_VENT_PRESS_SENSOR_ERR",
    codingSystem: "99MNDRY",
    path: "1.14.0.31015",
    threshold: null,
    sourcePages: [85]
  }
];

// src/integrations/ihe-pcd/types.ts
var PcdError = class extends Error {
  constructor(code) {
    super(`IHE PCD ${code}`);
    this.code = code;
    this.name = "PcdError";
  }
  code;
};

// src/integrations/ihe-pcd/fields.ts
var fail = (code) => {
  throw new PcdError(code);
};
function limit(n, d, max, min = 1) {
  n ??= d;
  return Number.isSafeInteger(n) && n >= min && n <= max ? n : fail("input");
}
function field(raw, decode = (s) => s) {
  return Object.freeze(
    raw === void 0 ? { presence: "absent", raw: void 0 } : raw === "" ? { presence: "empty", raw } : raw === '""' ? { presence: "null", raw } : { presence: "value", raw, value: decode(raw) }
  );
}
var populated = (f) => f.presence === "value" ? f.value : void 0;
function split(s, delimiter, escape, max = 1024) {
  const out = [];
  let at = 0, escaped = false;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === escape) escaped = !escaped;
    else if (s[i] === delimiter && !escaped) {
      if (out.length + 1 >= max) fail("capacity");
      out.push(s.slice(at, i));
      at = i + 1;
    }
  }
  if (escaped) fail("format");
  out.push(s.slice(at));
  return Object.freeze(out);
}
function composite(s, d, sub = false) {
  return Object.freeze({
    raw: s,
    components: split(s, sub ? d.subcomponent : d.component, d.escape)
  });
}
function single(s, d) {
  if (split(s, d.repetition, d.escape).length !== 1) fail("unsupported");
  return s;
}
function coded(s, d) {
  const c = composite(single(s, d), d), f = (i) => field(c.components[i]);
  return Object.freeze({
    ...c,
    identifier: f(0),
    text: f(1),
    codingSystem: f(2),
    alternateIdentifier: f(3),
    alternateText: f(4),
    alternateCodingSystem: f(5),
    codingSystemVersion: f(6),
    alternateCodingSystemVersion: f(7),
    originalText: f(8)
  });
}
function entity(s, d) {
  const c = composite(single(s, d), d), f = (i) => field(c.components[i]);
  return Object.freeze({
    ...c,
    entityIdentifier: f(0),
    namespaceId: f(1),
    universalId: f(2),
    universalIdType: f(3)
  });
}
var decimal = (s) => {
  if (s.length > 256 || !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(s))
    fail("format");
  return s;
};
var canonical = (s) => {
  if (s.length > 32 || !/^\d+$/.test(s)) return fail("format");
  return s.replace(/^0+(?=\d)/, "");
};
function pcdPath(raw) {
  if (typeof raw !== "string" || raw.length > 256) fail("input");
  const parts = raw.split(".").map(canonical);
  if (parts.length < 4 || parts.length > 6) fail("unsupported");
  const core = parts.slice(0, 4), [m, v, c, i] = core;
  const ancestors = [];
  if (parts.length === 6) ancestors.push(parts.slice(0, 5).join("."));
  if (parts.length > 4) ancestors.push(core.join("."));
  if (i !== "0") ancestors.push([m, v, c, "0"].join("."));
  if (c !== "0") ancestors.push([m, v, "0", "0"].join("."));
  if (v !== "0") ancestors.push([m, "0", "0", "0"].join("."));
  const level = parts.length === 6 ? "subfacet" : parts.length === 5 ? "facet" : i !== "0" ? "metric" : c !== "0" ? "channel" : v !== "0" ? "vmd" : "mds";
  return Object.freeze({
    raw,
    key: parts.join("."),
    parts: Object.freeze(parts),
    level,
    ancestorKeys: Object.freeze(
      [...new Set(ancestors)].filter((k) => k !== parts.join("."))
    )
  });
}
function codeIs(c, identifier, codingSystem) {
  return !!c && (populated(c.identifier) === identifier && populated(c.codingSystem) === codingSystem || populated(c.alternateIdentifier) === identifier && populated(c.alternateCodingSystem) === codingSystem);
}

// src/integrations/hl7-v2/codec.ts
var Hl7V2Error = class extends Error {
  constructor(code) {
    super(`HL7 v2 ${code}`);
    this.code = code;
    this.name = "Hl7V2Error";
  }
  code;
};
var bound = (n, min, max) => {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new Hl7V2Error("input");
  return n;
};
function hl7Bytes(bytes2, max) {
  if (!(bytes2 instanceof Uint8Array) || !(bytes2.buffer instanceof ArrayBuffer))
    throw new Hl7V2Error("input");
  if (bytes2.length > max) throw new Hl7V2Error("capacity");
  return bytes2;
}
function split2(value, separator, escape, max) {
  const out = [];
  let start = 0, escaped = false;
  for (let i = 0; i < value.length; i++) {
    if (value[i] === escape) {
      escaped = !escaped;
      continue;
    }
    if (!escaped && value[i] === separator) {
      if (out.length + 1 >= max) throw new Hl7V2Error("capacity");
      out.push(value.slice(start, i));
      start = i + 1;
    }
  }
  if (escaped) throw new Hl7V2Error("format");
  out.push(value.slice(start));
  return out;
}
function parseHl7V2(input, options = {}) {
  const max = bound(options.maxMessageBytes ?? 1048576, 16, 16777216), maxSegments = bound(options.maxSegments ?? 4096, 1, 16384), maxFields = bound(options.maxFields ?? 65536, 12, 1048576), perSegment = bound(options.maxFieldsPerSegment ?? 1024, 12, 4096), encoding = options.encoding ?? "ascii";
  hl7Bytes(input, max);
  if (!["ascii", "utf-8", "iso-8859-1"].includes(encoding))
    throw new Hl7V2Error("input");
  if (encoding === "ascii" && input.some((v) => v > 127))
    throw new Hl7V2Error("unsupported");
  let text;
  try {
    if (encoding === "iso-8859-1") {
      const chunks = [];
      for (let i = 0; i < input.length; i += 8192)
        chunks.push(String.fromCharCode(...input.subarray(i, i + 8192)));
      text = chunks.join("");
    } else
      text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
        input
      );
  } catch {
    throw new Hl7V2Error("format");
  }
  if (!text.startsWith("MSH") || text.length < 9 || !text.endsWith("\r") || /[\x00-\x0c\x0e-\x1f\x7f]/.test(text))
    throw new Hl7V2Error("format");
  const field2 = text[3], headerEnd = text.indexOf("\r"), encodingEnd = text.indexOf(field2, 4);
  if (encodingEnd < 0 || encodingEnd > headerEnd)
    throw new Hl7V2Error("format");
  const chars = text.slice(4, encodingEnd);
  if (![4, 5].includes(chars.length) || [...field2 + chars].some(
    (c) => c.charCodeAt(0) < 33 || c.charCodeAt(0) > 126
  ) || new Set(field2 + chars).size !== chars.length + 1)
    throw new Hl7V2Error("format");
  const delimiters = Object.freeze({
    field: field2,
    component: chars[0],
    repetition: chars[1],
    escape: chars[2],
    subcomponent: chars[3],
    truncation: chars[4] ?? null
  }), segments = [];
  let start = 0, total = 0;
  while (start < text.length) {
    if (segments.length >= maxSegments) throw new Hl7V2Error("capacity");
    const end = text.indexOf("\r", start);
    if (end < 0) throw new Hl7V2Error("truncated");
    const raw = text.slice(start, end), name = raw.slice(0, 3);
    if (!/^[A-Z0-9]{3}$/.test(name) || raw[3] !== field2 || segments.length && name === "MSH")
      throw new Hl7V2Error("format");
    let fields2;
    const limit2 = Math.min(perSegment, maxFields - total);
    if (limit2 < 1) throw new Hl7V2Error("capacity");
    if (!segments.length) {
      if (limit2 < 3) throw new Hl7V2Error("capacity");
      fields2 = [
        field2,
        chars,
        ...split2(
          raw.slice(encodingEnd + 1),
          field2,
          delimiters.escape,
          limit2 - 2
        )
      ];
    } else fields2 = split2(raw.slice(4), field2, delimiters.escape, limit2);
    total += fields2.length;
    segments.push(Object.freeze({ name, raw, fields: Object.freeze(fields2) }));
    start = end + 1;
  }
  const f = segments[0].fields;
  if ([f[8], f[9], f[10], f[11]].some((v) => !v || v === '""'))
    throw new Hl7V2Error("format");
  const version = split2(f[11], delimiters.component, delimiters.escape, 64)[0];
  if (!/^2\.\d+(?:\.\d+)?$/.test(version)) throw new Hl7V2Error("unsupported");
  const charset = f[17] ?? "";
  const accepted = encoding === "utf-8" ? ["UNICODE UTF-8"] : encoding === "iso-8859-1" ? ["8859/1", "ISO8859_1"] : ["ASCII"];
  if (charset && !accepted.includes(charset))
    throw new Hl7V2Error("unsupported");
  return Object.freeze({
    raw: new Uint8Array(input),
    text,
    encoding,
    delimiters,
    segments: Object.freeze(segments),
    header: Object.freeze({
      sendingApplication: f[2] ?? "",
      sendingFacility: f[3] ?? "",
      receivingApplication: f[4] ?? "",
      receivingFacility: f[5] ?? "",
      timestamp: f[6] ?? "",
      messageType: f[8],
      controlId: f[9],
      processingId: f[10],
      version,
      characterSet: charset,
      acceptAckType: f[14] ?? "",
      applicationAckType: f[15] ?? ""
    })
  });
}

// src/integrations/hl7-v2/mllp.ts
var bound2 = (n, min, max) => {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new Hl7V2Error("input");
  return n;
};
function createMllpDecoder(options = {}) {
  const max = bound2(options.maxMessageBytes ?? 1048576, 1, 16777216), chunkMax = bound2(options.maxChunkBytes ?? 65536, 1, 1048576), frameMax = bound2(options.maxFramesPerChunk ?? 64, 1, 4096);
  let buffer = new Uint8Array(Math.min(4096, max)), length = 0, state = 0, failed = false;
  const error = (code, frames) => {
    failed = true;
    length = 0;
    state = 0;
    return Object.freeze({
      status: "error",
      error: code,
      frames: Object.freeze(frames),
      pendingBytes: 0
    });
  };
  return Object.freeze({
    /** Complete frames before a later malformed block are returned even in an error batch. Process/persist them, then handle status/error explicitly; no ACK is ever sent. */
    push(input) {
      const frames = [];
      if (failed) return error("failed", frames);
      try {
        hl7Bytes(input, chunkMax);
        for (const byte of input) {
          if (state === 0) {
            if (byte !== 11) return error("format", frames);
            state = 1;
            continue;
          }
          if (state === 2) {
            if (byte !== 13) return error("format", frames);
            if (frames.length >= frameMax) return error("capacity", frames);
            const raw = new Uint8Array(length + 3);
            raw[0] = 11;
            raw.set(buffer.subarray(0, length), 1);
            raw[length + 1] = 28;
            raw[length + 2] = 13;
            frames.push(
              Object.freeze({ raw, payload: raw.subarray(1, length + 1) })
            );
            length = 0;
            state = 0;
            continue;
          }
          if (byte === 11) return error("format", frames);
          if (byte === 28) {
            if (!length) return error("format", frames);
            state = 2;
            continue;
          }
          if (length >= max) return error("capacity", frames);
          if (length === buffer.length) {
            const next = new Uint8Array(
              Math.min(max, Math.max(1, buffer.length * 2))
            );
            next.set(buffer);
            buffer = next;
          }
          buffer[length++] = byte;
        }
        return Object.freeze({
          status: "ok",
          frames: Object.freeze(frames),
          pendingBytes: length + (state === 0 ? 0 : state === 1 ? 1 : 2)
        });
      } catch (cause) {
        return error(
          cause instanceof Hl7V2Error ? cause.code : "input",
          frames
        );
      }
    },
    finish() {
      return failed ? error("failed", []) : state !== 0 ? error("truncated", []) : Object.freeze({
        status: "ok",
        frames: Object.freeze([]),
        pendingBytes: 0
      });
    },
    reset() {
      length = 0;
      state = 0;
      failed = false;
    },
    stats() {
      return Object.freeze({
        pendingBytes: length + (state === 0 ? 0 : state === 1 ? 1 : 2),
        capacityBytes: buffer.length,
        failed
      });
    }
  });
}

// src/integrations/mindray-a-series/message.ts
function mindrayAseriesParseOptions(input) {
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw new MindrayAseriesError("input");
  const descriptors = Object.getOwnPropertyDescriptors(input), keys = [
    "profile",
    "encoding",
    "maxMessageBytes",
    "maxSegments",
    "maxFieldsPerSegment",
    "maxFields",
    "maxSamples",
    "maxTotalSamples",
    "signal"
  ];
  if (Reflect.ownKeys(descriptors).some(
    (k) => typeof k !== "string" || !keys.includes(k)
  ) || Object.values(descriptors).some((d) => !("value" in d)))
    throw new MindrayAseriesError("input");
  const o = Object.fromEntries(
    Object.entries(descriptors).map(([k, d]) => [k, d.value])
  );
  if (o.profile !== "a-series-dsp-03.03.00" || o.encoding !== void 0 && o.encoding !== "ascii" && o.encoding !== "utf-8" || o.signal !== void 0 && !(o.signal instanceof AbortSignal))
    throw new MindrayAseriesError("input");
  return Object.freeze({
    ...o,
    maxMessageBytes: limit(o.maxMessageBytes, 1048576, 16777216, 16),
    maxSegments: limit(o.maxSegments, 4096, 16384),
    maxFieldsPerSegment: limit(o.maxFieldsPerSegment, 1024, 4096, 12),
    maxFields: limit(o.maxFields, 65536, 1048576, 12),
    maxSamples: limit(o.maxSamples, 65536, 262144),
    maxTotalSamples: limit(o.maxTotalSamples, 262144, 1048576)
  });
}
function aSeriesError(error) {
  if (error instanceof Hl7V2Error) throw new MindrayAseriesError(error.code);
  if (error instanceof PcdError)
    throw new MindrayAseriesError(
      error.code === "capacity" || error.code === "input" || error.code === "unsupported" || error.code === "ambiguous" ? error.code : "format"
    );
  throw error;
}
function checkedMessage(message, options) {
  if (!message || !Object.isFrozen(message) || !(message.raw instanceof Uint8Array) || !(message.raw.buffer instanceof ArrayBuffer) || typeof message.text !== "string" || !Array.isArray(message.segments) || !Object.isFrozen(message.segments) || !message.header || !Object.isFrozen(message.header) || !message.delimiters || !Object.isFrozen(message.delimiters))
    throw new MindrayAseriesError("input");
  if (message.raw.length > options.maxMessageBytes || message.segments.length > options.maxSegments || message.text.length > message.raw.length)
    throw new MindrayAseriesError("capacity");
  if (message.encoding !== (options.encoding ?? "ascii"))
    throw new MindrayAseriesError("unsupported");
  let fields2 = 0;
  for (const segment of message.segments) {
    if (!Object.isFrozen(segment) || !Array.isArray(segment.fields) || !Object.isFrozen(segment.fields) || segment.fields.some((f) => typeof f !== "string"))
      throw new MindrayAseriesError("input");
    fields2 += segment.fields.length;
    if (segment.fields.length > options.maxFieldsPerSegment || fields2 > options.maxFields || segment.fields.some((f) => f.length > options.maxMessageBytes))
      throw new MindrayAseriesError("capacity");
  }
  if (message.segments[0]?.name !== "MSH") throw new MindrayAseriesError("format");
  return message;
}
function aSeriesMessage(input, options, kind) {
  const message = input instanceof Uint8Array ? parseHl7V2(input, options) : checkedMessage(input, options), d = message.delimiters, msh = message.segments[0];
  if (d.field !== "|" || d.component !== "^" || d.repetition !== "~" || d.escape !== "\\" || d.subcomponent !== "&" || message.header.version !== "2.6" || message.header.messageType !== (kind === "observations" ? "ORU^R01^ORU_R01" : "ORU^R40^ORU_R40"))
    throw new MindrayAseriesError("unsupported");
  const profiles = split(msh.fields[20] ?? "", d.repetition, d.escape).map(
    (p) => split(p, d.component, d.escape)
  );
  if (!profiles.some(
    (p) => p[0] === (kind === "observations" ? "IHE_PCD_001" : "IHE_PCD_ACM_001") && p[2] === (kind === "observations" ? "1.3.6.1.4.1.19376.1.6.1.1.1" : "1.3.6.1.4.1.19376.1.6.1.4.1") && p[3] === "ISO"
  ))
    throw new MindrayAseriesError("unsupported");
  return message;
}
function aSeriesObx(message, segmentIndex, observationIndex, orderIndex, startTime, parseValue) {
  const s = message.segments[segmentIndex], d = message.delimiters, f = (n) => field(s.fields[n - 1]), fc = (n) => field(s.fields[n - 1], (v) => coded(v, d)), rawPath = populated(f(4));
  if (rawPath === void 0) throw new MindrayAseriesError("format");
  const path = pcdPath(rawPath), valueType = f(2), identifier = fc(3), resultStatus = f(11), value = field(
    s.fields[4],
    (raw) => parseValue(raw, populated(valueType) ?? "")
  );
  if (identifier.presence !== "value") throw new MindrayAseriesError("format");
  const abnormalFlags = field(
    s.fields[7],
    (v) => split(v, d.repetition, d.escape)
  ), flags = populated(abnormalFlags) ?? [], time = f(14), useOwn = time.presence !== "empty" && time.presence !== "absent";
  return Object.freeze({
    index: observationIndex,
    segmentIndex,
    orderIndex,
    setId: f(1),
    valueType,
    identifier,
    path,
    value,
    units: fc(6),
    referenceRange: f(7),
    abnormalFlags,
    probability: f(9),
    natureOfAbnormalTest: field(
      s.fields[9],
      (v) => split(v, d.repetition, d.escape)
    ),
    resultStatus,
    effectiveReferenceDate: f(12),
    accessChecks: f(13),
    observationTime: time,
    producer: fc(15),
    responsibleObserver: field(s.fields[15], (v) => composite(single(v, d), d)),
    methods: field(
      s.fields[16],
      (v) => Object.freeze(split(v, d.repetition, d.escape).map((v2) => coded(v2, d)))
    ),
    equipment: field(s.fields[17], (v) => entity(v, d)),
    analysisTime: f(19),
    sites: field(
      s.fields[19],
      (v) => Object.freeze(split(v, d.repetition, d.escape).map((v2) => coded(v2, d)))
    ),
    effectiveTime: Object.freeze({
      field: useOwn ? time : startTime,
      source: useOwn ? "obx" : startTime.presence === "value" ? "obr" : "none"
    }),
    quality: Object.freeze({
      invalid: flags.includes("INV") || populated(resultStatus) === "X",
      demo: flags.includes("DEMO"),
      standardInvalidTuple: valueType.presence === "empty" && value.presence === "empty" && flags.includes("INV") && populated(resultStatus) === "X"
    })
  });
}

// src/integrations/mindray-a-series/catalog.ts
var mindrayAseriesCatalog = /* @__PURE__ */ (() => Object.freeze(
  aSeriesTermRecords.map(
    (row) => Object.freeze({ ...row, sourcePages: Object.freeze(row.sourcePages) })
  )
))();
function findMindrayAseriesTerms(query) {
  try {
    if (!query || typeof query !== "object" || Array.isArray(query))
      throw new MindrayAseriesError("input");
    const descriptors = Object.getOwnPropertyDescriptors(query), allowed = [
      "kind",
      "identifier",
      "codingSystem",
      "referenceId",
      "path",
      "threshold"
    ];
    if (Reflect.ownKeys(descriptors).some(
      (k) => typeof k !== "string" || !allowed.includes(k)
    ) || Object.values(descriptors).some((d) => !("value" in d)))
      throw new MindrayAseriesError("input");
    const q = Object.fromEntries(
      Object.entries(descriptors).map(([k, d]) => [k, d.value])
    );
    if (!mindrayAseriesCatalog.some((t) => t.kind === q.kind))
      throw new MindrayAseriesError("input");
    for (const key of allowed.slice(1))
      if (q[key] !== void 0 && (typeof q[key] !== "string" || q[key].length > 256))
        throw new MindrayAseriesError("input");
    if (q.threshold !== void 0 && q.threshold !== "high" && q.threshold !== "low")
      throw new MindrayAseriesError("input");
    let path;
    if (q.path !== void 0) {
      const parsed = pcdPath(q.path);
      if (parsed.parts.length !== 4) throw new MindrayAseriesError("input");
      path = parsed.key;
    }
    return Object.freeze(
      mindrayAseriesCatalog.filter(
        (t) => t.kind === q.kind && (q.identifier === void 0 || t.identifier === q.identifier) && (q.codingSystem === void 0 || t.codingSystem === q.codingSystem) && (q.referenceId === void 0 || t.referenceId === q.referenceId) && (path === void 0 || t.path === path) && (q.threshold === void 0 || t.threshold === q.threshold)
      )
    );
  } catch (e) {
    return aSeriesError(e);
  }
}

// src/integrations/mindray-a-series/device.ts
import {
  pullDevice
} from "../api/local.js";

// src/integrations/mindray-a-series/select.ts
var pressureIds = /* @__PURE__ */ new Set(["151793", "151819", "151784", "151976", "151792"]);
var identities = /* @__PURE__ */ (() => {
  const identities2 = /* @__PURE__ */ new Map();
  for (const term of mindrayAseriesCatalog) {
    if (term.kind !== "measurement" && term.kind !== "waveform") continue;
    const metrics = term.identifier === "188736" ? ["weight"] : ["respiration"];
    if (pressureIds.has(term.identifier)) metrics.push("pressure");
    identities2.set(
      [term.codingSystem, term.identifier, term.path].join("|"),
      Object.freeze(metrics)
    );
  }
  return identities2;
})();
function selectMindrayAseriesMetrics(reading, metrics) {
  if (!reading || typeof reading !== "object" || typeof reading.done !== "boolean" || !Array.isArray(metrics) || !metrics.length || metrics.length > 3 || new Set(metrics).size !== metrics.length || metrics.some((m) => !["respiration", "pressure", "weight"].includes(m)) || (reading.done ? reading.report !== null : !reading.report))
    throw new MindrayAseriesError("input");
  const selected = /* @__PURE__ */ new Map();
  for (const metric of metrics)
    selected.set(metric, { observations: [], waveforms: [] });
  const report = reading.report;
  if (report?.kind === "observations") {
    const classify = (observation) => {
      const c = populated(observation.identifier);
      return c ? identities.get(
        [
          populated(c.codingSystem),
          populated(c.identifier),
          observation.path.key
        ].join("|")
      ) : void 0;
    };
    const waveIndices = new Set(
      report.waveforms.map((w) => w.observation.index)
    );
    for (const observation of report.observations) {
      if (waveIndices.has(observation.index)) continue;
      for (const metric of classify(observation) ?? [])
        selected.get(metric)?.observations.push(observation);
    }
    for (const wave of report.waveforms)
      for (const metric of classify(wave.observation) ?? [])
        selected.get(metric)?.waveforms.push(wave);
  }
  const result = { done: reading.done };
  for (const [metric, rows] of selected)
    result[metric] = Object.freeze({
      observations: Object.freeze(rows.observations),
      waveforms: Object.freeze(rows.waveforms)
    });
  return Object.freeze(result);
}

// src/integrations/mindray-a-series/device.ts
function mindrayAseriesDevice(options) {
  const read = (c) => c.read();
  return pullDevice({
    id: "mindray-a-series",
    transport: "native",
    connect: options.connect,
    isDone: (r) => r.done,
    routes: {
      events: { read, select: (r) => r },
      respiration: {
        read,
        select: (r) => Object.freeze({
          done: r.done,
          ...selectMindrayAseriesMetrics(r, ["respiration"]).respiration
        })
      },
      pressure: {
        read,
        select: (r) => Object.freeze({
          done: r.done,
          ...selectMindrayAseriesMetrics(r, ["pressure"]).pressure
        })
      },
      weight: {
        read,
        select: (r) => Object.freeze({
          done: r.done,
          ...selectMindrayAseriesMetrics(r, ["weight"]).weight
        })
      }
    }
  });
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/mindray-a-series/serial-feed.ts
import {
  openByteSession
} from "../local/byte-session.js";
import {
  pullDevice as pullDevice2
} from "../api/local.js";

// src/integrations/mindray-a-series/serial.ts
var maxPayload = 16777212;
function bytes(value) {
  if (!(value instanceof Uint8Array) || !(value.buffer instanceof ArrayBuffer))
    throw new MindrayAseriesError("input");
}
function bounded(n, min, max) {
  if (typeof n !== "number" || !Number.isSafeInteger(n) || n < min || n > max)
    throw new MindrayAseriesError("input");
  return n;
}
function config(value, stream = false) {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new MindrayAseriesError("input");
  const d = Object.getOwnPropertyDescriptors(value), keys = [
    "profile",
    "maxMessageBytes",
    ...stream ? ["maxChunkBytes", "maxFramesPerChunk"] : []
  ];
  if (Reflect.ownKeys(d).some(
    (k) => typeof k !== "string" || !keys.includes(k)
  ) || Object.values(d).some((v) => !("value" in v)))
    throw new MindrayAseriesError("input");
  const o = Object.fromEntries(Object.entries(d).map(([k, v]) => [k, v.value]));
  if (o.profile !== "a-series-dsp-03.03.00") throw new MindrayAseriesError("input");
  return {
    profile: o.profile,
    max: bounded(o.maxMessageBytes ?? 1048576, 1, maxPayload),
    chunk: bounded(o.maxChunkBytes ?? 65536, 1, 1048576),
    frames: bounded(o.maxFramesPerChunk ?? 64, 1, 4096)
  };
}
var table = /* @__PURE__ */ (() => {
  const table2 = new Uint16Array(256);
  for (let i = 0; i < 256; i++) {
    let v = i;
    for (let j = 0; j < 8; j++) v = v >>> 1 ^ (v & 1 ? 33800 : 0);
    table2[i] = v;
  }
  return table2;
})();
function crc(input) {
  let value = 0;
  for (const b of input) value = value >>> 8 ^ table[(value ^ b) & 255];
  return value;
}
function mindrayAseriesCrc(input) {
  bytes(input);
  if (input.length > maxPayload) throw new MindrayAseriesError("capacity");
  return crc(input);
}
function verify(raw, c) {
  if (raw.length < 8 || raw[0] !== 11 || raw[raw.length - 2] !== 28 || raw[raw.length - 1] !== 13)
    throw new MindrayAseriesError("format");
  const payload = raw.subarray(1, raw.length - 6);
  if (payload.length > c.max) throw new MindrayAseriesError("capacity");
  if (payload.some((b) => b === 11 || b === 28)) throw new MindrayAseriesError("format");
  const checksumText = String.fromCharCode(
    ...raw.subarray(raw.length - 6, raw.length - 2)
  );
  if (!/^[0-9a-fA-F]{4}$/.test(checksumText)) throw new MindrayAseriesError("format");
  const checksum = Number.parseInt(checksumText, 16);
  if (crc(payload) !== checksum) throw new MindrayAseriesError("checksum");
  return Object.freeze({
    profile: c.profile,
    transport: "serial-crc",
    raw,
    payload,
    checksum,
    checksumText
  });
}
function decodeMindrayAseriesSerial(input, options) {
  const c = config(options);
  bytes(input);
  if (input.length > c.max + 7) throw new MindrayAseriesError("capacity");
  return verify(Uint8Array.from(input), c);
}
function encodeMindrayAseriesSerial(payload, options) {
  const c = config(options);
  bytes(payload);
  if (payload.length > c.max) throw new MindrayAseriesError("capacity");
  if (!payload.length || payload.some((b) => b === 11 || b === 28))
    throw new MindrayAseriesError("format");
  const raw = new Uint8Array(payload.length + 7), checksum = crc(payload), checksumText = checksum.toString(16).toUpperCase().padStart(4, "0");
  raw[0] = 11;
  raw.set(payload, 1);
  for (let i = 0; i < 4; i++)
    raw[1 + payload.length + i] = checksumText.charCodeAt(i);
  raw[raw.length - 2] = 28;
  raw[raw.length - 1] = 13;
  return Object.freeze({
    profile: c.profile,
    transport: "serial-crc",
    raw,
    payload: raw.subarray(1, 1 + payload.length),
    checksum,
    checksumText
  });
}
function createMindrayAseriesSerialDecoder(options) {
  const c = config(options, true), native = createMllpDecoder({
    maxMessageBytes: c.max + 4,
    maxChunkBytes: c.chunk,
    maxFramesPerChunk: c.frames
  });
  let failed = false;
  const bad = (error, frames = []) => {
    failed = true;
    native.reset();
    return Object.freeze({
      status: "error",
      frames: Object.freeze(frames),
      pendingBytes: 0,
      error
    });
  };
  const decode = (batch) => {
    const frames = [];
    for (const f of batch.frames) {
      try {
        frames.push(verify(f.raw, c));
      } catch (e) {
        return bad(e instanceof MindrayAseriesError ? e.code : "format", frames);
      }
    }
    if (batch.status === "error")
      return bad(
        batch.error === "capacity" ? "capacity" : batch.error === "truncated" ? "truncated" : batch.error === "input" ? "input" : "format",
        frames
      );
    return Object.freeze({
      status: "ok",
      frames: Object.freeze(frames),
      pendingBytes: batch.pendingBytes
    });
  };
  return Object.freeze({
    push(input) {
      if (failed) return bad("failed");
      return decode(native.push(input));
    },
    finish() {
      if (failed) return bad("failed");
      return decode(native.finish());
    },
    reset() {
      native.reset();
      failed = false;
    },
    stats() {
      const s = native.stats();
      return Object.freeze({ ...s, failed: failed || s.failed });
    }
  });
}
function createAseriesSerialFeedDecoder(options) {
  const c = config(options, true);
  let decoder = createMindrayAseriesSerialDecoder(options), tailFs = false;
  let last = decoder.stats();
  return Object.freeze({
    feed(input, emit) {
      if (!decoder) throw new MindrayAseriesError("closed");
      bytes(input);
      if (input.length > c.chunk) throw new MindrayAseriesError("capacity");
      if (typeof emit !== "function") throw new MindrayAseriesError("input");
      let offset = 0, frames = 0;
      while (offset < input.length) {
        const marker = tailFs ? -1 : input.indexOf(28, offset);
        const end = tailFs ? offset + 1 : marker < 0 ? input.length : Math.min(marker + 2, input.length);
        const part = input.subarray(offset, end), batch = decoder.push(part);
        last = decoder.stats();
        tailFs = batch.status === "ok" && last.pendingBytes > 0 && part[part.length - 1] === 28;
        offset = end;
        if (batch.status === "error") throw new MindrayAseriesError(batch.error);
        for (const frame of batch.frames) {
          if (++frames > c.frames) throw new MindrayAseriesError("capacity");
          if (emit(frame) === false) return offset;
        }
      }
      return offset;
    },
    stats: () => Object.freeze({ ...last, closed: decoder === void 0 }),
    close() {
      decoder = void 0;
      tailFs = false;
      last = Object.freeze({
        pendingBytes: 0,
        capacityBytes: 0,
        failed: last.failed
      });
    }
  });
}

// src/integrations/mindray-a-series/serial-feed.ts
function fields(value, allowed) {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new MindrayAseriesError("input");
  const d = Object.getOwnPropertyDescriptors(value);
  if (Reflect.ownKeys(d).some(
    (k) => typeof k !== "string" || !allowed.includes(k)
  ) || Object.values(d).some((p) => !("value" in p)))
    throw new MindrayAseriesError("input");
  return Object.fromEntries(Object.entries(d).map(([k, p]) => [k, p.value]));
}
var optionKeys = [
  "profile",
  "mode",
  "source",
  "openPort",
  "signal",
  "timeoutMs",
  "closeTimeoutMs",
  "maxMessageBytes",
  "maxChunkBytes"
];
var bounded2 = (value, fallback, min, max) => {
  const n = value ?? fallback;
  if (typeof n !== "number" || !Number.isSafeInteger(n) || n < min || n > max)
    throw new MindrayAseriesError("input");
  return n;
};
async function openMindrayAseriesSerialFeed(input) {
  const o = fields(input, optionKeys);
  if (o.profile !== "a-series-dsp-03.03.00" || o.mode !== "passive-authorized-serial" || typeof o.openPort !== "function" || o.signal !== void 0 && !(o.signal instanceof AbortSignal))
    throw new MindrayAseriesError("input");
  const identity = fields(o.source, [
    "targetUserId",
    "connectionId",
    "deviceId",
    "transport"
  ]);
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"])
    if (typeof identity[key] !== "string" || !identity[key].trim() || identity[key].length > 256)
      throw new MindrayAseriesError("input");
  const source = createSource(identity), maxMessageBytes = bounded2(o.maxMessageBytes, 1048576, 1, 16777212), maxChunkBytes = bounded2(o.maxChunkBytes, 65536, 1, 1048576), timeoutMs = bounded2(o.timeoutMs, 15e3, 1, 3e5), closeTimeoutMs = bounded2(o.closeTimeoutMs, 2e3, 1, 3e4);
  const decoder = createAseriesSerialFeedDecoder({
    profile: o.profile,
    maxMessageBytes,
    maxChunkBytes,
    maxFramesPerChunk: 1
  });
  let port, native;
  try {
    native = await openByteSession(
      {
        source,
        openPort: async (signal) => {
          const selected = await o.openPort(signal);
          port = selected;
          return selected;
        },
        signal: o.signal,
        timeoutMs,
        closeTimeoutMs,
        maxChunkBytes
      },
      decoder,
      (frame, meta) => Object.freeze({ ...meta, frame }),
      1,
      MindrayAseriesError
    );
  } catch (error) {
    decoder.close();
    throw error;
  }
  let closing, lastClose;
  const close = () => {
    if (!closing) {
      o.signal?.removeEventListener(
        "abort",
        aborted
      );
      const pending = native.close();
      decoder.close();
      closing = pending.then((result) => {
        lastClose = result;
        return result;
      });
    }
    return closing;
  };
  const aborted = () => {
    void close();
  };
  o.signal?.addEventListener("abort", aborted, {
    once: true
  });
  if (o.signal?.aborted) {
    const result = await close(), error = new MindrayAseriesError("aborted");
    Object.defineProperty(error, "closeResult", { value: result });
    throw error;
  }
  return Object.freeze({
    source,
    api: Object.freeze({
      port: () => port,
      get lastCloseResult() {
        return lastClose;
      }
    }),
    get closed() {
      return native.closed;
    },
    stats: decoder.stats,
    close,
    async read() {
      try {
        const receipt = await native.read();
        return Object.freeze({
          done: false,
          report: Object.freeze({
            kind: "serial",
            frame: receipt.frame
          }),
          native: receipt
        });
      } catch (error) {
        if (native.closed) await close();
        throw error;
      }
    }
  });
}
function mindrayAseriesSerialDevice() {
  return pullDevice2({
    id: "mindray-a-series",
    transport: "serial",
    connect: (input, signal) => {
      const copied = fields(input, optionKeys);
      if (copied.signal !== void 0 && !(copied.signal instanceof AbortSignal))
        throw new MindrayAseriesError("input");
      return openMindrayAseriesSerialFeed({
        ...copied,
        signal: copied.signal ? AbortSignal.any([signal, copied.signal]) : signal
      });
    },
    routes: { events: { read: (c) => c.read(), select: (r) => r } }
  });
}

// src/integrations/ihe-pcd/values.ts
var textKinds = /* @__PURE__ */ new Set([
  "ST",
  "TX",
  "FT",
  "DT",
  "TM",
  "DTM",
  "TS",
  "ID",
  "IS"
]);
function observationValue(s, type, d, maxSamples) {
  single(s, d);
  const components = () => split(s, d.component, d.escape);
  if (type === "NM") return Object.freeze({ kind: "NM", decimal: decimal(s) });
  if (type === "NA") {
    const samples = split(s, d.component, d.escape, maxSamples);
    for (const n of samples) decimal(n);
    return Object.freeze({ kind: "NA", samples });
  }
  if (type === "NR") {
    const c = components();
    if (c.length > 2) fail("format");
    return Object.freeze({
      kind: "NR",
      low: field(c[0], decimal),
      high: field(c[1], decimal),
      components: c
    });
  }
  if (type === "SN") {
    const c = components();
    return Object.freeze({
      kind: "SN",
      comparator: field(c[0]),
      number1: field(c[1], decimal),
      separator: field(c[2]),
      number2: field(c[3], decimal),
      components: c
    });
  }
  if (type === "EI") return Object.freeze({ kind: "EI", entity: entity(s, d) });
  if (type === "CWE" || type === "CE" || type === "CNE")
    return Object.freeze({ kind: type, coded: coded(s, d) });
  if (type === "ED") {
    const c = components();
    return Object.freeze({
      kind: "ED",
      sourceApplication: field(c[0], (s2) => composite(s2, d, true)),
      typeOfData: field(c[1]),
      dataSubtype: field(c[2]),
      encoding: field(c[3]),
      data: field(c[4]),
      components: c
    });
  }
  if (textKinds.has(type))
    return Object.freeze({ kind: type, text: s });
  return Object.freeze({ kind: "opaque", dataType: type, raw: s });
}

// src/integrations/mindray-a-series/alerts.ts
var mindrayAseriesAlertVocabulary = Object.freeze({
  phase: Object.freeze([
    "tpoint",
    "start",
    "continue",
    "end",
    "update",
    "escalate",
    "de-escalate",
    "reset",
    "inactivation",
    "acknowledged"
  ]),
  state: Object.freeze(["inactive", "active", "latched"]),
  inactivation: Object.freeze([
    "audio-paused",
    "audio-off",
    "alarm-paused",
    "alarm-off",
    "alert-acknowledged"
  ]),
  priority: Object.freeze(["PN", "PL", "PM", "PH"]),
  type: Object.freeze(["SP", "ST", "SA"])
});
var facetIds = [
  "196616",
  null,
  "68481",
  "68482",
  "68483",
  "68484",
  "68485"
];
var decimalPattern = "[+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)";
var rangePattern = new RegExp(
  "^(" + decimalPattern + ")-(" + decimalPattern + ")$"
);
var boundPattern = new RegExp("^([<>])(" + decimalPattern + ")$");
var limits = (raw) => {
  if (raw.length > 513) return Object.freeze({ kind: "opaque", text: raw });
  const range = rangePattern.exec(raw), bound3 = boundPattern.exec(raw);
  if (range && range[1].length <= 256 && range[2].length <= 256)
    return Object.freeze({ kind: "range", low: range[1], high: range[2] });
  if (bound3 && bound3[2].length <= 256)
    return bound3[1] === "<" ? Object.freeze({ kind: "upper", high: bound3[2] }) : Object.freeze({ kind: "lower", low: bound3[2] });
  return Object.freeze({ kind: "opaque", text: raw });
};
var enumeration = (raw, known) => Object.freeze(
  known.includes(raw) ? { kind: "known", value: raw } : { kind: "unknown", value: raw }
);
function parseMindrayAseriesAlerts(input, options) {
  try {
    return parse(input, options);
  } catch (e) {
    return aSeriesError(e);
  }
}
function parse(input, options) {
  const o = mindrayAseriesParseOptions(options);
  if (o.signal?.aborted) throw new MindrayAseriesError("aborted");
  const message = aSeriesMessage(input, o, "alerts"), d = message.delimiters;
  const orders = [], observations = [], unmodeled = [];
  let patient = null, visit = null, order, total = 0;
  const paths = [];
  for (let index = 1; index < message.segments.length; index++) {
    if (o.signal?.aborted) throw new MindrayAseriesError("aborted");
    const s = message.segments[index], f = (n) => field(s.fields[n - 1]);
    if (s.name === "PID") {
      if (patient !== null || orders.length) throw new MindrayAseriesError("format");
      patient = index;
      continue;
    }
    if (s.name === "PV1") {
      if (patient === null || visit !== null || orders.length)
        throw new MindrayAseriesError("format");
      visit = index;
      continue;
    }
    if (s.name === "OBR") {
      const service = field(s.fields[3], (v) => coded(v, d)), c = populated(service);
      if (!c || populated(c.identifier) !== "196616" || populated(c.codingSystem) !== "MDC")
        throw new MindrayAseriesError("unsupported");
      const parent = field(s.fields[28], (v) => composite(v, d)), pr = populated(parent);
      order = {
        index: orders.length,
        segmentIndex: index,
        service,
        fillerOrder: field(s.fields[2], (v) => entity(v, d)),
        preparedTime: f(7),
        parent,
        parentAlert: field(
          pr?.components[1],
          (v) => entity(v, { ...d, component: d.subcomponent })
        ),
        observationIndices: []
      };
      orders.push(order);
      paths.push(/* @__PURE__ */ new Map());
      continue;
    }
    if (s.name !== "OBX") {
      unmodeled.push(index);
      continue;
    }
    if (!order) throw new MindrayAseriesError("format");
    const observation = aSeriesObx(
      message,
      index,
      observations.length,
      order.index,
      order.preparedTime,
      (raw, kind) => Object.freeze(
        split(raw, d.repetition, d.escape).map((v) => {
          const value = field(
            v,
            (raw2) => observationValue(raw2, kind, d, o.maxSamples)
          );
          if (value.presence === "value" && value.value.kind === "NA") {
            total += value.value.samples.length;
            if (total > o.maxTotalSamples) throw new MindrayAseriesError("capacity");
          }
          return value;
        })
      )
    );
    const map = paths[order.index];
    if (map.has(observation.path.key)) throw new MindrayAseriesError("ambiguous");
    map.set(observation.path.key, observations.length);
    if (observation.resultStatus.presence !== "value") throw new MindrayAseriesError("format");
    observations.push(observation);
    order.observationIndices.push(observation.index);
  }
  if (!orders.length || orders.some((o2) => !o2.observationIndices.length))
    throw new MindrayAseriesError("format");
  const alerts = [];
  for (const order2 of orders) {
    const groups = /* @__PURE__ */ new Map();
    for (const index of order2.observationIndices) {
      const a = observations[index];
      if (a.path.parts.length < 5) continue;
      const base = a.path.parts.slice(0, 4).join(".");
      if (!groups.has(base)) groups.set(base, []);
      groups.get(base).push(a);
    }
    for (const [path, rows] of groups) {
      const facets = /* @__PURE__ */ new Map();
      for (const a of rows) {
        if (a.path.parts.length !== 5) continue;
        const facet = Number(a.path.parts[4]);
        if (facet < 1 || facet > 7) continue;
        const id = populated(a.identifier), identifier = id && populated(id.identifier), system = id && populated(id.codingSystem);
        if (facet !== 2 && (system !== "MDC" || identifier !== facetIds[facet - 1]))
          throw new MindrayAseriesError("format");
        if (facets.has(facet)) throw new MindrayAseriesError("ambiguous");
        const kind = populated(a.valueType), values = populated(a.value) ?? [];
        if (facet === 1 && kind !== "CWE" || facet >= 3 && kind !== "ST" || facet === 2 && kind !== void 0 && !["NM", "SN", "CWE"].includes(kind))
          throw new MindrayAseriesError("format");
        if (values.length > (facet === 5 ? 3 : 1)) throw new MindrayAseriesError("format");
        facets.set(facet, a);
      }
      const native = (facet) => facets.get(facet)?.value ?? field(void 0);
      const text = (facet, known) => field(native(facet).raw, (raw) => {
        const v = populated(
          populated(native(facet))?.[0] ?? field(void 0)
        );
        if (!v || v.kind !== "ST") throw new MindrayAseriesError("format");
        return enumeration(v.text, known);
      });
      const event = field(native(1).raw, () => {
        const v = populated(
          populated(native(1))?.[0] ?? field(void 0)
        );
        if (v?.kind !== "CWE") throw new MindrayAseriesError("format");
        return v.coded;
      });
      const e = populated(event), eventId = e && populated(e.identifier), eventSystem = e && populated(e.codingSystem), source = facets.get(2) ?? null;
      const inactive = field(
        native(5).raw,
        () => Object.freeze(
          (populated(native(5)) ?? []).map(
            (v) => field(v.raw, () => {
              const value = populated(v);
              if (value?.kind !== "ST") throw new MindrayAseriesError("format");
              return enumeration(
                value.text,
                mindrayAseriesAlertVocabulary.inactivation
              );
            })
          )
        )
      );
      alerts.push(
        Object.freeze({
          orderIndex: order2.index,
          path,
          event,
          threshold: eventSystem === "MDC" && eventId === "196652" ? "high" : eventSystem === "MDC" && eventId === "196674" ? "low" : null,
          source,
          limits: field(source?.referenceRange.raw, limits),
          phase: text(3, mindrayAseriesAlertVocabulary.phase),
          state: text(4, mindrayAseriesAlertVocabulary.state),
          inactivation: inactive,
          priority: text(6, mindrayAseriesAlertVocabulary.priority),
          type: text(7, mindrayAseriesAlertVocabulary.type),
          facetIndices: Object.freeze(rows.map((r) => r.index))
        })
      );
    }
  }
  return Object.freeze({
    kind: "alerts",
    profile: o.profile,
    transport: "ethernet",
    message,
    patientSegmentIndex: patient,
    visitSegmentIndex: visit,
    orders: Object.freeze(
      orders.map(
        (o2) => Object.freeze({
          ...o2,
          observationIndices: Object.freeze(o2.observationIndices)
        })
      )
    ),
    observations: Object.freeze(observations),
    alerts: Object.freeze(alerts),
    unmodeledSegmentIndices: Object.freeze(unmodeled)
  });
}

// src/integrations/ihe-pcd/numeric.ts
var gcd = (a, b) => {
  a = a < 0n ? -a : a;
  while (b) {
    const c = a % b;
    a = b;
    b = c;
  }
  return a;
};
function pcdRational(numerator, denominator = 1n) {
  if (typeof numerator !== "bigint" || typeof denominator !== "bigint" || denominator === 0n)
    fail("input");
  if (denominator < 0n) {
    numerator = -numerator;
    denominator = -denominator;
  }
  const g = gcd(numerator, denominator);
  return Object.freeze({
    numerator: numerator / g,
    denominator: denominator / g
  });
}
var decimalRational = (s) => {
  decimal(s);
  const [head, tail = ""] = s.split("."), h = head === "+" ? "+0" : head === "-" ? "-0" : head || "0";
  return pcdRational(BigInt(h + tail), 10n ** BigInt(tail.length));
};

// src/integrations/mindray-a-series/observations.ts
function parseMindrayAseriesObservations(input, options) {
  try {
    return parse2(input, options);
  } catch (e) {
    return aSeriesError(e);
  }
}
function parse2(input, options) {
  const o = mindrayAseriesParseOptions(options);
  if (o.signal?.aborted) throw new MindrayAseriesError("aborted");
  const message = aSeriesMessage(input, o, "observations"), d = message.delimiters;
  const orders = [], observations = [], unmodeled = [];
  let patient = null, visit = null, order, totalSamples = 0;
  const paths = [];
  for (let index = 1; index < message.segments.length; index++) {
    if (o.signal?.aborted) throw new MindrayAseriesError("aborted");
    const s = message.segments[index], f = (n) => field(s.fields[n - 1]), fc = (n) => field(s.fields[n - 1], (v) => coded(v, d));
    if (s.name === "PID") {
      if (patient !== null || orders.length) throw new MindrayAseriesError("format");
      patient = index;
      continue;
    }
    if (s.name === "PV1") {
      if (patient === null || visit !== null || orders.length)
        throw new MindrayAseriesError("format");
      visit = index;
      continue;
    }
    if (s.name === "OBR") {
      if (patient === null) throw new MindrayAseriesError("format");
      const service = fc(4), c = populated(service);
      order = {
        index: orders.length,
        segmentIndex: index,
        kind: s.fields[3] === "CONTINUOUS WAVEFORM" ? "waveform" : codeIs(c, "182777000", "SCT") ? "observations" : "other",
        service,
        startTime: f(7),
        endTime: f(8),
        observationIndices: []
      };
      orders.push(order);
      paths.push(/* @__PURE__ */ new Map());
      continue;
    }
    if (s.name !== "OBX") {
      unmodeled.push(index);
      continue;
    }
    if (!order) throw new MindrayAseriesError("format");
    const observation = aSeriesObx(
      message,
      index,
      observations.length,
      order.index,
      order.startTime,
      (raw, kind2) => observationValue(raw, kind2, d, o.maxSamples)
    );
    const { path, valueType, value, identifier, resultStatus } = observation, kind = populated(valueType) ?? "", map = paths[order.index];
    if (map.has(path.key)) throw new MindrayAseriesError("ambiguous");
    map.set(path.key, observations.length);
    if (identifier.presence !== "value" || order.kind === "observations" && resultStatus.presence !== "value")
      throw new MindrayAseriesError("format");
    if (!kind && !(valueType.presence === "empty" && value.presence === "empty" && populated(resultStatus) === "X"))
      throw new MindrayAseriesError("format");
    if (value.presence === "value" && value.value.kind === "NA") {
      totalSamples += value.value.samples.length;
      if (totalSamples > o.maxTotalSamples) throw new MindrayAseriesError("capacity");
    }
    observations.push(observation);
    order.observationIndices.push(observation.index);
  }
  if (patient === null || !orders.length || orders.some((order2) => !order2.observationIndices.length))
    throw new MindrayAseriesError("format");
  const waves = [];
  for (const order2 of orders) {
    if (order2.kind !== "waveform") continue;
    const rows = order2.observationIndices.map((i) => observations[i]), facets = /* @__PURE__ */ new Map(), data = /* @__PURE__ */ new Map();
    for (const row of rows) {
      if (row.path.parts.length === 4 && populated(row.value)?.kind === "NA")
        data.set(row.path.key, row);
      else if (row.path.parts.length >= 5) {
        const base = row.path.parts.slice(0, 4).join(".");
        if (!facets.has(base)) facets.set(base, []);
        facets.get(base).push(row);
      }
    }
    for (const base of facets.keys())
      if (!data.has(base)) throw new MindrayAseriesError("format");
    for (const [base, row] of data) {
      const value = populated(row.value);
      if (value?.kind !== "NA") throw new MindrayAseriesError("format");
      const attrs = facets.get(base) ?? [], named = /* @__PURE__ */ new Map(), events = [];
      for (const a of attrs) {
        const c = populated(a.identifier), id = c && populated(c.identifier), text = c && populated(c.text), system = c && populated(c.codingSystem);
        const name = system !== "MDC" ? void 0 : id === "0" && text === "MDC_ATTR_SAMP_RATE" ? "rate" : id === "2327" ? "resolution" : id === "262196" ? "invalid" : id === "0" && text === "MDC_ATTR_EVENT" ? "event" : void 0;
        if (!name || a.path.parts.length !== 5) continue;
        const v = populated(a.value);
        if (name === "event") {
          if (v?.kind !== "CWE") throw new MindrayAseriesError("format");
          events.push(a);
          continue;
        }
        if (v?.kind !== "NM") throw new MindrayAseriesError("format");
        if (named.has(name)) throw new MindrayAseriesError("ambiguous");
        named.set(name, a);
      }
      const get = (key) => {
        const v = named.get(key)?.value;
        return v?.presence === "value" && v.value.kind === "NM" ? field(v.value.decimal) : field(void 0);
      };
      waves.push(
        Object.freeze({
          orderIndex: order2.index,
          observation: row,
          samples: value.samples,
          sampleRate: get("rate"),
          sampleRateUnits: named.get("rate")?.units ?? field(void 0),
          resolution: get("resolution"),
          units: named.get("resolution")?.units ?? field(void 0),
          invalidValue: get("invalid"),
          startTime: order2.startTime,
          endTime: order2.endTime,
          events: Object.freeze(events),
          facetIndices: Object.freeze(attrs.map((a) => a.index))
        })
      );
    }
  }
  return Object.freeze({
    kind: "observations",
    profile: o.profile,
    transport: "ethernet",
    message,
    patientSegmentIndex: patient,
    visitSegmentIndex: visit,
    orders: Object.freeze(
      orders.map(
        (o2) => Object.freeze({
          ...o2,
          observationIndices: Object.freeze(o2.observationIndices)
        })
      )
    ),
    observations: Object.freeze(observations),
    waveforms: Object.freeze(waves),
    unmodeledSegmentIndices: Object.freeze(unmodeled)
  });
}
function mindrayAseriesWaveformValues(wave) {
  try {
    if (!wave || !Array.isArray(wave.samples) || wave.samples.length > 262144)
      throw new MindrayAseriesError("input");
    for (const f of [wave.resolution, wave.invalidValue]) {
      if (!f || typeof f !== "object" || !["absent", "empty", "null", "value"].includes(f.presence) || f.presence === "value" && typeof f.value !== "string")
        throw new MindrayAseriesError("input");
    }
    const resolution = populated(wave.resolution), invalid = populated(wave.invalidValue);
    if (resolution === void 0) throw new MindrayAseriesError("unsupported");
    const scale = decimalRational(resolution), sentinel = invalid === void 0 ? void 0 : decimalRational(invalid);
    return Object.freeze(
      wave.samples.map((count) => {
        if (typeof count !== "string") throw new MindrayAseriesError("input");
        const v = decimalRational(count);
        if (sentinel && v.numerator === sentinel.numerator && v.denominator === sentinel.denominator)
          return Object.freeze({ kind: "invalid", count });
        return Object.freeze({
          kind: "sample",
          count,
          value: pcdRational(
            v.numerator * scale.numerator,
            v.denominator * scale.denominator
          )
        });
      })
    );
  } catch (e) {
    return aSeriesError(e);
  }
}
export {
  MindrayAseriesError,
  createMindrayAseriesSerialDecoder,
  decodeMindrayAseriesSerial,
  encodeMindrayAseriesSerial,
  findMindrayAseriesTerms,
  mindrayAseriesAlertVocabulary,
  mindrayAseriesCatalog,
  mindrayAseriesCrc,
  mindrayAseriesDevice,
  mindrayAseriesParseOptions,
  mindrayAseriesSerialDevice,
  mindrayAseriesSerialSettings,
  mindrayAseriesWaveformValues,
  openMindrayAseriesSerialFeed,
  parseMindrayAseriesAlerts,
  parseMindrayAseriesObservations,
  selectMindrayAseriesMetrics
};
