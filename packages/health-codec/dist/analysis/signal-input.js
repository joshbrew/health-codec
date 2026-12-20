// src/core/source.ts
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/processing/validation.ts
function finite(value, name) {
  if (!Number.isFinite(value)) throw new RangeError(`${name} must be finite`);
  return value;
}
function positive(value, name) {
  if (finite(value, name) <= 0) throw new RangeError(`${name} must be positive`);
  return value;
}
function integer(value, low, high, name) {
  if (!Number.isSafeInteger(value) || value < low || value > high) throw new RangeError(`${name} must be an integer in ${low}..${high}`);
  return value;
}
function signalText(value, name) {
  if (typeof value !== "string" || !value.trim() || value.length > 1024) throw new TypeError(`Invalid ${name}`);
}

// src/processing/block.ts
function validateBlock(block, maxSamples = 1048576) {
  createSource(block.source);
  signalText(block.streamId, "streamId");
  signalText(block.clockId, "clockId");
  integer(block.sequence, 0, Number.MAX_SAFE_INTEGER, "sequence");
  positive(block.sampleRateHz, "sampleRateHz");
  finite(block.startTimeMs, "startTimeMs");
  integer(block.channels.length, 1, 256, "channel count");
  const count = block.channels[0].values.length;
  integer(count, 1, maxSamples, "sample count");
  if (count * block.channels.length > maxSamples) throw new RangeError("Block sample budget exceeded");
  const keys = /* @__PURE__ */ new Set();
  const viewsByBuffer = /* @__PURE__ */ new Map();
  for (const { key, unit, values } of block.channels) {
    signalText(key, "channel key");
    signalText(unit, "channel unit");
    if (keys.has(key)) throw new TypeError("Duplicate channel key");
    keys.add(key);
    if (!(values instanceof Float32Array || values instanceof Float64Array) || !(values.buffer instanceof ArrayBuffer) || values.length !== count) {
      throw new TypeError("Channels require equally sized, non-shared Float32/Float64 arrays");
    }
    const views = viewsByBuffer.get(values.buffer);
    if (Array.isArray(views)) views.push(values);
    else viewsByBuffer.set(values.buffer, views ? [views, values] : values);
  }
  for (const views of viewsByBuffer.values()) {
    if (!Array.isArray(views)) continue;
    views.sort((left, right) => left.byteOffset - right.byteOffset);
    for (let i = 1; i < views.length; i++) {
      const previous = views[i - 1];
      if (previous.byteOffset + previous.byteLength > views[i].byteOffset) {
        throw new TypeError("Overlapping channel views are not supported");
      }
    }
  }
  if (!Number.isFinite(block.startTimeMs + count * 1e3 / block.sampleRateHz)) throw new RangeError("Block duration is not finite");
}

// src/analysis/signal-input.ts
function createSignalRecording(input) {
  signalText(input.id, "recording id");
  if (input.channels !== void 0 && "values" in input) {
    throw new TypeError("Supply values for one channel or a channels map, not both");
  }
  const clockId = input.clockId ?? "signal-clock";
  const source = input.source ?? {
    targetUserId: "local",
    connectionId: input.id,
    deviceId: "app-input",
    transport: "local"
  };
  const entries = input.channels === void 0 ? [[input.channel ?? "signal", input]] : Object.entries(input.channels);
  if (!entries.length || entries.length > 256) throw new RangeError("Supply 1..256 channels");
  const channels = Object.fromEntries(
    entries.map(([key]) => [key, { streamId: key, key }])
  );
  let totalSamples = 0;
  const streams = entries.map(([key, channel]) => {
    totalSamples += channel.values.length;
    if (totalSamples > 1048576) throw new RangeError("Recording sample budget exceeded");
    const values = Array.isArray(channel.values) ? Float64Array.from(channel.values) : channel.values;
    const block = {
      source: { ...source },
      streamId: key,
      clockId,
      sequence: input.sequence ?? 0,
      startTimeMs: channel.startTimeMs ?? input.startTimeMs ?? 0,
      sampleRateHz: channel.sampleRateHz,
      channels: [{ key, unit: channel.unit, values }]
    };
    validateBlock(block);
    return block;
  });
  return { id: input.id, clockId, channels, streams };
}
export {
  createSignalRecording
};
