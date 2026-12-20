// src/integrations/philips-intellivue/types.ts
var IntellivueError = class extends Error {
  constructor(code) {
    super(`IntelliVue ${code}`);
    this.code = code;
    this.name = "IntellivueError";
  }
  code;
};

// src/integrations/philips-intellivue/active.ts
import {
  connectDatagramFeed as connectDatagramFeed2
} from "../local/datagrams.js";

// src/integrations/philips-intellivue/binary.ts
function fields(input, keys) {
  if (!input || typeof input !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(input)))
    throw new IntellivueError("input");
  const out = /* @__PURE__ */ Object.create(null);
  for (const key of Reflect.ownKeys(input)) {
    const d = Object.getOwnPropertyDescriptor(input, key);
    if (typeof key !== "string" || !keys.includes(key) || !d.enumerable || !("value" in d))
      throw new IntellivueError("input");
    if (d.value !== void 0) out[key] = d.value;
  }
  return out;
}
function integer(n, min, max) {
  if (typeof n !== "number" || !Number.isSafeInteger(n) || n < min || n > max)
    throw new IntellivueError("input");
  return n;
}
var Cursor = class _Cursor {
  constructor(bytes, start, end, budget) {
    this.bytes = bytes;
    this.budget = budget;
    this.at = start;
    this.end = end;
  }
  bytes;
  budget;
  at;
  end;
  take(n) {
    if (!Number.isSafeInteger(n) || n < 0 || n > this.end - this.at)
      throw new IntellivueError("format");
    const a = this.at;
    this.at += n;
    return this.bytes.subarray(a, this.at);
  }
  u8() {
    return this.take(1)[0];
  }
  u16() {
    const b = this.take(2);
    return b[0] * 256 + b[1];
  }
  u32() {
    const b = this.take(4);
    return b[0] * 16777216 + b[1] * 65536 + b[2] * 256 + b[3];
  }
  child(n) {
    const start = this.at;
    this.take(n);
    return new _Cursor(this.bytes, start, start + n, this.budget);
  }
  done() {
    if (this.at !== this.end) throw new IntellivueError("format");
  }
  list(minimum, parse) {
    const count = this.u16(), length = this.u16(), c = this.child(length);
    if (count > Math.floor(length / minimum)) throw new IntellivueError("format");
    if (count > this.budget.remaining) throw new IntellivueError("capacity");
    this.budget.remaining -= count;
    const values = [];
    for (let i = 0; i < count; i++) values.push(parse(c));
    c.done();
    return Object.freeze(values);
  }
};
var absolute = (c) => {
  const rawBcd = c.take(8);
  return Object.freeze({ rawBcd, invalid: rawBcd.every((v) => v === 255) });
};
var object = (c) => Object.freeze({ objectClass: c.u16(), contextId: c.u16(), handle: c.u16() });

// src/integrations/philips-intellivue/values.ts
function decodeIntellivueFloat(rawWord) {
  integer(rawWord, 0, 4294967295);
  const exp = rawWord >>> 24, exponent = exp >= 128 ? exp - 256 : exp, m = rawWord & 16777215, mantissa = m >= 8388608 ? m - 16777216 : m;
  let kind = "finite", value;
  switch (m) {
    case 8388607:
      kind = "nan";
      value = NaN;
      break;
    case 8388608:
      kind = "nres";
      value = null;
      break;
    case 8388606:
      kind = "positive-infinity";
      value = Infinity;
      break;
    case 8388610:
      kind = "negative-infinity";
      value = -Infinity;
      break;
    case 8388609:
      kind = "reserved";
      value = null;
      break;
    default:
      value = mantissa * 10 ** exponent;
  }
  return Object.freeze({ rawWord, exponent, mantissa, kind, value });
}
function decodeIntellivueMeasurementState(raw) {
  integer(raw, 0, 65535);
  return Object.freeze({
    raw,
    protocolValid: (raw & 65280) === 0,
    invalid: !!(raw & 32768),
    questionable: !!(raw & 16384),
    unavailable: !!(raw & 8192),
    calibrationOngoing: !!(raw & 4096),
    testData: !!(raw & 2048),
    demoData: !!(raw & 1024),
    validatedData: !!(raw & 128),
    earlyIndication: !!(raw & 64),
    measurementOngoing: !!(raw & 32),
    inAlarm: !!(raw & 2),
    alarmInhibited: !!(raw & 1),
    unknownBits: raw & ~64739
  });
}

// src/integrations/philips-intellivue/metadata.ts
var intellivueMetadataDefinitions = Object.freeze({
  2306: { name: "NOM_ATTR_AL_MON_P_AL_LIST", layout: "alarms" },
  2308: { name: "NOM_ATTR_AL_MON_T_AL_LIST", layout: "alarms" },
  2316: { name: "NOM_ATTR_ALTITUDE", layout: "i16" },
  2317: { name: "NOM_ATTR_AREA_APPL", layout: "u16" },
  2321: { name: "NOM_ATTR_COLOR", layout: "u16" },
  2326: { name: "NOM_ATTR_DEV_AL_COND", layout: "device-alert" },
  2327: { name: "NOM_ATTR_DISP_RES", layout: "resolution" },
  2330: { name: "NOM_ATTR_GRID_VIS_I16", layout: "grid" },
  2333: { name: "NOM_ATTR_ID_ASSOC_NO", layout: "u16" },
  2334: { name: "NOM_ATTR_ID_BED_LABEL", layout: "text" },
  2337: { name: "NOM_ATTR_ID_HANDLE", layout: "u16" },
  2340: { name: "NOM_ATTR_ID_LABEL", layout: "u32" },
  2343: { name: "NOM_ATTR_ID_LABEL_STRING", layout: "text" },
  2344: { name: "NOM_ATTR_ID_MODEL", layout: "model" },
  2349: { name: "NOM_ATTR_ID_PROD_SPECN", layout: "production" },
  2357: { name: "NOM_ATTR_LINE_FREQ", layout: "u16" },
  2359: { name: "NOM_ATTR_LOCALIZN", layout: "localization" },
  2364: { name: "NOM_ATTR_METRIC_INFO_LABEL", layout: "u32" },
  2365: { name: "NOM_ATTR_METRIC_INFO_LABEL_STR", layout: "text" },
  2367: { name: "NOM_ATTR_METRIC_SPECN", layout: "metric" },
  2368: { name: "NOM_ATTR_METRIC_STAT", layout: "u16" },
  2373: { name: "NOM_ATTR_MODE_MSMT", layout: "u16" },
  2374: { name: "NOM_ATTR_MODE_OP", layout: "u16" },
  2376: { name: "NOM_ATTR_NOM_VERS", layout: "u32" },
  2390: { name: "NOM_ATTR_PT_BSA", layout: "measure" },
  2391: { name: "NOM_ATTR_PT_DEMOG_ST", layout: "u16" },
  2394: { name: "NOM_ATTR_PT_LIFETIME_ID", layout: "text" },
  2396: { name: "NOM_ATTR_PT_NAME_FAMILY", layout: "text" },
  2397: { name: "NOM_ATTR_PT_NAME_GIVEN", layout: "text" },
  2401: { name: "NOM_ATTR_PT_SEX", layout: "u16" },
  2402: { name: "NOM_ATTR_PT_TYPE", layout: "u16" },
  2404: { name: "NOM_ATTR_SA_CALIB_I16", layout: "calibration" },
  2410: { name: "NOM_ATTR_SA_RANGE_PHYS_I16", layout: "range" },
  2436: { name: "NOM_ATTR_SYS_ID", layout: "bytes" },
  2437: { name: "NOM_ATTR_SYS_SPECN", layout: "system-spec" },
  2462: { name: "NOM_ATTR_VAL_ENUM_OBS", layout: "enum" },
  2471: { name: "NOM_ATTR_VMS_MDS_STAT", layout: "u16" },
  2520: { name: "NOM_ATTR_PT_AGE", layout: "measure" },
  2524: { name: "NOM_ATTR_PT_HEIGHT", layout: "measure" },
  2527: { name: "NOM_ATTR_PT_WEIGHT", layout: "measure" },
  2582: { name: "NOM_ATTR_SA_FIXED_VAL_SPECN", layout: "fixed" },
  2590: { name: "NOM_ATTR_PT_PACED_MODE", layout: "u16" },
  61696: { name: "NOM_ATTR_NET_ADDR_INFO", layout: "network" },
  61697: { name: "NOM_ATTR_PCOL_SUPPORT", layout: "protocol" },
  61737: { name: "NOM_ATTR_PT_NOTES1", layout: "text" },
  61738: { name: "NOM_ATTR_PT_NOTES2", layout: "text" },
  61758: { name: "NOM_ATTR_TIME_PD_POLL", layout: "u32" },
  61932: { name: "NOM_ATTR_PT_BSA_FORMULA", layout: "u16" },
  61946: { name: "NOM_ATTR_MDS_GEN_INFO", layout: "general" },
  61992: { name: "NOM_ATTR_POLL_OBJ_PRIO_NUM", layout: "u16" },
  62009: { name: "NOM_ATTR_POLL_NU_PRIO_LIST", layout: "text-ids" },
  62010: { name: "NOM_ATTR_POLL_RTSA_PRIO_LIST", layout: "text-ids" },
  62100: { name: "NOM_ATTR_METRIC_MODALITY", layout: "u16" }
});
for (const entry of Object.values(intellivueMetadataDefinitions))
  Object.freeze(entry);
function text(c) {
  const bytes = c.take(c.u16());
  if (bytes.length % 2) throw new IntellivueError("format");
  let value = "";
  for (let i = 0; i < bytes.length; i += 512) {
    const chunk = [];
    for (let j = i; j < Math.min(i + 512, bytes.length); j += 2)
      chunk.push(bytes[j] * 256 + bytes[j + 1]);
    value += String.fromCharCode(...chunk);
  }
  return Object.freeze({
    text: value,
    bytes,
    terminalNul: value.endsWith("\0")
  });
}
function label(c) {
  const bytes = c.take(c.u16());
  if (bytes.length % 2) throw new IntellivueError("format");
  let ascii = "";
  for (const b of bytes) {
    if (b > 127) {
      ascii = null;
      break;
    }
    ascii += String.fromCharCode(b);
  }
  return Object.freeze({ bytes, ascii });
}
function alarm(c) {
  const start = c.at, source = c.u16(), code = c.u16(), alertType = c.u16(), alertState = c.u16(), managed = object(c), choice = c.u16(), v = c.child(c.u16()), payload = c.bytes.subarray(v.at, v.end);
  let decoded;
  if (choice === 513 || choice === 516) {
    const instanceNumber = v.u16(), textId = v.u32(), priority = v.u16(), flags = v.u16();
    decoded = choice === 513 ? Object.freeze({
      kind: "general",
      instanceNumber,
      textId,
      priority,
      flags
    }) : Object.freeze({
      kind: "string",
      instanceNumber,
      textId,
      priority,
      flags,
      label: text(v)
    });
  } else {
    decoded = Object.freeze({ kind: "opaque" });
    v.take(v.end - v.at);
  }
  v.done();
  return Object.freeze({
    source,
    code,
    alertType,
    alertState,
    object: managed,
    info: Object.freeze({ choice, payload, decoded }),
    raw: c.bytes.subarray(start, c.at)
  });
}
function metadataAttribute(id, c) {
  const d = intellivueMetadataDefinitions[id];
  if (!d) return;
  switch (d.layout) {
    case "text":
      return { kind: "text", value: text(c) };
    case "bytes":
      return { kind: "byte-string", bytes: label(c).bytes };
    case "u16":
      return { kind: "unsigned-16", value: c.u16() };
    case "u32":
      return { kind: "unsigned-32", value: c.u32() };
    case "i16": {
      const value = c.u16();
      return {
        kind: "signed-16",
        value: value >= 32768 ? value - 65536 : value
      };
    }
    case "resolution":
      return {
        kind: "display-resolution",
        prePoint: c.u8(),
        postPoint: c.u8()
      };
    case "metric":
      return {
        kind: "metric-spec",
        updatePeriodTicks125us: c.u32(),
        category: c.u16(),
        access: c.u16(),
        structure: c.u8(),
        componentCount: c.u8(),
        relevance: c.u16()
      };
    case "range":
      return {
        kind: "scaled-range",
        lowerScaled: c.u16(),
        upperScaled: c.u16()
      };
    case "fixed":
      return {
        kind: "sample-fixed-values",
        entries: c.list(
          4,
          (v) => Object.freeze({ id: v.u16(), value: v.u16() })
        )
      };
    case "grid":
      return {
        kind: "visual-grid",
        entries: c.list(
          8,
          (v) => Object.freeze({
            absoluteValue: decodeIntellivueFloat(v.u32()),
            scaledValue: v.u16(),
            level: v.u16()
          })
        )
      };
    case "calibration":
      return {
        kind: "sample-calibration",
        lowerAbsolute: decodeIntellivueFloat(c.u32()),
        upperAbsolute: decodeIntellivueFloat(c.u32()),
        lowerScaled: c.u16(),
        upperScaled: c.u16(),
        increment: c.u16(),
        calibrationType: c.u16()
      };
    case "measure":
      return {
        kind: "patient-measurement",
        value: decodeIntellivueFloat(c.u32()),
        unitCode: c.u16()
      };
    case "enum": {
      const physioId = c.u16(), state = decodeIntellivueMeasurementState(c.u16()), choice = c.u16(), v = c.child(c.u16()), payload = c.bytes.subarray(v.at, v.end);
      let value;
      if (choice === 1)
        value = Object.freeze({ kind: "object-id", objectId: v.u16() });
      else if (choice === 4)
        value = Object.freeze({
          kind: "object-value",
          objectId: v.u16(),
          numericValue: decodeIntellivueFloat(v.u32()),
          unitCode: v.u16()
        });
      else {
        value = Object.freeze({ kind: "opaque" });
        v.take(v.end - v.at);
      }
      v.done();
      return {
        kind: "enum-observation",
        physioId,
        state,
        choice,
        payload,
        value
      };
    }
    case "model":
      return {
        kind: "system-model",
        manufacturer: label(c),
        modelNumber: label(c)
      };
    case "localization":
      return {
        kind: "localization",
        textCatalogRevision: c.u32(),
        language: c.u16(),
        format: c.u16()
      };
    case "system-spec":
      return {
        kind: "system-spec",
        entries: c.list(4, (p) => {
          const componentId = p.u16(), v = p.child(p.u16()), payload = p.bytes.subarray(v.at, v.end);
          const objectSupport = componentId === 258 ? v.list(
            8,
            (q) => Object.freeze({
              partition: q.u16(),
              code: q.u16(),
              maxInstances: q.u32()
            })
          ) : null;
          if (objectSupport === null) v.take(v.end - v.at);
          v.done();
          return Object.freeze({ componentId, payload, objectSupport });
        })
      };
    case "general":
      return {
        kind: "general-system-info",
        entries: c.list(4, (p) => {
          const choice = p.u16(), v = p.child(p.u16()), payload = p.bytes.subarray(v.at, v.end);
          const systemPulse = choice === 1 ? Object.freeze({ source: object(v), alarmSource: object(v) }) : null;
          if (systemPulse === null) v.take(v.end - v.at);
          v.done();
          return Object.freeze({ choice, payload, systemPulse });
        })
      };
    case "production":
      return {
        kind: "production-spec",
        entries: c.list(
          6,
          (v) => Object.freeze({
            specType: v.u16(),
            componentId: v.u16(),
            label: label(v)
          })
        )
      };
    case "device-alert":
      return {
        kind: "device-alert",
        state: c.u16(),
        changeCount: c.u16(),
        maxPatientAlarm: c.u16(),
        maxTechnicalAlarm: c.u16(),
        maxAudibleAlarm: c.u16()
      };
    case "alarms":
      return {
        kind: "alarm-list",
        category: id === 2306 ? "patient" : "technical",
        alarms: c.list(18, alarm)
      };
    case "protocol":
      return {
        kind: "protocol-support",
        entries: c.list(
          8,
          (v) => Object.freeze({
            applicationProtocol: v.u16(),
            transportProtocol: v.u16(),
            port: v.u16(),
            options: v.u16()
          })
        )
      };
    case "network":
      return {
        kind: "network-address",
        mac: c.take(6),
        ip: c.take(4),
        subnetMask: c.take(4)
      };
    case "text-ids":
      return { kind: "text-id-list", values: c.list(4, (v) => v.u32()) };
  }
}

// src/integrations/philips-intellivue/attributes.ts
function numeric(c) {
  const start = c.at, physioId = c.u16(), state = decodeIntellivueMeasurementState(c.u16()), unitCode = c.u16(), value = decodeIntellivueFloat(c.u32());
  return Object.freeze({
    physioId,
    state,
    unitCode,
    value,
    raw: c.bytes.subarray(start, c.at)
  });
}
function wave(c) {
  const start = c.at, physioId = c.u16(), state = decodeIntellivueMeasurementState(c.u16()), samples = c.take(c.u16());
  return Object.freeze({
    physioId,
    state,
    samples,
    raw: c.bytes.subarray(start, c.at)
  });
}
function attribute(c) {
  const start = c.at, id = c.u16(), length = c.u16(), v = c.child(length), valueBytes = c.bytes.subarray(v.at, v.end);
  let decoded;
  switch (id) {
    case 2384:
      decoded = { kind: "numeric", value: numeric(v) };
      break;
    case 2379:
      decoded = { kind: "numeric-compound", values: v.list(10, numeric) };
      break;
    case 2414:
      decoded = { kind: "wave", value: wave(v) };
      break;
    case 2407:
      decoded = { kind: "wave-compound", values: v.list(6, wave) };
      break;
    case 2413:
      decoded = {
        kind: "sample-array-spec",
        arraySize: v.u16(),
        sampleSizeBits: v.u8(),
        significantBits: v.u8(),
        flags: v.u16()
      };
      break;
    case 2415:
      decoded = {
        kind: "scale-range",
        lowerAbsolute: decodeIntellivueFloat(v.u32()),
        upperAbsolute: decodeIntellivueFloat(v.u32()),
        lowerScaled: v.u16(),
        upperScaled: v.u16()
      };
      break;
    case 2445:
    case 2447:
    case 2449:
      decoded = { kind: "relative-time", ticks125us: v.u32() };
      break;
    case 2439:
    case 2448:
    case 2392:
      decoded = { kind: "absolute-time", value: absolute(v) };
      break;
    case 2454:
      decoded = { kind: "unit-code", code: v.u16() };
      break;
    case 2351:
    case 2438:
      decoded = { kind: "type", partition: v.u16(), code: v.u16() };
      break;
    default:
      decoded = metadataAttribute(id, v) ?? { kind: "opaque" };
      if (decoded.kind === "opaque") v.take(length);
  }
  v.done();
  return Object.freeze({
    ...decoded,
    id,
    length,
    raw: c.bytes.subarray(start, c.at),
    valueBytes
  });
}

// src/integrations/philips-intellivue/codec.ts
var decodedFrames = /* @__PURE__ */ new WeakMap();
function trustedFrame(value, items) {
  const result = Object.freeze(value);
  decodedFrames.set(result, items);
  return result;
}
function assertDecodedIntellivueFrame(input, limits) {
  if (!input || typeof input !== "object" || !decodedFrames.has(input))
    throw new IntellivueError("format");
  const f = input, b = f.raw;
  if (limits && (f.contextId !== limits.contextId || b.length > limits.maxPacketBytes || decodedFrames.get(f) > limits.maxItems))
    throw new IntellivueError("format");
  if (b.length !== f.roLength + 8 || b[0] !== 225 || b[1] !== 0 || b[2] * 256 + b[3] !== f.contextId || b[4] * 256 + b[5] !== f.roType || b[6] * 256 + b[7] !== f.roLength)
    throw new IntellivueError("format");
  if (f.kind === "invoke" || f.kind === "result" || f.kind === "linked-result") {
    const at = f.kind === "linked-result" ? 10 : 8;
    if (b[at] * 256 + b[at + 1] !== f.invokeId || b[at + 2] * 256 + b[at + 3] !== f.commandType || b[at + 4] * 256 + b[at + 5] !== f.commandLength)
      throw new IntellivueError("format");
    if (f.kind === "linked-result" && (b[8] !== f.linked.state || b[9] !== f.linked.count))
      throw new IntellivueError("format");
  }
  if (f.kind === "error" && (b[8] * 256 + b[9] !== f.invokeId || b[10] * 256 + b[11] !== f.errorCode || b[12] * 256 + b[13] !== f.errorLength))
    throw new IntellivueError("format");
}
var attrs = (c) => c.list(4, attribute);
function poll(c, extended) {
  const start = c.at, pollNumber = c.u16(), sequenceNumber = extended ? c.u16() : null, relativeTicks125us = c.u32(), absoluteTime = absolute(c), polledObjectType = Object.freeze({ partition: c.u16(), code: c.u16() }), polledAttributeGroup = c.u16();
  const contexts = c.list(6, (p) => {
    const contextId = p.u16(), observations = p.list(
      6,
      (q) => Object.freeze({ handle: q.u16(), attributes: attrs(q) })
    );
    return Object.freeze({ contextId, observations });
  });
  return Object.freeze({
    kind: extended ? "extended" : "single",
    pollNumber,
    sequenceNumber,
    relativeTicks125us,
    absoluteTime,
    polledObjectType,
    polledAttributeGroup,
    contexts,
    raw: c.bytes.subarray(start, c.at)
  });
}
function command(c, code, result) {
  if (code === 7) {
    const managed = object(c), scope = result ? null : c.u32(), actionType = c.u16(), payloadCursor = c.child(c.u16()), payload = c.bytes.subarray(payloadCursor.at, payloadCursor.end);
    let decoded = null;
    if (result && (actionType === 3094 || actionType === 61755))
      decoded = poll(payloadCursor, actionType === 61755);
    else payloadCursor.take(payloadCursor.end - payloadCursor.at);
    payloadCursor.done();
    return Object.freeze({
      kind: "action",
      object: managed,
      scope,
      actionType,
      payload,
      poll: decoded
    });
  }
  if (code === 0 || code === 1) {
    const managed = object(c), relativeTicks125us = c.u32(), eventType = c.u16(), payload = c.take(c.u16());
    return Object.freeze({
      kind: "event",
      object: managed,
      relativeTicks125us,
      eventType,
      payload
    });
  }
  if (result && (code === 3 || code === 5))
    return Object.freeze({
      kind: code === 3 ? "get-result" : "set-result",
      object: object(c),
      attributes: attrs(c)
    });
  return Object.freeze({ kind: "opaque", payload: c.take(c.end - c.at) });
}
function decodeIntellivueDataExport(input, options) {
  const o = fields(options, [
    "profile",
    "contextId",
    "maxPacketBytes",
    "maxItems"
  ]);
  if (o.profile !== "philips-data-export-2015-08") throw new IntellivueError("input");
  const context = integer(o.contextId, 0, 65535), max = integer(o.maxPacketBytes ?? 1380, 8, 65507), items = integer(o.maxItems ?? 1024, 1, 16384);
  if (!(input instanceof Uint8Array) || !(input.buffer instanceof ArrayBuffer) || input.buffer.byteLength > 1048576)
    throw new IntellivueError("input");
  if (input.length > max) throw new IntellivueError("capacity");
  const raw = new Uint8Array(input), c = new Cursor(raw, 0, raw.length, { remaining: items });
  if (c.u16() !== 57600) throw new IntellivueError("format");
  const contextId = c.u16();
  if (contextId !== context) throw new IntellivueError("format");
  const roType = c.u16(), roLength = c.u16(), bodyCursor = c.child(roLength);
  c.done();
  const body = raw.subarray(bodyCursor.at, bodyCursor.end), base = {
    profile: "philips-data-export-2015-08",
    sessionId: 57600,
    contextId,
    roType,
    roLength,
    raw,
    body
  };
  if (roType === 3) {
    const invokeId = bodyCursor.u16(), errorCode = bodyCursor.u16(), errorLength = bodyCursor.u16(), errorBytes = bodyCursor.take(errorLength);
    bodyCursor.done();
    return trustedFrame(
      {
        ...base,
        kind: "error",
        invokeId,
        errorCode,
        errorLength,
        errorBytes
      },
      items - c.budget.remaining
    );
  }
  if (roType === 1 || roType === 2 || roType === 5) {
    const linked = roType === 5 ? Object.freeze({ state: bodyCursor.u8(), count: bodyCursor.u8() }) : null, invokeId = bodyCursor.u16(), commandType = bodyCursor.u16(), commandLength = bodyCursor.u16(), cmd = bodyCursor.child(commandLength);
    bodyCursor.done();
    const decoded = command(cmd, commandType, roType !== 1);
    cmd.done();
    const shared = {
      ...base,
      invokeId,
      commandType,
      commandLength,
      command: decoded
    };
    return linked ? trustedFrame(
      { ...shared, kind: "linked-result", linked },
      items - c.budget.remaining
    ) : trustedFrame(
      { ...shared, kind: roType === 1 ? "invoke" : "result" },
      items - c.budget.remaining
    );
  }
  return trustedFrame(
    { ...base, kind: "unknown-operation" },
    items - c.budget.remaining
  );
}

// src/integrations/philips-intellivue/control-binary.ts
var u16 = (n) => Uint8Array.of(n >>> 8, n & 255);
var u32 = (n) => Uint8Array.of(n >>> 24, n >>> 16 & 255, n >>> 8 & 255, n & 255);
function join(...parts) {
  const length = parts.reduce((n, p) => n + p.length, 0);
  if (length > 65507) throw new IntellivueError("capacity");
  const out = new Uint8Array(length);
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}
var hex = (s) => Uint8Array.from(s.split(" ").map((v) => parseInt(v, 16)));
var li = (n) => n <= 254 ? Uint8Array.of(n) : join(Uint8Array.of(255), u16(n));
var asnLength = (n) => n <= 127 ? Uint8Array.of(n) : n <= 255 ? Uint8Array.of(129, n) : join(Uint8Array.of(130), u16(n));
function readLi(c) {
  const n = c.u8();
  if (n < 255) return n;
  const v = c.u16();
  if (v < 255) throw new IntellivueError("format");
  return v;
}
function readAsnLength(c) {
  const n = c.u8();
  if (n < 128) return n;
  if (n !== 129 && n !== 130) throw new IntellivueError("format");
  const first = c.u8(), value = n === 129 ? first : first * 256 + c.u8();
  if (value < 128 || n === 130 && first === 0) throw new IntellivueError("format");
  return value;
}
var ava = (id, value) => join(u16(id), u16(value.length), value);
var attributeList = (...values) => join(
  u16(values.length),
  u16(values.reduce((n, v) => n + v.length, 0)),
  ...values
);
function boundedPacket(input, max = 1380) {
  const limit = integer(max, 2, 65507);
  if (!(input instanceof Uint8Array) || !(input.buffer instanceof ArrayBuffer) || input.buffer.byteLength > 1048576)
    throw new IntellivueError("input");
  if (input.length > limit) throw new IntellivueError("capacity");
  return new Uint8Array(input);
}

// src/integrations/philips-intellivue/commands.ts
var creates = /* @__PURE__ */ new WeakSet();
function decodeIntellivueMdsCreate(frame, options = {}) {
  const o = fields(options, ["maxItems"]), max = integer(o.maxItems ?? 1024, 1, 16384);
  assertDecodedIntellivueFrame(frame);
  if (frame.kind !== "invoke" || frame.commandType !== 1 || frame.command.kind !== "event" || frame.command.eventType !== 3334)
    throw new IntellivueError("format");
  const event = frame.command, c = new Cursor(event.payload, 0, event.payload.length, { remaining: max }), managed = object(c), attributes2 = c.list(4, attribute);
  c.done();
  if (managed.objectClass !== 33 || managed.contextId !== 0 || managed.handle !== 0 || ["objectClass", "contextId", "handle"].some(
    (k) => managed[k] !== event.object[k]
  ))
    throw new IntellivueError("format");
  const result = Object.freeze({ object: managed, attributes: attributes2, frame });
  creates.add(result);
  return result;
}
function selectedMds(mds) {
  if (!creates.has(mds)) throw new IntellivueError("input");
  assertDecodedIntellivueFrame(mds.frame);
  return mds;
}
function apdu(contextId, roType, invokeId, commandType, payload) {
  const body = join(
    u16(invokeId),
    u16(commandType),
    u16(payload.length),
    payload
  );
  return join(u16(57600), u16(contextId), u16(roType), u16(body.length), body);
}
function encodeIntellivueMdsCreateResult(mds, currentTimeTicks125us) {
  const m = selectedMds(mds), time = integer(currentTimeTicks125us, 0, 4294967295);
  return apdu(
    m.frame.contextId,
    2,
    m.frame.invokeId,
    1,
    join(
      u16(m.object.objectClass),
      u16(m.object.contextId),
      u16(m.object.handle),
      u32(time),
      u16(3334),
      u16(0)
    )
  );
}
var objectClasses = Object.freeze({
  numerics: 6,
  waves: 9,
  alerts: 54,
  "patient-demographics": 42,
  mds: 33
});
var negotiatedValues = /* @__PURE__ */ new WeakSet();
function registerIntellivueNegotiation(value) {
  negotiatedValues.add(value);
}
function encodeIntellivuePollRequest(input) {
  const o = fields(input, [
    "profile",
    "mds",
    "invokeId",
    "pollNumber",
    "objectType",
    "attributeGroup",
    "kind",
    "negotiated",
    "activePeriodTicks125us",
    "maximumObjects"
  ]);
  if (o.profile !== "philips-data-export-2015-08" || typeof o.objectType !== "string" || !Object.hasOwn(objectClasses, o.objectType) || o.kind !== "single" && o.kind !== "extended")
    throw new IntellivueError("input");
  const m = selectedMds(o.mds), invoke = integer(o.invokeId, 0, 65535), number = integer(o.pollNumber, 0, 65535), group = integer(o.attributeGroup, 0, 65535), code = objectClasses[o.objectType];
  const negotiated = o.negotiated;
  if (negotiated && (!negotiatedValues.has(negotiated) || negotiated.contextId !== m.frame.contextId))
    throw new IntellivueError("input");
  if (o.kind === "extended") {
    if (!negotiated?.extension || !["numerics", "waves", "alerts"].includes(o.objectType) || code === 9 && !negotiated.extension.waveforms)
      throw new IntellivueError("input");
  } else if (o.activePeriodTicks125us !== void 0 || o.maximumObjects !== void 0 || code === 9 && !negotiated?.extension?.waveforms)
    throw new IntellivueError("input");
  const attrs2 = [];
  if (o.activePeriodTicks125us !== void 0)
    attrs2.push(
      ava(61758, u32(integer(o.activePeriodTicks125us, 1, 4294967295)))
    );
  if (o.maximumObjects !== void 0)
    attrs2.push(ava(61992, u16(integer(o.maximumObjects, 1, 65535))));
  const poll2 = join(
    u16(number),
    u16(1),
    u16(code),
    u16(group),
    ...o.kind === "extended" ? [attributeList(...attrs2)] : []
  );
  const command2 = join(
    u16(m.object.objectClass),
    u16(m.object.contextId),
    u16(m.object.handle),
    u32(0),
    u16(o.kind === "extended" ? 61755 : 3094),
    u16(poll2.length),
    poll2
  );
  if (negotiated && command2.length > negotiated.transmitMtu)
    throw new IntellivueError("capacity");
  return apdu(m.frame.contextId, 1, invoke, 7, command2);
}

// src/integrations/philips-intellivue/association.ts
var sessionData = hex("05 08 13 01 00 16 01 02 80 00 14 02 00 02");
var presentation = hex(
  "31 80 a0 80 80 01 01 00 00 a2 80 a0 03 00 00 01 a4 80 30 80 02 01 01 06 04 52 01 00 01 30 80 06 02 51 01 00 00 00 00 30 80 02 01 02 06 0c 2a 86 48 ce 14 02 01 00 00 00 01 01 30 80 06 0c 2a 86 48 ce 14 02 01 00 00 00 02 01 00 00 00 00 00 00 61 80 30 80 02 01 01 a0 80 60 80 a1 80 06 0c 2a 86 48 ce 14 02 01 00 00 00 03 01 00 00 be 80 28 80 06 0c 2a 86 48 ce 14 02 01 00 00 00 01 01 02 01 02 81"
);
var periodBits = Object.freeze({
  realtime: 2147483648,
  "12s": 1073741824,
  "60s": 536870912,
  "300s": 268435456
});
var frames = /* @__PURE__ */ new WeakSet();
function offer(input) {
  const o = fields(input, [
    "profile",
    "minPollPeriodTicks125us",
    "receiveMtu",
    "transmitMtu",
    "extension"
  ]);
  if (o.profile !== "philips-data-export-2015-08") throw new IntellivueError("input");
  const minPollPeriodTicks125us = integer(
    o.minPollPeriodTicks125us,
    1,
    4294967295
  ), receiveMtu = integer(o.receiveMtu, 300, 1364), transmitMtu = integer(o.transmitMtu, 300, 1364);
  let extension;
  let bits = 0;
  if (o.extension !== void 0) {
    const e = fields(o.extension, [
      "numericPeriod",
      "waveforms",
      "enumerations",
      "dynamicModalities"
    ]);
    if (typeof e.numericPeriod !== "string" || !Object.hasOwn(periodBits, e.numericPeriod))
      throw new IntellivueError("input");
    for (const key of ["waveforms", "enumerations", "dynamicModalities"])
      if (e[key] !== void 0 && typeof e[key] !== "boolean")
        throw new IntellivueError("input");
    extension = {
      numericPeriod: e.numericPeriod,
      waveforms: e.waveforms === true,
      enumerations: e.enumerations === true,
      dynamicModalities: e.dynamicModalities === true
    };
    bits = (periodBits[extension.numericPeriod] | (extension.waveforms ? 134217728 : 0) | (extension.enumerations ? 67108864 : 0) | (extension.dynamicModalities ? 16777216 : 0)) >>> 0;
  }
  return { minPollPeriodTicks125us, receiveMtu, transmitMtu, extension, bits };
}
function encodeIntellivueAssociationRequest(input) {
  const o = offer(input), packages = o.extension ? attributeList(ava(61441, join(u32(o.bits), attributeList()))) : attributeList();
  const support = join(
    u32(2147483648),
    u32(o.minPollPeriodTicks125us),
    u32(o.receiveMtu),
    u32(o.transmitMtu),
    u32(4294967295),
    u32(1610612736),
    packages
  );
  const info = join(
    u32(2147483648),
    u32(1073741824),
    u32(0),
    u32(2147483648),
    u32(536870912),
    attributeList(),
    attributeList(ava(1, support))
  );
  const tail = join(
    presentation,
    asnLength(info.length),
    info,
    new Uint8Array(16)
  ), body = join(sessionData, Uint8Array.of(193), li(tail.length), tail);
  return join(Uint8Array.of(13), li(body.length), body);
}
function attributes(c, role) {
  return c.list(4, (p) => {
    const start = p.at, id = p.u16(), v = p.child(p.u16()), valueBytes = p.bytes.subarray(v.at, v.end);
    let data = { kind: "opaque" };
    if (role === "profiles" && id === 1) {
      const revision = v.u32(), minPollPeriodTicks125us = v.u32(), receiveMtu = v.u32(), transmitMtu = v.u32(), maximumTransmitBandwidth = v.u32(), options = v.u32(), packages = attributes(v, "packages");
      data = {
        kind: "poll-profile",
        revision,
        minPollPeriodTicks125us,
        receiveMtu,
        transmitMtu,
        maximumTransmitBandwidth,
        options,
        packages
      };
    } else if (role === "packages" && id === 61441) {
      data = {
        kind: "poll-extension",
        options: v.u32(),
        attributes: attributes(v, "opaque")
      };
    } else v.take(v.end - v.at);
    v.done();
    return Object.freeze({
      ...data,
      id,
      raw: p.bytes.subarray(start, p.at),
      valueBytes
    });
  });
}
function userInfo(c) {
  const raw = c.bytes.subarray(c.at, c.end), protocolVersion = c.u32(), nomenclatureVersion = c.u32(), functionalUnits = c.u32(), systemType = c.u32(), startupMode = c.u32(), options = attributes(c, "opaque"), profiles = attributes(c, "profiles");
  c.done();
  return Object.freeze({
    protocolVersion,
    nomenclatureVersion,
    functionalUnits,
    systemType,
    startupMode,
    options,
    profiles,
    raw
  });
}
function decodeIntellivueAssociation(input, options) {
  const o = fields(options, ["profile", "maxPacketBytes", "maxItems"]);
  if (o.profile !== "philips-data-export-2015-08") throw new IntellivueError("input");
  const raw = boundedPacket(input, o.maxPacketBytes ?? 1380), c = new Cursor(raw, 0, raw.length, {
    remaining: integer(o.maxItems ?? 1024, 1, 16384)
  }), spduType = c.u8(), length = readLi(c), bodyCursor = c.child(length);
  c.done();
  const body = raw.subarray(bodyCursor.at, bodyCursor.end), base = {
    profile: "philips-data-export-2015-08",
    spduType,
    raw,
    body
  };
  if (spduType === 14) {
    const candidates = [];
    for (let i = bodyCursor.at; i < raw.length - 16; i++) {
      if (raw[i] !== 190 || raw[i + 1] !== 128 || raw[i + 2] !== 40 || raw[i + 3] !== 128)
        continue;
      const at = raw[i + 4] === 129 ? i + 5 : raw[i + 4] === 2 && raw[i + 5] === 1 && raw[i + 6] === 2 && raw[i + 7] === 129 ? i + 8 : void 0;
      if (at === void 0) continue;
      const p = new Cursor(raw, at, raw.length, c.budget);
      let n;
      try {
        n = readAsnLength(p);
      } catch {
        continue;
      }
      if (p.at + n + 16 !== raw.length) continue;
      if (raw.subarray(p.at + n).some((v) => v !== 0)) throw new IntellivueError("format");
      candidates.push(p.child(n));
      if (candidates.length > 1) throw new IntellivueError("format");
    }
    if (candidates.length !== 1) throw new IntellivueError("format");
    const f2 = Object.freeze({
      ...base,
      kind: "accepted",
      userInfo: userInfo(candidates[0])
    });
    frames.add(f2);
    return f2;
  }
  const kind = spduType === 12 ? "refused" : spduType === 9 ? "release-request" : spduType === 10 ? "release-response" : spduType === 25 ? "abort" : "unknown";
  const f = Object.freeze({ ...base, kind });
  frames.add(f);
  return f;
}
function negotiateIntellivueAssociation(request, response) {
  const o = offer(request);
  if (!frames.has(response) || response.kind !== "accepted")
    throw new IntellivueError("format");
  const u = response.userInfo;
  if (u.protocolVersion !== 2147483648 || u.nomenclatureVersion !== 1073741824 || u.functionalUnits !== 0 || u.systemType !== 8388608 || u.options.length !== 0 || u.profiles.length !== 1)
    throw new IntellivueError("format");
  const p = u.profiles[0];
  if (p.kind !== "poll-profile" || p.revision !== 2147483648 || p.minPollPeriodTicks125us < o.minPollPeriodTicks125us || p.receiveMtu < 300 || p.receiveMtu > o.receiveMtu || p.transmitMtu < 300 || p.transmitMtu > o.transmitMtu)
    throw new IntellivueError("format");
  const ext = p.packages.filter((a) => a.kind === "poll-extension");
  if (ext.length > 1) throw new IntellivueError("format");
  let extension = null;
  if (ext.length) {
    const e = ext[0];
    if (e.kind !== "poll-extension" || !o.extension || e.attributes.length || (e.options & ~o.bits) !== 0)
      throw new IntellivueError("format");
    const periods = Object.entries(periodBits).filter(([, v]) => (e.options & v) !== 0);
    if (periods.length !== 1 || periods[0][0] !== o.extension.numericPeriod)
      throw new IntellivueError("format");
    extension = Object.freeze({
      numericPeriod: periods[0][0],
      waveforms: !!(e.options & 134217728),
      enumerations: !!(e.options & 67108864),
      dynamicModalities: !!(e.options & 16777216)
    });
  }
  const ms = p.minPollPeriodTicks125us / 8;
  const result = Object.freeze({
    contextId: 2,
    minPollPeriodTicks125us: p.minPollPeriodTicks125us,
    receiveMtu: p.receiveMtu,
    transmitMtu: p.transmitMtu,
    associationTimeoutMs: ms > 43e3 ? 13e4 : Math.max(1e4, ms * 3),
    extension,
    response
  });
  registerIntellivueNegotiation(result);
  return result;
}
function encodeIntellivueAssociationControl(kind) {
  if (kind === "release-request" || kind === "release-response")
    return join(
      Uint8Array.of(kind === "release-request" ? 9 : 10, 24),
      hex("c1 16 61 80 30 80 02 01 01 a0 80"),
      Uint8Array.of(kind === "release-request" ? 98 : 99),
      hex("80 80 01 00 00 00 00 00"),
      new Uint8Array(4)
    );
  if (kind === "abort")
    return hex(
      "19 2e 11 01 03 c1 29 a0 80 a0 80 30 80 02 01 01 06 02 51 01 00 00 00 00 61 80 30 80 02 01 01 a0 80 64 80 80 01 01 00 00 00 00 00 00 00 00 00 00"
    );
  throw new IntellivueError("input");
}

// src/integrations/philips-intellivue/transactions.ts
function identity(f) {
  const c = f.command;
  if (c.kind === "opaque") return "";
  const o = c.object, action = c.kind === "action" ? c.actionType : c.kind === "event" ? c.eventType : null;
  return JSON.stringify([c.kind, o.objectClass, o.contextId, o.handle, action]);
}
function createIntellivueTransactionTracker(input = {}) {
  const o = fields(input, [
    "maxTransactions",
    "maxFramesPerTransaction",
    "maxBufferedBytes",
    "maxLifetimeMs"
  ]), maxTransactions = integer(o.maxTransactions ?? 4, 1, 64), maxFrames = integer(o.maxFramesPerTransaction ?? 64, 2, 256), maxBytes = integer(o.maxBufferedBytes ?? 1048576, 16, 16777216), lifetime = integer(o.maxLifetimeMs ?? 15e3, 1, 3e5);
  const pending = /* @__PURE__ */ new Map();
  let closed = false, bufferedBytes = 0, frames2 = 0, lastTime = -Infinity;
  const close = () => {
    closed = true;
    pending.clear();
    bufferedBytes = 0;
    frames2 = 0;
  };
  const fail = (code) => {
    close();
    throw new IntellivueError(code);
  };
  const check = (nowMs = performance.now()) => {
    if (closed) throw new IntellivueError("closed");
    if (!Number.isFinite(nowMs) || nowMs < 0 || nowMs < lastTime)
      fail("format");
    lastTime = nowMs;
    for (const p of pending.values())
      if (nowMs - p.started >= lifetime) fail("deadline");
  };
  const admit = (p, f) => {
    if (p.frames.length >= maxFrames || bufferedBytes + f.raw.length > maxBytes)
      fail("capacity");
    p.frames.push(f);
    p.bytes += f.raw.length;
    bufferedBytes += f.raw.length;
    frames2++;
  };
  return Object.freeze({
    close,
    check,
    stats: () => Object.freeze({
      closed,
      transactions: pending.size,
      frames: frames2,
      bufferedBytes
    }),
    finish() {
      if (closed) throw new IntellivueError("closed");
      const incomplete = pending.size !== 0;
      close();
      if (incomplete) throw new IntellivueError("format");
    },
    push(frame, nowMs) {
      check(nowMs);
      try {
        assertDecodedIntellivueFrame(frame);
        if (frame.kind !== "result" && frame.kind !== "linked-result" && frame.kind !== "error")
          return Object.freeze({
            kind: "complete",
            transaction: Object.freeze({
              kind: "standalone",
              frames: Object.freeze([frame])
            })
          });
        const key = JSON.stringify([frame.contextId, frame.invokeId]), p = pending.get(key);
        if (frame.kind === "error") {
          if (p) fail("format");
          return Object.freeze({
            kind: "complete",
            transaction: Object.freeze({
              kind: "standalone",
              frames: Object.freeze([frame])
            })
          });
        }
        if (frame.kind === "result") {
          if (!p)
            return Object.freeze({
              kind: "complete",
              transaction: Object.freeze({
                kind: "standalone",
                frames: Object.freeze([frame])
              })
            });
          if (!p.last || p.commandType !== frame.commandType || p.identity !== identity(frame))
            fail("format");
          for (const retained of p.frames)
            assertDecodedIntellivueFrame(retained);
          admit(p, frame);
          pending.delete(key);
          bufferedBytes -= p.bytes;
          frames2 -= p.frames.length;
          return Object.freeze({
            kind: "complete",
            transaction: Object.freeze({
              kind: "linked",
              frames: Object.freeze(p.frames)
            })
          });
        }
        const { state, count } = frame.linked;
        if (![1, 2, 3].includes(state) || count === 0) fail("format");
        let active = p;
        if (!active) {
          if (count !== 1 || state !== 1 && state !== 3) fail("format");
          if (pending.size >= maxTransactions) fail("capacity");
          active = {
            frames: [],
            bytes: 0,
            next: 1,
            last: false,
            commandType: frame.commandType,
            identity: identity(frame),
            started: lastTime
          };
          pending.set(key, active);
        } else if (active.last || state === 1 || count !== active.next || active.commandType !== frame.commandType || active.identity !== identity(frame))
          fail("format");
        admit(active, frame);
        active.last = state === 3;
        active.next = count + 1;
        return Object.freeze({
          kind: "pending",
          frame,
          retainedFrames: active.frames.length,
          retainedBytes: active.bytes
        });
      } catch (e) {
        close();
        throw e;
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

// src/integrations/philips-intellivue/session.ts
import {
  connectDatagramFeed
} from "../local/datagrams.js";
function snapshotIntellivueSource(input) {
  const s = fields(input, [
    "targetUserId",
    "connectionId",
    "deviceId",
    "transport"
  ]);
  for (const k of ["targetUserId", "connectionId", "deviceId", "transport"])
    if (typeof s[k] !== "string" || !s[k].trim() || s[k].length > 256 || /[\x00-\x1f\x7f]/.test(s[k]))
      throw new IntellivueError("input");
  return createSource(s);
}
function snapshotIntellivueMetadata(input) {
  const m = fields(input, [
    "mode",
    "profile",
    "contextId",
    "maxPacketBytes",
    "maxItems",
    "initialDatagramIndex"
  ]);
  if (m.mode !== "passive-authorized-packets" && m.mode !== "active-read-only" || m.profile !== "philips-data-export-2015-08")
    throw new IntellivueError("input");
  if (m.mode === "passive-authorized-packets" && m.initialDatagramIndex !== void 0)
    throw new IntellivueError("input");
  if (m.mode === "active-read-only" && m.contextId !== 2) throw new IntellivueError("input");
  return Object.freeze({
    mode: m.mode,
    profile: m.profile,
    contextId: integer(m.contextId, 0, 65535),
    maxPacketBytes: integer(m.maxPacketBytes ?? 1380, 8, 65507),
    maxItems: integer(m.maxItems ?? 1024, 1, 16384),
    ...m.mode === "active-read-only" ? {
      initialDatagramIndex: integer(
        m.initialDatagramIndex,
        0,
        Number.MAX_SAFE_INTEGER - 1
      )
    } : {}
  });
}
async function openIntellivueFeed(input) {
  const o = fields(input, [
    "mode",
    "profile",
    "contextId",
    "maxPacketBytes",
    "maxItems",
    "source",
    "openDatagrams",
    "signal",
    "timeoutMs",
    "closeTimeoutMs"
  ]);
  const metadata = snapshotIntellivueMetadata({
    mode: o.mode,
    profile: o.profile,
    contextId: o.contextId,
    maxPacketBytes: o.maxPacketBytes,
    maxItems: o.maxItems
  }), source = snapshotIntellivueSource(o.source);
  if (typeof o.openDatagrams !== "function" || o.signal !== void 0 && !(o.signal instanceof AbortSignal))
    throw new IntellivueError("input");
  const timeoutMs = integer(o.timeoutMs ?? 15e3, 1, 3e5), closeTimeoutMs = integer(o.closeTimeoutMs ?? 2e3, 1, 3e4);
  const feed = await connectDatagramFeed(
    {
      source,
      openDatagrams: o.openDatagrams,
      signal: o.signal,
      timeoutMs,
      closeTimeoutMs,
      maxDatagramBytes: Math.max(32, metadata.maxPacketBytes),
      maxPacketsPerDatagram: 1
    },
    IntellivueError,
    (d, c) => {
      if (!Number.isSafeInteger(c.index) || c.index < 0 || !Number.isSafeInteger(c.index + 1))
        throw new IntellivueError("capacity");
      if (d.peer && (!d.peer.address.trim() || d.peer.address.length > 256 || /[\x00-\x1f\x7f]/.test(d.peer.address)))
        throw new IntellivueError("format");
      const frame = decodeIntellivueDataExport(
        d.bytes,
        metadataOptions(metadata)
      );
      return {
        packetCount: 1,
        batch: Object.freeze({
          source,
          frame,
          receivedTimeMs: d.receivedTimeMs,
          receivedDatagramIndex: c.index,
          ...d.peer ? {
            peer: Object.freeze({
              address: d.peer.address,
              port: d.peer.port
            })
          } : {}
        })
      };
    }
  );
  return Object.freeze({
    source,
    get closed() {
      return feed.closed;
    },
    metadata() {
      if (feed.closed) throw new IntellivueError("closed");
      return metadata;
    },
    read: feed.read,
    stats: feed.stats,
    close: feed.close
  });
}
function metadataOptions(m) {
  return {
    profile: m.profile,
    contextId: m.contextId,
    maxPacketBytes: m.maxPacketBytes,
    maxItems: m.maxItems
  };
}

// src/integrations/philips-intellivue/active.ts
var classes = Object.freeze({
  numerics: 6,
  waves: 9,
  alerts: 54,
  "patient-demographics": 42,
  mds: 33
});
function intellivuePeerAddress(value) {
  if (typeof value !== "string" || !value.length || value.length > 64)
    throw new IntellivueError("input");
  if (value.includes(":")) {
    if (!/^[0-9a-fA-F:.]+$/.test(value)) throw new IntellivueError("input");
    try {
      const host = new URL("http://[" + value + "]/").hostname;
      if (host === "[::]" || host.startsWith("[ff")) throw new IntellivueError("input");
      return host;
    } catch {
      throw new IntellivueError("input");
    }
  }
  const parts = value.split(".");
  if (parts.length !== 4 || parts.some((v) => !/^(0|[1-9][0-9]{0,2})$/.test(v) || Number(v) > 255) || Number(parts[0]) >= 224 || value === "0.0.0.0")
    throw new IntellivueError("input");
  return value;
}
function polls(input) {
  if (!Array.isArray(input) || !input.length || input.length > 8)
    throw new IntellivueError("input");
  const out = [];
  for (let i = 0; i < input.length; i++) {
    const d = Object.getOwnPropertyDescriptor(input, String(i));
    if (!d || !("value" in d)) throw new IntellivueError("input");
    const p = fields(d.value, [
      "kind",
      "objectType",
      "attributeGroup",
      "intervalMs",
      "activePeriodTicks125us",
      "maximumObjects"
    ]);
    if (p.kind !== "single" && p.kind !== "extended" || typeof p.objectType !== "string" || !Object.hasOwn(classes, p.objectType))
      throw new IntellivueError("input");
    if (p.kind === "single" && (p.activePeriodTicks125us !== void 0 || p.maximumObjects !== void 0))
      throw new IntellivueError("input");
    if (p.kind === "extended" && !["numerics", "waves", "alerts"].includes(p.objectType))
      throw new IntellivueError("input");
    out.push(
      Object.freeze({
        ...p,
        attributeGroup: integer(p.attributeGroup, 0, 65535),
        intervalMs: integer(p.intervalMs ?? 1e3, 1e3, 3e5),
        ...p.activePeriodTicks125us !== void 0 ? {
          activePeriodTicks125us: integer(
            p.activePeriodTicks125us,
            1,
            4294967295
          )
        } : {},
        ...p.maximumObjects !== void 0 ? { maximumObjects: integer(p.maximumObjects, 1, 65535) } : {}
      })
    );
  }
  for (const key of Reflect.ownKeys(input))
    if (key !== "length" && (typeof key !== "string" || !/^(0|[1-9][0-9]*)$/.test(key) || Number(key) >= input.length))
      throw new IntellivueError("input");
  if (new Set(out.map((p) => p.objectType + ":" + p.attributeGroup)).size !== out.length)
    throw new IntellivueError("input");
  return Object.freeze(out);
}
async function openIntellivueSession(input) {
  const o = fields(input, [
    "mode",
    "source",
    "peer",
    "association",
    "polls",
    "resultClock",
    "openDatagrams",
    "signal",
    "timeoutMs",
    "closeTimeoutMs",
    "replyTimeoutMs",
    "maxItems",
    "maxFramesPerReply",
    "maxReplyBytes",
    "maxRequests"
  ]);
  if (o.mode !== "active-read-only" || typeof o.openDatagrams !== "function" || o.signal !== void 0 && !(o.signal instanceof AbortSignal))
    throw new IntellivueError("input");
  const source = snapshotIntellivueSource(o.source), peer = fields(o.peer, ["address", "port"]), address = intellivuePeerAddress(peer.address), port = integer(peer.port, 1, 65535);
  const original = fields(o.association, [
    "profile",
    "minPollPeriodTicks125us",
    "receiveMtu",
    "transmitMtu",
    "extension"
  ]);
  const offer2 = Object.freeze({
    ...original,
    ...original.extension !== void 0 ? {
      extension: Object.freeze(
        fields(original.extension, [
          "numericPeriod",
          "waveforms",
          "enumerations",
          "dynamicModalities"
        ])
      )
    } : {}
  });
  const request = encodeIntellivueAssociationRequest(offer2), selected = polls(o.polls), clock = fields(o.resultClock, ["kind", "nowTicks125us"]);
  if (clock.kind !== "client-monotonic" && clock.kind !== "host-supplied" || clock.kind === "client-monotonic" && clock.nowTicks125us !== void 0 || clock.kind === "host-supplied" && typeof clock.nowTicks125us !== "function")
    throw new IntellivueError("input");
  const timeout = integer(o.timeoutMs ?? 15e3, 1, 3e5), closeTimeout = integer(o.closeTimeoutMs ?? 2e3, 1, 3e4), replyTimeout = integer(o.replyTimeoutMs ?? 5e3, 1, 3e5), maxItems = integer(o.maxItems ?? 1024, 1, 16384), maxRequests = integer(o.maxRequests ?? 32, 1, 64);
  const tracker = createIntellivueTransactionTracker({
    maxTransactions: maxRequests,
    maxFramesPerTransaction: integer(o.maxFramesPerReply ?? 64, 2, 256),
    maxBufferedBytes: integer(o.maxReplyBytes ?? 1048576, 16, 16777216),
    maxLifetimeMs: replyTimeout
  });
  const life = new AbortController(), started = performance.now(), signal = o.signal;
  let feed, closed = false, busy = false, closing, idle, terminal;
  let accepted, metadata, latest, initial, control;
  let released = false, abortSent = false, discarded = 0, sent = 0, pollCount = 0, keepalives = 0, lastSend = performance.now(), counter = 0;
  let remoteError, heartbeatFailed = false;
  const plans = selected.map((definition) => ({
    definition,
    failed: false
  })), pending = /* @__PURE__ */ new Map(), lastObjectSend = /* @__PURE__ */ new Map();
  const check = () => {
    if (closed || life.signal.aborted) throw terminal ?? new IntellivueError("closed");
  };
  function retire() {
    tracker.close();
    pending.clear();
    clearTimeout(idle);
    signal?.removeEventListener("abort", aborted);
  }
  function fail(e) {
    if (!terminal) terminal = e instanceof IntellivueError ? e : new IntellivueError("transport");
    closed = true;
    retire();
    life.abort();
    void feed?.close();
  }
  const aborted = () => {
    if (accepted && metadata && !busy && !closed) void close();
    else if (!closing) fail(new IntellivueError("aborted"));
  };
  signal?.addEventListener("abort", aborted, { once: true });
  if (signal?.aborted) {
    aborted();
    throw terminal;
  }
  const nowTicks = () => clock.kind === "client-monotonic" ? Math.floor((performance.now() - started) * 8) >>> 0 : integer(clock.nowTicks125us(), 0, 4294967295);
  const reading = (p) => Object.freeze({
    source,
    frame: p.frame,
    receivedTimeMs: p.receivedTimeMs,
    receivedDatagramIndex: p.index,
    peer: p.peer
  });
  function armIdle() {
    clearTimeout(idle);
    if (accepted && !closed)
      idle = setTimeout(
        () => fail(new IntellivueError("deadline")),
        Math.max(
          1,
          lastSend + accepted.associationTimeoutMs - performance.now()
        )
      );
  }
  async function write(bytes) {
    check();
    await feed.write(bytes);
    check();
    sent++;
    lastSend = performance.now();
    armIdle();
  }
  async function operate(fn) {
    check();
    if (busy) throw new IntellivueError("busy");
    busy = true;
    let timer;
    try {
      return await Promise.race([
        Promise.resolve().then(fn),
        new Promise((_, reject) => {
          timer = setTimeout(() => {
            const e = new IntellivueError("deadline");
            fail(e);
            reject(e);
          }, timeout);
        })
      ]);
    } catch (e) {
      if (!closed && !metadata && control?.kind === "accepted" && feed && !feed.closed) {
        let stop;
        try {
          await Promise.race([
            feed.write(encodeIntellivueAssociationControl("abort")).then(() => {
              abortSent = true;
            }),
            new Promise((resolve) => {
              stop = setTimeout(resolve, closeTimeout);
            })
          ]);
        } catch {
        } finally {
          clearTimeout(stop);
        }
      }
      fail(e);
      await close(false);
      throw terminal;
    } finally {
      clearTimeout(timer);
      busy = false;
    }
  }
  function snapshotPacket(d, index) {
    if (!Number.isSafeInteger(index + 1) || !d.peer || intellivuePeerAddress(d.peer.address) !== address || d.peer.port !== port)
      throw new IntellivueError("format");
    const base = {
      index,
      receivedTimeMs: d.receivedTimeMs,
      peer: Object.freeze({ address: d.peer.address, port: d.peer.port })
    };
    if (d.bytes[0] !== 225)
      return Object.freeze({
        ...base,
        kind: "control",
        frame: decodeIntellivueAssociation(d.bytes, {
          profile: offer2.profile,
          maxItems
        })
      });
    if (accepted && d.bytes.length > accepted.receiveMtu + 16) throw new IntellivueError("capacity");
    const frame = decodeIntellivueDataExport(d.bytes, {
      profile: offer2.profile,
      contextId: 2,
      maxItems
    });
    if (accepted && (frame.kind === "invoke" || frame.kind === "result" || frame.kind === "linked-result") && frame.commandLength > accepted.receiveMtu)
      throw new IntellivueError("capacity");
    return Object.freeze({ ...base, kind: "data", frame });
  }
  async function acknowledge(p) {
    latest = decodeIntellivueMdsCreate(p.frame, { maxItems });
    await write(encodeIntellivueMdsCreateResult(latest, nowTicks()));
  }
  async function handleControl(p) {
    control = p.frame;
    if (control.kind === "release-request") {
      await write(encodeIntellivueAssociationControl("release-response"));
      released = true;
    }
    fail(new IntellivueError(control.kind === "abort" ? "association-aborted" : "closed"));
    throw terminal;
  }
  function interval(plan) {
    return Math.max(
      plan.definition.intervalMs ?? 1e3,
      accepted.minPollPeriodTicks125us / 8
    );
  }
  function nextId() {
    for (let n = 0; n < 65536; n++) {
      counter = counter + 1 & 65535;
      if (!pending.has(counter)) return counter;
    }
    throw new IntellivueError("capacity");
  }
  async function issue(plan) {
    if (pending.size >= maxRequests) throw new IntellivueError("capacity");
    const def = plan?.definition ?? {
      kind: "single",
      objectType: "alerts",
      attributeGroup: 2065
    };
    const id = nextId(), time = performance.now(), period = def.activePeriodTicks125us === void 0 ? void 0 : def.activePeriodTicks125us / 8;
    const state = {
      plan,
      objectCode: classes[def.objectType],
      group: def.attributeGroup,
      number: id,
      kind: def.kind,
      period,
      expires: period === void 0 ? Infinity : time + period + replyTimeout,
      refresh: period === void 0 ? Infinity : time + period * 0.75,
      first: true,
      deadline: time + replyTimeout,
      sequence: 0
    };
    const { intervalMs: _, ...wire } = def;
    const bytes = encodeIntellivuePollRequest({
      ...wire,
      profile: offer2.profile,
      mds: latest,
      invokeId: id,
      pollNumber: id,
      negotiated: accepted
    });
    pending.set(id, state);
    if (plan) plan.current = id;
    await write(bytes);
    lastObjectSend.set(state.objectCode, performance.now());
    pollCount++;
    if (!plan) keepalives++;
  }
  function dueTime(plan) {
    const p = plan.current === void 0 ? void 0 : pending.get(plan.current);
    return Math.max(
      p?.refresh ?? 0,
      (lastObjectSend.get(classes[plan.definition.objectType]) ?? -Infinity) + interval(plan)
    );
  }
  async function maintain() {
    check();
    if (heartbeatFailed || plans.every((p) => p.failed) && pending.size === 0)
      throw new IntellivueError("remote-error");
    const now = performance.now();
    tracker.check(now);
    for (const [id, p] of pending) {
      if (p.first && now >= p.deadline) throw new IntellivueError("deadline");
      if (now >= p.expires) {
        pending.delete(id);
        if (p.plan?.current === id) p.plan.current = void 0;
      }
    }
    for (const plan of plans)
      if (!plan.failed && performance.now() >= dueTime(plan)) await issue(plan);
    const heartbeat = lastSend + accepted.associationTimeoutMs / 2;
    if (performance.now() >= heartbeat && ![...pending.values()].some((p) => !p.plan) && performance.now() >= (lastObjectSend.get(54) ?? -Infinity) + 1e3)
      await issue();
  }
  function nextMaintenance() {
    const now = performance.now(), times = [lastSend + accepted.associationTimeoutMs / 2];
    for (const plan of plans) if (!plan.failed) times.push(dueTime(plan));
    for (const p of pending.values()) {
      if (p.first) times.push(p.deadline);
      if (Number.isFinite(p.expires)) times.push(p.expires);
    }
    if (times[0] <= now)
      times[0] = Math.max(now + 100, (lastObjectSend.get(54) ?? 0) + 1e3);
    return Math.max(
      1,
      Math.min(...times.filter((t) => Number.isFinite(t))) - now
    );
  }
  async function nextPacket() {
    await maintain();
    check();
    let delivered, error, wake;
    void feed.read().then(
      (p) => {
        delivered = p;
        wake?.();
      },
      (e) => {
        error = e;
        wake?.();
      }
    );
    for (; ; ) {
      if (error) throw error;
      check();
      if (delivered) return delivered;
      let timer;
      await new Promise((resolve) => {
        wake = resolve;
        timer = setTimeout(resolve, nextMaintenance());
      });
      clearTimeout(timer);
      wake = void 0;
      if (error) throw error;
      check();
      if (delivered) return delivered;
      await maintain();
    }
  }
  function correlate(frame) {
    if (frame.kind !== "result" && frame.kind !== "linked-result" && frame.kind !== "error")
      throw new IntellivueError("format");
    const p = pending.get(frame.invokeId);
    if (!p) throw new IntellivueError("format");
    if (frame.kind === "error") {
      remoteError = frame;
      pending.delete(frame.invokeId);
      if (p.plan) {
        p.plan.failed = true;
        p.plan.current = void 0;
      } else heartbeatFailed = true;
      return;
    }
    const c = frame.command;
    if (frame.commandType !== 7 || c.kind !== "action" || !c.poll || c.actionType !== (p.kind === "single" ? 3094 : 61755) || ["objectClass", "contextId", "handle"].some(
      (k) => c.object[k] !== latest.object[k]
    ) || c.poll.pollNumber !== p.number || c.poll.polledObjectType.partition !== 1 || c.poll.polledObjectType.code !== p.objectCode || c.poll.polledAttributeGroup !== p.group)
      throw new IntellivueError("format");
    if (p.kind === "extended" && c.poll.sequenceNumber !== (p.groupSequence ?? p.sequence))
      throw new IntellivueError("format");
    const result = tracker.push(frame);
    if (result.kind === "pending") {
      p.groupSequence = c.poll.sequenceNumber ?? void 0;
      return;
    }
    p.groupSequence = void 0;
    p.first = false;
    p.sequence = p.sequence + 1 & 65535;
    if (p.period === void 0) {
      pending.delete(frame.invokeId);
      if (p.plan?.current === frame.invokeId) p.plan.current = void 0;
    }
  }
  async function close(graceful = true) {
    if (closing) return closing;
    const wasBusy = busy, canRelease = graceful && !closed && accepted !== void 0;
    terminal ??= new IntellivueError("closed");
    closed = true;
    retire();
    closing = (async () => {
      const stopAt = performance.now() + closeTimeout;
      let timer;
      const exchange = async () => {
        if (!canRelease) return;
        if (wasBusy) {
          try {
            await feed.write(encodeIntellivueAssociationControl("abort"));
            abortSent = true;
          } catch {
          }
          return;
        }
        try {
          await feed.write(
            encodeIntellivueAssociationControl("release-request")
          );
          for (let n = 0; n < 256; n++) {
            const p = await feed.read();
            if (p.kind === "control") {
              control = p.frame;
              if (control.kind === "release-response") {
                released = true;
                return;
              }
              if (control.kind === "release-request") {
                await feed.write(
                  encodeIntellivueAssociationControl("release-response")
                );
                released = true;
                return;
              }
              if (control.kind === "abort") return;
            }
            discarded++;
          }
        } catch {
        }
      };
      await Promise.race([
        exchange(),
        new Promise((resolve) => {
          timer = setTimeout(resolve, Math.max(1, stopAt - performance.now()));
        })
      ]);
      clearTimeout(timer);
      life.abort();
      const cleanup = feed?.close();
      let report;
      if (cleanup) {
        let t;
        report = await Promise.race([
          cleanup,
          new Promise((resolve) => {
            t = setTimeout(
              () => resolve(void 0),
              Math.max(0, stopAt - performance.now())
            );
          })
        ]);
        clearTimeout(t);
      }
      return Object.freeze({
        forced: !report || report.forced || !released && accepted !== void 0,
        portClosed: report?.portClosed ?? false,
        nativeAcquisitionStopped: false,
        associationReleased: released,
        abortSent,
        discardedDuringClose: discarded
      });
    })();
    return closing;
  }
  await operate(async () => {
    feed = await connectDatagramFeed2(
      {
        source,
        openDatagrams: o.openDatagrams,
        signal: life.signal,
        timeoutMs: timeout,
        closeTimeoutMs: closeTimeout,
        maxDatagramBytes: 1380,
        maxPacketsPerDatagram: 1,
        allowWrites: true
      },
      IntellivueError,
      (d, c) => ({
        batch: snapshotPacket(d, c.index),
        packetCount: d.bytes[0] === 225 ? 1 : 0
      })
    );
    check();
    await write(request);
    const response = await feed.read();
    if (response.kind !== "control") throw new IntellivueError("format");
    control = response.frame;
    if (control.kind === "refused") throw new IntellivueError("association-refused");
    if (control.kind === "abort") throw new IntellivueError("association-aborted");
    accepted = negotiateIntellivueAssociation(offer2, control);
    for (const plan of plans) {
      const d = plan.definition;
      if (d.kind === "extended" && !accepted.extension || d.objectType === "waves" && !accepted.extension?.waveforms)
        throw new IntellivueError("capability");
      if (d.activePeriodTicks125us !== void 0 && d.activePeriodTicks125us / 8 < interval(plan) * 2)
        throw new IntellivueError("input");
    }
    const created = await feed.read();
    if (created.kind !== "data") throw new IntellivueError("format");
    await acknowledge(created);
    initial = reading(created);
    metadata = snapshotIntellivueMetadata({
      mode: "active-read-only",
      profile: offer2.profile,
      contextId: 2,
      maxPacketBytes: 1380,
      maxItems,
      initialDatagramIndex: feed.stats().datagrams
    });
    armIdle();
  });
  return Object.freeze({
    source,
    get closed() {
      return closed || feed.closed;
    },
    metadata() {
      check();
      return metadata;
    },
    association: () => accepted,
    mds: () => latest,
    initialCreate: () => initial,
    lastControl: () => control,
    lastRemoteError: () => remoteError,
    stats: () => Object.freeze({
      ...feed.stats(),
      sent,
      polls: pollCount,
      keepalives,
      requests: pending.size,
      retainedReplyBytes: tracker.stats().bufferedBytes
    }),
    read: () => operate(async () => {
      const p = await nextPacket();
      if (p.kind === "control") return handleControl(p);
      if (p.frame.kind === "invoke" && p.frame.commandType === 1 && p.frame.command.kind === "event" && p.frame.command.eventType === 3334)
        await acknowledge(p);
      else correlate(p.frame);
      return reading(p);
    }),
    close: () => close()
  });
}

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
  for (const [key, value] of Object.entries(options.routes ?? {})) {
    if (!Object.hasOwn(healthGetters, key) || !value || typeof value.read !== "function" || typeof value.select !== "function" || value.raw !== void 0 && typeof value.raw !== "function" || value.readerKey !== void 0 && (typeof value.readerKey !== "string" || !value.readerKey.length || value.readerKey.length > 256 || value.readerKey.includes("\0")))
      throw new TypeError("Invalid pull route");
    routes.set(key, Object.freeze({ ...value }));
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

// src/integrations/philips-intellivue/device.ts
function ids(input, required = false) {
  if (input === void 0) {
    if (required) throw new IntellivueError("input");
    return;
  }
  if (!Array.isArray(input) || input.length < 1 || input.length > 256)
    throw new IntellivueError("input");
  const list = [];
  for (let i = 0; i < input.length; i++) {
    const d = Object.getOwnPropertyDescriptor(input, String(i));
    if (!d || !("value" in d)) throw new IntellivueError("input");
    list.push(integer(d.value, 0, 65535));
  }
  if (new Set(list).size !== list.length) throw new IntellivueError("input");
  for (const key of Reflect.ownKeys(input))
    if (key !== "length" && (typeof key !== "string" || !/^(0|[1-9][0-9]*)$/.test(key) || Number(key) >= input.length))
      throw new IntellivueError("input");
  return Object.freeze(list);
}
function selector(input) {
  const s = fields(input, [
    "kind",
    "physioIds",
    "attributeIds",
    "contextIds",
    "handles",
    "unitCodes"
  ]);
  if (!["numeric", "wave", "attributes"].includes(s.kind))
    throw new IntellivueError("input");
  if (s.kind === "attributes" && s.physioIds !== void 0 || s.kind !== "numeric" && s.unitCodes !== void 0)
    throw new IntellivueError("input");
  return Object.freeze({
    kind: s.kind,
    contextIds: ids(s.contextIds),
    handles: ids(s.handles),
    attributeIds: ids(s.attributeIds, s.kind === "attributes"),
    ...s.kind !== "attributes" ? { physioIds: ids(s.physioIds, true) } : {},
    ...s.kind === "numeric" ? { unitCodes: ids(s.unitCodes) } : {}
  });
}
function select(r, s) {
  const records = [];
  const accept = (contextId, handle, a) => {
    if (s.contextIds && !s.contextIds.includes(contextId) || s.handles && !s.handles.includes(handle) || s.attributeIds && !s.attributeIds.includes(a.id))
      return;
    const add = (value) => records.push(Object.freeze({ contextId, handle, attribute: a, value }));
    if (s.kind === "attributes") {
      add(a);
      return;
    }
    if (s.kind === "numeric") {
      const values = a.kind === "numeric" ? [a.value] : a.kind === "numeric-compound" ? a.values : [];
      for (const n of values)
        if (s.physioIds.includes(n.physioId) && (!s.unitCodes || s.unitCodes.includes(n.unitCode)))
          add(n);
    } else {
      const values = a.kind === "wave" ? [a.value] : a.kind === "wave-compound" ? a.values : [];
      for (const w of values) if (s.physioIds.includes(w.physioId)) add(w);
    }
  };
  const f = r.frame;
  if (f.kind === "result" || f.kind === "linked-result" || f.kind === "invoke") {
    const c = f.command;
    if (c.kind === "action" && c.poll)
      for (const context of c.poll.contexts)
        for (const o of context.observations)
          for (const a of o.attributes) accept(context.contextId, o.handle, a);
    else if (c.kind === "get-result" || c.kind === "set-result")
      for (const a of c.attributes)
        accept(c.object.contextId, c.object.handle, a);
  }
  return records.length ? Object.freeze({ records: Object.freeze(records) }) : void 0;
}
function intellivueDevice(mapping, input) {
  const m = fields(mapping, Object.keys(healthGetters)), o = fields(input, ["connect", "maxSkippedReadings", "transport"]);
  if (o.transport !== void 0 && o.transport !== "intellivue-authorized-packets" && o.transport !== "intellivue-udp")
    throw new IntellivueError("input");
  if (!Object.keys(m).length || typeof o.connect !== "function")
    throw new IntellivueError("input");
  const selected = /* @__PURE__ */ new Map();
  for (const [k, v] of Object.entries(m)) {
    if (k === "profile" || k === "activity") {
      if (v !== true) throw new IntellivueError("input");
      selected.set(k, true);
    } else selected.set(k, selector(v));
  }
  const states = /* @__PURE__ */ new WeakMap();
  const next = async (c) => {
    const r = await c.read(), s = states.get(c);
    assertDecodedIntellivueFrame(r?.frame, s.metadata);
    if (!Number.isSafeInteger(s.next + 1) || r.receivedDatagramIndex !== s.next || !Number.isFinite(r.receivedTimeMs) || r.frame.contextId !== s.metadata.contextId || r.frame.raw.length > s.metadata.maxPacketBytes || !r.source || ["targetUserId", "connectionId", "deviceId", "transport"].some(
      (k) => r.source[k] !== s.source[k]
    ))
      throw new IntellivueError("format");
    if (r.peer && (typeof r.peer.address !== "string" || !r.peer.address.length || !Number.isInteger(r.peer.port) || r.peer.port < 1 || r.peer.port > 65535))
      throw new IntellivueError("format");
    s.next++;
    return r;
  };
  const routes = Object.fromEntries(
    [...selected].map(([k, s]) => [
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
    id: "philips-intellivue",
    transport: o.transport ?? "intellivue-authorized-packets",
    connect: o.connect,
    routes,
    maxSkippedReadings: integer(o.maxSkippedReadings ?? 64, 1, 4096),
    validate: (c) => {
      const metadata = snapshotIntellivueMetadata(c.metadata());
      states.set(c, {
        source: snapshotIntellivueSource(c.source),
        metadata,
        next: metadata.mode === "active-read-only" ? metadata.initialDatagramIndex : 0
      });
    }
  });
}
export {
  IntellivueError,
  createIntellivueTransactionTracker,
  decodeIntellivueAssociation,
  decodeIntellivueDataExport,
  decodeIntellivueFloat,
  decodeIntellivueMdsCreate,
  decodeIntellivueMeasurementState,
  encodeIntellivueAssociationControl,
  encodeIntellivueAssociationRequest,
  encodeIntellivueMdsCreateResult,
  encodeIntellivuePollRequest,
  intellivueDevice,
  intellivueMetadataDefinitions,
  negotiateIntellivueAssociation,
  openIntellivueFeed,
  openIntellivueSession
};
