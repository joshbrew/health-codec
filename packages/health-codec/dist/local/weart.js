// src/files/binary.ts
var HealthImportError = class extends Error {
  constructor(code, offset = 0) {
    super(`Health file import failed: ${code} at ${offset}`);
    this.code = code;
    this.offset = offset;
    this.name = "HealthImportError";
  }
  code;
  offset;
};
function utf8Length(text) {
  let length = 0;
  for (const c of text) {
    const n = c.codePointAt(0);
    if (n >= 55296 && n <= 57343) throw new HealthImportError("format");
    length += n < 128 ? 1 : n < 2048 ? 2 : n < 65536 ? 3 : 4;
  }
  return length;
}

// src/files/json.ts
function parseBoundedJson(text, maxValues, maxDepth, error, options) {
  let at = 0, count = 0;
  const fail = () => {
    throw error("format");
  };
  const ws = () => {
    while (at < text.length && " \r\n	".includes(text[at])) at++;
  };
  const charge = () => {
    if (++count > maxValues) throw error("capacity");
  };
  const string2 = () => {
    const start = at++;
    let escaped = false;
    while (at < text.length) {
      const c = text[at++];
      if (!escaped && c === '"') {
        try {
          const s = JSON.parse(text.slice(start, at));
          utf8Length(s);
          return s;
        } catch {
          return fail();
        }
      }
      if (!escaped && c === "\\") escaped = true;
      else escaped = false;
    }
    return fail();
  };
  const numeric3 = /-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?/y;
  const read = (depth) => {
    if (depth > maxDepth) throw error("capacity");
    charge();
    ws();
    const c = text[at];
    if (c === '"') return string2();
    if (options?.nonFinite === "number")
      for (const [token2, value2] of [
        ["NaN", NaN],
        ["Infinity", Infinity],
        ["-Infinity", -Infinity]
      ]) {
        if (text.startsWith(token2, at)) {
          at += token2.length;
          return value2;
        }
      }
    if (c === "{" || c === "[") {
      const object2 = c === "{", result = object2 ? /* @__PURE__ */ Object.create(null) : [];
      at++;
      ws();
      if (text[at] === (object2 ? "}" : "]")) {
        at++;
        return Object.freeze(result);
      }
      while (true) {
        if (object2) {
          if (text[at] !== '"') return fail();
          charge();
          const k = string2();
          ws();
          if (text[at++] !== ":" || Object.hasOwn(result, k)) return fail();
          result[k] = read(depth + 1);
        } else result.push(read(depth + 1));
        ws();
        const next = text[at++];
        if (next === (object2 ? "}" : "]")) return Object.freeze(result);
        if (next !== ",") return fail();
        ws();
      }
    }
    for (const [token2, value2] of [
      ["true", true],
      ["false", false],
      ["null", null]
    ])
      if (text.startsWith(token2, at)) {
        at += token2.length;
        return value2;
      }
    numeric3.lastIndex = at;
    const m = numeric3.exec(text);
    if (!m) return fail();
    at = numeric3.lastIndex;
    const n = Number(m[0]);
    if (!Number.isFinite(n) || Number.isInteger(n) && !Number.isSafeInteger(n) && options?.unsafeIntegers !== "number") {
      if (options?.unsafeIntegers === "bigint" && /^-?\d+$/.test(m[0])) {
        if (m[0].length > 4096) throw error("capacity");
        return BigInt(m[0]);
      }
      return fail();
    }
    const [mantissa, exponent = "0"] = m[0].toLowerCase().split("e"), digits = mantissa.replace("-", "").replace(".", ""), scale = Number(exponent) - (mantissa.split(".")[1]?.length ?? 0);
    if (Number.isInteger(n) && scale < 0) {
      const tail = -scale;
      if (tail > digits.length ? !/^0+$/.test(digits) : !/^0*$/.test(digits.slice(-tail)))
        return fail();
    }
    return n;
  };
  const value = read(0);
  ws();
  if (at !== text.length) return fail();
  return value;
}

// src/local/haptics-request.ts
function hapticsFields(input, keys, error) {
  if (!input || typeof input !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(input)))
    throw error();
  const out = /* @__PURE__ */ Object.create(null);
  for (const key of Reflect.ownKeys(input)) {
    const d = Object.getOwnPropertyDescriptor(input, key);
    if (typeof key !== "string" || !keys.includes(key) || !d.enumerable || !("value" in d))
      throw error();
    out[key] = d.value;
  }
  return out;
}

// src/integrations/weart/error.ts
var WeartError = class extends Error {
  constructor(code, rawBytes) {
    super("WEART: " + code);
    this.code = code;
    this.rawBytes = rawBytes;
    this.name = "WeartError";
  }
  code;
  rawBytes;
};

// src/integrations/weart/constants.ts
var weartTextures = Object.freeze({
  ClickNormal: 0,
  ClickSoft: 1,
  DoubleClick: 2,
  AluminiumFineMeshSlow: 3,
  AluminiumFineMeshFast: 4,
  PlasticMeshSlow: 5,
  ProfiledAluminiumMeshMedium: 6,
  ProfiledAluminiumMeshFast: 7,
  RhombAluminiumMeshMedium: 8,
  TextileMeshMedium: 9,
  CrushedRock: 10,
  VenetianGranite: 11,
  SilverOak: 12,
  LaminatedWood: 13,
  ProfiledRubberSlow: 14,
  VelcroHooks: 15,
  VelcroLoops: 16,
  PlasticFoil2: 17,
  Leather: 18,
  Cotton1: 19,
  Aluminium: 20,
  DoubleSidedTape: 21
});
var weartHands = Object.freeze(["LEFT", "RIGHT"]);
var weartPoints = Object.freeze([
  "THUMB",
  "INDEX",
  "MIDDLE",
  "ANNULAR",
  "PINKY",
  "PALM"
]);
var weartJsonQueries = Object.freeze([
  "RAW_DATA_ON",
  "RAW_DATA_OFF",
  "MW_GET_STATUS",
  "WA_GET_STATUS",
  "DEVICES_GET_STATUS"
]);
var weartJsonMessages = Object.freeze([
  "RAW_DATA",
  "RAW_DATA_TD_PRO",
  "RAW_SENSOR_ON_MASK",
  "TRACKING_BENDING_G2",
  "MW_STATUS",
  "WA_STATUS",
  "DEVICES_STATUS",
  "WEART_TD_PRO_STATUS"
]);
var weartCsvControls = Object.freeze([
  "StopFromClient",
  "StartCalibration",
  "StopCalibration",
  "exit",
  "disconnect"
]);

// src/integrations/weart/reader.ts
var decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
var encoder = new TextEncoder();
var bad = () => {
  throw new WeartError("format");
};
function object(v) {
  if (!v || typeof v !== "object" || Array.isArray(v)) return bad();
  return v;
}
function numeric(v) {
  if (typeof v !== "number" || !Number.isFinite(v)) return bad();
  return v;
}
function string(v) {
  if (typeof v !== "string") return bad();
  return v;
}
function bool(v) {
  if (typeof v !== "boolean") return bad();
}
function hand(v) {
  if (!weartHands.includes(v)) return bad();
  return v;
}
function point(v) {
  if (!weartPoints.includes(v)) return bad();
  return v;
}
function array(v, fn) {
  if (!Array.isArray(v) || v.length > 4096) return bad();
  for (const x of v) fn(x);
}
function optional(o, keys, check) {
  for (const k of keys) if (Object.hasOwn(o, k)) check(o[k]);
}
function nullable(v, check) {
  if (v !== null) check(v);
}
function vec(v, q = false) {
  const o = object(v);
  for (const k of q ? ["x", "y", "z", "w"] : ["x", "y", "z"]) numeric(o[k]);
}
var sides = (v) => {
  const o = object(v);
  optional(o, ["macAddress"], string);
  optional(o, ["handSide"], hand);
  return o;
};
function connected(v) {
  const o = object(v);
  optional(
    o,
    [
      "bluetoothOn",
      "bluetoothConnected",
      "wifiOn",
      "wifiConnected",
      "usbConnected"
    ],
    bool
  );
}
function master(v) {
  const o = object(v);
  optional(o, ["batteryLevel"], numeric);
  optional(
    o,
    ["charging", "chargeCompleted", "imuFault", "adcFault", "buttonPushed"],
    bool
  );
  optional(o, ["connection"], (v2) => nullable(v2, connected));
}
function node(v) {
  const o = object(v);
  optional(o, ["id"], string);
  optional(o, ["connected", "imuFault", "adcFault", "tofFault"], bool);
}
function g1Device(v) {
  const o = sides(v);
  optional(o, ["batteryLevel"], numeric);
  optional(o, ["charging"], bool);
  optional(
    o,
    ["thimbles"],
    (v2) => array(v2, (t) => {
      const o2 = object(t);
      optional(o2, ["id", "errorDesc"], string);
      optional(o2, ["connected"], bool);
      optional(o2, ["statusCode"], numeric);
    })
  );
}
function proDevice(v) {
  const o = sides(v);
  optional(o, ["signalStrength"], numeric);
  optional(o, ["sensorsCalibDate"], string);
  optional(o, ["master"], (v2) => nullable(v2, master));
  optional(o, ["nodes"], (v2) => array(v2, node));
}
function checkJson(type, data) {
  const o = object(data);
  switch (type) {
    case "MW_STATUS":
    case "WA_STATUS":
      optional(o, ["status", "version", "errorDesc"], string);
      optional(o, ["statusCode", "timestamp"], numeric);
      optional(o, ["actuationsEnabled"], bool);
      optional(o, ["connectedDevices"], (v) => array(v, sides));
      {
        optional(o, ["warningCode"], numeric);
        optional(o, ["warningDesc", "connectionType"], string);
        optional(
          o,
          ["autoconnection", "trackingPlayback", "rawDataLog", "sensorOnMask"],
          bool
        );
      }
      break;
    case "DEVICES_STATUS":
      optional(o, ["devices"], (v) => array(v, g1Device));
      break;
    case "WEART_TD_PRO_STATUS":
      optional(o, ["devices"], (v) => array(v, proDevice));
      break;
    default:
      hand(o.handSide);
      for (const k of type === "RAW_DATA_TD_PRO" || type === "TRACKING_BENDING_G2" ? ["thumb", "index", "middle", "annular", "pinky", "palm"] : ["thumb", "index", "middle", "palm"]) {
        if (!Object.hasOwn(o, k) || o[k] === null) continue;
        const sensor = object(o[k]);
        if (type === "TRACKING_BENDING_G2")
          optional(sensor, ["closure", "abduction"], numeric);
        else if (type === "RAW_SENSOR_ON_MASK")
          optional(
            sensor,
            [
              "ntcTemperatureRaw",
              "ntcTemperatureConverted",
              "forceSensingRaw",
              "forceSensingConverted"
            ],
            numeric
          );
        else {
          optional(
            sensor,
            ["accelerometer", "gyroscope"],
            (v) => nullable(v, vec)
          );
          if (type === "RAW_DATA")
            optional(
              sensor,
              ["timeOfFlight"],
              (v) => nullable(v, (v2) => numeric(object(v2).distance))
            );
        }
      }
      if (type === "TRACKING_BENDING_G2")
        optional(
          o,
          ["wrist"],
          (v) => nullable(
            v,
            (v2) => optional(
              object(v2),
              ["quaternion"],
              (v3) => nullable(v3, (v4) => vec(v4, true))
            )
          )
        );
  }
}
function tokenNumber(s, integer = false) {
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(s)) return bad();
  const n = Number(s);
  if (!Number.isFinite(n) || integer && !Number.isSafeInteger(n))
    return bad();
  return n;
}
function csv(type, fields2) {
  const count = (n) => {
    if (fields2.length !== n) bad();
  };
  const done = (data) => Object.freeze({
    known: true,
    format: "csv",
    type,
    data,
    fields: fields2
  });
  if (weartCsvControls.includes(type)) {
    count(0);
    return done(Object.freeze({}));
  }
  if (type === "StartFromClient") {
    if (!fields2.length) return done(Object.freeze({ tracking: "DEFAULT" }));
    count(3);
    if (fields2[2] !== "TrackType1" || !fields2[0] || !fields2[1]) return bad();
    return done(
      Object.freeze({
        tracking: "WEART_HAND",
        clientType: fields2[0],
        clientVersion: fields2[1]
      })
    );
  }
  if (type === "CalibrationStatus" || type === "CalibrationResult") {
    count(2);
    if (fields2[0] !== "0" && fields2[0] !== "1") return bad();
    const handSide = fields2[0] === "0" ? "LEFT" : "RIGHT", value = tokenNumber(fields2[1], true);
    return done(
      Object.freeze(
        type === "CalibrationStatus" ? { handSide, status: value } : {
          handSide,
          resultCode: value,
          success: value === 0 ? true : value === 1 ? false : null
        }
      )
    );
  }
  if (type === "Tracking") {
    let marker = "absent", values = fields2;
    if (fields2[0] === "TrackType1") {
      marker = "TrackType1";
      values = fields2.slice(1);
    } else if (fields2[0] === "") {
      marker = "";
      values = fields2.slice(1);
    }
    if (values.length !== 8) return bad();
    const v = values.map((s) => tokenNumber(s, true));
    if (v.some((n) => n < 0 || n > 255)) return bad();
    return done(
      Object.freeze({
        tracking: marker === "TrackType1" ? "WEART_HAND" : "DEFAULT",
        marker,
        values: Object.freeze(v),
        RIGHT: Object.freeze(
          marker === "TrackType1" ? {
            index: v[0],
            thumb: v[1],
            thumbAbduction: v[2],
            middle: v[3]
          } : { thumb: v[0], index: v[1], middle: v[2], palm: v[3] }
        ),
        LEFT: Object.freeze(
          marker === "TrackType1" ? {
            index: v[4],
            thumb: v[5],
            thumbAbduction: v[6],
            middle: v[7]
          } : { thumb: v[4], index: v[5], middle: v[6], palm: v[7] }
        )
      })
    );
  }
  if (["stopTemperature", "stopForce", "stopTexture"].includes(type)) {
    count(2);
    return done(
      Object.freeze({ handSide: hand(fields2[0]), point: point(fields2[1]) })
    );
  }
  if (type === "temperature") {
    count(3);
    return done(
      Object.freeze({
        level: tokenNumber(fields2[0]),
        handSide: hand(fields2[1]),
        point: point(fields2[2])
      })
    );
  }
  if (type === "force") {
    count(5);
    return done(
      Object.freeze({
        force: Object.freeze(fields2.slice(0, 3).map((s) => tokenNumber(s))),
        handSide: hand(fields2[3]),
        point: point(fields2[4])
      })
    );
  }
  if (type === "texture") {
    count(7);
    return done(
      Object.freeze({
        index: tokenNumber(fields2[0], true),
        velocity: Object.freeze(fields2.slice(1, 4).map((s) => tokenNumber(s))),
        volume: tokenNumber(fields2[4]),
        handSide: hand(fields2[5]),
        point: point(fields2[6])
      })
    );
  }
  return Object.freeze({ known: false, format: "csv", type, fields: fields2 });
}
function decodeWeartMessage(input, options = {}) {
  const config = hapticsFields(
    options,
    ["maxFrameBytes"],
    () => new WeartError("input")
  );
  const max = config.maxFrameBytes ?? 1048576;
  if (!Number.isInteger(max) || max < 1 || max > 16777216)
    throw new WeartError("input");
  let bytes;
  if (typeof input === "string") {
    try {
      if (utf8Length(input) > max) throw new WeartError("capacity");
    } catch (e) {
      throw e instanceof WeartError ? e : new WeartError("format");
    }
    bytes = encoder.encode(input);
  } else {
    if (!(input instanceof Uint8Array) || typeof SharedArrayBuffer !== "undefined" && input.buffer instanceof SharedArrayBuffer)
      throw new WeartError("input");
    if (input.byteLength > max) throw new WeartError("capacity");
    bytes = new Uint8Array(input);
  }
  return decodeOwnedWeartMessage(bytes);
}
function decodeOwnedWeartMessage(bytes) {
  let rawText = "";
  try {
    rawText = decoder.decode(bytes);
    if (!rawText.length || rawText.includes("~")) return bad();
    let message;
    if (rawText.trimStart().startsWith("{")) {
      const native = object(
        parseBoundedJson(
          rawText,
          1e5,
          16,
          (code) => new WeartError(code === "capacity" ? "capacity" : "format")
        )
      );
      const type = string(native.type);
      if (!type.length || type.length > 256) return bad();
      if (weartJsonMessages.includes(
        type
      ) || weartJsonQueries.includes(type)) {
        if (typeof native.ts !== "number" || !Number.isSafeInteger(native.ts))
          return bad();
        if (weartJsonMessages.includes(type)) {
          checkJson(type, native.data);
          message = Object.freeze({
            known: true,
            format: "json",
            type,
            ts: native.ts,
            data: native.data,
            native
          });
        } else
          message = Object.freeze({
            known: true,
            format: "json",
            type,
            ts: native.ts,
            native
          });
      } else
        message = Object.freeze({
          known: false,
          format: "json",
          type,
          native
        });
    } else {
      if (/[\x00-\x1f\x7f]/.test(rawText)) return bad();
      const values = rawText.split(":");
      if (values.length > 256) return bad();
      const type = values.shift();
      if (!type.length || type.length > 256) return bad();
      message = csv(type, Object.freeze(values));
    }
    return Object.freeze({ rawText, rawBytes: bytes, message });
  } catch (e) {
    if (e instanceof WeartError) throw new WeartError(e.code, bytes);
    throw new WeartError("format", bytes);
  }
}

// src/integrations/weart/writer.ts
var fields = (v, keys) => hapticsFields(v, keys, () => new WeartError("input"));
var encoder2 = new TextEncoder();
var numeric2 = (v, min = -Number.MAX_VALUE, max = Number.MAX_VALUE) => {
  if (typeof v !== "number" || !Number.isFinite(v) || v < min || v > max)
    throw new WeartError("input");
  return v;
};
function vector(v) {
  if (!Array.isArray(v) || v.length !== 3 || Reflect.ownKeys(v).length !== 4)
    throw new WeartError("input");
  return [0, 1, 2].map((i) => {
    const d = Object.getOwnPropertyDescriptor(v, String(i));
    if (!d || !d.enumerable || !("value" in d)) throw new WeartError("input");
    return numeric2(d.value);
  });
}
var token = (v) => {
  if (typeof v !== "string" || !v.length || v.length > 128 || !/^[A-Za-z0-9_.-]+$/.test(v))
    throw new WeartError("input");
  return v;
};
function target(r) {
  if (!weartHands.includes(r.handSide) || !weartPoints.includes(r.point))
    throw new WeartError("input");
  return [r.handSide, r.point];
}
var join = (values) => values.map((v) => typeof v === "number" && Object.is(v, -0) ? "-0" : String(v)).join(":");
function encode(request) {
  const r = fields(request, [
    "type",
    "tracking",
    "clientType",
    "clientVersion",
    "handSide",
    "point",
    "level",
    "force",
    "index",
    "velocity",
    "volume",
    "ts"
  ]);
  const type = r.type;
  if (weartJsonQueries.includes(type)) {
    const v = fields(request, ["type", "ts"]);
    if (typeof v.ts !== "number" || !Number.isSafeInteger(v.ts))
      throw new WeartError("input");
    return {
      text: JSON.stringify({ type, ts: v.ts }),
      scope: type === "MW_GET_STATUS" || type === "WA_GET_STATUS" || type === "DEVICES_GET_STATUS" ? "query" : "middleware-control"
    };
  }
  if (weartCsvControls.includes(type)) {
    fields(request, ["type"]);
    return { text: type, scope: "middleware-control" };
  }
  if (type === "StartFromClient") {
    if (r.tracking === "DEFAULT") {
      fields(request, ["type", "tracking"]);
      return { text: "StartFromClient", scope: "middleware-control" };
    }
    const v = fields(request, [
      "type",
      "tracking",
      "clientType",
      "clientVersion"
    ]);
    if (v.tracking !== "WEART_HAND") throw new WeartError("input");
    return {
      text: [
        "StartFromClient",
        token(v.clientType),
        token(v.clientVersion),
        "TrackType1"
      ].join(":"),
      scope: "middleware-control"
    };
  }
  if (type === "temperature") {
    const v = fields(request, ["type", "handSide", "point", "level"]);
    return {
      text: join([type, numeric2(v.level, 0, 1), ...target(v)]),
      scope: "target-output"
    };
  }
  if (type === "force") {
    const v = fields(request, ["type", "handSide", "point", "force"]);
    return {
      text: join([type, ...vector(v.force), ...target(v)]),
      scope: "target-output"
    };
  }
  if (type === "texture") {
    const v = fields(request, [
      "type",
      "handSide",
      "point",
      "index",
      "velocity",
      "volume"
    ]);
    const index = numeric2(v.index, 0, 255);
    if (!Number.isInteger(index) || index > 21 && index !== 255)
      throw new WeartError("input");
    return {
      text: join([
        type,
        index,
        ...vector(v.velocity),
        numeric2(v.volume, 0, 100),
        ...target(v)
      ]),
      scope: "target-output"
    };
  }
  if (type === "stopTemperature" || type === "stopForce" || type === "stopTexture") {
    const v = fields(request, ["type", "handSide", "point"]);
    return { text: [type, ...target(v)].join(":"), scope: "target-output" };
  }
  throw new WeartError("input");
}
function encodeWeartCommand(request) {
  return encoder2.encode(encode(request).text + "~");
}
function weartCommandScope(request) {
  return encode(request).scope;
}

// src/integrations/weart/framer.ts
var WeartDecoder = class {
  #max;
  #maxChunk;
  #maxFrames;
  #buffer;
  #used = 0;
  #bytes = 0;
  #frames = 0;
  #unknown = 0;
  #empty = 0;
  #finished = false;
  #error;
  constructor(options = {}) {
    const o = hapticsFields(
      options,
      ["maxFrameBytes", "maxChunkBytes", "maxFramesPerPush"],
      () => new WeartError("input")
    );
    const limit = (v, def, max) => {
      const n = v ?? def;
      if (typeof n !== "number" || !Number.isInteger(n) || n < 1 || n > max)
        throw new WeartError("input");
      return n;
    };
    this.#max = limit(o.maxFrameBytes, 1048576, 16777216);
    this.#maxChunk = limit(o.maxChunkBytes, 1048576, 16777216);
    this.#maxFrames = limit(o.maxFramesPerPush, 1024, 16384);
    this.#buffer = new Uint8Array(Math.min(4096, this.#max));
  }
  #append(bytes) {
    const end = this.#used + bytes.length;
    if (end > this.#max)
      throw new WeartError("capacity", this.#buffer.slice(0, this.#used));
    if (end > this.#buffer.length) {
      const b = new Uint8Array(
        Math.min(this.#max, Math.max(end, this.#buffer.length * 2))
      );
      b.set(this.#buffer.subarray(0, this.#used));
      this.#buffer = b;
    }
    this.#buffer.set(bytes, this.#used);
    this.#used = end;
  }
  push(bytes) {
    if (this.#error) throw this.#error;
    if (this.#finished) throw new WeartError("closed");
    if (!(bytes instanceof Uint8Array) || typeof SharedArrayBuffer !== "undefined" && bytes.buffer instanceof SharedArrayBuffer)
      throw new WeartError("input");
    try {
      if (bytes.length > this.#maxChunk || this.#bytes > Number.MAX_SAFE_INTEGER - bytes.length)
        throw new WeartError("capacity");
      this.#bytes += bytes.length;
      const out = [];
      let start = 0;
      for (let i = 0; i < bytes.length; i++)
        if (bytes[i] === 126) {
          this.#append(bytes.subarray(start, i));
          start = i + 1;
          if (!this.#used) {
            this.#empty++;
            continue;
          }
          if (out.length >= this.#maxFrames)
            throw new WeartError("capacity", this.#buffer.slice(0, this.#used));
          const frame = decodeOwnedWeartMessage(
            this.#buffer.slice(0, this.#used)
          );
          this.#used = 0;
          this.#frames++;
          if (!frame.message.known) this.#unknown++;
          out.push(frame);
        }
      this.#append(bytes.subarray(start));
      return Object.freeze(out);
    } catch (e) {
      this.#error = e instanceof WeartError ? e : new WeartError("format");
      throw this.#error;
    }
  }
  finish() {
    if (this.#error) throw this.#error;
    if (this.#finished) return;
    this.#finished = true;
    if (this.#used) {
      this.#error = new WeartError(
        "truncated",
        this.#buffer.slice(0, this.#used)
      );
      throw this.#error;
    }
  }
  stats() {
    return Object.freeze({
      bytes: this.#bytes,
      frames: this.#frames,
      unknownFrames: this.#unknown,
      emptyFrames: this.#empty,
      bufferedBytes: this.#used,
      finished: this.#finished,
      failed: this.#error !== void 0
    });
  }
};
export {
  WeartDecoder,
  WeartError,
  decodeWeartMessage,
  encodeWeartCommand,
  weartCommandScope,
  weartCsvControls,
  weartHands,
  weartJsonMessages,
  weartJsonQueries,
  weartPoints,
  weartTextures
};
