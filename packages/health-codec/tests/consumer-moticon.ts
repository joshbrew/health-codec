import { createHealthApi } from "../dist/api/index.js";
import {
  moticonTextDevice,
  moticonUdpDevice,
  type MoticonTextInput,
  type MoticonUdpLayout,
} from "../dist/local/moticon.js";
declare const input: MoticonTextInput, layout: MoticonUdpLayout;
const source = {
  targetUserId: "u",
  connectionId: "c",
  deviceId: "d",
  transport: "file",
};
const d = createHealthApi({
  d: moticonTextDevice(
    { pressure: true, events: true, profile: true },
    { source, open: () => input },
  ),
}).device("d");
async function use() {
  await d.start({});
  const r = await d.getPressure();
  if (r.status === "ok") {
    const values: Float64Array = r.data.pressure.channels[0].values;
    const unit: string = r.data.pressure.channels[0].column.unit;
    const times: Float64Array = r.raw.batch.times;
    void [values, unit, times];
  }
  const p = d.api.connection().metadata();
  const relative: "device" = p.clock.kind;
  void relative;
  // @ts-expect-error no EEG offering on selected insole handle
  d.getEeg();
  // @ts-expect-error no alternate native alias
  d.specific;
  await d.disconnect();
}
void use;
const udp = moticonUdpDevice(
  { force: true },
  {
    source,
    layout,
    openDatagrams: async () => ({
      closed: false,
      ready: Promise.resolve(),
      async read() {
        return { bytes: new Uint8Array(), receivedTimeMs: 1 };
      },
      async close() {
        return { forced: false };
      },
    }),
  },
);
void udp;
