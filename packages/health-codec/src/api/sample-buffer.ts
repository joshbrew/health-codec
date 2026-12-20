/** Each channel in a block shares the same timestamps. Use a separate buffer for each clock or cadence. */
type Numbers =
  | Float32Array
  | Float64Array
  | Int8Array
  | Int16Array
  | Int32Array
  | Uint8Array
  | Uint16Array
  | Uint32Array
  | readonly number[];
export interface SampleChannel {
  readonly key: string;
  readonly unit?: string;
  readonly values: Numbers;
}
export interface SampleBlock {
  readonly clockId: string;
  readonly streamId?: string;
  readonly channels: readonly SampleChannel[];
  /** Explicit milliseconds. Alternatively supply native bridge seconds, or a start and rate. */
  readonly timestampsMs?: Numbers;
  /** Native LSL / BrainFlow BridgeBatch timestamps, in seconds. */
  readonly timestamps?: Float64Array;
  readonly startTimeMs?: number;
  /** Required for evenly spaced blocks. Zero or omitted means unknown for explicit timestamps. */
  readonly sampleRateHz?: number;
}
export interface SamplePoint {
  readonly clockId: string;
  readonly timeMs: number;
  readonly value: number;
  readonly key?: string;
  readonly unit?: string;
}
export interface BufferOptions {
  /** Maximum retained samples per channel. Default 4096. Older samples roll off. */
  readonly capacity?: number;
  /** Hard limit for all ring arrays together. Default 8 MiB. Checked before allocation. */
  readonly maxBytes?: number;
  /** Default float64. Choose float32 to reduce channel memory if the precision is sufficient. */
  readonly precision?: 'float32' | 'float64';
}
export interface ReadOptions {
  /** Resume at a previous batch's nextCursor. Omit to start at the oldest retained sample. */
  readonly cursor?: number;
  readonly limit?: number;
  /** Include times at or after this value, in this buffer's clock. */
  readonly fromMs?: number;
  /** Exclude times at or after this value. */
  readonly toMs?: number;
}
type Values = Float32Array | Float64Array;
export interface SampleBatch {
  readonly clockId?: string;
  readonly streamId?: string;
  readonly timestampsMs: Float64Array;
  /** Nominal rate at each sample. Zero means unknown. No interpolation or clock correction. */
  readonly sampleRatesHz: Float64Array;
  readonly channels: readonly { key: string; unit?: string; values: Values }[];
  readonly count: number;
  readonly nextCursor: number;
  /** Samples overwritten before this reader caught up. Does not include upstream losses. */
  readonly missed: number;
}
function validInt(n: number, max: number, min = 1) {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new RangeError('Invalid recording size or cursor');
  return n;
}
function label(value: string) {
  if (typeof value !== 'string' || !value.length || value.length > 256)
    throw new TypeError('Expected a short channel or clock name');
  return value;
}
function checkArray(input: Numbers, count: number, timestamps = false) {
  if (input.length !== count) throw new RangeError('Sample counts differ');
  if (Array.isArray(input)) {
    for (let i = 0; i < count; i++)
      if (typeof input[i] !== 'number') throw new TypeError('Expected numeric samples');
  } else if (
    !ArrayBuffer.isView(input) ||
    !(input.buffer instanceof ArrayBuffer) ||
    typeof input[0] !== 'number'
  )
    throw new TypeError('Expected numeric samples in an ordinary buffer');
  if (timestamps)
    for (let i = 0; i < count; i++)
      if (!Number.isFinite(input[i])) throw new RangeError('Invalid sample time');
}

/** Fixed memory, one writer, independent readers. No retained input arrays or per-sample objects. */
export function createSampleBuffer(options: BufferOptions = {}) {
  const capacity = validInt(options.capacity ?? 4096, 16_777_216);
  const maxBytes = validInt(options.maxBytes ?? 8 * 1024 * 1024, 256 * 1024 * 1024);
  const precision = options.precision ?? 'float64';
  if (precision !== 'float32' && precision !== 'float64')
    throw new TypeError('Invalid sample precision');
  const ArrayType = precision === 'float32' ? Float32Array : Float64Array;
  const bytesFor = (n: number) => capacity * (16 + n * ArrayType.BYTES_PER_ELEMENT);
  if (bytesFor(1) > maxBytes) throw new RangeError('Recording exceeds maxBytes');
  let clockId: string | undefined, streamId: string | undefined;
  let total = 0,
    lastReversal = -1,
    late = 0;
  let times: Float64Array, rates: Float64Array;
  let columns: { key: string; unit?: string; values: Values }[] = [];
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
      streamId,
    };
  }
  function push(block: SampleBlock | SamplePoint) {
    const point = 'value' in block;
    const channels = point
      ? [{ key: block.key ?? 'value', unit: block.unit, values: [block.value] }]
      : block.channels;
    const id = point ? undefined : block.streamId;
    const hz = point ? 0 : (block.sampleRateHz ?? 0);
    const explicit = point ? undefined : (block.timestampsMs ?? block.timestamps);
    const scale = !point && block.timestamps !== undefined ? 1000 : 1;
    const start = point ? block.timeMs : block.startTimeMs;
    if (
      !Array.isArray(channels) ||
      !channels.length ||
      channels.length > 256 ||
      (columns.length &&
        (columns.length !== channels.length || block.clockId !== clockId || id !== streamId))
    )
      throw new TypeError('Changed recording channels, stream or clock');
    if (bytesFor(channels.length) > maxBytes)
      throw new RangeError('Recording exceeds maxBytes');
    if (
      !Number.isFinite(hz) ||
      hz < 0 ||
      (!point && block.timestampsMs !== undefined && block.timestamps !== undefined)
    )
      throw new RangeError('Invalid sample timing');
    const n = validInt(channels[0].values.length, 1_048_576);
    validInt(total + n, Number.MAX_SAFE_INTEGER);
    if (explicit !== undefined) {
      if (start !== undefined) throw new TypeError('Provide one timestamp format');
      checkArray(explicit, n, true);
      if (scale === 1000)
        for (let i = 0; i < n; i++)
          if (!Number.isFinite(explicit[i] * scale))
            throw new RangeError('Invalid bridge timestamp');
    } else if (
      !Number.isFinite(start) ||
      (!point && (!hz || !Number.isFinite(start! + ((n - 1) * 1000) / hz)))
    )
      throw new RangeError('Expected timestamps or startTimeMs and sampleRateHz');
    for (let i = 0; i < channels.length; i++) {
      const c = channels[i];
      if (columns.length && (columns[i].key !== c.key || columns[i].unit !== c.unit))
        throw new TypeError('Changed channel name, order or unit');
      checkArray(c.values, n);
    }
    if (!columns.length) {
      label(block.clockId);
      if (id !== undefined) label(id);
      if (new Set(channels.map((c) => label(c.key))).size !== channels.length)
        throw new TypeError('Duplicate channel');
      for (const c of channels) if (c.unit !== undefined && c.unit !== '') label(c.unit);
      times = new Float64Array(capacity);
      rates = new Float64Array(capacity);
      columns = channels.map(({ key, unit }) => ({
        key,
        unit,
        values: new ArrayType(capacity),
      }));
      clockId = block.clockId;
      streamId = id;
    }
    // Large packets only write the suffix which survives rollover. Two contiguous
    // copies per column at most, even when the destination wraps.
    const skip = Math.max(0, n - capacity),
      offset = (total + skip) % capacity;
    const first = Math.min(n - skip, capacity - offset);
    for (let c = 0; c < columns.length; c++) {
      const src: Numbers = channels[c].values,
        dst = columns[c].values;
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
      const t = explicit ? explicit[i] * scale : point ? start! : start! + (i * 1000) / hz;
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
  // Arrival order is authoritative, including identical and delayed timestamps.
  function lowerBound(time: number, lo: number, hi: number) {
    while (lo < hi) {
      const mid = lo + Math.floor((hi - lo) / 2);
      if (times[mid % capacity] < time) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }
  function read(query: ReadOptions = {}, reuse?: SampleBatch): SampleBatch {
    const cursor = validInt(query.cursor ?? oldest(), total, 0);
    // A first read before setup completes has no storage to reuse yet.
    if (reuse?.timestampsMs.length === 0) reuse = undefined;
    const limit = validInt(query.limit ?? reuse?.timestampsMs.length ?? capacity, capacity);
    const from = query.fromMs ?? -Infinity,
      to = query.toMs ?? Infinity;
    if (typeof from !== 'number' || typeof to !== 'number' || !(from <= to))
      throw new RangeError('Invalid time window');
    const missed = Math.max(0, oldest() - cursor);
    let pos = cursor + missed,
      end = total;
    const scan = lastReversal > pos && (from !== -Infinity || to !== Infinity);
    if (!scan) {
      if (from !== -Infinity) pos = lowerBound(from, pos, end);
      if (to !== Infinity) end = lowerBound(to, pos, end);
    }
    const length = Math.min(limit, end - pos);
    if (
      reuse &&
      (reuse.timestampsMs.length < limit ||
        reuse.sampleRatesHz.length < limit ||
        reuse.channels.length !== columns.length ||
        reuse.channels.some(
          (c) => c.values.length < limit || !(c.values instanceof ArrayType),
        ))
    )
      throw new RangeError('Reuse a batch of the same size and format');
    const timestampsMs = reuse?.timestampsMs ?? new Float64Array(length);
    const sampleRatesHz = reuse?.sampleRatesHz ?? new Float64Array(length);
    const out = columns.map(({ key, unit }, i) => ({
      key,
      unit,
      values: reuse?.channels[i].values ?? new ArrayType(length),
    }));
    let count = 0;
    if (scan) {
      for (; pos < end && count < limit; pos++) {
        const slot = pos % capacity,
          time = times[slot];
        if (time < from || time >= to) continue;
        timestampsMs[count] = time;
        sampleRatesHz[count] = rates[slot];
        for (let c = 0; c < columns.length; c++)
          out[c].values[count] = columns[c].values[slot];
        count++;
      }
    } else if (length) {
      const slot = pos % capacity,
        first = Math.min(capacity - slot, length);
      const copy = (src: Values, dst: Values) => {
        dst.set(src.subarray(slot, slot + first));
        if (first < length) dst.set(src.subarray(0, length - first), first);
      };
      copy(times, timestampsMs);
      copy(rates, sampleRatesHz);
      for (let c = 0; c < columns.length; c++) copy(columns[c].values, out[c].values);
      count = length;
      pos += length;
    }
    // Exact-sized owned snapshots. Reused arrays instead expose a valid prefix.
    if (!reuse && count < length) for (const c of out) c.values = c.values.slice(0, count);
    return {
      clockId,
      streamId,
      count,
      missed,
      nextCursor: pos === end ? total : pos,
      channels: out,
      timestampsMs: !reuse && count < length ? timestampsMs.slice(0, count) : timestampsMs,
      sampleRatesHz: !reuse && count < length ? sampleRatesHz.slice(0, count) : sampleRatesHz,
    };
  }
  function latest(count: number) {
    validInt(count, capacity);
    return read({ cursor: Math.max(0, total - count) });
  }
  return { push, read, latest, stats };
}

/** Query several signals on the same clock. Keeps their original sampling rates and arrival order. */
export function readHealthWindow<
  T extends Record<string, Pick<ReturnType<typeof createSampleBuffer>, 'read' | 'stats'>>,
>(
  signals: T,
  range: { clockId: string; fromMs: number; toMs: number },
): { [K in keyof T]: SampleBatch } {
  label(range.clockId);
  const result = Object.create(null);
  for (const [key, signal] of Object.entries(signals)) {
    const clock = signal.stats().clockId;
    if (clock !== undefined && clock !== range.clockId)
      throw new RangeError('Clock mismatch for ' + key);
    result[key] = signal.read({ fromMs: range.fromMs, toMs: range.toMs });
  }
  return result;
}
