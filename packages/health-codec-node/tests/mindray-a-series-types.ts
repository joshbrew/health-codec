import {
  mindrayAseriesDevice,
  adoptMindrayAseriesSocket,
  type MindrayAseriesNodeConnection,
} from "health-codec-node/mindray-a-series";
import type { Hl7DuplexSocket } from "health-codec-node/hl7-v2";
import { createHealthApi } from "health-codec/api";
declare const socket: Hl7DuplexSocket & { customNativeMethod(): number };
const c = adoptMindrayAseriesSocket(socket, {
  security: "plain",
  codec: { profile: "a-series-dsp-03.03.00" },
});
const precise: number = c.api.transport.api.socket.customNativeMethod();
void precise;
const api = createHealthApi({ feed: mindrayAseriesDevice() });
async function hints() {
  const feed = await api.start("feed", {
    endpoint: { security: "plain", host: "127.0.0.1", port: 5000 },
    codec: { profile: "a-series-dsp-03.03.00" },
  });
  const native: MindrayAseriesNodeConnection = feed.api.connection();
  native.api.transport.api.socket.pause();
  const pressure = await feed.getPressure();
  if (pressure.status === "ok") {
    const done: boolean = pressure.data.pressure.done;
    const counts: readonly string[] | undefined =
      pressure.data.pressure.waveforms[0]?.samples;
    void [done, counts];
    if (!pressure.raw.done) {
      const time: number = pressure.raw.native.readTimeMs;
      void time;
    }
  }
  await feed.disconnect();
  const forced: boolean | undefined = feed.api.lastCloseResult?.forced;
  const cursor: boolean | undefined = feed.api.lastCloseResult?.cursorSettled;
  const nativeForced: boolean | undefined =
    feed.api.lastCloseResult?.native?.forced;
  const stopped: false | undefined =
    feed.api.lastCloseResult?.nativeAcquisitionStopped;
  void [cursor, nativeForced, stopped];
  void forced;
  // @ts-expect-error No duplicate native-tools alias.
  feed.specific;
}
void hints;
