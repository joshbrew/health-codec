// src/integrations/openigtlink/codec.ts
var OpenIgtLinkError = class extends Error {
  constructor(code) {
    super(`OpenIGTLink ${code}`);
    this.code = code;
    this.name = "OpenIgtLinkError";
  }
  code;
};
var integer = (v, min, max) => {
  if (!Number.isSafeInteger(v) || v < min || v > max)
    throw new OpenIgtLinkError("input");
  return v;
};
var view = (bytes2) => new DataView(bytes2.buffer, bytes2.byteOffset, bytes2.byteLength);
function bytes(input, max) {
  if (!(input instanceof Uint8Array) || !(input.buffer instanceof ArrayBuffer))
    throw new OpenIgtLinkError("input");
  if (input.length > max) throw new OpenIgtLinkError("capacity");
  return input;
}
function limits(o) {
  return {
    body: integer(o.maxBodyBytes ?? 64 * 1024 ** 2, 0, 256 * 1024 ** 2),
    chunk: integer(o.maxChunkBytes ?? 1024 ** 2, 1, 16 * 1024 ** 2),
    messages: integer(o.maxMessagesPerPush ?? 64, 1, 4096),
    entries: integer(o.maxMetadataEntries ?? 256, 0, 4096),
    metadata: integer(o.maxMetadataBytes ?? 1024 ** 2, 0, 16 * 1024 ** 2)
  };
}
var crcTable;
function openIgtCrc64(input) {
  bytes(input, 256 * 1024 ** 2);
  if (!crcTable) {
    crcTable = new Uint32Array(512);
    for (let i = 0; i < 256; i++) {
      let h2 = i << 24, l2 = 0;
      for (let bit = 0; bit < 8; bit++) {
        const top = h2 >>> 31;
        h2 = h2 << 1 | l2 >>> 31;
        l2 <<= 1;
        if (top) {
          h2 ^= 1123082731;
          l2 ^= 2850698899;
        }
      }
      crcTable[i * 2] = h2;
      crcTable[i * 2 + 1] = l2;
    }
  }
  let h = 0, l = 0;
  for (let i = 0; i < input.length; i++) {
    const j = (h >>> 24 ^ input[i]) * 2;
    h = (h << 8 | l >>> 24) ^ crcTable[j];
    l = l << 8 ^ crcTable[j + 1];
  }
  return BigInt(h >>> 0) << 32n | BigInt(l >>> 0);
}
function ascii(input, padded) {
  let text = "", end = false;
  for (const b of input) {
    if (padded && b === 0) {
      end = true;
      continue;
    }
    if (end || b < 32 || b > 126) throw new OpenIgtLinkError("format");
    text += String.fromCharCode(b);
  }
  return text;
}
function header(raw, l) {
  if (raw.length < 58) throw new OpenIgtLinkError("truncated");
  const v = view(raw), version = v.getUint16(0), size = v.getBigUint64(42), timestamp = v.getBigUint64(34);
  if (version !== 1 && version !== 2) throw new OpenIgtLinkError("unsupported");
  if (size > BigInt(l.body)) throw new OpenIgtLinkError("capacity");
  const type = ascii(raw.subarray(2, 14), true);
  if (!type) throw new OpenIgtLinkError("format");
  return Object.freeze({
    version,
    type,
    deviceName: ascii(raw.subarray(14, 34), true),
    timestamp: Object.freeze({
      raw: timestamp,
      seconds: v.getUint32(34),
      fraction: v.getUint32(38),
      used: timestamp !== 0n
    }),
    bodyBytes: Number(size),
    crc64: v.getBigUint64(50)
  });
}
function floats(content, offset) {
  const v = view(content), out = new Float32Array(12);
  for (let i = 0; i < 12; i++) out[i] = v.getFloat32(offset + i * 4);
  return out;
}
function triple(v, offset) {
  return Object.freeze([
    v.getUint16(offset),
    v.getUint16(offset + 2),
    v.getUint16(offset + 4)
  ]);
}
var scalars = {
  2: ["int8", 1],
  3: ["uint8", 1],
  4: ["int16", 2],
  5: ["uint16", 2],
  6: ["int32", 4],
  7: ["uint32", 4],
  10: ["float32", 4],
  11: ["float64", 8]
};
var pixelConstructors = {
  2: Int8Array,
  3: Uint8Array,
  4: Int16Array,
  5: Uint16Array,
  6: Int32Array,
  7: Uint32Array,
  10: Float32Array,
  11: Float64Array
};
var nativeLittle = new Uint8Array(Uint16Array.of(1).buffer)[0] === 1;
function unpack(raw, l, h = header(raw, l)) {
  if (raw.length !== 58 + h.bodyBytes)
    throw new OpenIgtLinkError(
      raw.length < 58 + h.bodyBytes ? "truncated" : "format"
    );
  const body = raw.subarray(58);
  if (openIgtCrc64(body) !== h.crc64) throw new OpenIgtLinkError("checksum");
  let content = body, extended = null;
  if (h.version === 2) {
    if (body.length < 12) throw new OpenIgtLinkError("format");
    const v2 = view(body), size2 = v2.getUint16(0), mh = v2.getUint16(2), md = v2.getUint32(4), id = v2.getUint32(8);
    if (size2 < 12 || size2 > body.length || mh < 2 || size2 + mh + md > body.length)
      throw new OpenIgtLinkError("format");
    if (mh + md > l.metadata) throw new OpenIgtLinkError("capacity");
    const start = body.length - mh - md, count2 = v2.getUint16(start);
    if (count2 > l.entries) throw new OpenIgtLinkError("capacity");
    if (mh !== 2 + count2 * 8) throw new OpenIgtLinkError("format");
    const metadata = [];
    let cursor = start + mh;
    for (let i = 0; i < count2; i++) {
      const p = start + 2 + i * 8, keySize = v2.getUint16(p), encoding = v2.getUint16(p + 2), valueSize = v2.getUint32(p + 4);
      if (cursor + keySize + valueSize > body.length)
        throw new OpenIgtLinkError("format");
      const keyBytes = body.subarray(cursor, cursor + keySize), valueBytes = body.subarray(
        cursor + keySize,
        cursor + keySize + valueSize
      );
      metadata.push(
        Object.freeze({
          key: ascii(keyBytes, false),
          encoding,
          keyBytes,
          valueBytes
        })
      );
      cursor += keySize + valueSize;
    }
    if (cursor !== body.length) throw new OpenIgtLinkError("format");
    content = body.subarray(size2, start);
    extended = Object.freeze({
      size: size2,
      metadataHeaderBytes: mh,
      metadataBytes: md,
      messageId: id,
      raw: body.subarray(0, size2),
      metadataHeader: body.subarray(start, start + mh),
      metadata: Object.freeze(metadata)
    });
  }
  const envelope = { header: h, raw, body, content, extended };
  if (h.type === "TRANSFORM") {
    if (content.length !== 48) throw new OpenIgtLinkError("format");
    return Object.freeze({
      ...envelope,
      kind: "transform",
      matrixColumnTriplets: floats(content, 0)
    });
  }
  if (h.type !== "IMAGE")
    return Object.freeze({ ...envelope, kind: "unknown" });
  if (content.length < 72) throw new OpenIgtLinkError("truncated");
  const v = view(content), imageVersion = v.getUint16(0), components = v.getUint8(2), scalar = v.getUint8(3), endian = v.getUint8(4), coord = v.getUint8(5);
  if (imageVersion !== 1 || !Object.hasOwn(scalars, scalar))
    throw new OpenIgtLinkError("unsupported");
  if (!components || ![1, 2].includes(endian) || ![1, 2].includes(coord))
    throw new OpenIgtLinkError("format");
  const size = triple(v, 6), offset = triple(v, 60), subsize = triple(v, 66), info = scalars[scalar];
  if (size.some((n) => !n) || subsize.some((n, i) => !n || offset[i] + n > size[i]))
    throw new OpenIgtLinkError("format");
  const count = BigInt(subsize[0]) * BigInt(subsize[1]) * BigInt(subsize[2]) * BigInt(components), length = count * BigInt(info[1]);
  if (length !== BigInt(content.length - 72))
    throw new OpenIgtLinkError("format");
  return Object.freeze({
    ...envelope,
    kind: "image",
    imageVersion,
    components,
    scalarType: scalar,
    scalarName: info[0],
    endian: endian === 1 ? "big" : "little",
    coordinateSystem: coord === 1 ? "RAS" : "LPS",
    size,
    matrixColumnTriplets: floats(content, 12),
    subvolume: Object.freeze({ offset, size: subsize }),
    pixelBytes: content.subarray(72),
    valueCount: Number(count)
  });
}
function decodeOpenIgtLink(input, options = {}) {
  const l = limits(options);
  bytes(input, l.body + 58);
  return unpack(new Uint8Array(input), l);
}
function openIgtPixelValues(image) {
  if (image?.kind !== "image" || !Object.hasOwn(scalars, image.scalarType))
    throw new OpenIgtLinkError("input");
  const C = pixelConstructors[image.scalarType], width = C.BYTES_PER_ELEMENT;
  bytes(image.pixelBytes, 256 * 1024 ** 2);
  if (!Number.isSafeInteger(image.valueCount) || image.valueCount < 0 || image.valueCount * width !== image.pixelBytes.length || !["big", "little"].includes(image.endian))
    throw new OpenIgtLinkError("input");
  const values = new C(image.valueCount), little = image.endian === "little";
  if (width === 1 || nativeLittle === little)
    new Uint8Array(values.buffer).set(image.pixelBytes);
  else {
    const target = new Uint8Array(values.buffer);
    for (let offset = 0; offset < image.pixelBytes.length; offset += width)
      for (let j = 0; j < width; j++)
        target[offset + j] = image.pixelBytes[offset + width - 1 - j];
  }
  return values;
}
function createOpenIgtLinkDecoder(options = {}) {
  const l = limits(options);
  let buffer = new Uint8Array(58), length = 0, target = 58, h, failed = false;
  const reset = () => {
    buffer = new Uint8Array(58);
    length = 0;
    target = 58;
    h = void 0;
    failed = false;
  };
  const error = (code, messages) => {
    reset();
    failed = true;
    return Object.freeze({
      status: "error",
      error: code,
      messages: Object.freeze(messages),
      pendingBytes: 0
    });
  };
  return Object.freeze({
    push(input) {
      const messages = [];
      if (failed) return error("failed", messages);
      try {
        bytes(input, l.chunk);
        let cursor = 0;
        while (cursor < input.length) {
          if (messages.length >= l.messages) return error("capacity", messages);
          const take = Math.min(target - length, input.length - cursor);
          buffer.set(input.subarray(cursor, cursor + take), length);
          length += take;
          cursor += take;
          if (length !== target) continue;
          if (!h) {
            h = header(buffer, l);
            target = 58 + h.bodyBytes;
            if (target > 58) {
              const next = new Uint8Array(target);
              next.set(buffer);
              buffer = next;
              continue;
            }
          }
          messages.push(unpack(buffer, l, h));
          buffer = new Uint8Array(58);
          length = 0;
          target = 58;
          h = void 0;
        }
        return Object.freeze({
          status: "ok",
          messages: Object.freeze(messages),
          pendingBytes: length
        });
      } catch (e) {
        return error(
          e instanceof OpenIgtLinkError ? e.code : "format",
          messages
        );
      }
    },
    finish() {
      return failed ? error("failed", []) : length ? error("truncated", []) : Object.freeze({
        status: "ok",
        messages: Object.freeze([]),
        pendingBytes: 0
      });
    },
    reset,
    stats() {
      return Object.freeze({
        pendingBytes: length,
        capacityBytes: buffer.length,
        expectedBytes: target,
        failed
      });
    }
  });
}
export {
  OpenIgtLinkError,
  createOpenIgtLinkDecoder,
  decodeOpenIgtLink,
  openIgtCrc64,
  openIgtPixelValues
};
