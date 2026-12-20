import { readXml } from "../../files/xml.js";
import { utf8Length } from "../../files/binary.js";
import {
  BiopacError,
  type BiopacXmlValue,
  type BiopacRpcRaw,
} from "./types.js";
export function biopacInteger(v: number, min: number, max: number): number {
  if (!Number.isSafeInteger(v) || v < min || v > max)
    throw new BiopacError("input");
  return v;
}
export const xmlText = (s: string): string => {
  if (
    typeof s !== "string" ||
    /[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/.test(s)
  )
    throw new BiopacError("input");
  try {
    utf8Length(s);
  } catch {
    throw new BiopacError("input");
  }
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
};
const alphabet =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
function base64(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const n =
      (bytes[i] << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
    out +=
      alphabet[n >>> 18] +
      alphabet[(n >>> 12) & 63] +
      (i + 1 < bytes.length ? alphabet[(n >>> 6) & 63] : "=") +
      (i + 2 < bytes.length ? alphabet[n & 63] : "=");
  }
  return out;
}
function unbase64(text: string): Uint8Array {
  const s = text.replace(/[\t\r\n ]/g, "");
  if (
    s.length % 4 ||
    !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(s)
  )
    throw new BiopacError("format");
  const out = new Uint8Array(
    (s.length / 4) * 3 - (s.endsWith("==") ? 2 : s.endsWith("=") ? 1 : 0),
  );
  let at = 0;
  for (let i = 0; i < s.length; i += 4) {
    const a = alphabet.indexOf(s[i]),
      b = alphabet.indexOf(s[i + 1]),
      c = alphabet.indexOf(s[i + 2]),
      d = alphabet.indexOf(s[i + 3]);
    if ((c < 0 && b & 15) || (d < 0 && c >= 0 && c & 3))
      throw new BiopacError("format");
    const n = (a << 18) | (b << 12) | (Math.max(c, 0) << 6) | Math.max(d, 0);
    if (at < out.length) out[at++] = n >>> 16;
    if (at < out.length) out[at++] = n >>> 8;
    if (at < out.length) out[at++] = n;
  }
  return out;
}
/** Decimal outbound doubles avoid exponent-only XML-RPC implementations, including very small/large finite values. */
function decimal(n: number): string {
  if (!Number.isFinite(n)) throw new BiopacError("input");
  if (Object.is(n, -0)) return "-0.0";
  const s = n.toString();
  if (!/[eE]/.test(s)) return s.includes(".") ? s : s + ".0";
  const negative = s.startsWith("-"),
    [coefficient, exponent] = s.replace(/^-/, "").split("e"),
    digits = coefficient.replace(".", ""),
    point =
      (coefficient.indexOf(".") < 0
        ? coefficient.length
        : coefficient.indexOf(".")) + Number(exponent);
  return (
    (negative ? "-" : "") +
    (point <= 0
      ? "0." + "0".repeat(-point) + digits
      : point >= digits.length
        ? digits + "0".repeat(point - digits.length) + ".0"
        : digits.slice(0, point) + "." + digits.slice(point))
  );
}
/** Encodes only the explicit typed tree; no object coercion, executable XML, prototype lookup or file/network access. */
export function encodeBiopacValue(value: BiopacXmlValue): string {
  let body: string;
  switch (value.type) {
    case "int":
      body = `<int>${biopacInteger(value.value, -2147483648, 2147483647)}</int>`;
      break;
    case "double":
      body = `<double>${decimal(value.value)}</double>`;
      break;
    case "boolean":
      if (typeof value.value !== "boolean") throw new BiopacError("input");
      body = `<boolean>${value.value ? 1 : 0}</boolean>`;
      break;
    case "string":
      body = `<string>${xmlText(value.value)}</string>`;
      break;
    case "dateTime.iso8601":
      body = `<dateTime.iso8601>${xmlText(value.value)}</dateTime.iso8601>`;
      break;
    case "base64":
      if (
        !(value.value instanceof Uint8Array) ||
        !(value.value.buffer instanceof ArrayBuffer)
      )
        throw new BiopacError("input");
      body = `<base64>${base64(value.value)}</base64>`;
      break;
    case "array":
      body = `<array><data>${value.value.map(encodeBiopacValue).join("")}</data></array>`;
      break;
    case "struct":
      body = `<struct>${value.members.map((m) => `<member><name>${xmlText(m.name)}</name>${encodeBiopacValue(m.value)}</member>`).join("")}</struct>`;
      break;
    default:
      throw new BiopacError("input");
  }
  return `<value>${body}</value>`;
}
export function encodeBiopacRequest(
  method: string,
  values: readonly BiopacXmlValue[],
): string {
  if (!/^acq\.[A-Za-z][A-Za-z0-9]*$/.test(method))
    throw new BiopacError("input");
  return `<?xml version="1.0" encoding="UTF-8"?><methodCall><methodName>${method}</methodName><params>${values.map((v) => `<param>${encodeBiopacValue(v)}</param>`).join("")}</params></methodCall>`;
}
interface Node {
  name: string;
  text: string;
  children: Node[];
}
const child = (n: Node, name: string): Node => {
  if (n.text.trim() || n.children.length !== 1 || n.children[0].name !== name)
    throw new BiopacError("format");
  return n.children[0];
};
function value(n: Node): BiopacXmlValue {
  if (n.name !== "value") throw new BiopacError("format");
  if (!n.children.length) return { type: "string", value: n.text };
  if (n.text.trim() || n.children.length !== 1) throw new BiopacError("format");
  const c = n.children[0],
    text = c.text;
  if (c.name === "array") {
    const d = child(c, "data");
    if (d.text.trim() || d.children.some((v) => v.name !== "value"))
      throw new BiopacError("format");
    return { type: "array", value: d.children.map(value) };
  }
  if (c.name === "struct") {
    if (text.trim()) throw new BiopacError("format");
    const seen = new Set<string>();
    return {
      type: "struct",
      members: c.children.map((m) => {
        if (
          m.name !== "member" ||
          m.text.trim() ||
          m.children.length !== 2 ||
          m.children[0].name !== "name" ||
          m.children[0].children.length ||
          m.children[1].name !== "value"
        )
          throw new BiopacError("format");
        const name = m.children[0].text;
        if (seen.has(name)) throw new BiopacError("format");
        seen.add(name);
        return { name, value: value(m.children[1]) };
      }),
    };
  }
  if (c.children.length) throw new BiopacError("format");
  if (c.name === "int" || c.name === "i4") {
    const x = Number(text);
    if (
      !/^[+-]?\d+$/.test(text) ||
      !Number.isInteger(x) ||
      x < -2147483648 ||
      x > 2147483647
    )
      throw new BiopacError("format");
    return { type: "int", value: x, lexical: text };
  }
  if (c.name === "double") {
    const x = Number(text);
    if (
      !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(text) ||
      !Number.isFinite(x)
    )
      throw new BiopacError("format");
    return { type: "double", value: x, lexical: text };
  }
  if (c.name === "boolean") {
    if (text !== "0" && text !== "1") throw new BiopacError("format");
    return { type: "boolean", value: text === "1", lexical: text };
  }
  if (c.name === "string" || c.name === "dateTime.iso8601")
    return { type: c.name, value: text };
  if (c.name === "base64")
    return { type: "base64", value: unbase64(text), lexical: text };
  throw new BiopacError("format");
}
export async function decodeBiopacResponse(
  xml: string,
  method: string,
  options: {
    maxBytes?: number;
    maxNodes?: number;
    maxDepth?: number;
    signal?: AbortSignal;
    deadline?: number;
  } = {},
): Promise<BiopacRpcRaw> {
  const maxBytes = biopacInteger(options.maxBytes ?? 1048576, 128, 4194304),
    maxNodes = biopacInteger(options.maxNodes ?? 16384, 1, 65536),
    maxDepth = biopacInteger(options.maxDepth ?? 32, 4, 64),
    stack: Node[] = [];
  let root: Node | undefined,
    nodes = 0;
  if (typeof xml !== "string" || xml.length > maxBytes)
    throw new BiopacError("capacity");
  try {
    for await (const e of readXml(xml, {
      maxBytes,
      maxDepth,
      maxEvents: maxNodes * 4,
      maxTokenChars: maxBytes,
      maxAttributes: 1,
      signal: options.signal,
    })) {
      if (
        options.deadline !== undefined &&
        performance.now() >= options.deadline
      )
        throw new BiopacError("deadline");
      if (e.kind === "start") {
        if (e.namespaceURI || e.attributes.length)
          throw new BiopacError("format");
        if (++nodes > maxNodes) throw new BiopacError("capacity");
        const n = { name: e.localName, text: "", children: [] };
        if (stack.length) stack.at(-1)!.children.push(n);
        else {
          if (root) throw new BiopacError("format");
          root = n;
        }
        stack.push(n);
      } else if (e.kind === "text") {
        if (stack.length) stack.at(-1)!.text += e.text;
      } else if (e.kind === "end") stack.pop();
    }
    if (
      !root ||
      root.name !== "methodResponse" ||
      root.text.trim() ||
      root.children.length !== 1
    )
      throw new BiopacError("format");
    const n = root.children[0];
    if (n.name !== "params" && n.name !== "fault")
      throw new BiopacError("format");
    const parsed = value(
      n.name === "fault"
        ? child(n, "value")
        : child(child(n, "param"), "value"),
    );
    return {
      method,
      xml,
      value: parsed,
      kind: n.name === "fault" ? "fault" : "success",
    };
  } catch (e) {
    if (e instanceof BiopacError) throw e;
    throw new BiopacError(
      options.signal?.aborted
        ? "aborted"
        : e && typeof e === "object" && "code" in e && e.code === "capacity"
          ? "capacity"
          : "format",
    );
  }
}
