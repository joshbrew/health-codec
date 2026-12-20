import { createHealthApi } from "health-codec/api";
import {
  trignoDevice,
  createTrignoConnection,
} from "health-codec/local/trigno";
import type { TrignoClientOptions } from "health-codec/local/trigno";
declare const options: TrignoClientOptions;
const head = createHealthApi({
  head: trignoDevice({emg:"primary"}, (_input: { device: string }) =>
    createTrignoConnection(options),
  ),
}).device("head");
await head.setup({ device: "owned-base" });
const result = await head.getEmg();
if (result.status === "ok") {
  const samples: Float32Array = result.data.emg.samples.values;
  const clock: null = result.data.emg.acquisitionTimestamps;
  void [samples, clock];
}
const reply = await head.api.connection().queryChannel(1, 1, "units");
const text: string = reply.text;
void text;
const frame = await head.api.connection().query("frameInterval");
const seconds: number = frame.value;
void seconds;
const master = await head.api.connection().query("master");
const owns: boolean = master.value;
void owns;
// @ts-expect-error Native query names do not accept arbitrary write/control strings.
head.api.connection().query("MASTER");
// @ts-expect-error Setup retains the host's device input.
head.setup({});
