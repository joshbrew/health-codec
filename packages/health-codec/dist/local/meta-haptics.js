// src/files/binary.ts
var HealthImportError = class extends Error {
  constructor(code, offset = 0) {
    super(`Health file import failed: ${code} at ${offset}`);
    this.code = code;
    this.offset = offset;
    this.name = "HealthImportError";
  }
  code;
  offset;
};
function utf8Length(text) {
  let length = 0;
  for (const c of text) {
    const n = c.codePointAt(0);
    if (n >= 55296 && n <= 57343) throw new HealthImportError("format");
    length += n < 128 ? 1 : n < 2048 ? 2 : n < 65536 ? 3 : 4;
  }
  return length;
}

// src/files/json.ts
function parseBoundedJson(text, maxValues2, maxDepth, error2, options) {
  let at = 0, count = 0;
  const fail = () => {
    throw error2("format");
  };
  const ws = () => {
    while (at < text.length && " \r\n	".includes(text[at])) at++;
  };
  const charge = () => {
    if (++count > maxValues2) throw error2("capacity");
  };
  const string = () => {
    const start = at++;
    let escaped = false;
    while (at < text.length) {
      const c = text[at++];
      if (!escaped && c === '"') {
        try {
          const s = JSON.parse(text.slice(start, at));
          utf8Length(s);
          return s;
        } catch {
          return fail();
        }
      }
      if (!escaped && c === "\\") escaped = true;
      else escaped = false;
    }
    return fail();
  };
  const numeric = /-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?/y;
  const read = (depth) => {
    if (depth > maxDepth) throw error2("capacity");
    charge();
    ws();
    const c = text[at];
    if (c === '"') return string();
    if (options?.nonFinite === "number")
      for (const [token, value2] of [
        ["NaN", NaN],
        ["Infinity", Infinity],
        ["-Infinity", -Infinity]
      ]) {
        if (text.startsWith(token, at)) {
          at += token.length;
          return value2;
        }
      }
    if (c === "{" || c === "[") {
      const object = c === "{", result = object ? /* @__PURE__ */ Object.create(null) : [];
      at++;
      ws();
      if (text[at] === (object ? "}" : "]")) {
        at++;
        return Object.freeze(result);
      }
      while (true) {
        if (object) {
          if (text[at] !== '"') return fail();
          charge();
          const k = string();
          ws();
          if (text[at++] !== ":" || Object.hasOwn(result, k)) return fail();
          result[k] = read(depth + 1);
        } else result.push(read(depth + 1));
        ws();
        const next = text[at++];
        if (next === (object ? "}" : "]")) return Object.freeze(result);
        if (next !== ",") return fail();
        ws();
      }
    }
    for (const [token, value2] of [
      ["true", true],
      ["false", false],
      ["null", null]
    ])
      if (text.startsWith(token, at)) {
        at += token.length;
        return value2;
      }
    numeric.lastIndex = at;
    const m = numeric.exec(text);
    if (!m) return fail();
    at = numeric.lastIndex;
    const n = Number(m[0]);
    if (!Number.isFinite(n) || Number.isInteger(n) && !Number.isSafeInteger(n) && options?.unsafeIntegers !== "number") {
      if (options?.unsafeIntegers === "bigint" && /^-?\d+$/.test(m[0])) {
        if (m[0].length > 4096) throw error2("capacity");
        return BigInt(m[0]);
      }
      return fail();
    }
    const [mantissa, exponent = "0"] = m[0].toLowerCase().split("e"), digits = mantissa.replace("-", "").replace(".", ""), scale = Number(exponent) - (mantissa.split(".")[1]?.length ?? 0);
    if (Number.isInteger(n) && scale < 0) {
      const tail = -scale;
      if (tail > digits.length ? !/^0+$/.test(digits) : !/^0*$/.test(digits.slice(-tail)))
        return fail();
    }
    return n;
  };
  const value = read(0);
  ws();
  if (at !== text.length) return fail();
  return value;
}

// src/local/haptics-request.ts
function hapticsFields(input2, keys, error2) {
  if (!input2 || typeof input2 !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(input2)))
    throw error2();
  const out = /* @__PURE__ */ Object.create(null);
  for (const key of Reflect.ownKeys(input2)) {
    const d = Object.getOwnPropertyDescriptor(input2, key);
    if (typeof key !== "string" || !keys.includes(key) || !d.enumerable || !("value" in d))
      throw error2();
    out[key] = d.value;
  }
  return out;
}

// src/integrations/meta-haptics/reader.ts
var MetaHapticsError = class extends Error {
  constructor(code) {
    super("Meta haptics: " + code);
    this.code = code;
    this.name = "MetaHapticsError";
  }
  code;
};
var error = () => new MetaHapticsError("format");
var fields = (v, keys) => hapticsFields(v, keys, error);
var clips = /* @__PURE__ */ new WeakSet();
var acfs = /* @__PURE__ */ new WeakSet();
var maxValues = 1048576;
var maxText = 4194304;
var maxPoints = 131072;
function scalar(v, min, max) {
  if (typeof v !== "number" || !Number.isFinite(v) || v < min || v > max)
    throw error();
  return v;
}
function snapshot(value) {
  let count = 0;
  const take = (v, depth) => {
    if (++count > maxValues || depth > 16)
      throw new MetaHapticsError("capacity");
    if (v === null || typeof v === "boolean") return v;
    if (typeof v === "number")
      return scalar(v, -Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER);
    if (typeof v === "string") {
      if ((count += v.length) > maxValues)
        throw new MetaHapticsError("capacity");
      for (let i = 0; i < v.length; i++) {
        const c = v.charCodeAt(i);
        if (c >= 55296 && c <= 56319) {
          const next = v.charCodeAt(++i);
          if (!(next >= 56320 && next <= 57343)) throw error();
        } else if (c >= 56320 && c <= 57343) throw error();
      }
      return v;
    }
    if (!v || typeof v !== "object") throw error();
    if (Array.isArray(v)) {
      const length = Object.getOwnPropertyDescriptor(v, "length")?.value;
      if (!Number.isSafeInteger(length) || length > maxValues || Reflect.ownKeys(v).length !== length + 1)
        throw error();
      const out2 = [];
      for (let i = 0; i < length; i++) {
        const d = Object.getOwnPropertyDescriptor(v, String(i));
        if (!d || !d.enumerable || !("value" in d)) throw error();
        out2.push(take(d.value, depth + 1));
      }
      return Object.freeze(out2);
    }
    if (![Object.prototype, null].includes(Object.getPrototypeOf(v)))
      throw error();
    const out = /* @__PURE__ */ Object.create(null);
    for (const key of Reflect.ownKeys(v)) {
      const d = Object.getOwnPropertyDescriptor(v, key);
      if (typeof key !== "string" || !d.enumerable || !("value" in d))
        throw error();
      take(key, depth + 1);
      out[key] = take(d.value, depth + 1);
    }
    return Object.freeze(out);
  };
  return take(value, 0);
}
function input(v) {
  if (typeof v === "string") {
    if (v.length > maxText) throw new MetaHapticsError("capacity");
    return {
      value: snapshot(
        parseBoundedJson(v, maxValues, 16, (c) => new MetaHapticsError(c))
      ),
      rawText: v
    };
  }
  return { value: snapshot(v), rawText: null };
}
function readMetaHaptic(v) {
  const { value, rawText } = input(v), root = fields(value, ["version", "metadata", "signals"]);
  const version = fields(root.version, ["major", "minor", "patch"]);
  if (version.major !== 1 || version.minor !== 0 || version.patch !== 0)
    throw new MetaHapticsError("unsupported");
  const metadata = root.metadata;
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata))
    throw error();
  for (const key of ["author", "editor", "source", "project", "description"])
    if (Object.hasOwn(metadata, key) && typeof metadata[key] !== "string")
      throw error();
  if (Object.hasOwn(metadata, "tags")) {
    const tags = metadata.tags;
    if (!Array.isArray(tags) || tags.some((t) => typeof t !== "string"))
      throw error();
  }
  const signals = fields(root.signals, ["continuous"]), continuous = fields(signals.continuous, ["envelopes"]);
  const env = fields(continuous.envelopes, ["amplitude", "frequency"]);
  if (!Array.isArray(env.amplitude) || env.amplitude.length < 2) throw error();
  if (env.frequency !== void 0 && !Array.isArray(env.frequency))
    throw error();
  const freq = env.frequency ?? [];
  if (env.amplitude.length + freq.length > maxPoints)
    throw new MetaHapticsError("capacity");
  let previous = -1, emphasisCount = 0;
  for (const point of env.amplitude) {
    const p = fields(point, ["time", "amplitude", "emphasis"]), t = scalar(p.time, 0, 3600), a = scalar(p.amplitude, 0, 1);
    if (t < previous) throw error();
    previous = t;
    if (p.emphasis !== void 0) {
      const e = fields(p.emphasis, ["amplitude", "frequency"]);
      scalar(e.amplitude, a, 1);
      scalar(e.frequency, 0, 1);
      emphasisCount++;
    }
  }
  const first = env.amplitude[0].time;
  if (previous <= first) throw error();
  const duration = previous;
  previous = -1;
  for (const point of freq) {
    const p = fields(point, ["time", "frequency"]), t = scalar(p.time, 0, duration);
    scalar(p.frequency, 0, 1);
    if (t < previous) throw error();
    previous = t;
  }
  const clip = Object.freeze({
    file: value,
    rawText,
    durationSeconds: duration,
    emphasisCount
  });
  clips.add(clip);
  return clip;
}
function readMetaHapticsAcf(v) {
  const { value, rawText } = input(v), root = fields(value, ["metadata", "continuous", "emphasis"]);
  if (!root.metadata || typeof root.metadata !== "object" || Array.isArray(root.metadata))
    throw error();
  const c = fields(root.continuous, [
    "gain",
    "emphasis_ducking",
    "frequency_min",
    "frequency_max"
  ]);
  scalar(c.gain, 0, 1);
  scalar(c.emphasis_ducking, 0, 1);
  scalar(c.frequency_max, scalar(c.frequency_min, 0, 24e3), 24e3);
  const e = fields(root.emphasis, [
    "gain",
    "fade_out_percent",
    "frequency_min",
    "frequency_max"
  ]);
  scalar(e.gain, 0, 1);
  scalar(e.fade_out_percent, 0, 100);
  let previous = 0;
  for (const name of ["frequency_min", "frequency_max"]) {
    const p = fields(e[name], ["output_frequency", "duration_ms", "shape"]);
    previous = scalar(p.output_frequency, previous, 24e3);
    scalar(p.duration_ms, 0, 6e4);
    if (!["saw", "sine", "square", "triangle"].includes(p.shape))
      throw error();
  }
  const acf = Object.freeze({
    file: value,
    rawText
  });
  acfs.add(acf);
  return acf;
}
function assertAsset(clip, acf) {
  if (!clip || typeof clip !== "object" || !clips.has(clip) || !acf || typeof acf !== "object" || !acfs.has(acf))
    throw new MetaHapticsError("input");
}

// src/integrations/meta-haptics/renderer.ts
var f = Math.fround;
var Ramp = class {
  current = 0;
  target = 0;
  remaining = 0;
  increment = 0;
  set(v) {
    this.current = this.target = f(v);
    this.remaining = 0;
  }
  to(v, seconds, rate) {
    this.target = f(v);
    const n = f(f(seconds) * rate);
    if (n <= 1 || Math.abs(f(this.current - this.target)) < 1e-6)
      this.set(this.target);
    else {
      this.remaining = f(n - 1);
      this.increment = f(f(this.target - this.current) / this.remaining);
    }
  }
  next() {
    const result = this.current;
    if (this.remaining >= 1) {
      this.remaining = f(this.remaining - 1);
      this.current = f(this.target - f(this.remaining * this.increment));
    } else this.current = this.target;
    return result;
  }
};
function shape(s, phase) {
  switch (s) {
    case "saw":
      return f(1 + f(-2 * phase));
    case "sine":
      return f(Math.sin(f(f(2 * f(Math.PI)) * phase)));
    case "square":
      return phase < 0.5 ? 1 : -1;
    case "triangle":
      return f(1 - Math.abs(f(2 - Math.abs(f(3 - f(4 * phase))))));
  }
}
var MetaHapticsRenderer = class {
  clip;
  acf;
  mode;
  sampleRate;
  durationSamples;
  #position = 0;
  #closed = false;
  #ampIndex = 0;
  #freqIndex = 0;
  #amplitude = new Ramp();
  #frequency = new Ramp();
  #gain = new Ramp();
  #phase = 0;
  #emphasisPhase = 0;
  #emphasisIncrement = 0;
  #emphasisRemaining = 0;
  #shapeMinGain = 1;
  #shapeMaxGain = 0;
  #gainStart;
  #gainEnd;
  #durationMin;
  #durationRange;
  #frequencyMin;
  #frequencyRange;
  #continuousRange;
  constructor(options) {
    const o = fields(options, ["clip", "acf", "mode", "sampleRate"]);
    assertAsset(o.clip, o.acf);
    if (o.mode !== "pcm" && o.mode !== "amplitude" || typeof o.sampleRate !== "number" || !Number.isSafeInteger(o.sampleRate) || o.sampleRate < 1 || o.sampleRate > 48e3)
      throw new MetaHapticsError("input");
    this.clip = o.clip;
    this.acf = o.acf;
    this.mode = o.mode;
    this.sampleRate = o.sampleRate;
    const env = this.clip.file.signals.continuous.envelopes, c = this.acf.file.continuous, e = this.acf.file.emphasis;
    if (env.amplitude[0].time !== 0 || env.frequency?.length && env.frequency[0].time !== 0)
      throw new MetaHapticsError("unsupported");
    if (this.mode === "pcm" && this.sampleRate <= 2 * Math.max(c.frequency_max, e.frequency_max.output_frequency))
      throw new MetaHapticsError("input");
    this.durationSamples = Math.ceil(
      this.clip.durationSeconds * this.sampleRate
    );
    this.#gainStart = f(e.gain);
    this.#gainEnd = f(e.gain * f(1 - f(e.fade_out_percent / 100)));
    this.#durationMin = f(e.frequency_min.duration_ms / 1e3);
    this.#durationRange = f(
      f(e.frequency_max.duration_ms - e.frequency_min.duration_ms) / 1e3
    );
    this.#frequencyMin = f(e.frequency_min.output_frequency);
    this.#frequencyRange = f(
      e.frequency_max.output_frequency - e.frequency_min.output_frequency
    );
    this.#continuousRange = f(c.frequency_max - c.frequency_min);
    this.reset();
    Object.freeze(this);
  }
  get positionSamples() {
    return this.#position;
  }
  get done() {
    return this.#position >= this.durationSamples;
  }
  get closed() {
    return this.#closed;
  }
  /** Restart at sample zero. No automatic repeat or output. Throws after close. */
  reset() {
    if (this.#closed) throw new MetaHapticsError("closed");
    this.#position = this.#ampIndex = this.#freqIndex = 0;
    this.#phase = this.#emphasisPhase = this.#emphasisIncrement = this.#emphasisRemaining = 0;
    const env = this.clip.file.signals.continuous.envelopes, c = this.acf.file.continuous;
    this.#amplitude.set(f(env.amplitude[0].amplitude * c.gain));
    this.#frequency.set(
      f(
        c.frequency_min + f((env.frequency?.[0]?.frequency ?? 0.5) * this.#continuousRange)
      )
    );
    this.#gain.set(0);
    this.#shapeMinGain = 1;
    this.#shapeMaxGain = 0;
  }
  /** Idempotent local cleanup; never sends a hardware stop because this object owns only DSP. */
  close() {
    this.#closed = true;
  }
  #emphasis(amplitude, frequency) {
    const seconds = f(this.#durationMin + f(frequency * this.#durationRange));
    this.#emphasisRemaining = Math.trunc(f(seconds * this.sampleRate));
    this.#emphasisPhase = 0;
    this.#emphasisIncrement = f(
      f(this.#frequencyMin + f(frequency * this.#frequencyRange)) / this.sampleRate
    );
    this.#gain.set(f(this.#gainStart * amplitude));
    this.#gain.to(f(this.#gainEnd * amplitude), seconds, this.sampleRate);
    this.#shapeMinGain = f(1 - frequency);
    this.#shapeMaxGain = frequency;
  }
  #next() {
    const env = this.clip.file.signals.continuous.envelopes, c = this.acf.file.continuous;
    const seconds = this.#position / this.sampleRate;
    while (this.#ampIndex < env.amplitude.length && env.amplitude[this.#ampIndex].time <= seconds) {
      const point = env.amplitude[this.#ampIndex++];
      if (point.emphasis)
        this.#emphasis(
          f(point.emphasis.amplitude),
          f(point.emphasis.frequency)
        );
      if (this.#ampIndex < env.amplitude.length) {
        const next = env.amplitude[this.#ampIndex];
        this.#amplitude.to(
          f(f(next.amplitude) * c.gain),
          next.time - seconds,
          this.sampleRate
        );
      }
    }
    const freq = env.frequency;
    while (freq && this.#freqIndex < freq.length && freq[this.#freqIndex].time <= seconds) {
      this.#freqIndex++;
      if (this.#freqIndex < freq.length) {
        const next = freq[this.#freqIndex];
        this.#frequency.to(
          f(c.frequency_min + f(f(next.frequency) * this.#continuousRange)),
          next.time - seconds,
          this.sampleRate
        );
      }
    }
    const active = this.#emphasisRemaining > 0;
    let continuous = f(
      this.#amplitude.next() * (active ? c.emphasis_ducking : 1)
    );
    if (this.mode === "pcm") {
      const hz = this.#frequency.next(), phase = this.#phase;
      this.#phase = f(this.#phase + f(hz / this.sampleRate));
      if (this.#phase >= 1) this.#phase = f(this.#phase - 1);
      continuous = f(continuous * f(Math.sin(f(f(phase * 2) * f(Math.PI)))));
    }
    let emphasis = 0;
    if (active) {
      this.#emphasisRemaining--;
      const gain = this.#gain.next();
      if (this.mode === "amplitude") emphasis = gain;
      else {
        const phase = this.#emphasisPhase, e = this.acf.file.emphasis;
        this.#emphasisPhase = f(phase + this.#emphasisIncrement);
        if (this.#emphasisPhase >= 1)
          this.#emphasisPhase = f(this.#emphasisPhase - 1);
        emphasis = f(
          f(
            f(shape(e.frequency_min.shape, phase) * this.#shapeMinGain) + f(shape(e.frequency_max.shape, phase) * this.#shapeMaxGain)
          ) * gain
        );
      }
    }
    this.#position++;
    return f(continuous + emphasis);
  }
  /** Fill at most 65536 caller-owned float32 samples, returning the number written (0 at EOF).
   * Unwritten cells are unchanged. No sample-loop allocations; block size cannot alter the clock.
   * Duplicate or sub-sample events are applied in source order, with last retrigger winning.
   * No transient tail is added beyond the amplitude envelope. Output can exceed +/-1.
   * Transfer a separate buffer to downstream workers; this object never retains the target. */
  renderInto(target, offset = 0, count = target.length - offset) {
    if (this.#closed) throw new MetaHapticsError("closed");
    if (!(target instanceof Float32Array) || !Number.isSafeInteger(offset) || !Number.isSafeInteger(count) || offset < 0 || count < 0 || count > 65536 || offset > target.length - count)
      throw new MetaHapticsError("input");
    const n = Math.min(count, this.durationSamples - this.#position);
    for (let i = 0; i < n; i++) target[offset + i] = this.#next();
    return n;
  }
};
function createMetaHapticsRenderer(options) {
  return new MetaHapticsRenderer(options);
}
export {
  MetaHapticsError,
  MetaHapticsRenderer,
  createMetaHapticsRenderer,
  readMetaHaptic,
  readMetaHapticsAcf
};
