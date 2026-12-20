import { createHealthApi } from "../dist/api/index.js";
import {
  gazepointDevice,
  connectGazepoint,
  type GazepointPort,
  decodeGazepointMessage,
  encodeGazepointCommand,
  type GazepointFlag,
} from "../dist/local/gazepoint.js";
declare const port: GazepointPort;
const source = {
  targetUserId: "u",
  connectionId: "c",
  deviceId: "gp3",
  transport: "tcp",
};
const eyes = createHealthApi({
  eyes: gazepointDevice(["gaze", "pupil", "events"], {
    source,
    openPort: () => port,
  }),
}).device("eyes");
await eyes.start({});
const gaze = await eyes.getGaze();
if (gaze.status === "ok") {
  const x: number | undefined = gaze.data.gaze.BPOGX;
  const valid: GazepointFlag | undefined = gaze.data.gaze.FPOGV;
  const raw: Uint8Array = gaze.raw.message.raw;
  void [x, valid, raw];
}
const pupil = await eyes.getPupil();
if (pupil.status === "ok") {
  const meters: number | undefined = pupil.data.pupil.LPUPILD;
  const pixels: number | undefined = pupil.data.pupil.LPD;
  void [meters, pixels];
}
const events = await eyes.getEvents();
if (events.status === "ok") {
  const code: string | number = events.data.events[0].code.value;
  const native = events.raw.message;
  if (native.tag === "CAL" && "points" in native.data) {
    const point: number = native.data.points[0].LX;
    void point;
  }
  void code;
}
const c = eyes.api.connection();
const freq: bigint = (await c.get("TIME_TICK_FREQUENCY")).data.FREQ;
const geom: number = (
  await c.set("SCREEN_SIZE", { X: -1920, Y: 0, WIDTH: 1920, HEIGHT: 1080 })
).data.WIDTH;
await c.set("CALIBRATE_SHOW", { STATE: 1 });
await c.set("CALIBRATE_ADDPOINT", { X: 0.5, Y: 0.5 });
const points = (await c.get("CALIBRATE_ADDPOINT")).data.points;
const serial: string = (await c.get("SERIAL_ID")).data.VALUE;
// @ts-expect-error Read-only native command has no SET.
c.set("TIME_TICK_FREQUENCY", { FREQ: 1n });
// @ts-expect-error State is a native0|1 flag.
c.set("ENABLE_SEND_DATA", { STATE: true });
// @ts-expect-error Canonical native tools property only.
eyes.specific;
// @ts-expect-error Host-pinned setup cannot retarget a user.
eyes.start({ source: { ...source, targetUserId: "other" } });
const onlyGaze = createHealthApi({
  e: gazepointDevice(["gaze"], { source, openPort: () => port }),
}).device("e");
// @ts-expect-error Unselected metric has no getter.
onlyGaze.getPupil();
const native = decodeGazepointMessage(new Uint8Array());
if (native.tag === "REC") {
  const ticks: bigint | undefined = native.data.TIME_TICK;
  void ticks;
}
encodeGazepointCommand("SET", "CALIBRATE_CLEAR", {});
const connection = await connectGazepoint({ source, openPort: () => port });
await connection.close();
void [freq, geom, points, serial];

const body = createHealthApi({
  b: gazepointDevice(["heartRate", "eda", "pupil"], {
    source,
    openPort: () => port,
    fields: ["PUPILMM", "HR_PULSE", "DIAL", "BLINK", "TTL", "PIX"],
    expectedTrackerId: 1,
  }),
}).device("b");
await body.start({});
const hr = await body.getHeartRate();
if (hr.status === "ok") {
  const bpm: number | undefined = hr.data.heartRate.HR;
  const validity: GazepointFlag | undefined = hr.data.heartRate.HRV;
  const pulse: number | undefined = hr.data.heartRate.HRP;
  void [bpm, validity, pulse];
}
const skin = await body.getEda();
if (skin.status === "ok") {
  const ohms: number | undefined = skin.data.eda.GSR;
  void ohms;
}
const mm = await body.getPupil();
if (mm.status === "ok") {
  const millimeters: number | undefined = mm.data.pupil.LPMM;
  void millimeters;
}
const tracker = await body.api.connection().get("TRACKER_ID");
const active: number = tracker.data.ACTIVE_ID;
void active;
await body.api.connection().set("USER_DATA", { VALUE: "trial", DUR: 1 });
await body.api.connection().set("TRACKER_DISPLAY", { STATE: 0, TRAY: 1 });
await body.api.connection().set("MARKER_PIX", { VALUE: 7.16, STATE: 1 });
await body.api.connection().set("AAC_FILTER", { VALUE: 15 });
// @ts-expect-error HRV is a validity field; no variability getter is offered by this device selection.
body.getHrv();
// @ts-expect-error Native HRP does not establish a calibrated ECG source.
body.getEcg();
// @ts-expect-error SEARCH is read-only in the audited parameter table.
body.api.connection().set("TRACKER_ID", { ACTIVE_ID: 1, SEARCH: "GAZE" });
// @ts-expect-error DUR is exactly0 or1.
body.api.connection().set("USER_DATA", { VALUE: "trial", DUR: 2 });
