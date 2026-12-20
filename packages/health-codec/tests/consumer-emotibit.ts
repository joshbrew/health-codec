import { createHealthApi } from "../dist/api/index.js";
import {
  emotiBitDevice,
  type EmotiBitDatagramPort,
  emotiBitSignal,
  decodeEmotiBitPacket,
} from "../dist/local/emotibit.js";
declare const port: EmotiBitDatagramPort;
const e = createHealthApi({
  e: emotiBitDevice(["ppg", "eda", "events"], {
    source: {
      targetUserId: "u",
      connectionId: "c",
      deviceId: "e",
      transport: "udp",
    },
    openDatagrams: () => port,
  }),
}).device("e");
await e.start({});
const r = await e.getPpg();
if (r.status === "ok") {
  const tag: "PI" | "PR" | "PG" = r.data.ppg[0].tag;
  const values: Float64Array = r.data.ppg[0].samples;
  const quality: Uint8Array = r.data.ppg[0].finite;
  const raw: Uint8Array = r.raw.raw;
  void [tag, values, quality, raw];
}
const events = await e.getEvents();
if (events.status === "ok") {
  const code: string | number = events.data.events[0].code.value;
  void code;
}
// @ts-expect-error No derived HRV metric is invented from native IBI.
e.getHrv();
// @ts-expect-error Unselected motion metric is not advertised in type hints.
e.getAccelerometer();
// @ts-expect-error Host-pinned setup is empty.
e.start({ deviceId: "other" });
// @ts-expect-error Native tools property is canonical.
e.specific;
const packet = decodeEmotiBitPacket(new Uint8Array());
const signal = emotiBitSignal(packet);
if (signal) {
  const reliability: number = signal.header.dataReliability;
  void reliability;
}
await e.api.connection().read();
await e.disconnect();
const { emotiBitOscDevice, decodeEmotiBitInfoJson } =
  await import("../dist/local/emotibit.js");
const sidecar = decodeEmotiBitInfoJson(new Uint8Array());
const osc = createHealthApi({
  osc: emotiBitOscDevice(["ppg", "temperature"], {
    source: {
      targetUserId: "u",
      connectionId: "c",
      deviceId: "o",
      transport: "osc",
    },
    info: sidecar,
    openDatagrams: () => port,
  }),
}).device("osc");
await osc.start({});
const value = await osc.getPpg();
if (value.status === "ok") {
  const values: Float32Array = value.data.ppg[0].samples;
  const tag: "PI" | "PR" | "PG" = value.data.ppg[0].tag;
  const time: bigint | undefined = value.data.ppg[0].raw.bundleTimeTags[0];
  const units: string | undefined = value.data.ppg[0].metadata?.units;
  void [values, tag, time, units];
  // @ts-expect-error OSC has no original native header.
  value.data.ppg[0].header;
}
// @ts-expect-error OSC relay does not forward original markers/logs as canonical events.
osc.getEvents();
// @ts-expect-error No unselected motion getter.
osc.getAccelerometer();
