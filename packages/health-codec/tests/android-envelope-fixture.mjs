import { vibratorFixture } from "./android-vibrator-fixture.mjs";
import { managerFixture } from "./android-manager-fixture.mjs";
/** Wire fixtures only. No Android SDK execution or simulated physical timing. */
export function envelopeFixture(options = {}) {
  const sdk = options.sdk ?? 37,
    sdkFull = options.sdkFull ?? sdk * 100000 + (sdk === 37 ? 2 : 0),
    manager = options.manager ?? false;
  const f = (manager ? managerFixture : vibratorFixture)({
      ...options,
      sdk,
      sdkFull,
    }),
    original = f.bridge.request;
  let opened;
  f.bridge.request = async (method, r) => {
    if (method !== "frequencyProfile" && method !== "presetSupport") {
      const v = await original(method, r);
      if (method === "open") opened = v.session;
      if (method === "close") opened = undefined;
      return v;
    }
    f.calls.push({ method, request: r });
    if (!opened || r.session !== opened) throw { code: 2 };
    const target = manager ? { vibratorId: r.vibratorId } : {};
    if (method === "presetSupport")
      return {
        session: opened,
        ...target,
        presets: r.ids.map((id) =>
          id === 8
            ? { id, supported: false }
            : { id, supported: true, duration: { seconds: 0, nano: 12345678 } },
        ),
      };
    return {
      session: opened,
      ...target,
      nativeTimeMs: (options.clock ?? Date.now)(),
      resonantFrequencyHz: "NaN",
      qFactor: "Infinity",
      envelope: {
        supported: !options.profileNull,
        maxSize: options.profileNull ? 0 : 16,
        minControlPointDurationMs: options.profileNull ? 0 : 20,
        maxControlPointDurationMs: options.profileNull ? 0 : 1000,
        maxDurationMs: options.profileNull ? 0 : 16000,
      },
      profile: options.profileNull
        ? null
        : {
            minFrequencyHz: 100,
            maxFrequencyHz: 250,
            maxOutputAccelerationGs: 1,
            frequenciesOutputAcceleration: [
              { frequencyHz: 100, maxOutputAccelerationGs: 0 },
              { frequencyHz: 200, maxOutputAccelerationGs: 1 },
              { frequencyHz: 250, maxOutputAccelerationGs: 0 },
            ],
            samples: (r.frequenciesHz ?? []).map((frequencyHz) => ({
              frequencyHz,
              outputAccelerationGs: frequencyHz === 150 ? 0.5 : "NaN",
            })),
            ranges: (r.minimumOutputAccelerationsGs ?? []).map(
              (minimumOutputAccelerationGs) => ({
                minimumOutputAccelerationGs,
                frequencyRangeHz:
                  minimumOutputAccelerationGs > 1
                    ? null
                    : { lower: 100, upper: 250 },
              }),
            ),
          },
    };
  };
  return f;
}
export const basicEnvelope = () => ({
  kind: "basic-envelope",
  points: [
    { intensity: 0.5, sharpness: 0, durationMs: 20 },
    { intensity: 0, sharpness: 1, durationMs: 40 },
  ],
});
export const waveformEnvelope = () => ({
  kind: "waveform-envelope",
  initialFrequencyHz: 100,
  points: [
    { amplitude: 0.2, frequencyHz: 100, durationMs: 20 },
    { amplitude: 1, frequencyHz: 200, durationMs: 40 },
  ],
});
export const timeline = () => ({
  kind: "timeline",
  initialEffect: { kind: "one-shot", durationMs: 5, amplitude: -1 },
  elements: [
    { kind: "preset", startTimeMs: 100, id: 1, scale: 0.5 },
    { kind: "envelope", startTimeMs: 200, envelope: basicEnvelope() },
    {
      kind: "events",
      startTimeShiftMs: 500,
      effect: { kind: "predefined", id: 0 },
    },
  ],
  repeat: {
    startTimeMs: 2000,
    effect: { kind: "waveform", timingsMs: [0, 20] },
    cycleDurationMs: 1000,
  },
});
