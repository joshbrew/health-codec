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

// src/processing/time-domain.ts
function detrend(values, mode = "constant") {
  integer(values.length, 0, 1048576, "sample count");
  if (!["constant", "linear"].includes(mode)) throw new TypeError("Unknown detrend mode");
  const output = Float64Array.from(values);
  for (let start = 0; start < values.length; ) {
    if (!Number.isFinite(values[start])) {
      start++;
      continue;
    }
    let end = start + 1;
    while (end < values.length && Number.isFinite(values[end])) end++;
    const count = end - start, center = (count - 1) / 2;
    let mean = 0, numerator = 0, denominator = 0;
    for (let i = start; i < end; i++) mean += (values[i] - mean) / (i - start + 1);
    if (mode === "linear") for (let i = start; i < end; i++) {
      const t = i - start - center;
      numerator += t * (values[i] - mean);
      denominator += t * t;
    }
    const slope = denominator ? numerator / denominator : 0;
    for (let i = start; i < end; i++) output[i] -= mean + slope * (i - start - center);
    start = end;
  }
  return output;
}
function standardize(values) {
  const stats = signalStats(values), sd = Math.sqrt(stats.variance);
  return Float64Array.from(values, (x) => Number.isFinite(x) ? sd > 1e-12 ? (x - stats.mean) / sd : 0 : NaN);
}
function derivative(values, sampleRateHz) {
  positive(sampleRateHz, "sampleRateHz");
  return Float64Array.from(values, (x, i) => i && Number.isFinite(x) && Number.isFinite(values[i - 1]) ? (x - values[i - 1]) * sampleRateHz : NaN);
}
function findPeaks(values, options = {}) {
  const distance = integer(options.minDistanceSamples ?? 1, 1, 1048576, "minDistanceSamples"), radius = integer(options.prominenceRadius ?? 32, 1, 4096, "prominenceRadius");
  const height = options.minHeight ?? -Infinity, prominence = options.minProminence ?? 0;
  if (Number.isNaN(height) || !Number.isFinite(prominence) || prominence < 0) throw new RangeError("Invalid peak threshold");
  const candidates = [];
  for (let i = 1; i < values.length - 1; i++) {
    const value = values[i];
    if (!Number.isFinite(value) || !(value > values[i - 1]) || value < height) continue;
    let end = i;
    while (end + 1 < values.length && values[end + 1] === value) end++;
    if (!(value > values[end + 1])) {
      i = end;
      continue;
    }
    const index = Math.floor((i + end) / 2);
    let left = value, right = value;
    for (let k = i - 1; k >= Math.max(0, i - radius) && Number.isFinite(values[k]); k--) {
      if (values[k] > value) break;
      left = Math.min(left, values[k]);
    }
    for (let k = end + 1; k <= Math.min(values.length - 1, end + radius) && Number.isFinite(values[k]); k++) {
      if (values[k] > value) break;
      right = Math.min(right, values[k]);
    }
    const p = value - Math.max(left, right);
    if (p >= prominence) candidates.push({ index, value, prominence: p });
    i = end;
  }
  candidates.sort((a, b) => b.value - a.value || a.index - b.index);
  const accepted = [], occupied = new Uint8Array(values.length);
  for (const candidate of candidates) {
    if (occupied[candidate.index]) continue;
    accepted.push(candidate);
    occupied.fill(1, Math.max(0, candidate.index - distance + 1), Math.min(values.length, candidate.index + distance));
  }
  return accepted.sort((a, b) => a.index - b.index);
}
export {
  derivative,
  detrend,
  findPeaks,
  standardize
};
