# Android envelopes, frequency and timelines

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)
<!-- end guide navigation -->

![Android](../../assets/icons/android-haptics.svg)

These capabilities extend the existing `health-codec/local/android-vibrator` and `health-codec/local/android-vibrator-manager` entries. The same effect tree, SDK gates, native worker, ownership and stop/close workflow cover both routes. No new device factory, alternate payload format, backend download or JS scheduler is introduced.

```ts
const c = await connectAndroidVibrator({ bridge });
const hardware = await c.getFrequencyProfile(); // SDK36+
await c.play({
  effect: {
    kind: 'basic-envelope',
    points: [
      { intensity: 0.5, sharpness: 0, durationMs: 20 },
      { intensity: 0, sharpness: 1, durationMs: 40 },
    ],
  },
});
await c.close();
```

The profile's `envelopeEffects`/`frequencyProfileQuery` mean SDK availability, not hardware support. `hardware.envelope.supported` is the unedited `areEnvelopeEffectsSupported()` result. Review hardware capabilities before standalone envelope playback. The wrapper does not replace unsupported effects or suppress native timeline fallback.

## Effect structures

| Kind | Minimum runtime | Native fields and mapping |
| --- | --- | --- |
| `basic-envelope` | SDK36 | `initialSharpness?`, `points:[{intensity,sharpness,durationMs}]` → BasicEnvelopeBuilder |
| `waveform-envelope` | SDK36 | `initialFrequencyHz?`, `points:[{amplitude,frequencyHz,durationMs}]` → WaveformEnvelopeBuilder |
| `timeline` | SDK37.2 | `initialEffect?`, `elements`, `repeat?` → VibrationEffect. Builder |

Basic intensity/sharpness and waveform amplitude are in [0, 1]; waveform frequency is positive Hz. Inputs must remain finite after native float32 conversion. Durations are positive integer milliseconds. Each envelope has 1..256 control points with a safe total duration. The SDK supplies the starting zero intensity/amplitude. **Only BasicEnvelopeBuilder requires an explicit final zero intensity**; waveform endpoints are preserved without adding a zero-amplitude point. Optional initial values remain omitted when omitted, so Android retains its native defaults.

Hardware `maxSize` is reported, not confused with the library's256-point payload bound. Android can split an envelope that exceeds its hardware control-point count. The wrapper does not truncate points, clamp frequencies or silently adjust hardware timing limits. Waveform envelopes have no automatic haptics fallback; unsupported frequencies can result in no output. Basic-envelope timeline elements can use the SDK's newer fallback path. Native construction and playback errors remain native errors.

```ts
await c.play({
  effect: {
    kind: 'timeline',
    initialEffect: { kind: 'one-shot', durationMs: 5, amplitude: -1 },
    elements: [
      { kind: 'preset', startTimeMs: 100, id: 1, scale: 0.5 },
      {
        kind: 'envelope',
        startTimeMs: 200,
        envelope: {
          kind: 'basic-envelope',
          points: [
            { intensity: 0.5, sharpness: 0.3, durationMs: 20 },
            { intensity: 0, sharpness: 0.3, durationMs: 40 },
          ],
        },
      },
      {
        kind: 'events',
        startTimeShiftMs: 500,
        effect: { kind: 'predefined', id: 0 },
      },
    ],
    repeat: {
      startTimeMs: 2000,
      effect: { kind: 'waveform', timingsMs: [0, 20] },
      cycleDurationMs: 1000,
    },
  },
});
```

Timeline mappings preserve the order supplied:

- `initialEffect` selects the native Builder(effect) copy constructor.
- `preset` calls addPreset with CLICK1, TICK7 or LOW_TICK8; omitted scale selects the SDK default overload.
- `envelope` calls addEnvelope with Envelope.create(the selected native envelope builder).
- `events` calls build(source).getEvents(), then addEvents with the requested shift. Native Event has no public timing/payload accessors; no serialized Event fields are invented.
- `repeat` calls setRepeatingEffect **last** with the requested start and cycle duration. Cycle duration is positive; Android performs its own duration/overlap checks.

Initial, event-copy and repeat sources must be finite, including nested timelines. Envelope/repeating effects also work inside the canonical existing repeat wrapper. The bounded tree allows depth 8,256 timeline elements and 8192 total effect entries. Atomic effects/primitive or waveform entries count as before; each advanced container and its control points/elements contribute to the same allocation budget. The manager's aggregate8192-entry limit spans all selected motors. Caller objects/arrays are captured before dispatch and native authorization receives a separate bounded copy.

The library does not sort elements, estimate preset lengths, resolve overlaps, resample effects or reinterpret timeline anchoring. For native parallel combinations, keep effect anchoring consistent across motors: use all timeline effects or all non-timeline effects. Android validates combinations; the wrapper never silently wraps or rewrites a motor's effect. Full native Event lists, XML stream parsing and other SDK tools remain available through trusted native `.api.bridge.host` extensions and `withVibrator`/`withManager`.

## Frequency, envelope limits and presets

```ts
const r = await c.getFrequencyProfile({
  frequenciesHz: [120, 150, 120],
  minimumOutputAccelerationsGs: [0.5, 100],
});
// Native null when this target has no independent frequency-control profile.
if (r.profile) console.log(r.profile.samples, r.profile.ranges);
const presets = await c.getPresetSupport([1, 7, 8]); // SDK37.2+
for (const p of presets.presets)
  if (p.supported) console.log(p.duration.seconds, p.duration.nano);
```

`getFrequencyProfile` returns native resonance/Q factor, envelope support and max/min control-point durations, and the optional frequency profile. Its SparseArray remains ordered `{frequencyHz,maxOutputAccelerationGs}` rows. Up to 64 requested frequencies and 64 acceleration thresholds retain their original order/duplicates. Interpolation and range calculation execute through the **native SDK**, not a JS approximation. A null SDK profile stays null; an unattainable acceleration threshold stays a null range. No dense frequency grid or zero-filled synthetic measurements.

Native float results use numbers, or exact JSON-safe `"NaN"`, `"Infinity"`, `"-Infinity"` markers. Java long values remain safe numbers; values outside JS's safe-integer range use canonical signed 64-bit decimal text. This is one transport representation, not a second earlier format. Requested numeric values are retained in result rows; SDK calls use native float conversion.

Preset support retains native booleans and ordered IDs. Supported rows include the exact `java.time.Duration` `{seconds,nano}` fields. These are **SDK estimates**, not measured completion, and are never rounded to milliseconds. Unsupported rows omit duration because getPresetDuration would throw for an unsupported preset. A support/duration race remains a native error rather than a fabricated fallback result.

Manager connections take an explicit numeric/default target: `getFrequencyProfile(vibratorId,query?)` and `getPresetSupport(vibratorId,ids)`. Common commands are `frequencyProfile`/`presetSupport`; the manager adds `vibratorId` to those request objects. Both routes retain concrete bridge extensions and raw replies. `sdkIntFull` is VERSION.SDK_INT_FULL, so37.2 is **3700002**. Minor-version gates use a private snapshot; editing exposed metadata cannot unlock APIs. SDK34 resonance/Q fields and SDK36 full-version fields are omitted below their native availability levels.

## Native setup and evidence

The optional native source now requires compile SDK37.2, while runtime floors remain26 for direct vibration, 31 for the manager, 36 for envelopes/frequency and 37.2 for timelines/presets. The [native guide](../../../health-codec-android-haptics/ENVELOPES.md) describes the host-supplied toolchain and minor-SDK configuration. The installed37.0 SDK was left intact; checks used an isolated official37.2 platform archive whose published checksum was verified. Neither that SDK nor compiled classes/DEX are shipped in either package, and imports install nothing.

The [shared stock WebView engine](ANDROID-FINAL.md) now carries distinct UI/direct/manager protocols. Caller-injected actuator transports also remain supported. Native worker/lifecycle/receiver deadlines, exact session cleanup, cancellation quarantine and no automatic replay remain unchanged. A returned SDK call acknowledges submission, never physical onset, synchronization, completion or settling.

Evidence includes37 new/165 focused Android checks, strict existing and advanced type consumers, browser-worker fixtures, core-only offline package installation, actual SDK37.2/D8 compilation, 31 modern public method signatures/minor-API metadata and 12 real host-JVM number-codec checks (alongside existing lease/parser checks). No Gradle/AAR/APK, Android runtime or physical phone/watch acceptance is claimed; those remain priority 1, last.

References: [BasicEnvelopeBuilder](https://developer.android.com/reference/android/os/VibrationEffect.BasicEnvelopeBuilder), [WaveformEnvelopeBuilder](https://developer.android.com/reference/android/os/VibrationEffect.WaveformEnvelopeBuilder), [timeline Builder](https://developer.android.com/reference/android/os/VibrationEffect.Builder), [native frequency profile](https://developer.android.com/reference/android/os/vibrator/VibratorFrequencyProfile), [envelope bounds](https://developer.android.com/reference/android/os/vibrator/VibratorEnvelopeEffectInfo), [Vibrator preset queries](https://developer.android.com/reference/android/os/Vibrator), [minor compile SDK](https://developer.android.com/build).
