import { createHealthApi } from "../dist/api/index.js";
import {
  tobiiProSourceDevice,
  type TobiiProConnection,
  type TobiiProGaze,
  type TobiiProTimestamp,
} from "../dist/local/tobii-pro.js";
import {
  validateTobiiProControlResult,
  type TobiiProCalibrationValidity,
  type TobiiProControl,
  type TobiiProBatch,
} from "../dist/local/tobii-pro.js";
declare const nativeResult: unknown;
declare const auxiliary: TobiiProBatch<"userPosition" | "externalSignal">;
if (auxiliary.stream === "userPosition") {
  const nativePosition: readonly [number, number, number] =
    auxiliary.records[0].data.left_user_position;
  // @ts-expect-error Position callbacks have no external TTL value.
  const impossibleTtl:number=auxiliary.records[0].data.value;
  void impossibleTtl;
  void nativePosition;
} else {
  const ttl: number = auxiliary.records[0].data.value;
  void ttl;
}
const calibrated = validateTobiiProControlResult(
  "calibrationCompute",
  nativeResult,
);
const calibrationValidity: TobiiProCalibrationValidity =
  calibrated.calibration_points[0].calibration_samples[0].left_eye.validity;
const licenseFailures = validateTobiiProControlResult(
  "applyLicenses",
  nativeResult,
);
const binaryKey: Uint8Array = licenseFailures[0].license_key.key_string;
// @ts-expect-error Public result hints do not invent confidence from SDK use flags.
calibrated.calibration_points[0].calibration_samples[0].left_eye.confidence;
void [calibrationValidity, binaryKey];
declare const native: TobiiProConnection;
const d = createHealthApi({
  eyes: tobiiProSourceDevice({
    source: native.source,
    serial: "selected",
    address: "tet-tcp://selected",
    streams: ["gaze", "eyeImages", "userPosition"] as const,
    connect: () => native,
  }),
}).device("eyes");
await d.start({});
const r = await d.getGaze();
if (r.status === "ok") {
  const data: TobiiProGaze = r.data.gaze.records[0].data;
  const timestamp: TobiiProTimestamp = data.device_time_stamp,
    point: readonly [number, number] = data.left_gaze_point_on_display_area;
  void [timestamp, point];
}
const p = await d.getPupil();
if (p.status === "ok") {
  const unit: "mm" = p.data.pupil.unit;
  const epoch: null = p.data.pupil.clock.epoch;
  void [unit, epoch];
}
const v = await d.getVideo();
if (v.status === "ok") {
  const original: Uint8Array = v.data.video.records[0].data.image_data;
  void original;
}
const profile = await d.getProfile();
if (profile.status === "ok") {
  const version: "2.1.0" = profile.data.profile.packageVersion;
  const policy: readonly TobiiProControl[] = profile.data.profile.controlPolicy;
  void policy;
  void version;
}
const c: TobiiProConnection = d.api.connection();
const events = await d.getEvents();
if (events.status === "ok") {
  const selectedOnly: "userPosition" = events.data.events.stream;
  void selectedOnly;
}
// @ts-expect-error A Tobii optical tracker does not acquire ECG.
d.getEcg();
// @ts-expect-error Only canonical .api exposes native access.
d.specific;
// @ts-expect-error Runtime/device/owner selection is pinned,not remote setup.
d.start({ serial: "other" });
await d.disconnect();
void c;
