import {
  connectPcd,
  pcdDevice,
  type PcdNodeConnection,
} from "health-codec-node/ihe-pcd";
import { createHealthApi } from "health-codec/api";
import {
  selectPcdMetrics,
  type PcdReport,
} from "health-codec/clinical/ihe-pcd";
const c: PcdNodeConnection = await connectPcd({
  endpoint: { security: "plain", host: "127.0.0.1", port: 5000 },
});
const report: PcdReport | null = await c.read();
c.api.transport.api.socket.pause();
await c.api.transport.send(new Uint8Array());
await c.close();
const api = createHealthApi({ feed: pcdDevice() }),
  feed = await api.start("feed", {
    endpoint: { security: "plain", host: "127.0.0.1", port: 5000 },
  });
const native: PcdNodeConnection | undefined = feed.api.connection();
const result = await feed.getEvents();
if (result.status === "ok" && result.data.events) {
  const ecg = selectPcdMetrics(result.data.events, {
    ecg: { type: "NA", code: { identifier: "131329", codingSystem: "MDC" } },
  }).ecg[0];
  if (ecg.value.presence === "value") {
    const samples: readonly string[] = ecg.value.value.samples;
  }
}
// @ts-expect-error No legacy native-tools alias.
feed.specific;
void [report, native];
