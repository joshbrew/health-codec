import {
  GazepointError,
  gazepointStreamFields,
  type GazepointFlag,
  type GazepointRecord,
  type GazepointMessage,
  type GazepointCalibration,
  type GazepointGetMap,
  type GazepointSetMap,
  type GazepointReply,
} from "./types.js";
// Synchronous decode calls reset UTF-8 state; reuse the decoder without per-record runtime allocation.
const utf8 = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
export const gazepointRecordFields = {
  CNT: "integer",
  TIME: "number",
  TIME_TICK: "bigint",
  FPOGX: "number",
  FPOGY: "number",
  FPOGS: "number",
  FPOGD: "number",
  FPOGID: "integer",
  FPOGV: "flag",
  LPOGX: "number",
  LPOGY: "number",
  LPOGV: "flag",
  RPOGX: "number",
  RPOGY: "number",
  RPOGV: "flag",
  BPOGX: "number",
  BPOGY: "number",
  BPOGV: "flag",
  LPCX: "number",
  LPCY: "number",
  LPD: "number",
  LPS: "number",
  LPV: "flag",
  RPCX: "number",
  RPCY: "number",
  RPD: "number",
  RPS: "number",
  RPV: "flag",
  LEYEX: "number",
  LEYEY: "number",
  LEYEZ: "number",
  LPUPILD: "number",
  LPUPILV: "flag",
  REYEX: "number",
  REYEY: "number",
  REYEZ: "number",
  RPUPILD: "number",
  RPUPILV: "flag",
  CX: "number",
  CY: "number",
  CS: "integer",
  USER: "string",
  APOGX: "number",
  APOGY: "number",
  APOGV: "flag",
  BKID: "integer",
  BKDUR: "number",
  BKPMIN: "integer",
  LPMM: "number",
  LPMMV: "flag",
  RPMM: "number",
  RPMMV: "flag",
  DIAL: "number",
  DIALV: "flag",
  GSR: "integer",
  GSRV: "flag",
  HR: "integer",
  HRV: "flag",
  HRP: "integer",
  TTL0: "integer",
  TTL1: "integer",
  TTLV: "flag",
  PIXX: "number",
  PIXY: "number",
  PIXS: "number",
  PIXV: "flag",
} as const satisfies Record<keyof GazepointRecord, string>;
export function gazeInteger(v: number, min: number, max: number): number {
  if (!Number.isSafeInteger(v) || v < min || v > max)
    throw new GazepointError("input");
  return v;
}
type Kind = "integer" | "number" | "bigint" | "flag" | "string";
function scalar(v: string | undefined, kind: Kind): number | bigint | string {
  if (v === undefined) throw new GazepointError("format");
  if (kind === "string") return v;
  if (kind === "flag") {
    if (v !== "0" && v !== "1") throw new GazepointError("format");
    return Number(v);
  }
  if (kind === "bigint") {
    if (!/^[+-]?\d{1,20}$/.test(v)) throw new GazepointError("format");
    const b = BigInt(v);
    if (b < -(1n << 63n) || b > (1n << 63n) - 1n)
      throw new GazepointError("format");
    return b;
  }
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(v))
    throw new GazepointError("format");
  const n = Number(v);
  if (!Number.isFinite(n) || (kind === "integer" && !Number.isSafeInteger(n)))
    throw new GazepointError("format");
  return n;
}
const xmlChar = (n: number) =>
  n === 9 ||
  n === 10 ||
  n === 13 ||
  (n >= 32 && n <= 0xd7ff) ||
  (n >= 0xe000 && n <= 0xfffd) ||
  (n >= 0x10000 && n <= 0x10ffff);
function unescapeXml(value: string): string {
  // XML attribute normalization applies to literal tabs only; character-reference tabs remain tabs.
  value = value.replace(/\t/g, " ");
  let out = "",
    at = 0;
  for (const match of value.matchAll(/&([^;]{1,32});/g)) {
    const before = value.slice(at, match.index);
    if (before.includes("&")) throw new GazepointError("format");
    out += before;
    const name = match[1],
      entities: Record<string, string> = {
        amp: "&",
        lt: "<",
        gt: ">",
        quot: '"',
        apos: "'",
      };
    if (Object.hasOwn(entities, name)) out += entities[name];
    else {
      if (!/^#(?:[0-9]{1,8}|x[0-9a-fA-F]{1,6})$/.test(name))
        throw new GazepointError("format");
      const n =
        name[1] === "x" ? parseInt(name.slice(2), 16) : Number(name.slice(1));
      if (!xmlChar(n)) throw new GazepointError("format");
      out += String.fromCodePoint(n);
    }
    at = match.index! + match[0].length;
  }
  const tail = value.slice(at);
  if (tail.includes("&")) throw new GazepointError("format");
  return out + tail;
}
function calibration(
  a: Readonly<Record<string, string>>,
): GazepointCalibration {
  const ID = a.ID;
  if (!ID) throw new GazepointError("format");
  if (ID === "CALIB_START_PT" || ID === "CALIB_RESULT_PT") {
    const PT = scalar(a.PT, "integer") as number;
    if (PT < 1 || PT > 256) throw new GazepointError("format");
    return {
      ID,
      PT,
      CALX: scalar(a.CALX, "number") as number,
      CALY: scalar(a.CALY, "number") as number,
    };
  }
  if (ID !== "CALIB_RESULT") return { ID, extension: true };
  const indices = new Set<number>();
  for (const k of Object.keys(a)) {
    const m = /^(?:CALX|CALY|LX|LY|LV|RX|RY|RV)(\d+)$/.exec(k);
    if (m) {
      const i = Number(m[1]);
      if (!Number.isSafeInteger(i) || i < 1 || i > 256 || String(i) !== m[1])
        throw new GazepointError("capacity");
      indices.add(i);
    }
  }
  return {
    ID,
    points: [...indices]
      .sort((a, b) => a - b)
      .map(
        (index) =>
          ({
            index,
            ...Object.fromEntries(
              ["CALX", "CALY", "LX", "LY", "LV", "RX", "RY", "RV"].map((k) => [
                k,
                scalar(
                  a[k + index],
                  k === "LV" || k === "RV" ? "flag" : "number",
                ),
              ]),
            ),
          }) as Extract<
            GazepointCalibration,
            { ID: "CALIB_RESULT" }
          >["points"][number],
      ),
  };
}
/** Restricted self-closing Open Gaze XML, not a general document parser. No DTD/entities/network/DOM. Rejects malformed known data; unknown attributes stay exact strings. */
export function decodeGazepointMessage(
  bytes: Uint8Array,
  maxMessageBytes = 65536,
): GazepointMessage {
  gazeInteger(maxMessageBytes, 32, 1048576);
  if (
    !(bytes instanceof Uint8Array) ||
    !(bytes.buffer instanceof ArrayBuffer) ||
    bytes.length > maxMessageBytes
  )
    throw new GazepointError("capacity");
  let text: string;
  try {
    text = utf8.decode(bytes);
  } catch {
    throw new GazepointError("format");
  }
  if (!text.endsWith("\r\n")) throw new GazepointError("format");
  text = text.slice(0, -2);
  for (const c of text)
    if (!xmlChar(c.codePointAt(0)!) || c === "\r" || c === "\n")
      throw new GazepointError("format");
  const start = /^<(REC|CAL|ACK|NACK|UPDATE)(?=[ \t]|\/)/.exec(text);
  if (!start || !text.endsWith("/>")) throw new GazepointError("format");
  const a: Record<string, string> = Object.create(null);
  let at = start[0].length,
    count = 0;
  const attr =
    /[ \t]+([A-Za-z_][A-Za-z0-9_.:-]*)[ \t]*=[ \t]*(?:"([^"<]*)"|'([^'<]*)')/y;
  while (at < text.length - 2) {
    if (/^[ \t]*$/.test(text.slice(at, -2))) break;
    attr.lastIndex = at;
    const m = attr.exec(text);
    if (!m || Object.hasOwn(a, m[1])) throw new GazepointError("format");
    if (++count > 4096) throw new GazepointError("capacity");
    a[m[1]] = unescapeXml(m[2] ?? m[3]);
    at = attr.lastIndex;
  }
  const base = { raw: Uint8Array.from(bytes), attributes: Object.freeze(a) },
    tag = start[1] as GazepointMessage["tag"];
  if (tag === "REC") {
    const data: Record<string, unknown> = {};
    for (const [key, kind] of Object.entries(gazepointRecordFields))
      if (Object.hasOwn(a, key)) data[key] = scalar(a[key], kind);
    return { ...base, tag, data: Object.freeze(data) as GazepointRecord };
  }
  if (tag === "CAL") return { ...base, tag, data: calibration(a) };
  if (tag === "UPDATE") {
    const data = {
      ACTIVE_ID: scalar(a.ACTIVE_ID, "integer") as number,
      MAX_ID: scalar(a.MAX_ID, "integer") as number,
      X: scalar(a.X, "integer") as number,
      Y: scalar(a.Y, "integer") as number,
      WIDTH: scalar(a.WIDTH, "integer") as number,
      HEIGHT: scalar(a.HEIGHT, "integer") as number,
    };
    if (
      data.ACTIVE_ID < 0 ||
      data.MAX_ID < data.ACTIVE_ID ||
      data.WIDTH <= 0 ||
      data.HEIGHT <= 0
    )
      throw new GazepointError("format");
    return { ...base, tag, data: Object.freeze(data) };
  }
  if (!a.ID) throw new GazepointError("format");
  return { ...base, tag, id: a.ID };
}
/** One fixed assembly buffer, arbitrary TCP fragmentation/coalescing. false pauses exactly after the yielded CRLF message. No unbounded message list. */
export function createGazepointDecoder(
  options: { readonly maxMessageBytes?: number } = {},
) {
  const max = gazeInteger(options.maxMessageBytes ?? 65536, 32, 1048576),
    assembly = new Uint8Array(max);
  let size = 0,
    messages = 0,
    failed = false;
  return {
    feed(
      bytes: Uint8Array,
      emit: (message: GazepointMessage) => boolean | void,
    ): number {
      if (failed) throw new GazepointError("closed");
      if (
        !(bytes instanceof Uint8Array) ||
        !(bytes.buffer instanceof ArrayBuffer) ||
        bytes.length > 1048576 ||
        typeof emit !== "function"
      )
        throw new GazepointError("input");
      try {
        for (let i = 0; i < bytes.length; i++) {
          if (size === max) throw new GazepointError("capacity");
          assembly[size++] = bytes[i];
          if (bytes[i] === 10) {
            // The parser makes the sole owned raw copy before this assembly buffer is reused.
            const message = decodeGazepointMessage(
              assembly.subarray(0, size),
              max,
            );
            size = 0;
            messages++;
            if (emit(message) === false) return i + 1;
          }
        }
        return bytes.length;
      } catch (e) {
        failed = true;
        assembly.fill(0);
        size = 0;
        throw e;
      }
    },
    stats: () => ({ messages, pendingBytes: size }),
    clear() {
      assembly.fill(0);
      size = 0;
      failed = true;
    },
  };
}
const stateIds = new Set<string>([
  ...gazepointStreamFields.map((k) => "ENABLE_SEND_" + k),
  "ENABLE_SEND_DATA",
  "CALIBRATE_START",
  "CALIBRATE_SHOW",
  "TRACKER_DISPLAY",
]);
const readOnly = [
  "CALIBRATE_RESULT_SUMMARY",
  "TIME_TICK_FREQUENCY",
  "CAMERA_SIZE",
  "PRODUCT_ID",
  "SERIAL_ID",
  "COMPANY_ID",
  "API_ID",
];
const writable = [
  "CALIBRATE_TIMEOUT",
  "CALIBRATE_DELAY",
  "CALIBRATE_CLEAR",
  "CALIBRATE_RESET",
  "CALIBRATE_ADDPOINT",
  "USER_DATA",
  "SCREEN_SIZE",
  "TRACKER_ID",
  "MARKER_PIX",
  "AAC_FILTER",
];
export const gazepointCommandIds = Object.freeze([
  ...stateIds,
  ...writable,
  ...readOnly,
]) as readonly (keyof GazepointGetMap)[];
function escapeXml(s: string): string {
  for (const c of s)
    if (!xmlChar(c.codePointAt(0)!)) throw new GazepointError("input");
  return s.replace(
    /[&<>"'\r\n\t]/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&apos;",
        "\r": "&#13;",
        "\n": "&#10;",
        "\t": "&#9;",
      })[c]!,
  );
}
export function encodeGazepointCommand<I extends keyof GazepointGetMap>(
  method: "GET",
  id: I,
): Uint8Array;
export function encodeGazepointCommand<I extends keyof GazepointSetMap>(
  method: "SET",
  id: I,
  parameters: GazepointSetMap[I],
): Uint8Array;
export function encodeGazepointCommand(
  method: "GET" | "SET",
  id: string,
  parameters?: unknown,
): Uint8Array {
  if (
    !gazepointCommandIds.includes(id as keyof GazepointGetMap) ||
    !["GET", "SET"].includes(method) ||
    (method === "GET" && parameters !== undefined) ||
    (method === "SET" && readOnly.includes(id))
  )
    throw new GazepointError("input");
  let fields: Record<string, unknown> = {};
  if (method === "SET") {
    if (
      !parameters ||
      typeof parameters !== "object" ||
      Array.isArray(parameters) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(parameters))
    )
      throw new GazepointError("input");
    fields = { ...parameters };
    const optional =
      id === "USER_DATA" ? ["DUR"] : id === "TRACKER_DISPLAY" ? ["TRAY"] : [];
    const expected =
      id === "TRACKER_ID"
        ? ["ACTIVE_ID"]
        : id === "MARKER_PIX"
          ? ["VALUE", "STATE"]
          : stateIds.has(id)
            ? ["STATE"]
            : id === "SCREEN_SIZE"
              ? ["X", "Y", "WIDTH", "HEIGHT"]
              : id === "CALIBRATE_ADDPOINT"
                ? ["X", "Y"]
                : ["CALIBRATE_CLEAR", "CALIBRATE_RESET"].includes(id)
                  ? []
                  : ["VALUE"];
    if (
      Object.keys(fields).some(
        (k) => !expected.includes(k) && !optional.includes(k),
      ) ||
      expected.some((k) => !Object.hasOwn(fields, k))
    )
      throw new GazepointError("input");
    for (const k of Object.keys(fields)) {
      const v = fields[k];
      if (id === "USER_DATA" && k === "VALUE") {
        if (typeof v !== "string") throw new GazepointError("input");
      } else if (
        typeof v !== "number" ||
        !Number.isFinite(v) ||
        (["STATE", "TRAY", "DUR"].includes(k) && v !== 0 && v !== 1) ||
        (id === "TRACKER_ID" && (!Number.isSafeInteger(v) || v < 1)) ||
        (id === "AAC_FILTER" && (!Number.isSafeInteger(v) || v < 0)) ||
        (id === "MARKER_PIX" && k === "VALUE" && v <= 0) ||
        (id === "CALIBRATE_TIMEOUT" && v <= 0) ||
        (id === "CALIBRATE_DELAY" && v < 0) ||
        (id === "SCREEN_SIZE" &&
          (!Number.isSafeInteger(v) ||
            (["WIDTH", "HEIGHT"].includes(k) && v <= 0)))
      )
        throw new GazepointError("input");
    }
  }
  const bytes = new TextEncoder().encode(
    `<${method} ID="${id}"${Object.entries(fields)
      .map(([k, v]) => ` ${k}="${escapeXml(String(v))}"`)
      .join("")} />\r\n`,
  );
  if (bytes.length > 65536) throw new GazepointError("capacity");
  return bytes;
}
/** Validate a matched ACK against its documented native output shape. Extra/newer attributes remain on raw. NACK is a terminal command fault at the session layer. */
export function gazepointReply<I extends keyof GazepointGetMap>(
  id: I,
  message: GazepointMessage,
): GazepointReply<I> {
  if (message.tag !== "ACK" || message.id !== id)
    throw new GazepointError("format");
  const a = message.attributes;
  let data: unknown;
  const fields = (map: Record<string, Kind>) =>
    Object.fromEntries(
      Object.entries(map).map(([k, kind]) => [k, scalar(a[k], kind)]),
    );
  if (stateIds.has(id)) {
    const value: Record<string, GazepointFlag> = {};
    for (const key of ["STATE", "VALUE"])
      if (Object.hasOwn(a, key))
        value[key] = scalar(a[key], "flag") as GazepointFlag;
    if (
      !Object.keys(value).length ||
      (value.STATE !== undefined &&
        value.VALUE !== undefined &&
        value.STATE !== value.VALUE)
    )
      throw new GazepointError("format");
    if (id === "TRACKER_DISPLAY" && a.TRAY !== undefined)
      value.TRAY = scalar(a.TRAY, "flag") as GazepointFlag;
    data = value;
  } else if (id === "TRACKER_ID") {
    const ACTIVE_ID = scalar(a.ACTIVE_ID, "integer") as number,
      MAX_ID = scalar(a.MAX_ID, "integer") as number,
      SEARCH = scalar(a.SEARCH, "string") as string;
    if (ACTIVE_ID < 0 || MAX_ID < ACTIVE_ID || !SEARCH)
      throw new GazepointError("format");
    data = { ACTIVE_ID, MAX_ID, SEARCH };
  } else if (id === "MARKER_PIX") {
    data = fields({ VALUE: "number", STATE: "flag" });
    if ((data as { VALUE: number }).VALUE <= 0)
      throw new GazepointError("format");
  } else if (id === "AAC_FILTER") {
    const VALUE = scalar(a.VALUE, "integer") as number;
    if (VALUE < 0) throw new GazepointError("format");
    data = { VALUE };
  } else if (id === "TIME_TICK_FREQUENCY") {
    const FREQ = scalar(a.FREQ, "bigint") as bigint;
    if (FREQ <= 0n) throw new GazepointError("format");
    data = { FREQ };
  } else if (id === "CALIBRATE_RESULT_SUMMARY")
    data = fields({ AVE_ERROR: "number", VALID_POINTS: "integer" });
  else if (
    id === "CALIBRATE_CLEAR" ||
    id === "CALIBRATE_RESET" ||
    id === "CALIBRATE_ADDPOINT"
  ) {
    const PTS = scalar(a.PTS, "integer") as number;
    if (PTS < 0 || PTS > 256) throw new GazepointError("capacity");
    data =
      id === "CALIBRATE_ADDPOINT"
        ? {
            PTS,
            points: Array.from({ length: PTS }, (_, i) => ({
              index: i + 1,
              X: scalar(a["X" + (i + 1)], "number"),
              Y: scalar(a["Y" + (i + 1)], "number"),
            })),
          }
        : { PTS };
  } else if (id === "SCREEN_SIZE")
    data = fields({
      X: "integer",
      Y: "integer",
      WIDTH: "integer",
      HEIGHT: "integer",
    });
  else if (id === "CAMERA_SIZE")
    data = fields({ WIDTH: "integer", HEIGHT: "integer" });
  else
    data = fields({
      VALUE:
        id === "CALIBRATE_TIMEOUT" || id === "CALIBRATE_DELAY"
          ? "number"
          : "string",
    });
  const result = data as Record<string, unknown>;
  if (id === "USER_DATA" && a.DUR !== undefined)
    result.DUR = scalar(a.DUR, "flag");
  if (id === "PRODUCT_ID")
    for (const key of ["BUS", "RATE"])
      if (a[key] !== undefined) result[key] = scalar(a[key], "string");
  if (
    ((id === "SCREEN_SIZE" || id === "CAMERA_SIZE") &&
      ((result.WIDTH as number) <= 0 || (result.HEIGHT as number) <= 0)) ||
    (id === "CALIBRATE_TIMEOUT" && (result.VALUE as number) <= 0) ||
    (id === "CALIBRATE_DELAY" && (result.VALUE as number) < 0) ||
    (id === "CALIBRATE_RESULT_SUMMARY" && (result.VALID_POINTS as number) < 0)
  )
    throw new GazepointError("format");
  return { data: data as GazepointGetMap[I], raw: message };
}
