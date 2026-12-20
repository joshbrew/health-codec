import {
  orbbecDevice,
  createOrbbec,
  inspectOrbbec,
} from "health-codec-node/orbbec";
import { createHealthApi } from "health-codec/api";
const options = {
  sdk: "v2" as const,
  pythonExecutable: "C:/host/python.exe",
  serial: "selected",
  source: {
    targetUserId: "owner",
    deviceId: "camera",
    connectionId: "session",
    transport: "native",
  },
  streams: [
    {
      sensorIndex: 0,
      stream: "depth",
      format: "Y16",
      width: 640,
      height: 480,
      fps: 30,
    },
  ] as const,
};
const d = createHealthApi({ camera: orbbecDevice(options) }).device("camera");
await d.start({});
const r = await d.getImaging();
if (r.status === "ok") {
  const scale: number = r.data.imaging.records[0].depthScaleMm;
  const stride: null = r.data.imaging.records[0].strideBytes;
  void [scale, stride];
}
const c = createOrbbec(options);
await c.ready;
const exit: number | null = (await c.close()).exitCode;
void exit;
const page = await inspectOrbbec({
  sdk: "v2",
  pythonExecutable: options.pythonExecutable,
  serial: options.serial,
});
const offered = page.profiles[0]!.selection;
void offered;
// @ts-expect-error No unselected IMU getter.
d.getAccelerometer();
// @ts-expect-error Legacy SDK requires its explicit compiled extension path/hash.
createOrbbec({ ...options, sdk: "v1" });
createOrbbec({
  ...options,
  streams: [
    // @ts-expect-error Sensor index is part of exact setup.
    { stream: "depth", format: "Y16", width: 640, height: 480, fps: 30 },
  ],
});

const native = d.api.connection();
const props = await native.listProperties({ offset: 0, limit: 16 });
const name: string = props.properties[0]!.name;
const scalarValue: number | boolean = (
  await native.getProperty({ propertyId: 10 })
).value;
const position: number | bigint = (await native.playbackStatus()).positionMs;
const result = (await native.close()).recording;
if (result?.status === "published") {
  const digest: string = result.sha256;
  void digest;
}
if (result?.status === "unpublished") {
  const recovery: string = result.stagingDirectory;
  void recovery;
}
void [name, scalarValue, position];
// @ts-expect-error Boolean property writes accept actual booleans.
native.setProperty({ propertyId: 10, kind: "bool", value: 1 });
// @ts-expect-error Native SDK rate takes one numeric argument.
native.playbackSetRate("fast");

const legacyOptions = {
  ...options,
  sdk: "v1" as const,
  binding: { path: "C:/host/pyorbbecsdk.pyd", sha256: "0".repeat(64) },
};
const legacy = createHealthApi({ legacy: orbbecDevice(legacyOptions) }).device(
  "legacy",
);
const legacyResult = await legacy.getImaging();
if (legacyResult.status === "ok") {
  const pixel: import("health-codec/local/orbbec").OrbbecEnum | null =
    legacyResult.data.imaging.records[0].pixelType;
  void pixel;
}
const legacyProfile = await legacy.getProfile();
if (legacyProfile.status === "ok" && legacyProfile.data.profile.sdk === "v1") {
  const absentVersion: null = legacyProfile.data.profile.wrapperVersion;
  const sdkVersion: "1.10.16" = legacyProfile.data.profile.sdkVersion;
  void [absentVersion, sdkVersion];
}
const prop = await legacy.api.connection().getProperty({ propertyId: 10 });
if (prop.range !== null) {
  const actual: number | boolean = prop.range.current;
  void actual;
}
// @ts-expect-error Audited legacy binding does not expose the SDK-v2 recording route.
createOrbbec({
  ...legacyOptions,
  recording: { directory: "C:/host", fileName: "session.bag" },
});
// @ts-expect-error No v1 IMU getter appears without an explicit selected profile.
legacy.getAccelerometer();
