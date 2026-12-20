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
export {
  filterLabeledArtifacts
};
