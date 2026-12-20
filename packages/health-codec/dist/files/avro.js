// src/files/avro.ts
import { binaryFile, fileBytes, HealthImportError, importInteger, checkImportAbort, utf8 } from "./binary.js";
function limits(o) {
  return { file: importInteger(o.maxFileBytes ?? 1024 ** 3, 1, Number.MAX_SAFE_INTEGER), header: importInteger(o.maxHeaderBytes ?? 1024 ** 2, 32, 16 * 1024 ** 2), block: importInteger(o.maxBlockBytes ?? 16 * 1024 ** 2, 1, 128 * 1024 ** 2), decoded: importInteger(o.maxDecodedBlockBytes ?? 64 * 1024 ** 2, 1, 256 * 1024 ** 2), records: importInteger(o.maxRecords ?? 1e5, 1, 1e7), blockRecords: importInteger(o.maxBlockRecords ?? 1024, 1, 65536), values: importInteger(o.maxValues ?? 2e6, 1, 16e6), depth: importInteger(o.maxDepth ?? 64, 1, 128) };
}
var bad = () => {
  throw new HealthImportError("format");
};
var count = (n, max) => {
  if (n < 0n) bad();
  if (n > BigInt(max)) throw new HealthImportError("capacity");
  return Number(n);
};
var Cursor = class {
  constructor(bytes, maxValues, maxDepth, signal) {
    this.bytes = bytes;
    this.maxValues = maxValues;
    this.maxDepth = maxDepth;
    this.signal = signal;
    this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  }
  bytes;
  maxValues;
  maxDepth;
  signal;
  offset = 0;
  view;
  values = 0;
  node(depth) {
    checkImportAbort(this.signal);
    if (depth > this.maxDepth || ++this.values > this.maxValues) throw new HealthImportError("capacity");
  }
  take(n) {
    if (n < 0 || this.offset + n > this.bytes.length) throw new HealthImportError("truncated", this.offset);
    const b = this.bytes.subarray(this.offset, this.offset + n);
    this.offset += n;
    return b;
  }
  long() {
    let u = 0n;
    for (let i = 0; i < 10; i++) {
      const b = this.take(1)[0];
      if (i === 9 && b > 1) bad();
      u |= BigInt(b & 127) << BigInt(7 * i);
      if (!(b & 128)) return u >> 1n ^ -(u & 1n);
    }
    return bad();
  }
  bytesValue() {
    return this.take(count(this.long(), this.bytes.length)).slice();
  }
  string() {
    return utf8(this.bytesValue());
  }
};
function compile(schema, maxDepth) {
  const names = /* @__PURE__ */ new Map();
  let nodes = 0;
  function build(s, ns = "", depth = 0) {
    if (++nodes > 8192 || depth > maxDepth) throw new HealthImportError("capacity");
    let decode;
    if (Array.isArray(s)) {
      if (!s.length || s.some(Array.isArray)) return bad();
      const branches = s.map((x) => build(x, ns, depth + 1));
      decode = (c, d) => {
        const i = count(c.long(), branches.length - 1);
        return branches[i](c, d + 1);
      };
    } else if (typeof s === "string") {
      switch (s) {
        case "null":
          decode = () => null;
          break;
        case "boolean":
          decode = (c) => {
            const b = c.take(1)[0];
            return b === 0 ? false : b === 1 ? true : bad();
          };
          break;
        case "long":
          decode = (c) => c.long();
          break;
        case "int":
          decode = (c) => {
            const n = c.long();
            return n < -2147483648n || n > 2147483647n ? bad() : Number(n);
          };
          break;
        case "float":
          decode = (c) => {
            const p = c.offset;
            c.take(4);
            return c.view.getFloat32(p, true);
          };
          break;
        case "double":
          decode = (c) => {
            const p = c.offset;
            c.take(8);
            return c.view.getFloat64(p, true);
          };
          break;
        case "bytes":
          decode = (c) => c.bytesValue();
          break;
        case "string":
          decode = (c) => c.string();
          break;
        default: {
          const named = names.get(s.includes(".") ? s : ns ? ns + "." + s : s);
          if (!named) return bad();
          decode = named;
        }
      }
    } else if (s && typeof s === "object") {
      const o = s;
      if (["record", "enum", "fixed"].includes(o.type)) {
        if (typeof o.name !== "string" || !/^[A-Za-z_][\w]*(\.[A-Za-z_][\w]*)*$/.test(o.name)) return bad();
        const namespace = o.namespace ?? ns;
        if (typeof namespace !== "string" || namespace && !/^[A-Za-z_][\w]*(\.[A-Za-z_][\w]*)*$/.test(namespace)) return bad();
        const full = o.name.includes(".") ? o.name : namespace ? namespace + "." + o.name : o.name;
        if (names.has(full)) return bad();
        let body;
        names.set(full, (c, d) => body(c, d));
        if (o.type === "record") {
          if (!Array.isArray(o.fields)) return bad();
          const seen = /* @__PURE__ */ new Set(), fields = o.fields.map((f) => {
            if (!f || typeof f !== "object") return bad();
            const field = f;
            if (typeof field.name !== "string" || !/^[A-Za-z_]\w*$/.test(field.name) || seen.has(field.name)) return bad();
            seen.add(field.name);
            return [field.name, build(field.type, full.includes(".") ? full.slice(0, full.lastIndexOf(".")) : "", depth + 1)];
          });
          body = (c, d) => {
            const result = /* @__PURE__ */ Object.create(null);
            for (const [key, fn] of fields) result[key] = fn(c, d + 1);
            return result;
          };
        } else if (o.type === "enum") {
          if (!Array.isArray(o.symbols) || !o.symbols.length || o.symbols.some((x) => typeof x !== "string" || !/^[A-Za-z_]\w*$/.test(x)) || new Set(o.symbols).size !== o.symbols.length) return bad();
          const symbols = o.symbols.slice();
          body = (c) => symbols[count(c.long(), symbols.length - 1)];
        } else {
          const size = importInteger(o.size, 1, 128 * 1024 ** 2);
          body = (c) => c.take(size).slice();
        }
        decode = body;
      } else if (o.type === "array" || o.type === "map") {
        const isMap = o.type === "map", item = build(isMap ? o.values : o.items, ns, depth + 1);
        decode = (c, d) => {
          const out = isMap ? /* @__PURE__ */ Object.create(null) : [];
          let total = 0;
          for (; ; ) {
            let n = c.long();
            if (!n) break;
            let end;
            if (n < 0n) {
              n = -n;
              end = c.offset;
              const size2 = count(c.long(), c.bytes.length);
              end = c.offset + size2;
              if (end > c.bytes.length) throw new HealthImportError("truncated", c.offset);
            }
            const size = count(n, c.maxValues);
            total += size;
            if (total > c.maxValues) throw new HealthImportError("capacity");
            for (let i = 0; i < size; i++) {
              if (isMap) {
                c.node(d + 1);
                const key = c.string();
                if (Object.hasOwn(out, key)) bad();
                out[key] = item(c, d + 1);
              } else out.push(item(c, d + 1));
            }
            if (end !== void 0 && c.offset !== end) bad();
          }
          return out;
        };
      } else return build(o.type, ns, depth + 1);
    } else return bad();
    return (c, d) => {
      c.node(d);
      return decode(c, d);
    };
  }
  return build(schema);
}
async function decompressAvro(codec, bytes, context) {
  checkImportAbort(context.signal);
  importInteger(context.maxOutputBytes, 1, 256 * 1024 ** 2);
  if (codec !== "deflate" || typeof DecompressionStream === "undefined") throw new HealthImportError("unsupported");
  let decoder;
  try {
    decoder = new DecompressionStream("deflate-raw");
  } catch {
    throw new HealthImportError("unsupported");
  }
  const stream = new Blob([new Uint8Array(bytes)]).stream().pipeThrough(decoder), reader = stream.getReader();
  const chunks = [];
  let total = 0;
  const abort = () => {
    void reader.cancel().catch(() => {
    });
  };
  context.signal?.addEventListener("abort", abort, { once: true });
  try {
    for (; ; ) {
      checkImportAbort(context.signal);
      const item = await reader.read();
      checkImportAbort(context.signal);
      if (item.done) break;
      total += item.value.byteLength;
      if (total > context.maxOutputBytes) throw new HealthImportError("capacity");
      chunks.push(item.value);
    }
    const out = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      out.set(chunk, offset);
      offset += chunk.length;
    }
    return out;
  } catch (e) {
    throw e instanceof HealthImportError ? e : new HealthImportError("format");
  } finally {
    context.signal?.removeEventListener("abort", abort);
    await reader.cancel().catch(() => {
    });
    reader.releaseLock();
  }
}
async function* readAvro(input, options = {}) {
  const o = { ...options }, l = limits(o);
  const inputSize = input instanceof Uint8Array ? input.byteLength : input?.size;
  if (typeof inputSize !== "number" || !Number.isSafeInteger(inputSize) || inputSize < 4) throw new HealthImportError("input");
  if (inputSize > l.file) throw new HealthImportError("capacity");
  const sourceInput = input instanceof Uint8Array || typeof Blob !== "undefined" && input instanceof Blob ? binaryFile(input) : input;
  if (!sourceInput || typeof sourceInput.read !== "function") throw new HealthImportError("input");
  const source = { size: inputSize, read: sourceInput.read.bind(sourceInput) };
  importInteger(source.size, 4, l.file);
  checkImportAbort(o.signal);
  let offset = 0, window = new Uint8Array(0), windowStart = 0, header = true;
  const ownedRange = async (start, size) => {
    try {
      return new Uint8Array(await fileBytes(source, start, size, o.signal));
    } catch (e) {
      throw e instanceof HealthImportError ? e : new HealthImportError("format", start);
    }
  };
  const take = async (size) => {
    checkImportAbort(o.signal);
    if (header && offset + size > l.header) throw new HealthImportError("capacity", offset);
    if (offset + size > source.size) throw new HealthImportError("truncated", offset);
    let b;
    if (offset >= windowStart && offset + size <= windowStart + window.length) b = window.subarray(offset - windowStart, offset - windowStart + size);
    else if (size < 65536) {
      windowStart = offset;
      window = await ownedRange(offset, Math.min(65536, source.size - offset));
      b = window.subarray(0, size);
    } else b = await ownedRange(offset, size);
    offset += size;
    return b.slice();
  };
  const long = async () => {
    let u = 0n;
    for (let i = 0; i < 10; i++) {
      const b = (await take(1))[0];
      if (i === 9 && b > 1) bad();
      u |= BigInt(b & 127) << BigInt(i * 7);
      if (!(b & 128)) return u >> 1n ^ -(u & 1n);
    }
    return bad();
  };
  const bytes = async () => take(count(await long(), l.header));
  if ((await take(4)).some((b, i) => b !== [79, 98, 106, 1][i])) bad();
  const metadata = /* @__PURE__ */ new Map();
  for (; ; ) {
    let n = await long();
    if (!n) break;
    let end;
    if (n < 0n) {
      n = -n;
      const size2 = count(await long(), l.header);
      end = offset + size2;
    }
    const size = count(n, 1024);
    if (metadata.size + size > 1024) throw new HealthImportError("capacity");
    for (let i = 0; i < size; i++) {
      const key = utf8(await bytes());
      if (metadata.has(key)) bad();
      metadata.set(key, await bytes());
    }
    if (end !== void 0 && offset !== end) bad();
  }
  const sync = await take(16), schemaBytes = metadata.get("avro.schema");
  if (!schemaBytes) bad();
  const schemaText = utf8(schemaBytes), codec = metadata.has("avro.codec") ? utf8(metadata.get("avro.codec")) : "null";
  let schema;
  try {
    schema = JSON.parse(schemaText);
  } catch {
    return bad();
  }
  const decode = compile(schema, l.depth);
  if (codec !== "null" && codec !== "deflate" && !o.decompress) throw new HealthImportError("unsupported");
  const metadataFields = /* @__PURE__ */ Object.create(null);
  for (const [key, value] of metadata) metadataFields[key] = value;
  yield { type: "header", schema, schemaText, codec, metadata: metadataFields, sync: sync.slice() };
  header = false;
  let blockIndex = 0, firstRecordIndex = 0;
  while (offset < source.size) {
    checkImportAbort(o.signal);
    const start = offset, n = count(await long(), l.blockRecords);
    if (!n) bad();
    if (firstRecordIndex + n > l.records) throw new HealthImportError("capacity", start);
    const size = count(await long(), l.block), raw = await take(size), marker = await take(16);
    if (marker.some((b, i) => b !== sync[i])) bad();
    let data;
    try {
      data = codec === "null" ? raw : await (o.decompress ?? decompressAvro)(codec, raw.slice(), { maxOutputBytes: l.decoded, signal: o.signal });
    } catch (e) {
      throw e instanceof HealthImportError ? e : new HealthImportError("format", start);
    }
    checkImportAbort(o.signal);
    if (!(data instanceof Uint8Array) || typeof SharedArrayBuffer !== "undefined" && data.buffer instanceof SharedArrayBuffer) throw new HealthImportError("format", start);
    if (data.length > l.decoded) throw new HealthImportError("capacity", start);
    const cursor = new Cursor(data, l.values, l.depth, o.signal), records = [];
    for (let i = 0; i < n; i++) records.push(decode(cursor, 0));
    if (cursor.offset !== data.length) bad();
    yield { type: "block", blockIndex: blockIndex++, firstRecordIndex, offset: start, records, raw };
    firstRecordIndex += n;
  }
  checkImportAbort(o.signal);
}
export {
  decompressAvro,
  readAvro
};
