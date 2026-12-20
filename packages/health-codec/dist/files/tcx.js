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
function importInteger(n, min, max) {
  if (!Number.isSafeInteger(n) || n < min || n > max) throw new HealthImportError("input");
  return n;
}
function checkImportAbort(signal) {
  if (signal?.aborted) throw new HealthImportError("aborted");
}
function utf8Length(text) {
  let length = 0;
  for (const c of text) {
    const n = c.codePointAt(0);
    if (n >= 55296 && n <= 57343) throw new HealthImportError("format");
    length += n < 128 ? 1 : n < 2048 ? 2 : n < 65536 ? 3 : 4;
  }
  return length;
}
function binaryFile(input) {
  if (input instanceof Uint8Array) {
    if (typeof SharedArrayBuffer !== "undefined" && input.buffer instanceof SharedArrayBuffer) throw new HealthImportError("input");
    const bytes = new Uint8Array(input);
    return { size: bytes.length, async read(offset, length, signal) {
      checkImportAbort(signal);
      importInteger(offset, 0, bytes.length);
      importInteger(length, 0, bytes.length - offset);
      return bytes.slice(offset, offset + length);
    } };
  }
  if (typeof Blob !== "undefined" && input instanceof Blob) return { size: input.size, async read(offset, length, signal) {
    checkImportAbort(signal);
    importInteger(offset, 0, input.size);
    importInteger(length, 0, input.size - offset);
    const bytes = new Uint8Array(await input.slice(offset, offset + length).arrayBuffer());
    checkImportAbort(signal);
    return bytes;
  } };
  throw new HealthImportError("input");
}
async function fileBytes(source, offset, length, signal) {
  checkImportAbort(signal);
  if (!Number.isSafeInteger(offset) || !Number.isSafeInteger(length) || offset < 0 || length < 0 || offset + length > source.size) throw new HealthImportError("truncated", offset);
  const bytes = await source.read(offset, length, signal);
  checkImportAbort(signal);
  if (!(bytes instanceof Uint8Array) || bytes.length !== length || typeof SharedArrayBuffer !== "undefined" && bytes.buffer instanceof SharedArrayBuffer) throw new HealthImportError("truncated", offset);
  return bytes;
}

// src/files/xml.ts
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

// src/files/health-xml.ts
var TCX = "http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2";
var TCX_EXT = "http://www.garmin.com/xmlschemas/ActivityExtension/v2";
function children(node, name, ns) {
  return node.content.filter((n) => typeof n !== "string" && n.localName === name && n.namespaceURI === ns);
}
function scalar(node, name, ns) {
  const fields = children(node, name, ns);
  if (fields.length > 1 || fields.some((n) => n.content.some((c) => typeof c !== "string"))) throw new HealthImportError("format");
  return fields[0]?.content.join("").trim();
}
function number(text) {
  if (text === void 0) return void 0;
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(text)) throw new HealthImportError("format");
  const n = Number(text);
  if (!Number.isFinite(n)) throw new HealthImportError("format");
  return n;
}
function position(latitude, longitude) {
  if (latitude !== void 0 && (Math.abs(latitude) > 90 || longitude === void 0) || longitude !== void 0 && (Math.abs(longitude) > 180 || latitude === void 0)) throw new HealthImportError("format");
  return latitude === void 0 ? {} : { latitude, longitude };
}
function optional(key, value) {
  return value === void 0 ? {} : { [key]: value };
}
function descendants(node, match) {
  const result = [];
  for (const child of node.content) if (typeof child !== "string") {
    if (match(child)) result.push(child);
    result.push(...descendants(child, match));
  }
  return result;
}
function uniqueExtension(node, name, namespaces) {
  const found = descendants(node, (n) => n.localName === name && namespaces.has(n.namespaceURI));
  if (found.length > 1 || found.some((n) => n.content.some((c) => typeof c !== "string"))) throw new HealthImportError("format");
  return number(found[0]?.content.join("").trim());
}
async function* readTcx(input, options = {}) {
  let root = false, containerIndex = -1, segmentIndex = -1;
  async function* checked() {
    for await (const e of readXml(input, options)) {
      if (e.kind === "start") {
        if (e.depth === 0) {
          if (e.localName !== "TrainingCenterDatabase" || e.namespaceURI !== TCX) throw new HealthImportError("unsupported", e.offset);
          root = true;
        }
        if (e.namespaceURI === TCX && ["Activity", "Course"].includes(e.localName)) {
          containerIndex++;
          segmentIndex = -1;
        }
        if (e.namespaceURI === TCX && e.localName === "Track") segmentIndex++;
      }
      yield e;
    }
  }
  for await (const record of xmlRecords(checked(), (e) => e.namespaceURI === TCX && (["Trackpoint", "Creator", "Author", "Id", "Notes", "CoursePoint"].includes(e.localName) || e.depth >= 3 && ["TotalTimeSeconds", "DistanceMeters", "Calories", "MaximumSpeed", "Intensity", "TriggerMethod", "Name"].includes(e.localName)), options)) {
    const n = record.node;
    if (n.localName !== "Trackpoint") {
      yield { ...record, kind: "metadata" };
      continue;
    }
    const positions = children(n, "Position", TCX), hearts = children(n, "HeartRateBpm", TCX);
    if (positions.length > 1 || hearts.length > 1) throw new HealthImportError("format");
    const point = { ...position(positions[0] ? number(scalar(positions[0], "LatitudeDegrees", TCX)) : void 0, positions[0] ? number(scalar(positions[0], "LongitudeDegrees", TCX)) : void 0), ...optional("time", scalar(n, "Time", TCX)), ...optional("altitudeMeters", number(scalar(n, "AltitudeMeters", TCX))), ...optional("distanceMeters", number(scalar(n, "DistanceMeters", TCX))), ...optional("heartRateBpm", hearts[0] ? number(scalar(hearts[0], "Value", TCX)) : void 0), ...optional("cadencePerMinute", number(scalar(n, "Cadence", TCX))), ...optional("speedMetersPerSecond", uniqueExtension(n, "Speed", /* @__PURE__ */ new Set([TCX_EXT]))), ...optional("powerWatts", uniqueExtension(n, "Watts", /* @__PURE__ */ new Set([TCX_EXT]))) };
    yield { ...record, kind: "point", point, containerIndex, segmentIndex };
  }
  if (!root) throw new HealthImportError("format");
}

// src/integrations/tcx/device.ts
import { healthReady, healthReading } from "../api/index.js";
function tcxDevice(options = {}) {
  const limits = { maxBytes: [64 * 1024 ** 2, 8 * 1024 ** 3], maxTokenChars: [1024 ** 2, 16 * 1024 ** 2], maxDepth: [64, 256], maxAttributes: [256, 4096], maxEvents: [2e6, 1e8], maxRecordChars: [256 * 1024, 64 * 1024 ** 2], maxRecordNodes: [8192, 1e6] };
  if (!options || ![Object.prototype, null].includes(Object.getPrototypeOf(options))) throw new HealthImportError("input");
  const config = {};
  for (const key of Reflect.ownKeys(options)) {
    const field = Object.getOwnPropertyDescriptor(options, key);
    if (typeof key !== "string" || !Object.hasOwn(limits, key) || !field.enumerable || !("value" in field)) throw new HealthImportError("input");
  }
  for (const [key, [fallback, max]] of Object.entries(limits)) config[key] = importInteger(options[key] ?? fallback, key === "maxTokenChars" ? 64 : 1, max);
  let active;
  function selected(context) {
    if (!active || active.session !== context.session || active.closed) throw new HealthImportError("input");
    if (context.signal.aborted) throw new HealthImportError("aborted");
    return active;
  }
  async function* scan(project, request, context) {
    if (request !== void 0) {
      if (!request || ![Object.prototype, null].includes(Object.getPrototypeOf(request))) throw new HealthImportError("input");
      for (const key of Reflect.ownKeys(request)) {
        const field = Object.getOwnPropertyDescriptor(request, key);
        if (key !== "signal" || !field.enumerable || !("value" in field) || field.value !== void 0 && !(field.value instanceof AbortSignal)) throw new HealthImportError("input");
      }
    }
    const state = selected(context);
    if (state.busy) throw Object.assign(new Error("TCX reader busy"), { code: "busy" });
    state.busy = true;
    const signal = AbortSignal.any([context.signal, state.life.signal]);
    try {
      for await (const event of readTcx(state.input, { ...config, signal, allowInternalDoctype: false })) {
        if (state.closed || signal.aborted || state !== active) throw new HealthImportError("aborted");
        const data = project(event);
        if (data !== void 0) yield healthReading(data, event);
      }
      if (state.closed || signal.aborted) throw new HealthImportError("aborted");
    } finally {
      state.busy = false;
      if (state.closed) state.input = void 0;
    }
  }
  async function first(project, request, context) {
    const iterator = scan(project, request, context);
    try {
      const result = await iterator.next();
      return result.done ? { status: "unsupported", source: context.source, operation: "tcx:first", code: "field-unavailable" } : result.value;
    } finally {
      await iterator.return(void 0);
    }
  }
  const activity = (e) => e;
  const heartRate = (e) => e.kind === "point" && e.point.heartRateBpm !== void 0 ? e.point : void 0;
  const cadence = (e) => e.kind === "point" && e.point.cadencePerMinute !== void 0 ? e.point : void 0;
  const speed = (e) => e.kind === "point" && e.point.speedMetersPerSecond !== void 0 ? e.point : void 0;
  const power = (e) => e.kind === "point" && e.point.powerWatts !== void 0 ? e.point : void 0;
  return Object.freeze({
    id: "tcx",
    transport: "file",
    /** The same canonical native reader and namespace-aware XML tooling; caller owns input and any raw custom scans. */
    api: Object.freeze({ readTcx, readXml }),
    setup(input) {
      if (active && (!active.closed || active.busy)) throw Object.assign(new Error("TCX reader busy"), { code: "busy" });
      if (!(typeof input === "string" || input instanceof Uint8Array || typeof Blob !== "undefined" && input instanceof Blob || input && typeof input === "object" && "read" in input && typeof input.read === "function" && Number.isSafeInteger(input.size) && input.size >= 0)) throw new HealthImportError("input");
      const life = new AbortController();
      const state = { input, life, closed: false, busy: false, session: void 0 };
      state.session = Object.freeze({ get closed() {
        return state.closed;
      } });
      active = state;
      return healthReady(state.session);
    },
    disconnect(context) {
      if (active?.session === context.session) {
        active.closed = true;
        active.life.abort();
        if (!active.busy) active.input = void 0;
      }
    },
    /** FIRST native TCX metadata/point record. Use stream('activity') for a complete single scan. */
    getActivity: (q, c) => first(activity, q, c),
    /** FIRST point with native HeartRateBpm. Absence is explicit, never synthesized from a course. */
    getHeartRate: (q, c) => first(heartRate, q, c),
    /** FIRST point with core TCX Cadence; other cadence extension meanings remain in raw XML. */
    getCadence: (q, c) => first(cadence, q, c),
    /** FIRST point with the recognized ActivityExtension/v2 Speed field. */
    getSpeed: (q, c) => first(speed, q, c),
    /** FIRST point with the recognized ActivityExtension/v2 Watts field, including zero. */
    getPower: (q, c) => first(power, q, c),
    streams: Object.freeze({
      activity: (q, c) => scan(activity, q, c),
      heartRate: (q, c) => scan(heartRate, q, c),
      cadence: (q, c) => scan(cadence, q, c),
      speed: (q, c) => scan(speed, q, c),
      power: (q, c) => scan(power, q, c)
    })
  });
}
export {
  HealthImportError,
  readTcx,
  tcxDevice
};
