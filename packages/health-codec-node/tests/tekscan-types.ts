import {
  tekscanMovieDevice,
  openTekscanMovieFile,
  type TekscanFileOptions,
} from "health-codec-node/tekscan";
import { createHealthApi } from "health-codec/api";
declare const options: Omit<TekscanFileOptions, "signal">;
const d = createHealthApi({
  foot: tekscanMovieDevice(
    { activity: true, profile: true, pressure: { unit: "PSI" } },
    options,
  ),
}).device("foot");
async function hints() {
  await d.start({});
  const profile = await d.getProfile();
  if (profile.status === "ok") {
    const rows: number = profile.data.profile.rows;
    void rows;
  }
  const r = await d.getPressure();
  if (r.status === "ok") {
    const cell: number | bigint | string = r.data.pressure.frame.cells[0];
    const unit: string = r.data.pressure.unit;
    void [cell, unit];
  }
  const c = d.api.connection(),
    pending: 0 | 1 = c.stats().pending,
    forced: boolean = (await c.close()).forced;
  void [pending, forced];
  // @ts-expect-error runtime setup cannot replace host-fixed files
  await d.start({ path: "other" });
  // @ts-expect-error raw counts are not declared physical pressure
  tekscanMovieDevice({ pressure: { unit: "raw" } }, options);
  const native = await openTekscanMovieFile(options);
  const n: number = native.metadata().columns;
  void n;
}
void hints;
