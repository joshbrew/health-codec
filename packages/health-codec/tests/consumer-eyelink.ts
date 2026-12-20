import { createHealthApi } from "../dist/api/index.js";
import {
  eyeLinkSourceDevice,
  type EyeLinkConnection,
  type EyeLinkRecord,
  type EyeLinkTime,
} from "../dist/local/eyelink.js";
declare const native: EyeLinkConnection & { nativeTool(): string };
const d = createHealthApi({
  eyes: eyeLinkSourceDevice({
    source: native.source,
    address: "100.1.1.1",
    connect: () => native,
  }),
}).device("eyes");
await d.start({});
const tool: string = d.api.connection().nativeTool();
const gaze = await d.getGaze();
if (gaze.status === "ok") {
  const t: EyeLinkTime = gaze.data.gaze.records[0].data.getTime;
  const p: readonly [number, number] | undefined =
    gaze.data.gaze.records[0].data.getLeftEye?.getGaze;
  void [t, p];
  // @ts-expect-error Raw pupil camera coordinates are not a fabricated confidence score.
  gaze.data.gaze.records[0].data.confidence;
}
declare const r: EyeLinkRecord;
if (r.kind === "raw") {
  const cr: readonly [number, number] = r.data.getLeftRawCr2;
  // @ts-expect-error Raw sample has its actual SDK-specific clock getter.
  r.data.getTime;
  void cr;
}
if (r.kind === "eyeEvent") {
  const p: readonly [number, number, number] = r.data.getHeadPositionAvg;
  void p;
}
// @ts-expect-error EyeLink has no generic ECG sensor getter in its typed offering.
d.getEcg();
// @ts-expect-error One canonical native-tools property.
d.specific;
void tool;
