import { createHealthApi } from "health-codec/api";
import { bhapticsDevice, connectBhaptics } from "health-codec/local/bhaptics";
import type {
  BhapticsSdk,
  BhapticsDeviceInfo,
  BhapticsMapping,
  BhapticsPlayReceipt,
  BhapticsStopReceipt,
} from "health-codec/local/bhaptics";
declare const sdk: BhapticsSdk & {
  readonly customDiagnostic: () => Promise<{ code: number }>;
};
const options = {
  sdk,
  targets: {
    vest: { position: "Vest" as const, deviceIndex: 0, motorCount: 40 },
  },
  eventKeys: ["pulse"],
};
const definition = bhapticsDevice(options),
  api = createHealthApi({ vest: definition }),
  vest = api.device("vest");
async function use() {
  await vest.start({ appId: "app-owned", apiKey: "host-supplied" });
  const inventory = await vest.getDevices();
  if (inventory.status === "ok") {
    const first: BhapticsDeviceInfo | undefined = inventory.data.devices[0];
    const raw: string = inventory.raw;
    void first;
    void raw;
  }
  const played = await vest.command("play", {
    kind: "dot",
    target: "vest",
    duration: 200,
    motorValues: Array(40).fill(10),
  });
  if (played.status === "ok") {
    const receipt: BhapticsPlayReceipt = played.data;
    void receipt;
  }
  const c = definition.api.connection();
  const nativeDiagnostic: Promise<{ code: number }> =
    c.api.sdk.customDiagnostic();
  const mappings = await c.mappings();
  const mapping: BhapticsMapping | undefined = mappings.data[0];
  const stopped: readonly BhapticsStopReceipt[] = await c.stop();
  void stopped;
  void nativeDiagnostic;
  void mapping;
  await api.close();
  const direct = await connectBhaptics(options, {
    appId: "app-owned",
    apiKey: "host-supplied",
  });
  await direct.play({
    kind: "dot",
    // @ts-expect-error concrete selected target keys remain exact
    target: "not-configured",
    motorValues: [10],
    duration: 20,
  });
  // @ts-expect-error startup requires credentials, not Bluetooth chooser arguments
  await vest.start({ filters: [] });
  // @ts-expect-error no alternate native-tools alias
  definition.specific;
  // @ts-expect-error glove command requires documented code arrays
  await vest.command("play", { kind: "glove", target: "vest", duration: 30 });
  await direct.close();
}
void use;
