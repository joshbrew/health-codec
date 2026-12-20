import { createHealthApi } from "../dist/api/index.js";
import {
  viatomFhr666Device,
  createViatomFhr666,
  type ViatomFhr666Options,
  type ViatomFhr666Frame,
  type ViatomFhr666Info,
} from "../dist/local/viatom/fhr666.js";
declare const options: ViatomFhr666Options;
const d = createHealthApi({
  meter: viatomFhr666Device(
    { heartRate: true, audio: true, events: true, profile: true },
    options,
  ),
}).device("meter");
await d.start({});
const h = await d.getHeartRate();
if (h.status === "ok") {
  const values: Uint8Array = h.data.heartRate.values,
    unit: "native-hr-byte" = h.data.heartRate.unit,
    info: ViatomFhr666Info = h.data.heartRate.parameters;
  void [values, unit, info];
  if (h.raw.kind === "fhr666-data") {
    const f: ViatomFhr666Frame = h.raw.frame;
    void f;
  }
}
const a = await d.getAudio();
if (a.status === "ok") {
  const raw: Uint8Array = a.data.audio.raw,
    encoding: "unspecified" = a.data.audio.encoding,
    rate: null = a.data.audio.sampleRateHz,
    channels: null = a.data.audio.channels,
    index: number = a.data.audio.startByteIndex;
  void [raw, encoding, rate, channels, index];
}
const native = d.api.connection(),
  id: 28 = native.metadata().sdkModelId,
  last: ViatomFhr666Info | null = native.metadata().lastInfo;
void [id, last];
const next = await native.read();
if (next?.data.kind === "opaque") {
  const reason: "short-info" | "unknown-command" = next.data.reason;
  void reason;
}
// @ts-expect-error Source info query is a stub;profile is passive latest report.
native.getInfo();
// @ts-expect-error No undocumented stream writer.
native.startRealtime();
// @ts-expect-error No unestablished PCM format/sampling option.
createViatomFhr666({ ...options, audioEncoding: "pcm" });
// @ts-expect-error No native clock.
native.metadata().deviceTime;
// @ts-expect-error One canonical native property.
d.specific;
// @ts-expect-error Unsupported common metric absent.
d.getPpg();
