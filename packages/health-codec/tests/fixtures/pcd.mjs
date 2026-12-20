/** Hand-authored synthetic PCD fixtures;not copied patient records or PDF examples. */
export const oid = "1.3.6.1.4.1.19376.1.6.1.1.1";
export const segment = (name, fields) =>
  name + "|" + fields.map((v) => v ?? "").join("|");
export function msh({
  version = "2.6",
  id = "synthetic-001",
  profile = oid,
  encoding = "ASCII",
} = {}) {
  const f = [];
  f[0] = "^~\\&";
  f[1] = "SYNTHETIC-DOR";
  f[2] = "LAB";
  f[3] = "CODEC";
  f[4] = "TEST";
  f[5] = "20261024120000.0000+0000";
  f[7] = "ORU^R01^ORU_R01";
  f[8] = id;
  f[9] = "T";
  f[10] = version;
  f[13] = "NE";
  f[14] = "AL";
  f[16] = encoding;
  f[19] = profile ? "PCD-01^^" + profile + "^ISO" : "";
  return segment("MSH", f);
}
export const pid = (id = "synthetic-a") =>
  segment("PID", ["1", "", id + "^^^SYNTHETIC-AUTHORITY&1.2.3&ISO^PI"]);
export const obr = ({
  id = "1",
  wave = true,
  start = "20261024120000.0000+0000",
  end = "20261024120000.0040+0000",
} = {}) =>
  segment("OBR", [
    id,
    "",
    "synthetic-order^codec^1.2.3^ISO",
    wave ? "69121^MDC_OBS_WAVE_CTS^MDC" : "synthetic-panel^Panel^99TEST",
    "",
    "",
    start,
    end,
  ]);
export function obx({
  id = "1",
  type = "NM",
  code = "147842^MDC_ECG_HEART_RATE^MDC",
  path = "1.0.0.1",
  value = "72",
  units = "264896^MDC_DIM_BEAT_PER_MIN^MDC",
  status = "R",
  time,
  flags,
  equipment,
  methods,
  sites,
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
  f[16] = methods;
  f[17] = equipment;
  f[19] = sites;
  return segment("OBX", f);
}
export const packet = (...lines) =>
  new TextEncoder().encode(lines.join("\r") + "\r");
export function waveform({
  sampling = true,
  ownTime,
  rate = "500",
  rateUnits = "/s^per second^UCUM",
  samples = "-0^1",
  extra = [],
  start,
  end,
} = {}) {
  return packet(
    msh(),
    pid(),
    obr({ start, end }),
    ...(sampling
      ? [
          obx({
            code: "68320^MDC_ATTR_SAMPLE_RATE^MDC",
            path: "1.1.1.0.1",
            value: rate,
            units: rateUnits,
          }),
        ]
      : []),
    obx({
      type: "NA",
      code: "131329^MDC_ECG_ELEC_POTL_I^MDC",
      path: "1.1.1.1",
      value: samples,
      units: "10.mV/4096^Scaled millivolts^UCUM",
      time: ownTime,
    }),
    ...extra,
  );
}
