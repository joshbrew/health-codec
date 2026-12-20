import { createHealthApi } from "health-codec/api";
import {
  emWaveDatabaseDevice,
  type EmWaveDatabaseOptions,
  type EmWaveDatabaseInfo,
} from "health-codec-node/heartmath/emdb";
declare const options: EmWaveDatabaseOptions<true>;
const d = createHealthApi({ d: emWaveDatabaseDevice(options) }).device("d");
await d.start({});
const r = await d.getHrv();
if (r.status === "ok") {
  const native: bigint | number = r.raw.metadata.native.TestRecID;
  const words: Int32Array | undefined = r.data.hrv.liveIbi.native?.values;
  void [native, words];
}
await d.getPpg();
const info: EmWaveDatabaseInfo = d.api.database().metadata();
const rowIdBits: 64 = info.rowIdBits;
const count: number = (await d.api.database().stats()).blobBytesRead;
const error: string | undefined = d.api.database().lastFailure?.code;
void [rowIdBits, count, error];
// @ts-expect-error Runtime paths/SQL/session selection remain host-owned.
await d.start({ path: "other" });
// @ts-expect-error No live sensor commands are invented.
d.api.connection().startSensor();
// @ts-expect-error No compatibility alias.
d.specific;
