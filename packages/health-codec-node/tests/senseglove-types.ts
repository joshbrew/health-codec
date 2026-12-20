import { createHealthApi } from "health-codec/api";
import {
  createSenseGloveHost,
  senseGloveDevice,
  connectSenseGlove,
} from "health-codec/local/senseglove";
import type {
  SenseGloveRpc,
  SenseGloveFrame,
  SenseGlovePose,
  SenseGloveNova2Sensors,
  SenseGloveDk1Sensors,
  SenseGloveOutputReceipt,
  SenseGloveProfile,
} from "health-codec/local/senseglove";
declare const rpc: SenseGloveRpc & {
  readonly nativeSdkDiagnostic: () => Promise<{ sdkVersion: string }>;
};
const host = createSenseGloveHost(rpc),
  definition = senseGloveDevice({ host, model: "nova2" }),
  api = createHealthApi({ right: definition }),
  right = api.device("right");
async function hints() {
  await right.start({ deviceId: "selected-sdk-id", hand: "right" });
  const activity = await right.getActivity();
  if (activity.status === "ok") {
    const f: SenseGloveFrame<"nova2"> = activity.data.activity;
    const raw: SenseGloveFrame<"nova2"> = activity.raw;
    if (f.sensors.ok) {
      const sensor: SenseGloveNova2Sensors = f.sensors.value;
      const state: number = sensor.sensorState;
      void state;
    }
    if (f.pose.ok) {
      const pose: SenseGlovePose = f.pose.value;
      const mm: number = pose.jointPositions[0][0].x;
      void mm;
    }
    void raw;
  }
  const result = await right.command("output", {
    holdMs: 200,
    forceLevels: [0, 0, 0, 0, 0],
    squeezeLevel: 0.2,
  });
  if (result.status === "ok") {
    const r: SenseGloveOutputReceipt = result.data;
    void r;
  }
  const native: Promise<{ sdkVersion: string }> = definition.api
    .connection()
    .api.host.rpc.nativeSdkDiagnostic();
  void native;
  const profiles = await right.getDevices();
  if (profiles.status === "ok") {
    const p: SenseGloveProfile = profiles.data.devices[0];
    void p;
  }
  const dk1 = await connectSenseGlove(
    { host, model: "dk1" },
    { deviceId: "chosen-dk1", hand: "left" },
  );
  const f = await dk1.read();
  if (f.sensors.ok) {
    const angles: SenseGloveDk1Sensors = f.sensors.value;
    void angles.sensorAngles;
    // @ts-expect-error Nova2 sensorState is absent from DK1 output
    f.sensors.value.sensorState;
  }
  // @ts-expect-error Nova2-only position squeeze is not a DK1 capability
  await dk1.output({ holdMs: 100, squeezeLevel: 0.5 });
  // @ts-expect-error raw/normalized stream switching is a Nova2-only SDK method
  await dk1.sensorMode("raw");
  // @ts-expect-error no implicit first-glove selection
  await right.start({ hand: "right" });
  // @ts-expect-error canonical native property is .api
  definition.specific;
  await dk1.close();
  for await (const reading of right.stream("activity", { intervalMs: 20 })) {
    if (reading.status === "ok") {
      const f: SenseGloveFrame<"nova2"> = reading.data.activity;
      void f.normalizedInput;
    }
    break;
  }
  await api.close();
}
void hints;
