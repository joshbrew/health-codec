// src/integrations/ismrmrd/xml-types.ts
var IsmrmrdXmlError = class extends Error {
  constructor(code) {
    super(`ISMRMRD XML ${code}`);
    this.code = code;
    this.name = "IsmrmrdXmlError";
  }
  code;
};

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

// src/integrations/ismrmrd/xml-schema.ts
var ismrmrdXmlSchema = {
  "ismrmrdHeader": {
    "mode": "sequence",
    "fields": [
      {
        "name": "version",
        "min": 0,
        "max": 1,
        "type": "xs:long"
      },
      {
        "name": "subjectInformation",
        "min": 0,
        "max": 1,
        "type": "subjectInformationType"
      },
      {
        "name": "studyInformation",
        "min": 0,
        "max": 1,
        "type": "studyInformationType"
      },
      {
        "name": "measurementInformation",
        "min": 0,
        "max": 1,
        "type": "measurementInformationType"
      },
      {
        "name": "acquisitionSystemInformation",
        "min": 0,
        "max": 1,
        "type": "acquisitionSystemInformationType"
      },
      {
        "name": "experimentalConditions",
        "min": 1,
        "max": 1,
        "type": "experimentalConditionsType"
      },
      {
        "name": "encoding",
        "min": 1,
        "max": null,
        "type": "encodingType"
      },
      {
        "name": "sequenceParameters",
        "min": 0,
        "max": 1,
        "type": "sequenceParametersType"
      },
      {
        "name": "userParameters",
        "min": 0,
        "max": 1,
        "type": "userParametersType"
      },
      {
        "name": "waveformInformation",
        "min": 0,
        "max": 32,
        "type": "waveformInformationType"
      }
    ]
  },
  "subjectInformationType": {
    "mode": "all",
    "fields": [
      {
        "name": "patientName",
        "min": 0,
        "max": 1,
        "type": "xs:string"
      },
      {
        "name": "patientWeight_kg",
        "min": 0,
        "max": 1,
        "type": "xs:float"
      },
      {
        "name": "patientHeight_m",
        "min": 0,
        "max": 1,
        "type": "xs:float"
      },
      {
        "name": "patientID",
        "min": 0,
        "max": 1,
        "type": "xs:string"
      },
      {
        "name": "patientBirthdate",
        "min": 0,
        "max": 1,
        "type": "xs:date"
      },
      {
        "name": "patientGender",
        "min": 0,
        "max": 1,
        "simple": {
          "base": "xs:string",
          "pattern": "[MFO]"
        }
      }
    ]
  },
  "studyInformationType": {
    "mode": "all",
    "fields": [
      {
        "name": "studyDate",
        "min": 0,
        "max": 1,
        "type": "xs:date"
      },
      {
        "name": "studyTime",
        "min": 0,
        "max": 1,
        "type": "xs:time"
      },
      {
        "name": "studyID",
        "min": 0,
        "max": 1,
        "type": "xs:string"
      },
      {
        "name": "accessionNumber",
        "min": 0,
        "max": 1,
        "type": "xs:long"
      },
      {
        "name": "referringPhysicianName",
        "min": 0,
        "max": 1,
        "type": "xs:string"
      },
      {
        "name": "studyDescription",
        "min": 0,
        "max": 1,
        "type": "xs:string"
      },
      {
        "name": "studyInstanceUID",
        "min": 0,
        "max": 1,
        "type": "xs:string"
      },
      {
        "name": "bodyPartExamined",
        "min": 0,
        "max": 1,
        "type": "xs:string"
      }
    ]
  },
  "patientPositionType": {
    "base": "xs:string",
    "enum": [
      "HFP",
      "HFS",
      "HFDR",
      "HFDL",
      "FFP",
      "FFS",
      "FFDR",
      "FFDL"
    ]
  },
  "measurementInformationType": {
    "mode": "sequence",
    "fields": [
      {
        "name": "measurementID",
        "min": 0,
        "max": 1,
        "type": "xs:string"
      },
      {
        "name": "seriesDate",
        "min": 0,
        "max": 1,
        "type": "xs:date"
      },
      {
        "name": "seriesTime",
        "min": 0,
        "max": 1,
        "type": "xs:time"
      },
      {
        "name": "patientPosition",
        "min": 1,
        "max": 1,
        "type": "patientPositionType"
      },
      {
        "name": "relativeTablePosition",
        "min": 0,
        "max": 1,
        "type": "threeDimensionalFloat"
      },
      {
        "name": "initialSeriesNumber",
        "min": 0,
        "max": 1,
        "type": "xs:long"
      },
      {
        "name": "protocolName",
        "min": 0,
        "max": 1,
        "type": "xs:string"
      },
      {
        "name": "sequenceName",
        "min": 0,
        "max": 1,
        "type": "xs:string"
      },
      {
        "name": "seriesDescription",
        "min": 0,
        "max": 1,
        "type": "xs:string"
      },
      {
        "name": "measurementDependency",
        "min": 0,
        "max": null,
        "type": "measurementDependencyType"
      },
      {
        "name": "seriesInstanceUIDRoot",
        "min": 0,
        "max": 1,
        "type": "xs:string"
      },
      {
        "name": "frameOfReferenceUID",
        "min": 0,
        "max": 1,
        "type": "xs:string"
      },
      {
        "name": "referencedImageSequence",
        "min": 0,
        "max": 1,
        "type": "referencedImageSequenceType"
      }
    ]
  },
  "measurementDependencyType": {
    "mode": "sequence",
    "fields": [
      {
        "name": "dependencyType",
        "min": 1,
        "max": 1,
        "type": "xs:string"
      },
      {
        "name": "measurementID",
        "min": 1,
        "max": 1,
        "type": "xs:string"
      }
    ]
  },
  "coilLabelType": {
    "mode": "sequence",
    "fields": [
      {
        "name": "coilNumber",
        "min": 1,
        "max": 1,
        "type": "xs:unsignedShort"
      },
      {
        "name": "coilName",
        "min": 1,
        "max": 1,
        "type": "xs:string"
      }
    ]
  },
  "acquisitionSystemInformationType": {
    "mode": "sequence",
    "fields": [
      {
        "name": "systemVendor",
        "min": 0,
        "max": 1,
        "type": "xs:string"
      },
      {
        "name": "systemModel",
        "min": 0,
        "max": 1,
        "type": "xs:string"
      },
      {
        "name": "systemFieldStrength_T",
        "min": 0,
        "max": 1,
        "type": "xs:float"
      },
      {
        "name": "relativeReceiverNoiseBandwidth",
        "min": 0,
        "max": 1,
        "type": "xs:float"
      },
      {
        "name": "receiverChannels",
        "min": 0,
        "max": 1,
        "type": "xs:unsignedShort"
      },
      {
        "name": "coilLabel",
        "min": 0,
        "max": null,
        "type": "coilLabelType"
      },
      {
        "name": "institutionName",
        "min": 0,
        "max": 1,
        "type": "xs:string"
      },
      {
        "name": "stationName",
        "min": 0,
        "max": 1,
        "type": "xs:string"
      },
      {
        "name": "deviceID",
        "min": 0,
        "max": 1,
        "type": "xs:string"
      },
      {
        "name": "deviceSerialNumber",
        "min": 0,
        "max": 1,
        "type": "xs:string"
      }
    ]
  },
  "experimentalConditionsType": {
    "mode": "all",
    "fields": [
      {
        "name": "H1resonanceFrequency_Hz",
        "min": 1,
        "max": 1,
        "type": "xs:long"
      }
    ]
  },
  "encodingType": {
    "mode": "all",
    "fields": [
      {
        "name": "encodedSpace",
        "min": 1,
        "max": 1,
        "type": "encodingSpaceType"
      },
      {
        "name": "reconSpace",
        "min": 1,
        "max": 1,
        "type": "encodingSpaceType"
      },
      {
        "name": "encodingLimits",
        "min": 1,
        "max": 1,
        "type": "encodingLimitsType"
      },
      {
        "name": "trajectory",
        "min": 1,
        "max": 1,
        "type": "trajectoryType"
      },
      {
        "name": "trajectoryDescription",
        "min": 0,
        "max": 1,
        "type": "trajectoryDescriptionType"
      },
      {
        "name": "parallelImaging",
        "min": 0,
        "max": 1,
        "type": "parallelImagingType"
      },
      {
        "name": "echoTrainLength",
        "min": 0,
        "max": 1,
        "type": "xs:long"
      }
    ]
  },
  "encodingSpaceType": {
    "mode": "all",
    "fields": [
      {
        "name": "matrixSize",
        "min": 1,
        "max": 1,
        "type": "matrixSizeType"
      },
      {
        "name": "fieldOfView_mm",
        "min": 1,
        "max": 1,
        "type": "fieldOfView_mm"
      }
    ]
  },
  "matrixSizeType": {
    "mode": "sequence",
    "fields": [
      {
        "name": "x",
        "min": 1,
        "max": 1,
        "default": "1",
        "type": "xs:unsignedShort"
      },
      {
        "name": "y",
        "min": 1,
        "max": 1,
        "default": "1",
        "type": "xs:unsignedShort"
      },
      {
        "name": "z",
        "min": 1,
        "max": 1,
        "default": "1",
        "type": "xs:unsignedShort"
      }
    ]
  },
  "fieldOfView_mm": {
    "mode": "sequence",
    "fields": [
      {
        "name": "x",
        "min": 1,
        "max": 1,
        "type": "xs:float"
      },
      {
        "name": "y",
        "min": 1,
        "max": 1,
        "type": "xs:float"
      },
      {
        "name": "z",
        "min": 1,
        "max": 1,
        "type": "xs:float"
      }
    ]
  },
  "threeDimensionalFloat": {
    "mode": "sequence",
    "fields": [
      {
        "name": "x",
        "min": 1,
        "max": 1,
        "type": "xs:float"
      },
      {
        "name": "y",
        "min": 1,
        "max": 1,
        "type": "xs:float"
      },
      {
        "name": "z",
        "min": 1,
        "max": 1,
        "type": "xs:float"
      }
    ]
  },
  "limitType": {
    "mode": "all",
    "fields": [
      {
        "name": "minimum",
        "min": 1,
        "max": 1,
        "default": "0",
        "type": "xs:unsignedShort"
      },
      {
        "name": "maximum",
        "min": 1,
        "max": 1,
        "default": "0",
        "type": "xs:unsignedShort"
      },
      {
        "name": "center",
        "min": 1,
        "max": 1,
        "default": "0",
        "type": "xs:unsignedShort"
      }
    ]
  },
  "encodingLimitsType": {
    "mode": "all",
    "fields": [
      {
        "name": "kspace_encoding_step_0",
        "min": 0,
        "max": 1,
        "type": "limitType"
      },
      {
        "name": "kspace_encoding_step_1",
        "min": 0,
        "max": 1,
        "type": "limitType"
      },
      {
        "name": "kspace_encoding_step_2",
        "min": 0,
        "max": 1,
        "type": "limitType"
      },
      {
        "name": "average",
        "min": 0,
        "max": 1,
        "type": "limitType"
      },
      {
        "name": "slice",
        "min": 0,
        "max": 1,
        "type": "limitType"
      },
      {
        "name": "contrast",
        "min": 0,
        "max": 1,
        "type": "limitType"
      },
      {
        "name": "phase",
        "min": 0,
        "max": 1,
        "type": "limitType"
      },
      {
        "name": "repetition",
        "min": 0,
        "max": 1,
        "type": "limitType"
      },
      {
        "name": "set",
        "min": 0,
        "max": 1,
        "type": "limitType"
      },
      {
        "name": "segment",
        "min": 0,
        "max": 1,
        "type": "limitType"
      },
      {
        "name": "user_0",
        "min": 0,
        "max": 1,
        "type": "limitType"
      },
      {
        "name": "user_1",
        "min": 0,
        "max": 1,
        "type": "limitType"
      },
      {
        "name": "user_2",
        "min": 0,
        "max": 1,
        "type": "limitType"
      },
      {
        "name": "user_3",
        "min": 0,
        "max": 1,
        "type": "limitType"
      },
      {
        "name": "user_4",
        "min": 0,
        "max": 1,
        "type": "limitType"
      },
      {
        "name": "user_5",
        "min": 0,
        "max": 1,
        "type": "limitType"
      },
      {
        "name": "user_6",
        "min": 0,
        "max": 1,
        "type": "limitType"
      },
      {
        "name": "user_7",
        "min": 0,
        "max": 1,
        "type": "limitType"
      }
    ]
  },
  "trajectoryType": {
    "base": "xs:string",
    "enum": [
      "cartesian",
      "epi",
      "radial",
      "goldenangle",
      "spiral",
      "other"
    ]
  },
  "trajectoryDescriptionType": {
    "mode": "sequence",
    "fields": [
      {
        "name": "identifier",
        "min": 1,
        "max": 1,
        "type": "xs:string"
      },
      {
        "name": "userParameterLong",
        "min": 0,
        "max": null,
        "type": "userParameterLongType"
      },
      {
        "name": "userParameterDouble",
        "min": 0,
        "max": null,
        "type": "userParameterDoubleType"
      },
      {
        "name": "userParameterString",
        "min": 0,
        "max": null,
        "type": "userParameterStringType"
      },
      {
        "name": "comment",
        "min": 0,
        "max": 1,
        "type": "xs:string"
      }
    ]
  },
  "sequenceParametersType": {
    "mode": "sequence",
    "fields": [
      {
        "name": "TR",
        "min": 0,
        "max": null,
        "type": "xs:float"
      },
      {
        "name": "TE",
        "min": 0,
        "max": null,
        "type": "xs:float"
      },
      {
        "name": "TI",
        "min": 0,
        "max": null,
        "type": "xs:float"
      },
      {
        "name": "flipAngle_deg",
        "min": 0,
        "max": null,
        "type": "xs:float"
      },
      {
        "name": "sequence_type",
        "min": 0,
        "max": 1,
        "type": "xs:string"
      },
      {
        "name": "echo_spacing",
        "min": 0,
        "max": null,
        "type": "xs:float"
      },
      {
        "name": "diffusionDimension",
        "min": 0,
        "max": 1,
        "type": "diffusionDimensionType"
      },
      {
        "name": "diffusion",
        "min": 0,
        "max": null,
        "type": "diffusionType"
      },
      {
        "name": "diffusionScheme",
        "min": 0,
        "max": 1,
        "type": "xs:string"
      }
    ]
  },
  "diffusionType": {
    "mode": "sequence",
    "fields": [
      {
        "name": "gradientDirection",
        "min": 1,
        "max": 1,
        "type": "gradientDirectionType"
      },
      {
        "name": "bvalue",
        "min": 1,
        "max": 1,
        "type": "xs:float"
      }
    ]
  },
  "diffusionDimensionType": {
    "base": "xs:string",
    "enum": [
      "average",
      "contrast",
      "phase",
      "repetition",
      "set",
      "segment",
      "user_0",
      "user_1",
      "user_2",
      "user_3",
      "user_4",
      "user_5",
      "user_6",
      "user_7"
    ]
  },
  "gradientDirectionType": {
    "mode": "all",
    "fields": [
      {
        "name": "rl",
        "min": 1,
        "max": 1,
        "type": "xs:float"
      },
      {
        "name": "ap",
        "min": 1,
        "max": 1,
        "type": "xs:float"
      },
      {
        "name": "fh",
        "min": 1,
        "max": 1,
        "type": "xs:float"
      }
    ]
  },
  "userParameterLongType": {
    "mode": "all",
    "fields": [
      {
        "name": "name",
        "min": 1,
        "max": 1,
        "type": "xs:string"
      },
      {
        "name": "value",
        "min": 1,
        "max": 1,
        "type": "xs:long"
      }
    ]
  },
  "userParameterDoubleType": {
    "mode": "all",
    "fields": [
      {
        "name": "name",
        "min": 1,
        "max": 1,
        "type": "xs:string"
      },
      {
        "name": "value",
        "min": 1,
        "max": 1,
        "type": "xs:double"
      }
    ]
  },
  "userParameterStringType": {
    "mode": "all",
    "fields": [
      {
        "name": "name",
        "min": 1,
        "max": 1,
        "type": "xs:string"
      },
      {
        "name": "value",
        "min": 1,
        "max": 1,
        "type": "xs:string"
      }
    ]
  },
  "userParameterBase64Type": {
    "mode": "all",
    "fields": [
      {
        "name": "name",
        "min": 1,
        "max": 1,
        "type": "xs:string"
      },
      {
        "name": "value",
        "min": 1,
        "max": 1,
        "type": "xs:base64Binary"
      }
    ]
  },
  "referencedImageSequenceType": {
    "mode": "sequence",
    "fields": [
      {
        "name": "referencedSOPInstanceUID",
        "min": 0,
        "max": null,
        "type": "xs:string"
      }
    ]
  },
  "userParametersType": {
    "mode": "sequence",
    "fields": [
      {
        "name": "userParameterLong",
        "min": 0,
        "max": null,
        "type": "userParameterLongType"
      },
      {
        "name": "userParameterDouble",
        "min": 0,
        "max": null,
        "type": "userParameterDoubleType"
      },
      {
        "name": "userParameterString",
        "min": 0,
        "max": null,
        "type": "userParameterStringType"
      },
      {
        "name": "userParameterBase64",
        "min": 0,
        "max": null,
        "type": "userParameterBase64Type"
      }
    ]
  },
  "multibandType": {
    "mode": "sequence",
    "fields": [
      {
        "name": "spacing",
        "min": 1,
        "max": null,
        "type": "multibandSpacingType"
      },
      {
        "name": "deltaKz",
        "min": 1,
        "max": 1,
        "type": "xs:float"
      },
      {
        "name": "multiband_factor",
        "min": 1,
        "max": 1,
        "type": "xs:unsignedInt"
      },
      {
        "name": "calibration",
        "min": 1,
        "max": 1,
        "type": "multibandCalibrationType"
      },
      {
        "name": "calibration_encoding",
        "min": 1,
        "max": 1,
        "type": "xs:unsignedLong"
      }
    ]
  },
  "multibandSpacingType": {
    "mode": "sequence",
    "fields": [
      {
        "name": "dZ",
        "min": 1,
        "max": null,
        "type": "xs:float"
      }
    ]
  },
  "multibandCalibrationType": {
    "base": "xs:string",
    "enum": [
      "separable2D",
      "full3D",
      "other"
    ]
  },
  "accelerationFactorType": {
    "mode": "all",
    "fields": [
      {
        "name": "kspace_encoding_step_1",
        "min": 1,
        "max": 1,
        "type": "xs:unsignedShort"
      },
      {
        "name": "kspace_encoding_step_2",
        "min": 1,
        "max": 1,
        "type": "xs:unsignedShort"
      }
    ]
  },
  "calibrationModeType": {
    "base": "xs:string",
    "enum": [
      "embedded",
      "interleaved",
      "separate",
      "external",
      "other"
    ]
  },
  "interleavingDimensionType": {
    "base": "xs:string",
    "enum": [
      "phase",
      "repetition",
      "contrast",
      "average",
      "other"
    ]
  },
  "parallelImagingType": {
    "mode": "sequence",
    "fields": [
      {
        "name": "accelerationFactor",
        "min": 1,
        "max": 1,
        "type": "accelerationFactorType"
      },
      {
        "name": "calibrationMode",
        "min": 0,
        "max": 1,
        "type": "calibrationModeType"
      },
      {
        "name": "interleavingDimension",
        "min": 0,
        "max": 1,
        "type": "interleavingDimensionType"
      },
      {
        "name": "multiband",
        "min": 0,
        "max": 1,
        "type": "multibandType"
      }
    ]
  },
  "waveformInformationType": {
    "mode": "sequence",
    "fields": [
      {
        "name": "waveformName",
        "min": 1,
        "max": 1,
        "type": "xs:string"
      },
      {
        "name": "waveformType",
        "min": 1,
        "max": 1,
        "simple": {
          "base": "xs:string",
          "enum": [
            "ecg",
            "pulse",
            "respiratory",
            "trigger",
            "gradientwaveform",
            "other"
          ]
        }
      },
      {
        "name": "userParameters",
        "min": 1,
        "max": 1,
        "type": "userParametersType"
      }
    ]
  }
};

// src/integrations/ismrmrd/xml.ts
var ismrmrdXmlNamespace = "http://www.ismrm.org/ISMRMRD";
var fail = (code) => {
  throw new IsmrmrdXmlError(code);
};
var integerOption = (n, max) => Number.isSafeInteger(n) && n > 0 && n <= max ? n : fail("input");
var schema = ismrmrdXmlSchema;
var integerRanges = {
  "xs:long": [-(1n << 63n), (1n << 63n) - 1n],
  "xs:unsignedLong": [0n, (1n << 64n) - 1n],
  "xs:unsignedInt": [0n, 4294967295n],
  "xs:unsignedShort": [0n, 65535n]
};
var elements = (node) => node.content.filter((n) => typeof n !== "string");
var leaf = (node) => {
  if (elements(node).length) fail("schema");
  return node.content.join("");
};
var noMixed = (node) => {
  if (node.content.some(
    (n) => typeof n === "string" && !/^[\x20\t\r\n]*$/.test(n)
  ))
    fail("schema");
};
var collapse = (s) => s.replace(/[\x20\t\r\n]+/g, " ").replace(/^ | $/g, "");
function calendar(s, timeOnly) {
  const m = (timeOnly ? /^(\d{2}):(\d{2}):(\d{2})(\.\d+)?(Z|[+-]\d{2}:\d{2})?$/ : /^(-?)(\d{4,})-(\d{2})-(\d{2})(Z|[+-]\d{2}:\d{2})?$/).exec(s);
  if (!m) return false;
  const zone = m[5];
  if (zone && zone !== "Z") {
    const h = Number(zone.slice(1, 3)), min = Number(zone.slice(4));
    if (h > 14 || min > 59 || h === 14 && min !== 0) return false;
  }
  if (timeOnly) {
    const h = Number(m[1]), min = Number(m[2]), sec = Number(m[3]);
    return min < 60 && sec < 60 && (h < 24 || h === 24 && min === 0 && sec === 0 && !/[1-9]/.test(m[4] ?? ""));
  }
  if (m[2].length > 4 && m[2][0] === "0") return false;
  if (!/[1-9]/.test(m[2])) return false;
  const year = Number(m[2].slice(-4));
  const month = Number(m[3]), day = Number(m[4]);
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return month >= 1 && month <= 12 && day >= 1 && day <= days[month - 1];
}
function scalar(type, original) {
  if (type === "xs:string") return original;
  const s = collapse(original);
  if (type === "xs:date" || type === "xs:time") {
    if (!calendar(s, type === "xs:time")) fail("value");
    return s;
  }
  if (type === "xs:base64Binary") {
    const b = s.replace(/ /g, "");
    const padding = b.endsWith("==") ? 2 : b.endsWith("=") ? 1 : 0;
    if (b.length % 4 || /[^A-Za-z0-9+/]/.test(b.slice(0, b.length - padding)))
      fail("value");
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    if (b.endsWith("==") && alphabet.indexOf(b.at(-3)) % 16 || b.endsWith("=") && !b.endsWith("==") && alphabet.indexOf(b.at(-2)) % 4)
      fail("value");
    return original;
  }
  if (type === "xs:float" || type === "xs:double") {
    if (s === "INF") return Infinity;
    if (s === "-INF") return -Infinity;
    if (s === "NaN") return NaN;
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(s))
      fail("value");
    return type === "xs:float" ? Math.fround(Number(s)) : Number(s);
  }
  if (!/^[+-]?\d+$/.test(s)) fail("value");
  const digits = s.replace(/^[+-]/, "").replace(/^0+/, "") || "0";
  if (digits.length > 20) fail("value");
  const n = BigInt((s[0] === "-" ? "-" : "") + digits);
  const range = integerRanges[type];
  if (!range || n < range[0] || n > range[1]) fail("value");
  return type === "xs:long" || type === "xs:unsignedLong" ? n : Number(n);
}
function simple(desc, value) {
  if (desc.enum && !desc.enum.includes(value) || desc.pattern && !new RegExp(desc.pattern).test(value))
    fail("value");
  return scalar(desc.base, value);
}
function project(node, type, path, extensions, preserve) {
  const desc = typeof type === "string" ? schema[type] : type;
  if (typeof type === "string" && type.startsWith("xs:"))
    return scalar(type, leaf(node));
  if (!desc) return fail("schema");
  if ("base" in desc) return simple(desc, leaf(node));
  noMixed(node);
  const result = /* @__PURE__ */ Object.create(null), counts = /* @__PURE__ */ new Map();
  let previous = -1;
  for (const child of elements(node)) {
    const i = child.namespaceURI === ismrmrdXmlNamespace ? desc.fields.findIndex((f2) => f2.name === child.localName) : -1;
    if (i < 0) {
      if (!preserve) fail("schema");
      extensions.push({ path: [...path, child.name], node: child });
      continue;
    }
    if (desc.mode === "sequence" && i < previous) fail("schema");
    previous = i;
    const f = desc.fields[i], count = (counts.get(f.name) ?? 0) + 1;
    if (f.max !== null && count > f.max) fail("schema");
    counts.set(f.name, count);
    let value;
    if (f.default !== void 0 && !elements(child).length && leaf(child) === "")
      value = scalar(f.type, f.default);
    else
      value = project(
        child,
        f.type ?? f.simple,
        [...path, child.name],
        extensions,
        preserve
      );
    if (f.max === null || f.max > 1) {
      const repeated = result[f.name] ??= [];
      repeated.push(value);
    } else result[f.name] = value;
  }
  for (const f of desc.fields) {
    if ((counts.get(f.name) ?? 0) < f.min) fail("schema");
    if (f.max === null || f.max > 1) result[f.name] ??= [];
  }
  return result;
}
async function document(input, options) {
  if (options.signal?.aborted) fail("aborted");
  const maxBytes = integerOption(options.maxBytes ?? 1048576, 16777216), maxNodes = integerOption(options.maxNodes ?? 1e4, 1e5), maxDepth = integerOption(options.maxDepth ?? 32, 64);
  if (options.unknownElements !== void 0 && !["reject", "preserve"].includes(options.unknownElements) || options.stripFinalNuls !== void 0 && typeof options.stripFinalNuls !== "boolean")
    fail("input");
  let raw;
  if (typeof input === "string") {
    try {
      if (utf8Length(input) > maxBytes) fail("bounds");
    } catch (e) {
      if (e instanceof IsmrmrdXmlError) throw e;
      return fail("xml");
    }
    raw = new TextEncoder().encode(input);
  } else {
    if (!(input instanceof Uint8Array) || typeof SharedArrayBuffer !== "undefined" && input.buffer instanceof SharedArrayBuffer)
      fail("input");
    if (input.length > maxBytes) fail("bounds");
    raw = new Uint8Array(input);
  }
  let rawXml;
  try {
    rawXml = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
      raw
    );
  } catch {
    return fail("xml");
  }
  let parseLength = raw.length;
  if (options.stripFinalNuls)
    while (parseLength && raw[parseLength - 1] === 0) parseLength--;
  async function* chunks() {
    for (let i = 0; i < parseLength; i += 32768)
      yield raw.subarray(i, Math.min(i + 32768, parseLength));
  }
  let tree;
  try {
    const events = readXmlStream(chunks(), {
      maxBytes,
      maxDepth,
      maxTokenChars: Math.max(64, maxBytes),
      maxAttributes: 256,
      maxEvents: maxNodes * 8 + 256,
      signal: options.signal
    });
    for await (const record of xmlRecords(events, (e) => e.depth === 0, {
      maxRecordChars: maxBytes,
      maxRecordNodes: maxNodes
    })) {
      if (tree) fail("xml");
      tree = record.node;
    }
  } catch (e) {
    if (e instanceof IsmrmrdXmlError) throw e;
    if (e instanceof HealthImportError)
      fail(
        e.code === "aborted" ? "aborted" : e.code === "capacity" ? "bounds" : "xml"
      );
    return fail("xml");
  }
  if (!tree) return fail("xml");
  const checkAttributes = (node) => {
    if (node.attributes.some(
      (a) => a.namespaceURI === "http://www.w3.org/2001/XMLSchema-instance" && ["type", "nil"].includes(a.localName)
    ))
      fail("schema");
    for (const child of elements(node)) checkAttributes(child);
  };
  checkAttributes(tree);
  return { raw, rawXml, tree };
}
async function parseIsmrmrdExperimentXml(input, options = {}) {
  const d = await document(input, options), extensions = [];
  if (d.tree.localName !== "ismrmrdHeader" || d.tree.namespaceURI !== ismrmrdXmlNamespace)
    fail("schema");
  const data = project(
    d.tree,
    "ismrmrdHeader",
    [d.tree.name],
    extensions,
    options.unknownElements === "preserve"
  );
  return { ...d, data, extensions, profile: "ismrmrd-xsd-98dfbbf" };
}
function ismrmrdExperimentEncoding(header, encodingSpaceRef) {
  if (!Number.isSafeInteger(encodingSpaceRef) || encodingSpaceRef < 0 || encodingSpaceRef >= header.data.encoding.length)
    return fail("bounds");
  return header.data.encoding[encodingSpaceRef];
}
async function parseIsmrmrdImageMeta(input, options = {}) {
  const d = await document(input, options), extensions = [];
  if (d.tree.localName !== "ismrmrdMeta" || d.tree.namespaceURI !== "")
    fail("schema");
  noMixed(d.tree);
  const data = [];
  const unknown = (node, path) => {
    if (options.unknownElements !== "preserve") fail("schema");
    extensions.push({ path, node });
  };
  for (const meta of elements(d.tree)) {
    if (meta.localName !== "meta" || meta.namespaceURI !== "") {
      unknown(meta, [d.tree.name, meta.name]);
      continue;
    }
    noMixed(meta);
    let name, values = [];
    for (const child of elements(meta)) {
      if (child.namespaceURI !== "" || !["name", "value"].includes(child.localName)) {
        unknown(child, [d.tree.name, meta.name, child.name]);
        continue;
      }
      if (child.localName === "name") {
        if (name !== void 0 || values.length) fail("schema");
        name = leaf(child);
      } else {
        if (name === void 0) fail("schema");
        values.push(leaf(child));
      }
    }
    if (name === void 0 || !values.length) return fail("schema");
    data.push({ name, values });
  }
  return { ...d, data, extensions, profile: "ismrmrd-meta" };
}
function ismrmrdMetaValues(meta, name) {
  return meta.data.filter((e) => e.name === name).flatMap((e) => e.values);
}
function ismrmrdMetaAttribute(meta, name) {
  const values = ismrmrdMetaValues(meta, name);
  if (!values.length) return void 0;
  if ([
    "DataRole",
    "SeriesDescription",
    "SeriesDescriptionAdditional",
    "ImageComments",
    "ImageType"
  ].includes(name))
    return values;
  if (name === "LUTFileName") {
    if (values.length !== 1) fail("value");
    return values[0];
  }
  if (["ImageRowDir", "ImageColumnDir", "ImageSliceDir"].includes(name)) {
    if (values.length !== 3) fail("value");
    return values.map((v) => scalar("xs:double", v));
  }
  if (name === "ROI" || name.startsWith("ROI_")) {
    if (values.length < 6 || (values.length - 6) % 2) fail("value");
    return values.map((v) => scalar("xs:double", v));
  }
  if (![
    "WindowCenter",
    "WindowWidth",
    "RescaleIntercept",
    "RescaleSlope",
    "EchoTime",
    "InversionTime"
  ].includes(name))
    fail("input");
  if (values.length !== 1) fail("value");
  return scalar(
    name === "WindowCenter" || name === "WindowWidth" ? "xs:long" : "xs:double",
    values[0]
  );
}
export {
  IsmrmrdXmlError,
  ismrmrdExperimentEncoding,
  ismrmrdMetaAttribute,
  ismrmrdMetaValues,
  ismrmrdXmlNamespace,
  parseIsmrmrdExperimentXml,
  parseIsmrmrdImageMeta
};
