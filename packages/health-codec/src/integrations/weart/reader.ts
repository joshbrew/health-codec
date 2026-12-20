import { parseBoundedJson } from "../../files/json.js";
import { utf8Length } from "../../files/binary.js";
import { hapticsFields } from "../../local/haptics-request.js";
import { WeartError } from "./error.js";
import {
  weartHands,
  weartPoints,
  weartCsvControls,
  weartJsonQueries,
  weartJsonMessages,
} from "./constants.js";
import type { JsonValue } from "../../files/json.js";
import type {
  WeartFrame,
  WeartMessage,
  WeartHand,
  WeartPoint,
  WeartG1Tracking,
  WeartJsonObject,
} from "./types.js";
const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }),
  encoder = new TextEncoder();
const bad = (): never => {
  throw new WeartError("format");
};
function object(v: unknown): Record<string, JsonValue> {
  if (!v || typeof v !== "object" || Array.isArray(v)) return bad();
  return v as Record<string, JsonValue>;
}
function numeric(v: unknown) {
  if (typeof v !== "number" || !Number.isFinite(v)) return bad();
  return v;
}
function string(v: unknown) {
  if (typeof v !== "string") return bad();
  return v;
}
function bool(v: unknown) {
  if (typeof v !== "boolean") return bad();
}
function hand(v: unknown): WeartHand {
  if (!weartHands.includes(v as WeartHand)) return bad();
  return v as WeartHand;
}
function point(v: unknown): WeartPoint {
  if (!weartPoints.includes(v as WeartPoint)) return bad();
  return v as WeartPoint;
}
function array(v: unknown, fn: (v: unknown) => void) {
  if (!Array.isArray(v) || v.length > 4096) return bad();
  for (const x of v) fn(x);
}
function optional(
  o: Record<string, JsonValue>,
  keys: readonly string[],
  check: (v: unknown) => unknown,
) {
  for (const k of keys) if (Object.hasOwn(o, k)) check(o[k]);
}
function nullable(v: unknown, check: (v: unknown) => unknown) {
  if (v !== null) check(v);
}
function vec(v: unknown, q = false) {
  const o = object(v);
  for (const k of q ? ["x", "y", "z", "w"] : ["x", "y", "z"]) numeric(o[k]);
}
const sides = (v: unknown) => {
  const o = object(v);
  optional(o, ["macAddress"], string);
  optional(o, ["handSide"], hand);
  return o;
};
function connected(v: unknown) {
  const o = object(v);
  optional(
    o,
    [
      "bluetoothOn",
      "bluetoothConnected",
      "wifiOn",
      "wifiConnected",
      "usbConnected",
    ],
    bool,
  );
}
function master(v: unknown) {
  const o = object(v);
  optional(o, ["batteryLevel"], numeric);
  optional(
    o,
    ["charging", "chargeCompleted", "imuFault", "adcFault", "buttonPushed"],
    bool,
  );
  optional(o, ["connection"], (v) => nullable(v, connected));
}
function node(v: unknown) {
  const o = object(v);
  optional(o, ["id"], string);
  optional(o, ["connected", "imuFault", "adcFault", "tofFault"], bool);
}
function g1Device(v: unknown) {
  const o = sides(v);
  optional(o, ["batteryLevel"], numeric);
  optional(o, ["charging"], bool);
  optional(o, ["thimbles"], (v) =>
    array(v, (t) => {
      const o = object(t);
      optional(o, ["id", "errorDesc"], string);
      optional(o, ["connected"], bool);
      optional(o, ["statusCode"], numeric);
    }),
  );
}
function proDevice(v: unknown) {
  const o = sides(v);
  optional(o, ["signalStrength"], numeric);
  optional(o, ["sensorsCalibDate"], string);
  optional(o, ["master"], (v) => nullable(v, master));
  optional(o, ["nodes"], (v) => array(v, node));
}
function checkJson(type: string, data: unknown) {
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
          bool,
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
      for (const k of type === "RAW_DATA_TD_PRO" ||
      type === "TRACKING_BENDING_G2"
        ? ["thumb", "index", "middle", "annular", "pinky", "palm"]
        : ["thumb", "index", "middle", "palm"]) {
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
              "forceSensingConverted",
            ],
            numeric,
          );
        else {
          optional(sensor, ["accelerometer", "gyroscope"], (v) =>
            nullable(v, vec),
          );
          if (type === "RAW_DATA")
            optional(sensor, ["timeOfFlight"], (v) =>
              nullable(v, (v) => numeric(object(v).distance)),
            );
        }
      }
      if (type === "TRACKING_BENDING_G2")
        optional(o, ["wrist"], (v) =>
          nullable(v, (v) =>
            optional(object(v), ["quaternion"], (v) =>
              nullable(v, (v) => vec(v, true)),
            ),
          ),
        );
  }
}
function tokenNumber(s: string, integer = false) {
  // Unlike parseFloat/stof, never accept trailing junk, empty strings or Infinity as a device value.
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(s)) return bad();
  const n = Number(s);
  if (!Number.isFinite(n) || (integer && !Number.isSafeInteger(n)))
    return bad();
  return n;
}
function csv(type: string, fields: readonly string[]): WeartMessage {
  const count = (n: number) => {
    if (fields.length !== n) bad();
  };
  const done = (data: unknown) =>
    Object.freeze({
      known: true as const,
      format: "csv" as const,
      type,
      data,
      fields,
    }) as WeartMessage;
  if (weartCsvControls.includes(type as (typeof weartCsvControls)[number])) {
    count(0);
    return done(Object.freeze({}));
  }
  if (type === "StartFromClient") {
    if (!fields.length) return done(Object.freeze({ tracking: "DEFAULT" }));
    count(3);
    if (fields[2] !== "TrackType1" || !fields[0] || !fields[1]) return bad();
    return done(
      Object.freeze({
        tracking: "WEART_HAND",
        clientType: fields[0],
        clientVersion: fields[1],
      }),
    );
  }
  if (type === "CalibrationStatus" || type === "CalibrationResult") {
    count(2);
    if (fields[0] !== "0" && fields[0] !== "1") return bad();
    const handSide = fields[0] === "0" ? "LEFT" : "RIGHT",
      value = tokenNumber(fields[1]!, true);
    return done(
      Object.freeze(
        type === "CalibrationStatus"
          ? { handSide, status: value }
          : {
              handSide,
              resultCode: value,
              success: value === 0 ? true : value === 1 ? false : null,
            },
      ),
    );
  }
  if (type === "Tracking") {
    let marker: WeartG1Tracking["marker"] = "absent",
      values = fields;
    if (fields[0] === "TrackType1") {
      marker = "TrackType1";
      values = fields.slice(1);
    } else if (fields[0] === "") {
      marker = "";
      values = fields.slice(1);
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
          marker === "TrackType1"
            ? {
                index: v[0]!,
                thumb: v[1]!,
                thumbAbduction: v[2]!,
                middle: v[3]!,
              }
            : { thumb: v[0]!, index: v[1]!, middle: v[2]!, palm: v[3]! },
        ),
        LEFT: Object.freeze(
          marker === "TrackType1"
            ? {
                index: v[4]!,
                thumb: v[5]!,
                thumbAbduction: v[6]!,
                middle: v[7]!,
              }
            : { thumb: v[4]!, index: v[5]!, middle: v[6]!, palm: v[7]! },
        ),
      }),
    );
  }
  if (["stopTemperature", "stopForce", "stopTexture"].includes(type)) {
    count(2);
    return done(
      Object.freeze({ handSide: hand(fields[0]), point: point(fields[1]) }),
    );
  }
  if (type === "temperature") {
    count(3);
    return done(
      Object.freeze({
        level: tokenNumber(fields[0]!),
        handSide: hand(fields[1]),
        point: point(fields[2]),
      }),
    );
  }
  if (type === "force") {
    count(5);
    return done(
      Object.freeze({
        force: Object.freeze(fields.slice(0, 3).map((s) => tokenNumber(s))),
        handSide: hand(fields[3]),
        point: point(fields[4]),
      }),
    );
  }
  if (type === "texture") {
    count(7);
    return done(
      Object.freeze({
        index: tokenNumber(fields[0]!, true),
        velocity: Object.freeze(fields.slice(1, 4).map((s) => tokenNumber(s))),
        volume: tokenNumber(fields[4]!),
        handSide: hand(fields[5]),
        point: point(fields[6]),
      }),
    );
  }
  return Object.freeze({ known: false, format: "csv", type, fields });
}
/** Decode one already delimited message. Preserve its UTF-8 bytes, original text and extra JSON fields. */
export function decodeWeartMessage(
  input: string | Uint8Array,
  options: { readonly maxFrameBytes?: number } = {},
): WeartFrame {
  const config = hapticsFields(
    options,
    ["maxFrameBytes"],
    () => new WeartError("input"),
  );
  const max = (config.maxFrameBytes ?? 1048576) as number;
  if (!Number.isInteger(max) || max < 1 || max > 16777216)
    throw new WeartError("input");
  let bytes: Uint8Array;
  if (typeof input === "string") {
    try {
      if (utf8Length(input) > max) throw new WeartError("capacity");
    } catch (e) {
      throw e instanceof WeartError ? e : new WeartError("format");
    }
    bytes = encoder.encode(input);
  } else {
    if (
      !(input instanceof Uint8Array) ||
      (typeof SharedArrayBuffer !== "undefined" &&
        input.buffer instanceof SharedArrayBuffer)
    )
      throw new WeartError("input");
    if (input.byteLength > max) throw new WeartError("capacity");
    bytes = new Uint8Array(input);
  }
  return decodeOwnedWeartMessage(bytes);
}
/** Internal framer path consumes an already owned snapshot rather than copying the payload again. */
export function decodeOwnedWeartMessage(bytes: Uint8Array): WeartFrame {
  let rawText = "";
  try {
    rawText = decoder.decode(bytes);
    if (!rawText.length || rawText.includes("~")) return bad();
    let message: WeartMessage;
    if (rawText.trimStart().startsWith("{")) {
      const native = object(
        parseBoundedJson(
          rawText,
          100000,
          16,
          (code) => new WeartError(code === "capacity" ? "capacity" : "format"),
        ),
      );
      const type = string(native.type);
      if (!type.length || type.length > 256) return bad();
      if (
        weartJsonMessages.includes(
          type as (typeof weartJsonMessages)[number],
        ) ||
        weartJsonQueries.includes(type as (typeof weartJsonQueries)[number])
      ) {
        if (typeof native.ts !== "number" || !Number.isSafeInteger(native.ts))
          return bad();
        if (
          weartJsonMessages.includes(type as (typeof weartJsonMessages)[number])
        ) {
          checkJson(type, native.data);
          message = Object.freeze({
            known: true,
            format: "json",
            type,
            ts: native.ts,
            data: native.data,
            native,
          }) as WeartMessage;
        } else
          message = Object.freeze({
            known: true,
            format: "json",
            type,
            ts: native.ts,
            native,
          }) as WeartMessage;
      } else
        message = Object.freeze({
          known: false,
          format: "json",
          type,
          native: native as WeartJsonObject,
        });
    } else {
      if (/[\x00-\x1f\x7f]/.test(rawText)) return bad();
      const values = rawText.split(":");
      if (values.length > 256) return bad();
      const type = values.shift()!;
      if (!type.length || type.length > 256) return bad();
      message = csv(type, Object.freeze(values));
    }
    return Object.freeze({ rawText, rawBytes: bytes, message });
  } catch (e) {
    if (e instanceof WeartError) throw new WeartError(e.code, bytes);
    throw new WeartError("format", bytes);
  }
}
