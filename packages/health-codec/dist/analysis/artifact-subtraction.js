// src/analysis/artifacts.ts
function filterLabeledArtifacts(signal, intervals, options) {
  const { sampleRateHz: fs, startTimeMs: start } = signal, n = signal.values.length;
  const method = options.method ?? "mask", context = options.contextSamples ?? 3, maximum = options.maxInterpolationMs ?? 2e3;
  const through = options.receivedThroughTimeMs ?? start + (n - 1) * 1e3 / fs;
  if (!Number.isFinite(fs) || fs <= 0 || !Number.isFinite(start) || !Number.isFinite(through) || !Number.isInteger(n) || n < 1 || n > 1048576 || !Number.isInteger(context) || context < 1 || context > 1024 || !Number.isFinite(maximum) || maximum < 0 || !["mask", "interpolate"].includes(method)) throw Error("Invalid artifact filter options or sample budget");
  if (intervals.length > 16384) throw Error("Artifact interval budget exceeded");
  const wanted = new Set(options.labels), available = Math.max(0, Math.min(n, Math.floor((through - start) * fs / 1e3 + 1e-8) + 1));
  const selected = intervals.filter((e) => wanted.has(e.label) && e.recordingId === signal.recordingId && e.clockId === signal.clockId && e.channelKeys.includes(signal.channelKey));
  const ranges = selected.map((e) => {
    if (!Number.isFinite(e.startTimeMs) || !Number.isFinite(e.endTimeMs) || e.endTimeMs <= e.startTimeMs) throw Error("Invalid artifact interval");
    return { begin: Math.max(0, Math.ceil((e.startTimeMs - start) * fs / 1e3 - 1e-8)), end: Math.min(available, Math.ceil((e.endTimeMs - start) * fs / 1e3 - 1e-8)), requestedStart: e.startTimeMs, requestedEnd: e.endTimeMs, labels: [e.label] };
  }).filter((r) => r.end > r.begin).sort((a, b) => a.begin - b.begin);
  const merged = [];
  for (const range of ranges) {
    const previous = merged.at(-1);
    if (previous && range.begin <= previous.end) {
      previous.end = Math.max(previous.end, range.end);
      previous.requestedStart = Math.min(previous.requestedStart, range.requestedStart);
      previous.requestedEnd = Math.max(previous.requestedEnd, range.requestedEnd);
      previous.labels = [.../* @__PURE__ */ new Set([...previous.labels, ...range.labels])];
    } else merged.push({ ...range });
  }
  const values = Float64Array.from(signal.values), mask = new Uint8Array(n), replacements = [];
  for (const r of merged) {
    mask.fill(1, r.begin, r.end);
    values.fill(NaN, r.begin, r.end);
  }
  for (const r of merged) {
    const result = { startTimeMs: start + r.begin * 1e3 / fs, endTimeMs: start + r.end * 1e3 / fs, labels: r.labels, status: "masked" };
    replacements.push(result);
    if (method === "mask") {
      result.reason = "mask-requested";
      continue;
    }
    if (r.requestedEnd - r.requestedStart > maximum) {
      result.reason = "too-long";
      continue;
    }
    if (r.end + context > available || r.requestedEnd > through) {
      result.status = "pending";
      result.reason = "missing-context";
      continue;
    }
    if (r.begin < context) {
      result.reason = "missing-context";
      continue;
    }
    const indices = [...Array.from({ length: context }, (_, i) => r.begin - context + i), ...Array.from({ length: context }, (_, i) => r.end + i)];
    if (indices.some((i) => mask[i] || !Number.isFinite(signal.values[i]))) {
      result.reason = "missing-context";
      continue;
    }
    const left = signal.values[r.begin - 1], right = signal.values[r.end], length = r.end - r.begin;
    for (let i = 0; i < length; i++) {
      values[r.begin + i] = left + (right - left) * (i + 1) / (length + 1);
      mask[r.begin + i] = 2;
    }
    result.status = "estimated";
  }
  return { values, mask, replacements };
}

// src/analysis/artifact-subtraction.ts
function validatePair(signal, reference, through) {
  if (signal.clockId !== reference.clockId || signal.recordingId !== reference.recordingId) throw Error("Reference subtraction requires a shared recording and clock");
  for (const s of [signal, reference]) if (!Number.isFinite(s.startTimeMs) || !Number.isFinite(s.sampleRateHz) || s.sampleRateHz <= 0 || !Number.isInteger(s.values.length) || s.values.length < 1 || s.values.length > 1048576) throw Error("Invalid reference signal or sample budget");
  const arrival = through ?? Math.min(...[signal, reference].map((s) => s.startTimeMs + (s.values.length - 1) * 1e3 / s.sampleRateHz));
  if (!Number.isFinite(arrival)) throw Error("Invalid reference arrival boundary");
  return arrival;
}
function sample(s, time, through) {
  const p = (time - s.startTimeMs) * s.sampleRateHz / 1e3, left = Math.floor(p + 1e-8), f = Math.max(0, p - left), right = f > 1e-7 ? left + 1 : left;
  if (left < 0 || right >= s.values.length || s.startTimeMs + right * 1e3 / s.sampleRateHz > through + 1e-7) return NaN;
  return s.values[left] * (1 - f) + s.values[right] * f;
}
var median = (xs) => {
  const sorted = [...xs].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
};
function lagGrid(signal, reference, maximum) {
  if (!Number.isFinite(maximum) || maximum < 0 || maximum > 1e4) throw Error("Invalid reference lag limit");
  const dt = 1e3 / Math.min(signal.sampleRateHz, reference.sampleRateHz), steps = Math.floor(maximum / dt);
  if (steps > 128) throw Error("Reference lag search budget exceeded");
  return Array.from({ length: 2 * steps + 1 }, (_, i) => (i - steps) * dt);
}
function referenceEpisode(signal, reference, begin, end, lag, context, through) {
  const dt = 1e3 / signal.sampleRateHz, time = (i) => signal.startTimeMs + i * dt - lag;
  const left = Array.from({ length: context }, (_, i) => sample(reference, time(begin - 1 - i), through));
  const right = Array.from({ length: context }, (_, i) => sample(reference, time(end + i), through));
  if ([...left, ...right].some((x) => !Number.isFinite(x))) return null;
  const baseline = median([...left, ...right]);
  const xs = Array.from({ length: end - begin }, (_, i) => sample(reference, time(begin + i), through) - baseline);
  return xs.every(Number.isFinite) ? xs : null;
}
function fitArtifactReferenceModel(signal, reference, intervals, options) {
  const through = validatePair(signal, reference, options.receivedThroughTimeMs), context = options.contextSamples ?? 3, minimum = options.minimumEpisodes ?? 3, maximum = options.maxLagMs ?? 1e3;
  if (!Number.isInteger(minimum) || minimum < 3 || minimum > 1024) throw Error("Invalid minimum calibration episodes");
  const lags = lagGrid(signal, reference, maximum);
  const masked = filterLabeledArtifacts(signal, intervals, { labels: options.labels, method: "interpolate", contextSamples: context, maxInterpolationMs: 12e4, receivedThroughTimeMs: through });
  const gains = [];
  let work = 0;
  for (const r of masked.replacements) {
    if (r.status !== "estimated") continue;
    const begin = Math.round((r.startTimeMs - signal.startTimeMs) * signal.sampleRateHz / 1e3), end = Math.round((r.endTimeMs - signal.startTimeMs) * signal.sampleRateHz / 1e3);
    if (end - begin < 8) continue;
    work += (end - begin) * lags.length;
    if (work > 4194304) throw Error("Reference calibration work budget exceeded");
    const ys = Array.from({ length: end - begin }, (_, i) => signal.values[begin + i] - masked.values[begin + i]);
    if (!ys.every(Number.isFinite)) continue;
    const energy = ys.reduce((a, b) => a + b * b, 0);
    let best = Infinity, gain = 0;
    for (const lag of lags) {
      const xs = referenceEpisode(signal, reference, begin, end, lag, context, through);
      if (!xs) continue;
      const xx = xs.reduce((a, b) => a + b * b, 0), xy = xs.reduce((a, b, i) => a + b * ys[i], 0);
      if (xx < 1e-12 || xy <= 0) continue;
      const g = xy / xx, error = xs.reduce((a, b, i) => a + (ys[i] - g * b) ** 2, 0);
      if (error < best) {
        best = error;
        gain = g;
      }
    }
    if (gain > 0 && best < 0.4 * energy) gains.push(gain);
  }
  if (gains.length < minimum) return null;
  const center = median(gains), consistent = gains.filter((g) => g >= 0.5 * center && g <= 1.5 * center);
  if (consistent.length < minimum) return null;
  return { version: 1, signalChannel: signal.channelKey, referenceChannel: reference.channelKey, labels: [...options.labels], gain: median(consistent), calibrationEpisodes: consistent.length, maxLagMs: maximum };
}
function filterReferenceArtifacts(signal, reference, intervals, model, options) {
  const through = validatePair(signal, reference, options.receivedThroughTimeMs);
  if (model.version !== 1 || model.signalChannel !== signal.channelKey || model.referenceChannel !== reference.channelKey || !Number.isFinite(model.gain) || model.gain <= 0 || !Number.isInteger(model.calibrationEpisodes) || model.calibrationEpisodes < 3 || !Array.isArray(model.labels)) throw Error("Invalid or incompatible reference calibration");
  const lags = lagGrid(signal, reference, model.maxLagMs), context = options.contextSamples ?? 3;
  const result = filterLabeledArtifacts(signal, intervals, { ...options, method: "interpolate", receivedThroughTimeMs: through });
  let work = 0;
  for (const r of result.replacements) {
    if (r.status !== "estimated") continue;
    const begin = Math.round((r.startTimeMs - signal.startTimeMs) * signal.sampleRateHz / 1e3), end = Math.round((r.endTimeMs - signal.startTimeMs) * signal.sampleRateHz / 1e3);
    work += (end - begin) * lags.length;
    if (work > 4194304) throw Error("Reference subtraction work budget exceeded");
    let best = Infinity, bestValues = null, bestLag = 0;
    if (r.labels.every((label) => model.labels.includes(label)) && end - begin >= 8) for (const lag of lags) {
      const xs = referenceEpisode(signal, reference, begin, end, lag, context, through);
      if (!xs) continue;
      const ys = xs.map((x, i) => signal.values[begin + i] - model.gain * x);
      if (!ys.every(Number.isFinite)) continue;
      const path = [signal.values[begin - 1], ...ys, signal.values[end]];
      let error = 0;
      for (let i = 1; i + 1 < path.length; i++) error += (path[i - 1] - 2 * path[i] + path[i + 1]) ** 2;
      if (error < best) {
        best = error;
        bestValues = ys;
        bestLag = lag;
      }
    }
    if (!bestValues) {
      result.values.fill(NaN, begin, end);
      result.mask.fill(1, begin, end);
      r.status = "masked";
      r.reason = "missing-reference";
      continue;
    }
    result.values.set(bestValues, begin);
    r.referenceGain = model.gain;
    r.referenceLagMs = bestLag;
  }
  return result;
}
export {
  filterReferenceArtifacts,
  fitArtifactReferenceModel
};
