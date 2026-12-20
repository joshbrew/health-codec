import { createHealthApi } from "../dist/api/index.js";
import {
  realSenseSourceDevice,
  type RealSenseConnection,
} from "../dist/local/realsense.js";
declare const native: RealSenseConnection;
const camera = createHealthApi({
  camera: realSenseSourceDevice({
    source: native.source,
    serial: "selected",
    streams: [
      {
        sensorIndex: 0,
        stream: "depth",
        index: 0,
        format: "z16",
        width: 640,
        height: 480,
        fps: 30,
      },
      {
        sensorIndex: 1,
        stream: "accel",
        index: 0,
        format: "motion_xyz32f",
        fps: 200,
      },
    ] as const,
    connect: () => native,
  }),
}).device("camera");
await camera.start({});
const d = await camera.getImaging();
if (d.status === "ok") {
  const units: number = d.data.imaging.records[0].depthUnits;
  const pixel: Uint8Array = d.data.imaging.records[0].bytes;
  void [units, pixel];
}
const a = await camera.getAccelerometer();
if (a.status === "ok") {
  const unit: "m/s^2" = a.data.accelerometer.records[0].unit;
  void unit;
}
// @ts-expect-error This selected camera has no color/IR video stream.
camera.getVideo();
// @ts-expect-error No unselected gyroscope getter.
camera.getGyroscope();
