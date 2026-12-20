// src/integrations/ge-datex/types.ts
var DatexError = class extends Error {
  constructor(code) {
    super(`Datex ${code}`);
    this.code = code;
  }
  code;
  name = "DatexError";
};

// src/integrations/ge-datex/validation.ts
function bounded(value, min, max) {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < min || value > max)
    throw new DatexError("input");
  return value;
}
function fields(value, keys) {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new DatexError("input");
  const descriptors = Object.getOwnPropertyDescriptors(value);
  if (Reflect.ownKeys(descriptors).some(
    (k) => typeof k !== "string" || !keys.includes(k)
  ) || Object.values(descriptors).some((d) => !("value" in d)))
    throw new DatexError("input");
  return Object.fromEntries(
    Object.entries(descriptors).map(([k, d]) => [k, d.value])
  );
}
function options(value, extra = []) {
  const o = fields(value, [
    "profile",
    "maxRecordBytes",
    "maxSubrecords",
    ...extra
  ]);
  if (o.profile !== "datex-dri-40byte") throw new DatexError("input");
  return {
    o,
    profile: o.profile,
    maxRecordBytes: bounded(o.maxRecordBytes ?? 1490, 40, 1490),
    maxSubrecords: bounded(o.maxSubrecords ?? 8, 0, 8)
  };
}
function bytes(value) {
  if (!(value instanceof Uint8Array) || Object.prototype.toString.call(value) !== "[object Uint8Array]" || typeof SharedArrayBuffer !== "undefined" && value.buffer instanceof SharedArrayBuffer)
    throw new DatexError("input");
}
function integers(value, min, max, limit = 256) {
  if (!Array.isArray(value) || value.length < 1 || value.length > limit)
    throw new DatexError("input");
  const out = [];
  for (let i = 0; i < value.length; i++) {
    const d = Object.getOwnPropertyDescriptor(value, String(i));
    if (!d || !("value" in d)) throw new DatexError("input");
    out.push(bounded(d.value, min, max));
  }
  if (new Set(out).size !== out.length || Reflect.ownKeys(value).some(
    (k) => k !== "length" && (typeof k !== "string" || !/^(0|[1-9][0-9]*)$/.test(k) || Number(k) >= out.length)
  ))
    throw new DatexError("input");
  return Object.freeze(out);
}

// src/integrations/ge-datex/physiology-fields.ts
var pressure = ["sys", "dia", "mean", "hr"];
var temperature = ["temp"];
var datexNumericFields = {
  basic: {
    ecg: ["hr", "st1", "st2", "st3", "imp_rr"],
    p1: pressure,
    p2: pressure,
    p3: pressure,
    p4: pressure,
    nibp: pressure,
    p5: pressure,
    p6: pressure,
    t1: temperature,
    t2: temperature,
    t3: temperature,
    t4: temperature,
    spo2: ["SpO2", "pr", "ir_amp", "SO2"],
    co2: ["et", "fi", "rr", "amb_press"],
    o2: ["et", "fi"],
    n2o: ["et", "fi"],
    aa: ["et", "fi", "mac_sum"],
    flowVolume: [
      "rr",
      "ppeak",
      "peep",
      "pplat",
      "tv_insp",
      "tv_exp",
      "compliance",
      "mv_exp"
    ],
    cardiacWedge: ["co", "blood_temp", "ref", "pcwp"],
    nmt: ["t1", "tratio", "ptc"],
    ecgExtra: ["hr_ecg", "hr_max", "hr_min"],
    svo2: ["svo2"]
  },
  ext1: {
    ecgArrhythmia: ["hr", "rr_time", "pvc", "arrh_reserved"],
    ecg12: [
      "stI",
      "stII",
      "stIII",
      "stAVL",
      "stAVR",
      "stAVF",
      "stV1",
      "stV2",
      "stV3",
      "stV4",
      "stV5",
      "stV6"
    ]
  },
  ext2: {
    nmt2: [
      "reservedWord",
      "nmt_t1",
      "nmt_t2",
      "nmt_t3",
      "nmt_t4",
      "nmt_resv1",
      "nmt_resv2",
      "nmt_resv3",
      "nmt_resv4"
    ],
    eeg: ["femg"],
    bis: ["bis", "sqi_val", "emg_val", "sr_val"],
    entropy: ["eeg_ent", "emg_ent", "bsr_ent"],
    eeg2: ["common_reference"]
  },
  ext3: {
    gasExchange: ["vo2", "vco2", "ee", "rq"],
    flowVolume2: [
      "ipeep",
      "pmean",
      "raw",
      "mv_insp",
      "epeep",
      "mv_spont",
      "ie_ratio",
      "insp_time",
      "exp_time",
      "static_compliance",
      "static_pplat",
      "static_peepe",
      "static_peepi"
    ],
    balanceGas: ["et", "fi"],
    tonometry: [
      "prco2",
      "pr_et",
      "pr_pa",
      "pa_delay",
      "phi",
      "phi_delay",
      "amb_press",
      "cpma"
    ],
    aa2: ["mac_age_sum"]
  }
};

// src/integrations/ge-datex/physiology.ts
function decodePhysiology(raw, descriptor) {
  if (raw.length !== 278) throw new DatexError("format");
  const body = raw.subarray(4, 274), v = new DataView(raw.buffer, raw.byteOffset, raw.byteLength), classWord = v.getUint16(276, true), classId = classWord >>> 8 & 15;
  let offset = 0;
  const take = (n) => {
    if (offset + n > body.length) throw new DatexError("format");
    const b = body.subarray(offset, offset + n);
    offset += n;
    return b;
  };
  function group(keys, extra = 0, header2 = true) {
    const b = take((header2 ? 6 : 0) + keys.length * 2 + extra), d = new DataView(b.buffer, b.byteOffset, b.byteLength), values = {};
    keys.forEach(
      (key, i) => values[key] = d.getInt16((header2 ? 6 : 0) + 2 * i, true)
    );
    return {
      raw: b,
      header: header2 ? { status: d.getUint32(0, true), label: d.getUint16(4, true) } : void 0,
      values,
      reserved: b.subarray(b.length - extra)
    };
  }
  const pressure2 = () => group(datexNumericFields.basic.p1), temperature2 = () => group(datexNumericFields.basic.t1);
  const base = {
    kind: "physiology",
    raw,
    descriptor,
    timeSeconds: v.getUint32(0, true),
    body,
    marker: v.getUint8(274),
    reserved: v.getUint8(275),
    classWord,
    classId
  };
  switch (classId) {
    case 0: {
      const data = {
        ecg: group(datexNumericFields.basic.ecg),
        p1: pressure2(),
        p2: pressure2(),
        p3: pressure2(),
        p4: pressure2(),
        nibp: pressure2(),
        t1: temperature2(),
        t2: temperature2(),
        t3: temperature2(),
        t4: temperature2(),
        spo2: group(datexNumericFields.basic.spo2),
        co2: group(datexNumericFields.basic.co2),
        o2: group(datexNumericFields.basic.o2),
        n2o: group(datexNumericFields.basic.o2),
        aa: group(datexNumericFields.basic.aa),
        flowVolume: group(datexNumericFields.basic.flowVolume),
        cardiacWedge: group(datexNumericFields.basic.cardiacWedge),
        nmt: group(datexNumericFields.basic.nmt),
        ecgExtra: group(datexNumericFields.basic.ecgExtra, 0, false),
        svo2: group(datexNumericFields.basic.svo2),
        p5: pressure2(),
        p6: pressure2(),
        reserved: take(2)
      };
      return { ...base, class: "basic", data };
    }
    case 1: {
      const ecg = group(
        datexNumericFields.ext1.ecgArrhythmia.slice(0, 3),
        36
      ), ev = new DataView(
        ecg.reserved.buffer,
        ecg.reserved.byteOffset,
        ecg.reserved.byteLength
      );
      const data = {
        ecgArrhythmia: {
          ...ecg,
          values: { ...ecg.values, arrh_reserved: ev.getUint32(0, true) },
          reserved: ecg.reserved.subarray(4)
        },
        ecg12: group(datexNumericFields.ext1.ecg12),
        reserved: take(192)
      };
      return { ...base, class: "ext1", data };
    }
    case 2: {
      const nmt2 = group(datexNumericFields.ext2.nmt2);
      const eegRaw = take(72), eegView = new DataView(
        eegRaw.buffer,
        eegRaw.byteOffset,
        eegRaw.byteLength
      );
      const channels = Array.from({ length: 4 }, (_, i) => {
        const b = eegRaw.subarray(8 + i * 16, 24 + i * 16), d = new DataView(b.buffer, b.byteOffset, b.byteLength);
        return {
          raw: b,
          ampl: d.getInt16(0, true),
          sef: d.getInt16(2, true),
          mf: d.getInt16(4, true),
          delta_proc: d.getInt16(6, true),
          theta_proc: d.getInt16(8, true),
          alpha_proc: d.getInt16(10, true),
          beta_proc: d.getInt16(12, true),
          bsr: d.getInt16(14, true)
        };
      });
      const eeg = {
        raw: eegRaw,
        header: {
          status: eegView.getUint32(0, true),
          label: eegView.getUint16(4, true)
        },
        values: { femg: eegView.getInt16(6, true), channels },
        reserved: eegRaw.subarray(72)
      };
      const bis = group(datexNumericFields.ext2.bis, 2), entropy = group(datexNumericFields.ext2.entropy, 16), reserved1 = take(58), eeg2Raw = take(31), eeg2View = new DataView(
        eeg2Raw.buffer,
        eeg2Raw.byteOffset,
        eeg2Raw.byteLength
      );
      const data = {
        nmt2,
        eeg,
        bis,
        entropy,
        reserved1,
        eeg2: {
          raw: eeg2Raw,
          header: {
            status: eeg2View.getUint32(0, true),
            label: eeg2View.getUint16(4, true)
          },
          values: {
            common_reference: eeg2View.getUint8(6),
            montage: Array.from(eeg2Raw.subarray(7, 15))
          },
          reserved: eeg2Raw.subarray(15)
        },
        reserved: take(41)
      };
      return { ...base, class: "ext2", data };
    }
    case 3: {
      const data = {
        gasExchange: group(datexNumericFields.ext3.gasExchange),
        flowVolume2: group(datexNumericFields.ext3.flowVolume2, 14),
        balanceGas: group(datexNumericFields.ext3.balanceGas),
        tonometry: group(datexNumericFields.ext3.tonometry),
        aa2: group(datexNumericFields.ext3.aa2, 16),
        reserved: take(154)
      };
      return { ...base, class: "ext3", data };
    }
    default:
      return { ...base, class: "unknown", data: void 0 };
  }
}

// src/integrations/ge-datex/codec.ts
var decoded = /* @__PURE__ */ new WeakSet();
function assertDatexRecord(value) {
  if (!value || typeof value !== "object" || !decoded.has(value))
    throw new DatexError("format");
}
var waves = {
  1: "ECG1",
  2: "ECG2",
  3: "ECG3",
  4: "INVP1",
  5: "INVP2",
  6: "INVP3",
  7: "INVP4",
  8: "PLETH",
  9: "CO2",
  10: "O2",
  11: "N2O",
  12: "AA",
  13: "AWP",
  14: "FLOW",
  15: "RESP",
  16: "INVP5",
  17: "INVP6",
  18: "EEG1",
  19: "EEG2",
  20: "EEG3",
  21: "EEG4",
  23: "VOL",
  24: "TONO_PRESS",
  29: "SPI_LOOP_STATUS",
  32: "ENT_100",
  35: "EEG_BIS"
};
var datexWaveformNames = Object.freeze(
  Object.values(waves)
);
function datexSpecialValue(word) {
  bounded(word, -32768, 32767);
  switch (word) {
    case -32767:
      return "invalid";
    case -32766:
      return "not-updated";
    case -32765:
      return "discontinuity";
    case -32764:
      return "under-range";
    case -32763:
      return "over-range";
    case -32762:
      return "not-calibrated";
  }
  return void 0;
}
function decodeDatexRecord(input, config) {
  const o = options(config);
  bytes(input);
  if (input.byteLength > o.maxRecordBytes) throw new DatexError("capacity");
  if (input.byteLength < 40) throw new DatexError("format");
  const raw = new Uint8Array(input), v = new DataView(raw.buffer);
  if (v.getUint16(0, true) !== raw.length) throw new DatexError("format");
  const descriptors = [], active = [];
  let ended = false;
  for (let i = 0; i < 8; i++) {
    const offset = v.getUint16(16 + i * 3, true), type = v.getUint8(18 + i * 3);
    if (type === 255) ended = true;
    const d = { index: i, offset, type, active: !ended };
    descriptors.push(d);
    if (d.active) active.push(d);
  }
  if (active.length > o.maxSubrecords) throw new DatexError("capacity");
  const sorted = active.slice().sort((a, b) => a.offset - b.offset), data = raw.subarray(40);
  for (let i = 0; i < sorted.length; i++)
    if (sorted[i].offset >= data.length || i > 0 && sorted[i].offset === sorted[i - 1].offset)
      throw new DatexError("format");
  const mainType = v.getUint16(14, true), subrecords = [];
  for (const d of active) {
    const next = sorted.find((s) => s.offset > d.offset)?.offset ?? data.length, part = data.subarray(d.offset, next), name = Object.hasOwn(waves, d.type) ? waves[d.type] : void 0;
    if (mainType === 0 && d.type >= 1 && d.type <= 3) {
      subrecords.push(decodePhysiology(part, d));
      continue;
    }
    if (mainType !== 1 || name === void 0) {
      subrecords.push({ kind: "opaque", descriptor: d, raw: part });
      continue;
    }
    if (part.length < 6) throw new DatexError("format");
    const pv = new DataView(part.buffer, part.byteOffset, part.byteLength), count = pv.getInt16(0, true), status = pv.getUint16(2, true);
    if (count < 0 || 6 + count * 2 > part.length) throw new DatexError("format");
    const sampleBytes = part.subarray(6, 6 + count * 2), samples = new Int16Array(count);
    for (let i = 0; i < count; i++) samples[i] = pv.getInt16(6 + i * 2, true);
    subrecords.push({
      kind: "waveform",
      descriptor: d,
      name,
      raw: part,
      sampleCount: count,
      status,
      reserved: pv.getUint16(4, true),
      gap: (status & 1) !== 0,
      samples,
      sampleBytes,
      trailing: part.subarray(6 + count * 2)
    });
  }
  const record = {
    profile: o.profile,
    raw,
    header: {
      length: raw.length,
      recordNumber: v.getUint8(2),
      driLevel: v.getUint8(3),
      plugId: v.getUint16(4, true),
      timeSeconds: v.getUint32(6, true),
      reserved: [v.getUint8(10), v.getUint8(11), v.getUint16(12, true)],
      mainType,
      descriptors
    },
    subrecords,
    prefix: data.subarray(0, sorted[0]?.offset ?? data.length)
  };
  decoded.add(record);
  return record;
}

// src/integrations/ge-datex/framing.ts
function createDatexDecoder(config) {
  const c = options(config, ["maxFramesPerPush", "maxChunkBytes"]), maxChunk = bounded(c.o.maxChunkBytes ?? 65536, 1, 1048576);
  const buffer = new Uint8Array(c.maxRecordBytes + 1), decodeConfig = {
    profile: c.profile,
    maxRecordBytes: c.maxRecordBytes,
    maxSubrecords: c.maxSubrecords
  };
  let used = 0, encoded = 0, started = false, escaped = false, closed = false, sum = 0, frames = 0, serialBytes = 0;
  const clear = () => {
    buffer.fill(0, 0, used);
    used = 0;
    encoded = 0;
    sum = 0;
    escaped = false;
  };
  const close = () => {
    clear();
    closed = true;
  };
  return {
    feed(chunk, emit) {
      if (closed) throw new DatexError("closed");
      try {
        bytes(chunk);
        if (chunk.length > maxChunk) throw new DatexError("capacity");
        for (let i = 0; i < chunk.length; i++) {
          const byte = chunk[i];
          serialBytes++;
          if (byte === 126) {
            if (escaped) throw new DatexError("format");
            if (started && used) {
              if (used < 41) throw new DatexError("format");
              const checksum = buffer[used - 1];
              if ((sum - checksum & 255) !== checksum)
                throw new DatexError("checksum");
              const frame = {
                record: decodeDatexRecord(
                  buffer.subarray(0, used - 1),
                  decodeConfig
                ),
                checksum,
                encodedByteLength: encoded + 1
              };
              clear();
              started = true;
              encoded = 1;
              frames++;
              if (emit(frame) === false) return i + 1;
              continue;
            }
            clear();
            started = true;
            encoded = 1;
            continue;
          }
          if (!started) throw new DatexError("format");
          if (++encoded > 2 * (c.maxRecordBytes + 1) + 1)
            throw new DatexError("capacity");
          if (!escaped && byte === 125) {
            escaped = true;
            continue;
          }
          let value = byte;
          if (escaped) {
            if (byte !== 93 && byte !== 94) throw new DatexError("format");
            value = byte ^ 32;
            escaped = false;
          }
          if (used >= buffer.length) throw new DatexError("capacity");
          buffer[used++] = value;
          sum = sum + value & 255;
        }
        return chunk.length;
      } catch (error) {
        close();
        throw error;
      }
    },
    finish() {
      if (closed) throw new DatexError("closed");
      const incomplete = used !== 0 || escaped;
      close();
      if (incomplete) throw new DatexError("format");
    },
    close,
    stats: () => ({
      pendingBytes: used,
      bufferedBytes: used,
      encodedByteLength: encoded,
      frames,
      serialBytes,
      closed
    })
  };
}
function createDatexFramer(config) {
  const c = options(config, ["maxFramesPerPush", "maxChunkBytes"]), maxFrames = bounded(c.o.maxFramesPerPush ?? 64, 1, 256), decoder = createDatexDecoder(config);
  return {
    push(chunk) {
      const out = [];
      decoder.feed(chunk, (frame) => {
        if (out.length >= maxFrames) throw new DatexError("capacity");
        out.push(frame);
      });
      return out;
    },
    finish: decoder.finish,
    close: decoder.close,
    stats: () => {
      const { bufferedBytes, encodedByteLength, closed } = decoder.stats();
      return { bufferedBytes, encodedByteLength, closed };
    }
  };
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/ge-datex/session.ts
import {
  openByteSession,
  runByteSessionIo
} from "../local/byte-session.js";
function snapshotDatexSource(value) {
  const s = fields(value, [
    "targetUserId",
    "connectionId",
    "deviceId",
    "transport"
  ]);
  for (const k of Object.keys(s))
    if (typeof s[k] !== "string" || !s[k].trim() || s[k].length > 256 || /[\x00-\x1f\x7f]/.test(s[k]))
      throw new DatexError("input");
  try {
    return createSource(s);
  } catch {
    throw new DatexError("input");
  }
}
function snapshotDatexMetadata(value) {
  const m = fields(value, [
    "profile",
    "mode",
    "maxRecordBytes",
    "maxSubrecords",
    "maxChunkBytes",
    "readiness",
    "startupRequests",
    "shutdownRequests",
    "expectedDriLevels",
    "expectedPlugIds",
    "declaredWaveformSamplesPerSecond"
  ]);
  const active = m.mode === "active-host-reviewed-requests";
  if (!active && m.mode !== "passive-authorized-serial") throw new DatexError("input");
  if (!active && [
    "readiness",
    "startupRequests",
    "shutdownRequests",
    "expectedDriLevels",
    "expectedPlugIds",
    "declaredWaveformSamplesPerSecond"
  ].some((k) => m[k] !== void 0))
    throw new DatexError("input");
  if (active && m.readiness !== "host-writes-completed") throw new DatexError("input");
  const o = options({
    profile: m.profile,
    maxRecordBytes: m.maxRecordBytes,
    maxSubrecords: m.maxSubrecords
  });
  return Object.freeze({
    profile: o.profile,
    maxRecordBytes: o.maxRecordBytes,
    maxSubrecords: o.maxSubrecords,
    maxChunkBytes: bounded(m.maxChunkBytes ?? 65536, 1, 1048576),
    ...active ? {
      mode: "active-host-reviewed-requests",
      readiness: "host-writes-completed",
      startupRequests: bounded(m.startupRequests, 1, 8),
      shutdownRequests: bounded(m.shutdownRequests, 1, 8),
      expectedDriLevels: integers(m.expectedDriLevels, 0, 255),
      ...m.expectedPlugIds === void 0 ? {} : { expectedPlugIds: integers(m.expectedPlugIds, 0, 65535) },
      declaredWaveformSamplesPerSecond: bounded(
        m.declaredWaveformSamplesPerSecond,
        0,
        600
      )
    } : { mode: "passive-authorized-serial" }
  });
}
async function openOwnedDatexFeed(input) {
  const o = fields(input, [
    "profile",
    "maxRecordBytes",
    "maxSubrecords",
    "mode",
    "source",
    "openPort",
    "signal",
    "timeoutMs",
    "closeTimeoutMs",
    "maxChunkBytes"
  ]);
  if (o.mode !== "passive-authorized-serial") throw new DatexError("input");
  const metadata = snapshotDatexMetadata({
    profile: o.profile,
    mode: o.mode,
    maxRecordBytes: o.maxRecordBytes,
    maxSubrecords: o.maxSubrecords,
    maxChunkBytes: o.maxChunkBytes
  }), source = snapshotDatexSource(o.source);
  if (typeof o.openPort !== "function") throw new DatexError("input");
  if (o.signal !== void 0 && !(o.signal instanceof AbortSignal))
    throw new DatexError("input");
  const decoder = createDatexDecoder({
    profile: metadata.profile,
    maxRecordBytes: metadata.maxRecordBytes,
    maxSubrecords: metadata.maxSubrecords,
    maxChunkBytes: metadata.maxChunkBytes
  });
  const native = await openByteSession(
    {
      source,
      openPort: o.openPort,
      signal: o.signal,
      timeoutMs: bounded(o.timeoutMs ?? 15e3, 1, 3e5),
      closeTimeoutMs: bounded(o.closeTimeoutMs ?? 2e3, 1, 3e4),
      maxChunkBytes: metadata.maxChunkBytes
    },
    decoder,
    (frame, meta) => ({
      source: meta.source,
      frame,
      receivedTimeMs: meta.receivedTimeMs,
      receivedPacketIndex: meta.receivedPacketIndex
    }),
    1,
    DatexError
  );
  const session = Object.freeze({
    source,
    get closed() {
      return native.closed;
    },
    metadata: () => metadata,
    read: async () => {
      try {
        return await native.read();
      } catch (error) {
        if (native.closed) decoder.close();
        throw error;
      }
    },
    stats: native.stats,
    close: () => {
      const p = native.close();
      decoder.close();
      return p;
    }
  });
  return {
    session,
    runIo: (fn) => runByteSessionIo(native, fn)
  };
}
async function openDatexFeed(input) {
  return (await openOwnedDatexFeed(input)).session;
}

// src/integrations/ge-datex/device.ts
import { pullDevice } from "../api/local.js";

// src/api/types.ts
var healthGetters = {
  lipids: "getLipids",
  force: "getForce",
  torque: "getTorque",
  imaging: "getImaging",
  sleep: "getSleep",
  heartRate: "getHeartRate",
  hrv: "getHrv",
  ppg: "getPpg",
  nirs: "getNirs",
  ecg: "getEcg",
  eeg: "getEeg",
  eog: "getEog",
  gaze: "getGaze",
  pupil: "getPupil",
  video: "getVideo",
  audio: "getAudio",
  emg: "getEmg",
  accelerometer: "getAccelerometer",
  gyroscope: "getGyroscope",
  magnetometer: "getMagnetometer",
  pressure: "getPressure",
  eda: "getEda",
  steps: "getSteps",
  activity: "getActivity",
  nutrition: "getNutrition",
  hydration: "getHydration",
  glucose: "getGlucose",
  weight: "getWeight",
  temperature: "getTemperature",
  oxygenSaturation: "getOxygenSaturation",
  bloodPressure: "getBloodPressure",
  respiration: "getRespiration",
  bodyComposition: "getBodyComposition",
  power: "getPower",
  speed: "getSpeed",
  cadence: "getCadence",
  events: "getEvents",
  profile: "getProfile",
  devices: "getDevices"
};

// src/integrations/ge-datex/device.ts
var classes = ["basic", "ext1", "ext2", "ext3", "unknown"];
var names = datexWaveformNames;
var numericGroups = datexNumericFields;
function list(value, accept) {
  if (!Array.isArray(value) || !value.length || value.length > 256)
    throw new DatexError("input");
  const out = [];
  for (let i = 0; i < value.length; i++) {
    const d = Object.getOwnPropertyDescriptor(value, String(i));
    if (!d || !("value" in d) || !accept(d.value)) throw new DatexError("input");
    out.push(d.value);
  }
  if (Reflect.ownKeys(value).some(
    (k) => k !== "length" && (typeof k !== "string" || !/^\d+$/.test(k) || String(Number(k)) !== k || Number(k) >= value.length)
  ) || new Set(out).size !== out.length)
    throw new DatexError("input");
  return Object.freeze(out);
}
function selector(value) {
  const s = fields(value, [
    "kind",
    "class",
    "group",
    "fields",
    "names",
    "classes",
    "mainTypes",
    "subtypes",
    "plugIds",
    "driLevels"
  ]), allowed = s.kind === "numeric" ? ["class", "group", "fields"] : s.kind === "waveform" ? ["names"] : s.kind === "physiology" ? ["classes"] : s.kind === "opaque" ? ["mainTypes", "subtypes"] : void 0;
  if (!allowed || Object.keys(s).some(
    (k) => !["kind", "plugIds", "driLevels", ...allowed].includes(k)
  ))
    throw new DatexError("input");
  const u16 = (x) => typeof x === "number" && Number.isInteger(x) && x >= 0 && x <= 65535, u8 = (x) => u16(x) && x <= 255;
  const location = {
    ...s.plugIds === void 0 ? {} : { plugIds: list(s.plugIds, u16) },
    ...s.driLevels === void 0 ? {} : { driLevels: list(s.driLevels, u8) }
  };
  if (s.kind === "numeric") {
    if (typeof s.class !== "string" || !Object.hasOwn(numericGroups, s.class) || typeof s.group !== "string" || !Object.hasOwn(numericGroups[s.class], s.group))
      throw new DatexError("input");
    const keys = numericGroups[s.class][s.group];
    return Object.freeze({
      ...location,
      kind: s.kind,
      class: s.class,
      group: s.group,
      fields: list(s.fields, (x) => typeof x === "string" && keys.includes(x))
    });
  }
  if (s.kind === "waveform")
    return Object.freeze({
      ...location,
      kind: s.kind,
      names: list(s.names, (x) => typeof x === "string" && names.includes(x))
    });
  if (s.kind === "physiology")
    return Object.freeze({
      ...location,
      kind: s.kind,
      classes: list(
        s.classes,
        (x) => typeof x === "string" && classes.includes(x)
      )
    });
  return Object.freeze({
    ...location,
    kind: s.kind,
    mainTypes: list(s.mainTypes, u16),
    ...s.subtypes === void 0 ? {} : { subtypes: list(s.subtypes, u8) }
  });
}
function select(reading, s) {
  const r = reading.frame.record;
  if (s.plugIds && !s.plugIds.includes(r.header.plugId) || s.driLevels && !s.driLevels.includes(r.header.driLevel))
    return;
  const records = [];
  for (const p of r.subrecords) {
    if (s.kind === "waveform" && p.kind === "waveform" && s.names.includes(p.name))
      records.push({ subrecord: p, value: p });
    else if (s.kind === "physiology" && p.kind === "physiology" && s.classes.includes(p.class))
      records.push({ subrecord: p, value: p });
    else if (s.kind === "opaque" && p.kind === "opaque" && s.mainTypes.includes(r.header.mainType) && (!s.subtypes || s.subtypes.includes(p.descriptor.type)))
      records.push({ subrecord: p, value: p });
    else if (s.kind === "numeric" && p.kind === "physiology" && p.class === s.class) {
      const group = p.data[s.group];
      const values = Object.fromEntries(
        s.fields.map((key) => [key, group.values[key]])
      );
      records.push({
        subrecord: p,
        value: { group, values: Object.freeze(values) }
      });
    }
  }
  return records.length ? Object.freeze({ records: Object.freeze(records) }) : void 0;
}
function datexDevice(mapping, input) {
  const m = fields(mapping, Object.keys(healthGetters)), o = fields(input, ["connect", "maxSkippedReadings"]);
  if (!Object.keys(m).length || typeof o.connect !== "function")
    throw new DatexError("input");
  const selections = /* @__PURE__ */ new Map();
  for (const [k, v] of Object.entries(m)) {
    if (k === "profile" || k === "activity") {
      if (v !== true) throw new DatexError("input");
      selections.set(k, true);
    } else selections.set(k, selector(v));
  }
  const states = /* @__PURE__ */ new WeakMap();
  const next = async (c) => {
    const r = await c.read(), s = states.get(c);
    assertDatexRecord(r?.frame?.record);
    if (!Number.isSafeInteger(s.next + 1) || r.receivedPacketIndex !== s.next || !Number.isFinite(r.receivedTimeMs) || r.frame.record.profile !== s.metadata.profile || r.frame.record.raw.length > s.metadata.maxRecordBytes || r.frame.record.subrecords.length > s.metadata.maxSubrecords || !r.source || ["targetUserId", "connectionId", "deviceId", "transport"].some(
      (k) => r.source[k] !== s.source[k]
    ))
      throw new DatexError("format");
    s.next++;
    return r;
  };
  const routes = Object.fromEntries(
    [...selections].map(([k, s]) => [
      k,
      k === "profile" ? {
        read: async (c) => states.get(c).metadata,
        select: (v) => v
      } : {
        read: next,
        select: (r) => k === "activity" ? r : select(r, s)
      }
    ])
  );
  return pullDevice({
    id: "ge-datex",
    transport: "datex-authorized-serial",
    connect: o.connect,
    routes,
    maxSkippedReadings: bounded(o.maxSkippedReadings ?? 64, 1, 4096),
    validate: (c) => {
      states.set(c, {
        source: snapshotDatexSource(c.source),
        metadata: snapshotDatexMetadata(c.metadata()),
        next: 0
      });
    }
  });
}

// src/integrations/ge-datex/commands.ts
var datexSerialSettings = Object.freeze({
  baudRate: 19200,
  dataBits: 8,
  stopBits: 1,
  parity: "even",
  flowControl: "hardware"
});
function profile(value) {
  if (value !== "datex-dri-40byte") throw new DatexError("input");
}
function frameDatexRecord(input, config) {
  const o = fields(config, ["profile", "maxRecordBytes"]);
  profile(o.profile);
  const max = bounded(o.maxRecordBytes ?? 1490, 40, 1490);
  bytes(input);
  if (input.length > max) throw new DatexError("capacity");
  if (input.length < 40) throw new DatexError("format");
  const record = new Uint8Array(input);
  if (new DataView(record.buffer).getUint16(0, true) !== record.length)
    throw new DatexError("format");
  const encoded = new Uint8Array(2 * (record.length + 1) + 2);
  let pos = 0, checksum = 0;
  encoded[pos++] = 126;
  const put = (b) => {
    if (b === 125 || b === 126) {
      encoded[pos++] = 125;
      encoded[pos++] = b ^ 32;
    } else encoded[pos++] = b;
  };
  for (const b of record) {
    checksum = checksum + b & 255;
    put(b);
  }
  put(checksum);
  encoded[pos++] = 126;
  return { record, serial: encoded.subarray(0, pos), checksum };
}
function header(length, driLevel, mainType) {
  const b = new Uint8Array(length), v = new DataView(b.buffer);
  v.setUint16(0, length, true);
  b[3] = bounded(driLevel, 0, 255);
  v.setUint16(14, mainType, true);
  b[21] = 255;
  return { b, v };
}
function encodeDatexPhysiologyRequest(input) {
  const o = fields(input, [
    "profile",
    "driLevel",
    "recordType",
    "intervalSeconds",
    "classMask"
  ]);
  profile(o.profile);
  const { b, v } = header(49, o.driLevel, 0);
  b[40] = bounded(o.recordType, 1, 4);
  v.setInt16(41, bounded(o.intervalSeconds, -32768, 32767), true);
  v.setUint32(43, bounded(o.classMask, 0, 4294967295), true);
  return frameDatexRecord(b, { profile: o.profile });
}
function encodeDatexWaveformRequest(input) {
  const o = fields(input, [
    "profile",
    "driLevel",
    "requestType",
    "waveformIds"
  ]);
  profile(o.profile);
  const { b, v } = header(72, o.driLevel, 1);
  v.setInt16(40, bounded(o.requestType, 0, 2), true);
  if (!Array.isArray(o.waveformIds) || o.waveformIds.length > 8)
    throw new DatexError("input");
  const ids = [];
  for (let i = 0; i < o.waveformIds.length; i++) {
    const d = Object.getOwnPropertyDescriptor(o.waveformIds, String(i));
    if (!d || !("value" in d)) throw new DatexError("input");
    ids.push(bounded(d.value, 0, 254));
  }
  if (new Set(ids).size !== ids.length || Reflect.ownKeys(o.waveformIds).some(
    (k) => k !== "length" && (typeof k !== "string" || !/^(0|[1-9][0-9]*)$/.test(k) || Number(k) >= ids.length)
  ))
    throw new DatexError("input");
  b.set(ids, 44);
  if (ids.length < 8) b[44 + ids.length] = 255;
  return frameDatexRecord(b, { profile: o.profile });
}
function decodeDatexRequest(input, config) {
  const o = fields(config, ["profile"]);
  profile(o.profile);
  const record = decodeDatexRecord(input, { profile: o.profile });
  if (record.subrecords.length !== 1 || record.prefix.length !== 0 || record.subrecords[0].descriptor.type !== 0)
    throw new DatexError("format");
  const raw = record.subrecords[0].raw, v = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
  if (record.header.mainType === 0 && raw.length === 9)
    return {
      kind: "physiology-request",
      record,
      raw,
      recordType: v.getUint8(0),
      intervalSeconds: v.getInt16(1, true),
      classMask: v.getUint32(3, true),
      reserved: v.getUint16(7, true)
    };
  if (record.header.mainType === 1 && raw.length === 32)
    return {
      kind: "waveform-request",
      record,
      raw,
      requestType: v.getInt16(0, true),
      reservedWord: v.getUint16(2, true),
      typeCodes: Array.from(raw.subarray(4, 12)),
      reserved: raw.subarray(12)
    };
  throw new DatexError("format");
}

// src/integrations/ge-datex/active-types.ts
var DatexStartupError = class extends DatexError {
  constructor(code, closeResult) {
    super(code);
    this.closeResult = closeResult;
  }
  closeResult;
};

// src/integrations/ge-datex/active.ts
function items(value, min, max) {
  if (!Array.isArray(value) || value.length < min || value.length > max)
    throw new DatexError("input");
  const out = [];
  for (let i = 0; i < value.length; i++) {
    const d = Object.getOwnPropertyDescriptor(value, String(i));
    if (!d || !("value" in d)) throw new DatexError("input");
    out.push(d.value);
  }
  if (Reflect.ownKeys(value).some(
    (k) => k !== "length" && (typeof k !== "string" || !/^(0|[1-9][0-9]*)$/.test(k) || Number(k) >= out.length)
  ))
    throw new DatexError("input");
  return out;
}
function plan(value, profile2, phase) {
  return Object.freeze(
    items(value, 1, 8).map((input) => {
      const c = fields(input, [
        "kind",
        "driLevel",
        "recordType",
        "intervalSeconds",
        "classMask",
        "requestType",
        "waveformIds",
        "sampleRatesHz"
      ]);
      let encoded, command;
      if (c.kind === "physiology") {
        if (Object.keys(c).some(
          (k) => ![
            "kind",
            "driLevel",
            "recordType",
            "intervalSeconds",
            "classMask"
          ].includes(k)
        ))
          throw new DatexError("input");
        const interval = bounded(
          c.intervalSeconds,
          phase === "startup" ? 1 : 0,
          phase === "startup" ? 32767 : 0
        );
        const native = {
          profile: profile2,
          driLevel: c.driLevel,
          recordType: c.recordType,
          intervalSeconds: interval,
          classMask: c.classMask
        };
        encoded = encodeDatexPhysiologyRequest(native);
        const { profile: _, ...body } = native;
        command = Object.freeze({ kind: "physiology", ...body });
      } else if (c.kind === "waveform") {
        if (Object.keys(c).some(
          (k) => ![
            "kind",
            "driLevel",
            "requestType",
            "waveformIds",
            ...phase === "startup" ? ["sampleRatesHz"] : []
          ].includes(k)
        ))
          throw new DatexError("input");
        if (c.requestType !== (phase === "startup" ? 0 : 1))
          throw new DatexError("input");
        const ids = items(c.waveformIds, phase === "startup" ? 1 : 0, 8).map(
          (n) => bounded(n, phase === "startup" ? 1 : 0, 254)
        );
        const native = {
          profile: profile2,
          driLevel: c.driLevel,
          requestType: c.requestType,
          waveformIds: Object.freeze(ids)
        };
        encoded = encodeDatexWaveformRequest(native);
        const { profile: _, ...body } = native;
        if (phase === "startup") {
          const rates = items(c.sampleRatesHz, 1, 8).map(
            (n) => bounded(n, 1, 600)
          );
          if (rates.length !== ids.length || rates.reduce((a, b) => a + b, 0) > 600)
            throw new DatexError("capacity");
          command = Object.freeze({
            kind: "waveform",
            ...body,
            sampleRatesHz: Object.freeze(rates)
          });
        } else
          command = Object.freeze({ kind: "waveform", ...body });
      } else throw new DatexError("input");
      return { command, encoded };
    })
  );
}
async function openDatexSession(input) {
  const o = fields(input, [
    "profile",
    "maxRecordBytes",
    "maxSubrecords",
    "mode",
    "source",
    "openPort",
    "startup",
    "shutdown",
    "expectedDriLevels",
    "expectedPlugIds",
    "signal",
    "timeoutMs",
    "closeTimeoutMs",
    "maxChunkBytes"
  ]);
  if (o.mode !== "active-host-reviewed-requests" || typeof o.openPort !== "function" || o.signal !== void 0 && !(o.signal instanceof AbortSignal))
    throw new DatexError("input");
  const decoded2 = options({
    profile: o.profile,
    maxRecordBytes: o.maxRecordBytes,
    maxSubrecords: o.maxSubrecords
  }), source = snapshotDatexSource(o.source), startup = plan(o.startup, decoded2.profile, "startup"), shutdown = plan(o.shutdown, decoded2.profile, "shutdown");
  const seen = /* @__PURE__ */ new Set();
  let declared = 0;
  for (const { command: c } of startup) {
    const key = c.kind + ":" + c.driLevel + ":" + (c.kind === "physiology" ? c.recordType : "wave");
    if (seen.has(key)) throw new DatexError("input");
    seen.add(key);
    if (c.kind === "physiology" && (c.recordType === 2 || c.recordType === 3) && !startup.slice(
      0,
      startup.findIndex((p) => p.command === c)
    ).some(
      (p) => p.command.kind === "physiology" && p.command.recordType === 1 && p.command.driLevel === c.driLevel
    ))
      throw new DatexError("input");
    if (c.kind === "waveform") {
      if (declared) throw new DatexError("input");
      declared = c.sampleRatesHz.reduce((a, b) => a + b, 0);
    }
    if (!shutdown.some(
      (p) => p.command.kind === c.kind && p.command.driLevel === c.driLevel
    ))
      throw new DatexError("input");
  }
  const expectedDriLevels = integers(o.expectedDriLevels, 0, 255), expectedPlugIds = o.expectedPlugIds === void 0 ? void 0 : integers(o.expectedPlugIds, 0, 65535), timeout = bounded(o.timeoutMs ?? 15e3, 1, 3e5), closeBudget = bounded(o.closeTimeoutMs ?? 2e3, 30, 3e4), stopBudget = Math.min(500, Math.floor(closeBudget / 3)), portBudget = closeBudget - stopBudget;
  const metadata = snapshotDatexMetadata({
    profile: decoded2.profile,
    maxRecordBytes: decoded2.maxRecordBytes,
    maxSubrecords: decoded2.maxSubrecords,
    maxChunkBytes: o.maxChunkBytes,
    mode: o.mode,
    readiness: "host-writes-completed",
    startupRequests: startup.length,
    shutdownRequests: shutdown.length,
    expectedDriLevels,
    expectedPlugIds,
    declaredWaveformSamplesPerSecond: declared
  });
  const callerSignal = o.signal;
  if (callerSignal?.aborted) throw new DatexError("aborted");
  const life = new AbortController();
  let owned, opening, port;
  let closed = false, reading = false, writing = false, stopsAllowed = false, terminal, closing, setupTimer;
  let startupAttempted = 0, startupCompleted = 0, stopAttempted = 0, stopCompleted = 0, observedRecords = 0, lateWriteCompletions = 0;
  const normalize = (e) => e instanceof DatexError ? e : new DatexError("transport");
  const check = () => {
    if (closed || owned?.session.closed)
      throw terminal ?? new DatexError(callerSignal?.aborted ? "aborted" : "closed");
  };
  async function write(encoded, phase) {
    if (!owned) throw new DatexError("closed");
    await owned.runIo(async () => {
      if (phase === "startup") check();
      else if (!stopsAllowed || owned.session.closed) throw new DatexError("closed");
      if (writing) throw new DatexError("busy");
      writing = true;
      if (phase === "startup") startupAttempted++;
      else stopAttempted++;
      try {
        await port.write(encoded.serial.slice());
        if (phase === "startup" && !closed && !owned.session.closed || phase === "shutdown" && stopsAllowed && !owned.session.closed) {
          if (phase === "startup") startupCompleted++;
          else stopCompleted++;
        } else lateWriteCompletions++;
      } finally {
        writing = false;
      }
    });
  }
  const aborted = () => {
    terminal = new DatexError("aborted");
    void close();
  };
  function close() {
    if (closing) return closing;
    closed = true;
    clearTimeout(setupTimer);
    callerSignal?.removeEventListener("abort", aborted);
    closing = (async () => {
      let failure = "none";
      if (!owned) {
        life.abort();
        let timer;
        let receipt2;
        try {
          receipt2 = await Promise.race([
            opening?.then((v) => v.session.close()).catch(() => void 0),
            new Promise((resolve) => {
              timer = setTimeout(() => resolve(void 0), closeBudget);
            })
          ]);
        } finally {
          clearTimeout(timer);
        }
        return Object.freeze({
          ...receipt2 ?? {
            forced: true,
            portClosed: false,
            partialBytes: 0,
            nativeAcquisitionStopped: false
          },
          startupWritesAttempted: startupAttempted,
          startupWritesCompleted: startupCompleted,
          stopWritesAttempted: stopAttempted,
          stopWritesCompleted: stopCompleted,
          stopWritesSkipped: startupAttempted ? shutdown.length - stopCompleted : 0,
          stopFailure: startupAttempted ? "closed" : "none",
          nativeRequestAcknowledged: false
        });
      }
      const needed = startupAttempted > 0;
      if (needed) {
        if (writing) failure = "in-flight";
        else if (owned.session.closed) failure = "closed";
        else {
          stopsAllowed = true;
          let timer;
          const stops = (async () => {
            for (const p of shutdown) {
              if (!stopsAllowed) throw new DatexError("closed");
              await write(p.encoded, "shutdown");
            }
          })();
          try {
            await Promise.race([
              stops,
              new Promise((_, reject) => {
                timer = setTimeout(() => {
                  stopsAllowed = false;
                  reject(new DatexError("deadline"));
                }, stopBudget);
              })
            ]);
          } catch (error) {
            failure = error instanceof DatexError && error.code === "deadline" ? "deadline" : error instanceof DatexError && error.code === "closed" ? "closed" : "transport";
          } finally {
            stopsAllowed = false;
            clearTimeout(timer);
          }
        }
      }
      const receipt = await owned.session.close();
      life.abort();
      return Object.freeze({
        ...receipt,
        forced: receipt.forced || failure !== "none",
        startupWritesAttempted: startupAttempted,
        startupWritesCompleted: startupCompleted,
        stopWritesAttempted: stopAttempted,
        stopWritesCompleted: stopCompleted,
        stopWritesSkipped: needed ? shutdown.length - stopCompleted : 0,
        stopFailure: failure,
        nativeRequestAcknowledged: false
      });
    })();
    return closing;
  }
  callerSignal?.addEventListener("abort", aborted, { once: true });
  setupTimer = setTimeout(() => {
    terminal = new DatexError("deadline");
    void close();
  }, timeout);
  opening = openOwnedDatexFeed({
    profile: decoded2.profile,
    maxRecordBytes: decoded2.maxRecordBytes,
    maxSubrecords: decoded2.maxSubrecords,
    maxChunkBytes: metadata.maxChunkBytes,
    mode: "passive-authorized-serial",
    source,
    signal: life.signal,
    timeoutMs: timeout,
    closeTimeoutMs: portBudget,
    openPort: async (signal) => {
      const p = await o.openPort(
        Object.freeze({
          signal,
          settings: datexSerialSettings,
          timeoutMs: timeout,
          closeTimeoutMs: portBudget
        })
      );
      port = p;
      return p;
    }
  });
  try {
    owned = await opening;
    check();
    if (typeof port?.write !== "function") throw new DatexError("input");
    for (const p of startup) {
      check();
      await write(p.encoded, "startup");
    }
    check();
    clearTimeout(setupTimer);
    return Object.freeze({
      source,
      get closed() {
        return closed || owned.session.closed;
      },
      metadata: () => metadata,
      plan: () => Object.freeze({
        startup: Object.freeze(
          startup.map((p) => p.command)
        ),
        shutdown: Object.freeze(
          shutdown.map((p) => p.command)
        )
      }),
      stats: () => Object.freeze({
        ...owned.session.stats(),
        observedRecords,
        startupWritesAttempted: startupAttempted,
        startupWritesCompleted: startupCompleted,
        stopWritesAttempted: stopAttempted,
        stopWritesCompleted: stopCompleted,
        writing,
        lateWriteCompletions
      }),
      async read() {
        check();
        if (reading) throw new DatexError("busy");
        reading = true;
        try {
          const r = await owned.session.read();
          check();
          if (!expectedDriLevels.includes(r.frame.record.header.driLevel))
            throw new DatexError("capability");
          if (expectedPlugIds && !expectedPlugIds.includes(r.frame.record.header.plugId))
            throw new DatexError("ownership");
          observedRecords++;
          return r;
        } catch (error) {
          terminal ??= normalize(error);
          await close();
          throw terminal;
        } finally {
          reading = false;
        }
      },
      close
    });
  } catch (error) {
    terminal ??= normalize(error);
    const receipt = Object.freeze(await close());
    throw new DatexStartupError(terminal.code, receipt);
  }
}
export {
  DatexError,
  DatexStartupError,
  createDatexFramer,
  datexDevice,
  datexSerialSettings,
  datexSpecialValue,
  decodeDatexRecord,
  decodeDatexRequest,
  encodeDatexPhysiologyRequest,
  encodeDatexWaveformRequest,
  frameDatexRecord,
  openDatexFeed,
  openDatexSession
};
