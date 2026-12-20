import { createHealthApi } from "health-codec/api";
import {
  connectAndroidVibrator,
  androidVibratorDevice,
  type AndroidVibratorBridge,
  type AndroidVibratorEnvelope,
  type AndroidVibratorFiniteEffect,
  type AndroidVibratorTimeline,
  type AndroidVibratorFloat,
  type AndroidVibratorLong,
} from "health-codec/local/android-vibrator";
import {
  connectAndroidVibratorManager,
  androidVibratorManagerDevice,
  type AndroidVibratorManagerBridge,
} from "health-codec/local/android-vibrator-manager";
declare const bridge: AndroidVibratorBridge & { nativeTool(): string },
  manager: AndroidVibratorManagerBridge & { nativeManagerTool(): number };
async function hints() {
  const envelope: AndroidVibratorEnvelope = {
    kind: "basic-envelope",
    initialSharpness: 0,
    points: [
      { intensity: 1, sharpness: 0.5, durationMs: 20 },
      { intensity: 0, sharpness: 1, durationMs: 20 },
    ],
  };
  const effect: AndroidVibratorTimeline = {
    kind: "timeline",
    elements: [
      { kind: "preset", startTimeMs: 0, id: 1, scale: 0.5 },
      { kind: "envelope", startTimeMs: 100, envelope },
      {
        kind: "events",
        startTimeShiftMs: 500,
        effect: { kind: "predefined", id: 0 },
      },
    ],
    repeat: { startTimeMs: 1000, effect: envelope, cycleDurationMs: 500 },
  };
  const c = await connectAndroidVibrator({ bridge });
  await c.play({ effect });
  const r = await c.getFrequencyProfile({
    frequenciesHz: [150],
    minimumOutputAccelerationsGs: [0.5],
  });
  const raw: AndroidVibratorFloat = r.resonantFrequencyHz,
    long: AndroidVibratorLong = r.envelope.maxDurationMs,
    native: string = c.api.bridge.nativeTool();
  if (r.profile) {
    const sample: AndroidVibratorFloat =
      r.profile.samples[0]!.outputAccelerationGs;
    void sample;
  }
  for (const p of (await c.getPresetSupport([1, 7, 8])).presets) {
    if (p.supported) {
      const exact: number = p.duration.nano;
      void exact;
    }
  }
  const m = await connectAndroidVibratorManager({ bridge: manager }),
    target = await m.getFrequencyProfile("default");
  const id: number | "default" = target.vibratorId;
  const d = createHealthApi({
    motor: androidVibratorDevice({ bridge }),
    motors: androidVibratorManagerDevice({ bridge: manager }),
  });
  const motor = d.device("motor"),
    motors = d.device("motors");
  await motor.start({});
  await motor.command("frequencyProfile", { frequenciesHz: [120] });
  await motor.command("presetSupport", { ids: [1, 8] });
  await motor.disconnect();
  await motors.start({});
  await motors.command("frequencyProfile", {
    vibratorId: 0,
    minimumOutputAccelerationsGs: [0.2],
  });
  await motors.disconnect();
  // @ts-expect-error Preset IDs differ from legacy predefined IDs.
  c.getPresetSupport([0]);
  const wrong: AndroidVibratorEnvelope = {
    kind: "basic-envelope",
    // @ts-expect-error Envelope intensity/sharpness and waveform frequency/amplitude are distinct native builders.
    points: [{ amplitude: 1, frequencyHz: 120, durationMs: 20 }],
  };
  // @ts-expect-error Repeating timeline is not a finite SDK source for event copying or repeat wrappers.
  const finite: AndroidVibratorFiniteEffect = effect;
  const e: AndroidVibratorTimeline = {
    kind: "timeline",
    // @ts-expect-error Opaque native Events have no invented serialized field accessors.
    elements: [{ kind: "events", startTimeShiftMs: 0, events: [] }],
  };
  void [raw, long, native, id, wrong, finite, e];
  await c.close();
  await m.close();
}
void hints;
