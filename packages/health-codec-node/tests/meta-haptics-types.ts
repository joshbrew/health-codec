import {
  readMetaHaptic,
  readMetaHapticsAcf,
  createMetaHapticsRenderer,
  MetaHapticsRenderer,
  MetaHapticsError,
} from "health-codec/local/meta-haptics";
import type {
  MetaHapticFile,
  MetaHapticsAcfFile,
  MetaHapticShape,
  MetaHapticsRenderOptions,
} from "health-codec/local/meta-haptics";
const file: MetaHapticFile = {
  version: { major: 1, minor: 0, patch: 0 },
  metadata: { editor: "test", extra: { raw: null } },
  signals: {
    continuous: {
      envelopes: {
        amplitude: [
          { time: 0, amplitude: 0 },
          { time: 1, amplitude: 1, emphasis: { amplitude: 1, frequency: 0.5 } },
        ],
      },
    },
  },
};
const acf: MetaHapticsAcfFile = {
  metadata: { device: "explicit" },
  continuous: {
    gain: 1,
    emphasis_ducking: 0.5,
    frequency_min: 55,
    frequency_max: 200,
  },
  emphasis: {
    gain: 1,
    fade_out_percent: 100,
    frequency_min: { output_frequency: 55, duration_ms: 36.4, shape: "sine" },
    frequency_max: {
      output_frequency: 165,
      duration_ms: 12.1,
      shape: "square",
    },
  },
};
const options: MetaHapticsRenderOptions = {
  clip: readMetaHaptic(file),
  acf: readMetaHapticsAcf(acf),
  mode: "pcm",
  sampleRate: 2000,
};
const r: MetaHapticsRenderer = createMetaHapticsRenderer(options);
const n: number = r.renderInto(new Float32Array(256), 0, 128);
const mode: "pcm" | "amplitude" = r.mode;
const duration: number = r.durationSamples;
const raw: string | null = r.clip.rawText;
const shape: MetaHapticShape = r.acf.file.emphasis.frequency_min.shape;
const freq: number | undefined =
  r.clip.file.signals.continuous.envelopes.frequency?.[0].frequency;
type IsAny<T> = 0 extends 1 & T ? true : false;
type Assert<T extends true> = T;
type Typed = Assert<IsAny<typeof r.clip.file> extends true ? false : true>;
// @ts-expect-error source envelopes stay immutable
r.clip.file.signals.continuous.envelopes.amplitude[0].time = 2;
// @ts-expect-error output is numeric float32, not a generic array
r.renderInto([1, 2]);
// @ts-expect-error mode is an explicit native renderer choice
createMetaHapticsRenderer({ ...options, mode: "audio" });
// @ts-expect-error there is one canonical API, no old alias
r.specific;
const code: "format" | "capacity" | "unsupported" | "input" | "closed" =
  new MetaHapticsError("format").code;
void [n, duration, raw, shape, freq, code];
