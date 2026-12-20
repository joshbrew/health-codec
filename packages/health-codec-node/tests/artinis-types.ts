import {
  artinisDevice,
  type ArtinisNativeOptions,
} from "health-codec-node/artinis";
import { artinisSnirfDevice } from "health-codec-node/artinis/snirf";
import {
  artinisGatewayDevice,
  type ArtinisConfig,
} from "health-codec/local/artinis";
import { createHealthApi } from "health-codec/api";
declare const config: ArtinisConfig, native: ArtinisNativeOptions;
const d = createHealthApi({ head: artinisDevice(config, { native }) }).device(
  "head",
);
async function hints() {
  await d.start({});
  const raw: ArrayBuffer = await d.api.connection().readFrame();
  const offset: number = (await d.api.connection().clockCorrection())
    .offsetSeconds;
  void [raw, offset];
  // @ts-expect-error empty host-pinned setup
  await d.start({ libraryPath: "replacement" });
}
const file = createHealthApi({
  recording: artinisSnirfDevice({
    path: "C:/host-pinned.snirf",
    expected: { subjectId: "native-id" },
  }),
}).device("recording");
async function files() {
  await file.start({});
  const c = file.api.connection();
  if (c) {
    const data = await c.readDataset("/nirs1/vendor/extension");
    void data;
  }
  // @ts-expect-error file path cannot be replaced at runtime
  await file.start({ path: "other" });
}
const gateway = createHealthApi({
  head: artinisGatewayDevice(config, {
    gateway: {
      url: "ws://localhost",
      token: "host-secret",
      streamId: "allowed",
    },
  }),
}).device("head");
// @ts-expect-error this inlet route does not advertise outlet pushes
gateway.api.connection().push;
void hints;
void files;
