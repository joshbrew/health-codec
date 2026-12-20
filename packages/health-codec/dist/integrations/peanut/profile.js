// src/local/devices/types.ts
function bytes(input) {
  return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
}
function view(input) {
  return new DataView(input.buffer, input.byteOffset, input.byteLength);
}
function packet(input, stream, samples, metadata = {}) {
  return { kind: samples ? "samples" : "status", stream, samples, units: samples ? Object.fromEntries(Object.keys(samples).map((k) => [k, "count"])) : void 0, metadata, raw: bytes(input).slice() };
}
function stateless(decode) {
  return { decode, reset() {
  } };
}

// src/integrations/peanut/fields.ts
var peanutFields = Object.freeze({
  2: { key: "poorSignal", bytes: 1 },
  144: { key: "hegRaw", bytes: 4 },
  145: { key: "filteredHegRaw", bytes: 4 },
  147: { key: "rawData4", bytes: 16 },
  148: { key: "rawData6", bytes: 24 },
  160: { key: "sampleNumber", bytes: 4 },
  176: { key: "debug0", bytes: 4 },
  177: { key: "debug1", bytes: 4 },
  178: { key: "debug2", bytes: 4 },
  179: { key: "debug3", bytes: 4 },
  180: { key: "debug4", bytes: 24 },
  181: { key: "debug5", bytes: 24 },
  182: { key: "rawData27", bytes: 105 }
});

// src/integrations/peanut/decoder.ts
function decodePeanut(input) {
  if (input.byteLength > 4096) throw new RangeError("Peanut payload exceeds limit");
  const data = bytes(input), v = view(input), fields = [];
  let at = 0;
  while (at < data.length) {
    const code = data[at++], field = peanutFields[code];
    if (!field) return [{ ...packet(input, "peanut-unrecognized"), kind: "unknown", metadata: { fields, unparsedOffset: at - 1, reason: "Unknown code has no declared length; do not scan its payload for plausible codes" } }];
    if (at + field.bytes > data.length) throw new RangeError(`Truncated Peanut ${field.key}`);
    const values = [];
    if (field.bytes === 1) values.push(data[at]);
    else {
      let start = 0;
      if (code === 182) {
        values.push(data[at]);
        start = 1;
      }
      for (let i = start; i < field.bytes; i += 4) values.push(v.getInt32(at + i, true));
    }
    fields.push({ code, key: field.key, values });
    at += field.bytes;
  }
  const result = packet(input, "peanut", void 0, { fields });
  result.kind = "samples";
  result.samples = {};
  result.units = {};
  for (const f of fields) {
    if (fields.filter((other) => other.key === f.key).length !== 1) continue;
    for (let i = 0; i < f.values.length; i++) {
      const key = f.values.length === 1 ? f.key : `${f.key}.${i}`;
      result.samples[key] = Float64Array.of(f.values[i]);
      result.units[key] = "count";
    }
  }
  return [result];
}

// src/local/devices/profile-helpers.ts
var text = (s) => new TextEncoder().encode(s);

// src/integrations/peanut/profile.ts
var profile = { id: "peanut", serial: { baudRate: 38400, framing: "peanut-code3" }, commands: { start: text("protocol 3\n") }, createDecoder: () => stateless(decodePeanut) };
export {
  profile
};
