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

// src/processing/tools.ts
var SampleRing = class {
  constructor(capacity) {
    this.capacity = capacity;
    integer(capacity, 1, 16777216, "capacity");
    this.buffer = new Float64Array(capacity);
  }
  capacity;
  buffer;
  head = 0;
  count = 0;
  get size() {
    return this.count;
  }
  push(values) {
    integer(values.length, 0, this.capacity, "input length");
    if (values.length > this.capacity - this.count) throw new RangeError("Sample ring full");
    for (let i = 0; i < values.length; i++) this.buffer[(this.head + this.count + i) % this.capacity] = values[i];
    this.count += values.length;
  }
  readInto(output) {
    const n = Math.min(output.length, this.count);
    for (let i = 0; i < n; i++) output[i] = this.buffer[(this.head + i) % this.capacity];
    this.head = (this.head + n) % this.capacity;
    this.count -= n;
    return n;
  }
  reset() {
    this.count = this.head = 0;
  }
};
function signalStats(values) {
  let count = 0, invalid = 0, mean = 0, m2 = 0, min = Infinity, max = -Infinity, squareMean = 0;
  for (let i = 0; i < values.length; i++) {
    const x = values[i];
    if (!Number.isFinite(x)) {
      invalid++;
      continue;
    }
    count++;
    const d = x - mean;
    mean += d / count;
    m2 += d * (x - mean);
    squareMean += (x * x - squareMean) / count;
    min = Math.min(min, x);
    max = Math.max(max, x);
  }
  return { count, invalid, mean: count ? mean : NaN, variance: count ? m2 / count : NaN, rms: count ? Math.sqrt(squareMean) : NaN, min: count ? min : NaN, max: count ? max : NaN };
}
function vectorMagnitude(x, y, z) {
  if (x.length !== y.length || y.length !== z.length) throw new RangeError("Axis lengths differ");
  return Float64Array.from({ length: x.length }, (_, i) => Math.hypot(x[i], y[i], z[i]));
}
function readInt24(view, offset, littleEndian = false) {
  const u = littleEndian ? view.getUint8(offset) | view.getUint8(offset + 1) << 8 | view.getUint8(offset + 2) << 16 : view.getUint8(offset) << 16 | view.getUint8(offset + 1) << 8 | view.getUint8(offset + 2);
  return u & 8388608 ? u - 16777216 : u;
}
var FixedFrameDecoder = class {
  constructor(frameBytes) {
    this.frameBytes = frameBytes;
    integer(frameBytes, 1, 1048576, "frameBytes");
    this.buffer = new Uint8Array(frameBytes);
  }
  frameBytes;
  buffer;
  length = 0;
  push(bytes, emit) {
    let offset = 0;
    while (offset < bytes.length) {
      const n = Math.min(this.frameBytes - this.length, bytes.length - offset);
      this.buffer.set(bytes.subarray(offset, offset + n), this.length);
      this.length += n;
      offset += n;
      if (this.length === this.frameBytes) {
        const frame = this.buffer.slice();
        this.length = 0;
        emit(frame);
      }
    }
  }
  reset() {
    this.length = 0;
  }
};
function sampleTime(startTimeMs, sampleIndex, sampleRateHz) {
  finite(startTimeMs, "startTimeMs");
  integer(sampleIndex, 0, Number.MAX_SAFE_INTEGER, "sampleIndex");
  positive(sampleRateHz, "sampleRateHz");
  return finite(startTimeMs + sampleIndex * 1e3 / sampleRateHz, "sample time");
}
export {
  FixedFrameDecoder,
  SampleRing,
  readInt24,
  sampleTime,
  signalStats,
  vectorMagnitude
};
