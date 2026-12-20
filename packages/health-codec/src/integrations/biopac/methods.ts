import {
  BiopacError,
  type BiopacMethod,
  type BiopacXmlValue,
  type BiopacRpcRaw,
} from "./types.js";
import { biopacInteger, encodeBiopacRequest } from "./xmlrpc.js";
type Parameter =
  | "channel"
  | "channelType"
  | "connection"
  | "transport"
  | "hostname"
  | "bool"
  | "port"
  | "bytes"
  | "seconds"
  | "format"
  | "template"
  | "double";
type Result =
  | "int"
  | "double"
  | "bool"
  | "string"
  | "connection"
  | "transport"
  | "indices"
  | "scaling"
  | "format"
  | "latest";
const def = (
  parameters: readonly Parameter[],
  result: Result,
  mutates = false,
) => Object.freeze({ parameters: Object.freeze(parameters), result, mutates });
/** Exact case-sensitive methods in the public NDT reference; no discovery, extra endpoints or method guessing. */
export const biopacMethods = Object.freeze({
  getMPUnitType: def([], "int"),
  getEnabledChannels: def(["channelType"], "indices"),
  getChannelScaling: def(["channel"], "scaling"),
  getSamplingRate: def([], "double"),
  getDownsamplingDivider: def(["channel"], "int"),
  getDataConnectionMethod: def([], "connection"),
  changeDataConnectionMethod: def(["connection"], "int", true),
  getDataConnectionHostname: def([], "string"),
  changeDataConnectionHostname: def(["hostname"], "int", true),
  getTransportType: def([], "transport"),
  changeTransportType: def(["transport"], "int", true),
  getUDPPacketSize: def([], "int"),
  setUDPPacketSize: def(["bytes"], "int", true),
  getUDPBroadcastEnabled: def([], "bool"),
  changeUDPBroadcastEnabled: def(["bool"], "int", true),
  getSingleConnectionModePort: def([], "int"),
  changeSingleConnectionModePort: def(["port"], "int", true),
  getDataDeliveryEnabled: def(["channel"], "bool"),
  changeDataDeliveryEnabled: def(["channel", "bool"], "int", true),
  getMostRecentSampleValueDeliveryEnabled: def(["channel"], "bool"),
  changeMostRecentSampleValueDeliveryEnabled: def(
    ["channel", "bool"],
    "int",
    true,
  ),
  getDataConnectionPort: def(["channel"], "int"),
  changeDataConnectionPort: def(["channel", "port"], "int", true),
  getDataType: def(["channel"], "format"),
  changeDataType: def(["channel", "format"], "int", true),
  setDataConnectionTimeoutSec: def(["seconds"], "int", true),
  getMostRecentSampleValue: def(["channel"], "double"),
  getMostRecentSampleValueArray: def([], "latest"),
  loadTemplate: def(["template"], "int", true),
  getAcquisitionInProgress: def([], "bool"),
  toggleAcquisition: def([], "int", true),
  setOutputChannel: def(["channel", "double"], "int", true),
} satisfies Record<BiopacMethod, ReturnType<typeof def>>);
const string = (value: unknown, empty = false): string => {
  if (
    typeof value !== "string" ||
    (!empty && !value.length) ||
    value.length > 4096
  )
    throw new BiopacError("input");
  return value;
};
const str = (value: string): BiopacXmlValue => ({ type: "string", value });
const int = (value: unknown, min = 0, max = 2147483647): BiopacXmlValue => ({
  type: "int",
  value: biopacInteger(value as number, min, max),
  lexical: String(value),
});
const choice = (value: unknown, choices: readonly string[]) => {
  if (!choices.includes(value as string)) throw new BiopacError("input");
  return value as string;
};
function parameter(
  kind: Parameter,
  value: unknown,
  maxBytes: number,
): BiopacXmlValue {
  const v = value as Record<string, unknown>;
  switch (kind) {
    case "channel":
      if (!v || typeof v !== "object") throw new BiopacError("input");
      return {
        type: "struct",
        members: [
          {
            name: "type",
            value: str(choice(v.type, ["analog", "digital", "calc"])),
          },
          { name: "index", value: int(v.index) },
        ],
      };
    case "format":
      if (!v || typeof v !== "object") throw new BiopacError("input");
      return {
        type: "struct",
        members: [
          {
            name: "type",
            value: str(choice(v.type, ["short", "float", "double"])),
          },
          { name: "endian", value: str(choice(v.endian, ["little", "big"])) },
        ],
      };
    case "channelType":
      return str(choice(value, ["analog", "digital", "calc"]));
    case "connection":
      return str(choice(value, ["single", "multiple"]));
    case "transport":
      return str(choice(value, ["tcp", "udp"]));
    case "hostname":
      return str(string(value, true));
    case "bool":
      if (typeof value !== "boolean") throw new BiopacError("input");
      return { type: "boolean", value, lexical: value ? "1" : "0" };
    case "port":
      return int(value, 1, 65535);
    case "bytes":
      return int(value, 8, 65507);
    case "seconds":
      return int(value);
    case "double":
      if (typeof value !== "number" || !Number.isFinite(value))
        throw new BiopacError("input");
      return { type: "double", value, lexical: String(value) };
    case "template":
      if (
        !(value instanceof Uint8Array) ||
        !(value.buffer instanceof ArrayBuffer)
      )
        throw new BiopacError("input");
      if (!value.length || value.length > maxBytes)
        throw new BiopacError("capacity");
      return { type: "base64", value: new Uint8Array(value), lexical: "" };
  }
}
/** Native arguments are snapshotted before the first await; request serialization never retains a caller's Buffer view. */
export function encodeBiopacCall(
  method: BiopacMethod,
  args: readonly unknown[],
  options: { readonly maxBytes?: number } = {},
): string {
  const max = biopacInteger(options.maxBytes ?? 1048576, 128, 4194304);
  if (
    !Object.hasOwn(biopacMethods, method) ||
    !Array.isArray(args) ||
    args.length !== biopacMethods[method].parameters.length
  )
    throw new BiopacError("input");
  const result = encodeBiopacRequest(
    "acq." + method,
    biopacMethods[method].parameters.map((p, i) => parameter(p, args[i], max)),
  );
  if (result.length > max || new TextEncoder().encode(result).length > max)
    throw new BiopacError("capacity");
  return result;
}
function plain(v: BiopacXmlValue): unknown {
  if (v.type === "array") return v.value.map(plain);
  if (v.type === "struct")
    return Object.fromEntries(v.members.map((m) => [m.name, plain(m.value)]));
  return v.value;
}
const expect = (
  v: BiopacXmlValue | undefined,
  type: BiopacXmlValue["type"],
) => {
  if (!v || v.type !== type) throw new BiopacError("format");
  return v;
};
function member(v: BiopacXmlValue, name: string): BiopacXmlValue {
  if (v.type !== "struct") throw new BiopacError("format");
  const field = v.members.find((m) => m.name === name);
  if (!field) throw new BiopacError("format");
  return field.value;
}
const numeric = (v: BiopacXmlValue, kind: "int" | "double") => {
  expect(v, kind);
  return (v as { value: number }).value;
};
function channel(v: BiopacXmlValue) {
  const t = member(v, "type"),
    i = member(v, "index");
  expect(t, "string");
  if (
    !["analog", "digital", "calc"].includes((t as { value: string }).value) ||
    numeric(i, "int") < 0
  )
    throw new BiopacError("format");
}
/** Exact expected native tags are checked, not coerced. Unknown structured members survive in both data and raw XML/tree. */
export function biopacResult(method: BiopacMethod, raw: BiopacRpcRaw): unknown {
  try {
    const v = raw.value;
    if (raw.kind === "fault") {
      const code = numeric(member(v, "faultCode"), "int"),
        message = member(v, "faultString");
      expect(message, "string");
      throw new BiopacError("fault", {
        raw,
        faultCode: code,
        faultString: (message as { value: string }).value,
      });
    }
    const kind = biopacMethods[method].result;
    if (kind === "int" || kind === "double") numeric(v, kind);
    else if (kind === "bool") expect(v, "boolean");
    else if (
      kind === "string" ||
      kind === "connection" ||
      kind === "transport"
    ) {
      expect(v, "string");
      if (
        kind !== "string" &&
        !(
          kind === "connection" ? ["single", "multiple"] : ["tcp", "udp"]
        ).includes((v as { value: string }).value)
      )
        throw new BiopacError("format");
    } else if (kind === "scaling") {
      numeric(member(v, "scale"), "double");
      numeric(member(v, "offset"), "double");
    } else if (kind === "format") {
      const t = member(v, "type"),
        e = member(v, "endian");
      expect(t, "string");
      expect(e, "string");
      if (
        !["short", "float", "double"].includes(
          (t as { value: string }).value,
        ) ||
        !["little", "big"].includes((e as { value: string }).value)
      )
        throw new BiopacError("format");
    } else {
      expect(v, "array");
      const seen = new Set<string>();
      for (const item of (v as Extract<BiopacXmlValue, { type: "array" }>)
        .value) {
        if (kind === "indices") {
          const index = numeric(item, "int");
          if (index < 0 || seen.has(String(index)))
            throw new BiopacError("format");
          seen.add(String(index));
        } else {
          const c = member(item, "channel");
          channel(c);
          numeric(member(item, "value"), "double");
          const key =
            String((member(c, "type") as { value: string }).value) +
            ":" +
            numeric(member(c, "index"), "int");
          if (seen.has(key)) throw new BiopacError("format");
          seen.add(key);
        }
      }
    }
    return plain(v);
  } catch (e) {
    if (e instanceof BiopacError && e.code === "fault") throw e;
    throw new BiopacError("format", { raw });
  }
}
