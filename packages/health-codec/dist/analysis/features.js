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

// src/processing/spectrum.ts
function windowCoefficients(count, kind = "hann") {
  integer(count, 1, 1048576, "window length");
  if (!["hann", "hamming", "blackman", "rectangular"].includes(kind)) throw new TypeError("Unknown window");
  return Float64Array.from({ length: count }, (_, i) => {
    if (count === 1 || kind === "rectangular") return 1;
    const x = 2 * Math.PI * i / (count - 1);
    return kind === "hann" ? 0.5 - 0.5 * Math.cos(x) : kind === "hamming" ? 0.54 - 0.46 * Math.cos(x) : 0.42 - 0.5 * Math.cos(x) + 0.08 * Math.cos(2 * x);
  });
}
function fft(realInput, imaginaryInput, inverse = false) {
  const n = integer(realInput.length, 1, 1048576, "FFT size");
  if (n & n - 1 || imaginaryInput && imaginaryInput.length !== n) throw new RangeError("FFT requires matching power-of-two arrays");
  const real = Float64Array.from(realInput), imaginary = imaginaryInput ? Float64Array.from(imaginaryInput) : new Float64Array(n);
  for (let i = 0; i < n; i++) if (!Number.isFinite(real[i]) || !Number.isFinite(imaginary[i])) throw new RangeError("FFT samples must be finite");
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [real[i], real[j]] = [real[j], real[i]];
      [imaginary[i], imaginary[j]] = [imaginary[j], imaginary[i]];
    }
  }
  for (let size = 2; size <= n; size *= 2) {
    const angle = (inverse ? 2 : -2) * Math.PI / size, wr = Math.cos(angle), wi = Math.sin(angle);
    for (let start = 0; start < n; start += size) {
      let ar = 1, ai = 0;
      for (let k = 0; k < size / 2; k++) {
        const a = start + k, b = a + size / 2, br = ar * real[b] - ai * imaginary[b], bi = ar * imaginary[b] + ai * real[b];
        real[b] = real[a] - br;
        imaginary[b] = imaginary[a] - bi;
        real[a] += br;
        imaginary[a] += bi;
        const next = ar * wr - ai * wi;
        ai = ar * wi + ai * wr;
        ar = next;
      }
    }
  }
  if (inverse) for (let i = 0; i < n; i++) {
    real[i] /= n;
    imaginary[i] /= n;
  }
  return { real, imaginary };
}
function welchSpectrum(values, sampleRateHz, options = {}) {
  positive(sampleRateHz, "sampleRateHz");
  integer(values.length, 2, 1048576, "sample count");
  const size = integer(options.segmentSamples ?? 2 ** Math.floor(Math.log2(Math.min(256, values.length))), 2, values.length, "segmentSamples");
  if (size & size - 1) throw new RangeError("Welch segment size must be a power of two");
  const overlap = integer(options.overlapSamples ?? size / 2, 0, size - 1, "overlapSamples"), taper = windowCoefficients(size, options.window), bins = size / 2 + 1;
  const density = new Float64Array(bins), energy = taper.reduce((sum, x) => sum + x * x, 0);
  if (!(energy > 0)) throw new RangeError("Window energy is zero");
  let segments = 0, skippedSegments = 0;
  for (let start = 0; start + size <= values.length; start += size - overlap) {
    let mean = 0, valid = true;
    for (let i = 0; i < size; i++) {
      if (!Number.isFinite(values[start + i])) {
        valid = false;
        break;
      }
      mean += (values[start + i] - mean) / (i + 1);
    }
    if (!valid) {
      skippedSegments++;
      continue;
    }
    const input = Float64Array.from({ length: size }, (_, i) => (values[start + i] - mean) * taper[i]), transformed = fft(input);
    segments++;
    for (let i = 0; i < bins; i++) density[i] += (transformed.real[i] ** 2 + transformed.imaginary[i] ** 2) / (sampleRateHz * energy) * (i === 0 || i === size / 2 ? 1 : 2);
  }
  for (let i = 0; i < bins; i++) density[i] = segments ? density[i] / segments : NaN;
  return { frequenciesHz: Float64Array.from({ length: bins }, (_, i) => i * sampleRateHz / size), density, segments, skippedSegments, binWidthHz: sampleRateHz / size };
}

// src/analysis/features.ts
var eventFeatureNames = ["mean", "standardDeviation", "rms", "peakToPeak", "lineLengthPerSecond", "derivativeRms", "zeroCrossingsPerSecond", "spectralCentroidHz", "lowPowerFraction", "middlePowerFraction", "highPowerFraction"];
function eventFeatures(channels, sampleRateHz) {
  const output = new Float64Array(channels.length * eventFeatureNames.length);
  for (let ch = 0; ch < channels.length; ch++) {
    const values = channels[ch], stats = signalStats(values);
    if (values.length < 8 || stats.invalid) throw new Error("Feature window contains gaps or is too short");
    let length = 0, derivatives = 0, crossings = 0;
    for (let i = 1; i < values.length; i++) {
      const d = values[i] - values[i - 1];
      length += Math.abs(d);
      derivatives += d * d;
      if (values[i] - stats.mean >= 0 !== values[i - 1] - stats.mean >= 0) crossings++;
    }
    const spectrum = welchSpectrum(values, sampleRateHz), power = spectrum.density.reduce((s, v) => s + v, 0);
    let centroid = 0, low = 0, middle = 0, high = 0;
    for (let i = 0; i < spectrum.density.length; i++) {
      const f = spectrum.frequenciesHz[i], p = spectrum.density[i];
      centroid += f * p;
      if (f < 4) low += p;
      else if (f < 12) middle += p;
      else high += p;
    }
    const duration = values.length / sampleRateHz;
    output.set([
      stats.mean,
      Math.sqrt(stats.variance),
      stats.rms,
      stats.max - stats.min,
      length / duration,
      Math.sqrt(derivatives / Math.max(1, values.length - 1)) * sampleRateHz,
      crossings / duration,
      power > 1e-20 ? centroid / power : 0,
      power > 1e-20 ? low / power : 0,
      power > 1e-20 ? middle / power : 0,
      power > 1e-20 ? high / power : 0
    ], ch * eventFeatureNames.length);
  }
  return output;
}
export {
  eventFeatureNames,
  eventFeatures
};
