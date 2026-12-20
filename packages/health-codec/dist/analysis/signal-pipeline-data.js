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

// src/analysis/signal-pipeline-data.ts
var sampleBudget = 1048576;
function pipelineLabels(recordings, labels, channels) {
  if (!labels.length || labels.length > 16384) throw Error("Supply 1..16384 explicit labels");
  const types = /* @__PURE__ */ new Map();
  return labels.map((a, i) => {
    if (!["event", "artifact", "background"].includes(a.type) || typeof a.label !== "string" || !a.label.trim() || a.label.length > 256)
      throw Error("Invalid label type or name");
    if (types.has(a.label) && types.get(a.label) !== a.type)
      throw Error("One label name cannot have different types");
    types.set(a.label, a.type);
    if (types.size > 256) throw Error("Pipeline class budget exceeded");
    const source = a.recordingId ? recordings.find((r) => r.id === a.recordingId) : recordings.length === 1 ? recordings[0] : void 0;
    if (!source || !Number.isFinite(a.startTimeMs) || !Number.isFinite(a.endTimeMs) || a.endTimeMs <= a.startTimeMs)
      throw Error("Label needs a matching recording and positive finite interval");
    return {
      id: "pipeline-label-" + i,
      recordingId: source.id,
      clockId: source.clockId,
      label: a.label,
      type: a.type,
      background: a.type === "background",
      startTimeMs: a.startTimeMs,
      endTimeMs: a.endTimeMs,
      channelKeys: [...channels],
      origin: "human"
    };
  });
}
function mappedBlock(recording, block) {
  validateBlock(block);
  const map = block.clockId === recording.clockId ? { scale: 1, offsetMs: 0 } : recording.clockMappings?.[block.clockId];
  if (!map || !Number.isFinite(map.scale) || map.scale <= 0 || !Number.isFinite(map.offsetMs))
    throw Error("An explicit valid clock mapping is required");
  return {
    start: block.startTimeMs * map.scale + map.offsetMs,
    rate: block.sampleRateHz / map.scale,
    scale: map.scale,
    offset: map.offsetMs
  };
}
function pipelineSignal(recording, role) {
  const binding = recording.channels[role];
  if (!binding) throw Error("Missing logical role: " + role);
  const parts = recording.streams.filter((b) => b.streamId === binding.streamId && b.channels.some((c) => c.key === binding.key)).map((block) => ({
    block,
    channel: block.channels.find((c) => c.key === binding.key),
    ...mappedBlock(recording, block)
  })).sort((a, b) => a.start - b.start);
  if (!parts.length) throw Error("No received samples for " + role);
  const rate = parts[0].rate, start = parts[0].start, unit = parts[0].channel.unit;
  const identity = (p) => JSON.stringify([
    p.block.source.targetUserId,
    p.block.source.connectionId,
    p.block.source.deviceId,
    p.block.source.transport,
    p.block.clockId
  ]);
  let end = start;
  for (const p of parts) {
    if (p.rate !== rate || p.channel.unit !== unit || identity(p) !== identity(parts[0]))
      throw Error("Native rate, unit or acquisition changed; use a new stream");
    if (p.start < end - 1e-3 * 1e3 / rate || Math.abs((p.start - start) * rate / 1e3 - Math.round((p.start - start) * rate / 1e3)) > 1e-3)
      throw Error("Overlapping or off-grid native samples");
    end = p.start + p.channel.values.length * 1e3 / rate;
  }
  const count = Math.round((end - start) * rate / 1e3);
  if (count < 1 || count > sampleBudget) throw Error("Native window exceeds the sample budget");
  const values = new Float64Array(count).fill(NaN);
  for (const p of parts)
    values.set(p.channel.values, Math.round((p.start - start) * rate / 1e3));
  return {
    recordingId: recording.id,
    clockId: recording.clockId,
    channelKey: role,
    unit,
    startTimeMs: start,
    sampleRateHz: rate,
    values
  };
}
function pipelineWindow(recording, from = -Infinity, through = Infinity, own = false) {
  if (!recording.id || !recording.clockId || !Array.isArray(recording.streams) || recording.streams.length > 16384)
    throw Error("Invalid pipeline recording");
  let total = 0;
  const streams = recording.streams.flatMap((block) => {
    const { start, rate } = mappedBlock(recording, block), n = block.channels[0].values.length;
    const begin = Math.max(0, Math.min(n, Math.ceil((from - start) * rate / 1e3 - 1e-7))), end = Math.max(0, Math.min(n, Math.floor((through - start) * rate / 1e3 + 1e-7) + 1));
    if (end <= begin) return [];
    total += (end - begin) * block.channels.length;
    if (total > sampleBudget) throw Error("Pipeline window sample budget exceeded");
    return [
      {
        ...block,
        source: { ...block.source },
        startTimeMs: block.startTimeMs + begin * 1e3 / block.sampleRateHz,
        channels: block.channels.map((c) => ({
          ...c,
          values: own ? c.values.slice(begin, end) : c.values.subarray(begin, end)
        }))
      }
    ];
  });
  return {
    ...recording,
    channels: structuredClone(recording.channels),
    clockMappings: structuredClone(recording.clockMappings),
    streams
  };
}
function portableDetector(model) {
  return {
    ...structuredClone(model),
    featureMean: Array.from(model.featureMean),
    featureScale: Array.from(model.featureScale),
    classes: model.classes.map((c) => ({
      ...c,
      featureMean: Array.from(c.featureMean),
      prototypes: c.prototypes.map((p) => ({
        count: p.count,
        channels: p.channels.map((a) => Array.from(a))
      }))
    }))
  };
}
function restoreDetector(value) {
  if (value.version !== 1 || value.kind !== "signal-pipeline" || !value.detector || !Array.isArray(value.detector.classes) || value.detector.classes.length < 1 || value.detector.classes.length > 256)
    throw Error("Invalid prepared signal pipeline");
  let count = 0;
  const vector = (array) => {
    if (!Array.isArray(array) || array.length > sampleBudget || (count += array.length) > 4 * sampleBudget || array.some((x) => !Number.isFinite(x)))
      throw Error("Invalid prepared model vector or size");
    return Float64Array.from(array);
  };
  const m = value.detector;
  const model = {
    ...structuredClone(m),
    featureMean: vector(m.featureMean),
    featureScale: vector(m.featureScale),
    classes: m.classes.map((c) => ({
      ...c,
      featureMean: vector(c.featureMean),
      prototypes: c.prototypes.map((p) => ({ count: p.count, channels: p.channels.map(vector) }))
    }))
  };
  if (model.version !== 1 || model.featureMean.length !== model.featureScale.length || model.featureScale.some((x) => x <= 0) || model.classes.some(
    (c) => !["event", "artifact", "background"].includes(value.labelTypes[c.label]) || c.background !== (value.labelTypes[c.label] === "background") || c.featureMean.length !== model.featureMean.length || !Number.isFinite(c.durationMs) || c.durationMs <= 0 || !c.durationCandidatesMs.length || c.durationCandidatesMs.length > 65 || c.durationCandidatesMs.some((x) => !Number.isFinite(x) || x <= 0) || c.prototypes.length > 16 || c.prototypes.some(
      (p) => !Number.isSafeInteger(p.count) || p.count < 1 || p.channels.length !== model.recipe.channelKeys.length
    )
  ))
    throw Error("Invalid prepared detector dimensions or label types");
  return model;
}
export {
  mappedBlock,
  pipelineLabels,
  pipelineSignal,
  pipelineWindow,
  portableDetector,
  restoreDetector,
  sampleBudget
};
