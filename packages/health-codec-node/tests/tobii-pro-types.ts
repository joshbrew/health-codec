import { createHealthApi } from "health-codec/api";
import {
  createTobiiPro,
  tobiiProDevice,
  type TobiiProOptions,
  findTobiiPro,
} from "health-codec-node/tobii-pro";
const o = {
  pythonExecutable: "C:/Python310/python.exe",
  address: "tet-tcp://selected",
  serial: "SERIAL",
  source: {
    transport: "native",
    targetUserId: "u",
    connectionId: "session",
    deviceId: "tracker",
  },
};
const d = createHealthApi({
  eyes: tobiiProDevice({ ...o, streams: ["gaze", "eyeImages"] as const }),
}).device("eyes");
await d.start({});
const r = await d.getGaze();
if (r.status === "ok") {
  const ts: number | bigint = r.data.gaze.records[0].data.device_time_stamp;
  void ts;
}
const raw = createTobiiPro({ ...o, streams: ["eyeImages"] as const });
await raw.ready;
const image = await raw.read("eyeImages");
if (image) {
  const bytes: Uint8Array = image.records[0].data.image_data;
  void bytes;
}
const receipt = await raw.close();
const discovery = await findTobiiPro({ pythonExecutable: o.pythonExecutable });
const reportedSerial: string | undefined = discovery.devices[0]?.serial_number;
const native = createTobiiPro({
  ...o,
  controls: ["configuration", "calibration", "licenses"],
});
// @ts-expect-error No invented refresh method;metadata is the initial session descriptor.
native.refreshMetadata();
await native.ready;
const time: number | bigint = await native.getSystemTimeStamp();
const frequencies: readonly number[] =
  await native.getAllGazeOutputFrequencies();
await native.calibration.enter("monocular");
const status = await native.calibration.collect({
  x: 0.5,
  y: 0.5,
  eye: "selected_eye_right",
});
const calibration = await native.calibration.computeAndApply();
const samples = calibration.calibration_points[0]?.calibration_samples;
if (samples?.length) {
  const validity: import("health-codec/local/tobii-pro").TobiiProCalibrationValidity =
    samples[0].left_eye.validity;
  void validity;
}
await native.calibration.leave();
const failed = await native.applyLicenses([new Uint8Array([1])]);
const bytes: Uint8Array | undefined = failed[0]?.license_key.key_string;
// @ts-expect-error Calibration requires SDK eye-selection names.
native.calibration.collect({ x: 0.5, y: 0.5, eye: "right" });
// @ts-expect-error Binary calibration data is not a filesystem path.
native.applyCalibrationData("calibration.bin");
// @ts-expect-error There is no unrestricted dynamic SDK dispatcher.
native.command("set_device_name", "arbitrary");
await native.close();
void [reportedSerial, time, frequencies, status, bytes];
const stopped: boolean = receipt.subscriptionsStopped;
void stopped;
// @ts-expect-error No cardiac metric is invented by optical gaze data.
d.getHeartRate();
const gazeOnly = createHealthApi({ eyes: tobiiProDevice(o) }).device("eyes");
// @ts-expect-error Images require explicit registration.
gazeOnly.getVideo();
// @ts-expect-error Streams are a closed SDK lexicon.
const invalid: TobiiProOptions = { ...o, streams: ["eeg"] };
void invalid;
await d.disconnect();
