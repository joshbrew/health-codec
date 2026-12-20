// src/api/sample-buffer.ts
function validInt(n, max, min = 1) {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new RangeError("Invalid recording size or cursor");
  return n;
}
function label(value) {
  if (typeof value !== "string" || !value.length || value.length > 256)
    throw new TypeError("Expected a short channel or clock name");
  return value;
}
function checkArray(input, count, timestamps = false) {
  if (input.length !== count) throw new RangeError("Sample counts differ");
  if (Array.isArray(input)) {
    for (let i = 0; i < count; i++)
      if (typeof input[i] !== "number") throw new TypeError("Expected numeric samples");
  } else if (!ArrayBuffer.isView(input) || !(input.buffer instanceof ArrayBuffer) || typeof input[0] !== "number")
    throw new TypeError("Expected numeric samples in an ordinary buffer");
  if (timestamps) {
    for (let i = 0; i < count; i++)
      if (!Number.isFinite(input[i])) throw new RangeError("Invalid sample time");
  }
}
function createSampleBuffer(options = {}) {
  const capacity = validInt(options.capacity ?? 4096, 16777216);
  const maxBytes = validInt(options.maxBytes ?? 8 * 1024 * 1024, 256 * 1024 * 1024);
  const precision = options.precision ?? "float64";
  if (precision !== "float32" && precision !== "float64")
    throw new TypeError("Invalid sample precision");
  const ArrayType = precision === "float32" ? Float32Array : Float64Array;
  const bytesFor = (n) => capacity * (16 + n * ArrayType.BYTES_PER_ELEMENT);
  if (bytesFor(1) > maxBytes) throw new RangeError("Recording exceeds maxBytes");
  let clockId, streamId;
  let total = 0, lastReversal = -1, late = 0;
  let times, rates;
  let columns = [];
  const oldest = () => Math.max(0, total - capacity);
  function stats() {
    return {
      capacity,
      count: Math.min(total, capacity),
      total,
      overwritten: oldest(),
      outOfOrder: late,
      bytes: columns.length ? bytesFor(columns.length) : 0,
      clockId,
      streamId
    };
  }
  function push(block) {
    const point = "value" in block;
    const channels = point ? [{ key: block.key ?? "value", unit: block.unit, values: [block.value] }] : block.channels;
    const id = point ? void 0 : block.streamId;
    const hz = point ? 0 : block.sampleRateHz ?? 0;
    const explicit = point ? void 0 : block.timestampsMs ?? block.timestamps;
    const scale = !point && block.timestamps !== void 0 ? 1e3 : 1;
    const start = point ? block.timeMs : block.startTimeMs;
    if (!Array.isArray(channels) || !channels.length || channels.length > 256 || columns.length && (columns.length !== channels.length || block.clockId !== clockId || id !== streamId))
      throw new TypeError("Changed recording channels, stream or clock");
    if (bytesFor(channels.length) > maxBytes)
      throw new RangeError("Recording exceeds maxBytes");
    if (!Number.isFinite(hz) || hz < 0 || !point && block.timestampsMs !== void 0 && block.timestamps !== void 0)
      throw new RangeError("Invalid sample timing");
    const n = validInt(channels[0].values.length, 1048576);
    validInt(total + n, Number.MAX_SAFE_INTEGER);
    if (explicit !== void 0) {
      if (start !== void 0) throw new TypeError("Provide one timestamp format");
      checkArray(explicit, n, true);
      if (scale === 1e3) {
        for (let i = 0; i < n; i++)
          if (!Number.isFinite(explicit[i] * scale))
            throw new RangeError("Invalid bridge timestamp");
      }
    } else if (!Number.isFinite(start) || !point && (!hz || !Number.isFinite(start + (n - 1) * 1e3 / hz)))
      throw new RangeError("Expected timestamps or startTimeMs and sampleRateHz");
    for (let i = 0; i < channels.length; i++) {
      const c = channels[i];
      if (columns.length && (columns[i].key !== c.key || columns[i].unit !== c.unit))
        throw new TypeError("Changed channel name, order or unit");
      checkArray(c.values, n);
    }
    if (!columns.length) {
      label(block.clockId);
      if (id !== void 0) label(id);
      if (new Set(channels.map((c) => label(c.key))).size !== channels.length)
        throw new TypeError("Duplicate channel");
      for (const c of channels) if (c.unit !== void 0 && c.unit !== "") label(c.unit);
      times = new Float64Array(capacity);
      rates = new Float64Array(capacity);
      columns = channels.map(({ key, unit }) => ({
        key,
        unit,
        values: new ArrayType(capacity)
      }));
      clockId = block.clockId;
      streamId = id;
    }
    const skip = Math.max(0, n - capacity), offset = (total + skip) % capacity;
    const first = Math.min(n - skip, capacity - offset);
    for (let c = 0; c < columns.length; c++) {
      const src = channels[c].values, dst = columns[c].values;
      if (ArrayBuffer.isView(src)) {
        if (!skip && first === n) dst.set(src, offset);
        else {
          dst.set(src.subarray(skip, skip + first), offset);
          if (skip + first < n) dst.set(src.subarray(skip + first));
        }
      } else for (let i = skip; i < n; i++) dst[(total + i) % capacity] = src[i];
    }
    let previous = total ? times[(total - 1) % capacity] : -Infinity;
    for (let i = skip; i < n; i++) {
      const t = explicit ? explicit[i] * scale : point ? start : start + i * 1e3 / hz;
      if (t < previous) {
        lastReversal = total + i;
        late++;
      }
      const at = (total + i) % capacity;
      times[at] = t;
      rates[at] = hz;
      previous = t;
    }
    total += n;
    return total;
  }
  function lowerBound(time, lo, hi) {
    while (lo < hi) {
      const mid = lo + Math.floor((hi - lo) / 2);
      if (times[mid % capacity] < time) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }
  function read(query = {}, reuse) {
    const cursor = validInt(query.cursor ?? oldest(), total, 0);
    if (reuse?.timestampsMs.length === 0) reuse = void 0;
    const limit = validInt(query.limit ?? reuse?.timestampsMs.length ?? capacity, capacity);
    const from = query.fromMs ?? -Infinity, to = query.toMs ?? Infinity;
    if (typeof from !== "number" || typeof to !== "number" || !(from <= to))
      throw new RangeError("Invalid time window");
    const missed = Math.max(0, oldest() - cursor);
    let pos = cursor + missed, end = total;
    const scan = lastReversal > pos && (from !== -Infinity || to !== Infinity);
    if (!scan) {
      if (from !== -Infinity) pos = lowerBound(from, pos, end);
      if (to !== Infinity) end = lowerBound(to, pos, end);
    }
    const length = Math.min(limit, end - pos);
    if (reuse && (reuse.timestampsMs.length < limit || reuse.sampleRatesHz.length < limit || reuse.channels.length !== columns.length || reuse.channels.some(
      (c) => c.values.length < limit || !(c.values instanceof ArrayType)
    )))
      throw new RangeError("Reuse a batch of the same size and format");
    const timestampsMs = reuse?.timestampsMs ?? new Float64Array(length);
    const sampleRatesHz = reuse?.sampleRatesHz ?? new Float64Array(length);
    const out = columns.map(({ key, unit }, i) => ({
      key,
      unit,
      values: reuse?.channels[i].values ?? new ArrayType(length)
    }));
    let count = 0;
    if (scan) {
      for (; pos < end && count < limit; pos++) {
        const slot = pos % capacity, time = times[slot];
        if (time < from || time >= to) continue;
        timestampsMs[count] = time;
        sampleRatesHz[count] = rates[slot];
        for (let c = 0; c < columns.length; c++)
          out[c].values[count] = columns[c].values[slot];
        count++;
      }
    } else if (length) {
      const slot = pos % capacity, first = Math.min(capacity - slot, length);
      const copy = (src, dst) => {
        dst.set(src.subarray(slot, slot + first));
        if (first < length) dst.set(src.subarray(0, length - first), first);
      };
      copy(times, timestampsMs);
      copy(rates, sampleRatesHz);
      for (let c = 0; c < columns.length; c++) copy(columns[c].values, out[c].values);
      count = length;
      pos += length;
    }
    if (!reuse && count < length) for (const c of out) c.values = c.values.slice(0, count);
    return {
      clockId,
      streamId,
      count,
      missed,
      nextCursor: pos === end ? total : pos,
      channels: out,
      timestampsMs: !reuse && count < length ? timestampsMs.slice(0, count) : timestampsMs,
      sampleRatesHz: !reuse && count < length ? sampleRatesHz.slice(0, count) : sampleRatesHz
    };
  }
  function latest(count) {
    validInt(count, capacity);
    return read({ cursor: Math.max(0, total - count) });
  }
  return { push, read, latest, stats };
}
function readHealthWindow(signals, range) {
  label(range.clockId);
  const result = /* @__PURE__ */ Object.create(null);
  for (const [key, signal] of Object.entries(signals)) {
    const clock = signal.stats().clockId;
    if (clock !== void 0 && clock !== range.clockId)
      throw new RangeError("Clock mismatch for " + key);
    result[key] = signal.read({ fromMs: range.fromMs, toMs: range.toMs });
  }
  return result;
}
export {
  createSampleBuffer,
  readHealthWindow
};
