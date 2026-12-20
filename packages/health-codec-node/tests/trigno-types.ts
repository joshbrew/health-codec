import { createTrignoSession, trignoDevice } from "health-codec-node/trigno";
import { createHealthApi } from "health-codec/api";
declare const source: {
  targetUserId: string;
  connectionId: string;
  deviceId: string;
  transport: "tcp";
};
const head = createHealthApi({
  head: trignoDevice({ emg: "primary", accelerometer: "aux" }),
}).device("head");
await head.setup({
  source,
  ownership: "exclusive",
  slots: [1, 2],
});
const r = await head.getEmg();
const motion = await head.getAccelerometer();
if (motion.status === "ok") {
  const p: "aux" = motion.data.accelerometer.port;
  void p;
}
if (r.status === "ok") {
  const kind: "row-major" = r.data.emg.samples.layout;
  void kind;
}
const info = await head.api.connection().ready;
const raw: string = info.sensors[0].channels![0].raw.rate.text;
void raw;
const close = await head.api.connection().close();
const forced: boolean = close.forced;
void forced;
const samples = await head.api.connection().queryChannel(1, 1, "samples");
const count: number = samples.value;
void count;
// @ts-expect-error Native acquisition ownership must be explicit.
createTrignoSession({ source });
// @ts-expect-error No native channel query named samplesPerSecond is fabricated.
head.api.connection().queryChannel(1, 1, "samplesPerSecond");
