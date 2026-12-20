// src/files/xdf.ts
import { binaryFile, fileBytes, checkImportAbort, HealthImportError, importInteger, utf8 } from "./binary.js";
import { readXml, xmlRecords } from "./xml.js";
import { binaryFile as binaryFile2, HealthImportError as HealthImportError2 } from "./binary.js";
var Cursor = class {
  constructor(bytes, offset) {
    this.bytes = bytes;
    this.offset = offset;
    this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  }
  bytes;
  offset;
  view;
  pos = 0;
  need(n) {
    if (n < 0 || this.pos + n > this.bytes.length) throw new HealthImportError("truncated", this.offset + this.pos);
  }
  u8() {
    this.need(1);
    return this.bytes[this.pos++];
  }
  u32() {
    this.need(4);
    const n = this.view.getUint32(this.pos, true);
    this.pos += 4;
    return n;
  }
  f64() {
    this.need(8);
    const n = this.view.getFloat64(this.pos, true);
    this.pos += 8;
    return n;
  }
  length() {
    const width = this.u8();
    this.need(width);
    if (width === 1) return this.u8();
    if (width === 4) return this.u32();
    if (width !== 8) throw new HealthImportError("format", this.offset + this.pos - 1);
    const n = this.view.getBigUint64(this.pos, true);
    this.pos += 8;
    if (n > BigInt(Number.MAX_SAFE_INTEGER)) throw new HealthImportError("capacity", this.offset + this.pos - 8);
    return Number(n);
  }
  end() {
    if (this.pos !== this.bytes.length) throw new HealthImportError("format", this.offset + this.pos);
  }
};
async function metadata(xml) {
  let node;
  for await (const item of xmlRecords(readXml(xml, { maxBytes: 16 * 1024 ** 2, maxTokenChars: 1024 ** 2 }), (e) => e.depth === 0, { maxRecordChars: 16 * 1024 ** 2 })) {
    if (node) throw new HealthImportError("format");
    node = item.node;
  }
  if (!node || node.localName !== "info" || node.namespaceURI) throw new HealthImportError("format");
  return node;
}
function field(node, name, required = false) {
  const nodes = node.content.filter((v) => typeof v !== "string" && v.localName === name && !v.namespaceURI);
  if (nodes.length > 1 || required && nodes.length !== 1 || nodes.some((n) => n.content.some((v) => typeof v !== "string"))) throw new HealthImportError("format");
  return nodes[0]?.content.join("").trim();
}
var boundary = [67, 165, 70, 220, 203, 245, 65, 15, 179, 14, 213, 70, 115, 131, 203, 228];
var numericWidths = { int8: 1, int16: 2, int32: 4, int64: 8, float32: 4, double64: 8 };
async function* readXdf(input, options = {}) {
  checkImportAbort(options.signal);
  if (input instanceof Uint8Array && input.length > (options.maxFileBytes ?? 8 * 1024 ** 3)) throw new HealthImportError("capacity");
  const source = input instanceof Uint8Array || typeof Blob !== "undefined" && input instanceof Blob ? binaryFile(input) : input;
  const maxFile = importInteger(options.maxFileBytes ?? 8 * 1024 ** 3, 4, Number.MAX_SAFE_INTEGER), maxChunk = importInteger(options.maxChunkBytes ?? 16 * 1024 ** 2, 2, 64 * 1024 ** 2);
  const maxChunks = importInteger(options.maxChunks ?? 1e7, 1, 1e8), maxStreams = importInteger(options.maxStreams ?? 256, 1, 4096), maxChannels = importInteger(options.maxChannels ?? 512, 0, 4096);
  const maxSamples = importInteger(options.maxSamplesPerChunk ?? 1e6, 1, 8e6), maxValues = importInteger(options.maxValuesPerChunk ?? 1e6, 1, 8e6), maxString = importInteger(options.maxStringBytes ?? 1024 ** 2, 0, 16 * 1024 ** 2);
  if (!source || typeof source.read !== "function" || !Number.isSafeInteger(source.size) || source.size < 4 || source.size > maxFile) throw new HealthImportError("capacity");
  if (utf8(await fileBytes(source, 0, 4, options.signal)) !== "XDF:") throw new HealthImportError("format");
  const streams = /* @__PURE__ */ new Map(), closed = /* @__PURE__ */ new Set();
  let offset = 4, chunks = 0;
  while (offset < source.size) {
    if (++chunks > maxChunks) throw new HealthImportError("capacity", offset);
    const chunkOffset = offset, width = (await fileBytes(source, offset++, 1, options.signal))[0];
    if (![1, 4, 8].includes(width)) throw new HealthImportError("format", chunkOffset);
    const encoded = new Uint8Array(width + 1);
    encoded[0] = width;
    encoded.set(await fileBytes(source, offset, width, options.signal), 1);
    offset += width;
    const length = new Cursor(encoded, chunkOffset).length();
    if (length < 2) throw new HealthImportError("format", chunkOffset);
    if (length > maxChunk) throw new HealthImportError("capacity", chunkOffset);
    const bytes = await fileBytes(source, offset, length, options.signal), view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), tag = view.getUint16(0, true), raw = bytes.subarray(2);
    const c = new Cursor(raw, offset + 2);
    offset += length;
    if (chunks === 1 && tag !== 1 || chunks > 1 && tag === 1) throw new HealthImportError("format", chunkOffset);
    if (tag === 1) {
      const xml = utf8(raw, chunkOffset), node = await metadata(xml), v = field(node, "version", true);
      if (!/^1(?:\.\d+)?$/.test(v)) throw new HealthImportError("unsupported", chunkOffset);
      yield { kind: "file-header", version: Number(v), xml, node, offset: chunkOffset };
    } else if (tag === 2) {
      const streamId = c.u32();
      if (streams.has(streamId)) throw new HealthImportError("format", chunkOffset);
      if (streams.size >= maxStreams) throw new HealthImportError("capacity", chunkOffset);
      const xml = utf8(raw.subarray(c.pos), chunkOffset), node = await metadata(xml), count = field(node, "channel_count", true), rate = field(node, "nominal_srate", true), format = field(node, "channel_format", true);
      if (!/^\d+$/.test(count) || !/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(rate) || !format) throw new HealthImportError("format", chunkOffset);
      const channelCount = Number(count), nominalSampleRateHz = Number(rate);
      if (!Number.isSafeInteger(channelCount) || channelCount > maxChannels || !Number.isFinite(nominalSampleRateHz)) throw new HealthImportError("capacity", chunkOffset);
      const stream = Object.freeze({ streamId, channelCount, nominalSampleRateHz, format, name: field(node, "name"), type: field(node, "type"), node, xml });
      streams.set(streamId, stream);
      yield { kind: "stream-header", stream, offset: chunkOffset };
    } else if (tag === 3) {
      const streamId = c.u32(), stream = streams.get(streamId);
      if (!stream || closed.has(streamId)) throw new HealthImportError("format", chunkOffset);
      const { channelCount, format } = stream, sampleCount = c.length(), count = sampleCount * channelCount;
      if (sampleCount > maxSamples || count > maxValues || !Number.isSafeInteger(count)) throw new HealthImportError("capacity", chunkOffset);
      const constructors = { int8: Int8Array, int16: Int16Array, int32: Int32Array, int64: BigInt64Array, float32: Float32Array, double64: Float64Array };
      if (format !== "string" && !Object.hasOwn(constructors, format)) throw new HealthImportError("unsupported", chunkOffset);
      const values = format === "string" ? [] : new constructors[format](count);
      const timestamps = new Float64Array(sampleCount);
      timestamps.fill(NaN);
      const timestampPresent = new Uint8Array(sampleCount);
      for (let sample = 0; sample < sampleCount; sample++) {
        const timestampBytes = c.u8();
        if (timestampBytes === 8) {
          const t = c.f64();
          if (!Number.isFinite(t)) throw new HealthImportError("format", chunkOffset);
          timestamps[sample] = t;
          timestampPresent[sample] = 1;
        } else if (timestampBytes !== 0) throw new HealthImportError("format", chunkOffset);
        for (let channel = 0; channel < channelCount; channel++) {
          const index = sample * channelCount + channel;
          if (format === "string") {
            const length2 = c.length();
            if (length2 > maxString) throw new HealthImportError("capacity", chunkOffset);
            c.need(length2);
            values.push(utf8(raw.subarray(c.pos, c.pos + length2), chunkOffset));
            c.pos += length2;
          } else {
            const n = numericWidths[format];
            c.need(n);
            if (format === "int64") values[index] = c.view.getBigInt64(c.pos, true);
            else values[index] = format === "int8" ? c.view.getInt8(c.pos) : format === "int16" ? c.view.getInt16(c.pos, true) : format === "int32" ? c.view.getInt32(c.pos, true) : format === "float32" ? c.view.getFloat32(c.pos, true) : c.view.getFloat64(c.pos, true);
            c.pos += n;
          }
        }
      }
      c.end();
      yield { kind: "samples", streamId, sampleCount, channelCount, format, values, timestamps, timestampPresent, raw, offset: chunkOffset };
    } else if (tag === 4) {
      const streamId = c.u32();
      if (!streams.has(streamId) || closed.has(streamId)) throw new HealthImportError("format", chunkOffset);
      const collectionTimeSeconds = c.f64(), offsetSeconds = c.f64();
      c.end();
      if (!Number.isFinite(collectionTimeSeconds) || !Number.isFinite(offsetSeconds)) throw new HealthImportError("format", chunkOffset);
      yield { kind: "clock-offset", streamId, collectionTimeSeconds, offsetSeconds, raw, offset: chunkOffset };
    } else if (tag === 5) {
      if (raw.length !== 16 || boundary.some((b, i) => raw[i] !== b)) throw new HealthImportError("format", chunkOffset);
      yield { kind: "boundary", raw, offset: chunkOffset };
    } else if (tag === 6) {
      const streamId = c.u32();
      if (!streams.has(streamId) || closed.has(streamId)) throw new HealthImportError("format", chunkOffset);
      const xml = utf8(raw.subarray(c.pos), chunkOffset), node = await metadata(xml);
      closed.add(streamId);
      yield { kind: "stream-footer", streamId, xml, node, offset: chunkOffset };
    } else yield { kind: "unknown", tag, raw, offset: chunkOffset };
  }
  if (!chunks) throw new HealthImportError("truncated", offset);
  const unclosedStreamIds = [...streams.keys()].filter((id) => !closed.has(id));
  if (options.requireFooters && unclosedStreamIds.length) throw new HealthImportError("truncated", offset);
  yield { kind: "end", chunks, complete: unclosedStreamIds.length === 0, unclosedStreamIds, offset };
}
export {
  HealthImportError2 as HealthImportError,
  binaryFile2 as binaryFile,
  readXdf
};
