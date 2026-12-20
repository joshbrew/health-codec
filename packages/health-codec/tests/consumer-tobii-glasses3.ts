import { createHealthApi } from "../dist/api/index.js";
import {
  connectGlasses3,
  glasses3Device,
  type Glasses3Vector3,
} from "../dist/local/tobii-glasses3.js";
const client = await connectGlasses3({ url: "ws://selected-host/websocket" });
const level: number = (await client.get("/system/battery.level")).data;
const serial: string | null = (
  await client.get("/system.recording-unit-serial")
).data;
await client.set("/rudimentary.scene-quality", 60);
// @ts-expect-error Read-only native property.
client.set("/system.version", "changed");
// @ts-expect-error Native property expects a number.
client.set("/rudimentary.scene-quality", "60");
// @ts-expect-error No invented native path.
client.get("/system.patient-diagnosis");
await client.call("/rudimentary!send-event", ["trial", { value: 1 }]);
// @ts-expect-error Action arguments have an exact native tuple shape.
client.call("/rudimentary!send-event", [1, {}]);
await client.call(
  "/recordings/01234567-89ab-cdef-0123-456789abcdef!meta-insert",
  ["key", null],
);
await client.subscribe("/rudimentary:gaze", (r) => {
  const x: number | null | undefined = r.body[1].gaze2d?.[0];
  const stamp: number = r.body[0];
  void [x, stamp];
});
const board = createHealthApi({
  board: glasses3Device({
    url: "ws://selected-host/websocket",
    source: {
      targetUserId: "owner",
      connectionId: "session",
      deviceId: "unit",
      transport: "websocket",
    },
    serial: "expected",
    metrics: ["gaze", "pupil"],
  }),
}).device("board");
const gaze = await board.getGaze();
if (gaze.status === "ok") {
  const x: number | null | undefined = gaze.data.gaze.gaze2d?.[0];
  if (gaze.raw.kind === "gaze") {
    const origin: Glasses3Vector3 | null | undefined =
      gaze.raw.native.body[1].eyeleft?.gazeorigin;
    void origin;
  }
  void x;
}
// @ts-expect-error Only selected metrics are present on this handle.
board.getGyroscope();
// @ts-expect-error One canonical native-tools property.
board.specific;
await board.api.connection().client.get("/system.version");
void [level, serial];
