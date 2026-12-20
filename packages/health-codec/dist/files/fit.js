// src/files/fit.ts
var FitError = class extends Error {
  constructor(code, offset) {
    super(`FIT ${code} at byte ${offset}`);
    this.code = code;
    this.offset = offset;
    this.name = "FitError";
  }
  code;
  offset;
};
var widths = [1, 1, 1, 2, 2, 4, 4, 1, 4, 8, 1, 2, 4, 1, 8, 8, 8];
var baseIds = [0, 1, 2, 131, 132, 133, 134, 7, 136, 137, 10, 139, 140, 13, 142, 143, 144];
var crcTable = Uint16Array.from({ length: 256 }, (_, n) => {
  for (let bit = 0; bit < 8; bit++) n = n >>> 1 ^ (n & 1 ? 40961 : 0);
  return n;
});
function fitCrc(bytes) {
  let crc = 0;
  for (const byte of bytes) crc = crc >>> 8 ^ crcTable[(crc ^ byte) & 255];
  return crc;
}
function positive(value, fallback) {
  const n = value ?? fallback;
  if (!Number.isSafeInteger(n) || n < 1) throw new FitError("input", 0);
  return n;
}
function decode(raw, field, le, offset) {
  const type = field.baseType & 31, width = widths[type];
  if (baseIds[type] !== field.baseType || !width) return { ...field, raw, value: raw, encoding: "unknown" };
  if (raw.length % width) throw new FitError("definition", offset);
  if (type === 7) {
    const end = raw.indexOf(0), text = raw.subarray(0, end < 0 ? raw.length : end);
    try {
      return { ...field, raw, value: text.length ? new TextDecoder("utf-8", { fatal: true }).decode(text) : null, encoding: "typed" };
    } catch {
      return { ...field, raw, value: null, encoding: "invalid-utf8" };
    }
  }
  if (type === 13) return { ...field, raw, value: raw.every((b) => b === 255) ? null : raw, encoding: "typed" };
  const d = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
  const values = [];
  for (let i = 0; i < raw.length; i += width) {
    let value, invalid;
    switch (type) {
      case 1:
        value = d.getInt8(i);
        invalid = 127;
        break;
      case 3:
        value = d.getInt16(i, le);
        invalid = 32767;
        break;
      case 4:
      case 11:
        value = d.getUint16(i, le);
        invalid = type === 11 ? 0 : 65535;
        break;
      case 5:
        value = d.getInt32(i, le);
        invalid = 2147483647;
        break;
      case 6:
      case 12:
        value = d.getUint32(i, le);
        invalid = type === 12 ? 0 : 4294967295;
        break;
      case 8:
        value = d.getUint32(i, le) === 4294967295 ? NaN : d.getFloat32(i, le);
        invalid = NaN;
        break;
      case 9:
        value = d.getBigUint64(i, le) === 0xffffffffffffffffn ? NaN : d.getFloat64(i, le);
        invalid = NaN;
        break;
      case 14:
        value = d.getBigInt64(i, le);
        invalid = 0x7fffffffffffffffn;
        break;
      case 15:
      case 16:
        value = d.getBigUint64(i, le);
        invalid = type === 16 ? 0n : 0xffffffffffffffffn;
        break;
      default:
        value = d.getUint8(i);
        invalid = type === 10 ? 0 : 255;
    }
    const floatInvalid = type === 8 ? d.getUint32(i, le) === 4294967295 : type === 9 && d.getBigUint64(i, le) === 0xffffffffffffffffn;
    values.push(floatInvalid || value === invalid ? null : value);
  }
  return { ...field, raw, value: values.length === 1 ? values[0] : values, encoding: "typed" };
}
function readFit(input, options = {}) {
  const maxBytes = positive(options.maxBytes, 16 * 1024 * 1024);
  const maxRecords = positive(options.maxRecords, 25e4), maxFiles = positive(options.maxFiles, 32);
  const maxDeveloperFields = positive(options.maxDeveloperFields, 1024);
  const signal = options.signal;
  const aborted = (offset) => {
    if (signal?.aborted) throw new FitError("aborted", offset);
  };
  aborted(0);
  if (!(input instanceof Uint8Array) || typeof SharedArrayBuffer !== "undefined" && input.buffer instanceof SharedArrayBuffer || input.length === 0) throw new FitError("input", 0);
  if (input.length > maxBytes) throw new FitError("limit", 0);
  const bytes = new Uint8Array(input), view = new DataView(bytes.buffer);
  const envelopes = [];
  for (let start = 0; start < bytes.length; ) {
    aborted(start);
    if (envelopes.length >= maxFiles) throw new FitError("limit", start);
    if (start + 12 > bytes.length) throw new FitError("truncated", start);
    const size = bytes[start], major = bytes[start + 1] >>> 4;
    if (size !== 12 && size < 14 || major !== 1 && major !== 2 || bytes[start + 8] !== 46 || bytes[start + 9] !== 70 || bytes[start + 10] !== 73 || bytes[start + 11] !== 84) throw new FitError("header", start);
    const end = start + size + view.getUint32(start + 4, true);
    if (end + 2 > bytes.length) throw new FitError("truncated", start);
    let headerCrc = "absent";
    if (size >= 14) {
      const stored = view.getUint16(start + size - 2, true);
      if (stored !== 0 && fitCrc(bytes.subarray(start, start + size - 2)) !== stored) throw new FitError("crc", start);
      headerCrc = stored === 0 ? "omitted" : "valid";
    }
    if (fitCrc(bytes.subarray(start, end)) !== view.getUint16(end, true)) throw new FitError("crc", end);
    envelopes.push({ offset: start, end, headerSize: size, headerCrc });
    start = end + 2;
  }
  function* records() {
    let totalRecords = 0;
    for (let fileIndex = 0; fileIndex < envelopes.length; fileIndex++) {
      const envelope = envelopes[fileIndex], start = envelope.offset;
      const defs = /* @__PURE__ */ new Map();
      const descriptions = /* @__PURE__ */ new Map();
      let timestamp, p = start + envelope.headerSize, count = 0;
      const need = (n) => {
        if (p + n > envelope.end) throw new FitError("truncated", p);
      };
      yield {
        kind: "header",
        fileIndex,
        offset: start,
        headerSize: envelope.headerSize,
        protocolVersion: bytes[start + 1],
        profileVersion: view.getUint16(start + 2, true),
        dataSize: envelope.end - p,
        headerCrc: envelope.headerCrc,
        raw: bytes.slice(start, p)
      };
      while (p < envelope.end) {
        aborted(p);
        if (++totalRecords > maxRecords) throw new FitError("limit", p);
        count++;
        const offset = p, header = bytes[p++], compressed = !!(header & 128);
        const localMessage = compressed ? header >>> 5 & 3 : header & 15;
        if (!compressed && (header & 16 || !(header & 64) && header & 32)) throw new FitError("definition", offset);
        if (!compressed && header & 64) {
          need(5);
          const reserved = bytes[p++], architecture = bytes[p++], le = architecture === 0;
          if (reserved !== 0 || architecture > 1) throw new FitError("definition", offset);
          const globalMessage = view.getUint16(p, le);
          p += 2;
          const fields2 = [], developerFields2 = [];
          const n = bytes[p++];
          need(n * 3);
          const numbers = /* @__PURE__ */ new Set();
          for (let i = 0; i < n; i++) {
            const number = bytes[p++], size = bytes[p++], baseType = bytes[p++];
            if (number === 255 || size === 0 || numbers.has(number)) throw new FitError("definition", offset);
            const width = baseIds[baseType & 31] === baseType ? widths[baseType & 31] : void 0;
            if (width && size % width) throw new FitError("definition", offset);
            numbers.add(number);
            fields2.push(Object.freeze({ number, size, baseType }));
          }
          if (header & 32) {
            need(1);
            const nd = bytes[p++];
            need(nd * 3);
            const keys = /* @__PURE__ */ new Set();
            for (let i = 0; i < nd; i++) {
              const number = bytes[p++], size = bytes[p++], developerIndex = bytes[p++], key = `${developerIndex}:${number}`;
              if (number === 255 || developerIndex === 255 || size === 0 || keys.has(key)) throw new FitError("definition", offset);
              keys.add(key);
              developerFields2.push(Object.freeze({ number, size, developerIndex }));
            }
          }
          const def2 = Object.freeze({
            kind: "definition",
            fileIndex,
            offset,
            localMessage,
            globalMessage,
            littleEndian: le,
            fields: Object.freeze(fields2),
            developerFields: Object.freeze(developerFields2),
            raw: bytes.slice(offset, p)
          });
          defs.set(localMessage, def2);
          yield def2;
          continue;
        }
        const def = defs.get(localMessage);
        if (!def) throw new FitError("definition", offset);
        let source;
        if (compressed) {
          if (timestamp === void 0) throw new FitError("timestamp", offset);
          const low = header & 31, previousLow = timestamp % 32;
          timestamp = timestamp - previousLow + low + (low < previousLow ? 32 : 0);
          if (timestamp >= 4294967295) throw new FitError("timestamp", offset);
          source = "compressed";
        }
        const fields = [], developerFields = [];
        for (const field of def.fields) {
          if (compressed && field.number === 253) {
            if (field.size !== 4 || field.baseType !== 134) throw new FitError("timestamp", offset);
            continue;
          }
          need(field.size);
          const decoded = decode(bytes.slice(p, p + field.size), field, def.littleEndian, p);
          p += field.size;
          fields.push(decoded);
          if (!compressed && field.number === 253 && field.baseType === 134 && field.size === 4 && typeof decoded.value === "number") {
            timestamp = decoded.value;
            source = "field";
          }
        }
        for (const field of def.developerFields) {
          need(field.size);
          const raw = bytes.slice(p, p + field.size), description = descriptions.get(`${field.developerIndex}:${field.number}`);
          const baseType = description?.[2];
          const decoded = typeof baseType === "number" ? decode(raw, { number: field.number, size: field.size, baseType }, def.littleEndian, p) : void 0;
          const descriptionCopy = description ? Object.fromEntries(Object.entries(description).map(([k, v]) => [k, v instanceof Uint8Array ? new Uint8Array(v) : Array.isArray(v) ? [...v] : v])) : void 0;
          developerFields.push({ ...field, raw, ...decoded ? { decoded } : {}, ...descriptionCopy ? { description: descriptionCopy } : {} });
          p += field.size;
        }
        if (def.globalMessage === 207) {
          const index = fields.find((field) => field.number === 3)?.value;
          if (typeof index === "number") {
            for (const key of descriptions.keys()) if (key.startsWith(`${index}:`)) descriptions.delete(key);
          }
        }
        if (def.globalMessage === 206) {
          const data = /* @__PURE__ */ Object.create(null);
          for (const field of fields) data[field.number] = field.value instanceof Uint8Array ? new Uint8Array(field.value) : Array.isArray(field.value) ? Object.freeze([...field.value]) : field.value;
          const index = data[0], number = data[1];
          if (typeof index === "number" && typeof number === "number" && Number.isInteger(index) && Number.isInteger(number) && index >= 0 && index < 255 && number >= 0 && number < 255) {
            const key = `${index}:${number}`;
            if (!descriptions.has(key) && descriptions.size >= maxDeveloperFields) throw new FitError("limit", offset);
            descriptions.set(key, Object.freeze(data));
          }
        }
        yield {
          kind: "message",
          fileIndex,
          offset,
          localMessage,
          globalMessage: def.globalMessage,
          headerByte: header,
          fields,
          developerFields,
          ...source ? { timestamp, timestampSource: source } : {}
        };
      }
      aborted(p);
      yield { kind: "end", fileIndex, offset: p, crc: view.getUint16(p, true), records: count };
    }
  }
  return records();
}
export {
  FitError,
  fitCrc,
  readFit
};
