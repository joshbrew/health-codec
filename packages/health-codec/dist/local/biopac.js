// src/integrations/biopac/types.ts
var BiopacError = class extends Error {
  constructor(code, detail) {
    super(`BIOPAC NDT: ${code}`);
    this.code = code;
    this.detail = detail;
    this.name = "BiopacError";
  }
  code;
  detail;
};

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
  for (const [key2, value2] of Object.entries(options.routes ?? {})) {
    if (!Object.hasOwn(healthGetters, key2) || !value2 || typeof value2.read !== "function" || typeof value2.select !== "function" || value2.raw !== void 0 && typeof value2.raw !== "function" || value2.readerKey !== void 0 && (typeof value2.readerKey !== "string" || !value2.readerKey.length || value2.readerKey.length > 256 || value2.readerKey.includes("\0")))
      throw new TypeError("Invalid pull route");
    routes.set(key2, Object.freeze({ ...value2 }));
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
        const key2 = `${r.namespaceURI}\0${r.localName}`;
        if (expanded.has(key2)) throw new HealthImportError("format", at);
        expanded.add(key2);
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

// src/integrations/biopac/xmlrpc.ts
function biopacInteger(v, min, max) {
  if (!Number.isSafeInteger(v) || v < min || v > max)
    throw new BiopacError("input");
  return v;
}
var xmlText = (s) => {
  if (typeof s !== "string" || /[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/.test(s))
    throw new BiopacError("input");
  try {
    utf8Length(s);
  } catch {
    throw new BiopacError("input");
  }
  return s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&apos;");
};
var alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
function base64(bytes) {
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const n = bytes[i] << 16 | (bytes[i + 1] ?? 0) << 8 | (bytes[i + 2] ?? 0);
    out += alphabet[n >>> 18] + alphabet[n >>> 12 & 63] + (i + 1 < bytes.length ? alphabet[n >>> 6 & 63] : "=") + (i + 2 < bytes.length ? alphabet[n & 63] : "=");
  }
  return out;
}
function unbase64(text) {
  const s = text.replace(/[\t\r\n ]/g, "");
  if (s.length % 4 || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(s))
    throw new BiopacError("format");
  const out = new Uint8Array(
    s.length / 4 * 3 - (s.endsWith("==") ? 2 : s.endsWith("=") ? 1 : 0)
  );
  let at = 0;
  for (let i = 0; i < s.length; i += 4) {
    const a = alphabet.indexOf(s[i]), b = alphabet.indexOf(s[i + 1]), c = alphabet.indexOf(s[i + 2]), d = alphabet.indexOf(s[i + 3]);
    if (c < 0 && b & 15 || d < 0 && c >= 0 && c & 3)
      throw new BiopacError("format");
    const n = a << 18 | b << 12 | Math.max(c, 0) << 6 | Math.max(d, 0);
    if (at < out.length) out[at++] = n >>> 16;
    if (at < out.length) out[at++] = n >>> 8;
    if (at < out.length) out[at++] = n;
  }
  return out;
}
function decimal(n) {
  if (!Number.isFinite(n)) throw new BiopacError("input");
  if (Object.is(n, -0)) return "-0.0";
  const s = n.toString();
  if (!/[eE]/.test(s)) return s.includes(".") ? s : s + ".0";
  const negative = s.startsWith("-"), [coefficient, exponent] = s.replace(/^-/, "").split("e"), digits = coefficient.replace(".", ""), point = (coefficient.indexOf(".") < 0 ? coefficient.length : coefficient.indexOf(".")) + Number(exponent);
  return (negative ? "-" : "") + (point <= 0 ? "0." + "0".repeat(-point) + digits : point >= digits.length ? digits + "0".repeat(point - digits.length) + ".0" : digits.slice(0, point) + "." + digits.slice(point));
}
function encodeBiopacValue(value2) {
  let body;
  switch (value2.type) {
    case "int":
      body = `<int>${biopacInteger(value2.value, -2147483648, 2147483647)}</int>`;
      break;
    case "double":
      body = `<double>${decimal(value2.value)}</double>`;
      break;
    case "boolean":
      if (typeof value2.value !== "boolean") throw new BiopacError("input");
      body = `<boolean>${value2.value ? 1 : 0}</boolean>`;
      break;
    case "string":
      body = `<string>${xmlText(value2.value)}</string>`;
      break;
    case "dateTime.iso8601":
      body = `<dateTime.iso8601>${xmlText(value2.value)}</dateTime.iso8601>`;
      break;
    case "base64":
      if (!(value2.value instanceof Uint8Array) || !(value2.value.buffer instanceof ArrayBuffer))
        throw new BiopacError("input");
      body = `<base64>${base64(value2.value)}</base64>`;
      break;
    case "array":
      body = `<array><data>${value2.value.map(encodeBiopacValue).join("")}</data></array>`;
      break;
    case "struct":
      body = `<struct>${value2.members.map((m) => `<member><name>${xmlText(m.name)}</name>${encodeBiopacValue(m.value)}</member>`).join("")}</struct>`;
      break;
    default:
      throw new BiopacError("input");
  }
  return `<value>${body}</value>`;
}
function encodeBiopacRequest(method, values) {
  if (!/^acq\.[A-Za-z][A-Za-z0-9]*$/.test(method))
    throw new BiopacError("input");
  return `<?xml version="1.0" encoding="UTF-8"?><methodCall><methodName>${method}</methodName><params>${values.map((v) => `<param>${encodeBiopacValue(v)}</param>`).join("")}</params></methodCall>`;
}
var child = (n, name) => {
  if (n.text.trim() || n.children.length !== 1 || n.children[0].name !== name)
    throw new BiopacError("format");
  return n.children[0];
};
function value(n) {
  if (n.name !== "value") throw new BiopacError("format");
  if (!n.children.length) return { type: "string", value: n.text };
  if (n.text.trim() || n.children.length !== 1) throw new BiopacError("format");
  const c = n.children[0], text = c.text;
  if (c.name === "array") {
    const d = child(c, "data");
    if (d.text.trim() || d.children.some((v) => v.name !== "value"))
      throw new BiopacError("format");
    return { type: "array", value: d.children.map(value) };
  }
  if (c.name === "struct") {
    if (text.trim()) throw new BiopacError("format");
    const seen = /* @__PURE__ */ new Set();
    return {
      type: "struct",
      members: c.children.map((m) => {
        if (m.name !== "member" || m.text.trim() || m.children.length !== 2 || m.children[0].name !== "name" || m.children[0].children.length || m.children[1].name !== "value")
          throw new BiopacError("format");
        const name = m.children[0].text;
        if (seen.has(name)) throw new BiopacError("format");
        seen.add(name);
        return { name, value: value(m.children[1]) };
      })
    };
  }
  if (c.children.length) throw new BiopacError("format");
  if (c.name === "int" || c.name === "i4") {
    const x = Number(text);
    if (!/^[+-]?\d+$/.test(text) || !Number.isInteger(x) || x < -2147483648 || x > 2147483647)
      throw new BiopacError("format");
    return { type: "int", value: x, lexical: text };
  }
  if (c.name === "double") {
    const x = Number(text);
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(text) || !Number.isFinite(x))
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
async function decodeBiopacResponse(xml, method, options = {}) {
  const maxBytes = biopacInteger(options.maxBytes ?? 1048576, 128, 4194304), maxNodes = biopacInteger(options.maxNodes ?? 16384, 1, 65536), maxDepth = biopacInteger(options.maxDepth ?? 32, 4, 64), stack = [];
  let root, nodes = 0;
  if (typeof xml !== "string" || xml.length > maxBytes)
    throw new BiopacError("capacity");
  try {
    for await (const e of readXml(xml, {
      maxBytes,
      maxDepth,
      maxEvents: maxNodes * 4,
      maxTokenChars: maxBytes,
      maxAttributes: 1,
      signal: options.signal
    })) {
      if (options.deadline !== void 0 && performance.now() >= options.deadline)
        throw new BiopacError("deadline");
      if (e.kind === "start") {
        if (e.namespaceURI || e.attributes.length)
          throw new BiopacError("format");
        if (++nodes > maxNodes) throw new BiopacError("capacity");
        const n2 = { name: e.localName, text: "", children: [] };
        if (stack.length) stack.at(-1).children.push(n2);
        else {
          if (root) throw new BiopacError("format");
          root = n2;
        }
        stack.push(n2);
      } else if (e.kind === "text") {
        if (stack.length) stack.at(-1).text += e.text;
      } else if (e.kind === "end") stack.pop();
    }
    if (!root || root.name !== "methodResponse" || root.text.trim() || root.children.length !== 1)
      throw new BiopacError("format");
    const n = root.children[0];
    if (n.name !== "params" && n.name !== "fault")
      throw new BiopacError("format");
    const parsed = value(
      n.name === "fault" ? child(n, "value") : child(child(n, "param"), "value")
    );
    return {
      method,
      xml,
      value: parsed,
      kind: n.name === "fault" ? "fault" : "success"
    };
  } catch (e) {
    if (e instanceof BiopacError) throw e;
    throw new BiopacError(
      options.signal?.aborted ? "aborted" : e && typeof e === "object" && "code" in e && e.code === "capacity" ? "capacity" : "format"
    );
  }
}

// src/integrations/biopac/methods.ts
var def = (parameters, result, mutates = false) => Object.freeze({ parameters: Object.freeze(parameters), result, mutates });
var biopacMethods = Object.freeze({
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
    true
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
  setOutputChannel: def(["channel", "double"], "int", true)
});
var string = (value2, empty = false) => {
  if (typeof value2 !== "string" || !empty && !value2.length || value2.length > 4096)
    throw new BiopacError("input");
  return value2;
};
var str = (value2) => ({ type: "string", value: value2 });
var int = (value2, min = 0, max = 2147483647) => ({
  type: "int",
  value: biopacInteger(value2, min, max),
  lexical: String(value2)
});
var choice = (value2, choices) => {
  if (!choices.includes(value2)) throw new BiopacError("input");
  return value2;
};
function parameter(kind, value2, maxBytes) {
  const v = value2;
  switch (kind) {
    case "channel":
      if (!v || typeof v !== "object") throw new BiopacError("input");
      return {
        type: "struct",
        members: [
          {
            name: "type",
            value: str(choice(v.type, ["analog", "digital", "calc"]))
          },
          { name: "index", value: int(v.index) }
        ]
      };
    case "format":
      if (!v || typeof v !== "object") throw new BiopacError("input");
      return {
        type: "struct",
        members: [
          {
            name: "type",
            value: str(choice(v.type, ["short", "float", "double"]))
          },
          { name: "endian", value: str(choice(v.endian, ["little", "big"])) }
        ]
      };
    case "channelType":
      return str(choice(value2, ["analog", "digital", "calc"]));
    case "connection":
      return str(choice(value2, ["single", "multiple"]));
    case "transport":
      return str(choice(value2, ["tcp", "udp"]));
    case "hostname":
      return str(string(value2, true));
    case "bool":
      if (typeof value2 !== "boolean") throw new BiopacError("input");
      return { type: "boolean", value: value2, lexical: value2 ? "1" : "0" };
    case "port":
      return int(value2, 1, 65535);
    case "bytes":
      return int(value2, 8, 65507);
    case "seconds":
      return int(value2);
    case "double":
      if (typeof value2 !== "number" || !Number.isFinite(value2))
        throw new BiopacError("input");
      return { type: "double", value: value2, lexical: String(value2) };
    case "template":
      if (!(value2 instanceof Uint8Array) || !(value2.buffer instanceof ArrayBuffer))
        throw new BiopacError("input");
      if (!value2.length || value2.length > maxBytes)
        throw new BiopacError("capacity");
      return { type: "base64", value: new Uint8Array(value2), lexical: "" };
  }
}
function encodeBiopacCall(method, args, options = {}) {
  const max = biopacInteger(options.maxBytes ?? 1048576, 128, 4194304);
  if (!Object.hasOwn(biopacMethods, method) || !Array.isArray(args) || args.length !== biopacMethods[method].parameters.length)
    throw new BiopacError("input");
  const result = encodeBiopacRequest(
    "acq." + method,
    biopacMethods[method].parameters.map((p, i) => parameter(p, args[i], max))
  );
  if (result.length > max || new TextEncoder().encode(result).length > max)
    throw new BiopacError("capacity");
  return result;
}
function plain(v) {
  if (v.type === "array") return v.value.map(plain);
  if (v.type === "struct")
    return Object.fromEntries(v.members.map((m) => [m.name, plain(m.value)]));
  return v.value;
}
var expect = (v, type) => {
  if (!v || v.type !== type) throw new BiopacError("format");
  return v;
};
function member(v, name) {
  if (v.type !== "struct") throw new BiopacError("format");
  const field = v.members.find((m) => m.name === name);
  if (!field) throw new BiopacError("format");
  return field.value;
}
var numeric = (v, kind) => {
  expect(v, kind);
  return v.value;
};
function channel(v) {
  const t = member(v, "type"), i = member(v, "index");
  expect(t, "string");
  if (!["analog", "digital", "calc"].includes(t.value) || numeric(i, "int") < 0)
    throw new BiopacError("format");
}
function biopacResult(method, raw) {
  try {
    const v = raw.value;
    if (raw.kind === "fault") {
      const code = numeric(member(v, "faultCode"), "int"), message = member(v, "faultString");
      expect(message, "string");
      throw new BiopacError("fault", {
        raw,
        faultCode: code,
        faultString: message.value
      });
    }
    const kind = biopacMethods[method].result;
    if (kind === "int" || kind === "double") numeric(v, kind);
    else if (kind === "bool") expect(v, "boolean");
    else if (kind === "string" || kind === "connection" || kind === "transport") {
      expect(v, "string");
      if (kind !== "string" && !(kind === "connection" ? ["single", "multiple"] : ["tcp", "udp"]).includes(v.value))
        throw new BiopacError("format");
    } else if (kind === "scaling") {
      numeric(member(v, "scale"), "double");
      numeric(member(v, "offset"), "double");
    } else if (kind === "format") {
      const t = member(v, "type"), e = member(v, "endian");
      expect(t, "string");
      expect(e, "string");
      if (!["short", "float", "double"].includes(
        t.value
      ) || !["little", "big"].includes(e.value))
        throw new BiopacError("format");
    } else {
      expect(v, "array");
      const seen = /* @__PURE__ */ new Set();
      for (const item of v.value) {
        if (kind === "indices") {
          const index2 = numeric(item, "int");
          if (index2 < 0 || seen.has(String(index2)))
            throw new BiopacError("format");
          seen.add(String(index2));
        } else {
          const c = member(item, "channel");
          channel(c);
          numeric(member(item, "value"), "double");
          const key2 = String(member(c, "type").value) + ":" + numeric(member(c, "index"), "int");
          if (seen.has(key2)) throw new BiopacError("format");
          seen.add(key2);
        }
      }
    }
    return plain(v);
  } catch (e) {
    if (e instanceof BiopacError && e.code === "fault") throw e;
    throw new BiopacError("format", { raw });
  }
}

// src/integrations/biopac/device.ts
var claimed = /* @__PURE__ */ new WeakSet();
var metrics = [
  "eeg",
  "ecg",
  "emg",
  "eog",
  "ppg",
  "eda",
  "respiration",
  "heartRate",
  "hrv",
  "temperature",
  "pressure",
  "bloodPressure",
  "oxygenSaturation"
];
function biopacSnapshotDevice(mapping, options) {
  if (!mapping || typeof mapping !== "object" || !options || typeof options.connect !== "function")
    throw new BiopacError("input");
  const connect = options.connect;
  const selections = validateBiopacMapping(mapping);
  const routes = Object.fromEntries(
    selections.map(([metric, channels]) => [
      metric,
      {
        read: (c) => c.getMostRecentSampleValueArray(),
        select: (reply) => {
          const values = new Map(
            reply.data.map((v) => [`${v.channel.type}:${v.channel.index}`, v])
          );
          return {
            kind: "latest-values",
            metric,
            clock: "not-provided",
            graphIdentity: "not-provided",
            channels: channels.map((c) => {
              const v = values.get(`${c.type}:${c.index}`);
              if (!v) throw new BiopacError("format", { raw: reply.raw });
              return {
                ...v,
                ...c.label === void 0 ? {} : { label: c.label },
                ...c.unit === void 0 ? {} : { unit: c.unit }
              };
            })
          };
        }
      }
    ])
  );
  return pullDevice({
    id: "biopac:ndt-latest-values",
    transport: "http",
    routes,
    connect: async (input, signal) => {
      const client = await connect(input, signal);
      if (!client || typeof client.getMostRecentSampleValueArray !== "function" || typeof client.close !== "function" || typeof client.stats !== "function")
        throw new BiopacError("input");
      if (claimed.has(client)) throw new BiopacError("ownership");
      if (client.closed || client.stats().pending)
        throw new BiopacError("closed");
      claimed.add(client);
      return client;
    }
  });
}
function validateBiopacMapping(mapping) {
  if (!mapping || typeof mapping !== "object") throw new BiopacError("input");
  const selections = Object.entries(mapping).map(([metric, channels]) => {
    if (!metrics.includes(metric) || !Array.isArray(channels) || !channels.length || channels.length > 4096)
      throw new BiopacError("input");
    const seen = /* @__PURE__ */ new Set();
    return [
      metric,
      channels.map((c) => {
        encodeBiopacCall("getMostRecentSampleValue", [c]);
        for (const text of [c.label, c.unit])
          if (text !== void 0 && (typeof text !== "string" || !text.length || text.length > 256 || /[\x00-\x1f]/.test(text)))
            throw new BiopacError("input");
        const key2 = `${c.type}:${c.index}`;
        if (seen.has(key2)) throw new BiopacError("input");
        seen.add(key2);
        return Object.freeze({
          type: c.type,
          index: c.index,
          ...c.label === void 0 ? {} : { label: c.label },
          ...c.unit === void 0 ? {} : { unit: c.unit }
        });
      })
    ];
  });
  if (!selections.length) throw new BiopacError("input");
  return selections;
}

// src/integrations/biopac/binary.ts
var key = (c) => `${c.type}:${c.index}`;
function validateBiopacBinaryLayout(input) {
  if (!input || !Number.isFinite(input.sampleRateHz) || input.sampleRateHz <= 0 || input.sampleRateHz > 1e9 || !["base-frames", "connection-samples"].includes(input.indexBasis) || !Array.isArray(input.channels) || !input.channels.length || input.channels.length > 256)
    throw new BiopacError("input");
  const seen = /* @__PURE__ */ new Set();
  const channels = input.channels.map((c) => {
    if (!c || !c.channel || !["analog", "digital", "calc"].includes(c.channel.type) || !c.format || !["short", "float", "double"].includes(c.format.type) || !["little", "big"].includes(c.format.endian))
      throw new BiopacError("input");
    biopacInteger(c.channel.index, 0, 2147483647);
    biopacInteger(c.divider, 1, 2147483647);
    if (seen.has(key(c.channel))) throw new BiopacError("input");
    seen.add(key(c.channel));
    for (const s of [c.label, c.unit])
      if (s !== void 0 && (typeof s !== "string" || !s.length || s.length > 256 || /[\x00-\x1f]/.test(s)))
        throw new BiopacError("input");
    if (c.scaling && (!Number.isFinite(c.scaling.scale) || !Number.isFinite(c.scaling.offset) || c.format.type !== "short"))
      throw new BiopacError("input");
    return Object.freeze({
      channel: Object.freeze({ type: c.channel.type, index: c.channel.index }),
      format: Object.freeze({ type: c.format.type, endian: c.format.endian }),
      divider: c.divider,
      ...c.label === void 0 ? {} : { label: c.label },
      ...c.unit === void 0 ? {} : { unit: c.unit },
      ...c.scaling ? {
        scaling: Object.freeze({
          scale: c.scaling.scale,
          offset: c.scaling.offset
        })
      } : {}
    });
  });
  if (input.indexBasis === "connection-samples" && (channels.length !== 1 || channels[0].divider !== 1))
    throw new BiopacError("input");
  return Object.freeze({
    sampleRateHz: input.sampleRateHz,
    indexBasis: input.indexBasis,
    channels: Object.freeze(channels)
  });
}
var width = (c) => c.format.type === "short" ? 2 : c.format.type === "float" ? 4 : 8;
var arrayFor = (c, n) => c.format.type === "short" ? new Int16Array(n) : c.format.type === "float" ? new Float32Array(n) : new Float64Array(n);
var index = (n) => biopacInteger(n, 0, Number.MAX_SAFE_INTEGER - 2147483647);
function createBiopacTcpDecoder(input, options) {
  if (!options) throw new BiopacError("input");
  const layout = validateBiopacBinaryLayout(input), limit = biopacInteger(options.maxFramesPerSegment ?? 256, 1, 4096), maxFeed = biopacInteger(options.maxBytesPerFeed ?? 4194304, 1, 16777216);
  if (limit * layout.channels.length > 1048576)
    throw new BiopacError("capacity");
  let next = index(options.startIndex), pending = 0, closed = false, feeding = false, total = 0;
  let carry = new Uint8Array(layout.channels.reduce((a, c) => a + width(c), 0)), indices = new Float64Array(limit), values = layout.channels.map((c) => arrayFor(c, limit)), channelIndices = layout.channels.map(() => new Float64Array(limit)), counts = layout.channels.map(() => 0), ids = new Uint16Array(layout.channels.length);
  const widths = layout.channels.map(width);
  let activeCount = 0, size = 0;
  const active = (at) => {
    activeCount = 0;
    size = 0;
    for (let i = 0; i < layout.channels.length; i++)
      if (at % layout.channels[i].divider === 0) {
        ids[activeCount++] = i;
        size += widths[i];
      }
  };
  const following = (at) => {
    let n = Infinity;
    for (const c of layout.channels)
      n = Math.min(n, (Math.floor(at / c.divider) + 1) * c.divider);
    return index(n);
  };
  active(next);
  if (!activeCount)
    next = index(
      Math.min(
        ...layout.channels.map((c) => Math.ceil(next / c.divider) * c.divider)
      )
    );
  const close = () => {
    closed = true;
    pending = 0;
    carry = new Uint8Array();
    indices = new Float64Array();
    values = [];
    channelIndices = [];
    counts = [];
    ids = new Uint16Array();
  };
  const feed = (bytes, emit) => {
    if (closed) throw new BiopacError("closed");
    if (feeding) throw new BiopacError("busy");
    if (!(bytes instanceof Uint8Array) || !(bytes.buffer instanceof ArrayBuffer) || typeof emit !== "function")
      throw new BiopacError("input");
    if (bytes.length > maxFeed) throw new BiopacError("capacity");
    if (!bytes.length) return 0;
    feeding = true;
    let offset = 0, count = 0, rawLength = 0;
    let parts = [];
    const inputView = new DataView(
      bytes.buffer,
      bytes.byteOffset,
      bytes.byteLength
    );
    const flush = () => {
      if (!count) return true;
      const raw = new Uint8Array(rawLength);
      let p = 0;
      for (const b of parts) {
        raw.set(b, p);
        p += b.length;
      }
      const segment = {
        layout,
        frameIndices: indices.slice(0, count),
        channels: layout.channels.map((config, i) => ({
          config,
          sampleRateHz: layout.sampleRateHz / config.divider,
          indices: channelIndices[i].slice(0, counts[i]),
          values: values[i].slice(0, counts[i])
        })),
        raw,
        nextIndex: next
      };
      count = 0;
      rawLength = 0;
      parts = [];
      counts.fill(0);
      return emit(segment) !== false && !closed;
    };
    try {
      while (offset < bytes.length) {
        active(next);
        let frame, view = inputView, at = offset;
        if (pending || bytes.length - offset < size) {
          const take = Math.min(size - pending, bytes.length - offset);
          carry.set(bytes.subarray(offset, offset + take), pending);
          pending += take;
          offset += take;
          if (pending < size) break;
          frame = carry.slice(0, size);
          pending = 0;
          view = new DataView(frame.buffer);
          at = 0;
        } else {
          frame = bytes.subarray(offset, offset + size);
          offset += size;
        }
        indices[count++] = next;
        for (let a = 0; a < activeCount; a++) {
          const i = ids[a], c = layout.channels[i], n = counts[i]++, little = c.format.endian === "little";
          values[i][n] = c.format.type === "short" ? view.getInt16(at, little) : c.format.type === "float" ? view.getFloat32(at, little) : view.getFloat64(at, little);
          channelIndices[i][n] = next;
          at += widths[i];
        }
        parts.push(frame);
        rawLength += size;
        total++;
        next = following(next);
        if (count === limit && !flush()) return offset;
      }
      flush();
      return offset;
    } catch (e) {
      close();
      throw e;
    } finally {
      feeding = false;
    }
  };
  return Object.freeze({
    layout,
    feed,
    finish() {
      if (closed) throw new BiopacError("closed");
      const incomplete = pending > 0;
      close();
      if (incomplete) throw new BiopacError("format");
    },
    close,
    stats: () => Object.freeze({
      closed,
      pendingBytes: pending,
      nextIndex: next,
      frames: total,
      workspaceBytes: carry.byteLength + indices.byteLength + ids.byteLength + values.reduce((n, v) => n + v.byteLength, 0) + channelIndices.reduce((n, v) => n + v.byteLength, 0)
    })
  });
}
function decodeBiopacDatagram(bytes, input, options) {
  const packetBytes = biopacInteger(options.packetBytes, 8, 65507);
  if (!(bytes instanceof Uint8Array) || !(bytes.buffer instanceof ArrayBuffer))
    throw new BiopacError("input");
  if (bytes.length !== packetBytes) throw new BiopacError("format");
  const raw = new Uint8Array(bytes), view = new DataView(raw.buffer), startIndex = view.getUint32(0, false), dataBytes = view.getUint32(4, false);
  if (dataBytes > raw.length - 8) throw new BiopacError("format");
  const expected = options.expectedIndex === void 0 ? void 0 : index(options.expectedIndex), decoder = createBiopacTcpDecoder(input, {
    startIndex,
    maxFramesPerSegment: options.maxFramesPerSegment,
    maxBytesPerFeed: 65507
  }), segments = [];
  if (dataBytes && decoder.stats().nextIndex !== startIndex)
    throw new BiopacError("format");
  decoder.feed(raw.subarray(8, 8 + dataBytes), (s) => {
    segments.push(s);
  });
  const nextIndex = dataBytes ? decoder.stats().nextIndex : startIndex;
  decoder.finish();
  const continuity = {
    kind: expected === void 0 ? "first" : startIndex === expected ? "contiguous" : startIndex > expected ? "forward-gap" : "backward-duplicate-wrap-or-reset",
    observedIndex: startIndex,
    ...expected === void 0 ? {} : { expectedIndex: expected }
  };
  return {
    transport: "udp",
    raw,
    segments,
    continuity,
    udp: { startIndex, dataBytes, nextIndex }
  };
}

// src/integrations/biopac/stream-device.ts
var claimed2 = /* @__PURE__ */ new WeakSet();
function biopacStreamDevice(mapping, options) {
  const selections = validateBiopacMapping(mapping), connect = options?.connect;
  if (typeof connect !== "function") throw new BiopacError("input");
  const routes = Object.fromEntries(
    selections.map(([metric, channels]) => {
      const chosen = new Map(channels.map((c) => [`${c.type}:${c.index}`, c]));
      return [
        metric,
        {
          read: (c) => c.read(),
          select: (r) => {
            const segments = r.packet.segments.map((s) => ({
              indexBasis: s.layout.indexBasis,
              frameIndices: s.frameIndices,
              channels: s.channels.filter(
                (c) => chosen.has(
                  `${c.config.channel.type}:${c.config.channel.index}`
                )
              ).map((c) => {
                const selection = chosen.get(
                  `${c.config.channel.type}:${c.config.channel.index}`
                );
                return {
                  ...c,
                  config: {
                    ...c.config,
                    ...selection.label === void 0 ? {} : { label: selection.label },
                    ...selection.unit === void 0 ? {} : { unit: selection.unit }
                  }
                };
              })
            })).filter((s) => s.channels.some((c) => c.values.length));
            return segments.length ? {
              kind: "waveform",
              metric,
              source: r.source,
              streamId: r.streamId,
              transport: r.packet.transport,
              continuity: r.packet.continuity,
              segments
            } : void 0;
          }
        }
      ];
    })
  );
  return pullDevice({
    id: "biopac:ndt-waveform",
    transport: "biopac-ndt",
    routes,
    connect: async (input, signal) => {
      const c = await connect(input, signal);
      if (!c || typeof c.read !== "function" || typeof c.close !== "function" || typeof c.closed !== "boolean")
        throw new BiopacError("input");
      if (claimed2.has(c)) throw new BiopacError("ownership");
      if (c.closed) throw new BiopacError("closed");
      claimed2.add(c);
      return c;
    }
  });
}

// src/integrations/biopac/client.ts
function createBiopacClient(options) {
  let url;
  try {
    url = new URL(options.url);
  } catch {
    throw new BiopacError("input");
  }
  if (!["http:", "https:"].includes(url.protocol) || url.pathname !== "/RPC2" || url.search || url.hash || url.username || url.password || options.allowMutations !== void 0 && typeof options.allowMutations !== "boolean")
    throw new BiopacError("input");
  const endpoint = url.href, fetcher = options.fetch ?? globalThis.fetch, timeout = biopacInteger(options.timeoutMs ?? 5e3, 1, 3e5), closeTimeout = biopacInteger(options.closeTimeoutMs ?? 2e3, 1, 3e4), interval = biopacInteger(options.dataIntervalMs ?? 250, 0, 6e4), maxBytes = biopacInteger(options.maxBytes ?? 1048576, 128, 4194304), maxNodes = biopacInteger(options.maxNodes ?? 16384, 1, 65536), maxDepth = biopacInteger(options.maxDepth ?? 32, 4, 64);
  if (typeof fetcher !== "function") throw new BiopacError("input");
  let closed = false, busy = false, requests = 0, delivered = 0, faults = 0, lastData = -Infinity, life, inFlight, closing, cancelBody, lastFailure, stopPending;
  const close = () => {
    if (closing) return closing;
    closed = true;
    stopPending?.();
    life?.abort();
    void cancelBody?.().catch(() => {
    });
    const pending = inFlight;
    closing = new Promise((resolve) => {
      const timer = setTimeout(() => resolve({ forced: true }), closeTimeout);
      Promise.resolve(pending).catch(() => {
      }).then(() => {
        clearTimeout(timer);
        resolve({ forced: false });
      });
    });
    return closing;
  };
  const methods = {};
  for (const key2 of Object.keys(biopacMethods)) {
    const spec = biopacMethods[key2];
    if (spec.mutates && options.allowMutations !== true) continue;
    methods[key2] = async (...input) => {
      if (closed) throw new BiopacError("closed");
      if (busy) throw new BiopacError("busy");
      const n = spec.parameters.length;
      if (input.length < n || input.length > n + 1)
        throw new BiopacError("input");
      const request = input[n];
      if (request !== void 0 && (!request || typeof request !== "object" || request.signal !== void 0 && (typeof request.signal.aborted !== "boolean" || typeof request.signal.addEventListener !== "function" || typeof request.signal.removeEventListener !== "function")))
        throw new BiopacError("input");
      if (request?.signal?.aborted) throw new BiopacError("aborted");
      const body = encodeBiopacCall(key2, input.slice(0, n), { maxBytes });
      busy = true;
      life = new AbortController();
      const controller = life, until = performance.now() + timeout;
      let failure;
      let dispatched = false;
      stopPending = () => {
        failure ??= new BiopacError(
          "closed",
          spec.mutates && dispatched ? { outcome: "unknown" } : void 0
        );
        lastFailure = failure;
        controller.abort();
      };
      const abort = () => {
        failure ??= new BiopacError(
          "aborted",
          spec.mutates && dispatched ? { outcome: "unknown" } : void 0
        );
        lastFailure = failure;
        closed = true;
        controller.abort();
        void cancelBody?.().catch(() => {
        });
      }, timer = setTimeout(() => {
        failure ??= new BiopacError(
          "deadline",
          spec.mutates && dispatched ? { outcome: "unknown" } : void 0
        );
        lastFailure = failure;
        closed = true;
        controller.abort();
        void cancelBody?.().catch(() => {
        });
      }, timeout);
      request?.signal?.addEventListener("abort", abort, { once: true });
      const check = () => {
        if (performance.now() >= until) failure ??= new BiopacError("deadline");
        if (controller.signal.aborted || closed || failure)
          throw failure ?? new BiopacError("closed");
      };
      const operation = (async () => {
        let reader;
        try {
          check();
          const data = key2 === "getMostRecentSampleValue" || key2 === "getMostRecentSampleValueArray", wait = data ? lastData + interval - performance.now() : 0;
          if (wait > 0)
            await new Promise((resolve, reject) => {
              const done = () => {
                clearTimeout(t);
                controller.signal.removeEventListener("abort", stop);
                resolve();
              }, stop = () => {
                clearTimeout(t);
                controller.signal.removeEventListener("abort", stop);
                reject(failure ?? new BiopacError("closed"));
              }, t = setTimeout(done, wait);
              controller.signal.addEventListener("abort", stop, { once: true });
              if (controller.signal.aborted) stop();
            });
          check();
          if (data) lastData = performance.now();
          requests++;
          dispatched = true;
          const response = await fetcher(endpoint, {
            method: "POST",
            redirect: "error",
            credentials: "omit",
            cache: "no-store",
            headers: {
              "content-type": "text/xml;charset=UTF-8",
              accept: "text/xml"
            },
            body,
            signal: controller.signal
          });
          if (controller.signal.aborted || closed) {
            await response.body?.cancel().catch(() => {
            });
            check();
          }
          if (response.status !== 200) {
            await response.body?.cancel().catch(() => {
            });
            throw new BiopacError("http", { httpStatus: response.status });
          }
          const length = response.headers.get("content-length");
          if (length !== null && (!/^\d+$/.test(length) || Number(length) > maxBytes)) {
            await response.body?.cancel().catch(() => {
            });
            throw new BiopacError("capacity");
          }
          if (!response.body) throw new BiopacError("format");
          reader = response.body.getReader();
          cancelBody = () => reader.cancel();
          const decoder = new TextDecoder("utf-8", { fatal: true }), parts = [];
          let bytes = 0, chunks = 0;
          for (; ; ) {
            check();
            const chunk = await reader.read();
            check();
            if (chunk.done) break;
            if (!(chunk.value instanceof Uint8Array) || !(chunk.value.buffer instanceof ArrayBuffer))
              throw new BiopacError("format");
            bytes += chunk.value.length;
            if (bytes > maxBytes) throw new BiopacError("capacity");
            try {
              parts.push(
                decoder.decode(new Uint8Array(chunk.value), { stream: true })
              );
            } catch {
              throw new BiopacError("format");
            }
            if (++chunks % 128 === 0)
              await new Promise((r) => setTimeout(r, 0));
          }
          try {
            parts.push(decoder.decode());
          } catch {
            throw new BiopacError("format");
          }
          const xml = parts.join("");
          check();
          const raw = await decodeBiopacResponse(xml, "acq." + key2, {
            maxBytes,
            maxNodes,
            maxDepth,
            signal: controller.signal,
            deadline: until
          });
          check();
          const result = biopacResult(key2, raw);
          delivered++;
          return { data: result, raw };
        } catch (e) {
          const error = failure ?? (e instanceof BiopacError ? e : new BiopacError(
            controller.signal.aborted ? "closed" : "transport"
          ));
          lastFailure = spec.mutates && dispatched && [
            "aborted",
            "deadline",
            "transport",
            "closed",
            "http",
            "format",
            "capacity"
          ].includes(error.code) ? new BiopacError(error.code, {
            ...error.detail,
            outcome: "unknown"
          }) : error;
          if (error.code === "fault") faults++;
          else {
            failure = lastFailure;
            closed = true;
            controller.abort();
          }
          throw lastFailure;
        } finally {
          if (reader) {
            try {
              await reader.cancel();
            } catch {
            }
            try {
              reader.releaseLock();
            } catch {
            }
          }
          cancelBody = void 0;
        }
      })();
      inFlight = operation;
      const settled = () => {
        if (inFlight === operation) {
          inFlight = void 0;
          life = void 0;
          stopPending = void 0;
          busy = false;
        }
      };
      try {
        return await new Promise((resolve, reject) => {
          const stop = () => reject(failure ?? new BiopacError("closed"));
          controller.signal.addEventListener("abort", stop, { once: true });
          operation.then(
            (v) => {
              settled();
              controller.signal.removeEventListener("abort", stop);
              resolve(v);
            },
            (e) => {
              settled();
              controller.signal.removeEventListener("abort", stop);
              reject(e);
            }
          );
          if (controller.signal.aborted) stop();
        });
      } finally {
        clearTimeout(timer);
        request?.signal?.removeEventListener("abort", abort);
      }
    };
  }
  return Object.freeze({
    ...methods,
    get closed() {
      return closed;
    },
    get lastFailure() {
      return lastFailure;
    },
    close,
    stats: () => Object.freeze({ requests, delivered, faults, pending: busy })
  });
}
export {
  BiopacError,
  biopacMethods,
  biopacSnapshotDevice,
  biopacStreamDevice,
  createBiopacClient,
  createBiopacTcpDecoder,
  decodeBiopacDatagram,
  decodeBiopacResponse,
  encodeBiopacCall,
  validateBiopacBinaryLayout,
  validateBiopacMapping
};
