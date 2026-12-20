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
function nextPowerOfTwo(count) {
  integer(count, 1, 1048576, "FFT size");
  return 2 ** Math.ceil(Math.log2(count));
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
function correlateValid(values, template, method = "auto") {
  const n = integer(values.length, 1, 524288, "signal length"), m = integer(template.length, 1, n, "template length");
  if (!["auto", "direct", "fft"].includes(method)) throw new TypeError("Unknown correlation method");
  for (let i = 0; i < n; i++) if (!Number.isFinite(values[i])) throw new RangeError("Correlation samples must be finite; mask gaps before correlation");
  for (let i = 0; i < m; i++) if (!Number.isFinite(template[i])) throw new RangeError("Correlation template must be finite");
  const result = new Float64Array(n - m + 1);
  if (method === "direct" || method === "auto" && n * m < 2e5) {
    for (let i = 0; i < result.length; i++) {
      let sum = 0;
      for (let j = 0; j < m; j++) sum += values[i + j] * template[j];
      result[i] = sum;
    }
    return result;
  }
  const size = nextPowerOfTwo(n + m - 1), a = new Float64Array(size), b = new Float64Array(size);
  for (let i = 0; i < n; i++) a[i] = values[i];
  for (let i = 0; i < m; i++) b[i] = template[m - 1 - i];
  const af = fft(a), bf = fft(b);
  for (let i = 0; i < size; i++) {
    const re = af.real[i] * bf.real[i] - af.imaginary[i] * bf.imaginary[i];
    af.imaginary[i] = af.real[i] * bf.imaginary[i] + af.imaginary[i] * bf.real[i];
    af.real[i] = re;
  }
  const convolution = fft(af.real, af.imaginary, true).real;
  for (let i = 0; i < result.length; i++) result[i] = convolution[i + m - 1];
  return result;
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
function spectralBandPower(spectrum, lowHz, highHz) {
  if (!Number.isFinite(lowHz) || !Number.isFinite(highHz) || lowHz < 0 || highHz <= lowHz || highHz > spectrum.frequenciesHz.at(-1) + 1e-9) throw new RangeError("Invalid spectrum band");
  let total = 0;
  for (let i = 0; i < spectrum.density.length; i++) if (spectrum.frequenciesHz[i] >= lowHz && spectrum.frequenciesHz[i] < highHz) total += spectrum.density[i] * spectrum.binWidthHz;
  return total;
}
export {
  correlateValid,
  fft,
  nextPowerOfTwo,
  spectralBandPower,
  welchSpectrum,
  windowCoefficients
};
