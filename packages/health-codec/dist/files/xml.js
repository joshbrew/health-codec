// src/files/xml.ts
import { binaryFile, fileBytes, checkImportAbort, HealthImportError, importInteger, utf8Length } from "./binary.js";
var xmlName = /^[A-Za-z_][A-Za-z0-9_.-]*(?::[A-Za-z_][A-Za-z0-9_.-]*)?$/;
var validCode = (n) => n === 9 || n === 10 || n === 13 || n >= 32 && n <= 55295 || n >= 57344 && n <= 65533 || n >= 65536 && n <= 1114111;
function entities(text, offset) {
  return text.replace(/&([^;]*);|&/g, (whole, name) => {
    if (name === void 0) throw new HealthImportError("format", offset);
    const fixed = { amp: "&", lt: "<", gt: ">", apos: "'", quot: '"' };
    if (Object.hasOwn(fixed, name)) return fixed[name];
    if (!/^#(?:[0-9]+|x[0-9a-fA-F]+)$/.test(name)) throw new HealthImportError("unsupported", offset);
    const n = name[1] === "x" ? parseInt(name.slice(2), 16) : Number(name.slice(1));
    if (!validCode(n)) throw new HealthImportError("format", offset);
    return String.fromCodePoint(n);
  });
}
async function* readXmlStream(input, options = {}) {
  const maxBytes = importInteger(options.maxBytes ?? 8 * 1024 ** 3, 1, Number.MAX_SAFE_INTEGER), maxToken = importInteger(options.maxTokenChars ?? 1024 ** 2, 64, 16 * 1024 ** 2);
  const maxDepth = importInteger(options.maxDepth ?? 64, 1, 256), maxAttributes = importInteger(options.maxAttributes ?? 256, 1, 4096), maxEvents = importInteger(options.maxEvents ?? 2e7, 1, 1e8);
  const decoder = new TextDecoder("utf-8", { fatal: true }), stack = [];
  const baseNS = Object.assign(/* @__PURE__ */ Object.create(null), { xml: "http://www.w3.org/XML/1998/namespace" });
  let buffer = "", total = 0, offset = 0, count = 0, root = false, rootClosed = false, doctype = false;
  function* drain(final) {
    while (buffer) {
      checkImportAbort(options.signal);
      if (offset === 0 && buffer[0] === "\uFEFF") {
        buffer = buffer.slice(1);
        offset++;
        continue;
      }
      let end = -1;
      if (buffer[0] !== "<") {
        end = buffer.indexOf("<");
        if (end < 0 && final) end = buffer.length;
      } else if (buffer.startsWith("<!--")) {
        const p = buffer.indexOf("-->");
        if (p >= 0) end = p + 3;
      } else if (buffer.startsWith("<![CDATA[")) {
        const p = buffer.indexOf("]]>");
        if (p >= 0) end = p + 3;
      } else if (buffer.startsWith("<?")) {
        const p = buffer.indexOf("?>");
        if (p >= 0) end = p + 2;
      } else {
        let quote = "", brackets = 0;
        for (let i = 1; i < buffer.length; i++) {
          const c = buffer[i];
          if (quote) {
            if (c === quote) quote = "";
          } else if (c === '"' || c === "'") quote = c;
          else if (c === "[") brackets++;
          else if (c === "]") brackets--;
          else if (c === ">" && brackets === 0) {
            end = i + 1;
            break;
          }
        }
      }
      if (end < 0) {
        if (buffer.length > maxToken) throw new HealthImportError("capacity", offset);
        if (final) throw new HealthImportError("truncated", offset);
        return;
      }
      if (end > maxToken || ++count > maxEvents) throw new HealthImportError("capacity", offset);
      const raw = buffer.slice(0, end), at = offset;
      buffer = buffer.slice(end);
      offset += end;
      for (const c of raw) if (!validCode(c.codePointAt(0))) throw new HealthImportError("format", at);
      if (raw[0] !== "<") {
        if (raw.includes("]]>")) throw new HealthImportError("format", at);
        const text = entities(raw.replace(/\r\n?/g, "\n"), at);
        if (!stack.length && text.trim()) throw new HealthImportError("format", at);
        yield { kind: "text", text, raw, depth: stack.length, offset: at };
        continue;
      }
      if (raw.startsWith("<!--")) {
        if (raw.slice(4, -3).includes("--") || raw.endsWith("--->")) throw new HealthImportError("format", at);
        yield { kind: "comment", raw, depth: stack.length, offset: at };
        continue;
      }
      if (raw.startsWith("<![CDATA[")) {
        if (!stack.length) throw new HealthImportError("format", at);
        yield { kind: "text", text: raw.slice(9, -3).replace(/\r\n?/g, "\n"), raw, depth: stack.length, offset: at };
        continue;
      }
      if (raw.startsWith("<?")) {
        if (/^<\?xml(?:\s|\?)/i.test(raw) && (root || at > 1 || /encoding\s*=\s*['"](?!utf-8['"])/i.test(raw))) throw new HealthImportError("unsupported", at);
        yield { kind: "instruction", raw, depth: stack.length, offset: at };
        continue;
      }
      if (raw.startsWith("<!")) {
        if (!options.allowInternalDoctype || root || doctype || !/^<!DOCTYPE\s+[A-Za-z_]/.test(raw) || /<!ENTITY|\b(?:SYSTEM|PUBLIC)\s+['"]|%\s*[A-Za-z_]/i.test(raw)) throw new HealthImportError("unsupported", at);
        doctype = true;
        yield { kind: "declaration", raw, depth: 0, offset: at };
        continue;
      }
      if (raw.startsWith("</")) {
        const name2 = raw.slice(2, -1).trim();
        const entry = stack.pop();
        if (!xmlName.test(name2) || !entry || entry.name !== name2) throw new HealthImportError("format", at);
        yield { kind: "end", name: name2, localName: entry.localName, namespaceURI: entry.namespaceURI, depth: stack.length, attributes: [], raw, offset: at };
        if (!stack.length) rootClosed = true;
        continue;
      }
      const selfClosing = raw.endsWith("/>"), body = raw.slice(1, selfClosing ? -2 : -1);
      const head = /^([^\s]+)([\s\S]*)$/.exec(body);
      if (!head || !xmlName.test(head[1]) || rootClosed) throw new HealthImportError("format", at);
      const name = head[1], attrs = [];
      let rest = head[2];
      while (rest.trim()) {
        const match = /^\s+([^\s=]+)\s*=\s*(["'])([\s\S]*?)\2/.exec(rest);
        if (!match || !xmlName.test(match[1]) || match[3].includes("<") || attrs.some((a) => a.name === match[1])) throw new HealthImportError("format", at);
        if (attrs.length >= maxAttributes) throw new HealthImportError("capacity", at);
        attrs.push({ name: match[1], value: entities(match[3].replace(/\r\n?|\n|\t/g, " "), at) });
        rest = rest.slice(match[0].length);
      }
      if (stack.length >= maxDepth) throw new HealthImportError("capacity", at);
      const ns = Object.create(stack.at(-1)?.ns ?? baseNS);
      for (const attr of attrs) if (attr.name === "xmlns" || attr.name.startsWith("xmlns:")) {
        const prefix = attr.name === "xmlns" ? "" : attr.name.slice(6);
        if (prefix === "xmlns" || prefix === "xml" && attr.value !== baseNS.xml || prefix !== "xml" && attr.value === baseNS.xml || attr.value === "http://www.w3.org/2000/xmlns/" || prefix && !attr.value) throw new HealthImportError("format", at);
        ns[prefix] = attr.value;
      }
      const resolve = (q, attribute = false) => {
        const parts = q.split(":"), prefix = parts.length === 2 ? parts[0] : "";
        const uri = prefix ? ns[prefix] : attribute ? "" : ns[""] ?? "";
        if (prefix && !uri) throw new HealthImportError("format", at);
        return { localName: parts.at(-1), namespaceURI: uri };
      };
      const resolved = resolve(name), expanded = /* @__PURE__ */ new Set();
      const attributes = attrs.map((a) => {
        const r = a.name === "xmlns" || a.name.startsWith("xmlns:") ? { localName: a.name === "xmlns" ? "xmlns" : a.name.slice(6), namespaceURI: "http://www.w3.org/2000/xmlns/" } : resolve(a.name, true);
        const key = `${r.namespaceURI}\0${r.localName}`;
        if (expanded.has(key)) throw new HealthImportError("format", at);
        expanded.add(key);
        return { ...a, ...r };
      });
      const depth = stack.length;
      root = true;
      yield { kind: "start", name, ...resolved, depth, attributes, raw, offset: at };
      if (selfClosing) {
        yield { kind: "end", name, ...resolved, depth, attributes: [], raw: "", offset };
        if (!depth) rootClosed = true;
      } else stack.push({ name, ...resolved, ns });
    }
  }
  try {
    for await (const chunk of input) {
      checkImportAbort(options.signal);
      if (!(chunk instanceof Uint8Array) || typeof SharedArrayBuffer !== "undefined" && chunk.buffer instanceof SharedArrayBuffer) throw new HealthImportError("input");
      total += chunk.length;
      if (total > maxBytes) throw new HealthImportError("capacity", offset);
      for (let i = 0; i < chunk.length; i += 32768) {
        buffer += decoder.decode(chunk.subarray(i, i + 32768), { stream: true });
        yield* drain(false);
      }
    }
    buffer += decoder.decode();
    yield* drain(true);
    if (stack.length || !root || !rootClosed) throw new HealthImportError("truncated", offset);
  } catch (error) {
    throw error instanceof HealthImportError ? error : new HealthImportError("format", offset);
  }
}
async function* readXml(input, options = {}) {
  checkImportAbort(options.signal);
  const limit = options.maxBytes ?? 8 * 1024 ** 3;
  if (typeof input === "string" ? utf8Length(input) > limit : input instanceof Uint8Array && input.byteLength > limit) throw new HealthImportError("capacity");
  const source = typeof input === "string" ? binaryFile(new TextEncoder().encode(input)) : input instanceof Uint8Array || typeof Blob !== "undefined" && input instanceof Blob ? binaryFile(input) : input;
  if (!source || typeof source.read !== "function" || !Number.isSafeInteger(source.size) || source.size < 0 || source.size > (options.maxBytes ?? 8 * 1024 ** 3)) throw new HealthImportError("capacity");
  async function* chunks() {
    for (let offset = 0; offset < source.size; offset += 32768) yield await fileBytes(source, offset, Math.min(32768, source.size - offset), options.signal);
  }
  yield* readXmlStream(chunks(), options);
}
async function* xmlRecords(events, select, options = {}) {
  const maxChars = importInteger(options.maxRecordChars ?? 4 * 1024 ** 2, 1, 64 * 1024 ** 2), maxNodes = importInteger(options.maxRecordNodes ?? 1e5, 1, 1e6);
  let stack = [], raw = [], chars = 0, nodes = 0, offset = 0;
  for await (const event of events) {
    if (!stack.length && !(event.kind === "start" && select(event))) continue;
    chars += event.raw.length;
    if (chars > maxChars) throw new HealthImportError("capacity", event.offset);
    raw.push(event.raw);
    if (event.kind === "start") {
      if (++nodes > maxNodes) throw new HealthImportError("capacity", event.offset);
      const node = { name: event.name, localName: event.localName, namespaceURI: event.namespaceURI, attributes: event.attributes, content: [] };
      if (stack.length) stack.at(-1).content.push(node);
      else offset = event.offset;
      stack.push(node);
    } else if (event.kind === "text") stack.at(-1).content.push(event.text);
    else if (event.kind === "end") {
      const node = stack.pop();
      if (!stack.length) {
        yield { node, rawXml: raw.join(""), offset };
        raw = [];
        chars = 0;
        nodes = 0;
      }
    }
  }
  if (stack.length) throw new HealthImportError("truncated", offset);
}
export {
  readXml,
  readXmlStream,
  xmlRecords
};
