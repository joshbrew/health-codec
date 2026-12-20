// src/integrations/fhir/http.ts
var FhirError = class extends Error {
  constructor(code, status, outcome) {
    super(`Clinical API ${code}`);
    this.code = code;
    this.status = status;
    this.outcome = outcome;
    this.name = "FhirError";
  }
  code;
  status;
  outcome;
};
function boundedInteger(value, min, max) {
  if (!Number.isSafeInteger(value) || value < min || value > max)
    throw new FhirError("input");
  return value;
}
function cleanText(value, max = 4096) {
  if (typeof value !== "string" || !value.length || value.length > max || /[\x00-\x1f\x7f]/.test(value))
    throw new FhirError("input");
  return value;
}
function clinicalUrl(input, allowHttpLoopback = false) {
  cleanText(input, 16384);
  if (/\s/.test(input)) throw new FhirError("input");
  let url;
  try {
    url = new URL(input);
  } catch {
    throw new FhirError("input");
  }
  if (url.username || url.password || url.hash || url.protocol !== "https:" && !(allowHttpLoopback && url.protocol === "http:" && ["127.0.0.1", "[::1]"].includes(url.hostname)))
    throw new FhirError("origin");
  return url;
}
function clinicalAbortable(promise, signal) {
  return new Promise((resolve, reject) => {
    const abort = () => {
      signal.removeEventListener("abort", abort);
      reject(signal.reason);
    };
    if (signal.aborted) {
      void promise.catch(() => {
      });
      abort();
      return;
    }
    signal.addEventListener("abort", abort, { once: true });
    promise.then(
      (v) => {
        signal.removeEventListener("abort", abort);
        resolve(v);
      },
      (e) => {
        signal.removeEventListener("abort", abort);
        reject(e);
      }
    );
  });
}

// src/clinical/transfer.ts
function clinicalTransfer(options, Failure = FhirError) {
  const fetcher = options.fetch ?? globalThis.fetch, timeout = boundedInteger(options.timeoutMs ?? 15e3, 100, 12e4), maxActive = boundedInteger(options.maxConcurrentRequests ?? 4, 1, 32), life = new AbortController();
  let active = 0;
  if (typeof fetcher !== "function") throw new Failure("input");
  return Object.freeze({
    signal: life.signal,
    close() {
      life.abort(new Failure("closed"));
    },
    async open(url, init, request = {}, stream = false) {
      if (life.signal.aborted) throw new Failure("closed");
      if (!request || typeof request !== "object" || request.signal !== void 0 && !(request.signal instanceof AbortSignal))
        throw new Failure("input");
      if (active >= maxActive) throw new Failure("capacity");
      active++;
      const controller = new AbortController();
      let timer, reader, body, disposed = false;
      const cancel = () => {
        if (reader) void reader.cancel().catch(() => {
        });
        else if (body) void body.cancel().catch(() => {
        });
      }, abort = () => controller.abort(
        new Failure(
          request.signal?.reason instanceof FhirError && ["closed", "deadline"].includes(request.signal.reason.code) ? request.signal.reason.code : "aborted"
        )
      ), close = () => controller.abort(new Failure("closed")), deadline = () => controller.abort(new Failure("deadline"));
      const dispose = () => {
        if (disposed) return;
        disposed = true;
        active--;
        clearTimeout(timer);
        request.signal?.removeEventListener("abort", abort);
        life.signal.removeEventListener("abort", close);
        controller.signal.removeEventListener("abort", onAbort);
        cancel();
      };
      const onAbort = () => dispose();
      timer = setTimeout(deadline, timeout);
      controller.signal.addEventListener("abort", onAbort, { once: true });
      request.signal?.addEventListener("abort", abort, { once: true });
      life.signal.addEventListener("abort", close, { once: true });
      if (request.signal?.aborted) abort();
      const check = () => {
        if (controller.signal.aborted) throw controller.signal.reason;
        if (disposed) throw new Failure("closed");
      };
      try {
        check();
        const headers = new Headers({ accept: init.accept });
        if (init.prefer) headers.set("prefer", init.prefer);
        if (init.authorize) {
          const token = cleanText(
            await clinicalAbortable(
              Promise.resolve().then(() => init.authorize(controller.signal)),
              controller.signal
            ),
            32768
          );
          if (/\s/.test(token)) throw new Failure("protocol");
          headers.set("authorization", "Bearer " + token);
        }
        check();
        const response = await clinicalAbortable(
          Promise.resolve().then(async () => {
            const response2 = await fetcher(url.href, {
              method: init.method,
              headers,
              signal: controller.signal,
              redirect: "error",
              credentials: "omit",
              cache: "no-store",
              referrerPolicy: "no-referrer"
            });
            if (controller.signal.aborted) {
              void response2.body?.cancel().catch(() => {
              });
              throw controller.signal.reason;
            }
            return response2;
          }),
          controller.signal
        );
        body = response.body;
        if (response.status >= 300 && response.status < 400)
          throw new Failure("http", response.status);
        if (response.url && response.url !== url.href)
          throw new Failure("origin");
        if (stream) clearTimeout(timer);
        reader = body?.getReader();
        const read = async () => {
          check();
          if (!reader) return { done: true, value: void 0 };
          if (stream) timer = setTimeout(deadline, timeout);
          try {
            const value = await clinicalAbortable(
              reader.read(),
              controller.signal
            );
            check();
            return value;
          } catch (error) {
            if (controller.signal.aborted) throw controller.signal.reason;
            if (error instanceof FhirError) throw error;
            throw new Failure("protocol");
          } finally {
            if (stream) clearTimeout(timer);
          }
        };
        return {
          response,
          read,
          dispose,
          check
        };
      } catch (error) {
        dispose();
        if (controller.signal.aborted) throw controller.signal.reason;
        if (error instanceof FhirError) throw error;
        throw new Failure("protocol");
      }
    }
  });
}

// src/integrations/dicomweb/model.ts
var dicomValueRepresentations = [
  "AE",
  "AS",
  "AT",
  "CS",
  "DA",
  "DS",
  "DT",
  "FL",
  "FD",
  "IS",
  "LO",
  "LT",
  "OB",
  "OD",
  "OF",
  "OL",
  "OV",
  "OW",
  "PN",
  "SH",
  "SL",
  "SQ",
  "SS",
  "ST",
  "SV",
  "TM",
  "UC",
  "UI",
  "UL",
  "UN",
  "UR",
  "US",
  "UT",
  "UV"
];
var dicomTags = {
  SpecificCharacterSet: "00080005",
  SOPClassUID: "00080016",
  SOPInstanceUID: "00080018",
  StudyDate: "00080020",
  StudyTime: "00080030",
  AccessionNumber: "00080050",
  Modality: "00080060",
  ModalitiesInStudy: "00080061",
  StudyDescription: "00081030",
  SeriesDescription: "0008103E",
  PatientName: "00100010",
  PatientID: "00100020",
  StudyInstanceUID: "0020000D",
  SeriesInstanceUID: "0020000E",
  StudyID: "00200010",
  SeriesNumber: "00200011",
  InstanceNumber: "00200013",
  ImagePositionPatient: "00200032",
  ImageOrientationPatient: "00200037",
  SamplesPerPixel: "00280002",
  PhotometricInterpretation: "00280004",
  NumberOfFrames: "00280008",
  Rows: "00280010",
  Columns: "00280011",
  PixelSpacing: "00280030",
  BitsAllocated: "00280100",
  BitsStored: "00280101",
  HighBit: "00280102",
  PixelRepresentation: "00280103",
  WaveformSequence: "54000100",
  WaveformData: "54001010",
  PixelData: "7FE00010"
};
var vrNames = new Set(dicomValueRepresentations);
var binary = /* @__PURE__ */ new Set(["OB", "OD", "OF", "OL", "OV", "OW", "UN"]);
var bulk = /* @__PURE__ */ new Set([
  "DS",
  "FL",
  "FD",
  "IS",
  "LT",
  ...binary,
  "SL",
  "SS",
  "ST",
  "SV",
  "UC",
  "UL",
  "US",
  "UT",
  "UV"
]);
var numeric = /* @__PURE__ */ new Set(["FL", "FD", "SL", "SS", "UL", "US"]);
var numericText = /* @__PURE__ */ new Set(["DS", "IS", "SV", "UV"]);
function object(v) {
  return !!v && typeof v === "object" && !Array.isArray(v);
}
function parseDicomJson(text, options = {}) {
  const datasets = boundedInteger(options.maxDatasets ?? 1e4, 1, 1e5), nodes = boundedInteger(options.maxNodes ?? 1e5, 1, 1e6), depthMax = boundedInteger(options.maxDepth ?? 32, 1, 64);
  if (typeof text !== "string" || text.length > 67108864 || text.charCodeAt(0) === 65279)
    throw new FhirError("input");
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new FhirError("protocol");
  }
  if (!Array.isArray(parsed)) throw new FhirError("protocol");
  if (parsed.length > datasets) throw new FhirError("capacity");
  let n = 0;
  const visit = (v, depth) => {
    if (++n > nodes || depth > depthMax) throw new FhirError("capacity");
    if (Array.isArray(v)) {
      for (const item of v) visit(item, depth + 1);
    } else if (object(v))
      for (const key of Object.keys(v)) visit(v[key], depth + 1);
  };
  visit(parsed, 0);
  const dataset = (data) => {
    if (!object(data)) throw new FhirError("protocol");
    for (const [tag, a] of Object.entries(data)) {
      if (!/^[0-9A-F]{8}$/.test(tag) || !object(a) || typeof a.vr !== "string" || !vrNames.has(a.vr))
        throw new FhirError("protocol");
      const vr = a.vr;
      if (["Value", "BulkDataURI", "InlineBinary"].filter(
        (k) => Object.hasOwn(a, k)
      ).length > 1)
        throw new FhirError("protocol");
      if (Object.hasOwn(a, "BulkDataURI") && (!bulk.has(vr) || typeof a.BulkDataURI !== "string" || !a.BulkDataURI.length))
        throw new FhirError("protocol");
      if (Object.hasOwn(a, "InlineBinary") && (!binary.has(vr) || typeof a.InlineBinary !== "string" || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(
        a.InlineBinary
      )))
        throw new FhirError("protocol");
      if (Object.hasOwn(a, "Value")) {
        if (binary.has(vr) || !Array.isArray(a.Value))
          throw new FhirError("protocol");
        for (const value of a.Value) {
          if (value === null && vr !== "SQ") continue;
          if (vr === "SQ") dataset(value);
          else if (vr === "PN") {
            if (!object(value) || ["Alphabetic", "Ideographic", "Phonetic"].some(
              (k) => Object.hasOwn(value, k) && typeof value[k] !== "string"
            ))
              throw new FhirError("protocol");
          } else if (numeric.has(vr)) {
            if (typeof value !== "number" || !Number.isFinite(value))
              throw new FhirError("protocol");
          } else if (numericText.has(vr)) {
            if (typeof value !== "string" && (typeof value !== "number" || !Number.isFinite(value)))
              throw new FhirError("protocol");
          } else if (typeof value !== "string" || vr === "AT" && !/^[0-9A-F]{8}$/.test(value))
            throw new FhirError("protocol");
        }
      }
    }
  };
  for (const d of parsed) dataset(d);
  return parsed;
}
function dicomUid(value) {
  if (typeof value !== "string" || value.length > 64 || !/^(?:0|[1-9][0-9]*)(?:\.(?:0|[1-9][0-9]*))+$/.test(value))
    throw new FhirError("input");
  return value;
}
function dicomAttribute(data, tag, vr) {
  if (!/^[0-9A-F]{8}$/.test(tag) || !vrNames.has(vr))
    throw new FhirError("input");
  const a = data[tag];
  if (a && a.vr !== vr) throw new FhirError("protocol");
  return a;
}

// src/integrations/dicomweb/multipart.ts
function dicomMediaType(value) {
  if (typeof value !== "string" || value.length > 4096 || /[\x00-\x1f\x7f]/.test(value))
    throw new FhirError("protocol");
  const token = /^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/, parts = [];
  let start = 0, quote = false, escape = false;
  for (let i = 0; i < value.length; i++) {
    const c = value[i];
    if (escape) {
      escape = false;
      continue;
    }
    if (quote && c === "\\") {
      escape = true;
      continue;
    }
    if (c === '"') quote = !quote;
    else if (c === ";" && !quote) {
      parts.push(value.slice(start, i));
      start = i + 1;
    }
  }
  if (quote || escape) throw new FhirError("protocol");
  parts.push(value.slice(start));
  const type = parts.shift().trim().toLowerCase(), components = type.split("/");
  if (components.length !== 2 || components.some((c) => !token.test(c)))
    throw new FhirError("protocol");
  const parameters = /* @__PURE__ */ Object.create(null);
  if (parts.length > 32) throw new FhirError("capacity");
  for (const part of parts) {
    const eq = part.indexOf("="), key = part.slice(0, eq).trim().toLowerCase();
    let v = part.slice(eq + 1).trim();
    if (eq < 1 || !token.test(key) || Object.hasOwn(parameters, key))
      throw new FhirError("protocol");
    if (v.startsWith('"')) {
      if (!v.endsWith('"') || v.length < 2) throw new FhirError("protocol");
      const inside = v.slice(1, -1);
      if (/(?:^|[^\\])(?:\\\\)*"/.test(inside)) throw new FhirError("protocol");
      v = inside.replace(/\\(.)/g, "$1");
    } else if (!token.test(v)) throw new FhirError("protocol");
    parameters[key] = v;
  }
  return Object.freeze({ type, parameters: Object.freeze(parameters) });
}
function dicomMultipartLimits(options = {}) {
  return {
    maxPart: boundedInteger(options.maxPartBytes ?? 67108864, 1, 1073741824),
    maxTotal: boundedInteger(options.maxBytes ?? 268435456, 1, 1099511627776),
    maxParts: boundedInteger(options.maxParts ?? 1024, 1, 1e5),
    maxHeader: boundedInteger(options.maxHeaderBytes ?? 16384, 16, 65536),
    maxChunk: boundedInteger(options.maxChunkBytes ?? 1048576, 1, 16777216),
    envelope: boundedInteger(options.maxEnvelopeBytes ?? 1024, 0, 65536)
  };
}
function pattern(s) {
  const bytes = new TextEncoder().encode(s), failure = new Uint32Array(bytes.length);
  for (let i = 1, j = 0; i < bytes.length; i++) {
    while (j && bytes[i] !== bytes[j]) j = failure[j - 1];
    if (bytes[i] === bytes[j]) j++;
    failure[i] = j;
  }
  return { bytes, failure, matched: 0 };
}
function scan(p, byte) {
  while (p.matched && byte !== p.bytes[p.matched])
    p.matched = p.failure[p.matched - 1];
  if (byte === p.bytes[p.matched]) p.matched++;
  return p.matched === p.bytes.length;
}
async function* readDicomMultipart(source, contentType, options = {}) {
  const media = dicomMediaType(contentType), boundary = media.parameters.boundary;
  if (media.type !== "multipart/related" || !boundary || boundary.length > 70 || !/^[0-9A-Za-z'()+_,\-./:=? ]+$/.test(boundary) || boundary.endsWith(" "))
    throw new FhirError("protocol");
  const { maxPart, maxTotal, maxParts, maxHeader, maxChunk, envelope } = dicomMultipartLimits(options), next = pattern("\r\n--" + boundary + "\r\n"), last = pattern("\r\n--" + boundary + "--\r\n"), eofMarker = new TextEncoder().encode("\r\n--" + boundary + "--");
  if (!source || typeof source[Symbol.asyncIterator] !== "function")
    throw new FhirError("input");
  let state = "preamble", buffer = new Uint8Array(4096), length = 0, total = 0, index = 0, preambleBytes = 0, epilogue = 0, empty = 0, headers = Object.freeze({}), rawHeaderBytes = new Uint8Array();
  const append = (byte, limit) => {
    if (length >= limit) throw new FhirError("capacity");
    if (length === buffer.length) {
      const grown = new Uint8Array(
        Math.min(limit, Math.max(1, buffer.length * 2))
      );
      grown.set(buffer);
      buffer = grown;
    }
    buffer[length++] = byte;
  };
  const part = (size) => {
    if (size > maxPart) throw new FhirError("capacity");
    if (++index > maxParts) throw new FhirError("capacity");
    const body = new Uint8Array(buffer.subarray(0, size));
    length = 0;
    return Object.freeze({ index, body, headers, rawHeaderBytes });
  };
  const parseHeaders = () => {
    rawHeaderBytes = new Uint8Array(buffer.subarray(0, length));
    for (const b of rawHeaderBytes)
      if (b !== 9 && b !== 13 && b !== 10 && (b < 32 || b > 126))
        throw new FhirError("protocol");
    const text = new TextDecoder().decode(rawHeaderBytes).replace(/\r\n\r\n$/, "").replace(/^\r\n$/, ""), record = /* @__PURE__ */ Object.create(null), lines = text ? text.split("\r\n") : [];
    if (lines.length > 64) throw new FhirError("capacity");
    for (const line of lines) {
      const colon = line.indexOf(":"), key = line.slice(0, colon).toLowerCase();
      if (colon < 1 || !/^[!#$%&'*+.^_`|~0-9a-z-]+$/.test(key) || Object.hasOwn(record, key))
        throw new FhirError("protocol");
      const value = line.slice(colon + 1).trim();
      if (/[\r\n]/.test(value)) throw new FhirError("protocol");
      record[key] = value;
    }
    if (record["content-transfer-encoding"] && !["binary", "8bit"].includes(
      record["content-transfer-encoding"].toLowerCase()
    ))
      throw new FhirError("unsupported");
    headers = Object.freeze(record);
    length = 0;
    next.matched = last.matched = 0;
  };
  for await (const chunk of source) {
    if (!(chunk instanceof Uint8Array) || !(chunk.buffer instanceof ArrayBuffer))
      throw new FhirError("input");
    if (!chunk.length) {
      if (++empty > 1024) throw new FhirError("capacity");
      continue;
    }
    empty = 0;
    if (chunk.length > maxChunk || total + chunk.length > maxTotal)
      throw new FhirError("capacity");
    total += chunk.length;
    for (const byte of chunk) {
      if (state === "end") {
        if (++epilogue > envelope) throw new FhirError("capacity");
        continue;
      }
      if (state === "preamble") {
        append(byte, envelope + boundary.length + 8);
        if (length >= 2 && buffer[length - 2] === 13 && byte === 10) {
          const line = new TextDecoder().decode(buffer.subarray(0, length - 2));
          if (line === "--" + boundary) {
            length = 0;
            state = "headers";
          } else if (line === "--" + boundary + "--") {
            length = 0;
            state = "end";
          } else {
            preambleBytes += length;
            if (preambleBytes > envelope) throw new FhirError("capacity");
            length = 0;
          }
        }
        continue;
      }
      if (state === "headers") {
        append(byte, maxHeader);
        if (length === 2 && buffer[0] === 13 && byte === 10 || length >= 4 && buffer[length - 4] === 13 && buffer[length - 3] === 10 && buffer[length - 2] === 13 && byte === 10) {
          parseHeaders();
          state = "body";
        }
        continue;
      }
      append(byte, maxPart + last.bytes.length);
      const found = scan(next, byte) ? "next" : scan(last, byte) ? "last" : null;
      if (found) {
        const payload = part(
          length - (found === "next" ? next.bytes.length : last.bytes.length)
        );
        state = found === "next" ? "headers" : "end";
        yield payload;
      }
    }
  }
  if (state === "body" && length >= eofMarker.length && eofMarker.every((b, i) => buffer[length - eofMarker.length + i] === b)) {
    yield part(length - eofMarker.length);
    return;
  }
  if (state === "preamble" && new TextDecoder().decode(buffer.subarray(0, length)) === "--" + boundary + "--")
    return;
  if (state !== "end") throw new FhirError("protocol");
}

// src/integrations/dicomweb/client.ts
var DicomWebError = class extends FhirError {
  constructor(code, status, report) {
    super(code, status);
    this.report = report;
    this.name = "DicomWebError";
  }
  report;
};
var attributeName = (name) => {
  cleanText(name, 256);
  if (name.split(".").length > 16 || !/^(?:[0-9A-Fa-f]{8}|[A-Za-z][A-Za-z0-9]*)(?:\.(?:[0-9A-Fa-f]{8}|[A-Za-z][A-Za-z0-9]*))*$/.test(
    name
  ))
    throw new DicomWebError("input");
  return name;
};
function dicomSearchQuery(query = {}) {
  if (!query || typeof query !== "object" || Array.isArray(query))
    throw new DicomWebError("input");
  const out = new URLSearchParams();
  if (query.match !== void 0) {
    if (!query.match || typeof query.match !== "object" || Array.isArray(query.match) || Object.keys(query.match).length > 128)
      throw new DicomWebError("input");
    for (const [key, value] of Object.entries(query.match)) {
      if (value === void 0) continue;
      attributeName(key);
      if ([
        "limit",
        "offset",
        "includefield",
        "fuzzymatching",
        "emptyvaluematching",
        "multiplevaluematching",
        "accept",
        "accept-charset"
      ].includes(key.toLowerCase()))
        throw new DicomWebError("input");
      if (typeof value !== "string" || value.length > 4096 || /[\x00-\x1f\x7f]/.test(value))
        throw new DicomWebError("input");
      out.append(key, value);
    }
  }
  if (query.include !== void 0) {
    if (query.include === "all") out.set("includefield", "all");
    else {
      if (!Array.isArray(query.include) || !query.include.length || query.include.length > 256 || new Set(query.include).size !== query.include.length)
        throw new DicomWebError("input");
      for (const key of query.include)
        out.append("includefield", attributeName(key));
    }
  }
  out.set("limit", String(boundedInteger(query.limit ?? 100, 1, 1e4)));
  if (query.offset !== void 0)
    out.set("offset", String(boundedInteger(query.offset, 0, 2147483647)));
  for (const [source, target] of [
    ["fuzzyMatching", "fuzzymatching"],
    ["emptyValueMatching", "emptyvaluematching"],
    ["multipleValueMatching", "multiplevaluematching"]
  ]) {
    const value = query[source];
    if (value !== void 0) {
      if (typeof value !== "boolean") throw new DicomWebError("input");
      out.set(target, String(value));
    }
  }
  if (out.toString().length > 16384) throw new DicomWebError("capacity");
  return out;
}
function approvedUrl(input, loopback, prefix = false) {
  const url = clinicalUrl(input, loopback);
  if (input.split("?")[0].includes("\\") || /%(?:2f|5c)/i.test(url.pathname))
    throw new DicomWebError("origin");
  if (prefix) {
    if (url.search) throw new DicomWebError("input");
    if (!url.pathname.endsWith("/")) url.pathname += "/";
  }
  return url;
}
var contains = (url, bases) => bases.some(
  (base) => base.origin === url.origin && url.pathname.startsWith(base.pathname)
);
function createDicomWebClient(input) {
  const options = { ...input }, base = approvedUrl(options.baseUrl, options.allowHttpLoopback, true), transfer = clinicalTransfer(options, DicomWebError), jsonMax = boundedInteger(
    options.maxResponseBytes ?? 1048576,
    1024,
    67108864
  ), issued = /* @__PURE__ */ new WeakMap();
  if (options.getAccessToken !== void 0 && typeof options.getAccessToken !== "function")
    throw new DicomWebError("input");
  parseDicomJson("[]", options);
  const prefixes = (values) => {
    if (values !== void 0 && (!Array.isArray(values) || values.length > 32))
      throw new DicomWebError("input");
    return (values ?? []).map(
      (v) => approvedUrl(v, options.allowHttpLoopback, true)
    );
  }, bulkBases = [base, ...prefixes(options.allowedBulkDataBases)], bearerBases = [base, ...prefixes(options.allowedBearerBulkDataBases)];
  const series = (p) => "studies/" + dicomUid(p.studyUid) + "/series/" + dicomUid(p.seriesUid), instance = (p) => series(p) + "/instances/" + dicomUid(p.instanceUid), study = (uid) => "studies/" + dicomUid(uid);
  async function* chunks(session, max, maxChunk = 1048576) {
    const declared = session.response.headers.get("content-length");
    if (declared !== null && (!/^\d+$/.test(declared) || Number(declared) > max))
      throw new DicomWebError("capacity");
    let size = 0, empty = 0;
    while (true) {
      const r = await session.read();
      if (r.done) return;
      if (!(r.value instanceof Uint8Array) || !(r.value.buffer instanceof ArrayBuffer) || r.value.length > maxChunk || size + r.value.length > max)
        throw new DicomWebError("capacity");
      if (!r.value.length) {
        if (++empty > 1024) throw new DicomWebError("capacity");
        continue;
      }
      empty = 0;
      size += r.value.length;
      yield r.value;
    }
  }
  async function bytes(session, max, maxChunk = 1048576) {
    const parts = [];
    let size = 0;
    for await (const c of chunks(session, max, maxChunk)) {
      parts.push(c);
      size += c.length;
    }
    const out = new Uint8Array(size);
    let offset = 0;
    for (const p of parts) {
      out.set(p, offset);
      offset += p.length;
    }
    return out;
  }
  async function statusError(session) {
    const raw = await bytes(session, 16384), contentType = session.response.headers.get("content-type");
    let text = null;
    try {
      text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
        raw
      );
    } catch {
    }
    throw new DicomWebError(
      "http",
      session.response.status,
      Object.freeze({ contentType, bytes: raw, text })
    );
  }
  function references(data, source) {
    const out = [];
    const walk = (dataset, path) => {
      for (const [tag, a] of Object.entries(dataset)) {
        if (!a) continue;
        const here = [...path, tag];
        if (typeof a.BulkDataURI === "string") {
          const ref = Object.freeze({
            uri: a.BulkDataURI,
            vr: a.vr,
            path: Object.freeze(here)
          });
          issued.set(ref, { uri: a.BulkDataURI, source });
          out.push(ref);
        }
        if (a.vr === "SQ" && a.Value)
          for (let i = 0; i < a.Value.length; i++)
            walk(a.Value[i], here.concat(i));
      }
    };
    data.forEach((d, i) => walk(d, [i]));
    return Object.freeze(out);
  }
  async function json(path, query, request = {}, expected) {
    const url = new URL(path, base);
    if (query) url.search = query.toString();
    const session = await transfer.open(
      url,
      {
        method: "GET",
        accept: "application/dicom+json",
        authorize: options.getAccessToken
      },
      request
    );
    try {
      const status = session.response.status, responseHeaders = Object.freeze(
        Object.fromEntries(session.response.headers.entries())
      );
      if (![200, 204, 206].includes(status)) return await statusError(session);
      if (status === 204) {
        if (expected) throw new DicomWebError("protocol");
        const empty = Object.freeze([]);
        return Object.freeze({
          data: empty,
          raw: empty,
          rawText: "",
          status: 204,
          responseHeaders,
          warning: session.response.headers.get("warning"),
          bulkData: Object.freeze([])
        });
      }
      const media = dicomMediaType(
        session.response.headers.get("content-type") ?? ""
      );
      if (media.type !== "application/dicom+json" || media.parameters.charset && media.parameters.charset.toLowerCase() !== "utf-8")
        throw new DicomWebError("protocol");
      const raw = await bytes(session, jsonMax, jsonMax);
      let text;
      try {
        text = new TextDecoder("utf-8", {
          fatal: true,
          ignoreBOM: true
        }).decode(raw);
      } catch {
        throw new DicomWebError("protocol");
      }
      const data = parseDicomJson(text, options);
      if (expected)
        for (const row of data)
          for (const [key, tag] of [
            ["studyUid", dicomTags.StudyInstanceUID],
            ["seriesUid", dicomTags.SeriesInstanceUID],
            ["instanceUid", dicomTags.SOPInstanceUID]
          ]) {
            if (expected[key] !== void 0) {
              const a = dicomAttribute(row, tag, "UI");
              if (!a?.Value || a.Value.length !== 1 || a.Value[0] !== expected[key])
                throw new DicomWebError("protocol");
            }
          }
      return Object.freeze({
        data,
        raw: data,
        rawText: text,
        status,
        responseHeaders,
        warning: session.response.headers.get("warning"),
        bulkData: references(data, url)
      });
    } finally {
      session.dispose();
    }
  }
  function mediaRequest(media, syntax) {
    const m = dicomMediaType(media);
    if (Object.keys(m.parameters).length || !/^(?:application\/octet-stream|application\/dicom|image\/[a-z0-9.+-]+|video\/[a-z0-9.+-]+)$/.test(
      m.type
    ))
      throw new DicomWebError("input");
    if (syntax !== void 0 && syntax !== "*") dicomUid(syntax);
    return {
      type: m.type,
      accept: 'multipart/related; type="' + m.type + '"' + (syntax === void 0 ? "" : "; transfer-syntax=" + syntax) + ", " + m.type + (syntax === void 0 ? "" : "; transfer-syntax=" + syntax)
    };
  }
  async function* retrieve(url, media, request = {}, bearer = true) {
    const requested = mediaRequest(media, request.transferSyntax), {
      maxTotal: max,
      maxPart: partMax,
      maxChunk: chunkMax
    } = dicomMultipartLimits(request), session = await transfer.open(
      url,
      {
        method: "GET",
        accept: requested.accept,
        authorize: bearer ? options.getAccessToken : void 0
      },
      request,
      true
    );
    try {
      if (![200, 206].includes(session.response.status))
        return await statusError(session);
      const outer = dicomMediaType(
        session.response.headers.get("content-type") ?? ""
      ), related = outer.type === "multipart/related" ? dicomMediaType(outer.parameters.type ?? "") : null, status = session.response.status, warning = session.response.headers.get("warning"), responseHeaders = Object.freeze(
        Object.fromEntries(session.response.headers.entries())
      );
      if ((related ?? outer).type !== requested.type)
        throw new DicomWebError("protocol");
      const outerSyntax = outer.parameters["transfer-syntax"];
      const relatedSyntax = related?.parameters["transfer-syntax"];
      const declaredSyntaxes = (partSyntax) => {
        const declared = [partSyntax, relatedSyntax, outerSyntax].filter(
          (value) => value !== void 0
        );
        if (declared.some((value) => value !== declared[0]))
          throw new DicomWebError("protocol");
        const syntax = declared[0] ?? null;
        if (syntax !== null) {
          try {
            dicomUid(syntax);
          } catch {
            throw new DicomWebError("protocol");
          }
          if (request.transferSyntax !== void 0 && request.transferSyntax !== "*" && syntax !== request.transferSyntax)
            throw new DicomWebError("protocol");
        }
        return syntax;
      };
      const responseSyntax = declaredSyntaxes();
      const project = (part) => {
        session.check();
        const contentType = part.headers["content-type"];
        if (!contentType) throw new DicomWebError("protocol");
        const m = dicomMediaType(contentType);
        if (m.type !== requested.type) throw new DicomWebError("protocol");
        const declared = part.headers["content-length"];
        if (part.rawHeaderBytes.length && declared !== void 0 && (!/^\d+$/.test(declared) || Number(declared) !== part.body.length))
          throw new DicomWebError("protocol");
        const partSyntax = m.parameters["transfer-syntax"];
        const syntax = partSyntax === void 0 || partSyntax === responseSyntax ? responseSyntax : declaredSyntaxes(partSyntax);
        return Object.freeze({
          ...part,
          responseStatus: status,
          warning,
          contentType,
          transferSyntax: syntax,
          contentLocation: part.headers["content-location"] ?? null,
          responseContentType: session.response.headers.get("content-type"),
          responseHeaders
        });
      };
      if (related) {
        let count = 0;
        for await (const part of readDicomMultipart(
          chunks(session, max, chunkMax),
          session.response.headers.get("content-type"),
          request
        )) {
          count++;
          yield project(part);
        }
        if (!count) throw new DicomWebError("protocol");
      } else {
        const body = await bytes(session, Math.min(max, partMax), chunkMax), headers = Object.freeze(
          Object.fromEntries(session.response.headers.entries())
        );
        yield project(
          Object.freeze({
            index: 1,
            body,
            headers,
            rawHeaderBytes: new Uint8Array()
          })
        );
      }
    } finally {
      session.dispose();
    }
  }
  return Object.freeze({
    search: Object.freeze({
      studies: (query = {}, request = {}) => json("studies", dicomSearchQuery(query), request),
      series: (scope = {}, query = {}, request = {}) => json(
        scope.studyUid === void 0 ? "series" : study(scope.studyUid) + "/series",
        dicomSearchQuery(query),
        request
      ),
      instances: (scope = {}, query = {}, request = {}) => {
        if (scope.seriesUid !== void 0 && scope.studyUid === void 0)
          throw new DicomWebError("input");
        return json(
          scope.studyUid === void 0 ? "instances" : scope.seriesUid === void 0 ? study(scope.studyUid) + "/instances" : series(scope) + "/instances",
          dicomSearchQuery(query),
          request
        );
      }
    }),
    metadata: Object.freeze({
      study: (uid, request = {}) => json(study(uid) + "/metadata", void 0, request, { studyUid: uid }),
      series: (path, request = {}) => json(series(path) + "/metadata", void 0, request, { ...path }),
      instance: (path, request = {}) => json(instance(path) + "/metadata", void 0, request, { ...path })
    }),
    retrieve: Object.freeze({
      study: (uid, request = {}) => retrieve(new URL(study(uid), base), "application/dicom", request),
      series: (path, request = {}) => retrieve(new URL(series(path), base), "application/dicom", request),
      instance: (path, request = {}) => retrieve(new URL(instance(path), base), "application/dicom", request),
      frames: (path, frames, request = {}) => {
        if (!Array.isArray(frames) || !frames.length || frames.length > 4096 || frames.some(
          (n, i) => !Number.isSafeInteger(n) || n < 1 || n > 2147483647 || i > 0 && n <= frames[i - 1]
        ))
          throw new DicomWebError("input");
        const url = new URL(
          instance(path) + "/frames/" + frames.join(","),
          base
        );
        if (url.href.length > 16384) throw new DicomWebError("capacity");
        return retrieve(
          url,
          request.mediaType ?? "application/octet-stream",
          request
        );
      },
      bulkData: (ref, request) => {
        const info = ref && issued.get(ref);
        if (!info) throw new DicomWebError("state");
        if (!request || !["bearer", "none"].includes(request.authorization))
          throw new DicomWebError("input");
        let resolved;
        try {
          cleanText(info.uri, 16384);
          if (/\s/.test(info.uri)) throw new DicomWebError("input");
          if (info.uri.split("?")[0].includes("\\"))
            throw new DicomWebError("origin");
          resolved = new URL(info.uri, info.source).href;
        } catch (error) {
          if (error instanceof FhirError) throw error;
          throw new DicomWebError("input");
        }
        const url = approvedUrl(resolved, options.allowHttpLoopback);
        if (!contains(url, bulkBases) || request.authorization === "bearer" && (!contains(url, bearerBases) || !options.getAccessToken))
          throw new DicomWebError("origin");
        return retrieve(
          url,
          request.mediaType ?? "application/octet-stream",
          request,
          request.authorization === "bearer"
        );
      }
    }),
    close() {
      transfer.close();
    }
  });
}
export {
  DicomWebError,
  createDicomWebClient,
  dicomAttribute,
  dicomMediaType,
  dicomSearchQuery,
  dicomTags,
  dicomUid,
  dicomValueRepresentations,
  parseDicomJson,
  readDicomMultipart
};
