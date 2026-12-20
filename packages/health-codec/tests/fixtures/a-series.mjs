/** Independently hand-authored synthetic Ethernet messages,not patient captures or copied manual examples. */
export const profile = "a-series-dsp-03.03.00";
export const segment = (name, fields) =>
  name + "|" + fields.map((v) => v ?? "").join("|");
export const packet = (...segments) =>
  new TextEncoder().encode(segments.join("\r") + "\r");
export function msh({
  type = "ORU^R01^ORU_R01",
  version = "2.6",
  charset = "ASCII",
  oid = "1.3.6.1.4.1.19376.1.6.1.1.1",
} = {}) {
  const f = [];
  f[0] = "^~\\&";
  f[1] = "A5^SYNTHETIC-NOT-A-DEVICE^EUI-64";
  f[2] = "TEST-FACILITY";
  f[5] = "20261101120000.125+0000";
  f[7] = type;
  f[8] = "123";
  f[9] = "T";
  f[10] = version;
  f[13] = "AL";
  f[14] = "NE";
  f[16] = charset;
  f[19] = "IHE_PCD_001^IHE PCD^" + oid + "^ISO";
  return segment("MSH", f);
}
export const pid = "PID|1||synthetic-person^^^test^PI";
export const order = ({
  wave = false,
  id = "1",
  start = "2026110112",
  end = "",
} = {}) =>
  segment("OBR", [
    id,
    "",
    "123^A5^SYNTHETIC^EUI-64",
    wave ? "CONTINUOUS WAVEFORM" : "182777000^monitoring of patient^SCT",
    "",
    "",
    start,
    end,
  ]);
export function obx({
  id = "1",
  type = "NM",
  code = "151817^MDC_PRESS_AWAY_END_EXP_POS^MDC",
  path = "1.3.1.151817",
  value = "5.0",
  units = "266048^MDC_DIM_CM_H2O^MDC",
  flags = "",
  status = "R",
  time = "",
  equipment = "",
  site = "",
  fields = {},
} = {}) {
  const f = [];
  f[0] = id;
  f[1] = type;
  f[2] = code;
  f[3] = path;
  f[4] = value;
  f[5] = units;
  f[7] = flags;
  f[10] = status;
  f[13] = time;
  f[17] = equipment;
  f[19] = site;
  for (const [number, value] of Object.entries(fields))
    f[Number(number) - 1] = value;
  return segment("OBX", f);
}
export const wavePath = "1.3.1.151784";
export const wave = (options = {}) =>
  obx({
    type: "NA",
    code: "151784^MDC_PRESS_AWAY^MDC",
    path: wavePath,
    value: "-0^2.5^-32768^9007199254740993",
    units: "262656^MDC_DIM_DIMLESS^MDC",
    status: "",
    ...options,
  });
export const rate = (options = {}) =>
  obx({
    code: "0^MDC_ATTR_SAMP_RATE^MDC",
    path: wavePath + ".1",
    value: "100",
    units: "264608^MDC_DIM_PER_SEC^MDC",
    status: "",
    ...options,
  });
export const resolution = (options = {}) =>
  obx({
    code: "2327^MDC_ATTR_NU_MSMT_RES^MDC",
    path: wavePath + ".2",
    value: "0.01",
    status: "",
    ...options,
  });
export const invalid = (options = {}) =>
  obx({
    code: "262196^MDC_EVT_INOP^MDC",
    path: wavePath + ".3",
    value: "-32768.0",
    units: "",
    status: "",
    ...options,
  });
export const event = (options = {}) =>
  obx({
    type: "CWE",
    code: "0^MDC_ATTR_EVENT^MDC",
    path: wavePath + ".4",
    value: "30903^MNDRY_EVT_SPONT_BREATH_START^99MNDRY",
    units: "",
    status: "",
    time: "20261101120000.250+0000",
    ...options,
  });
export const fixture = () =>
  packet(
    msh(),
    pid,
    order(),
    obx(),
    obx({
      id: "2",
      type: "",
      value: "",
      path: "1.3.1.151818",
      flags: "INV",
      status: "X",
    }),
    order({
      wave: true,
      id: "2",
      start: "20261101120000.000+0000",
      end: "20261101120000.500+0000",
    }),
    wave(),
    rate(),
    resolution(),
    invalid(),
    event(),
  );
export const alertMsh = (options = {}) =>
  msh({
    type: "ORU^R40^ORU_R40",
    oid: "1.3.6.1.4.1.19376.1.6.1.4.1",
    ...options,
  }).replace("IHE_PCD_001", "IHE_PCD_ACM_001");
export const alertOrder = ({
  parent = "^77&A5&SYNTHETIC&EUI-64",
  id = "1",
} = {}) => {
  const f = [];
  f[0] = id;
  f[2] = "123^A5^SYNTHETIC^EUI-64";
  f[3] = "196616^MDC_EVT_ALARM^MDC";
  f[6] = "20261101120000.125+0000";
  f[28] = parent;
  return segment("OBR", f);
};
export const alertPath = "1.3.2.151880";
export function alertFacet(facet, options = {}) {
  const values = [
    null,
    ["CWE", "196616^MDC_EVT_ALARM^MDC", "196652^MDC_EVT_HI_VAL_GT_LIM^MDC"],
    ["NM", "151880^MDC_VOL_MINUTE_AWAY^MDC", "12.5"],
    ["ST", "68481^MDC_ATTR_EVENT_PHASE^MDC", "start"],
    ["ST", "68482^MDC_ATTR_ALARM_STATE^MDC", "active"],
    [
      "ST",
      "68483^MDC_ATTR_ALARM_INACTIVATION_STATE^MDC",
      "audio-paused~alarm-off~alert-acknowledged",
    ],
    ["ST", "68484^MDC_ATTR_ALARM_PRIORITY^MDC", "PH"],
    ["ST", "68485^MDC_ATTR_ALERT_TYPE^MDC", "SP"],
  ];
  const [type, code, value] = values[facet];
  return obx({
    id: String(facet),
    type,
    code,
    value,
    path: alertPath + "." + facet,
    status: "F",
    units: facet === 2 ? "265216^MDC_DIM_L_PER_MIN^MDC" : "",
    fields: facet === 2 ? { 7: "5-10" } : {},
    ...options,
  });
}
export const alertFixture = () =>
  packet(
    alertMsh(),
    alertOrder(),
    ...Array.from({ length: 7 }, (_, i) => alertFacet(i + 1)),
  );
