// src/integrations/philips-pap/reader.ts
import {
  binaryFile,
  fileBytes,
  importInteger as importInteger2,
  checkImportAbort,
  HealthImportError as HealthImportError2
} from "./binary.js";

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

// src/api/index.ts
function healthReady(session) {
  return { status: "ready", session };
}
function healthReading(data, raw = data, standard) {
  return { data, raw, ...standard === void 0 ? {} : { standard } };
}

// src/api/callback.ts
var LocalDeviceError = class extends Error {
  constructor(code) {
    super(`Local source ${code}`);
    this.code = code;
    this.name = "LocalDeviceError";
  }
  code;
};

// src/integrations/philips-pap/checksum.ts
var kermit;
var mpeg;
function prs1PayloadChecksum(version, bytes) {
  if (version === 2) {
    const table2 = kermit ??= Uint16Array.from({ length: 256 }, (_, i) => {
      let c = i;
      for (let n = 0; n < 8; n++) c = c & 1 ? 33800 ^ c >>> 1 : c >>> 1;
      return c;
    });
    let crc2 = 0;
    for (const b of bytes) crc2 = crc2 >>> 8 ^ table2[(crc2 ^ b) & 255];
    return crc2;
  }
  const table = mpeg ??= Uint32Array.from({ length: 256 }, (_, i) => {
    let c = i << 24;
    for (let n = 0; n < 8; n++)
      c = c & 2147483648 ? c << 1 ^ 79764919 : c << 1;
    return c >>> 0;
  });
  let crc = 4294967295;
  for (const b of bytes) {
    crc = table[crc >>> 24] ^ crc << 8;
    crc = table[crc >>> 24] ^ crc << 8;
    crc = table[crc >>> 24] ^ crc << 8;
    crc = table[(crc >>> 24 ^ b) & 255] ^ crc << 8;
  }
  return crc >>> 0;
}

// src/integrations/philips-pap/selector.ts
import { HealthImportError, importInteger } from "./binary.js";
function prs1Selector(input) {
  if (input === void 0) return {};
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw new HealthImportError("input");
  const keys = [
    "fileVersion",
    "headerType",
    "family",
    "familyVersion",
    "extension",
    "sessionId"
  ];
  const result = {};
  for (const key of Reflect.ownKeys(input)) {
    if (typeof key !== "string" || !keys.includes(key))
      throw new HealthImportError("input");
    const value2 = input[key];
    importInteger(value2, 0, key === "sessionId" ? 4294967295 : 255);
    if (key === "fileVersion" && value2 !== 2 && value2 !== 3 || key === "headerType" && value2 !== 0 && value2 !== 1)
      throw new HealthImportError("input");
    result[key] = value2;
  }
  return result;
}

// src/integrations/philips-pap/reader.ts
async function openPhilipsPrs1(input, inputOptions = {}) {
  const o = { ...inputOptions, expected: prs1Selector(inputOptions.expected) };
  const maxFile = importInteger2(
    o.maxFileBytes ?? 8 * 1024 ** 3,
    0,
    Number.MAX_SAFE_INTEGER
  ), maxChunks = importInteger2(o.maxChunks ?? 1e5, 1, 1e6), maxChunk = importInteger2(o.maxChunkBytes ?? 65535, 18, 65535), maxHeader = importInteger2(o.maxHeaderBytes ?? 2048, 16, 4096), maxSignals = importInteger2(o.maxSignals ?? 32, 0, 255), maxEntries = importInteger2(o.maxHeaderEntries ?? 128, 0, 255), consistency = o.consistency ?? "first-header";
  if (!["first-header", "per-chunk"].includes(consistency))
    throw new HealthImportError2("input");
  checkImportAbort(o.signal);
  const size = input instanceof Uint8Array ? input.byteLength : input?.size;
  if (!Number.isSafeInteger(size) || size < 0)
    throw new HealthImportError2("input");
  if (size > maxFile) throw new HealthImportError2("capacity");
  const source = input instanceof Uint8Array || typeof Blob !== "undefined" && input instanceof Blob ? binaryFile(input) : input;
  if (!source || typeof source.read !== "function")
    throw new HealthImportError2("input");
  let bound = {
    size,
    read: source.read.bind(source)
  };
  const range = async (at, n) => {
    if (!bound) throw new LocalDeviceError("closed");
    try {
      const b = await fileBytes(bound, at, n, o.signal);
      return b.constructor === Uint8Array ? b : new Uint8Array(b);
    } catch (error) {
      throw error instanceof HealthImportError2 || error instanceof LocalDeviceError ? error : new LocalDeviceError("source-error");
    }
  };
  let closed = false, busy = false, offset = 0, index = 0;
  const check = () => {
    if (closed) throw new LocalDeviceError("closed");
    checkImportAbort(o.signal);
  };
  async function header3(at) {
    const base = await range(at, 15), view = new DataView(base.buffer, base.byteOffset, base.length), version = base[0], block = view.getUint16(1, true), type = base[3];
    if (version !== 2 && version !== 3 || type !== 0 && type !== 1)
      throw new HealthImportError2("unsupported", at);
    if (block > maxChunk) throw new HealthImportError2("capacity", at + 1);
    const crcBytes = version === 2 ? 2 : 4;
    if (block < 16 + crcBytes) throw new HealthImportError2("format", at + 1);
    if (block > size - at) throw new HealthImportError2("truncated", at);
    const pieces = [base];
    let length = 15;
    const take = async (n) => {
      if (length + n > maxHeader)
        throw new HealthImportError2("capacity", at + length);
      if (length + n > block - crcBytes)
        throw new HealthImportError2("format", at + length);
      if (n === 0) return new Uint8Array();
      const b = await range(at + length, n);
      length += n;
      pieces.push(b);
      return b;
    };
    let pairs = null, duplicates = [], interval2 = null;
    if (type === 0 && version === 3) {
      const count = (await take(1))[0];
      if (count > maxEntries) throw new HealthImportError2("capacity", at + 15);
      const bytes = await take(count * 2), seen = /* @__PURE__ */ new Set();
      pairs = [];
      for (let i = 0; i < count; i++) {
        const code = bytes[i * 2];
        if (seen.has(code) && !duplicates.includes(code)) duplicates.push(code);
        seen.add(code);
        pairs.push({
          code,
          size: bytes[i * 2 + 1],
          raw: bytes.slice(i * 2, i * 2 + 2)
        });
      }
    } else if (type === 1) {
      const fixed4 = await take(4), count = fixed4[3];
      if (count > maxSignals) throw new HealthImportError2("capacity", at + 18);
      const width = version === 2 ? 3 : 4, bytes = await take(count * width + 1), signals = [];
      for (let i = 0; i < count; i++) {
        const p2 = i * width;
        signals.push({
          index: i,
          kind: bytes[p2],
          samplesPerInterval: bytes[p2 + 1] | bytes[p2 + 2] << 8,
          sampleBitsHint: version === 3 ? bytes[p2 + 3] : null,
          raw: bytes.slice(p2, p2 + width)
        });
      }
      const intervals = fixed4[0] | fixed4[1] << 8;
      interval2 = {
        count: intervals,
        seconds: fixed4[2],
        nominalDurationSeconds: intervals * fixed4[2],
        signals,
        trailingByte: bytes[bytes.length - 1]
      };
    }
    const checksum = (await take(1))[0], raw = new Uint8Array(length);
    let p = 0, sum = 0;
    for (const b of pieces) {
      raw.set(b, p);
      p += b.length;
    }
    for (let i = 0; i < raw.length - 1; i++) sum = sum + raw[i] & 255;
    if (sum !== checksum)
      throw new HealthImportError2("format", at + length - 1);
    const result = {
      blockBytes: block,
      headerBytes: length,
      fileVersion: version,
      headerType: type,
      family: base[4],
      familyVersion: base[5],
      extension: base[6],
      sessionId: view.getUint32(7, true),
      timestampSeconds: view.getUint32(11, true),
      checksum: {
        algorithm: "header-sum8",
        stored: checksum,
        calculated: sum,
        matched: true
      },
      raw,
      layout: type === 0 ? version === 2 ? "normal-v2" : "normal-v3" : version === 2 ? "interval-v2" : "interval-v3",
      headerBlock: pairs,
      duplicateHeaderCodes: duplicates,
      interval: interval2
    };
    for (const [k, v] of Object.entries(o.expected))
      if (result[k] !== v)
        throw new HealthImportError2("format", at);
    return result;
  }
  let pending = size ? await header3(0) : null;
  const first = pending ? structuredClone(pending) : null;
  const tuple = (h) => JSON.stringify([
    h.fileVersion,
    h.headerType,
    h.family,
    h.familyVersion,
    h.extension
  ]);
  const baseline = first ? tuple(first) : null;
  return Object.freeze({
    get closed() {
      return closed;
    },
    metadata() {
      check();
      return structuredClone({
        kind: "philips-prs1-file",
        bytes: size,
        firstHeader: first,
        expected: o.expected,
        consistency,
        nextOffset: offset,
        verifiedChunks: index,
        done: offset === size
      });
    },
    async read() {
      check();
      if (busy) throw new LocalDeviceError("busy");
      if (offset === size) return null;
      if (index >= maxChunks) {
        closed = true;
        pending = null;
        bound = void 0;
        throw new HealthImportError2("capacity", offset);
      }
      busy = true;
      try {
        const h = pending ?? await header3(offset);
        pending = null;
        if (consistency === "first-header" && tuple(h) !== baseline)
          throw new HealthImportError2("format", offset);
        const tail = await range(
          offset + h.headerBytes,
          h.blockBytes - h.headerBytes
        ), raw = new Uint8Array(h.blockBytes);
        raw.set(h.raw);
        raw.set(tail, h.headerBytes);
        const crcBytes = h.fileVersion === 2 ? 2 : 4, end = h.blockBytes - crcBytes, body = raw.subarray(h.headerBytes, end), crc = raw.subarray(end), dv = new DataView(crc.buffer, crc.byteOffset, crc.length), stored = crcBytes === 2 ? dv.getUint16(0, true) : dv.getUint32(0, true), calculated = prs1PayloadChecksum(h.fileVersion, body);
        if (stored !== calculated)
          throw new HealthImportError2("format", offset + end);
        check();
        const chunk = {
          kind: "philips-prs1-chunk",
          index,
          offset,
          endOffset: offset + h.blockBytes,
          header: { ...h, raw: raw.subarray(0, h.headerBytes) },
          payload: body,
          integrity: {
            algorithm: h.fileVersion === 2 ? "crc16-kermit" : "crc32-mpeg2-zero-extended-bytes",
            scope: "payload-only",
            stored,
            calculated,
            matched: true,
            raw: crc
          },
          raw
        };
        offset += h.blockBytes;
        index++;
        return chunk;
      } catch (error) {
        closed = true;
        pending = null;
        bound = void 0;
        throw error instanceof HealthImportError2 || error instanceof LocalDeviceError ? error : new HealthImportError2("format", offset);
      } finally {
        busy = false;
      }
    },
    close() {
      closed = true;
      pending = null;
      bound = void 0;
    }
  });
}

// src/integrations/philips-pap/ventilator-events.ts
import { HealthImportError as HealthImportError4 } from "./binary.js";

// src/integrations/philips-pap/records.ts
import { HealthImportError as HealthImportError3 } from "./binary.js";
function* nativePrs1Intervals(chunk, recordBytes, maxRecords) {
  if (!Number.isSafeInteger(recordBytes) || recordBytes < 1)
    throw new HealthImportError3("input");
  if (chunk.payload.length % recordBytes) throw new HealthImportError3("format");
  if (chunk.payload.length / recordBytes > maxRecords)
    throw new HealthImportError3("capacity");
  for (let offset = 0, index = 0; offset < chunk.payload.length; offset += recordBytes, index++) {
    const data = chunk.payload.subarray(offset, offset + recordBytes);
    yield {
      index,
      code: null,
      headerPairIndex: null,
      payloadOffset: offset,
      length: recordBytes,
      raw: data,
      data
    };
  }
}
function normalPrs1Pairs(h) {
  if (h.fileVersion !== 3 || h.headerType !== 0 || h.duplicateHeaderCodes.length)
    throw new HealthImportError3("unsupported");
  return new Map(
    h.headerBlock.map((p, index) => [p.code, { length: p.size, index }])
  );
}
function* nativePrs1Records(chunk, widths4, minimums2, maxRecords, unknown2 = "format") {
  let offset = 0, index = 0;
  while (offset < chunk.payload.length) {
    if (index >= maxRecords) throw new HealthImportError3("capacity", offset);
    const code = chunk.payload[offset], pair = widths4.get(code);
    if (!pair) throw new HealthImportError3(unknown2, offset);
    const begin = offset + 1, end = begin + pair.length;
    if (end > chunk.payload.length)
      throw new HealthImportError3("truncated", offset);
    if (pair.length < (minimums2.get(code) ?? 0))
      throw new HealthImportError3("format", offset);
    yield {
      index,
      code,
      headerPairIndex: pair.index,
      payloadOffset: offset,
      length: pair.length,
      raw: chunk.payload.subarray(offset, end),
      data: chunk.payload.subarray(begin, end)
    };
    index++;
    offset = end;
  }
}

// src/integrations/philips-pap/event-batch.ts
function createPrs1EventBatch(profile, chunk, source) {
  const records = [], events = [], unprojected = [];
  const clockId = prs1EventClockId(chunk, source);
  return {
    add(record) {
      records.push(record);
      const onset = record.timing.onsetSeconds;
      if (onset === null) unprojected.push(record.index);
      else
        events.push(
          Object.freeze({
            clock: Object.freeze({
              kind: "device",
              value: onset,
              unit: "s",
              clockId
            }),
            code: Object.freeze({
              system: `Philips-PRS1-${profile}-record`,
              value: record.code
            }),
            channel: record.index
          })
        );
    },
    finish(sum, resolved, barriers) {
      return Object.freeze({
        kind: "philips-prs1-events",
        profile,
        records: Object.freeze(records),
        events: Object.freeze(events),
        unprojectedRecordIndices: Object.freeze(unprojected),
        timeline: Object.freeze({
          clockId,
          originRawSeconds: chunk.header.timestampSeconds,
          knownDeltaSumSeconds: sum,
          relativeOffsetsComplete: resolved,
          timingBarrierIndices: Object.freeze(barriers),
          verifiedSessionDurationSeconds: null
        })
      });
    }
  };
}
function prs1EventClockId(chunk, source) {
  return `philips-prs1-chunk-seconds:${JSON.stringify([source.targetUserId, source.connectionId, source.deviceId, chunk.index, chunk.header.sessionId, chunk.header.timestampSeconds])}`;
}
function prs1TimedBreath(digital, reportRelativeSeconds) {
  const durationMilliseconds = digital * 100, durationSeconds = durationMilliseconds / 1e3;
  return {
    value: {
      kind: "timed-breath",
      durationDigital: digital,
      durationGain: 0.1,
      durationSeconds,
      durationMilliseconds
    },
    durationSeconds,
    onsetSeconds: reportRelativeSeconds === null ? null : (reportRelativeSeconds * 1e3 - durationMilliseconds) / 1e3
  };
}

// src/integrations/philips-pap/ventilator-events.ts
var noWidths = /* @__PURE__ */ new Map();
var minimum6 = /* @__PURE__ */ new Map([
  [0, 2],
  [1, 3],
  [2, 14],
  [3, 3],
  [4, 3],
  [5, 3],
  [6, 4],
  [7, 5],
  [8, 3],
  [9, 5],
  [10, 3],
  [11, 3],
  [12, 2],
  [13, 2],
  [14, 2],
  [15, 2]
]);
var active6 = /* @__PURE__ */ new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
function ventilatorEventWidths(profile, h, maxRecords = 65535) {
  if (profile === "f3v6") return normalPrs1Pairs(h);
  if (h.fileVersion !== 2 || h.headerType !== 1)
    throw new HealthImportError4("unsupported");
  const bytes = h.blockBytes - h.headerBytes - 2, count = bytes / 16;
  if (bytes % 16 || h.interval.count !== count || h.interval.seconds !== 120 || h.interval.signals.some((s) => s.samplesPerInterval !== 1))
    throw new HealthImportError4("format");
  if (count > maxRecords) throw new HealthImportError4("capacity");
  return noWidths;
}
var u16 = (d, at = 0) => d[at] + 256 * d[at + 1];
var statistic = (digital, unit, gain) => Object.freeze({ digital, value: digital * gain, unit, gain });
function pressure(profile, digital) {
  const gain = profile === "f3v6" ? 0.125 : 0.1;
  return Object.freeze({
    digital,
    value: digital * gain,
    gain,
    unit: "cmH2O"
  });
}
function intervalStatistics(profile, d) {
  const old = profile === "f3v0", alarms = d[10];
  return Object.freeze({
    kind: "ventilator-interval-statistics",
    ipapAverage: pressure(profile, u16(d)),
    epapAverage: pressure(profile, u16(d, 2)),
    derivedPressureSupport: null,
    totalLeak: statistic(d[4], "L/min", 1),
    tidalVolume: statistic(d[5], "mL", 10),
    peakFlowCandidate: Object.freeze({
      digital: d[6],
      unit: null,
      interpretation: "unresolved"
    }),
    patientTriggeredBreaths: statistic(d[7], "%", 1),
    patientTriggeredBreathsOutsideExpectedRange: d[7] > 100,
    respiratoryRate: statistic(d[8], "breaths/min", 1),
    unknownByte9: d[9],
    minuteVentilation: statistic(d[11], "L/min", 1),
    alarms: Object.freeze({
      digital: alarms,
      apnea: old ? !!(alarms & 1) : null,
      disconnect: old ? !!(alarms & 2) : null,
      lowMinuteVentilation: old ? !!(alarms & 4) : null,
      lowPressure: !!(alarms & 8),
      unknownBits: alarms & (old ? 240 : 247)
    }),
    counts: Object.freeze({
      hypopnea: d[old ? 13 : 12],
      clearAirwayApnea: d[old ? 14 : 13],
      obstructiveApnea: d[old ? 15 : 14],
      interpretation: old ? "partly-tentative-reference" : "reference-reported"
    }),
    reservedByte12: old ? d[12] : null,
    unintentionalLeak: old ? null : statistic(d[15], "L/min", 1)
  });
}
var intervalTiming = Object.freeze({
  deltaSeconds: null,
  knownDeltaSumSeconds: null,
  reportRelativeSeconds: null,
  onsetSeconds: null,
  durationSeconds: null,
  onsetBasis: "unresolved"
});
function decodeIntervals(profile, chunk, source, max) {
  ventilatorEventWidths(profile, chunk.header, max);
  const records = [], unprojected = [], count = chunk.payload.length / 16;
  for (const native of nativePrs1Intervals(chunk, 16, max)) {
    records.push(
      Object.freeze({
        ...native,
        length: 16,
        extension: native.data.subarray(16),
        value: intervalStatistics(profile, native.data),
        timing: intervalTiming,
        interval: Object.freeze({
          index: native.index,
          nominalStartSeconds: native.index * 120,
          nominalEndSeconds: (native.index + 1) * 120,
          nominalDurationSeconds: 120,
          finalInChunk: native.index === count - 1,
          verifiedStartSeconds: null,
          verifiedEndSeconds: null,
          verifiedDurationSeconds: null
        })
      })
    );
    unprojected.push(native.index);
  }
  return Object.freeze({
    kind: "philips-prs1-events",
    profile,
    records: Object.freeze(records),
    events: Object.freeze([]),
    unprojectedRecordIndices: Object.freeze(unprojected),
    timeline: Object.freeze({
      clockId: prs1EventClockId(chunk, source),
      clock: "native-chunk-nominal-intervals",
      originRawSeconds: chunk.header.timestampSeconds,
      knownDeltaSumSeconds: null,
      nominalIntervalSeconds: 120,
      declaredIntervals: count,
      observedIntervals: count,
      nominalDurationSeconds: count * 120,
      relativeOffsetsComplete: false,
      timingBarrierIndices: Object.freeze([]),
      verifiedSessionDurationSeconds: null
    })
  });
}
var nominalInterval = Object.freeze({
  basis: "reference-nominal",
  nominalSeconds: 120,
  verifiedStartSeconds: null,
  verifiedDurationSeconds: null
});
function timedStatistics(d) {
  return Object.freeze({
    kind: "ventilator-statistics",
    unknownByte0: d[2],
    epapAverage: pressure("f3v6", d[3]),
    ipapAverage: pressure("f3v6", d[4]),
    derivedPressureSupport: null,
    totalLeak: statistic(d[5], "L/min", 1),
    respiratoryRate: statistic(d[6], "breaths/min", 1),
    patientTriggeredBreaths: statistic(d[7], "%", 1),
    patientTriggeredBreathsOutsideExpectedRange: d[7] > 100,
    minuteVentilation: statistic(d[8], "L/min", 1),
    tidalVolume: statistic(d[9], "mL", 10),
    flowCandidateDigital: d[10],
    tmvCandidateDigital: d[11],
    snoreCount: d[12],
    unintentionalLeak: statistic(d[13], "L/min", 1),
    interval: nominalInterval
  });
}
function decodeTimed(chunk, source, max) {
  const batch = createPrs1EventBatch("f3v6", chunk, source), barriers = [];
  let sum = 0, resolved = true;
  for (const native of nativePrs1Records(
    chunk,
    normalPrs1Pairs(chunk.header),
    minimum6,
    max
  )) {
    const { code, data } = native, recognized = active6.has(code), deltaSeconds = recognized ? u16(data) : null;
    if (deltaSeconds !== null) sum += deltaSeconds;
    if (!recognized) {
      resolved = false;
      barriers.push(native.index);
    }
    const reportRelativeSeconds = resolved ? sum : null, digital = data[2];
    let value2, used = 2, onset = reportRelativeSeconds, duration = null;
    let basis = onset === null ? "unresolved" : "report-time";
    if (!recognized) {
      value2 = {
        kind: "opaque",
        rawDeltaCandidate: data.length >= 2 ? u16(data) : null
      };
      used = 0;
      onset = null;
      basis = "unresolved";
    } else if (code === 1) {
      const timed = prs1TimedBreath(digital, reportRelativeSeconds);
      value2 = timed.value;
      duration = timed.durationSeconds;
      onset = timed.onsetSeconds;
      used = 3;
      basis = onset === null ? "unresolved" : "reference-end-duration";
    } else if (code === 2) {
      value2 = timedStatistics(data);
      used = 14;
    } else if (code === 3) {
      value2 = { kind: "pressure-pulse", digital, durationSeconds: null };
      used = 3;
    } else if (code === 7 || code === 9) {
      const word = u16(data, 2), lag = data[4];
      duration = word * 2;
      value2 = {
        kind: code === 7 ? "periodic-breathing" : "large-leak",
        durationWord: word,
        durationMultiplier: 2,
        durationSeconds: duration,
        lagSeconds: lag
      };
      used = 5;
      onset = reportRelativeSeconds === null ? null : sum - lag - duration;
      basis = onset === null ? "unresolved" : "reference-lag-duration";
    } else if (code === 12 || code === 13) {
      value2 = {
        kind: "alarm",
        name: code === 12 ? "apnea" : "low-minute-ventilation",
        durationSeconds: null
      };
    } else {
      const lag = code === 6 ? data[3] : digital;
      value2 = {
        kind: "flag",
        name: code === 4 ? "obstructive-apnea" : code === 5 ? "clear-airway-apnea" : code === 8 ? "rera" : "hypopnea",
        lagSeconds: lag,
        uninterpretedByte: code === 6 ? digital : null
      };
      used = code === 6 ? 4 : 3;
      onset = reportRelativeSeconds === null ? null : sum - lag;
      basis = onset === null ? "unresolved" : "reference-lag";
    }
    batch.add(
      Object.freeze({
        ...native,
        headerPairIndex: native.headerPairIndex,
        extension: data.subarray(used),
        value: Object.freeze(value2),
        timing: Object.freeze({
          deltaSeconds,
          knownDeltaSumSeconds: sum,
          reportRelativeSeconds,
          onsetSeconds: onset,
          durationSeconds: duration,
          onsetBasis: basis
        })
      })
    );
  }
  return batch.finish(sum, resolved, barriers);
}
function decodeVentilatorEvents(profile, chunk, source, max) {
  return profile === "f3v6" ? decodeTimed(chunk, source, max) : decodeIntervals(profile, chunk, source, max);
}

// src/integrations/philips-pap/event-profiles.ts
var philipsEventProfiles = Object.freeze({
  f0v2: Object.freeze({
    headerType: 0,
    family: 0,
    fileVersion: 2,
    familyVersion: 2,
    framing: "fixed",
    durationMultiplier: 1
  }),
  f0v4: Object.freeze({
    headerType: 0,
    family: 0,
    fileVersion: 2,
    familyVersion: 4,
    framing: "fixed",
    durationMultiplier: 2
  }),
  f0v6: Object.freeze({
    headerType: 0,
    family: 0,
    fileVersion: 3,
    familyVersion: 6,
    framing: "header-map",
    durationMultiplier: 2
  }),
  f5v0: Object.freeze({
    headerType: 0,
    family: 5,
    fileVersion: 2,
    familyVersion: 0,
    framing: "fixed",
    pressureGain: 0.1,
    durationMultiplier: 2
  }),
  f5v1: Object.freeze({
    headerType: 0,
    family: 5,
    fileVersion: 2,
    familyVersion: 1,
    framing: "fixed",
    pressureGain: 0.1,
    durationMultiplier: 2
  }),
  f5v2: Object.freeze({
    headerType: 0,
    family: 5,
    fileVersion: 2,
    familyVersion: 2,
    framing: "fixed",
    pressureGain: 0.125,
    durationMultiplier: 2
  }),
  f5v3: Object.freeze({
    headerType: 0,
    family: 5,
    fileVersion: 3,
    familyVersion: 3,
    framing: "header-map",
    pressureGain: 0.125,
    durationMultiplier: 2
  }),
  f3v0: Object.freeze({
    headerType: 1,
    family: 3,
    fileVersion: 2,
    familyVersion: 0,
    framing: "interval",
    pressureGain: 0.1
  }),
  f3v3: Object.freeze({
    headerType: 1,
    family: 3,
    fileVersion: 2,
    familyVersion: 3,
    framing: "interval",
    pressureGain: 0.1
  }),
  f3v6: Object.freeze({
    headerType: 0,
    family: 3,
    fileVersion: 3,
    familyVersion: 6,
    framing: "header-map",
    pressureGain: 0.125,
    durationMultiplier: 2
  })
});

// src/integrations/philips-pap/fixed-settings.ts
import { HealthImportError as HealthImportError5 } from "./binary.js";
var pressure2 = (digital) => Object.freeze({ digital, value: digital * 0.1, gain: 0.1, unit: "cmH2O" });
var modes23 = /* @__PURE__ */ new Map([
  [0, "cpap"],
  [1, "bilevel"],
  [2, "auto-cpap"],
  [3, "auto-bilevel"]
]);
var modes45 = /* @__PURE__ */ new Map([
  [0, "cpap"],
  [32, "bilevel"],
  [64, "auto-cpap"],
  [96, "auto-bilevel"],
  [128, "auto-trial"],
  [160, "cpap-check"]
]);
function fixedHumidifier50(raw) {
  const digital = raw[0], present = !!(digital & 128), humidityLevel = digital & 7;
  return Object.freeze({
    layout: "series50",
    raw,
    present,
    mode: "fixed",
    humidityLevel,
    activeHumidityLevel: present ? humidityLevel : null,
    unknownBits: digital & 120,
    outsideExpectedRange: humidityLevel > 5
  });
}
function fixedHumidifier60(raw) {
  const a = raw[0], b = raw[1], humidityLevel = a & 7, tubeHumidityLevelCandidate = a >>> 4 & 7, tubeTemperatureLevel = (a >>> 7) + (b & 3) * 2;
  const classicBit = !!(b & 64), adaptiveBit = !!(b & 4), heatedTubeBit = !!(b & 8), noDataBit = !!(b & 16);
  const modeConflict = heatedTubeBit && adaptiveBit || adaptiveBit && classicBit;
  const mode3 = noDataBit || modeConflict ? null : heatedTubeBit ? "heated-tube" : adaptiveBit ? "adaptive" : classicBit ? "fixed" : null;
  return Object.freeze({
    layout: "series60",
    raw,
    humidityLevel,
    tubeHumidityLevelCandidate,
    tubeTemperatureLevel,
    classicBit,
    adaptiveBit,
    heatedTubeBit,
    noDataBit,
    unknownBit20: !!(b & 32),
    reservedBits: Object.freeze([a & 8, b & 128]),
    mode: mode3,
    present: noDataBit ? null : true,
    activeHumidityLevel: mode3 === "heated-tube" ? tubeHumidityLevelCandidate : mode3 ? humidityLevel : null,
    modeConflict,
    outsideExpectedRange: humidityLevel > 5 || tubeHumidityLevelCandidate > 5 || tubeTemperatureLevel > 5
  });
}
function flex(digital, therapy, fv) {
  const enabled = !!(digital & 128), locked = !!(digital & 64), plainFlexBit = !!(digital & 32), riseTimeBit = !!(digital & 16), plusBit = !!(digital & 8);
  let mode3 = enabled ? null : "none";
  if (enabled) {
    if (riseTimeBit && !plusBit && !plainFlexBit && (therapy === "bilevel" || therapy === "auto-bilevel"))
      mode3 = "rise-time";
    else if (!riseTimeBit && plusBit && !plainFlexBit) {
      if (therapy === "cpap" || therapy === "cpap-check") mode3 = "c-flex-plus";
      if (therapy === "auto-cpap" || therapy === "auto-trial") mode3 = "a-flex";
    } else if (!riseTimeBit && !plusBit && plainFlexBit && fv === 5 && therapy === "auto-cpap")
      mode3 = "flex";
    else if (!riseTimeBit && !plusBit && !plainFlexBit) {
      if (therapy === "bilevel" || therapy === "auto-bilevel") mode3 = "bi-flex";
      if (therapy === "cpap" || therapy === "cpap-check" || therapy === "auto-cpap" || therapy === "auto-trial")
        mode3 = "c-flex";
    }
  }
  return Object.freeze({
    digital,
    enabled,
    locked,
    plainFlexBit,
    riseTimeBit,
    plusBit,
    level: digital & 3,
    reservedBits: digital & 4,
    mode: mode3
  });
}
var fields23 = Object.freeze([1, 2, 3, 4, 5, 6, 7, 8, 9, 11]);
var fields4 = Object.freeze([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 16]);
var fields5 = Object.freeze([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
var unknown23Short = Object.freeze([0, 10, 12]);
var unknown23Long = Object.freeze([0, 10, 12, 13, 14]);
var unknown4 = Object.freeze([0, 13, 15, 17, 18, 19, 20, 21, 22, 23]);
var unknown5 = Object.freeze([0, 12, 13, 14]);
function fixedReportSettings(fv, raw, budget) {
  if (raw.length < 13) throw new HealthImportError5("truncated");
  const older = fv <= 3, extended = fv === 4;
  if (extended && raw.length < 18) throw new HealthImportError5("truncated");
  const fieldOffsets = older ? fields23 : extended ? fields4 : fields5;
  if (budget.remaining < fieldOffsets.length)
    throw new HealthImportError5("capacity");
  budget.remaining -= fieldOffsets.length;
  const mode3 = (older ? modes23 : modes45).get(raw[1]) ?? null, minimum5 = raw[2], maximum = raw[3], supportMinimum = older ? null : raw[4], supportMaximum = older ? raw[4] : raw[5];
  let value2 = { kind: "unresolved" };
  if (mode3 === "cpap") value2 = { kind: mode3, pressure: pressure2(minimum5) };
  if (mode3 === "auto-cpap" || mode3 === "auto-trial")
    value2 = {
      kind: mode3,
      minimum: pressure2(minimum5),
      maximum: pressure2(maximum)
    };
  if (mode3 === "bilevel")
    value2 = {
      kind: mode3,
      epap: pressure2(minimum5),
      ipap: pressure2(maximum),
      support: pressure2(maximum - minimum5)
    };
  if (mode3 === "auto-bilevel")
    value2 = {
      kind: mode3,
      epapMinimum: pressure2(minimum5),
      ipapMaximum: pressure2(maximum),
      supportMinimum: supportMinimum === null ? null : pressure2(supportMinimum),
      supportMaximum: pressure2(supportMaximum),
      inferredEpapMaximum: null,
      inferredIpapMinimum: null
    };
  if (mode3 === "cpap-check")
    value2 = {
      kind: mode3,
      minimumSlot: pressure2(raw[4]),
      maximumSlot: pressure2(raw[5]),
      selectedPressure: null
    };
  const menuAvailable = older || extended, resist = older ? raw[9] : extended ? raw[12] : null, control = older ? raw[11] : extended ? raw[14] : null;
  const menu = menuAvailable ? Object.freeze({
    resistanceByte: resist,
    resistanceLevel: older ? resist & 7 : resist >>> 3 & 7,
    resistanceLocked: !!(resist & (older ? 128 : 64)),
    resistanceStatusBit: older ? !!(resist & 64) : null,
    hose15Bit: !!(resist & (older ? 8 : 1)),
    hoseDiameterMillimeters: older ? null : resist & 1 ? 15 : 22,
    tubingLocked: older ? null : !!(resist & 2),
    unknownResistanceBits: resist & (older ? 48 : 132),
    controlByte: control,
    autoOn: !!(control & 64),
    autoOff: !!(control & 16),
    maskAlert: !!(control & 4),
    optionalScreens: !!(control & 2),
    unknownControlBits: control & 169
  }) : null;
  const minutes = raw[older ? 5 : 7], autoTrialDurationRaw = extended ? raw[16] : null;
  return Object.freeze({
    layout: "fixed",
    encoding: older ? "f0v23" : "f0v45",
    raw,
    fieldOffsets: Object.freeze(fieldOffsets),
    uninterpretedOffsets: older ? raw.length === 13 ? unknown23Short : unknown23Long : extended ? unknown4 : unknown5,
    mode: Object.freeze({ digital: raw[1], mode: mode3 }),
    pressureBytes: Object.freeze({
      minimum: minimum5,
      maximum,
      supportMinimum,
      supportMaximum
    }),
    pressure: Object.freeze(value2),
    ramp: Object.freeze({
      minutes,
      pressure: pressure2(raw[older ? 6 : 8]),
      enabled: minutes > 0
    }),
    flex: flex(raw[older ? 7 : 9], mode3, fv),
    humidifier: older ? fixedHumidifier50(raw.subarray(8, 9)) : fixedHumidifier60(raw.subarray(10, 12)),
    optionsByte: older ? null : raw[6],
    menu,
    autoTrialDurationRaw,
    autoTrialDurationDays: mode3 === "auto-trial" ? autoTrialDurationRaw : null
  });
}

// src/integrations/philips-pap/asv-events.ts
var fixed = (pairs) => new Map(pairs.map(([code, length]) => [code, { length, index: null }]));
var widths0 = fixed([
  [0, 3],
  [2, 3],
  [4, 3],
  [5, 3],
  [6, 3],
  [7, 3],
  [8, 4],
  [9, 3],
  [10, 2],
  [11, 5],
  [12, 5],
  [13, 12]
]);
var widths1 = fixed([
  [2, 3],
  [3, 3],
  [4, 3],
  [5, 3],
  [6, 3],
  [7, 3],
  [8, 4],
  [9, 3],
  [10, 2],
  [11, 5],
  [12, 5],
  [13, 13]
]);
var widths2 = fixed([
  [2, 3],
  [3, 3],
  [4, 3],
  [5, 3],
  [6, 3],
  [7, 3],
  [8, 3],
  [10, 3],
  [11, 2],
  [12, 5],
  [14, 13]
]);
var minimum3 = /* @__PURE__ */ new Map([
  [0, 2],
  [1, 3],
  [2, 3],
  [3, 13],
  [4, 3],
  [5, 3],
  [6, 3],
  [7, 4],
  [8, 3],
  [9, 2],
  [10, 5],
  [11, 5],
  [12, 3],
  [13, 3],
  [14, 3],
  [15, 3]
]);
var active3 = /* @__PURE__ */ new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 14, 15]);
var noMinimums = /* @__PURE__ */ new Map();
function asvEventWidths(profile, h) {
  return profile === "f5v3" ? normalPrs1Pairs(h) : profile === "f5v0" ? widths0 : profile === "f5v1" ? widths1 : widths2;
}
var u162 = (d, at = 0) => d[at] + 256 * d[at + 1];
function pressure3(profile, digital) {
  const gain = philipsEventProfiles[profile].pressureGain;
  return Object.freeze({ digital, value: digital * gain, gain, unit: "cmH2O" });
}
var statistic2 = (digital, unit, gain) => Object.freeze({ digital, value: digital * gain, unit, gain });
var interval = Object.freeze({
  basis: "reference-nominal",
  nominalSeconds: 120,
  verifiedStartSeconds: null,
  verifiedDurationSeconds: null
});
function statistics(profile, d) {
  return Object.freeze({
    kind: "asv-statistics",
    ipapAverage: pressure3(profile, d[2]),
    ipapLow: pressure3(profile, d[3]),
    ipapHigh: pressure3(profile, d[4]),
    totalLeak: statistic2(d[5], "L/min", 1),
    respiratoryRate: statistic2(d[6], "breaths/min", 1),
    patientTriggeredBreaths: statistic2(d[7], "%", 1),
    patientTriggeredBreathsOutsideExpectedRange: d[7] > 100,
    minuteVentilation: statistic2(d[8], "L/min", 1),
    tidalVolume: statistic2(d[9], "mL", 10),
    snoreCount: d[10],
    epapAverage: pressure3(profile, d[11]),
    unintentionalLeak: profile === "f5v0" ? null : statistic2(d[12], "L/min", 1),
    interval
  });
}
function decodeAsvEvents(profile, chunk, source, max) {
  const mapped = profile === "f5v3", v22 = profile === "f5v2", batch = createPrs1EventBatch(
    profile,
    chunk,
    source
  ), barriers = [];
  let sum = 0, resolved = true;
  for (const native of nativePrs1Records(
    chunk,
    asvEventWidths(profile, chunk.header),
    mapped ? minimum3 : noMinimums,
    max,
    mapped ? "format" : "unsupported"
  )) {
    const { code, data } = native, recognized = !mapped || active3.has(code), deltaSeconds = recognized ? u162(data) : null;
    if (deltaSeconds !== null) sum += deltaSeconds;
    if (!recognized) {
      resolved = false;
      barriers.push(native.index);
    }
    const reportRelativeSeconds = resolved ? sum : null, digital = data[2];
    let value2, used = 2, onset = reportRelativeSeconds, duration = null;
    let basis = onset === null ? "unresolved" : "report-time";
    const pressureCode = mapped ? 1 : 2, timedCode = mapped ? 2 : 4, pulseCode = mapped ? 4 : 3, snoreCode = mapped ? 9 : v22 ? 11 : 10, pbCode = mapped ? 10 : v22 ? 12 : 11, leakCode = mapped ? 11 : 12, statsCode = mapped ? 3 : v22 ? 14 : 13;
    if (!recognized) {
      value2 = {
        kind: "opaque",
        rawDeltaCandidate: data.length >= 2 ? u162(data) : null
      };
      used = 0;
      onset = null;
      basis = "unresolved";
    } else if (code === pressureCode) {
      value2 = { kind: "epap-adjustment", pressure: pressure3(profile, digital) };
      used = 3;
    } else if (code === timedCode) {
      const timed = prs1TimedBreath(digital, reportRelativeSeconds);
      duration = timed.durationSeconds;
      value2 = timed.value;
      onset = timed.onsetSeconds;
      used = 3;
      basis = onset === null ? "unresolved" : "reference-end-duration";
    } else if (code === statsCode) {
      value2 = statistics(profile, data);
      used = profile === "f5v0" ? 12 : 13;
    } else if (profile === "f5v0" && code === 0) {
      value2 = {
        kind: "legacy-humidifier",
        digital,
        humidifier: fixedHumidifier50(data.subarray(2, 3))
      };
      used = 3;
    } else if (code === pulseCode) {
      value2 = { kind: "pressure-pulse", digital, durationSeconds: null };
      used = 3;
    } else if (code === pbCode || !v22 && code === leakCode) {
      const durationWord = u162(data, 2), lagSeconds = data[4];
      duration = durationWord * 2;
      value2 = {
        kind: code === pbCode ? "periodic-breathing" : "large-leak",
        durationWord,
        durationMultiplier: 2,
        durationSeconds: duration,
        lagSeconds
      };
      used = 5;
      onset = reportRelativeSeconds === null ? null : sum - lagSeconds - duration;
      basis = onset === null ? "unresolved" : "reference-lag-duration";
    } else if (mapped && code === 15) {
      value2 = {
        kind: "pressure-adjustment-candidate",
        digital,
        interpretation: "unresolved"
      };
      used = 3;
      onset = null;
      basis = "unresolved";
    } else {
      const twoBytes = code === (mapped ? 7 : 8) && !v22, lagSeconds = code === snoreCode ? 0 : twoBytes ? data[3] : digital;
      const name = code === 5 ? "obstructive-apnea" : code === 6 ? "clear-airway-apnea" : code === snoreCode ? "vibratory-snore" : code === (mapped ? 8 : v22 ? 10 : 9) ? "flow-limitation" : "hypopnea";
      value2 = {
        kind: "flag",
        name,
        lagSeconds,
        uninterpretedByte: twoBytes ? digital : null
      };
      used = code === snoreCode ? 2 : twoBytes ? 4 : 3;
      onset = reportRelativeSeconds === null ? null : sum - lagSeconds;
      basis = onset === null ? "unresolved" : code === snoreCode ? "report-time" : "reference-lag";
    }
    batch.add(
      Object.freeze({
        ...native,
        extension: data.subarray(used),
        value: Object.freeze(value2),
        timing: Object.freeze({
          deltaSeconds,
          knownDeltaSumSeconds: sum,
          reportRelativeSeconds,
          onsetSeconds: onset,
          durationSeconds: duration,
          onsetBasis: basis
        })
      })
    );
  }
  return batch.finish(sum, resolved, barriers);
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/philips-pap/events.ts
import { HealthImportError as HealthImportError8, importInteger as importInteger4 } from "./binary.js";

// src/api/pull.ts
var bounded = (n, min, max) => {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new RangeError("Invalid pull source limits");
  return n;
};
function pullDevice(options) {
  options = { ...options };
  const firstWait = bounded(options.emptyPollMs ?? 10, 1, 1e3), maxWait = bounded(options.maxEmptyPollMs ?? 250, firstWait, 5e3), maxSkip = bounded(options.maxSkippedReadings ?? 64, 1, 4096);
  if (typeof options.connect !== "function" || options.validate !== void 0 && typeof options.validate !== "function" || options.isDone !== void 0 && typeof options.isDone !== "function")
    throw new TypeError("Invalid pull source");
  const routes = /* @__PURE__ */ new Map();
  for (const [key, value2] of Object.entries(options.routes ?? {})) {
    if (!Object.hasOwn(healthGetters, key) || !value2 || typeof value2.read !== "function" || typeof value2.select !== "function" || value2.raw !== void 0 && typeof value2.raw !== "function" || value2.readerKey !== void 0 && (typeof value2.readerKey !== "string" || !value2.readerKey.length || value2.readerKey.length > 256 || value2.readerKey.includes("\0")))
      throw new TypeError("Invalid pull route");
    routes.set(key, Object.freeze({ ...value2 }));
  }
  if (!routes.size) throw new TypeError("At least one pull route required");
  let current;
  function close(s, error = new LocalDeviceError("closed")) {
    if (s.closing) return s.closing;
    s.closed = true;
    s.error ??= error;
    s.closePending = true;
    s.closing = Promise.resolve().then(async () => {
      if (s.connection) s.lastClose = await s.connection.close();
    }).finally(() => {
      s.closePending = false;
    });
    s.life.abort();
    return s.closing;
  }
  const fail = (s, error) => {
    void close(
      s,
      error instanceof LocalDeviceError ? error : new LocalDeviceError("source-error")
    ).catch(() => {
    });
  };
  const check = (s) => {
    if (s.closed || s.connection?.closed)
      throw s.error ?? new LocalDeviceError("closed");
  };
  function wait(s, ms) {
    return new Promise((resolve, reject) => {
      const abort = () => {
        clearTimeout(timer);
        s.life.signal.removeEventListener("abort", abort);
        reject(s.error ?? new LocalDeviceError("aborted"));
      };
      const timer = setTimeout(() => {
        s.life.signal.removeEventListener("abort", abort);
        resolve();
      }, ms);
      s.life.signal.addEventListener("abort", abort, { once: true });
      if (s.life.signal.aborted) abort();
    });
  }
  async function* consume(metric, _request, context) {
    const s = current, route = routes.get(metric);
    if (!s || s.connection !== context.session || !route)
      throw new LocalDeviceError("closed");
    check(s);
    const readerKey = route.readerKey ?? "";
    if (s.readers.has(readerKey)) throw new LocalDeviceError("busy");
    if (context.signal.aborted) throw new LocalDeviceError("aborted");
    s.readers.add(readerKey);
    const abort = () => fail(s, new LocalDeviceError("aborted"));
    context.signal.addEventListener("abort", abort, { once: true });
    try {
      let pause = firstWait, skipped = 0;
      for (; ; ) {
        check(s);
        s.pulls++;
        const raw = await route.read(s.connection);
        check(s);
        if (raw === null) {
          s.emptyPulls++;
          await wait(s, pause);
          pause = Math.min(pause * 2, maxWait);
          continue;
        }
        pause = firstWait;
        const end = options.isDone?.(raw);
        if (end !== void 0 && typeof end !== "boolean") {
          void Promise.resolve(end).catch(() => {
          });
          throw new LocalDeviceError("invalid-output");
        }
        const done = end === true;
        const data = route.select(raw, s.connection);
        if (data && typeof data.then === "function")
          throw new LocalDeviceError("invalid-output");
        if (data === void 0) {
          s.ignored++;
          if (done) return;
          if (++skipped > maxSkip) throw new LocalDeviceError("capacity");
          continue;
        }
        skipped = 0;
        s.delivered++;
        yield healthReading(data, route.raw ? route.raw(raw) : raw);
        if (done) return;
      }
    } catch (error) {
      fail(s, error);
      throw error;
    } finally {
      context.signal.removeEventListener("abort", abort);
      s.readers.delete(readerKey);
    }
  }
  const streams = {}, readers = {};
  for (const metric of routes.keys()) {
    streams[metric] = (request, context) => consume(metric, request, context);
    readers[healthGetters[metric]] = async (request, context) => {
      const iterator = consume(metric, request, context);
      try {
        const first = await iterator.next();
        if (first.done) throw new LocalDeviceError("closed");
        return first.value;
      } finally {
        await iterator.return(void 0);
      }
    };
  }
  const api = Object.freeze({
    connection() {
      if (!current?.connection) throw new LocalDeviceError("closed");
      check(current);
      return current.connection;
    },
    stats: () => Object.freeze({
      pulls: current?.pulls ?? 0,
      emptyPulls: current?.emptyPulls ?? 0,
      ignored: current?.ignored ?? 0,
      delivered: current?.delivered ?? 0
    }),
    get lastCloseResult() {
      return current?.lastClose;
    }
  });
  return Object.freeze({
    id: options.id,
    transport: options.transport,
    ...readers,
    streams: Object.freeze(streams),
    api,
    async setup(input, context) {
      if (current && (current.opening || current.closePending || !current.closed))
        throw new LocalDeviceError("busy");
      const s = {
        closed: false,
        readers: /* @__PURE__ */ new Set(),
        opening: true,
        closePending: false,
        life: new AbortController(),
        pulls: 0,
        emptyPulls: 0,
        ignored: 0,
        delivered: 0
      };
      current = s;
      const abort = () => fail(s, new LocalDeviceError("aborted"));
      context.signal.addEventListener("abort", abort, { once: true });
      try {
        if (context.signal.aborted) throw new LocalDeviceError("aborted");
        const result = options.connect(input, s.life.signal);
        s.connection = result && typeof result.then === "function" ? await result : result;
        if (s.closed || context.signal.aborted) {
          s.lastClose = await s.connection.close();
          throw s.error ?? new LocalDeviceError("aborted");
        }
        s.life.signal.addEventListener(
          "abort",
          () => {
            void close(s).catch(() => {
            });
          },
          { once: true }
        );
        await s.connection.ready;
        check(s);
        await options.validate?.(s.connection, input);
        check(s);
        return healthReady(s.connection);
      } catch (error) {
        if (!s.connection && error && typeof error === "object") {
          const receipt = Object.getOwnPropertyDescriptor(error, "closeResult");
          if (receipt && "value" in receipt) s.lastClose = receipt.value;
        }
        await close(s).catch(() => {
        });
        throw error;
      } finally {
        s.opening = false;
        context.signal.removeEventListener("abort", abort);
      }
    },
    async disconnect(context) {
      if (current?.connection === context.session) await close(current);
    }
  });
}

// src/files/owned-input.ts
import {
  HealthImportError as HealthImportError6,
  importInteger as importInteger3,
  checkImportAbort as checkImportAbort2
} from "./binary.js";

// src/api/owned-input.ts
function createOwnedInputSession(input, configuration, signal, errors) {
  const bound = (n, d, max) => {
    const value2 = n === void 0 ? d : n;
    if (!Number.isSafeInteger(value2) || value2 < 1 || value2 > max)
      throw errors.create("input");
    return value2;
  };
  if (signal.aborted) throw errors.create("aborted");
  const options = { ...configuration }, timeout = bound(options.timeoutMs, 5e3, 3e5), closeTimeout = bound(options.closeTimeoutMs, 2e3, 3e4), life = new AbortController();
  if (typeof options.open !== "function" || typeof options.initialize !== "function")
    throw errors.create("input");
  let cleanupConfirmed = false, upstreamUnconfirmed = false, closed = false, busy = false, owned, state, initialized = false, pending, closing, releasing;
  const release = () => releasing ??= Promise.resolve().then(async () => {
    try {
      const receipt = await owned?.close?.();
      if (receipt && typeof receipt === "object" && "forced" in receipt && receipt.forced !== false)
        throw errors.create("source-error");
    } finally {
      owned = void 0;
    }
  });
  const run = async (operation) => {
    if (closed) throw errors.create("closed");
    if (busy) throw errors.create("busy");
    busy = true;
    const until = performance.now() + timeout;
    let failure, timer, abort = () => {
    };
    const stopped = new Promise((_, reject) => {
      abort = () => {
        failure ??= errors.create("aborted");
        reject(failure);
      };
      life.signal.addEventListener("abort", abort, { once: true });
      timer = setTimeout(() => {
        failure ??= errors.create("deadline");
        closed = true;
        life.abort();
        reject(failure);
      }, timeout);
    });
    const work = (async () => {
      try {
        const value2 = await operation();
        if (performance.now() >= until) throw errors.create("deadline");
        if (life.signal.aborted) throw failure ?? errors.create("aborted");
        return value2;
      } catch (e) {
        if (e && typeof e === "object") {
          const receipt = Object.getOwnPropertyDescriptor(e, "closeResult");
          if (receipt && "value" in receipt && receipt.value && typeof receipt.value === "object") {
            const forced = Object.getOwnPropertyDescriptor(
              receipt.value,
              "forced"
            );
            if (forced && "value" in forced && forced.value === true)
              upstreamUnconfirmed = true;
          }
        }
        throw errors.sanitize(e);
      } finally {
        if (closed && owned) await release();
      }
    })();
    pending = work;
    try {
      return await Promise.race([work, stopped]);
    } catch (e) {
      closed = true;
      life.abort();
      void work.catch(() => {
      });
      throw errors.sanitize(e);
    } finally {
      clearTimeout(timer);
      life.signal.removeEventListener("abort", abort);
      void work.then(
        () => {
          busy = false;
          if (pending === work) pending = void 0;
        },
        () => {
          busy = false;
          if (pending === work) pending = void 0;
        }
      );
    }
  };
  const close = () => {
    if (closing) return closing;
    closed = true;
    life.abort();
    signal.removeEventListener("abort", abortOuter);
    const cleanup = (async () => {
      await Promise.resolve();
      const work = pending;
      await work?.catch(() => {
      });
      try {
        if (initialized) await options.finalize?.(state);
      } finally {
        try {
          await release();
        } finally {
          state = void 0;
          initialized = false;
        }
      }
    })();
    return closing = new Promise((resolve) => {
      const timer = setTimeout(() => resolve({ forced: true }), closeTimeout);
      cleanup.then(
        () => {
          clearTimeout(timer);
          cleanupConfirmed = !upstreamUnconfirmed;
          resolve({ forced: upstreamUnconfirmed });
        },
        () => {
          clearTimeout(timer);
          resolve({ forced: true });
        }
      );
    });
  };
  const abortOuter = () => {
    void close();
  };
  signal.addEventListener("abort", abortOuter, { once: true });
  const ready = run(async () => {
    owned = await options.open(input, life.signal);
    if (!owned || !("input" in owned) || owned.close !== void 0 && typeof owned.close !== "function")
      throw errors.create("input");
    if (life.signal.aborted) {
      await release();
      throw errors.create("aborted");
    }
    state = await options.initialize(owned.input, life.signal);
    initialized = true;
  });
  if (signal.aborted) abortOuter();
  return Object.freeze({
    ready,
    get cleanupConfirmed() {
      return cleanupConfirmed;
    },
    get closed() {
      return closed;
    },
    state: () => {
      if (closed || !initialized) throw errors.create("closed");
      return state;
    },
    run: (operation) => run(async () => operation(state, life.signal)),
    close
  });
}

// src/files/owned-input.ts
function createOwnedFileSession(input, configuration, signal) {
  checkImportAbort2(signal);
  return createOwnedInputSession(
    input,
    {
      ...configuration,
      timeoutMs: importInteger3(configuration.timeoutMs ?? 5e3, 1, 3e5),
      closeTimeoutMs: importInteger3(
        configuration.closeTimeoutMs ?? 2e3,
        1,
        3e4
      )
    },
    signal,
    {
      create: (code) => code === "closed" || code === "busy" || code === "source-error" ? new LocalDeviceError(code) : new HealthImportError6(code),
      sanitize: (error) => error instanceof HealthImportError6 || error instanceof LocalDeviceError ? error : new LocalDeviceError("source-error")
    }
  );
}

// src/integrations/philips-pap/connection.ts
import { HealthImportError as HealthImportError7 } from "./binary.js";
function ownedPrs1Connection(input, inputOptions, signal, project, validate) {
  const options = {
    ...inputOptions,
    expected: prs1Selector(inputOptions.expected),
    source: createSource(inputOptions.source)
  };
  if (options.source.transport !== "file" || typeof options.open !== "function")
    throw new HealthImportError7("input");
  const session = createOwnedFileSession(
    input,
    {
      open: options.open,
      timeoutMs: options.timeoutMs,
      closeTimeoutMs: options.closeTimeoutMs,
      initialize: async (bytes, life) => {
        const file = await openPhilipsPrs1(bytes, { ...options, signal: life });
        try {
          validate?.(file.metadata());
        } catch (error) {
          file.close();
          throw error;
        }
        return { file, exhausted: false };
      },
      finalize: async (s) => s.file.close()
    },
    signal
  );
  return Object.freeze({
    ready: session.ready,
    get closed() {
      return session.closed;
    },
    metadata: () => session.state().file.metadata(),
    read: () => session.run(async (s) => {
      if (s.exhausted) throw new LocalDeviceError("closed");
      const chunk = await s.file.read(), done = s.file.metadata().done;
      if (done) s.exhausted = true;
      return project({ source: options.source, chunk, done });
    }),
    close: session.close
  });
}

// src/integrations/philips-pap/events.ts
var pressure4 = (digital) => Object.freeze({ digital, value: digital * 0.1, gain: 0.1, unit: "cmH2O" });
var u163 = (data, at = 0) => data[at] + 256 * data[at + 1];
var minimumV6 = /* @__PURE__ */ new Map([
  [0, 2],
  [1, 3],
  [2, 4],
  [3, 3],
  [4, 3],
  [5, 3],
  [6, 3],
  [7, 3],
  [8, 3],
  [9, 2],
  [10, 3],
  [11, 4],
  [12, 3],
  [13, 2],
  [14, 5],
  [15, 5],
  [16, 5],
  [17, 5],
  [18, 4],
  [19, 3],
  [20, 3],
  [21, 3]
]);
var knownV6 = /* @__PURE__ */ new Set([
  1,
  2,
  3,
  4,
  5,
  6,
  7,
  10,
  11,
  12,
  13,
  14,
  15,
  16,
  17,
  18,
  20,
  21
]);
var knownV2 = /* @__PURE__ */ new Set([
  0,
  1,
  2,
  3,
  4,
  5,
  6,
  7,
  10,
  11,
  12,
  13,
  14,
  15,
  16,
  17,
  18
]);
var knownV4 = /* @__PURE__ */ new Set([
  1,
  2,
  3,
  4,
  5,
  6,
  7,
  10,
  11,
  12,
  13,
  14,
  15,
  16,
  17,
  18
]);
var flagNames = Object.freeze({
  5: "rera",
  6: "obstructive-apnea",
  7: "clear-airway-apnea",
  10: "hypopnea",
  11: "hypopnea",
  12: "flow-limitation",
  13: "vibratory-snore",
  20: "hypopnea",
  21: "hypopnea"
});
var noMinimums2 = /* @__PURE__ */ new Map();
function fixedWidths(profile) {
  const overrides = profile === "f0v2" ? /* @__PURE__ */ new Map([
    [1, 2],
    [3, 4],
    [11, 4],
    [13, 2],
    [14, 5],
    [15, 5],
    [16, 5],
    [17, 4],
    [18, 4]
  ]) : /* @__PURE__ */ new Map([
    [2, 4],
    [3, 3],
    [11, 4],
    [13, 2],
    [14, 5],
    [15, 5],
    [16, 5],
    [17, 5],
    [18, 4]
  ]);
  const known4 = profile === "f0v2" ? knownV2 : knownV4;
  return new Map(
    [...known4].map((code) => [
      code,
      { length: overrides.get(code) ?? 3, index: null }
    ])
  );
}
var fixedV2 = fixedWidths("f0v2");
var fixedV4 = fixedWidths("f0v4");
function optionsFor(profile, input) {
  if (!Object.hasOwn(philipsEventProfiles, profile))
    throw new HealthImportError8("input");
  importInteger4(input.maxRecords ?? 16384, 1, 65535);
  const spec = philipsEventProfiles[profile], expected = prs1Selector(input.expected), required = {
    fileVersion: spec.fileVersion,
    headerType: spec.headerType,
    family: spec.family,
    familyVersion: spec.familyVersion,
    extension: 2
  };
  for (const [key, value2] of Object.entries(required))
    if (Object.hasOwn(expected, key) && expected[key] !== value2)
      throw new HealthImportError8("input");
  const options = {
    ...input,
    source: createSource(input.source),
    expected: { ...expected, ...required }
  };
  if (options.source.transport !== "file" || typeof options.open !== "function")
    throw new HealthImportError8("input");
  return options;
}
function header(profile, h, max = 65535) {
  const spec = philipsEventProfiles[profile];
  if (h.fileVersion !== spec.fileVersion || h.headerType !== spec.headerType || h.family !== spec.family || h.familyVersion !== spec.familyVersion || h.extension !== 2)
    throw new HealthImportError8("unsupported");
  if (spec.family === 3)
    return ventilatorEventWidths(
      profile,
      h,
      max
    );
  if (spec.family === 5)
    return asvEventWidths(profile, h);
  return profile === "f0v6" ? normalPrs1Pairs(h) : profile === "f0v2" ? fixedV2 : fixedV4;
}
function decodeF0(profile, chunk, source, max) {
  const widths4 = header(profile, chunk.header), spec = philipsEventProfiles[profile], known4 = profile === "f0v6" ? knownV6 : profile === "f0v2" ? knownV2 : knownV4;
  const batch = createPrs1EventBatch(
    profile,
    chunk,
    source
  ), barriers = [];
  let sum = 0, resolved = true, bilevelObserved = false;
  for (const native of nativePrs1Records(
    chunk,
    widths4,
    profile === "f0v6" ? minimumV6 : noMinimums2,
    max,
    profile === "f0v6" ? "format" : "unsupported"
  )) {
    const { code, data } = native;
    const recognized = known4.has(code), adjustment = profile === "f0v2" && code === 1, untimed = code === 18 || adjustment;
    const deltaSeconds = recognized && !untimed ? u163(data) : null;
    if (deltaSeconds !== null) sum += deltaSeconds;
    if (!recognized || adjustment) {
      resolved = false;
      barriers.push(native.index);
      bilevelObserved = false;
    }
    const reportRelativeSeconds = resolved ? sum : null;
    const start = untimed ? 0 : 2, digital = data[start];
    let used = start, value2, onset = reportRelativeSeconds, duration = null;
    let basis = onset === null ? "unresolved" : "report-time";
    const pressureCode = profile === "f0v2" ? 2 : 1, bilevelCode = profile === "f0v2" ? 3 : 2;
    if (adjustment) {
      const word = u163(data);
      value2 = {
        kind: "clock-adjustment-candidate",
        word,
        candidateSignedSeconds: word >= 32768 ? word - 65536 : word
      };
      used = 2;
      onset = null;
      basis = "unresolved";
    } else if (code === pressureCode) {
      value2 = { kind: "pressure-adjustment", pressure: pressure4(digital) };
      used += 1;
    } else if (code === bilevelCode) {
      value2 = {
        kind: "bilevel-pressure-adjustment",
        epap: pressure4(digital),
        ipap: pressure4(data[start + 1]),
        pressureSupport: pressure4(data[start + 1] - digital)
      };
      bilevelObserved = true;
      used += 2;
    } else if (profile !== "f0v2" && code === 3) {
      value2 = { kind: "auto-pressure-setting", pressure: pressure4(digital) };
      used++;
    } else if (profile === "f0v2" && code === 0) {
      value2 = { kind: "legacy-humidifier", digital };
      used++;
    } else if (code === 4) {
      value2 = { kind: "pressure-pulse", digital, durationSeconds: null };
      used++;
    } else if (Object.hasOwn(flagNames, code) && recognized) {
      const lag = code === 13 ? 0 : code === 11 ? data[start + 1] : digital;
      value2 = {
        kind: "flag",
        name: flagNames[code],
        lagSeconds: lag,
        uninterpretedByte: code === 11 ? digital : null
      };
      used += code === 13 ? 0 : code === 11 ? 2 : 1;
      onset = reportRelativeSeconds === null ? null : reportRelativeSeconds - lag;
      basis = onset === null ? "unresolved" : code === 13 ? "report-time" : "reference-lag";
    } else if (code === 14 || code === 15 || code === 16) {
      const word = u163(data, start), lag = data[start + 2], multiplier = spec.durationMultiplier;
      used += 3;
      if (code === 14) {
        value2 = {
          kind: "variable-breathing-candidate",
          durationWord: word,
          referenceMultiplier: multiplier,
          candidateDurationSeconds: word * multiplier,
          lagSeconds: lag
        };
        onset = null;
        basis = "unresolved";
      } else {
        duration = word * multiplier;
        value2 = {
          kind: code === 15 ? "periodic-breathing" : "large-leak",
          durationWord: word,
          durationMultiplier: multiplier,
          durationSeconds: duration,
          lagSeconds: lag
        };
        onset = reportRelativeSeconds === null ? null : reportRelativeSeconds - lag - duration;
        basis = onset === null ? "unresolved" : "reference-lag-duration";
      }
    } else if (code === 17) {
      value2 = {
        kind: "statistics",
        totalLeakDigital: digital,
        totalLeakUnit: "L/min",
        snoreCount: data[start + 1],
        pressure: profile === "f0v2" ? null : pressure4(data[start + 2]),
        pressureMeaning: "unresolved",
        priorBilevelObserved: bilevelObserved
      };
      used += profile === "f0v2" ? 2 : 3;
    } else if (code === 18) {
      const channel = data[0];
      value2 = {
        kind: "snores-at-pressure",
        pressureChannelCode: channel,
        pressureChannel: channel === 0 ? "cpap" : channel === 1 ? "epap" : channel === 2 ? "ipap" : null,
        pressure: pressure4(data[1]),
        snoreCount: u163(data, 2)
      };
      used = 4;
    } else {
      value2 = {
        kind: "opaque",
        rawDeltaCandidate: data.length >= 2 ? u163(data) : null
      };
      used = 0;
      onset = null;
      basis = "unresolved";
    }
    const record = Object.freeze({
      ...native,
      extension: data.subarray(used),
      value: Object.freeze(value2),
      timing: Object.freeze({
        deltaSeconds,
        knownDeltaSumSeconds: sum,
        reportRelativeSeconds,
        onsetSeconds: onset,
        durationSeconds: duration,
        onsetBasis: basis
      })
    });
    batch.add(record);
  }
  return batch.finish(sum, resolved, barriers);
}
function decode(profile, chunk, source, max) {
  return philipsEventProfiles[profile].family === 3 ? decodeVentilatorEvents(
    profile,
    chunk,
    source,
    max
  ) : philipsEventProfiles[profile].family === 5 ? decodeAsvEvents(profile, chunk, source, max) : decodeF0(profile, chunk, source, max);
}
function connectPhilipsEvents(profile, input, inputOptions, signal) {
  const options = optionsFor(profile, inputOptions), max = options.maxRecords ?? 16384;
  return ownedPrs1Connection(
    input,
    options,
    signal,
    (r) => ({
      ...r,
      eventBatch: r.chunk ? decode(profile, r.chunk, r.source, max) : null
    }),
    (m) => {
      if (m.firstHeader) header(profile, m.firstHeader, max);
    }
  );
}
function philipsEvents(reading) {
  return {
    data: { events: reading.eventBatch?.events ?? [] },
    raw: reading.eventBatch?.records ?? [],
    done: reading.done
  };
}
function philipsEventsDevice(profile, inputOptions) {
  const options = optionsFor(profile, inputOptions), read = (c) => c.read();
  const routes = {
    profile: { read, select: (r) => r.eventBatch },
    events: {
      read,
      select: (r) => philipsEvents(r)
    }
  };
  return pullDevice({
    id: `philips-prs1:${profile}:events`,
    transport: "file",
    routes,
    connect: (input, signal) => connectPhilipsEvents(profile, input, options, signal),
    isDone: (r) => r.done
  });
}

// src/integrations/philips-pap/ventilator-reports.ts
import { HealthImportError as HealthImportError11 } from "./binary.js";

// src/integrations/philips-pap/ventilator-settings.ts
import { HealthImportError as HealthImportError10 } from "./binary.js";

// src/integrations/philips-pap/tagged-settings.ts
import { HealthImportError as HealthImportError9 } from "./binary.js";
function* nativePrs1Settings(raw, budget, minimum5) {
  let offset = 0;
  while (offset < raw.length) {
    if (budget.remaining-- <= 0) throw new HealthImportError9("capacity");
    if (raw.length - offset < 2)
      throw new HealthImportError9("truncated", offset);
    const code = raw[offset], length = raw[offset + 1], begin = offset + 2, end = begin + length, used = minimum5(code);
    if (end > raw.length) throw new HealthImportError9("truncated", offset);
    if (length < used) throw new HealthImportError9("format", offset);
    yield {
      code,
      length,
      offset,
      used,
      raw: raw.subarray(offset, end),
      data: raw.subarray(begin, end)
    };
    offset = end;
  }
}
function prs1SettingsIndex(entries) {
  const byCode = /* @__PURE__ */ Object.create(null);
  for (const [index, entry] of entries.entries())
    (byCode[entry.code] ??= []).push(index);
  const duplicateCodes = Object.freeze(
    Object.keys(byCode).map(Number).filter((code) => byCode[code].length > 1)
  );
  for (const indices of Object.values(byCode)) Object.freeze(indices);
  return { byCode: Object.freeze(byCode), duplicateCodes };
}

// src/integrations/philips-pap/report-settings.ts
var philipsReportSettingCodes = Object.freeze({
  mode: 0,
  opaqueOptions: 1,
  cpapPressure: 10,
  cpapCheckPressure: 12,
  autoCpapPressure: 13,
  bilevelPressure: 14,
  autoBilevelPressure: 15,
  autoTrial: 16,
  ezStart: 42,
  rampType: 43,
  rampTime: 44,
  rampPressure: 45,
  flexMode: 46,
  flexLock: 47,
  flexLevel: 48,
  humidifier: 53,
  maskResistanceLock: 54,
  maskResistance: 56,
  tubingLock: 57,
  tubing: 59,
  optionalScreens: 60,
  autoOn: 62,
  autoOff: 63,
  alternateTubing: 64,
  autoCpapEzStart: 66,
  opaque43: 67,
  opaque44: 68,
  humidifierTargetTime: 69,
  newerTubing: 70,
  opaque48: 72,
  patientControlsAccess: 74,
  patientDataAccess: 75
});
var known = new Set(Object.values(philipsReportSettingCodes));
var flags = Object.freeze({
  47: "flexLock",
  54: "maskResistanceLock",
  57: "tubingLock",
  60: "optionalScreens",
  62: "autoOn",
  63: "autoOff",
  74: "patientControlsAccess",
  75: "patientDataAccess"
});
var modes = [
  "cpap",
  "bilevel",
  "auto-cpap",
  "auto-bilevel",
  "cpap-check"
];
var humidifierModes = [
  "fixed",
  "adaptive",
  "heated-tube",
  "passover",
  "absent",
  "error"
];
var mode = (value2) => value2 !== null && value2 < modes.length ? modes[value2] : null;
var pressure5 = (digital) => Object.freeze({ digital, value: digital * 0.1, gain: 0.1, unit: "cmH2O" });
function reportHumidifier(raw) {
  const a = raw[0], b = raw[1], modeCode = a >>> 5;
  const present = modeCode === 4 ? false : modeCode <= 5 ? true : null;
  const humidityLevel = a >>> 2 & 7, tubeHumidityLevel = b >>> 2 & 7, tubeTemperatureLevel = b >>> 5;
  return Object.freeze({
    raw,
    modeCode,
    mode: humidifierModes[modeCode] ?? null,
    present,
    humidityLevel,
    tubeHumidityLevel,
    tubeTemperatureLevel,
    activeHumidityLevel: present === true ? modeCode === 2 ? tubeHumidityLevel : humidityLevel : null,
    reservedLowBits: Object.freeze([a & 3, b & 3]),
    levelsAgree: humidityLevel === tubeHumidityLevel,
    humidityOutsideExpectedRange: humidityLevel > 5 || tubeHumidityLevel > 5,
    heatedTubeTemperatureOutsideExpectedRange: modeCode === 2 && tubeTemperatureLevel > 5
  });
}
function flex2(digital, contextMode) {
  let result = null;
  if (digital === 0) result = "none";
  if (digital === 128) {
    if (contextMode === "cpap" || contextMode === "cpap-check" || contextMode === "auto-cpap")
      result = "c-flex";
    if (contextMode === "bilevel" || contextMode === "auto-bilevel")
      result = "bi-flex";
  }
  if (digital === 144) {
    if (contextMode === "cpap" || contextMode === "cpap-check")
      result = "c-flex-plus";
    if (contextMode === "auto-cpap") result = "a-flex";
  }
  if (digital === 160 && (contextMode === "bilevel" || contextMode === "auto-bilevel"))
    result = "rise-time";
  if (digital === 176 && contextMode === "auto-cpap") result = "p-flex";
  return { kind: "flex-mode", digital, contextMode, mode: result };
}
function value(code, data, contextMode) {
  const d = data[0];
  switch (code) {
    case 0:
      return { kind: "mode", digital: d, mode: mode(d) };
    case 10:
      return { kind: "cpap-pressure", pressure: pressure5(d) };
    case 12:
      return {
        kind: "cpap-check-pressure",
        minimum: pressure5(d),
        maximum: pressure5(data[1]),
        initial: pressure5(data[2])
      };
    case 13:
      return {
        kind: "auto-cpap-pressure",
        minimum: pressure5(d),
        maximum: pressure5(data[1])
      };
    case 14:
      return {
        kind: "bilevel-pressure",
        epap: pressure5(d),
        ipap: pressure5(data[1]),
        pressureSupport: pressure5(data[1] - d)
      };
    case 15:
      return {
        kind: "auto-bilevel-pressure",
        epapMinimum: pressure5(d),
        ipapMaximum: pressure5(data[1]),
        supportMinimum: pressure5(data[2]),
        supportMaximum: pressure5(data[3])
      };
    case 16:
      return {
        kind: "auto-trial",
        durationDays: d,
        minimum: pressure5(data[1]),
        maximum: pressure5(data[2])
      };
    case 42:
    case 66:
      return {
        kind: "ez-start",
        digital: d,
        enabled: null,
        interpretation: "ambiguous-in-reference"
      };
    case 43:
      return {
        kind: "ramp-type",
        digital: d,
        mode: d === 0 ? "linear" : d === 128 ? "smart-ramp" : null
      };
    case 44:
      return { kind: "ramp-time", minutes: d };
    case 45:
      return { kind: "ramp-pressure", pressure: pressure5(d) };
    case 46:
      return flex2(d, contextMode);
    case 48:
      return { kind: "flex-level", level: d };
    case 53:
      return {
        kind: "humidifier",
        humidifier: reportHumidifier(data.subarray(0, 2))
      };
    case 56:
      return { kind: "mask-resistance", level: d };
    case 59:
    case 64:
    case 70:
      return {
        kind: "tubing",
        digital: d,
        diameterMillimeters: d === 0 ? 22 : d === 1 || d === 2 ? 15 : d === 3 || d === 4 ? 12 : null,
        heated: d === 2 ? true : d <= 3 ? false : null
      };
    case 69:
      return {
        kind: "humidifier-target-time",
        digital: d,
        mode: d === 0 ? "off" : d === 1 ? "auto" : d >= 40 && d <= 100 && d % 5 === 0 ? "duration" : "unknown",
        hours: d >= 40 && d <= 100 && d % 5 === 0 ? d * 0.1 : null
      };
  }
  const flagName = flags[code];
  if (flagName)
    return {
      kind: "flag",
      name: flagName,
      digital: d,
      enabled: d === 0 ? false : d === 128 ? true : null
    };
  return { kind: "opaque", knownCode: known.has(code) };
}
var minimum = (code) => code === 12 || code === 16 ? 3 : code === 13 || code === 14 || code === 53 ? 2 : code === 15 ? 4 : known.has(code) ? 1 : 0;
function reportSettings(raw, budget) {
  const entries = [], modeValues = [];
  const seenModes = /* @__PURE__ */ new Set();
  for (const native of nativePrs1Settings(raw, budget, minimum)) {
    const { code, data, used } = native;
    if (code === 0) {
      modeValues.push(data[0]);
      seenModes.add(data[0]);
    }
    const contextMode = seenModes.size === 1 ? mode(modeValues[0]) : null;
    const decoded = Object.freeze(value(code, data, contextMode));
    const entry = Object.freeze({
      index: entries.length,
      code,
      offset: native.offset,
      length: native.length,
      raw: native.raw,
      data,
      extension: data.subarray(decoded.kind === "opaque" ? 0 : used),
      value: decoded
    });
    entries.push(entry);
  }
  const { byCode, duplicateCodes } = prs1SettingsIndex(entries);
  const state = !modeValues.length ? "absent" : modeValues.length === 1 ? "single" : seenModes.size === 1 ? "repeated-identical" : "conflicting";
  const digital = seenModes.size === 1 ? modeValues[0] : null;
  return Object.freeze({
    layout: "tlv",
    raw,
    entries: Object.freeze(entries),
    byCode: Object.freeze(byCode),
    duplicateCodes,
    mode: Object.freeze({ state, digital, mode: mode(digital) })
  });
}

// src/integrations/philips-pap/ventilator-settings.ts
var baseModes = /* @__PURE__ */ new Map([
  [0, "cpap"],
  [1, "spontaneous"],
  [2, "spontaneous-timed"],
  [4, "pressure-control"]
]);
function mode2(baseDigital, modifierDigital) {
  const baseMode = baseDigital === null ? null : baseModes.get(baseDigital) ?? null;
  let resolved = null, flexMode = null;
  if (modifierDigital === 0 && (baseMode === "cpap" || baseMode === "spontaneous" || baseMode === "spontaneous-timed")) {
    resolved = baseMode;
    flexMode = baseMode === "cpap" ? "none" : "rise-time";
  }
  if (modifierDigital === 1 && baseMode === "spontaneous") {
    resolved = baseMode;
    flexMode = "bi-flex";
  }
  if (modifierDigital === 2 && (baseMode === "spontaneous-timed" || baseMode === "pressure-control")) {
    resolved = baseMode === "spontaneous-timed" ? "spontaneous-timed-avaps" : "pressure-control-avaps";
    flexMode = "rise-time";
  }
  return Object.freeze({
    baseDigital,
    modifierDigital,
    baseMode,
    mode: resolved,
    flexMode
  });
}
function pressure6(profile, digital) {
  const gain = profile === "f3v6" ? 0.125 : 0.1;
  return Object.freeze({
    digital,
    value: digital * gain,
    gain,
    unit: "cmH2O"
  });
}
var u164 = (data, at) => data[at] + 256 * data[at + 1];
function ventilatorHumidifier3(raw) {
  const a = raw[0], b = raw[1], humidityLevel = a & 7, tubeHumidityLevelCandidate = a >>> 5 & 7, tubeTemperatureLevel = b & 7;
  const classicBit = !!(b & 128), adaptiveBit = !!(b & 8), tubePresentBit = !!(b & 16), noDataBits = b & 96;
  const modeConflict = adaptiveBit && (tubePresentBit || classicBit);
  const selected = noDataBits || modeConflict ? null : tubePresentBit ? "heated-tube" : adaptiveBit ? "adaptive" : classicBit ? "fixed" : null;
  return Object.freeze({
    layout: "f3v3",
    raw,
    humidityLevel,
    tubeHumidityLevelCandidate,
    tubeTemperatureLevel,
    expectedBit40: !!(a & 64),
    unexpectedBits: a & 152,
    classicBit,
    adaptiveBit,
    tubePresentBit,
    noDataBits,
    modeConflict,
    mode: selected,
    present: noDataBits ? null : true,
    activeHumidityLevel: selected === null ? null : selected === "heated-tube" ? tubeHumidityLevelCandidate : humidityLevel,
    outsideExpectedRange: humidityLevel > 5 || tubeHumidityLevelCandidate > 5 || tubeTemperatureLevel > 5
  });
}
var fields3 = Object.freeze([
  ...Array.from({ length: 15 }, (_, i) => i + 1),
  ...Array.from({ length: 10 }, (_, i) => i + 17)
]);
var fields0 = Object.freeze([
  0,
  ...Array.from({ length: 15 }, (_, i) => i + 2),
  ...Array.from({ length: 7 }, (_, i) => i + 18)
]);
var unknown3 = Object.freeze([0, 16]);
var unknown0 = Object.freeze([1, 17]);
function ventilatorFixedSettings(profile, raw, budget) {
  const v02 = profile === "f3v0", fields = v02 ? fields0 : fields3;
  if (raw.length !== (v02 ? 25 : 27)) throw new HealthImportError10("format");
  if (budget.remaining < fields.length) throw new HealthImportError10("capacity");
  budget.remaining -= fields.length;
  const d = v02 ? raw.subarray(1) : raw, context = mode2(d[1], d[2]), flexMode = context.flexMode;
  const backup2 = context.mode === "spontaneous-timed" || context.mode === "spontaneous-timed-avaps" || context.mode === "pressure-control-avaps";
  const isAvaps = context.mode === "spontaneous-timed-avaps" || context.mode === "pressure-control-avaps";
  const alarmAt = v02 ? 21 : 24, alarmBytes = d.subarray(alarmAt, alarmAt + 3), a = alarmBytes[0], b = alarmBytes[1];
  const lockDigital = flexMode === "bi-flex" ? d[12] : flexMode === "rise-time" ? d[10] : null;
  return Object.freeze({
    layout: "fixed",
    encoding: "f3v03",
    raw,
    fieldOffsets: fields,
    uninterpretedOffsets: v02 ? unknown0 : unknown3,
    insertedPrefixByte: v02 ? raw[0] : null,
    mode: context,
    pressure: Object.freeze({
      epapSlot: pressure6(profile, u164(d, 3)),
      ipapMinimumSlot: pressure6(profile, u164(d, 5)),
      ipapMaximumSlot: pressure6(profile, u164(d, 7)),
      derivedSupport: null
    }),
    flex: Object.freeze({
      riseTimeDigital: d[9],
      riseLockDigital: d[10],
      biFlexLevelDigital: d[11],
      biFlexLockDigital: d[12],
      mode: flexMode,
      selectedLevel: flexMode === "bi-flex" ? d[11] : flexMode === "rise-time" ? d[9] : null,
      locked: lockDigital === 0 ? false : lockDigital === 1 ? true : null,
      levelsAgree: d[9] === d[11]
    }),
    tidalVolume: Object.freeze({
      digital: d[13],
      gain: 10,
      unit: "mL",
      value: isAvaps ? d[13] * 10 : null
    }),
    backup: Object.freeze({
      rateDigital: d[14],
      inspirationDigital: d[15],
      mode: backup2 ? "fixed" : null,
      rateBpm: backup2 ? d[14] : null,
      timedInspirationSeconds: backup2 ? d[15] / 10 : null
    }),
    ramp: Object.freeze({
      minutes: d[17],
      pressure: pressure6(profile, d[18]),
      highByteCandidate: d[19],
      combinedWordCandidate: u164(d, 18)
    }),
    humidifier: v02 ? fixedHumidifier50(d.subarray(20, 21)) : ventilatorHumidifier3(d.subarray(20, 22)),
    menu: v02 ? null : Object.freeze({
      resistanceByte: d[22],
      resistanceLocked: !!(d[22] & 128),
      resistanceLevel: (d[22] & 127) === 16 ? 1 : null,
      tubingByte: d[23],
      tubingLocked: !!(d[23] & 128),
      diameterDigital: d[23] & 127,
      diameterMillimeters: (d[23] & 127) === 15 ? 15 : (d[23] & 127) === 22 ? 22 : null
    }),
    alarms: Object.freeze({
      raw: alarmBytes,
      interpretation: v02 ? "f3v0-alarms" : "unresolved",
      firstDigital: a,
      secondDigital: b,
      thirdDigital: alarmBytes[2],
      apneaSeconds: v02 ? a === 0 || a === 10 || a === 30 ? a : null : null,
      disconnectSeconds: v02 ? b === 0 || b === 15 ? b : null : null,
      lowMinuteVentilationUnit: null
    })
  });
}
var philipsVentilatorSettingCodes = Object.freeze({
  mode: 0,
  modifier: 1,
  opaqueOptions: 2,
  cpapPressure: 3,
  epapPressure: 4,
  ipapPressure: 7,
  ipapMinimum: 8,
  ipapMaximum: 9,
  tidalVolume: 25,
  backup: 30,
  rampTime: 44,
  rampPressure: 45,
  flexLevel: 46,
  flexLock: 47,
  humidifier: 53,
  maskResistanceLock: 54,
  maskResistance: 56,
  tubingLock: 57,
  tubing: 59,
  optionalScreens: 60
});
var known2 = new Set(Object.values(philipsVentilatorSettingCodes));
var minimum2 = (code) => code === 30 ? 3 : code === 53 ? 2 : known2.has(code) ? 1 : 0;
function taggedValue(code, data, context) {
  const d = data[0];
  switch (code) {
    case 0:
      return { kind: "mode", digital: d, baseMode: mode2(d, null).baseMode };
    case 1:
      return { kind: "ventilation-modifier", digital: d, context };
    case 3:
    case 4:
    case 7:
    case 8:
    case 9:
    case 45:
      return {
        kind: "pressure",
        name: code === 3 ? "cpap" : code === 4 ? "epap" : code === 7 ? "ipap" : code === 8 ? "ipap-minimum" : code === 9 ? "ipap-maximum" : "ramp",
        pressure: pressure6("f3v6", d)
      };
    case 25:
      return {
        kind: "tidal-volume",
        digital: d,
        value: d * 10,
        gain: 10,
        unit: "mL"
      };
    case 30:
      return {
        kind: "backup",
        digital: d,
        mode: d === 0 ? "off" : d === 2 ? "fixed" : null,
        rateDigital: data[1],
        inspirationDigital: data[2],
        rateBpm: d === 2 ? data[1] : null,
        timedInspirationSeconds: d === 2 ? data[2] / 10 : null,
        outsideExpectedRange: d === 2 && (data[1] < 9 || data[1] > 15 || data[2] < 8 || data[2] > 20),
        inactiveHasNonzeroParameters: d === 0 && (data[1] !== 0 || data[2] !== 0)
      };
    case 44:
      return { kind: "ramp-time", minutes: d };
    case 46:
      return {
        kind: "flex-level",
        digital: d,
        contextMode: context.flexMode,
        outsideExpectedRange: context.flexMode === "bi-flex" ? d < 1 || d > 3 : context.flexMode === "rise-time" ? d < 1 || d > 6 : null
      };
    case 47:
    case 54:
    case 57:
    case 60:
      return {
        kind: "flag",
        name: code === 47 ? "flexLock" : code === 54 ? "maskResistanceLock" : code === 57 ? "tubingLock" : "optionalScreens",
        digital: d,
        enabled: d === 0 ? false : d === 128 ? true : null
      };
    case 53:
      return {
        kind: "humidifier",
        humidifier: reportHumidifier(data.subarray(0, 2))
      };
    case 56:
      return { kind: "mask-resistance", level: d };
    case 59:
      return {
        kind: "tubing",
        digital: d,
        diameterMillimeters: d === 0 ? 22 : d === 1 || d === 2 ? 15 : null,
        heated: d <= 2 ? d === 2 : null
      };
    default:
      return { kind: "opaque", knownCode: known2.has(code) };
  }
}
function declaration(set, count) {
  return Object.freeze({
    state: count === 0 ? "absent" : count === 1 ? "single" : set.size === 1 ? "repeated-identical" : "conflicting",
    digital: set.size === 1 ? set.values().next().value : null
  });
}
function ventilatorTaggedSettings(raw, budget) {
  const entries = [], bases = /* @__PURE__ */ new Set(), modifiers = /* @__PURE__ */ new Set();
  let baseCount = 0, modifierCount = 0, context = mode2(null, null);
  for (const native of nativePrs1Settings(raw, budget, minimum2)) {
    const { used, ...entry } = native;
    if (entry.code === 0) {
      bases.add(entry.data[0]);
      baseCount++;
    }
    if (entry.code === 1) {
      modifiers.add(entry.data[0]);
      modifierCount++;
    }
    if (entry.code === 0 || entry.code === 1)
      context = mode2(
        bases.size === 1 ? bases.values().next().value : null,
        modifiers.size === 1 ? modifiers.values().next().value : null
      );
    const value2 = Object.freeze(taggedValue(entry.code, entry.data, context));
    entries.push(
      Object.freeze({
        ...entry,
        index: entries.length,
        extension: entry.data.subarray(value2.kind === "opaque" ? 0 : used),
        value: value2
      })
    );
  }
  const base = declaration(bases, baseCount), modifier = declaration(modifiers, modifierCount);
  return Object.freeze({
    layout: "tlv",
    raw,
    entries: Object.freeze(entries),
    ...prs1SettingsIndex(entries),
    mode: Object.freeze({
      base,
      modifier,
      interpretation: mode2(base.digital, modifier.digital)
    })
  });
}
function ventilatorTaggedAlarms(raw, budget) {
  const entries = [];
  for (const native of nativePrs1Settings(
    raw,
    budget,
    (code) => code <= 3 ? 1 : 0
  )) {
    const { used: _used, ...entry } = native, d = entry.data[0];
    const value2 = entry.code <= 2 ? Object.freeze({
      kind: entry.code === 0 ? "apnea-alarm" : entry.code === 1 ? "low-minute-ventilation-alarm" : "disconnect-alarm",
      digital: d,
      seconds: entry.code === 0 ? d <= 2 ? d * 10 : null : entry.code === 2 && d === 0 ? 0 : null,
      outsideExpectedRange: entry.code === 0 ? d > 2 : entry.code === 1 ? d > 1 : d !== 0
    }) : Object.freeze({ kind: "opaque", knownCode: entry.code === 3 });
    entries.push(
      Object.freeze({
        ...entry,
        index: entries.length,
        extension: entry.data.subarray(value2.kind === "opaque" ? 0 : 1),
        value: value2
      })
    );
  }
  return Object.freeze({
    layout: "tlv",
    raw,
    entries: Object.freeze(entries),
    ...prs1SettingsIndex(entries)
  });
}

// src/integrations/philips-pap/ventilator-reports.ts
var fixed2 = (entries) => new Map(entries.map(([code, length]) => [code, { length, index: null }]));
var widths02 = fixed2([
  [0, 25],
  [1, 3],
  [2, 3],
  [3, 9]
]);
var widths3 = fixed2([
  [0, 27],
  [1, 3],
  [2, 5],
  [3, 9]
]);
var minimum62 = /* @__PURE__ */ new Map([
  [0, 1],
  [1, 0],
  [2, 9],
  [3, 7],
  [4, 4],
  [5, 2],
  [6, 1],
  [7, 2],
  [8, 2],
  [9, 1],
  [10, 24],
  [11, 2],
  [12, 4]
]);
var noMinimums3 = /* @__PURE__ */ new Map();
function ventilatorReportWidths(profile, h) {
  if (profile !== "f3v6") return profile === "f3v0" ? widths02 : widths3;
  if (h.blockBytes - h.headerBytes - 4 < 47)
    throw new HealthImportError11("format");
  return normalPrs1Pairs(h);
}
function decodeVentilatorReport(kind, profile, chunk, options) {
  const mapped = profile === "f3v6", records = [], unresolved = [], budget = { remaining: options.maxSettings };
  let sum = 0, complete = true, lastWord = null;
  for (const native of nativePrs1Records(
    chunk,
    ventilatorReportWidths(profile, chunk.header),
    mapped ? minimum62 : noMinimums3,
    options.maxRecords,
    mapped ? "format" : "unsupported"
  )) {
    const { code, data } = native;
    let record;
    if (code === 0)
      record = mapped ? {
        ...native,
        kind: "equipment-on",
        digital: data[0],
        extension: data.subarray(1)
      } : {
        ...native,
        kind: "equipment-on",
        digital: data[0],
        settings: ventilatorFixedSettings(
          profile,
          data,
          budget
        ),
        extension: data.subarray(data.length)
      };
    else if (mapped && code === 1)
      record = {
        ...native,
        kind: "settings",
        settings: ventilatorTaggedSettings(data, budget),
        extension: data.subarray(data.length)
      };
    else if (mapped && code === 2)
      record = {
        ...native,
        kind: "alarms",
        alarms: ventilatorTaggedAlarms(data, budget),
        extension: data.subarray(data.length)
      };
    else if (!mapped) {
      const reportedWord16 = data[0] + 256 * data[1], thirdByte = data[2], nonMonotonic = lastWord !== null && reportedWord16 < lastWord;
      if (thirdByte !== 0 || nonMonotonic) {
        complete = false;
        unresolved.push(native.index);
      }
      lastWord = reportedWord16;
      const humidifier = profile === "f3v3" && code === 2 ? ventilatorHumidifier3(data.subarray(3, 5)) : null;
      record = {
        ...native,
        kind: code === 1 ? "equipment-off" : code === 2 ? "mask-on" : "mask-off",
        reportedWord16,
        thirdByte,
        word24Candidate: reportedWord16 + 65536 * thirdByte,
        nonMonotonic,
        relativeSeconds: complete ? reportedWord16 : null,
        humidifier,
        extension: data.subarray(humidifier ? 5 : 3)
      };
    } else if (code === 3 || code === 4 || code === 5 || code === 12) {
      const deltaSeconds = data[0] + 256 * data[1];
      sum += deltaSeconds;
      const humidifier = code === 4 || code === 12 ? reportHumidifier(data.subarray(2, 4)) : null;
      record = {
        ...native,
        kind: code === 3 ? "equipment-off" : code === 4 ? "mask-on" : code === 5 ? "mask-off" : "humidifier-change",
        deltaSeconds,
        knownDeltaSumSeconds: sum,
        relativeSeconds: complete ? sum : null,
        humidifier,
        extension: data.subarray(humidifier ? 4 : 2)
      };
    } else {
      const knownCode = code === 6 || code === 7 || code === 8 || code === 10, timeEffect = knownCode ? "none-in-reference" : "unknown";
      if (!knownCode) {
        complete = false;
        unresolved.push(native.index);
      }
      record = {
        ...native,
        kind: "opaque",
        knownCode,
        timeEffect,
        extension: data
      };
    }
    records.push(Object.freeze(record));
  }
  const timeline = mapped ? Object.freeze({
    clock: "native-chunk-relative-delta-seconds",
    originRawSeconds: chunk.header.timestampSeconds,
    knownDeltaSumSeconds: sum,
    relativeOffsetsComplete: complete,
    unknownRecordIndices: Object.freeze(unresolved),
    verifiedSessionDurationSeconds: null
  }) : Object.freeze({
    clock: "native-chunk-reported-relative-seconds",
    originRawSeconds: chunk.header.timestampSeconds,
    knownDeltaSumSeconds: null,
    reportedLastWord16: lastWord,
    reportedEndSeconds: complete ? lastWord : null,
    relativeOffsetsComplete: complete,
    unresolvedRecordIndices: Object.freeze(unresolved),
    verifiedSessionDurationSeconds: null
  });
  return Object.freeze({
    kind: "philips-prs1-report",
    format: kind,
    profile,
    records: Object.freeze(records),
    settingsEntries: options.maxSettings - budget.remaining,
    timeline
  });
}

// src/integrations/philips-pap/asv-reports.ts
import { HealthImportError as HealthImportError13 } from "./binary.js";

// src/integrations/philips-pap/asv-settings.ts
import { HealthImportError as HealthImportError12 } from "./binary.js";
function pressure7(profile, digital) {
  const gain = profile === "f5v0" || profile === "f5v1" ? 0.1 : 0.125;
  return Object.freeze({
    digital,
    value: digital * gain,
    gain,
    unit: "cmH2O"
  });
}
function pressures(profile, data) {
  return Object.freeze({
    maximumPressure: pressure7(profile, data[0]),
    epapMinimum: pressure7(profile, data[1]),
    epapMaximum: pressure7(profile, data[2]),
    supportMinimum: pressure7(profile, data[3]),
    supportMaximum: pressure7(profile, data[4]),
    inferredIpapMinimum: null,
    inferredIpapMaximum: null
  });
}
function backup(data, v3) {
  const digital = data[0], rateDigital = data[1], inspirationDigital = data[2];
  return Object.freeze({
    digital,
    mode: digital === 0 && !v3 ? "off" : digital === 1 ? "auto" : digital === 2 ? "fixed" : null,
    rateDigital,
    inspirationDigital,
    rateBpm: digital === 2 ? rateDigital : null,
    timedInspirationSeconds: digital === 2 ? inspirationDigital * 0.1 : null,
    fixedValuesOutsideExpectedRange: digital === 2 && (rateDigital < 4 || rateDigital > (v3 ? 16 : 29) || inspirationDigital < (v3 ? 12 : 5) || inspirationDigital > 30),
    autoHasNonzeroParameters: digital === 1 && (rateDigital !== 0 || inspirationDigital !== 0)
  });
}
function alarm(code, digital, v3) {
  const seconds = code === 0 ? digital === 0 ? 0 : v3 ? digital === 4 ? 40 : null : digital === 1 ? 10 : digital === 3 ? 30 : null : code === 2 ? digital === 0 ? 0 : digital === 1 ? 15 : digital === 2 ? 60 : null : null;
  return Object.freeze({
    kind: code === 0 ? "apnea-alarm" : code === 1 ? "low-minute-ventilation-alarm" : "disconnect-alarm",
    digital,
    enabled: digital !== 0,
    seconds,
    outsideExpectedRange: code === 1 ? digital !== 0 && (v3 ? digital > 3 : digital < 20 || digital > 99) : seconds === null
  });
}
var fields02 = Object.freeze(Array.from({ length: 17 }, (_, i) => i + 1));
var fields12 = Object.freeze(Array.from({ length: 18 }, (_, i) => i + 1));
var unknown = Object.freeze([0]);
function asvFixedSettings(profile, raw, budget) {
  const v02 = profile === "f5v0", fields = v02 ? fields02 : fields12, menuAt = v02 ? 13 : 14;
  if (raw.length !== (v02 ? 18 : 19)) throw new HealthImportError12("format");
  if (budget.remaining < fields.length) throw new HealthImportError12("capacity");
  budget.remaining -= fields.length;
  const flex3 = raw[11], validBit = !!(flex3 & 128), lockBit = !!(flex3 & 64), riseTimeBit = !!(flex3 & 8), level = flex3 & 3;
  const referenceAmbiguous = profile === "f5v2" || !validBit || level === 0 || !!(flex3 & 52) || v02 && (lockBit || riseTimeBit);
  const a = raw[menuAt], b = raw[menuAt + 1];
  return Object.freeze({
    layout: "fixed",
    encoding: "f5v012",
    raw,
    fieldOffsets: fields,
    uninterpretedOffsets: unknown,
    mode: Object.freeze({ digital: null, mode: null, format: "asv" }),
    pressure: pressures(profile, raw.subarray(1, 6)),
    backup: backup(raw.subarray(6, 9), false),
    ramp: Object.freeze({
      minutes: raw[9],
      enabled: raw[9] !== 0,
      pressure: pressure7(profile, raw[10])
    }),
    flex: Object.freeze({
      digital: flex3,
      validBit,
      lockBit,
      riseTimeBit,
      level,
      reservedBits: flex3 & 52,
      mode: referenceAmbiguous ? null : riseTimeBit ? "rise-time" : "bi-flex",
      referenceAmbiguous
    }),
    humidifier: v02 ? fixedHumidifier50(raw.subarray(12, 13)) : fixedHumidifier60(raw.subarray(12, 14)),
    menu: Object.freeze({
      resistanceByte: a,
      resistanceLevel: a >>> 3 & 7,
      resistanceLocked: !!(a & 64),
      hoseDiameterMillimeters: a & 1 ? 15 : 22,
      tubingLocked: !!(a & 2),
      unknownResistanceBits: a & 132,
      controlByte: b,
      autoOn: !!(b & 64),
      optionalScreens: !!(b & 1),
      unknownControlBits: b & 190
    }),
    alarms: Object.freeze([
      alarm(0, raw[menuAt + 2], false),
      alarm(1, raw[menuAt + 3], false),
      alarm(2, raw[menuAt + 4], false)
    ])
  });
}
var philipsAsvSettingCodes = Object.freeze({
  mode: 0,
  opaqueOptions: 1,
  pressure: 10,
  backup: 20,
  rampType: 43,
  rampTime: 44,
  rampPressure: 45,
  flex: 46,
  opaqueFlexLock: 47,
  humidifier: 53,
  maskResistanceLock: 54,
  maskResistance: 56,
  opaque39: 57,
  tubing: 59,
  optionalScreens: 60,
  autoOn: 61
});
var known3 = new Set(Object.values(philipsAsvSettingCodes));
var minimum4 = (code) => code === 10 ? 5 : code === 20 ? 3 : code === 46 || code === 53 ? 2 : known3.has(code) ? 1 : 0;
function taggedValue2(code, data) {
  const d = data[0];
  switch (code) {
    case 0:
      return { kind: "mode", digital: d, mode: d === 0 ? "asv" : null };
    case 10:
      return { kind: "asv-pressure", ...pressures("f5v3", data) };
    case 20:
      return { kind: "backup", ...backup(data, true) };
    case 43:
      return {
        kind: "ramp-type",
        digital: d,
        mode: d === 0 ? "linear" : d === 128 ? "smart-ramp" : null
      };
    case 44:
      return { kind: "ramp-time", minutes: d };
    case 45:
      return { kind: "ramp-pressure", pressure: pressure7("f5v3", d) };
    case 46:
      return {
        kind: "asv-flex",
        digital: d,
        level: data[1],
        mode: d === 0 ? "bi-flex" : d === 32 ? "rise-time" : null,
        outsideExpectedRange: d === 0 ? data[1] < 1 || data[1] > 3 : d === 32 ? data[1] < 1 || data[1] > 6 : true
      };
    case 53:
      return {
        kind: "humidifier",
        humidifier: reportHumidifier(data.subarray(0, 2))
      };
    case 54:
    case 60:
    case 61:
      return {
        kind: "flag",
        name: code === 54 ? "maskResistanceLock" : code === 60 ? "optionalScreens" : "autoOn",
        digital: d,
        enabled: d === 0 ? false : d === 128 ? true : null
      };
    case 56:
      return { kind: "mask-resistance", level: d };
    case 59:
      return {
        kind: "tubing",
        digital: d,
        diameterMillimeters: d === 0 ? 22 : d === 1 || d === 2 ? 15 : null,
        heated: d <= 2 ? d === 2 : null
      };
    default:
      return { kind: "opaque", knownCode: known3.has(code) };
  }
}
function asvTaggedSettings(raw, budget) {
  const entries = [], modeValues = [], seen = /* @__PURE__ */ new Set();
  for (const native of nativePrs1Settings(raw, budget, minimum4)) {
    const value2 = Object.freeze(taggedValue2(native.code, native.data));
    if (native.code === 0) {
      modeValues.push(native.data[0]);
      seen.add(native.data[0]);
    }
    const { used, ...entry } = native;
    entries.push(
      Object.freeze({
        ...entry,
        index: entries.length,
        extension: native.data.subarray(value2.kind === "opaque" ? 0 : used),
        value: value2
      })
    );
  }
  const digital = seen.size === 1 ? modeValues[0] : null;
  return Object.freeze({
    layout: "tlv",
    raw,
    entries: Object.freeze(entries),
    ...prs1SettingsIndex(entries),
    mode: Object.freeze({
      state: !modeValues.length ? "absent" : modeValues.length === 1 ? "single" : seen.size === 1 ? "repeated-identical" : "conflicting",
      digital,
      mode: digital === 0 ? "asv" : null
    })
  });
}
function asvTaggedAlarms(raw, budget) {
  const entries = [];
  for (const native of nativePrs1Settings(
    raw,
    budget,
    (code) => code <= 2 ? 1 : 0
  )) {
    const value2 = native.code <= 2 ? alarm(native.code, native.data[0], true) : Object.freeze({ kind: "opaque", knownCode: false });
    const { used: _used, ...entry } = native;
    entries.push(
      Object.freeze({
        ...entry,
        index: entries.length,
        extension: native.data.subarray(value2.kind === "opaque" ? 0 : 1),
        value: value2
      })
    );
  }
  return Object.freeze({
    layout: "tlv",
    raw,
    entries: Object.freeze(entries),
    ...prs1SettingsIndex(entries)
  });
}

// src/integrations/philips-pap/asv-reports.ts
var fixed3 = (entries) => new Map(entries.map(([code, length]) => [code, { length, index: null }]));
var v0 = fixed3([
  [0, 18],
  [1, 4],
  [2, 3],
  [3, 31],
  [5, 4],
  [6, 0],
  [7, 2],
  [8, 2]
]);
var v1 = fixed3([
  [0, 19],
  [1, 7],
  [2, 5],
  [3, 32],
  [5, 4],
  [6, 0],
  [7, 2],
  [8, 2],
  [9, 4]
]);
var v2 = fixed3([
  [0, 19],
  [1, 7],
  [2, 5],
  [3, 34],
  [5, 4],
  [6, 0],
  [7, 2],
  [8, 2],
  [9, 4]
]);
var noMinimums4 = /* @__PURE__ */ new Map();
var minimums = /* @__PURE__ */ new Map([
  [0, 1],
  [1, 0],
  [2, 9],
  [3, 4],
  [4, 2],
  [5, 4],
  [6, 30],
  [7, 2],
  [8, 4],
  [9, 9]
]);
function asvReportWidths(profile, h) {
  if (profile === "f5v3") {
    if (h.blockBytes - h.headerBytes - 4 < 63)
      throw new HealthImportError13("format");
    return normalPrs1Pairs(h);
  }
  return profile === "f5v0" ? v0 : profile === "f5v1" ? v1 : v2;
}
function decodeAsvReport(kind, profile, chunk, options) {
  const mapped = profile === "f5v3", records = [], unknownRecordIndices = [], budget = { remaining: options.maxSettings };
  let sum = 0, resolved = true;
  for (const native of nativePrs1Records(
    chunk,
    asvReportWidths(profile, chunk.header),
    mapped ? minimums : noMinimums4,
    options.maxRecords,
    mapped ? "format" : "unsupported"
  )) {
    const { code, data } = native;
    let record;
    if (code === 0)
      record = mapped ? {
        ...native,
        kind: "equipment-on",
        digital: data[0],
        extension: data.subarray(1)
      } : {
        ...native,
        kind: "equipment-on",
        digital: data[0],
        settings: asvFixedSettings(
          profile,
          data,
          budget
        ),
        extension: data.subarray(data.length)
      };
    else if (mapped && code === 1)
      record = {
        ...native,
        kind: "settings",
        settings: asvTaggedSettings(data, budget),
        extension: data.subarray(data.length)
      };
    else if (mapped && code === 9)
      record = {
        ...native,
        kind: "alarms",
        alarms: asvTaggedAlarms(data, budget),
        extension: data.subarray(data.length)
      };
    else if (!mapped && (code === 5 || code === 6)) {
      resolved = false;
      unknownRecordIndices.push(native.index);
      record = code === 5 ? {
        ...native,
        kind: "clock-adjustment-candidate",
        timestampWord: new DataView(
          data.buffer,
          data.byteOffset,
          4
        ).getUint32(0, true),
        extension: data.subarray(4)
      } : { ...native, kind: "clear-candidate", extension: data };
    } else {
      const timed = mapped ? code === 2 || code === 3 || code === 4 || code === 8 : code === 1 || code === 2 || code === 3 || code === 7 || code === 8 || code === 9;
      if (timed) {
        const deltaSeconds = data[0] + data[1] * 256;
        sum += deltaSeconds;
        const recordKind = mapped ? code === 2 ? "equipment-off" : code === 3 ? "mask-on" : code === 4 ? "mask-off" : "humidifier-change" : code === 1 ? "equipment-off" : code === 2 ? "mask-on" : code === 3 ? "mask-off" : code === 9 ? "humidifier-change" : "elapsed";
        let humidifier = null, extension = data.subarray(2);
        if (mapped && (code === 3 || code === 8)) {
          humidifier = reportHumidifier(data.subarray(2, 4));
          extension = data.subarray(4);
        }
        if (!mapped && code === 9) {
          humidifier = fixedHumidifier60(data.subarray(2, 4));
          extension = data.subarray(4);
        }
        if (profile === "f5v0" && code === 1) {
          humidifier = fixedHumidifier50(data.subarray(3, 4));
          extension = data.subarray(2, 3);
        }
        record = {
          ...native,
          kind: recordKind,
          deltaSeconds,
          knownDeltaSumSeconds: sum,
          relativeSeconds: resolved ? sum : null,
          humidifier,
          extension
        };
      } else {
        const knownCode = mapped && (code === 5 || code === 6), timeEffect = knownCode ? "none-in-reference" : "unknown";
        if (timeEffect === "unknown") {
          resolved = false;
          unknownRecordIndices.push(native.index);
        }
        record = {
          ...native,
          kind: "opaque",
          knownCode,
          timeEffect,
          extension: data
        };
      }
    }
    records.push(Object.freeze(record));
  }
  return Object.freeze({
    kind: "philips-prs1-report",
    format: kind,
    profile,
    records: Object.freeze(records),
    settingsEntries: options.maxSettings - budget.remaining,
    timeline: Object.freeze({
      clock: "native-chunk-relative-delta-seconds",
      originRawSeconds: chunk.header.timestampSeconds,
      knownDeltaSumSeconds: sum,
      relativeOffsetsComplete: resolved,
      unknownRecordIndices: Object.freeze(unknownRecordIndices),
      verifiedSessionDurationSeconds: null
    })
  });
}

// src/integrations/philips-pap/reports.ts
import { HealthImportError as HealthImportError14, importInteger as importInteger5 } from "./binary.js";

// src/integrations/philips-pap/report-profiles.ts
var philipsReportProfiles = Object.freeze({
  f0v2: Object.freeze({
    fileVersion: 2,
    headerType: 0,
    family: 0,
    familyVersion: 2,
    framing: "fixed",
    kinds: Object.freeze(["summary", "compliance"])
  }),
  f0v3: Object.freeze({
    fileVersion: 2,
    headerType: 0,
    family: 0,
    familyVersion: 3,
    framing: "fixed",
    kinds: Object.freeze(["summary", "compliance"])
  }),
  f0v4: Object.freeze({
    fileVersion: 2,
    headerType: 0,
    family: 0,
    familyVersion: 4,
    framing: "fixed",
    kinds: Object.freeze(["summary", "compliance"])
  }),
  f0v5: Object.freeze({
    fileVersion: 2,
    headerType: 0,
    family: 0,
    familyVersion: 5,
    framing: "fixed",
    kinds: Object.freeze(["compliance"])
  }),
  f0v6: Object.freeze({
    fileVersion: 3,
    headerType: 0,
    family: 0,
    familyVersion: 6,
    framing: "header-map",
    kinds: Object.freeze(["summary", "compliance"]),
    minimumSummaryBytes: 51,
    minimumComplianceBytes: 82
  }),
  f5v0: Object.freeze({
    fileVersion: 2,
    headerType: 0,
    family: 5,
    familyVersion: 0,
    framing: "fixed",
    kinds: Object.freeze(["summary"])
  }),
  f5v1: Object.freeze({
    fileVersion: 2,
    headerType: 0,
    family: 5,
    familyVersion: 1,
    framing: "fixed",
    kinds: Object.freeze(["summary"])
  }),
  f5v2: Object.freeze({
    fileVersion: 2,
    headerType: 0,
    family: 5,
    familyVersion: 2,
    framing: "fixed",
    kinds: Object.freeze(["summary"])
  }),
  f5v3: Object.freeze({
    fileVersion: 3,
    headerType: 0,
    family: 5,
    familyVersion: 3,
    framing: "header-map",
    kinds: Object.freeze(["summary"])
  }),
  f3v0: Object.freeze({
    fileVersion: 2,
    headerType: 0,
    family: 3,
    familyVersion: 0,
    framing: "fixed",
    kinds: Object.freeze(["summary"])
  }),
  f3v3: Object.freeze({
    fileVersion: 2,
    headerType: 0,
    family: 3,
    familyVersion: 3,
    framing: "fixed",
    kinds: Object.freeze(["summary"])
  }),
  f3v6: Object.freeze({
    fileVersion: 3,
    headerType: 0,
    family: 3,
    familyVersion: 6,
    framing: "header-map",
    kinds: Object.freeze(["summary"])
  })
});

// src/integrations/philips-pap/fixed-reports.ts
var widths = (entries) => new Map(entries.map(([code, length]) => [code, { length, index: null }]));
var v23Summary = widths([
  [0, 15],
  [1, 5],
  [2, 2],
  [3, 33],
  [5, 4],
  [6, 0]
]);
var v23Compliance = widths([
  [0, 13],
  [1, 5],
  [2, 2],
  [3, 2]
]);
var v4Summary = widths([
  [0, 24],
  [1, 7],
  [2, 7],
  [3, 36],
  [4, 2],
  [5, 4],
  [6, 0],
  [7, 4],
  [8, 11]
]);
var v4Compliance = widths([
  [0, 24],
  [1, 7],
  [2, 4],
  [3, 2],
  [6, 0],
  [7, 4]
]);
var v5Compliance = widths([
  [0, 15],
  [1, 7],
  [2, 4],
  [3, 15],
  [5, 4],
  [7, 4]
]);
var noMinimums5 = /* @__PURE__ */ new Map();
function fixedReportWidths(kind, profile) {
  return profile === "f0v2" || profile === "f0v3" ? kind === "summary" ? v23Summary : v23Compliance : profile === "f0v4" ? kind === "summary" ? v4Summary : v4Compliance : v5Compliance;
}
function decodeFixedReport(kind, profile, chunk, options) {
  const fv = profile === "f0v2" ? 2 : profile === "f0v3" ? 3 : profile === "f0v4" ? 4 : 5;
  const records = [], unknownRecordIndices = [], budget = { remaining: options.maxSettings };
  let sum = 0, resolved = true;
  for (const native of nativePrs1Records(
    chunk,
    fixedReportWidths(kind, profile),
    noMinimums5,
    options.maxRecords,
    "unsupported"
  )) {
    const { code, data } = native;
    let record;
    if (code === 0)
      record = {
        ...native,
        kind: "equipment-on",
        digital: data[0],
        settings: fixedReportSettings(fv, data, budget),
        extension: data.subarray(data.length)
      };
    else if (code === 5 || code === 6) {
      resolved = false;
      unknownRecordIndices.push(native.index);
      record = code === 5 ? {
        ...native,
        kind: "clock-adjustment-candidate",
        timestampWord: new DataView(
          data.buffer,
          data.byteOffset,
          4
        ).getUint32(0, true),
        extension: data.subarray(4)
      } : { ...native, kind: "clear-candidate", extension: data };
    } else {
      const deltaSeconds = data[0] + data[1] * 256;
      sum += deltaSeconds;
      const recordKind = code === 1 ? "equipment-off" : code === 2 ? "mask-on" : code === 3 ? "mask-off" : code === 4 ? "elapsed" : code === 7 ? "humidifier-change" : "cpap-check-interval";
      let humidifier = null, extension = data.subarray(2);
      if (fv <= 3 && code === 1) {
        humidifier = fixedHumidifier50(data.subarray(4, 5));
        extension = data.subarray(2, 4);
      }
      if (fv >= 4 && (code === 2 || code === 7)) {
        const at = code === 2 && kind === "summary" ? 5 : 2;
        humidifier = fixedHumidifier60(data.subarray(at, at + 2));
        extension = code === 2 && kind === "summary" ? data.subarray(2, 5) : data.subarray(at + 2);
      }
      record = {
        ...native,
        kind: recordKind,
        deltaSeconds,
        knownDeltaSumSeconds: sum,
        relativeSeconds: resolved ? sum : null,
        humidifier,
        extension
      };
    }
    records.push(Object.freeze(record));
  }
  return Object.freeze({
    kind: "philips-prs1-report",
    format: kind,
    profile,
    records: Object.freeze(records),
    settingsEntries: options.maxSettings - budget.remaining,
    timeline: Object.freeze({
      clock: "native-chunk-relative-delta-seconds",
      originRawSeconds: chunk.header.timestampSeconds,
      knownDeltaSumSeconds: sum,
      relativeOffsetsComplete: resolved,
      unknownRecordIndices: Object.freeze(unknownRecordIndices),
      verifiedSessionDurationSeconds: null
    })
  });
}

// src/integrations/philips-pap/reports.ts
var limits = (options) => ({
  maxRecords: importInteger5(options.maxRecords ?? 16384, 1, 65535),
  maxSettings: importInteger5(options.maxSettings ?? 4096, 1, 32767)
});
function optionsFor2(kind, profile, input) {
  if (kind !== "summary" && kind !== "compliance" || !Object.hasOwn(philipsReportProfiles, profile))
    throw new HealthImportError14("input");
  const spec = philipsReportProfiles[profile];
  if (!spec.kinds.includes(kind))
    throw new HealthImportError14("unsupported");
  limits(input);
  const expected = prs1Selector(input.expected), required = {
    fileVersion: spec.fileVersion,
    headerType: 0,
    family: spec.family,
    familyVersion: spec.familyVersion,
    extension: kind === "summary" ? 1 : 0
  };
  for (const [key, value2] of Object.entries(required))
    if (Object.hasOwn(expected, key) && expected[key] !== value2)
      throw new HealthImportError14("input");
  const options = {
    ...input,
    source: createSource(input.source),
    expected: { ...expected, ...required }
  };
  if (options.source.transport !== "file" || typeof options.open !== "function")
    throw new HealthImportError14("input");
  return options;
}
var summaryWidths = /* @__PURE__ */ new Map([
  [0, 1],
  [1, 0],
  [2, 9],
  [3, 4],
  [4, 2],
  [5, 4],
  [6, 1],
  [7, 4],
  [8, 27],
  [9, 2],
  [10, 4],
  [11, 11],
  [12, 1],
  [13, 2],
  [14, 6]
]);
var complianceWidths = /* @__PURE__ */ new Map([
  [0, 1],
  [1, 0],
  [2, 9],
  [3, 4],
  [4, 2],
  [5, 2],
  [6, 4],
  [7, 8]
]);
function header2(kind, profile, h) {
  const spec = philipsReportProfiles[profile];
  if (h.fileVersion !== spec.fileVersion || h.headerType !== 0 || h.family !== spec.family || h.familyVersion !== spec.familyVersion || h.extension !== (kind === "summary" ? 1 : 0))
    throw new HealthImportError14("unsupported");
  if (profile === "f5v0" || profile === "f5v1" || profile === "f5v2" || profile === "f5v3")
    return asvReportWidths(profile, h);
  if (profile === "f3v0" || profile === "f3v3" || profile === "f3v6")
    return ventilatorReportWidths(profile, h);
  if (profile !== "f0v6") return fixedReportWidths(kind, profile);
  if (h.blockBytes - h.headerBytes - 4 < (kind === "summary" ? 51 : 82))
    throw new HealthImportError14("format");
  return normalPrs1Pairs(h);
}
function decodePhilipsReport(kind, profile, chunk, options) {
  if (profile === "f5v0" || profile === "f5v1" || profile === "f5v2" || profile === "f5v3")
    return decodeAsvReport(
      kind,
      profile,
      chunk,
      options
    );
  if (profile === "f3v0" || profile === "f3v3" || profile === "f3v6")
    return decodeVentilatorReport(
      kind,
      profile,
      chunk,
      options
    );
  if (profile !== "f0v6")
    return decodeFixedReport(
      kind,
      profile,
      chunk,
      options
    );
  const pairs = header2(kind, profile, chunk.header), widths4 = kind === "summary" ? summaryWidths : complianceWidths;
  const records = [], unknownRecordIndices = [], budget = { remaining: options.maxSettings };
  let sum = 0, resolved = true;
  for (const native of nativePrs1Records(
    chunk,
    pairs,
    widths4,
    options.maxRecords
  )) {
    const { code, data } = native;
    const base = { ...native, headerPairIndex: native.headerPairIndex };
    let record;
    if (code === 1)
      record = {
        ...base,
        extension: data.subarray(data.length),
        kind: "settings",
        settings: reportSettings(data, budget)
      };
    else if (code === 0)
      record = {
        ...base,
        extension: data.subarray(1),
        kind: kind === "summary" ? "equipment-on" : "equipment-on-candidate",
        digital: data[0]
      };
    else {
      const humidifierChange = code === (kind === "summary" ? 10 : 6);
      const timed = code === 2 || code === 3 || code === 4 || humidifierChange || kind === "summary" && (code === 9 || code === 11);
      if (timed) {
        const deltaSeconds = data[0] + data[1] * 256;
        sum += deltaSeconds;
        const humidifier = code === 3 || humidifierChange ? reportHumidifier(data.subarray(2, 4)) : null;
        const recordKind = code === 2 ? "equipment-off" : code === 3 ? "mask-on" : code === 4 ? "mask-off" : humidifierChange ? "humidifier-change" : code === 9 ? "elapsed" : "cpap-check-interval";
        record = {
          ...base,
          kind: recordKind,
          extension: data.subarray(humidifier ? 4 : 2),
          deltaSeconds,
          knownDeltaSumSeconds: sum,
          relativeSeconds: resolved ? sum : null,
          humidifier
        };
      } else {
        const knownCode = widths4.has(code), timeEffect = knownCode && !(kind === "compliance" && code === 5) ? "none-in-reference" : "unknown";
        if (timeEffect === "unknown") {
          resolved = false;
          unknownRecordIndices.push(records.length);
        }
        record = {
          ...base,
          kind: "opaque",
          extension: data,
          knownCode,
          timeEffect
        };
      }
    }
    records.push(Object.freeze(record));
  }
  return Object.freeze({
    kind: "philips-prs1-report",
    format: kind,
    profile,
    records: Object.freeze(records),
    settingsEntries: options.maxSettings - budget.remaining,
    timeline: Object.freeze({
      clock: "native-chunk-relative-delta-seconds",
      originRawSeconds: chunk.header.timestampSeconds,
      knownDeltaSumSeconds: sum,
      relativeOffsetsComplete: resolved,
      unknownRecordIndices: Object.freeze(unknownRecordIndices),
      verifiedSessionDurationSeconds: null
    })
  });
}
function connectPhilipsReports(kind, profile, input, inputOptions, signal) {
  const options = optionsFor2(kind, profile, inputOptions), o = limits(options);
  return ownedPrs1Connection(
    input,
    options,
    signal,
    (r) => ({
      ...r,
      report: r.chunk ? decodePhilipsReport(kind, profile, r.chunk, o) : null
    }),
    (m) => {
      if (m.firstHeader) header2(kind, profile, m.firstHeader);
    }
  );
}
function philipsReportsDevice(kind, profile, inputOptions) {
  const options = optionsFor2(kind, profile, inputOptions);
  const routes = {
    profile: {
      read: (c) => c.read(),
      select: (r) => r.report
    }
  };
  return pullDevice({
    id: `philips-prs1:${profile}:${kind}`,
    transport: "file",
    routes,
    connect: (input, signal) => connectPhilipsReports(kind, profile, input, options, signal),
    isDone: (r) => r.done
  });
}

// src/integrations/philips-pap/signals.ts
import { HealthImportError as HealthImportError15, importInteger as importInteger6 } from "./binary.js";
var philipsSignalProfiles = Object.freeze({
  f0v2: Object.freeze({ family: 0, familyVersion: 2, pressureGain: 0.1 }),
  f0v3: Object.freeze({ family: 0, familyVersion: 3, pressureGain: 0.1 }),
  f0v4: Object.freeze({ family: 0, familyVersion: 4, pressureGain: 0.1 }),
  f0v5: Object.freeze({ family: 0, familyVersion: 5, pressureGain: 0.1 }),
  f0v6: Object.freeze({ family: 0, familyVersion: 6, pressureGain: 0.1 }),
  f3v0: Object.freeze({ family: 3, familyVersion: 0, pressureGain: 0.1 }),
  f3v3: Object.freeze({ family: 3, familyVersion: 3, pressureGain: 0.1 }),
  f3v6: Object.freeze({ family: 3, familyVersion: 6, pressureGain: 0.125 }),
  f5v0: Object.freeze({ family: 5, familyVersion: 0, pressureGain: 0.1 }),
  f5v1: Object.freeze({ family: 5, familyVersion: 1, pressureGain: 0.1 }),
  f5v2: Object.freeze({ family: 5, familyVersion: 2, pressureGain: 0.125 }),
  f5v3: Object.freeze({ family: 5, familyVersion: 3, pressureGain: 0.125 })
});
function limits2(options) {
  return {
    maxSamples: importInteger6(options.maxSamples ?? 65535, 1, 65535),
    maxDecodedBytes: importInteger6(
      options.maxDecodedBytes ?? 1048576,
      1,
      8388608
    )
  };
}
function signalOptions(kind, profile, input) {
  if (kind !== "waveform" && kind !== "oximetry" || !Object.hasOwn(philipsSignalProfiles, profile))
    throw new HealthImportError15("input");
  limits2(input);
  const spec = philipsSignalProfiles[profile], expected = prs1Selector(input.expected), required = {
    headerType: 1,
    extension: kind === "waveform" ? 5 : 6,
    family: spec.family,
    familyVersion: spec.familyVersion
  };
  for (const [key, value2] of Object.entries(required))
    if (Object.hasOwn(expected, key) && expected[key] !== value2)
      throw new HealthImportError15("input");
  const options = {
    ...input,
    source: createSource(input.source),
    expected: { ...expected, ...required }
  };
  if (options.source.transport !== "file" || typeof options.open !== "function")
    throw new HealthImportError15("input");
  return options;
}
function layout(kind, profile, h, bytes, o) {
  const spec = philipsSignalProfiles[profile];
  if (h.headerType !== 1 || h.extension !== (kind === "waveform" ? 5 : 6) || h.family !== spec.family || h.familyVersion !== spec.familyVersion)
    throw new HealthImportError15("unsupported");
  const interval2 = h.interval, signals = interval2.signals;
  if ((kind === "oximetry" ? signals.length !== 2 : signals.length !== 1 && signals.length !== 2) || interval2.trailingByte !== 0 || !interval2.count || !interval2.seconds)
    throw new HealthImportError15("unsupported");
  let bytesPerInterval = 0;
  for (let i = 0; i < signals.length; i++) {
    const s = signals[i];
    if (s.kind !== i || !s.samplesPerInterval || h.fileVersion === 3 && s.sampleBitsHint !== 8 || kind === "oximetry" && s.samplesPerInterval !== 1)
      throw new HealthImportError15("unsupported");
    bytesPerInterval += s.samplesPerInterval;
  }
  const expectedPayloadBytes = bytesPerInterval * interval2.count;
  if (bytes > expectedPayloadBytes) throw new HealthImportError15("format");
  const completeIntervals = Math.floor(bytes / bytesPerInterval), partialIntervalBytes = bytes % bytesPerInterval;
  const partialSamples = (channel) => {
    let start = 0;
    for (let i = 0; i < channel; i++) start += signals[i].samplesPerInterval;
    return Math.min(
      signals[channel].samplesPerInterval,
      Math.max(0, partialIntervalBytes - start)
    );
  };
  const oxygenSamples = kind === "oximetry" ? completeIntervals + partialSamples(1) : 0;
  const decodedArrayBytes = bytes * (kind === "oximetry" ? 10 : 9) + oxygenSamples;
  if (bytes > o.maxSamples || decodedArrayBytes > o.maxDecodedBytes)
    throw new HealthImportError15("capacity");
  return Object.freeze({
    payloadBytes: bytes,
    bytesPerInterval,
    declaredIntervals: interval2.count,
    expectedPayloadBytes,
    completeIntervals,
    partialIntervalBytes,
    whollyAbsentIntervals: interval2.count - completeIntervals - (partialIntervalBytes ? 1 : 0),
    state: bytes === expectedPayloadBytes ? "complete" : "short",
    nominalDurationSeconds: interval2.nominalDurationSeconds,
    decodedArrayBytes
  });
}
function decode2(kind, profile, chunk, o) {
  const coverage = layout(kind, profile, chunk.header, chunk.payload.length, o);
  const h = chunk.header;
  if (h.headerType !== 1) throw new HealthImportError15("unsupported");
  const spec = philipsSignalProfiles[profile], interval2 = h.interval;
  let offset = 0;
  const series = interval2.signals.map((descriptor, channelIndex) => {
    const width = descriptor.samplesPerInterval, partial = Math.min(
      width,
      Math.max(0, coverage.partialIntervalBytes - offset)
    ), n = coverage.completeIntervals * width + partial;
    const role = kind === "waveform" ? channelIndex === 0 ? "flow" : "maskPressure" : channelIndex === 0 ? "pulse" : "oxygenSaturation";
    const digital = role === "flow" ? new Int8Array(n) : new Uint8Array(n), values = new Float64Array(n);
    const present = kind === "oximetry" ? new Uint8Array(n) : null, outsideExpectedRange = role === "oxygenSaturation" ? new Uint8Array(n) : null;
    const gain = role === "maskPressure" ? spec.pressureGain : 1;
    const unit = role === "flow" ? "L/min" : role === "maskPressure" ? "cmH2O" : role === "pulse" ? "bpm" : "%";
    let i = 0;
    for (let start = offset; start < chunk.payload.length; start += coverage.bytesPerInterval) {
      const end = Math.min(start + width, chunk.payload.length);
      for (let at = start; at < end; at++, i++) {
        digital[i] = chunk.payload[at];
        const value2 = digital[i], available = kind !== "oximetry" || value2 < 254;
        values[i] = available ? value2 * gain : NaN;
        if (present) present[i] = available ? 1 : 0;
        if (outsideExpectedRange)
          outsideExpectedRange[i] = available && value2 > 100 ? 1 : 0;
      }
    }
    const result = Object.freeze({
      role,
      channelIndex,
      descriptor,
      digital,
      values,
      unit,
      gain,
      offset: 0,
      present,
      outsideExpectedRange,
      timing: Object.freeze({
        basis: "header-interval-declaration",
        originRawSeconds: h.timestampSeconds,
        intervalSeconds: interval2.seconds,
        samplesPerInterval: width,
        nominalSampleRateHz: width / interval2.seconds,
        nominalSecondsPerSample: interval2.seconds / width,
        observedSamples: n,
        declaredSamples: interval2.count * width,
        verifiedElapsedSeconds: null
      }),
      layout: Object.freeze({
        bytesPerInterval: coverage.bytesPerInterval,
        offsetInInterval: offset,
        bytesPerChannelInterval: width
      })
    });
    offset += width;
    return result;
  });
  const channels = kind === "waveform" ? { flow: series[0], maskPressure: series[1] ?? null } : { pulse: series[0], oxygenSaturation: series[1] };
  return Object.freeze({
    kind: "philips-prs1-signals",
    format: kind,
    profile,
    coverage,
    channels: Object.freeze(channels)
  });
}
function connectPhilipsSignals(kind, profile, input, inputOptions, signal) {
  const options = signalOptions(kind, profile, inputOptions), o = limits2(options);
  return ownedPrs1Connection(
    input,
    options,
    signal,
    (r) => ({
      ...r,
      signals: r.chunk ? decode2(kind, profile, r.chunk, o) : null
    }),
    (m) => {
      const h = m.firstHeader;
      if (h)
        layout(
          kind,
          profile,
          h,
          h.blockBytes - h.headerBytes - (h.fileVersion === 2 ? 2 : 4),
          o
        );
    }
  );
}
function philipsSignalsDevice(kind, profile, inputOptions) {
  const options = signalOptions(kind, profile, inputOptions);
  const read = (c) => c.read();
  const select = (key) => (r) => r.signals ? r.signals.channels[key] : null;
  const routes = {
    profile: { read, select: (r) => r.signals },
    ...kind === "waveform" ? {
      respiration: { read, select: select("flow") },
      pressure: { read, select: select("maskPressure") }
    } : {
      heartRate: { read, select: select("pulse") },
      oxygenSaturation: { read, select: select("oxygenSaturation") }
    }
  };
  return pullDevice({
    id: `philips-prs1:${profile}:${kind}`,
    transport: "file",
    connect: (input, signal) => connectPhilipsSignals(kind, profile, input, options, signal),
    routes,
    isDone: (r) => r.done
  });
}

// src/integrations/philips-pap/properties.ts
import {
  HealthImportError as HealthImportError16,
  importInteger as importInteger7,
  utf8Length,
  binaryFile as binaryFile2,
  fileBytes as fileBytes2,
  checkImportAbort as checkImportAbort3
} from "./binary.js";
var aliases = Object.freeze(
  Object.assign(/* @__PURE__ */ Object.create(null), {
    SN: "SerialNumber",
    MN: "ModelNumber",
    PT: "ProductType",
    DF: "DataFormat",
    DFV: "DataFormatVersion",
    F: "Family",
    FV: "FamilyVersion",
    SV: "SoftwareVersion",
    FD: "FirstDate",
    LD: "LastDate",
    BK: "BasicKey",
    DK: "DetailsKey",
    EK: "ErrorKey",
    FN: "PatientFolderNum",
    PFN: "PatientFileNum",
    EFN: "EquipFileNum",
    DFN: "DFileNum",
    VC: "ValidCheck"
  })
);
var limits3 = (o) => ({
  maxBytes: importInteger7(o.maxBytes ?? 1048576, 1, 16777216),
  maxLines: importInteger7(o.maxLines ?? 16384, 1, 131072),
  maxLineBytes: importInteger7(o.maxLineBytes ?? 65536, 1, 1048576)
});
function parse(raw, o) {
  if (!raw.length) throw new HealthImportError16("format");
  let sourceText;
  try {
    sourceText = new TextDecoder("utf-8", {
      fatal: true,
      ignoreBOM: true
    }).decode(raw);
  } catch {
    throw new HealthImportError16("format");
  }
  const text = sourceText.startsWith("\uFEFF") ? sourceText.slice(1) : sourceText;
  const lines = [], entries = [], fields = /* @__PURE__ */ Object.create(null), duplicates = /* @__PURE__ */ new Set(), byKey = /* @__PURE__ */ new Map();
  let start = 0, stoppedAtLine = null;
  for (let at = 0; at <= text.length; at++) {
    if (at < text.length && text[at] !== "\r" && text[at] !== "\n") continue;
    if (at === text.length && start === at) break;
    if (lines.length >= o.maxLines) throw new HealthImportError16("capacity");
    const line = text.slice(start, at);
    if (utf8Length(line) > o.maxLineBytes)
      throw new HealthImportError16("capacity");
    const ending = at === text.length ? "none" : text[at] === "\n" ? "lf" : text[at + 1] === "\n" ? "crlf" : "cr";
    const base = { lineNumber: lines.length + 1, text: line, ending };
    const split = line.indexOf("=");
    if (stoppedAtLine !== null)
      lines.push(Object.freeze({ ...base, kind: "unparsed" }));
    else if (split < 0 || line.indexOf("=", split + 1) >= 0) {
      stoppedAtLine = base.lineNumber;
      lines.push(Object.freeze({ ...base, kind: "malformed" }));
    } else {
      const key = line.slice(0, split), value2 = line.slice(split + 1), canonicalKey = aliases[key] ?? key;
      const entry = Object.freeze({
        ...base,
        kind: "entry",
        key,
        canonicalKey,
        value: value2
      });
      if (Object.hasOwn(fields, canonicalKey)) duplicates.add(canonicalKey);
      fields[canonicalKey] = value2;
      let values = byKey.get(canonicalKey);
      if (!values) {
        values = { values: [], indices: [] };
        byKey.set(canonicalKey, values);
      }
      values.values.push(value2);
      values.indices.push(entries.length);
      lines.push(entry);
      entries.push(entry);
    }
    if (ending === "crlf") at++;
    start = at + 1;
  }
  function field(key) {
    const found = byKey.get(key), values = Object.freeze(found?.values ?? []), entryIndices = Object.freeze(found?.indices ?? []);
    const state = !values.length ? "absent" : values.length === 1 ? "single" : values.every((v) => v === values[0]) ? "repeated-identical" : "conflicting";
    return Object.freeze({
      state,
      value: state === "absent" || state === "conflicting" ? null : values[0],
      values,
      entryIndices
    });
  }
  function byte(key) {
    const f = field(key), v = f.value;
    const n = key === "Family" && v === "xPAP" ? 0 : key === "Family" && v === "Ventilator" ? 3 : v !== null && /^[0-9]{1,3}$/.test(v) ? Number(v) : null;
    return Object.freeze({ ...f, number: n !== null && n <= 255 ? n : null });
  }
  const reported = Object.freeze({
    serialNumber: field("SerialNumber"),
    modelNumber: field("ModelNumber"),
    productType: field("ProductType"),
    dataFormat: field("DataFormat"),
    dataFormatVersion: field("DataFormatVersion"),
    family: byte("Family"),
    familyVersion: byte("FamilyVersion"),
    softwareVersion: field("SoftwareVersion")
  });
  return Object.freeze({
    kind: "philips-prs1-properties",
    format: "plaintext-utf8",
    identity: "reported-file-fields-not-authenticated",
    raw,
    sourceText,
    lines: Object.freeze(lines),
    entries: Object.freeze(entries),
    fields: Object.freeze(fields),
    duplicateKeys: Object.freeze([...duplicates]),
    stoppedAtLine,
    syntaxComplete: stoppedAtLine === null,
    recognized: Object.values(reported).some((f) => f.state !== "absent"),
    reported
  });
}
function readPhilipsProperties(input, options = {}) {
  const o = limits3(options);
  if (typeof input === "string") {
    if (utf8Length(input) > o.maxBytes) throw new HealthImportError16("capacity");
    return parse(new TextEncoder().encode(input), o);
  }
  if (!(input instanceof Uint8Array) || !(input.buffer instanceof ArrayBuffer))
    throw new HealthImportError16("input");
  if (input.length > o.maxBytes) throw new HealthImportError16("capacity");
  return parse(new Uint8Array(input), o);
}
async function loadPhilipsProperties(input, inputOptions, signal) {
  const options = {
    ...inputOptions,
    source: createSource(inputOptions.source)
  }, o = limits3(options);
  if (options.source.transport !== "file") throw new HealthImportError16("input");
  const session = createOwnedFileSession(
    input,
    {
      open: options.open,
      timeoutMs: options.timeoutMs,
      closeTimeoutMs: options.closeTimeoutMs,
      initialize: async (native, life) => {
        checkImportAbort3(life);
        const size = importInteger7(
          native instanceof Uint8Array ? native.byteLength : native?.size,
          1,
          o.maxBytes
        );
        if (native instanceof Uint8Array)
          return readPhilipsProperties(native, o);
        const src = typeof Blob !== "undefined" && native instanceof Blob ? binaryFile2(native) : native;
        if (!src || typeof src.read !== "function")
          throw new HealthImportError16("input");
        const source = { size, read: src.read.bind(src) };
        const bytes = await fileBytes2(source, 0, size, life);
        return readPhilipsProperties(bytes, o);
      }
    },
    signal
  );
  let data;
  try {
    await session.ready;
    data = session.state();
  } catch (e) {
    await session.close();
    throw e;
  }
  const close = await session.close();
  return {
    source: options.source,
    data,
    close,
    complete: data.syntaxComplete && !close.forced
  };
}
function philipsPropertiesDevice(inputOptions) {
  const options = {
    ...inputOptions,
    source: createSource(inputOptions.source)
  };
  limits3(options);
  if (options.source.transport !== "file" || typeof options.open !== "function")
    throw new HealthImportError16("input");
  const routes = {
    profile: {
      read: async (c) => c.reading,
      select: (r) => r.data
    }
  };
  return pullDevice({
    id: "philips-prs1:properties",
    transport: "file",
    routes,
    isDone: () => true,
    connect: async (input, signal) => {
      const reading = await loadPhilipsProperties(input, options, signal);
      if (!reading.complete) throw new HealthImportError16("format");
      let closed = false;
      return {
        reading,
        get closed() {
          return closed;
        },
        metadata: () => reading.data,
        async close() {
          closed = true;
        }
      };
    }
  });
}

// src/integrations/philips-pap/sessions.ts
import {
  HealthImportError as HealthImportError17,
  importInteger as importInteger8,
  checkImportAbort as checkImportAbort4
} from "./binary.js";

// src/integrations/philips-pap/device.ts
function connectPhilipsPrs1(input, inputOptions, signal) {
  return ownedPrs1Connection(input, inputOptions, signal, (reading) => reading);
}
function philipsPrs1Device(inputOptions) {
  const options = {
    ...inputOptions,
    expected: prs1Selector(inputOptions.expected),
    source: createSource(inputOptions.source)
  };
  const routes = {
    profile: {
      read: (c) => c.read(),
      select: (r) => r.chunk
    }
  };
  return pullDevice({
    id: "philips-prs1:selected-file",
    transport: "file",
    connect: (input, signal) => connectPhilipsPrs1(input, options, signal),
    routes,
    isDone: (r) => r.done
  });
}

// src/integrations/philips-pap/sessions.ts
var optionKeys = /* @__PURE__ */ new Set([
  "anchorPaths",
  "paths",
  "clock",
  "signal",
  "parser",
  "timeoutMs",
  "closeTimeoutMs",
  "operationTimeoutMs",
  "maxFiles",
  "maxChunks",
  "maxNativeBytes",
  "maxReportRecords",
  "maxSettings",
  "maxAssociations",
  "maxComparisons"
]);
var parserRanges = Object.freeze({
  maxFileBytes: [0, Number.MAX_SAFE_INTEGER],
  maxChunks: [1, 1e6],
  maxChunkBytes: [18, 65535],
  maxHeaderBytes: [16, 4096],
  maxSignals: [0, 255],
  maxHeaderEntries: [0, 255]
});
function own(input, keys) {
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw new HealthImportError17("input");
  for (const key of Reflect.ownKeys(input))
    if (typeof key !== "string" || !keys.has(key) || !Object.getOwnPropertyDescriptor(input, key)?.enumerable || input[key] === void 0)
      throw new HealthImportError17("input");
}
function preparePhilipsSessions(host, input) {
  own(input, optionKeys);
  if (input.clock !== "shared-device-reported-seconds" || !Array.isArray(input.anchorPaths) || !input.anchorPaths.length || input.paths !== void 0 && !Array.isArray(input.paths))
    throw new HealthImportError17("input");
  const maxFiles = importInteger8(input.maxFiles ?? 128, 1, 2048), maxChunks = importInteger8(input.maxChunks ?? 4096, 1, 65536), maxNativeBytes = importInteger8(
    input.maxNativeBytes ?? 16 * 1024 ** 2,
    1,
    128 * 1024 ** 2
  ), maxReportRecords = importInteger8(
    input.maxReportRecords ?? 65536,
    1,
    262144
  ), maxSettings = importInteger8(input.maxSettings ?? 65536, 1, 262144), maxAssociations = importInteger8(input.maxAssociations ?? 65536, 1, 1e6), maxComparisons = importInteger8(
    input.maxComparisons ?? 1e6,
    1,
    1e7
  ), timeoutMs = importInteger8(input.timeoutMs ?? 5e3, 1, 3e5), closeTimeoutMs = importInteger8(input.closeTimeoutMs ?? 2e3, 1, 3e4), operationTimeoutMs = importInteger8(
    input.operationTimeoutMs ?? 3e4,
    1,
    3e5
  );
  if (input.anchorPaths.length + (input.paths?.length ?? 0) > maxFiles)
    throw new HealthImportError17("capacity");
  const anchorPaths = Object.freeze([...input.anchorPaths]), paths = Object.freeze([...input.paths ?? []]), all = [...anchorPaths, ...paths], inventory = new Map(host.inventory.map((f) => [f.path, f]));
  if (all.length > maxFiles) throw new HealthImportError17("capacity");
  if (new Set(all).size !== all.length) throw new HealthImportError17("input");
  let machinePath, total = 0;
  for (const [i, path] of all.entries()) {
    const file = inventory.get(path);
    if (typeof path !== "string" || !file || file.kind !== "prs1-chunks" || !file.size || file.machinePath === void 0 || file.extension === void 0 || (i < anchorPaths.length ? ![0, 1].includes(file.extension) : ![2, 5, 6].includes(file.extension)))
      throw new HealthImportError17("input");
    if (machinePath === void 0) machinePath = file.machinePath;
    if (file.machinePath.toLowerCase() !== machinePath.toLowerCase())
      throw new HealthImportError17("input");
    total += file.size;
    if (!Number.isSafeInteger(total) || total > maxNativeBytes)
      throw new HealthImportError17("capacity");
  }
  const parser = { ...input.parser };
  if (input.parser !== void 0) {
    own(input.parser, new Set(Object.keys(parserRanges)));
    for (const [key, value2] of Object.entries(input.parser)) {
      const range = parserRanges[key];
      importInteger8(value2, range[0], range[1]);
    }
  }
  for (const path of all)
    if (inventory.get(path).size > (parser.maxFileBytes ?? maxNativeBytes))
      throw new HealthImportError17("capacity");
  return Object.freeze({
    input: Object.freeze({
      ...input,
      anchorPaths,
      paths,
      parser: Object.freeze(parser)
    }),
    anchorPaths,
    paths,
    clock: input.clock,
    signal: input.signal,
    parser: Object.freeze(parser),
    maxFiles,
    maxChunks,
    maxNativeBytes,
    maxReportRecords,
    maxSettings,
    maxAssociations,
    maxComparisons,
    timeoutMs,
    closeTimeoutMs,
    operationTimeoutMs,
    machinePath,
    all: Object.freeze(all)
  });
}
function anchor(path, chunk, report, profile) {
  const h = chunk.header, issues = [], masks = [];
  const base = {
    id: JSON.stringify([path, chunk.index]),
    path,
    chunkIndex: chunk.index,
    sessionIdRaw: h.sessionId,
    family: h.family,
    familyVersion: h.familyVersion,
    fileVersion: h.fileVersion,
    profile,
    report,
    issues,
    overlappingAnchorIds: []
  };
  if (!report)
    return { ...base, startRawSeconds: null, endRawSeconds: null, masks };
  if (!report.timeline.relativeOffsetsComplete)
    issues.push("unresolved-report-clock");
  let onCount = 0, offCount = 0, end = null, pending = null;
  for (const rec of report.records) {
    if (rec.kind === "equipment-on") {
      onCount++;
      if (rec.index !== 0) issues.push("equipment-sequence");
    }
    if (rec.kind === "equipment-on-candidate")
      issues.push("equipment-sequence");
    if (rec.kind === "equipment-off" || rec.kind === "mask-on" || rec.kind === "mask-off") {
      const t = rec.relativeSeconds;
      if (t === null || !Number.isSafeInteger(t) || t < 0) {
        if (!issues.includes("unresolved-report-clock"))
          issues.push("unresolved-report-clock");
        continue;
      }
      if (rec.kind === "equipment-off") {
        offCount++;
        end = t;
        if (pending) issues.push("mask-sequence");
      } else if (rec.kind === "mask-on") {
        if (pending || offCount) issues.push("mask-sequence");
        pending = { index: rec.index, time: t };
      } else if (!pending || offCount || t <= pending.time)
        issues.push("mask-sequence");
      else {
        masks.push(
          Object.freeze({
            onRecordIndex: pending.index,
            offRecordIndex: rec.index,
            startRawSeconds: h.timestampSeconds + pending.time,
            endRawSeconds: h.timestampSeconds + t
          })
        );
        pending = null;
      }
    }
  }
  if (onCount !== 1 || offCount !== 1) issues.push("equipment-sequence");
  if (pending) issues.push("mask-sequence");
  if (end === null || end <= 0) issues.push("nonpositive-equipment-span");
  if (end !== null && report.records.some(
    (r) => "relativeSeconds" in r && r.relativeSeconds !== null && r.relativeSeconds > end
  ))
    issues.push("record-outside-equipment");
  const candidateEnd = end === null ? null : h.timestampSeconds + end;
  if (candidateEnd !== null && (candidateEnd > 4294967295 || masks.some(
    (m) => m.endRawSeconds > candidateEnd || m.startRawSeconds < h.timestampSeconds
  )))
    issues.push(
      candidateEnd > 4294967295 ? "timestamp-word-overflow" : "mask-sequence"
    );
  return {
    ...base,
    startRawSeconds: issues.length ? null : h.timestampSeconds,
    endRawSeconds: issues.length ? null : candidateEnd,
    masks: Object.freeze(masks)
  };
}
var format = (c) => JSON.stringify([c.fileVersion, c.family, c.familyVersion]);
var nativeKey = (c) => JSON.stringify([c.fileVersion, c.family, c.familyVersion, c.sessionIdRaw]);
async function collectPhilipsSessions(host, input) {
  const o = preparePhilipsSessions(host, input), source = createSource(host.source), inventory = new Map(host.inventory.map((f) => [f.path, f])), life = new AbortController();
  let timedOut = false;
  const abort = () => life.abort();
  o.signal?.addEventListener("abort", abort, { once: true });
  if (o.signal?.aborted) abort();
  const until = performance.now() + o.operationTimeoutMs, timer = setTimeout(() => {
    timedOut = true;
    life.abort();
  }, o.operationTimeoutMs);
  const check = () => {
    if (timedOut || performance.now() >= until) {
      timedOut = true;
      life.abort();
      throw new HealthImportError17("deadline");
    }
    checkImportAbort4(life.signal);
  };
  let nativeBytes = 0, chunks = 0, reportRecords = 0, settings = 0, comparisons = 0, links = 0;
  const compare = () => {
    check();
    if (++comparisons > o.maxComparisons)
      throw new HealthImportError17("capacity");
  };
  const link = (n = 1) => {
    if (links + n > o.maxAssociations) throw new HealthImportError17("capacity");
    links += n;
  };
  const files = [], anchors = [], details = [];
  const selectedAnchors = new Set(o.anchorPaths);
  try {
    for (const path of o.all) {
      check();
      if (chunks >= o.maxChunks) throw new HealthImportError17("capacity");
      const file = inventory.get(path), readings = [];
      const c = connectPhilipsPrs1(
        void 0,
        {
          ...o.parser,
          source: host.sourceFor(path),
          open: (_, signal) => host.open(path, signal),
          expected: { extension: file.extension },
          consistency: "per-chunk",
          timeoutMs: o.timeoutMs,
          closeTimeoutMs: o.closeTimeoutMs
        },
        life.signal
      );
      let close;
      try {
        await c.ready;
        check();
        let done = false;
        while (!done) {
          check();
          if (chunks >= o.maxChunks) throw new HealthImportError17("capacity");
          const remaining = o.maxNativeBytes - nativeBytes, meta = c.metadata();
          if (meta.nextOffset >= meta.bytes) break;
          const r = await c.read();
          check();
          done = r.done;
          if (!r.chunk) continue;
          if (r.chunk.raw.length > remaining)
            throw new HealthImportError17("capacity");
          nativeBytes += r.chunk.raw.length;
          chunks++;
          readings.push(r);
          if (selectedAnchors.has(path)) {
            const h = r.chunk.header, key = `f${h.family}v${h.familyVersion}`, kind = file.extension === 0 ? "compliance" : "summary";
            const known4 = Object.hasOwn(philipsReportProfiles, key) ? key : null, spec = known4 === null ? null : philipsReportProfiles[known4];
            let report = null, profile = null;
            if (spec && h.fileVersion === spec.fileVersion && h.headerType === spec.headerType && spec.kinds.includes(kind)) {
              profile = known4;
              report = decodePhilipsReport(kind, known4, r.chunk, {
                maxRecords: Math.min(65535, o.maxReportRecords - reportRecords),
                maxSettings: Math.min(32767, o.maxSettings - settings)
              });
              reportRecords += report.records.length;
              settings += report.settingsEntries;
            }
            const a = anchor(path, r.chunk, report, profile);
            if (!report) a.issues.push("unsupported-report-format");
            anchors.push(a);
          } else details.push({ path, chunk: r.chunk });
        }
      } finally {
        close = await c.close();
      }
      check();
      if (close.forced) throw new HealthImportError17("input");
      files.push(
        Object.freeze({
          file,
          source: host.sourceFor(path),
          readings: Object.freeze(readings),
          close: Object.freeze({ forced: false })
        })
      );
    }
    const formats = /* @__PURE__ */ new Map(), buckets = /* @__PURE__ */ new Map();
    for (const a of anchors) {
      const k = nativeKey(a);
      if (!buckets.has(k))
        buckets.set(k, {
          all: [],
          valid: [],
          prefix: [],
          ids: [],
          unresolved: false
        });
      buckets.get(k).all.push(a);
      if (a.startRawSeconds !== null && a.endRawSeconds !== null) {
        const f = format(a);
        if (!formats.has(f)) formats.set(f, []);
        formats.get(f).push(a);
      }
    }
    for (const group of formats.values()) {
      group.sort((a, b) => a.startRawSeconds - b.startRawSeconds);
      for (let i = 0; i < group.length; i++)
        for (let j = i + 1; j < group.length; j++) {
          compare();
          if (group[j].startRawSeconds >= group[i].endRawSeconds) break;
          link(2);
          for (const [a, b] of [
            [group[i], group[j]],
            [group[j], group[i]]
          ]) {
            a.overlappingAnchorIds.push(b.id);
            if (!a.issues.includes("overlapping-anchor"))
              a.issues.push("overlapping-anchor");
          }
        }
    }
    for (const bucket of buckets.values()) {
      check();
      bucket.ids = Object.freeze(bucket.all.map((a) => a.id));
      link(bucket.ids.length);
      bucket.valid = bucket.all.filter((a) => a.startRawSeconds !== null && a.endRawSeconds !== null).sort((a, b) => a.startRawSeconds - b.startRawSeconds);
      bucket.unresolved = bucket.valid.length !== bucket.all.length;
      let end = -1;
      bucket.prefix = bucket.valid.map(
        (a) => end = Math.max(end, a.endRawSeconds)
      );
    }
    const associations = [], competing = /* @__PURE__ */ new Map();
    for (const detail of details) {
      check();
      const h = detail.chunk.header, k = nativeKey({ ...h, sessionIdRaw: h.sessionId }), bucket = buckets.get(k), matched = [];
      if (bucket) {
        let low = 0, high = bucket.valid.length;
        while (low < high) {
          compare();
          const mid = low + high >>> 1;
          if (bucket.valid[mid].startRawSeconds <= h.timestampSeconds)
            low = mid + 1;
          else high = mid;
        }
        for (let i = low - 1; i >= 0 && bucket.prefix[i] > h.timestampSeconds; i--) {
          compare();
          const a2 = bucket.valid[i];
          if (a2.endRawSeconds > h.timestampSeconds) matched.push(a2);
        }
      }
      const nominal = h.interval?.nominalDurationSeconds ?? null, nominalEnd = nominal === null ? null : h.timestampSeconds + nominal;
      const profile = `f${h.family}v${h.familyVersion}`, eventSpec = Object.hasOwn(philipsEventProfiles, profile) ? philipsEventProfiles[profile] : null;
      const supportedRole = h.extension === 2 ? eventSpec !== null && eventSpec.headerType === h.headerType && eventSpec.fileVersion === h.fileVersion : h.headerType === 1 && h.interval !== null && h.interval.seconds > 0;
      let status = !bucket ? "unmatched" : !matched.length ? bucket.unresolved ? "anchor-unresolved" : "outside-anchor" : matched.length > 1 || matched.some((a2) => a2.overlappingAnchorIds.length) ? "ambiguous" : bucket.unresolved ? "anchor-unresolved" : nominalEnd !== null && (nominalEnd > matched[0].endRawSeconds || nominalEnd > 4294967295) ? "nominal-extent-outside-anchor" : "associated";
      if (!supportedRole) status = "unsupported-role-layout";
      link(matched.length);
      const a = {
        path: detail.path,
        chunkIndex: detail.chunk.index,
        sessionIdRaw: h.sessionId,
        family: h.family,
        familyVersion: h.familyVersion,
        fileVersion: h.fileVersion,
        extension: h.extension,
        reportedOriginWord: h.timestampSeconds,
        status,
        nativeAnchorIds: bucket?.ids ?? Object.freeze([]),
        anchorIds: Object.freeze(matched.map((a2) => a2.id)),
        nominalDurationSeconds: nominal,
        nominalEndRawSeconds: nominalEnd,
        verifiedDurationSeconds: null,
        competingChunks: []
      };
      associations.push(a);
      if (status === "associated") {
        const key = JSON.stringify([
          a.anchorIds[0],
          h.extension,
          h.timestampSeconds
        ]);
        if (!competing.has(key)) competing.set(key, []);
        competing.get(key).push(a);
      }
    }
    for (const group of competing.values())
      if (group.length > 1)
        for (const a of group) {
          a.status = "competing-support";
          for (const b of group)
            if (a !== b) {
              compare();
              link();
              a.competingChunks.push(
                Object.freeze({ path: b.path, chunkIndex: b.chunkIndex })
              );
            }
        }
    check();
    return Object.freeze({
      kind: "philips-session-report",
      source,
      clock: Object.freeze({
        model: "host-declared-shared-device-reported-seconds",
        unit: "s",
        epoch: null
      }),
      scope: Object.freeze({
        machinePath: o.machinePath,
        anchorPaths: o.anchorPaths,
        paths: o.paths
      }),
      files: Object.freeze(files),
      anchors: Object.freeze(
        anchors.map(
          (a) => Object.freeze({
            ...a,
            issues: Object.freeze([...new Set(a.issues)]),
            overlappingAnchorIds: Object.freeze(a.overlappingAnchorIds)
          })
        )
      ),
      associations: Object.freeze(
        associations.map(
          (a) => Object.freeze({
            ...a,
            competingChunks: Object.freeze(a.competingChunks)
          })
        )
      ),
      complete: true,
      allDetailsAssociated: associations.length > 0 && associations.every((a) => a.status === "associated"),
      counts: Object.freeze({
        nativeBytes,
        chunks,
        reportRecords,
        settings,
        comparisons,
        links
      })
    });
  } catch (error) {
    if (timedOut) throw new HealthImportError17("deadline");
    throw error;
  } finally {
    clearTimeout(timer);
    o.signal?.removeEventListener("abort", abort);
  }
}
function philipsSessionsDevice(options) {
  const source = createSource(options.source), load = options.load;
  if (source.transport !== "file" || typeof load !== "function")
    throw new HealthImportError17("input");
  const routes = {
    profile: {
      read: (c) => c.read(),
      select: (r) => r
    }
  };
  return pullDevice({
    id: "philips-prs1:sessions:selected-card",
    transport: "file",
    routes,
    isDone: () => true,
    connect: async (_, signal) => {
      let report = await load(signal);
      checkImportAbort4(signal);
      if (!report.complete || report.files.some((f) => f.close.forced) || Object.keys(source).some(
        (k) => source[k] !== report.source[k]
      ))
        throw new HealthImportError17("input");
      let closed = false, read = false;
      return {
        get closed() {
          return closed;
        },
        metadata() {
          if (!report || closed) throw new LocalDeviceError("closed");
          return report;
        },
        async read() {
          if (!report || closed || read) throw new LocalDeviceError("closed");
          read = true;
          return report;
        },
        async close() {
          closed = true;
          report = void 0;
          return { forced: false };
        }
      };
    }
  });
}

// src/integrations/philips-pap/card.ts
import {
  HealthImportError as HealthImportError18,
  importInteger as importInteger9,
  utf8Length as utf8Length2,
  checkImportAbort as checkImportAbort5,
  fileBytes as fileBytes3,
  binaryFile as binaryFile3
} from "./binary.js";
function relative(value2, max) {
  if (typeof value2 !== "string" || !value2.length || utf8Length2(value2) > max || /[\x00-\x1f\x7f\\:"<>|?*]/.test(value2) || value2.startsWith("/"))
    throw new HealthImportError18("input");
  const parts = value2.split("/");
  if (parts.length > 64 || parts.some(
    (p) => !p || p === "." || p === ".." || p.endsWith(".") || p.endsWith(" ") || utf8Length2(p) > 255
  ))
    throw new HealthImportError18("input");
  return value2;
}
function classify(path, size) {
  const base = {
    path,
    size,
    availability: size ? "present" : "empty"
  };
  const props = /^(?:(.*)\/)?(properties|prop)\.(txt|bak|bin)$/i.exec(path);
  if (props && (props[3].toLowerCase() !== "bin" || props[2].toLowerCase() === "prop")) {
    const suffix = props[3].toLowerCase();
    return Object.freeze({
      ...base,
      kind: suffix === "bin" ? "properties-encrypted" : suffix === "bak" ? "properties-backup" : "properties-text",
      machinePath: props[1] ?? ""
    });
  }
  const chunk = /^(?:(.*)\/)?(p[0-9]+)\/([0-9a-f]+)\.([0-9]{3}|b[0-9]{2})$/i.exec(path);
  const encrypted = chunk?.[4].toLowerCase().startsWith("b") ?? false;
  const extension = chunk ? Number(encrypted ? chunk[4].slice(1) : chunk[4]) : NaN;
  if (chunk && extension <= 255)
    return Object.freeze({
      ...base,
      kind: encrypted ? "encrypted-chunks" : "prs1-chunks",
      machinePath: chunk[1] ?? "",
      patientDirectory: chunk[2],
      filenameSession: chunk[3],
      extension
    });
  return Object.freeze({ ...base, kind: "unknown" });
}
function createPhilipsCard(input, configuration) {
  const options = { ...configuration }, source = createSource(options.source);
  if (source.transport !== "file") throw new HealthImportError18("input");
  const maxFiles = importInteger9(options.maxFiles ?? 1e4, 1, 1e5), maxPath = importInteger9(options.maxPathBytes ?? 512, 32, 4096), maxTotal = importInteger9(
    options.maxTotalBytes ?? 64 * 1024 ** 3,
    1,
    2 ** 48
  ), maxFile = importInteger9(
    options.maxFileBytes ?? 8 * 1024 ** 3,
    1,
    Number.MAX_SAFE_INTEGER
  );
  if (!Array.isArray(input) || input.length > maxFiles)
    throw new HealthImportError18("capacity");
  const prefix = options.rootPrefix === void 0 ? "" : relative(options.rootPrefix, maxPath) + "/";
  const entries = /* @__PURE__ */ new Map(), folded = /* @__PURE__ */ new Map();
  let totalBytes = 0;
  for (const file of input) {
    if (!file || typeof file.open !== "function")
      throw new HealthImportError18("input");
    const original = relative(file.path, maxPath);
    if (prefix && !original.startsWith(prefix))
      throw new HealthImportError18("input");
    const path = relative(original.slice(prefix.length), maxPath), key = path.toLowerCase();
    if (folded.has(key)) throw new HealthImportError18("input");
    folded.set(key, path);
    const size = importInteger9(file.size, 0, maxFile);
    totalBytes += size;
    if (!Number.isSafeInteger(totalBytes) || totalBytes > maxTotal)
      throw new HealthImportError18("capacity");
    entries.set(path, {
      item: classify(path, size),
      open: file.open.bind(file)
    });
  }
  for (const entry of entries.values()) {
    if (entry.item.kind !== "properties-text") continue;
    const candidate = entry.item.path.slice(0, -3) + "bak";
    const exact = folded.get(candidate.toLowerCase());
    entry.item = Object.freeze({
      ...entry.item,
      backupCandidates: Object.freeze(exact === void 0 ? [] : [exact])
    });
  }
  const inventory = Object.freeze(
    [...entries.values()].map((e) => e.item).sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0)
  );
  const grouped = /* @__PURE__ */ new Map();
  for (const item of inventory) {
    if (item.machinePath === void 0) continue;
    const key = item.machinePath.toLowerCase();
    if (!grouped.has(key))
      grouped.set(key, {
        path: item.machinePath,
        properties: [],
        recordings: []
      });
    const g = grouped.get(key);
    if (item.kind.startsWith("properties-")) g.properties.push(item);
    else g.recordings.push(item);
  }
  const machines = Object.freeze(
    [...grouped.values()].map(
      (g) => Object.freeze({
        ...g,
        association: "same-selected-directory-only",
        properties: Object.freeze(g.properties),
        recordings: Object.freeze(g.recordings)
      })
    )
  );
  const leases = /* @__PURE__ */ new Set();
  function selected(path) {
    const file = entries.get(path);
    if (!file || !file.item.size) throw new HealthImportError18("input");
    return file;
  }
  const sourceFor = (path) => createSource({
    ...source,
    connectionId: JSON.stringify([source.connectionId, path])
  });
  function opener(file, headerOnly = false) {
    return async (_input, signal) => {
      checkImportAbort5(signal);
      if (leases.has(file.item.path)) throw new HealthImportError18("input");
      leases.add(file.item.path);
      let owned, closing;
      const close = () => closing ??= Promise.resolve().then(async () => {
        const receipt = await owned?.close?.();
        if (receipt && typeof receipt === "object" && "forced" in receipt && receipt.forced !== false)
          throw new HealthImportError18("input");
        leases.delete(file.item.path);
      });
      try {
        owned = await file.open(signal);
        if (!owned || !("input" in owned) || owned.close !== void 0 && typeof owned.close !== "function")
          throw new HealthImportError18("input");
        const native = owned.input, size = native instanceof Uint8Array ? native.byteLength : native?.size;
        if (size !== file.item.size) throw new HealthImportError18("format");
        let input2 = native;
        if (headerOnly) {
          let range;
          if (native instanceof Uint8Array) {
            if (!(native.buffer instanceof ArrayBuffer))
              throw new HealthImportError18("input");
            range = {
              size,
              async read(offset, length, life) {
                checkImportAbort5(life);
                return new Uint8Array(native.subarray(offset, offset + length));
              }
            };
          } else
            range = typeof Blob !== "undefined" && native instanceof Blob ? binaryFile3(native) : native;
          if (!range || typeof range.read !== "function")
            throw new HealthImportError18("input");
          const read = range.read.bind(range);
          input2 = {
            size,
            read: (offset, length, life) => fileBytes3({ size, read }, offset, length, life)
          };
        }
        return { input: input2, close };
      } catch (e) {
        if (owned && typeof owned.close === "function") await close();
        else if (!owned || owned.close === void 0)
          leases.delete(file.item.path);
        throw e instanceof HealthImportError18 ? e : new HealthImportError18("input");
      }
    };
  }
  function propertiesFile(path, maxBytes = 1048576) {
    const file = selected(path);
    if (file.item.kind !== "properties-text" && file.item.kind !== "properties-backup")
      throw new HealthImportError18("unsupported");
    importInteger9(maxBytes, 1, 16777216);
    if (file.item.size > maxBytes) throw new HealthImportError18("capacity");
    return file;
  }
  function recording(path, settings) {
    const file = selected(path);
    if (file.item.kind !== "prs1-chunks")
      throw new HealthImportError18("unsupported");
    const pins = prs1Selector(settings.expected);
    if (pins.extension !== void 0 && pins.extension !== file.item.extension)
      throw new HealthImportError18("input");
    return {
      file,
      expected: {
        ...pins,
        extension: file.item.extension
      }
    };
  }
  const sessionHost = Object.freeze({
    source,
    inventory,
    sourceFor,
    open: async (path, signal) => {
      const { file } = recording(path, {});
      return opener(file)(void 0, signal);
    }
  });
  return Object.freeze({
    /** Explicit selected anchors/details,strict all-chunk CRC/EOF/cleanup and native-header/time evidence. No implicit scan,owner assignment or filename-ID joins. */
    sessions(settings) {
      return collectPhilipsSessions(sessionHost, settings);
    },
    /** Familiar finite getProfile/native api,with paths and common-clock assertion pinned at registration for worker/HTTP use. */
    sessionsDevice(settings) {
      const pinned = preparePhilipsSessions(sessionHost, settings).input;
      if (Object.hasOwn(settings, "signal"))
        throw new HealthImportError18("input");
      return philipsSessionsDevice({
        source,
        load: (signal) => collectPhilipsSessions(sessionHost, { ...pinned, signal })
      });
    },
    source,
    inventory,
    machines,
    totalBytes,
    /** Exact selected .002 native event profile;no automatic properties/session or clinical code-system lookup. */
    eventsDevice(path, profile, settings = {}) {
      const { file, expected } = recording(path, settings);
      return philipsEventsDevice(profile, {
        ...settings,
        expected,
        source: sourceFor(path),
        open: opener(file)
      });
    },
    /** Exact .000/.001 selected report;reported settings do not acquire physiological getter aliases. */
    reportsDevice(path, kind, profile, settings = {}) {
      const { file, expected } = recording(path, settings);
      return philipsReportsDevice(kind, profile, {
        ...settings,
        expected,
        source: sourceFor(path),
        open: opener(file)
      });
    },
    /** Exact selected plaintext TXT/BAK only. Malformed prefix and forced cleanup are returned with complete:false. */
    async properties(path, settings = {}) {
      const pinned = { ...settings }, file = propertiesFile(path, pinned.maxBytes);
      return {
        file: file.item,
        ...await loadPhilipsProperties(
          void 0,
          { ...pinned, source: sourceFor(path), open: opener(file) },
          pinned.signal ?? new AbortController().signal
        )
      };
    },
    /** Same properties through common getProfile(),with host-pinned path and no remote path access. */
    propertiesDevice(path, settings = {}) {
      const file = propertiesFile(path, settings.maxBytes);
      return philipsPropertiesDevice({
        ...settings,
        source: sourceFor(path),
        open: opener(file)
      });
    },
    /** One header-only inspection;caller may explicitly choose decimal/hex filename comparison. No properties/body reads. */
    async inspect(path, settings = {}) {
      const pinned = { ...settings, expected: prs1Selector(settings.expected) }, { file, expected } = recording(path, pinned);
      const radix = pinned.filenameRadix ?? null;
      if (radix !== null && radix !== 10 && radix !== 16)
        throw new HealthImportError18("input");
      const fileSource = sourceFor(path), connection = connectPhilipsPrs1(
        void 0,
        { ...pinned, expected, source: fileSource, open: opener(file, true) },
        pinned.signal ?? new AbortController().signal
      );
      let metadata;
      try {
        await connection.ready;
        metadata = connection.metadata();
      } catch (e) {
        await connection.close();
        throw e;
      }
      const close = await connection.close(), stem = file.item.filenameSession, syntax = radix === 10 ? /^[0-9]{1,10}$/ : /^[0-9a-f]{1,8}$/i;
      const value2 = radix !== null && syntax.test(stem) ? parseInt(stem, radix) : NaN;
      const filenameFirstSession = Number.isSafeInteger(value2) && value2 <= 4294967295 && metadata.firstHeader ? value2 === metadata.firstHeader.sessionId ? "same-numeric-value" : "different-numeric-value" : "unresolved";
      return {
        file: file.item,
        source: fileSource,
        metadata,
        filenameRadix: radix,
        filenameFirstSession,
        close
      };
    },
    /** Familiar finite chunk getter,exact file+extension pinned at registration;session stem and reported identity are never implicitly enforced. */
    device(path, settings = {}) {
      const { file, expected } = recording(path, settings);
      return philipsPrs1Device({
        ...settings,
        expected,
        source: sourceFor(path),
        open: opener(file)
      });
    },
    /** Exact card-selected .005/.006 signals through the same file lease/owner. Profile/mode/extension are explicit host registration choices. */
    signalsDevice(path, kind, profile, settings = {}) {
      const { file, expected } = recording(path, settings);
      return philipsSignalsDevice(kind, profile, {
        ...settings,
        expected,
        source: sourceFor(path),
        open: opener(file)
      });
    }
  });
}
export {
  connectPhilipsEvents,
  connectPhilipsPrs1,
  connectPhilipsReports,
  connectPhilipsSignals,
  createPhilipsCard,
  loadPhilipsProperties,
  openPhilipsPrs1,
  philipsAsvSettingCodes,
  philipsEventProfiles,
  philipsEvents,
  philipsEventsDevice,
  philipsPropertiesDevice,
  philipsPrs1Device,
  philipsReportProfiles,
  philipsReportSettingCodes,
  philipsReportsDevice,
  philipsSessionsDevice,
  philipsSignalProfiles,
  philipsSignalsDevice,
  philipsVentilatorSettingCodes,
  readPhilipsProperties
};
