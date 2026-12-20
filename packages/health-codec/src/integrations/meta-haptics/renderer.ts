// Oscillator/ramp equations adapted from Meta Haptics SDK renderer_c (MIT).
// Copyright (c) Meta Platforms, Inc. and affiliates. See NOTICE for the full license.
import { assertAsset, fields, MetaHapticsError } from "./reader.js";
import type {
  MetaHapticShape,
  MetaHapticsRenderOptions,
  MetaHapticClip,
  MetaHapticsAcf,
} from "./types.js";
const f = Math.fround;
class Ramp {
  current = 0;
  target = 0;
  remaining = 0;
  increment = 0;
  set(v: number) {
    this.current = this.target = f(v);
    this.remaining = 0;
  }
  to(v: number, seconds: number, rate: number) {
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
}
function shape(s: MetaHapticShape, phase: number): number {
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
/** Pull-based DSP, usable in Window, dedicated browser workers and Node workers.
 * No platform/native SDK is loaded, no clock/timer is started, and no actuator is touched.
 * Uses float32 oscillator arithmetic and integer sample positions; output is the UNCLIPPED sum.
 * The host must explicitly choose a compatible output route and clipping/gain policy. */
export class MetaHapticsRenderer {
  readonly clip;
  readonly acf;
  readonly mode: "pcm" | "amplitude";
  readonly sampleRate;
  readonly durationSamples;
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
  constructor(options: MetaHapticsRenderOptions) {
    const o = fields(options, ["clip", "acf", "mode", "sampleRate"]);
    assertAsset(o.clip, o.acf);
    if (
      (o.mode !== "pcm" && o.mode !== "amplitude") ||
      typeof o.sampleRate !== "number" ||
      !Number.isSafeInteger(o.sampleRate) ||
      o.sampleRate < 1 ||
      o.sampleRate > 48000
    )
      throw new MetaHapticsError("input");
    this.clip = o.clip as MetaHapticClip;
    this.acf = o.acf as MetaHapticsAcf;
    this.mode = o.mode;
    this.sampleRate = o.sampleRate;
    const env = this.clip.file.signals.continuous.envelopes,
      c = this.acf.file.continuous,
      e = this.acf.file.emphasis;
    if (
      env.amplitude[0].time !== 0 ||
      (env.frequency?.length && env.frequency[0].time !== 0)
    )
      throw new MetaHapticsError("unsupported");
    if (
      this.mode === "pcm" &&
      this.sampleRate <=
        2 * Math.max(c.frequency_max, e.frequency_max.output_frequency)
    )
      throw new MetaHapticsError("input");
    this.durationSamples = Math.ceil(
      this.clip.durationSeconds * this.sampleRate,
    );
    this.#gainStart = f(e.gain);
    this.#gainEnd = f(e.gain * f(1 - f(e.fade_out_percent / 100)));
    this.#durationMin = f(e.frequency_min.duration_ms / 1000);
    this.#durationRange = f(
      f(e.frequency_max.duration_ms - e.frequency_min.duration_ms) / 1000,
    );
    this.#frequencyMin = f(e.frequency_min.output_frequency);
    this.#frequencyRange = f(
      e.frequency_max.output_frequency - e.frequency_min.output_frequency,
    );
    this.#continuousRange = f(c.frequency_max - c.frequency_min);
    this.reset();
    // Public contract cannot be replaced while private DSP state remains live.
    Object.freeze(this);
  }
  get positionSamples(): number {
    return this.#position;
  }
  get done(): boolean {
    return this.#position >= this.durationSamples;
  }
  get closed(): boolean {
    return this.#closed;
  }
  /** Restart at sample zero. No automatic repeat or output. Throws after close. */
  reset(): void {
    if (this.#closed) throw new MetaHapticsError("closed");
    this.#position = this.#ampIndex = this.#freqIndex = 0;
    this.#phase =
      this.#emphasisPhase =
      this.#emphasisIncrement =
      this.#emphasisRemaining =
        0;
    const env = this.clip.file.signals.continuous.envelopes,
      c = this.acf.file.continuous;
    this.#amplitude.set(f(env.amplitude[0].amplitude * c.gain));
    this.#frequency.set(
      f(
        c.frequency_min +
          f((env.frequency?.[0]?.frequency ?? 0.5) * this.#continuousRange),
      ),
    );
    this.#gain.set(0);
    this.#shapeMinGain = 1;
    this.#shapeMaxGain = 0;
  }
  /** Idempotent local cleanup; never sends a hardware stop because this object owns only DSP. */
  close(): void {
    this.#closed = true;
  }
  #emphasis(amplitude: number, frequency: number): void {
    const seconds = f(this.#durationMin + f(frequency * this.#durationRange));
    this.#emphasisRemaining = Math.trunc(f(seconds * this.sampleRate));
    this.#emphasisPhase = 0;
    this.#emphasisIncrement = f(
      f(this.#frequencyMin + f(frequency * this.#frequencyRange)) /
        this.sampleRate,
    );
    this.#gain.set(f(this.#gainStart * amplitude));
    this.#gain.to(f(this.#gainEnd * amplitude), seconds, this.sampleRate);
    this.#shapeMinGain = f(1 - frequency);
    this.#shapeMaxGain = frequency;
  }
  #next(): number {
    const env = this.clip.file.signals.continuous.envelopes,
      c = this.acf.file.continuous;
    const seconds = this.#position / this.sampleRate;
    // Consume all reached points. Last point/retrigger wins at duplicate/sub-sample times.
    while (
      this.#ampIndex < env.amplitude.length &&
      env.amplitude[this.#ampIndex].time <= seconds
    ) {
      const point = env.amplitude[this.#ampIndex++];
      if (point.emphasis)
        this.#emphasis(
          f(point.emphasis.amplitude),
          f(point.emphasis.frequency),
        );
      if (this.#ampIndex < env.amplitude.length) {
        const next = env.amplitude[this.#ampIndex];
        this.#amplitude.to(
          f(f(next.amplitude) * c.gain),
          next.time - seconds,
          this.sampleRate,
        );
      }
    }
    const freq = env.frequency;
    while (
      freq &&
      this.#freqIndex < freq.length &&
      freq[this.#freqIndex].time <= seconds
    ) {
      this.#freqIndex++;
      if (this.#freqIndex < freq.length) {
        const next = freq[this.#freqIndex];
        this.#frequency.to(
          f(c.frequency_min + f(f(next.frequency) * this.#continuousRange)),
          next.time - seconds,
          this.sampleRate,
        );
      }
    }
    const active = this.#emphasisRemaining > 0;
    let continuous = f(
      this.#amplitude.next() * (active ? c.emphasis_ducking : 1),
    );
    if (this.mode === "pcm") {
      const hz = this.#frequency.next(),
        phase = this.#phase;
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
        const phase = this.#emphasisPhase,
          e = this.acf.file.emphasis;
        this.#emphasisPhase = f(phase + this.#emphasisIncrement);
        if (this.#emphasisPhase >= 1)
          this.#emphasisPhase = f(this.#emphasisPhase - 1);
        emphasis = f(
          f(
            f(shape(e.frequency_min.shape, phase) * this.#shapeMinGain) +
              f(shape(e.frequency_max.shape, phase) * this.#shapeMaxGain),
          ) * gain,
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
  renderInto(
    target: Float32Array,
    offset = 0,
    count = target.length - offset,
  ): number {
    if (this.#closed) throw new MetaHapticsError("closed");
    if (
      !(target instanceof Float32Array) ||
      !Number.isSafeInteger(offset) ||
      !Number.isSafeInteger(count) ||
      offset < 0 ||
      count < 0 ||
      count > 65536 ||
      offset > target.length - count
    )
      throw new MetaHapticsError("input");
    const n = Math.min(count, this.durationSamples - this.#position);
    for (let i = 0; i < n; i++) target[offset + i] = this.#next();
    return n;
  }
}
/** Minimal render setup; use in your existing output callback/worker rather than an idle polling loop. */
export function createMetaHapticsRenderer(
  options: MetaHapticsRenderOptions,
): MetaHapticsRenderer {
  return new MetaHapticsRenderer(options);
}
