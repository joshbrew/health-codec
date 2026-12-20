// src/local/osc.ts
var OscError = class extends Error {
  constructor(code) {
    super(`OSC ${code}`);
    this.code = code;
    this.name = "OscError";
  }
  code;
};
var ascii = new TextDecoder("utf-8", { fatal: true });
function oscBound(n, min, max) {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new OscError("input");
  return n;
}
function decodeOscDatagram(input, options = {}) {
  const maxBytes = oscBound(options.maxDatagramBytes ?? 65507, 32, 65507), maxPackets = oscBound(options.maxPacketsPerDatagram ?? 256, 1, 4096), maxDepth = oscBound(options.maxBundleDepth ?? 8, 1, 16);
  if (!(input instanceof Uint8Array) || !(input.buffer instanceof ArrayBuffer) || !input.length || input.length > maxBytes)
    throw new OscError("capacity");
  if (input.length % 4) throw new OscError("format");
  const raw = new Uint8Array(input), view = new DataView(raw.buffer), messages = [];
  let packets = 0;
  const string = (at, end) => {
    const start = at;
    while (at < end && raw[at]) {
      if (raw[at] < 32 || raw[at] > 126) throw new OscError("format");
      at++;
    }
    if (at === end) throw new OscError("format");
    const next = at + 4 & ~3;
    if (next > end) throw new OscError("format");
    for (let i = at; i < next; i++) if (raw[i]) throw new OscError("format");
    return [ascii.decode(raw.subarray(start, at)), next];
  };
  const read = (at, end, depth, times) => {
    if (++packets > maxPackets || depth > maxDepth)
      throw new OscError("capacity");
    if (end - at < 4 || (end - at) % 4) throw new OscError("format");
    if (raw[at] === 35) {
      if (end - at < 16 || String.fromCharCode(...raw.subarray(at, at + 8)) !== "#bundle\0")
        throw new OscError("format");
      const path = [...times, view.getBigUint64(at + 8, false)];
      let cursor = at + 16;
      while (cursor < end) {
        if (cursor + 4 > end) throw new OscError("format");
        const size = view.getInt32(cursor, false);
        cursor += 4;
        if (size <= 0 || size % 4 || size > end - cursor)
          throw new OscError("format");
        read(cursor, cursor + size, depth + 1, path);
        cursor += size;
      }
      return;
    }
    const [address, next] = string(at, end), [typeTags, payload] = string(next, end);
    if (!address.startsWith("/") || !typeTags.startsWith(","))
      throw new OscError("format");
    messages.push(
      Object.freeze({
        address,
        typeTags,
        raw: raw.subarray(at, end),
        argumentPayload: raw.subarray(payload, end),
        offset: at,
        bundleTimeTags: Object.freeze([...times])
      })
    );
  };
  read(0, raw.length, 0, []);
  return Object.freeze({
    kind: raw[0] === 35 ? "bundle" : "message",
    raw,
    messages: Object.freeze(messages),
    packetCount: packets
  });
}
function oscNumbers(message, maxArguments = 4096) {
  oscBound(maxArguments, 1, 16385);
  if (!/^,[ifhd]*$/.test(message.typeTags)) throw new OscError("format");
  const n = message.typeTags.length - 1;
  if (n > maxArguments) throw new OscError("capacity");
  const bytes = message.argumentPayload;
  if (!(bytes instanceof Uint8Array) || !(bytes.buffer instanceof ArrayBuffer))
    throw new OscError("input");
  let expected = 0;
  for (const c of message.typeTags.slice(1))
    expected += c === "h" || c === "d" ? 8 : 4;
  if (expected !== bytes.length) throw new OscError("format");
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), out = [];
  let at = 0;
  for (const c of message.typeTags.slice(1)) {
    out.push(
      c === "i" ? v.getInt32(at, false) : c === "h" ? v.getBigInt64(at, false) : c === "d" ? v.getFloat64(at, false) : v.getFloat32(at, false)
    );
    at += c === "h" || c === "d" ? 8 : 4;
  }
  return Object.freeze(out);
}
function oscFloat32(message, maxSamples = 4096) {
  oscBound(maxSamples, 1, 16384);
  if (!/^,f*$/.test(message.typeTags)) throw new OscError("format");
  const count = message.typeTags.length - 1;
  if (count > maxSamples) throw new OscError("capacity");
  const bytes = message.argumentPayload;
  if (!(bytes instanceof Uint8Array) || !(bytes.buffer instanceof ArrayBuffer) || bytes.length !== count * 4)
    throw new OscError("format");
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), samples = new Float32Array(count), finite = new Uint8Array(count);
  for (let i = 0; i < count; i++) {
    samples[i] = view.getFloat32(i * 4, false);
    finite[i] = Number.isFinite(samples[i]) ? 1 : 0;
  }
  return { samples, finite };
}
export {
  OscError,
  decodeOscDatagram,
  oscBound,
  oscFloat32,
  oscNumbers
};
