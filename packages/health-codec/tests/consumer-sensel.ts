import { createHealthApi } from "../dist/api/index.js";
import { senselDevice, type SenselOptions } from "../dist/local/sensel.js";
declare const options: Omit<SenselOptions, "signal">;
const d = createHealthApi({
  d: senselDevice({ force: true, profile: true, accelerometer: true }, options),
}).device("d");
async function use() {
  await d.start({});
  const r = await d.getForce();
  if (r.status === "ok") {
    const native: Uint16Array | undefined = r.data.force.image?.rawCounts;
    if (r.raw.kind === "frame") {
      const t: number = r.raw.frame.timestamp;
      void t;
    }
    void native;
  }
  const m = d.api.connection().metadata();
  const s: string = m.serial;
  const p: Promise<Uint8Array> = d.api.connection().readRegister(64, 1);
  void [s, p];
  // @ts-expect-error force counts do not imply physical pressure units
  d.getPressure();
  // @ts-expect-error one canonical native tools property
  d.specific;
  await d.disconnect();
}
void use;
