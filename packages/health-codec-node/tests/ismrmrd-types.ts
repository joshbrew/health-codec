import {
  openIsmrmrdFile,
  connectIsmrmrd,
  ismrmrdFileDevice,
  ismrmrdTcpDevice,
} from "health-codec-node/ismrmrd";
import { createHealthApi } from "health-codec/api";
const file = await openIsmrmrdFile({
    path: "C:/host/approved.bin",
    byteOrder: "little",
    sizeTBytes: 8,
  }),
  tcp = await connectIsmrmrd({ host: "127.0.0.1", port: 9002 });
const health = createHealthApi({
  file: ismrmrdFileDevice(),
  tcp: ismrmrdTcpDevice(),
});
await health.device("file").setup({ path: "C:/host/approved.bin" });
await health.device("tcp").setup({ host: "127.0.0.1", port: 9002 });
const read = await health.device("file").getImaging();
if (read.status === "ok" && read.data.imaging.kind === "waveform") {
  const id: number = read.data.imaging.header.waveform_id;
  const bytes: Uint8Array = read.data.imaging.data;
  void [id, bytes];
}
for await (const item of health.device("tcp").stream("imaging")) {
  if (item.status === "ok") {
    const raw: Uint8Array = item.data.imaging.raw;
    void raw;
  }
}
health.device("tcp").api.connection()?.stats();
// @ts-expect-error File setup cannot accept an arbitrary remote URL instead of a host path.
health.device("file").setup({ url: "https://example.invalid/file.mrd" });
// @ts-expect-error Port is required for explicit TCP setup.
health.device("tcp").setup({ host: "127.0.0.1" });
void [file, tcp];
