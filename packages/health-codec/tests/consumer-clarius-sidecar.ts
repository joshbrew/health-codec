import {
  parseClariusMetadata,
  parseClariusImu,
  parseClariusTgcRecord,
  openClariusSidecar,
  clariusSidecarDevice,
  type ClariusMetadataRecord,
} from "../src/files/clarius.js";
import { createHealthApi } from "../src/api/index.js";
const meta: ClariusMetadataRecord = parseClariusMetadata("frames: 2");
const pitch: string | number | undefined = meta.native.probe?.pitch;
const imu = parseClariusImu("timestamp: 1");
const q: number | undefined = imu.native.orientation?.q0;
const unit: "unresolved" | "gauss" | "earth-field-normalized" =
  imu.magnetometer.unit;
const tgc = parseClariusTgcRecord("timestamp: 1");
const time: bigint = tgc.timestampNs;
declare const source: {
  size: number;
  read(o: number, n: number, signal?: AbortSignal): Promise<Uint8Array>;
  nativeTool(): number;
};
async function use() {
  const c = await openClariusSidecar("imu", source, {
    onRecord: (r) => {
      const t: bigint = r.timestampNs;
      const temp: number | undefined = r.native.temperature;
      void [t, temp];
    },
  });
  const tool: number = c.api.source().nativeTool();
  const def = clariusSidecarDevice("imu", {
      open: (input: { selected: string }) => {
        void input;
        return { input: source };
      },
    }),
    d = createHealthApi({ imu: def }).device("imu");
  await d.start({ selected: "local" });
  const r = await d.getGyroscope();
  if (r.status === "ok" && r.data.gyroscope) {
    const angular: "rad/s" = r.data.gyroscope.unit;
    const native: number | undefined = r.raw.record?.native.roll;
    void [angular, native];
  }
  const custom: number = d.api.connection().api.source().nativeTool();
  const md = clariusSidecarDevice("metadata", {
    open: () => ({ input: "frames: 0" }),
  });
  // @ts-expect-error Metadata files do not advertise accelerometer samples.
  md.getAccelerometer();
  // @ts-expect-error Temperature units are not established by native sidecar numeric values.
  def.getTemperature();
  // @ts-expect-error Units must name a selected native path,never an implicit Tesla conversion.
  openClariusSidecar("imu", source, { magnetometerUnit: "tesla" });
  // @ts-expect-error Host setup remains concretely typed.
  d.start({ path: "arbitrary.yml" });
  void [tool, custom];
  await d.disconnect();
  await c.close();
}
void [pitch, q, unit, time, use];
