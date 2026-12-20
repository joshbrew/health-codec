import {
  orbbecSourceDevice,
  type OrbbecConnection,
  type OrbbecDescriptor,
} from "../dist/local/orbbec.js";
import { createHealthApi } from "../dist/api/index.js";
declare const connection: OrbbecConnection;
const camera = createHealthApi({
  camera: orbbecSourceDevice({
    source: connection.source,
    serial: "selected",
    streams: [
      {
        sensorIndex: 0,
        stream: "depth",
        format: "Y16",
        width: 640,
        height: 480,
        fps: 30,
      },
    ],
    connect: () => connection,
  }),
}).device("camera");
const r = await camera.getImaging();
if (r.status === "ok") {
  const scale: number = r.data.imaging.records[0].depthScaleMm;
  void scale;
}
const p = await camera.getProfile();
if (p.status === "ok") {
  const descriptor: OrbbecDescriptor = p.data.profile;
  void descriptor;
}
// @ts-expect-error Literal depth selection exposes no gyro getter.
camera.getGyroscope();
