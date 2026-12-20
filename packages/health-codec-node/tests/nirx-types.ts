import { nirxDevice, type NirxNativeOptions } from "health-codec-node/nirx";
import { nirxSnirfDevice } from "health-codec-node/nirx/snirf";
import { nirxGatewayDevice, type NirxConfig } from "health-codec/local/nirx";
import { createHealthApi } from "health-codec/api";
declare const config: NirxConfig, native: NirxNativeOptions;
const head = createHealthApi({ head: nirxDevice(config, { native }) }).device(
  "head",
);
async function nativeHints() {
  await head.start({});
  const raw: ArrayBuffer = await head.api.connection().readFrame();
  const offset: number = (await head.api.connection().clockCorrection())
    .offsetSeconds;
  void [raw, offset];
  // @ts-expect-error startup cannot replace host-pinned native settings
  await head.start({ libraryPath: "replacement" });
}
const recording = createHealthApi({
  file: nirxSnirfDevice({
    path: "C:/approved.snirf",
    expected: { subjectId: "native-owner" },
  }),
}).device("file");
async function fileHints() {
  await recording.start({});
  const c = recording.api.connection();
  if (c) {
    const aux = await c.readAux("/nirs1", "/nirs1/aux1");
    void aux;
  }
  // @ts-expect-error startup cannot replace approved file path
  await recording.start({ path: "replacement" });
}
const gateway = createHealthApi({
  head: nirxGatewayDevice(config, {
    gateway: {
      url: "ws://localhost",
      token: "host-token",
      streamId: "allowed",
    },
  }),
}).device("head");
// @ts-expect-error this inlet does not advertise outlet pushes
gateway.api.connection().push;
void nativeHints;
void fileHints;
