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

// src/bridges/lsl-profile.ts
function profileText(value, max, error) {
  if (typeof value !== "string" || !value.length || value.length > max || /[\x00-\x1f\x7f]/.test(value))
    throw error("metadata");
}
function frozen(value) {
  if (value && typeof value === "object") {
    for (const child of Object.values(value))
      if (child && typeof child === "object") frozen(child);
    Object.freeze(value);
  }
  return value;
}
async function readLslProfile(input, expected, error) {
  if (!input || input.kind !== "lsl" || input.id !== expected.uid || input.metadata?.uid !== expected.uid || expected.sourceId !== void 0 && input.metadata.sourceId !== expected.sourceId || input.metadata.format !== (expected.format ?? "float32") || input.metadata.type !== (expected.type ?? "EEG") || !Array.isArray(input.channels) || !input.channels.length || input.channels.length > 256 || !Number.isFinite(input.sampleRateHz) || (expected.irregular ? input.sampleRateHz !== 0 : input.sampleRateHz <= 0) || input.sampleRateHz > 1e7)
    throw error("metadata");
  profileText(input.name, 4096, error);
  profileText(input.clockId, 1024, error);
  profileText(input.metadata.sourceId, 4096, error);
  if (!Number.isSafeInteger(input.metadata.libraryVersion) || input.metadata.libraryVersion < 0 || input.metadata.libraryVersion > 1e6)
    throw error("metadata");
  input = {
    id: input.id,
    kind: "lsl",
    name: input.name,
    sampleRateHz: input.sampleRateHz,
    clockId: input.clockId,
    channels: Array.from(input.channels, (c) => {
      if (!c) throw error("metadata");
      return { key: c.key, label: c.label, unit: c.unit };
    }),
    metadata: {
      uid: input.metadata.uid,
      sourceId: input.metadata.sourceId,
      type: input.metadata.type,
      format: input.metadata.format,
      libraryVersion: input.metadata.libraryVersion,
      xml: input.metadata.xml
    }
  };
  const xml = input.metadata.xml;
  if (typeof xml !== "string" || xml.length > 32768 || xml.includes("\0"))
    throw error("metadata");
  const base = [
    "name",
    "type",
    "channel_count",
    "nominal_srate",
    "channel_format",
    "source_id",
    "uid"
  ].map((f) => "info/" + f), rootPaths = /* @__PURE__ */ new Set([
    ...base,
    ...expected.descFields.map((f) => "info/desc/" + f)
  ]), channelPath = "info/desc/channels/channel", rowFields = /* @__PURE__ */ new Set([
    ...expected.channelFields,
    ...expected.optionalChannelFields ?? []
  ]), fields = /* @__PURE__ */ new Map(), rows = [], stack = [], containers = /* @__PURE__ */ new Set(["info", "info/desc", "info/desc/channels"]), seen = /* @__PURE__ */ new Set();
  for (const path of rootPaths) {
    const parts = path.split("/");
    for (let n = 1; n < parts.length; n++)
      containers.add(parts.slice(0, n).join("/"));
  }
  let row;
  try {
    for await (const event of readXml(xml, {
      maxBytes: 65536,
      maxTokenChars: 32768,
      maxDepth: 16,
      maxAttributes: 8,
      maxEvents: 8192
    })) {
      if (event.kind === "start") {
        const parent = stack.join("/");
        if (rootPaths.has(parent) || parent.startsWith(channelPath + "/") && rowFields.has(stack.at(-1)))
          throw error("metadata");
        if (event.namespaceURI || event.attributes.length)
          throw error("metadata");
        stack.push(event.localName);
        if (stack[0] !== "info") throw error("metadata");
        const path = stack.join("/");
        if (containers.has(path)) {
          if (seen.has(path)) throw error("metadata");
          seen.add(path);
        }
        if (path === channelPath) {
          if (rows.length >= 256) throw error("capacity");
          row = /* @__PURE__ */ new Map();
          rows.push(row);
        } else if (rootPaths.has(path)) {
          if (fields.has(path)) throw error("metadata");
          fields.set(path, "");
        } else if (parent === channelPath && rowFields.has(event.localName)) {
          if (!row || row.has(event.localName)) throw error("metadata");
          row.set(event.localName, "");
        }
      } else if (event.kind === "text") {
        const path = stack.join("/");
        if (rootPaths.has(path))
          fields.set(path, fields.get(path) + event.text);
        else if (stack.slice(0, -1).join("/") === channelPath && rowFields.has(stack.at(-1)))
          row.set(stack.at(-1), row.get(stack.at(-1)) + event.text);
      } else if (event.kind === "end") {
        if (stack.join("/") === channelPath) row = void 0;
        stack.pop();
      }
    }
  } catch (cause) {
    throw error(
      cause instanceof Error && cause.code === "capacity" ? "capacity" : "metadata"
    );
  }
  const one = (path) => {
    const v = fields.get(path);
    if (v === void 0) throw error("metadata");
    return v;
  };
  if (one("info/uid") !== expected.uid || one("info/source_id") !== input.metadata.sourceId || one("info/name") !== input.name || one("info/type") !== (expected.type ?? "EEG") || one("info/channel_format") !== (expected.format ?? "float32") || !/^\d+$/.test(one("info/channel_count")) || Number(one("info/channel_count")) !== input.channels.length || !/^[+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(
    one("info/nominal_srate").trim()
  ) || Number(one("info/nominal_srate")) !== input.sampleRateHz || (expected.metadataRows === "optional" ? rows.length !== 0 && rows.length !== input.channels.length : rows.length !== (expected.metadataRows ?? input.channels.length)))
    throw error("metadata");
  for (const [i, c] of input.channels.entries()) {
    profileText(c?.key, 256, error);
    profileText(c.label, 1024, error);
    profileText(c.unit, 1024, error);
    if (c.key !== `channel:${i}` || expected.metadataRows !== 0 && !(expected.metadataRows === "optional" && rows.length === 0) && (!rows[i] || expected.channelFields.some((f) => !rows[i].has(f)) || (rows[i].has(expected.channelNameField ?? "label") || expected.channelFields.includes(
      expected.channelNameField ?? "label"
    )) && rows[i].get(expected.channelNameField ?? "label") !== c.label || (rows[i].has("unit") || expected.channelFields.includes("unit")) && rows[i].get("unit") !== c.unit))
      throw error("metadata");
  }
  const descriptor = {
    id: input.id,
    kind: "lsl",
    name: input.name,
    sampleRateHz: input.sampleRateHz,
    clockId: input.clockId,
    channels: input.channels.map((c) => ({
      key: c.key,
      label: c.label,
      unit: c.unit
    })),
    metadata: {
      uid: input.metadata.uid,
      sourceId: input.metadata.sourceId,
      type: input.metadata.type,
      format: input.metadata.format,
      libraryVersion: input.metadata.libraryVersion,
      xml
    }
  };
  return frozen({
    descriptor,
    desc: Object.fromEntries(
      expected.descFields.map((f) => [f, one("info/desc/" + f)])
    ),
    channels: rows.map((r) => Object.fromEntries(r))
  });
}
var claimed = /* @__PURE__ */ new WeakSet();
function claimLslProfile(connection, error) {
  if (!connection || typeof connection !== "object" || connection.closed || claimed.has(connection) || typeof connection.read !== "function" || typeof connection.close !== "function" || !connection.ready || typeof connection.ready.then !== "function")
    throw error("ownership");
  claimed.add(connection);
}
function snapshotLslBatch(input, expected, error) {
  const b = input, d = expected.descriptor, string = expected.format === "string", integers = expected.format === "int32", doubles = expected.format === "double64";
  if (!b || !b.source || ["targetUserId", "connectionId", "deviceId", "transport"].some(
    (k) => b.source[k] !== expected.source[k]
  ))
    throw error("ownership");
  if (d.metadata.format !== (expected.format ?? "float32") || b.streamId !== d.id || b.clockId !== d.clockId || b.sampleRateHz !== d.sampleRateHz || b.processing !== void 0 || !Array.isArray(b.channels) || b.channels.length !== d.channels.length || !(b.timestamps instanceof Float64Array) || !(b.timestamps.buffer instanceof ArrayBuffer))
    throw error("format");
  const count = b.timestamps.length;
  if (!Number.isSafeInteger(count) || count < 1 || count > expected.maxSamples || count * b.channels.length > expected.maxValues)
    throw error("capacity");
  if (!Number.isSafeInteger(b.sequence) || b.sequence < 0)
    throw error("capacity");
  if (expected.sequence !== void 0 && b.sequence <= expected.sequence)
    throw error("sequence");
  const buffers = /* @__PURE__ */ new Set([b.timestamps.buffer]);
  let ownedBytes = b.timestamps.byteLength, stringBytes = 0;
  for (const t of b.timestamps) if (!Number.isFinite(t)) throw error("format");
  for (const [i, ch] of b.channels.entries()) {
    const e = d.channels[i];
    if (!ch || ch.key !== e.key || ch.label !== e.label || ch.unit !== e.unit || (string ? !Array.isArray(ch.values) : !(ch.values instanceof (integers ? Int32Array : doubles ? Float64Array : Float32Array)) || !(ch.values.buffer instanceof ArrayBuffer)) || ch.values.length !== count)
      throw error("format");
    if (string) {
      stringBytes += count * 8;
      for (const value of ch.values) {
        if (typeof value !== "string") throw error("format");
        stringBytes += value.length * 2;
        if (stringBytes > expected.maxRetainedBytes) throw error("capacity");
      }
    } else {
      buffers.add(ch.values.buffer);
      ownedBytes += ch.values.byteLength;
    }
  }
  let retained = stringBytes;
  for (const buffer of buffers) {
    retained += buffer.byteLength;
    if (retained > expected.maxRetainedBytes) throw error("capacity");
  }
  if (ownedBytes + stringBytes > expected.maxRetainedBytes)
    throw error("capacity");
  const n = b.native;
  if (!n || !Number.isSafeInteger(n.capacitySamples) || n.capacitySamples < 1 || !Number.isSafeInteger(n.bufferedSamples) || n.bufferedSamples < 0 || typeof n.atCapacity !== "boolean" || n.droppedSamples !== null)
    throw error("format");
  return {
    source: expected.source,
    streamId: b.streamId,
    sequence: b.sequence,
    sampleRateHz: b.sampleRateHz,
    clockId: b.clockId,
    timestamps: new Float64Array(b.timestamps),
    channels: b.channels.map((c) => ({
      key: c.key,
      label: c.label,
      unit: c.unit,
      values: string ? Object.freeze(Array.from(c.values)) : integers ? new Int32Array(c.values) : doubles ? new Float64Array(c.values) : new Float32Array(c.values)
    })),
    native: {
      bufferedSamples: n.bufferedSamples,
      capacitySamples: n.capacitySamples,
      atCapacity: n.atCapacity,
      droppedSamples: n.droppedSamples
    }
  };
}
export {
  claimLslProfile,
  readLslProfile,
  snapshotLslBatch
};
