import { createHealthApi } from "health-codec/api";
import {
  intersonOpenIgtLinkDevice,
  connectIntersonOpenIgtLink,
} from "health-codec-node/interson";
async function hints() {
  const options = {
      host: "127.0.0.1",
      port: 18944,
      deviceName: "IntersonRF",
      format: "simpli-array-sdk2-rf" as const,
    },
    device = createHealthApi({
      scan: intersonOpenIgtLinkDevice(options),
    }).device("scan");
  await device.start({});
  const r = await device.getImaging();
  if (r.status === "ok" && r.data.imaging) {
    const lines: 127 = r.data.imaging.lines;
    const stamp: bigint | undefined =
      r.raw.native?.message.header.timestamp.raw;
    void [lines, stamp];
  }
  const pending: number = device.api
    .connection()
    .api.source()
    .api.connection()
    .stats().pendingBytes;
  void pending;
  // @ts-expect-error Generic setup cannot retarget a host-pinned peer.
  device.start({ host: "other" });
  // @ts-expect-error No vendor scan-control function is invented by receive-only TCP.
  device.api.connection().runScanner();
  const source = await connectIntersonOpenIgtLink(options);
  await source.close();
  await device.disconnect();
}
void hints;
