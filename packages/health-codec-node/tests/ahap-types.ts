import {
  readAhap,
  writeAhap,
  AhapError,
  type AhapDocument,
  type AhapEvent,
  type AhapDynamicParameterId,
  type AhapInspection,
} from "health-codec/files/ahap";
const native: AhapDocument = {
  Version: 1,
  Pattern: [
    {
      Event: {
        EventType: "HapticContinuous",
        Time: 0,
        Duration: 0.2,
        EventParameters: [
          { ParameterID: "HapticIntensity", ParameterValue: 0.5 },
        ],
      },
    },
    {
      ParameterCurve: {
        ParameterID: "HapticIntensityControl",
        Time: 0,
        ParameterCurveControlPoints: [
          { Time: 0, ParameterValue: 0 },
          { Time: 1, ParameterValue: 1 },
        ],
      },
    },
  ],
};
const parsed: AhapInspection = readAhap(writeAhap(native));
const event: AhapEvent | undefined = parsed.raw.Pattern[0].Event;
const path: string | undefined = event?.EventWaveformPath;
const seconds: number | undefined = event?.Time;
const future: AhapDynamicParameterId = "FutureControl";
const code: "format" | "capacity" | "input" = new AhapError("format").code;
void [path, seconds, future, code];
// @ts-expect-error Native time is numeric seconds.
const invalid: AhapEvent = { Time: "1" };
// @ts-expect-error A codec has no native playback control.
parsed.play();
// @ts-expect-error Frozen native entries are readonly.
parsed.raw.Pattern.push({});
// @ts-expect-error Native waveform flags are booleans.
const flag: AhapEvent = { EventWaveformLoopEnabled: 1 };
void [invalid, flag];
