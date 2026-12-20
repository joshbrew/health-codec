// src/integrations/ihe-pcd/types.ts
var PcdError = class extends Error {
  constructor(code) {
    super(`IHE PCD ${code}`);
    this.code = code;
    this.name = "PcdError";
  }
  code;
};
var pcdWaveformAttributeNames = [
  "samplePeriod",
  "sampleRate",
  "sampleCount",
  "measurementResolution",
  "numericResolution",
  "encoding",
  "dataRange",
  "filters",
  "sweepSpeed",
  "grid",
  "color",
  "scaleRange",
  "scaleRangeSize",
  "physiologicalRange"
];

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
function hl7Bytes(bytes, max) {
  if (!(bytes instanceof Uint8Array) || !(bytes.buffer instanceof ArrayBuffer))
    throw new Hl7V2Error("input");
  if (bytes.length > max) throw new Hl7V2Error("capacity");
  return bytes;
}
function split(value, separator, escape, max) {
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
    let fields;
    const limit2 = Math.min(perSegment, maxFields - total);
    if (limit2 < 1) throw new Hl7V2Error("capacity");
    if (!segments.length) {
      if (limit2 < 3) throw new Hl7V2Error("capacity");
      fields = [
        field2,
        chars,
        ...split(
          raw.slice(encodingEnd + 1),
          field2,
          delimiters.escape,
          limit2 - 2
        )
      ];
    } else fields = split(raw.slice(4), field2, delimiters.escape, limit2);
    total += fields.length;
    segments.push(Object.freeze({ name, raw, fields: Object.freeze(fields) }));
    start = end + 1;
  }
  const f = segments[0].fields;
  if ([f[8], f[9], f[10], f[11]].some((v) => !v || v === '""'))
    throw new Hl7V2Error("format");
  const version = split(f[11], delimiters.component, delimiters.escape, 64)[0];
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
function split2(s, delimiter, escape, max = 1024) {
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
    components: split2(s, sub ? d.subcomponent : d.component, d.escape)
  });
}
function single(s, d) {
  if (split2(s, d.repetition, d.escape).length !== 1) fail("unsupported");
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
function patientIdentifier(s, d) {
  const c = composite(s, d), f = (i) => field(c.components[i]), h = (i) => field(c.components[i], (s2) => composite(s2, d, true));
  return Object.freeze({
    ...c,
    id: f(0),
    checkDigit: f(1),
    checkDigitScheme: f(2),
    assigningAuthority: h(3),
    identifierType: f(4),
    assigningFacility: h(5),
    effectiveDate: f(6),
    expirationDate: f(7),
    assigningJurisdiction: h(8),
    assigningAgency: h(9)
  });
}
var decimal = (s) => {
  if (s.length > 256 || !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(s))
    fail("format");
  return s;
};
var integer = (s) => {
  if (s.length > 256 || !/^[+-]?\d+$/.test(s)) fail("format");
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

// src/integrations/ihe-pcd/attributes.ts
var pcdWaveformAttributes = Object.freeze({
  samplePeriod: {
    identifier: "67981",
    refId: "MDC_ATTR_TIME_PD_SAMP",
    type: "NM"
  },
  sampleRate: {
    identifier: "68320",
    refId: "MDC_ATTR_SAMPLE_RATE",
    type: "NM"
  },
  sampleCount: {
    identifier: "68321",
    refId: "MDC_ATTR_SAMPLE_COUNT",
    type: "NM"
  },
  measurementResolution: {
    identifier: "67945",
    refId: "MDC_ATTR_SA_MSMT_RES",
    type: "NM"
  },
  numericResolution: {
    identifier: "67917",
    refId: "MDC_ATTR_NU_MSMT_RES",
    type: "NM"
  },
  encoding: { identifier: "68322", refId: "MDC_ATTR_WAV_ENCODING", type: "NM" },
  dataRange: { identifier: "68323", refId: "MDC_ATTR_DATA_RANGE", type: "NR" },
  filters: {
    identifier: "68162",
    refId: "MDC_ATTR_FILTER_LABEL_STRING",
    type: "ST"
  },
  sweepSpeed: {
    identifier: "67967",
    refId: "MDC_ATTR_SPD_SWEEP_DEFAULT",
    type: "NM"
  },
  grid: { identifier: "68324", refId: "MDC_ATTR_GRID_VIS", type: "NA" },
  color: { identifier: "68325", refId: "MDC_ATTR_VIS_COLOR", type: "NA" },
  scaleRange: {
    identifier: "68326",
    refId: "MDC_ATTR_SCALE_RANGE",
    type: "NR"
  },
  scaleRangeSize: {
    identifier: "68327",
    refId: "MDC_ATTR_SCALE_RANGE_SIZE",
    type: "NM"
  },
  physiologicalRange: {
    identifier: "68328",
    refId: "MDC_ATTR_PHYS_RANGE",
    type: "NR"
  }
});
for (const v of Object.values(pcdWaveformAttributes)) Object.freeze(v);
var pcdProfileOid = "1.3.6.1.4.1.19376.1.6.1.1.1";

// src/integrations/ihe-pcd/waveforms.ts
var phases = /* @__PURE__ */ new Set([
  "tpoint",
  "start",
  "continue",
  "end",
  "start-only",
  "present",
  "update",
  "start-implied",
  "end-implied"
]);
function attribute(o) {
  const found = Object.entries(pcdWaveformAttributes).filter(
    ([, a2]) => codeIs(populated(o.identifier), a2.identifier, "MDC")
  );
  if (found.length > 1) fail("ambiguous");
  if (!found.length) return;
  const [name, a] = found[0];
  const value = populated(o.value);
  if (value && value.kind !== a.type) fail("format");
  return name;
}
var isPcdAnnotation = (o) => {
  const v = populated(o.value);
  return v?.kind === "ST" && phases.has(v.text);
};
var numeric = (o) => {
  const v = o && populated(o.value);
  return v?.kind === "NM" ? v.decimal : void 0;
};
function waveforms(orders, observations) {
  const result = [];
  for (const order of orders) {
    if (!order.waveformKind) continue;
    const rows = order.observationIndices.map((i) => observations[i]), waves = rows.filter(
      (o) => o.path.level === "metric" && populated(o.value)?.kind === "NA"
    ), firstWave = waves[0]?.index ?? Infinity;
    const byKey = new Map(rows.map((o) => [o.path.key, o])), attributes = /* @__PURE__ */ new Map(), facets = /* @__PURE__ */ new Map(), children = /* @__PURE__ */ new Map(), conditionsCache = /* @__PURE__ */ new Map();
    for (const o of rows) {
      if (o.path.parts.length < 5) continue;
      const base = o.path.parts.slice(0, 4).join("."), parent = o.path.parts.slice(0, -1).join(".");
      if (!facets.has(base)) facets.set(base, []);
      facets.get(base).push(o.index);
      if (!children.has(parent)) children.set(parent, []);
      children.get(parent).push(o.index);
      const name = o.path.parts.length === 5 ? attribute(o) : void 0;
      if (!name) continue;
      if (o.path.parts[3] === "0") {
        if (o.index >= firstWave) fail("format");
      } else {
        const wave = byKey.get(base);
        if (!wave || populated(wave.value)?.kind !== "NA" || wave.index >= o.index)
          fail("format");
      }
      if (!attributes.has(base)) attributes.set(base, /* @__PURE__ */ new Map());
      const map = attributes.get(base);
      if (map.has(name)) fail("ambiguous");
      map.set(name, o.index);
    }
    for (const o of waves) {
      const value = populated(o.value);
      if (value?.kind !== "NA") return fail("format");
      for (const n of value.samples) integer(n);
      const globalKey = [...o.path.parts.slice(0, 3), "0"].join("."), global = attributes.get(globalKey) ?? /* @__PURE__ */ new Map(), local = attributes.get(o.path.key) ?? /* @__PURE__ */ new Map(), effective = new Map(global);
      if (local.has("samplePeriod") || local.has("sampleRate")) {
        effective.delete("samplePeriod");
        effective.delete("sampleRate");
      }
      if (local.has("measurementResolution") || local.has("numericResolution")) {
        effective.delete("measurementResolution");
        effective.delete("numericResolution");
      }
      for (const [k, i] of local) effective.set(k, i);
      const encodingIndex = effective.get("encoding"), encodingValue = encodingIndex === void 0 ? void 0 : numeric(observations[encodingIndex]);
      if (encodingIndex !== void 0 && (encodingValue === void 0 || !/^[+-]?(?:0+(?:\.0*)?|\.0+)$/.test(encodingValue)))
        fail("unsupported");
      const sampleCount = effective.get("sampleCount");
      if (sampleCount !== void 0) {
        const n = numeric(observations[sampleCount]);
        if (n !== void 0) {
          integer(n);
          if (BigInt(n) < 0n) fail("format");
        }
      }
      const resolutionIndex = effective.get("measurementResolution") ?? effective.get("numericResolution"), resolutionObservation = resolutionIndex === void 0 ? void 0 : observations[resolutionIndex];
      const resolution = Object.freeze(
        resolutionObservation ? {
          source: "attribute",
          observationIndex: resolutionIndex,
          value: field(numeric(resolutionObservation)),
          units: resolutionObservation.units
        } : {
          source: o.units.presence === "value" ? "waveform-units" : "absent",
          observationIndex: o.units.presence === "value" ? o.index : null,
          value: field(void 0),
          units: o.units
        }
      );
      const dataRangeIndex = effective.get("dataRange");
      let conditions = dataRangeIndex === void 0 ? [] : conditionsCache.get(dataRangeIndex) ?? [];
      if (dataRangeIndex !== void 0 && !conditionsCache.has(dataRangeIndex)) {
        const decoded = [];
        const range = observations[dataRangeIndex];
        for (const i of children.get(range.path.key) ?? []) {
          const c = observations[i], number = numeric(c), event = populated(c.identifier);
          if (number === void 0 || !event || populated(event.codingSystem) !== "MDC" && populated(event.alternateCodingSystem) !== "MDC")
            continue;
          integer(number);
          decoded.push(
            Object.freeze({ observationIndex: i, sampleValue: number, event })
          );
          if (decoded.length > 256) fail("capacity");
        }
        conditions = Object.freeze(decoded);
        conditionsCache.set(dataRangeIndex, conditions);
      }
      const attrIndices = [...global.values(), ...local.values()], conditionIndices = new Set(conditions.map((c) => c.observationIndex)), annotations = (facets.get(o.path.key) ?? []).filter(
        (i) => isPcdAnnotation(observations[i])
      );
      const annotationSet = new Set(annotations), attributeSet = new Set(attrIndices);
      const unrecognized = (facets.get(o.path.key) ?? []).filter(
        (i) => !attributeSet.has(i) && !conditionIndices.has(i) && !annotationSet.has(i)
      );
      const sampling = [
        effective.get("samplePeriod"),
        effective.get("sampleRate")
      ].filter(
        (i) => i !== void 0 && numeric(observations[i]) !== void 0
      );
      let timing;
      if (o.observationTime.presence === "value" && sampling.length)
        timing = {
          option: 1,
          start: o.observationTime,
          startSource: "obx-14",
          samplingAttributeIndices: Object.freeze(sampling)
        };
      else if (order.startTime.presence === "value" && sampling.length)
        timing = {
          option: 2,
          start: order.startTime,
          startSource: "obr-7",
          samplingAttributeIndices: Object.freeze(sampling)
        };
      else if (order.startTime.presence === "value" && order.endTime.presence === "value")
        timing = {
          option: 3,
          start: order.startTime,
          end: order.endTime,
          startSource: "obr-7"
        };
      else timing = { option: null, reason: "missing-timing" };
      result.push(
        Object.freeze({
          observationIndex: o.index,
          orderIndex: order.index,
          patientResultIndex: o.patientResultIndex,
          samples: value.samples,
          attributes: Object.freeze(Object.fromEntries(effective)),
          globalAttributeIndices: Object.freeze([...global.values()]),
          localAttributeIndices: Object.freeze([...local.values()]),
          unrecognizedFacetIndices: Object.freeze(unrecognized),
          encoding: Object.freeze({
            code: "0",
            source: encodingIndex === void 0 ? "default" : "obx",
            observationIndex: encodingIndex ?? null
          }),
          resolution,
          technicalConditions: Object.freeze(conditions),
          annotationIndices: Object.freeze(annotations),
          timing: Object.freeze(timing)
        })
      );
    }
  }
  return Object.freeze(result);
}

// src/integrations/ihe-pcd/config.ts
function pcdParseOptions(options = {}) {
  if (!options || typeof options !== "object" || Array.isArray(options) || options.signal !== void 0 && !(options.signal instanceof AbortSignal) || options.requireProfile !== void 0 && typeof options.requireProfile !== "boolean")
    fail("input");
  if (options.encoding !== void 0 && !["ascii", "utf-8", "iso-8859-1"].includes(options.encoding) || options.waveforms !== void 0 && !["decode", "preserve"].includes(options.waveforms))
    fail("input");
  const versions = options.allowedVersions ?? ["2.6"];
  if (!Array.isArray(versions) || !versions.length || versions.length > 3 || new Set(versions).size !== versions.length || versions.some((v) => !["2.5", "2.5.1", "2.6"].includes(v)))
    fail("input");
  return Object.freeze({
    ...options,
    allowedVersions: Object.freeze([...versions]),
    requireProfile: options.requireProfile ?? true,
    waveforms: options.waveforms ?? "decode",
    maxMessageBytes: limit(options.maxMessageBytes, 1048576, 16777216, 16),
    maxSegments: limit(options.maxSegments, 4096, 16384),
    maxFields: limit(options.maxFields, 65536, 1048576, 12),
    maxFieldsPerSegment: limit(options.maxFieldsPerSegment, 1024, 4096, 12),
    maxPatients: limit(options.maxPatients, 256, 1024),
    maxOrders: limit(options.maxOrders, 1024, 4096),
    maxSamples: limit(options.maxSamples, 65536, 262144),
    maxTotalSamples: limit(options.maxTotalSamples, 262144, 1048576)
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
  const components = () => split2(s, d.component, d.escape);
  if (type === "NM") return Object.freeze({ kind: "NM", decimal: decimal(s) });
  if (type === "NA") {
    const samples = split2(s, d.component, d.escape, maxSamples);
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

// src/integrations/ihe-pcd/codec.ts
function parsePcdReport(input, inputOptions = {}) {
  const options = pcdParseOptions(inputOptions);
  if (options.signal?.aborted) fail("aborted");
  const maxPatients = options.maxPatients, maxOrders = options.maxOrders, maxSamples = options.maxSamples, maxTotal = options.maxTotalSamples, versions = options.allowedVersions;
  let message;
  try {
    if (input instanceof Uint8Array) message = parseHl7V2(input, options);
    else {
      message = input;
      const max = limit(options.maxMessageBytes, 1048576, 16777216, 16);
      if (!message || !Object.isFrozen(message) || !(message.raw instanceof Uint8Array) || !(message.raw.buffer instanceof ArrayBuffer) || typeof message.text !== "string" || !Array.isArray(message.segments) || !message.header || !message.delimiters)
        fail("input");
      if (message.raw.length > max || message.segments.length > limit(options.maxSegments, 4096, 16384))
        fail("capacity");
      const per = limit(options.maxFieldsPerSegment, 1024, 4096, 12), total = limit(options.maxFields, 65536, 1048576, 12);
      let fields = 0;
      for (const segment of message.segments) {
        if (!Array.isArray(segment.fields) || segment.fields.some((f) => typeof f !== "string"))
          fail("input");
        fields += segment.fields.length;
        if (segment.fields.length > per || fields > total) fail("capacity");
      }
      if (options.encoding !== void 0 && options.encoding !== message.encoding)
        fail("unsupported");
    }
  } catch (e) {
    if (e instanceof Hl7V2Error)
      throw new PcdError(
        e.code === "capacity" ? "capacity" : e.code === "unsupported" ? "unsupported" : e.code === "input" ? "input" : "format"
      );
    throw e;
  }
  const d = message.delimiters, components = (s) => split2(s, d.component, d.escape), msh = message.segments[0];
  const type = components(message.header.messageType);
  if (type.length !== 3 || type[0] !== "ORU" || type[1] !== "R01" || type[2] !== "ORU_R01" || !versions.includes(components(message.header.version)[0]))
    fail("unsupported");
  const profiles = populated(
    field(
      msh.fields[20],
      (s) => split2(s, d.repetition, d.escape).map((s2) => entity(s2, d))
    )
  ) ?? [];
  const declared = profiles[0] && populated(profiles[0].universalId) === pcdProfileOid && populated(profiles[0].universalIdType) === "ISO";
  const profileStatus = declared ? "declared" : profiles.length ? "other" : "not-declared";
  if (options.requireProfile !== false && !declared) fail("profile");
  const patients = [], orders = [], observations = [], unmodeled = [], pathMaps = [];
  let patient, order, observation, totalSamples = 0, attachment = null;
  const makePatient = (pid, index) => {
    if (patients.length >= maxPatients) fail("capacity");
    const p = {
      index: patients.length,
      pidSegmentIndex: index,
      visitSegmentIndex: null,
      identifiers: field(
        pid?.fields[2],
        (s) => Object.freeze(
          split2(s, d.repetition, d.escape).map((s2) => patientIdentifier(s2, d))
        )
      ),
      orderIndices: [],
      participationSegmentIndices: []
    };
    patients.push(p);
    return p;
  };
  for (let segmentIndex = 1; segmentIndex < message.segments.length; segmentIndex++) {
    if (options.signal?.aborted) fail("aborted");
    const s = message.segments[segmentIndex], f = (n) => field(s.fields[n - 1]), fc = (n) => field(s.fields[n - 1], (v) => coded(v, d)), fe = (n) => field(s.fields[n - 1], (v) => entity(v, d));
    if (s.name === "PID") {
      if (patient && !patient.orderIndices.length) fail("format");
      patient = makePatient(s, segmentIndex);
      attachment = "patient";
      order = void 0;
      observation = void 0;
      continue;
    }
    if (s.name === "PV1") {
      if (!patient || order || patient.visitSegmentIndex !== null)
        fail("format");
      patient.visitSegmentIndex = segmentIndex;
      attachment = "patient";
      continue;
    }
    if (s.name === "OBR") {
      if (orders.length >= maxOrders) fail("capacity");
      patient ??= makePatient(void 0, null);
      const service = fc(4), c = populated(service), waveformKind = codeIs(c, "69121", "MDC") ? "continuous" : codeIs(c, "69122", "MDC") ? "noncontinuous" : null;
      order = {
        index: orders.length,
        segmentIndex,
        patientResultIndex: patient.index,
        setId: f(1),
        placerOrder: fe(2),
        fillerOrder: fe(3),
        service,
        startTime: f(7),
        endTime: f(8),
        resultStatus: f(25),
        waveformKind,
        annotationIndices: [],
        observationIndices: [],
        participationSegmentIndices: [],
        noteSegmentIndices: []
      };
      orders.push(order);
      patient.orderIndices.push(order.index);
      pathMaps.push(/* @__PURE__ */ new Map());
      attachment = "order";
      observation = void 0;
      continue;
    }
    if (s.name === "OBX") {
      if (!order || !patient) fail("format");
      const pathValue = populated(f(4));
      if (pathValue === void 0) fail("format");
      const path = pcdPath(pathValue), map = pathMaps[order.index];
      if (map.has(path.key)) fail("ambiguous");
      map.set(path.key, observations.length);
      const resultStatus = f(11);
      if (resultStatus.presence !== "value") fail("format");
      const valueType = f(2), kind = populated(valueType) ?? "", identifier = fc(3);
      if (populated(resultStatus) !== "X" && !kind) fail("format");
      if (identifier.presence !== "value") fail("format");
      const value = field(
        s.fields[4],
        (v) => observationValue(v, kind, d, maxSamples)
      );
      if (value.presence === "value" && value.value.kind === "NA") {
        totalSamples += value.value.samples.length;
        if (totalSamples > maxTotal) fail("capacity");
      }
      observation = {
        index: observations.length,
        segmentIndex,
        patientResultIndex: patient.index,
        orderIndex: order.index,
        setId: f(1),
        valueType,
        identifier,
        path,
        value,
        units: fc(6),
        referenceRange: f(7),
        abnormalFlags: field(
          s.fields[7],
          (v) => split2(v, d.repetition, d.escape)
        ),
        probability: f(9),
        natureOfAbnormalTest: field(
          s.fields[9],
          (v) => split2(v, d.repetition, d.escape)
        ),
        resultStatus: f(11),
        effectiveReferenceDate: f(12),
        accessChecks: f(13),
        observationTime: f(14),
        producer: fc(15),
        responsibleObserver: field(
          s.fields[15],
          (v) => composite(single(v, d), d)
        ),
        methods: field(
          s.fields[16],
          (v) => Object.freeze(
            split2(v, d.repetition, d.escape).map((v2) => coded(v2, d))
          )
        ),
        equipment: fe(18),
        analysisTime: f(19),
        sites: field(
          s.fields[19],
          (v) => Object.freeze(
            split2(v, d.repetition, d.escape).map((v2) => coded(v2, d))
          )
        ),
        participationSegmentIndices: [],
        noteSegmentIndices: [],
        effectiveTime: {
          field: field(void 0),
          source: "none",
          observationIndex: null
        },
        effectiveEquipment: { field: field(void 0), observationIndex: null }
      };
      observations.push(observation);
      attachment = "observation";
      order.observationIndices.push(observation.index);
      continue;
    }
    if (s.name === "NTE") {
      if (attachment === "observation" && observation)
        observation.noteSegmentIndices.push(segmentIndex);
      else if (attachment === "order" && order)
        order.noteSegmentIndices.push(segmentIndex);
      else unmodeled.push(segmentIndex);
      continue;
    }
    if (s.name === "PRT") {
      if (attachment === "observation" && observation)
        observation.participationSegmentIndices.push(segmentIndex);
      else if (attachment === "order" && order)
        order.participationSegmentIndices.push(segmentIndex);
      else if (attachment === "patient" && patient)
        patient.participationSegmentIndices.push(segmentIndex);
      else unmodeled.push(segmentIndex);
      continue;
    }
    attachment = null;
    unmodeled.push(segmentIndex);
  }
  if (!orders.length || patients.some((p) => !p.orderIndices.length))
    fail("format");
  for (const o of observations) {
    const map = pathMaps[o.orderIndex], ancestors = o.path.ancestorKeys.map((k) => map.get(k)).filter((i) => i !== void 0).map((i) => observations[i]);
    const time = [o, ...ancestors].find(
      (a) => a.observationTime.presence !== "absent" && a.observationTime.presence !== "empty"
    );
    o.effectiveTime = Object.freeze(
      time ? {
        field: time.observationTime,
        source: "obx",
        observationIndex: time.index
      } : {
        field: orders[o.orderIndex].startTime,
        source: orders[o.orderIndex].startTime.presence === "value" ? "obr" : "none",
        observationIndex: null
      }
    );
    const equipment = [o, ...ancestors].find(
      (a) => a.equipment.presence !== "absent" && a.equipment.presence !== "empty"
    );
    o.effectiveEquipment = Object.freeze({
      field: equipment?.equipment ?? field(void 0),
      observationIndex: equipment?.index ?? null
    });
  }
  const nativeObs = Object.freeze(
    observations.map(
      (o) => Object.freeze({
        ...o,
        participationSegmentIndices: Object.freeze(
          o.participationSegmentIndices
        ),
        noteSegmentIndices: Object.freeze(o.noteSegmentIndices)
      })
    )
  );
  const nativeOrders = Object.freeze(
    orders.map(
      (o) => Object.freeze({
        ...o,
        annotationIndices: Object.freeze(
          o.waveformKind ? o.observationIndices.filter(
            (i) => nativeObs[i].path.parts.length === 4 && isPcdAnnotation(nativeObs[i])
          ) : []
        ),
        observationIndices: Object.freeze(o.observationIndices),
        participationSegmentIndices: Object.freeze(
          o.participationSegmentIndices
        ),
        noteSegmentIndices: Object.freeze(o.noteSegmentIndices)
      })
    )
  );
  return Object.freeze({
    message,
    profileIds: Object.freeze(profiles),
    profileStatus,
    patients: Object.freeze(
      patients.map(
        (p) => Object.freeze({
          ...p,
          orderIndices: Object.freeze(p.orderIndices),
          participationSegmentIndices: Object.freeze(
            p.participationSegmentIndices
          )
        })
      )
    ),
    orders: nativeOrders,
    observations: nativeObs,
    waveforms: options.waveforms === "preserve" ? Object.freeze([]) : waveforms(nativeOrders, nativeObs),
    unmodeledSegmentIndices: Object.freeze(unmodeled)
  });
}

// src/integrations/ihe-pcd/select.ts
var known = /* @__PURE__ */ new Set([
  "NM",
  "NA",
  "NR",
  "SN",
  "EI",
  "ED",
  "CE",
  "CWE",
  "CNE",
  "ST",
  "TX",
  "FT",
  "DT",
  "TM",
  "DTM",
  "TS",
  "ID",
  "IS",
  "opaque"
]);
function selectPcdMetrics(report, selections) {
  if (!report || !Array.isArray(report.observations) || !selections || typeof selections !== "object" || Array.isArray(selections) || Object.keys(selections).length > 128)
    fail("input");
  const out = /* @__PURE__ */ Object.create(null);
  for (const [key, s] of Object.entries(selections)) {
    if (!s || !known.has(s.type) || !s.code || typeof s.code.identifier !== "string" || typeof s.code.codingSystem !== "string" || s.units && (!s.units.identifier || !s.units.codingSystem) || s.pathPrefix && (!Array.isArray(s.pathPrefix) || s.pathPrefix.length > 6 || s.pathPrefix.some(
      (p) => typeof p !== "string" || p.length > 32 || !/^\d+$/.test(p)
    )) || s.statuses && (!Array.isArray(s.statuses) || s.statuses.length > 32 || s.statuses.some((v) => typeof v !== "string")) || s.patientResultIndex !== void 0 && (!Number.isInteger(s.patientResultIndex) || s.patientResultIndex < 0) || s.orderIndex !== void 0 && (!Number.isInteger(s.orderIndex) || s.orderIndex < 0))
      fail("input");
    const prefix = s.pathPrefix?.map((p) => p.replace(/^0+(?=\d)/, ""));
    out[key] = Object.freeze(
      report.observations.filter((o) => {
        const value = populated(o.value);
        return value?.kind === s.type && codeIs(
          populated(o.identifier),
          s.code.identifier,
          s.code.codingSystem
        ) && (!s.units || codeIs(
          populated(o.units),
          s.units.identifier,
          s.units.codingSystem
        )) && (s.patientResultIndex === void 0 || o.patientResultIndex === s.patientResultIndex) && (s.orderIndex === void 0 || o.orderIndex === s.orderIndex) && (!prefix || prefix.every((p, i) => o.path.parts[i] === p)) && (!s.statuses || s.statuses.includes(populated(o.resultStatus) ?? ""));
      })
    );
  }
  return Object.freeze(out);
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
function pcdTimestamp(raw) {
  if (typeof raw !== "string" || raw.length > 24) fail("input");
  const m = /^(\d{4}(?:\d{2}){0,5})(?:\.(\d{1,4}))?([+-]\d{4})?$/.exec(raw);
  if (!m || m[2] && m[1].length !== 14) fail("format");
  const digits = m[1], fraction = m[2], offset = m[3] ?? null, y = Number(digits.slice(0, 4)), mo = digits.length >= 6 ? Number(digits.slice(4, 6)) : 1, day = digits.length >= 8 ? Number(digits.slice(6, 8)) : 1, h = digits.length >= 10 ? Number(digits.slice(8, 10)) : 0, minute = digits.length >= 12 ? Number(digits.slice(10, 12)) : 0, sec = digits.length >= 14 ? Number(digits.slice(12, 14)) : 0;
  const leap = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
  if (!y || mo < 1 || mo > 12 || day < 1 || day > [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mo - 1] || h > 23 || minute > 59 || sec > 60)
    fail("format");
  if (sec === 60) fail("unsupported");
  let zoneMinutes = 0;
  if (offset) {
    const zh = Number(offset.slice(1, 3)), zm = Number(offset.slice(3));
    if (zh > 23 || zm > 59) fail("format");
    zoneMinutes = (zh * 60 + zm) * (offset[0] === "-" ? -1 : 1);
  }
  const precision = fraction ? "fraction" : ["year", "month", "day", "hour", "minute", "second"][(digits.length - 4) / 2];
  let utcNanoseconds = null;
  if (offset && digits.length === 14) {
    const date = /* @__PURE__ */ new Date(0);
    date.setUTCFullYear(y, mo - 1, day);
    date.setUTCHours(h, minute, sec, 0);
    utcNanoseconds = (BigInt(date.getTime()) - BigInt(zoneMinutes) * 60000n) * 1000000n + BigInt((fraction ?? "").padEnd(9, "0") || "0");
  }
  return Object.freeze({
    raw,
    precision,
    offset,
    offsetKind: offset === null ? "absent" : offset === "-0000" ? "unknown-local" : "known",
    utcNanoseconds
  });
}
function pcdWaveformSamples(wave, options = {}) {
  if (!wave || !Array.isArray(wave.samples) || !options || typeof options !== "object" || options.format !== void 0 && !["float64", "bigint"].includes(options.format) || options.maskTechnical !== void 0 && typeof options.maskTechnical !== "boolean")
    fail("input");
  if (options.format === "bigint") {
    if (options.maskTechnical) fail("input");
    return Object.freeze(wave.samples.map((s) => BigInt(integer(s))));
  }
  const mask = options.maskTechnical ? new Set(
    wave.technicalConditions.map(
      (c) => BigInt(integer(c.sampleValue)).toString()
    )
  ) : null, values = new Float64Array(wave.samples.length);
  for (let i = 0; i < values.length; i++) {
    const s = integer(wave.samples[i]), value = Number(s);
    if (!Number.isSafeInteger(value)) fail("precision");
    values[i] = mask?.has(BigInt(s).toString()) ? NaN : value;
  }
  return values;
}
function pcdWaveformClock(report, wave) {
  const t = wave.timing;
  if (t.option === null)
    return Object.freeze({
      status: "unresolved",
      reason: "missing-timing",
      sourceOption: null
    });
  const startRaw = populated(t.start);
  let start;
  try {
    if (startRaw) start = pcdTimestamp(startRaw);
  } catch (e) {
    if (!(e instanceof PcdError)) throw e;
  }
  if (start?.utcNanoseconds === null || !start)
    return Object.freeze({
      status: "unresolved",
      reason: "timestamp",
      sourceOption: t.option
    });
  let period;
  if (t.option === 3) {
    let end2;
    try {
      end2 = pcdTimestamp(populated(t.end));
    } catch (e) {
      if (!(e instanceof PcdError)) throw e;
    }
    if (!end2 || end2.utcNanoseconds === null)
      return Object.freeze({
        status: "unresolved",
        reason: "timestamp",
        sourceOption: 3
      });
    const span = end2.utcNanoseconds - start.utcNanoseconds;
    if (span <= 0n || !wave.samples.length) fail("format");
    period = pcdRational(span, BigInt(wave.samples.length) * 1000000000n);
  } else {
    const periods = [];
    for (const i of t.samplingAttributeIndices) {
      const o = report.observations[i], v = populated(o.value), u = populated(o.units);
      if (v?.kind !== "NM" || !u)
        return Object.freeze({
          status: "unresolved",
          reason: "units",
          sourceOption: t.option
        });
      const number = decimalRational(v.decimal);
      if (number.numerator <= 0n) fail("format");
      const isPeriod = i === wave.attributes.samplePeriod;
      let factor;
      for (const [name, n, d] of isPeriod ? [
        ["s", 1n, 1n],
        ["ms", 1n, 1000n],
        ["us", 1n, 1000000n],
        ["ns", 1n, 1000000000n]
      ] : [
        ["/s", 1n, 1n],
        ["Hz", 1n, 1n],
        ["/min", 1n, 60n]
      ])
        if (codeIs(u, name, "UCUM")) factor = pcdRational(n, d);
      if (!isPeriod && codeIs(u, "264608", "MDC")) factor = pcdRational(1n);
      if (!factor)
        return Object.freeze({
          status: "unresolved",
          reason: "units",
          sourceOption: t.option
        });
      const scaled = pcdRational(
        number.numerator * factor.numerator,
        number.denominator * factor.denominator
      );
      periods.push(
        isPeriod ? scaled : pcdRational(scaled.denominator, scaled.numerator)
      );
    }
    if (!periods.length) fail("format");
    period = periods[0];
    if (periods.some(
      (p) => p.numerator * period.denominator !== period.numerator * p.denominator
    ))
      fail("ambiguous");
  }
  const end = pcdRational(
    start.utcNanoseconds * period.denominator + period.numerator * BigInt(wave.samples.length) * 1000000000n,
    period.denominator
  );
  return Object.freeze({
    status: "resolved",
    startUtcNanoseconds: start.utcNanoseconds,
    samplePeriodSeconds: period,
    endUtcNanoseconds: end,
    sourceOption: t.option
  });
}

// src/api/index.ts
function healthReady(session) {
  return { status: "ready", session };
}
function healthReading(data, raw = data, standard) {
  return { data, raw, ...standard === void 0 ? {} : { standard } };
}

// src/integrations/ihe-pcd/device.ts
function pcdDevice(options) {
  if (!options || typeof options.connect !== "function")
    throw new PcdError("input");
  let active, connecting = false;
  const read = async (r, ctx) => {
    if (ctx.signal.aborted) throw new PcdError("aborted");
    if (!ctx.session || ctx.session !== active || ctx.session.closed)
      throw new PcdError("closed");
    const c = ctx.session, abort = () => void c.close().catch(() => {
    });
    ctx.signal.addEventListener("abort", abort, { once: true });
    try {
      const report = await c.read(r?.signal);
      if (ctx.signal.aborted) throw new PcdError("aborted");
      return healthReading(report);
    } finally {
      ctx.signal.removeEventListener("abort", abort);
    }
  };
  return Object.freeze({
    id: "ihe-pcd",
    transport: "native",
    api: Object.freeze({ connection: () => active }),
    async setup(input, ctx) {
      if (connecting || active && !active.closed) throw new PcdError("busy");
      connecting = true;
      try {
        if (ctx.signal.aborted) throw new PcdError("aborted");
        const c = await options.connect(input, ctx.signal);
        if (ctx.signal.aborted) {
          await c.close();
          throw new PcdError("aborted");
        }
        active = c;
        return healthReady(c);
      } finally {
        connecting = false;
      }
    },
    async disconnect(ctx) {
      await ctx.session?.close();
    },
    getEvents: read,
    streams: Object.freeze({
      async *events(r, ctx) {
        while (true) {
          const result = await read(r, ctx);
          if (result.data === null) return;
          yield healthReading(result.data);
        }
      }
    })
  });
}
export {
  PcdError,
  parsePcdReport,
  pcdDevice,
  pcdParseOptions,
  pcdPath,
  pcdProfileOid,
  pcdRational,
  pcdTimestamp,
  pcdWaveformAttributeNames,
  pcdWaveformAttributes,
  pcdWaveformClock,
  pcdWaveformSamples,
  selectPcdMetrics
};
