import { createHealthApi } from "health-codec/api";
import { senselDevice, type SenselOptions } from "health-codec/local/sensel";
declare const options: Omit<SenselOptions, "signal">;
const d = createHealthApi({
  d: senselDevice({ force: true, profile: true }, options),
}).device("d");
async function use() {
  await d.start({});
  const r = await d.getForce();
  if (r.status === "ok") {
    const values: Float32Array | undefined = r.data.force.image?.values;
    if (r.raw.kind === "frame") {
      const native: number = r.raw.frame.timestamp;
      void native;
    }
    void values;
  }
  const p: Promise<Uint8Array> = d.api.connection().readRegister(0, 6);
  void p;
  // @ts-expect-error no calibrated pressure offering
  d.getPressure();
  await d.disconnect();
}
void use;
