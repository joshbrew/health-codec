import {
  createEyeLink,
  eyeLinkDevice,
  type EyeLinkCloseResult,
} from "health-codec-node/eyelink";
import { createHealthApi } from "health-codec/api";
import type { EyeLinkOptions } from "health-codec-node/eyelink";
declare const options: EyeLinkOptions;
const c = createEyeLink(options);
await c.ready;
const b = await c.read();
if (b)
  for (const r of b.records)
    if (r.kind === "eyeEvent") {
      const code: 3 | 4 | 5 | 6 | 7 | 8 | 9 = r.data.getType;
      const position: readonly [number, number, number] =
        r.data.getHeadPositionEnd;
      void [code, position];
    }
const close: EyeLinkCloseResult = await c.close();
const d = createHealthApi({ eyes: eyeLinkDevice(options) }).device("eyes");
await d.start({});
const p = await d.getPupil();
if (p.status === "ok") {
  const unit: "native-arbitrary" = p.data.pupil.unit;
  void unit;
}
const count: number = d.api.connection().stats().lostMarkers;
const native = d.api.connection();
const configured = await native.configure({
  pupilDiameter: true,
  linkSampleData: ["GAZE", "AREA"],
});
const commands: readonly {
  readonly command: string;
  readonly result: number;
}[] = configured.commands;
const cal = await native.calibrate();
const message: string = cal.message;
const file = await native.transferDataFile();
const sha256: string = file.sha256;
const status = await native.status();
const trackerTime: number | bigint = status.trackerTime;
// @ts-expect-error Arbitrary commands are not a configuration field.
await native.configure({ command: "arbitrary" });
// @ts-expect-error Paths are host-pinned,never per-transfer input.
await native.transferDataFile("remote", "local");
// @ts-expect-error Native snapshot offering does not include an ECG sensor.
d.getEcg();
// @ts-expect-error Starting a tracker recording requires an explicit host grant.
createEyeLink({
  pythonExecutable: "C:/python.exe",
  address: "100.1.1.1",
  source: options.source,
});
// @ts-expect-error Never accept arbitrary commands or paths through common setup.
await d.setup({ address: "other" });
void [count, close, commands, message, sha256, trackerTime];
