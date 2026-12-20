import {
  openTekscanMovie,
  type TekscanMovieConnection,
  type TekscanCell,
  tekscanMovieDevice,
} from "health-codec/files/tekscan";
import { createHealthApi } from "health-codec/api";
declare const bytes: Uint8Array;
async function hints() {
  const c: TekscanMovieConnection = await openTekscanMovie(bytes, {
    source: {
      targetUserId: "authorized",
      connectionId: "file",
      deviceId: "observed",
      transport: "file",
    },
    expected: {
      version: "observed version",
      hardware: "observed hardware",
      sensorType: "FSCAN",
    },
  });
  const r = await c.read();
  if (r) {
    const value: TekscanCell = r.frame.cells[0],
      time: number | undefined = r.frame.elapsedSeconds,
      rows: number = r.frame.shape[0],
      source: string = r.source.targetUserId;
    void [value, time, rows, source];
    // @ts-expect-error original native geometry cannot be mutated
    r.header.rows = 1;
    // @ts-expect-error original parsed cells are readonly
    r.frame.cells[0] = 0;
  }
  await c.close();
}
openTekscanMovie(bytes, {
  source: {
    targetUserId: "a",
    connectionId: "b",
    deviceId: "c",
    transport: "file",
  },
  // @ts-expect-error all three independent expected source pins are required
  expected: { version: "x" },
});
void hints;
const foot = createHealthApi({
  foot: tekscanMovieDevice(
    { profile: true, pressure: { unit: "PSI" }, activity: true },
    {
      connect: (file: Blob, signal) =>
        openTekscanMovie(file, {
          signal,
          source: {
            targetUserId: "authorized",
            connectionId: "file",
            deviceId: "observed",
            transport: "file",
          },
          expected: { version: "x", hardware: "y", sensorType: "FSCAN" },
        }),
    },
  ),
}).device("foot");
async function commonHints() {
  await foot.start(new Blob());
  const p = await foot.getProfile();
  if (p.status === "ok") {
    const rows: number = p.data.profile.rows;
    void rows;
  }
  const r = await foot.getPressure();
  if (r.status === "ok") {
    const c: TekscanCell = r.data.pressure.frame.cells[0],
      raw: readonly string[] = r.raw.frame.rawRows;
    void [c, raw];
  }
  const metadata = foot.api.connection().metadata();
  void metadata;
}
void commonHints;
