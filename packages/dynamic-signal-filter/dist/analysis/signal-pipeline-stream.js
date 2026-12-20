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

// src/analysis/signal-pipeline-stream.ts
var sourceKey = (b) => JSON.stringify([
  b.source.targetUserId,
  b.source.connectionId,
  b.source.deviceId,
  b.source.transport,
  b.clockId,
  b.sampleRateHz
]);
var headerKey = (r) => JSON.stringify([
  r.id,
  r.clockId,
  Object.entries(r.channels).sort(([a], [b]) => a.localeCompare(b)).map(([role, b]) => [role, b.streamId, b.key]),
  Object.entries(r.clockMappings || {}).sort(([a], [b]) => a.localeCompare(b)).map(([clock, m]) => [clock, m.offsetMs, m.scale])
]);
var firstTime = (r) => r.origin + r.firstIndex * 1e3 / r.block.sampleRateHz;
function createPipelineStream(roles, historyMs) {
  let header, signature = "", rings = /* @__PURE__ */ new Map(), allocated = 0;
  const append = (r, value) => {
    if (r.count < r.buffer.length) {
      r.buffer[(r.head + r.count++) % r.buffer.length] = value;
    } else {
      r.buffer[r.head] = value;
      r.head = (r.head + 1) % r.buffer.length;
      r.firstIndex++;
    }
  };
  return {
    clear() {
      header = void 0;
      signature = "";
      rings.clear();
      allocated = 0;
    },
    push(recording, through = Infinity) {
      if (!Array.isArray(recording.streams) || recording.streams.length > 16384)
        throw Error("Invalid streaming packet budget");
      const key = headerKey(recording);
      if (header && key !== signature)
        throw Error("Stream recording, bindings or clock changed; call resetStream() first");
      const needed = new Set(
        roles.map((role) => {
          const b = recording.channels[role];
          if (!b) throw Error("Missing stream role: " + role);
          return JSON.stringify([b.streamId, b.key]);
        })
      );
      const commands = [];
      const drafts = new Map(rings), next = /* @__PURE__ */ new Map();
      let nextAllocated = allocated;
      for (const block of [...recording.streams].sort((a, b) => a.startTimeMs - b.startTimeMs)) {
        validateBlock(block);
        const mapped = mappedBlock(recording, block), { scale, offset } = mapped;
        for (const channel of block.channels) {
          const id = JSON.stringify([block.streamId, channel.key]);
          if (!needed.has(id)) continue;
          const end = Math.min(
            channel.values.length,
            Math.max(0, Math.floor((through - mapped.start) * mapped.rate / 1e3 + 1e-7) + 1)
          );
          if (!end) continue;
          let ring = drafts.get(id);
          if (!ring) {
            const capacity = Math.ceil(historyMs * mapped.rate / 1e3) + 2;
            if (!Number.isSafeInteger(capacity) || capacity < 1 || (nextAllocated += capacity) > sampleBudget)
              throw Error("Stream capacity exceeds sample budget; reduce history or channels");
            ring = {
              block: { ...block, source: { ...block.source }, channels: [] },
              key: channel.key,
              unit: channel.unit,
              identity: sourceKey(block),
              scale,
              offset,
              buffer: new Float64Array(capacity),
              head: 0,
              count: 0,
              origin: block.startTimeMs,
              firstIndex: 0
            };
            drafts.set(id, ring);
          }
          if (ring.identity !== sourceKey(block) || ring.unit !== channel.unit || ring.scale !== scale || Math.abs(ring.offset - offset) > 1e-6)
            throw Error("Stream rate, unit, clock mapping or acquisition changed; reset first");
          const expected = next.get(id) ?? ring.origin + (ring.firstIndex + ring.count) * 1e3 / block.sampleRateHz, gap = (block.startTimeMs - expected) * block.sampleRateHz / 1e3;
          if (gap < -1e-3 || Math.abs(gap - Math.round(gap)) > 1e-3)
            throw Error("Stream packets overlap, arrive out of order or leave an off-grid gap");
          next.set(id, block.startTimeMs + end * 1e3 / block.sampleRateHz);
          commands.push({
            ring,
            start: block.startTimeMs,
            values: channel.values,
            end,
            sequence: block.sequence
          });
        }
      }
      header ||= {
        ...recording,
        channels: structuredClone(recording.channels),
        clockMappings: structuredClone(recording.clockMappings),
        streams: []
      };
      signature = key;
      rings = drafts;
      allocated = nextAllocated;
      for (const { ring: r, start, values, end, sequence } of commands) {
        const dt = 1e3 / r.block.sampleRateHz, gap = Math.round((start - (r.origin + (r.firstIndex + r.count) * dt)) / dt);
        if (gap >= r.buffer.length || end >= r.buffer.length) {
          r.head = r.count = r.firstIndex = 0;
          r.origin = start + Math.max(0, end - r.buffer.length) * dt;
        } else for (let i = 0; i < gap; i++) append(r, NaN);
        for (let i = Math.max(0, end - r.buffer.length); i < end; i++) append(r, values[i]);
        r.block.sequence = sequence;
      }
      const last = Math.max(
        -Infinity,
        ...[...rings.values()].filter((r) => r.count).map(
          (r) => r.offset + r.scale * (r.origin + (r.firstIndex + r.count - 1) * 1e3 / r.block.sampleRateHz)
        )
      ), cutoff = last - historyMs;
      const streams = [];
      for (const r of rings.values()) {
        const remove = Math.min(
          r.count,
          Math.max(
            0,
            Math.ceil(
              ((cutoff - r.offset) / r.scale - firstTime(r)) * r.block.sampleRateHz / 1e3 - 1e-7
            )
          )
        );
        r.head = (r.head + remove) % r.buffer.length;
        r.firstIndex += remove;
        r.count -= remove;
        if (!r.count) continue;
        const values = Float64Array.from(
          { length: r.count },
          (_, i) => r.buffer[(r.head + i) % r.buffer.length]
        );
        streams.push({
          ...r.block,
          source: { ...r.block.source },
          startTimeMs: firstTime(r),
          channels: [{ key: r.key, unit: r.unit, values }]
        });
      }
      return {
        ...header,
        channels: structuredClone(header.channels),
        clockMappings: structuredClone(header.clockMappings),
        streams
      };
    }
  };
}
export {
  createPipelineStream
};
