import {
  realSenseDevice,
  createRealSense,
  inspectRealSense,
} from "health-codec-node/realsense";
import { createHealthApi } from "health-codec/api";
const options = {
  pythonExecutable: "C:/host/python.exe",
  serial: "selected",
  source: {
    targetUserId: "owner",
    connectionId: "selected",
    deviceId: "camera",
    transport: "native",
  },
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
  ] as const,
};
const d = createHealthApi({ camera: realSenseDevice(options) }).device(
  "camera",
);
await d.start({});
const r = await d.getImaging();
if (r.status === "ok") {
  const units: number = r.data.imaging.records[0].depthUnits;
  void units;
}
const c = createRealSense(options);
await c.ready;
const stopped: boolean = (await c.close()).sensorsStopped;
void stopped;
const page = await inspectRealSense({
  pythonExecutable: options.pythonExecutable,
  serial: options.serial,
});
const count: number = page.total;
void count;
// @ts-expect-error Exact stream configuration has no implicit wildcard defaults.
createRealSense({ ...options, streams: [{ stream: "depth" }] });
// @ts-expect-error No unselected motion capability.
d.getAccelerometer();

const native = d.api.connection();
const range: number = (await native.getOption({ sensorIndex: 0, optionId: 0 }))
  .range.step;
const pageOptions = await native.listOptions({
  sensorIndex: 0,
  offset: 0,
  limit: 16,
});
const nativeName: string = pageOptions.options[0]!.name;
const position: number | bigint = (await native.playbackStatus()).positionNs;
const recording = (await native.close()).recording;
if (recording?.status === "published") {
  const digest: string = recording.sha256;
  void digest;
}
if (recording?.status === "unpublished") {
  const recovery: string = recording.stagingPath;
  void recovery;
}
void [range, nativeName, position];
// @ts-expect-error Native option write requires an explicit numeric value.
native.setOption({ sensorIndex: 0, optionId: 0 });
createRealSense({
  ...options,
  // @ts-expect-error Container is an explicit native file contract.
  recording: { directory: "/host", fileName: "record.bag", container: "auto" },
});
createRealSense({
  ...options,
  // @ts-expect-error No fabricated nanosecond-precision seek in the Python binding.
  playback: { path: "/host/record.bag", startNs: 1n },
});

const provenance: "live" | "recording" | "playback" | "injected" =
  native.metadata().acquisition;
const exitCode: number | null = (await native.close()).exitCode;
void [provenance, exitCode];
