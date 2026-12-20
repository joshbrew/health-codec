import { createHealthApi } from "health-codec/api";
import {
  openTelemedChannel,
  telemedChannelDevice,
  decodeTelemedChannelHeader,
} from "health-codec/files/telemed";
declare const source: {
  readonly size: number;
  read(
    offset: number,
    length: number,
    signal?: AbortSignal,
  ): Promise<Uint8Array>;
  customTool(): string;
};
async function hints() {
  const file = await openTelemedChannel(source);
  const tool: string = file.api.source().customTool();
  const frame = await file.readFrame(0);
  const counts: Int16Array = frame.samples;
  const native: Int32Array = frame.header.native.pulseIndices;
  void [tool, counts, native];
  const probe = createHealthApi({
    p: telemedChannelDevice({
      open: (input: { capture: string }) => {
        void input;
        return { input: source };
      },
    }),
  }).device("p");
  await probe.start({ capture: "selected" });
  const r = await probe.getImaging();
  if (r.status === "ok" && r.data.imaging) {
    const order: "beam-channel-sample" = r.data.imaging.order;
    const data: Int16Array = r.raw.frame!.samples;
    void [order, data];
  }
  const custom: string = probe.api.connection().api.source().customTool();
  void custom;
  // @ts-expect-error The file contains no source frame timestamp.
  frame.timestamp;
  // @ts-expect-error No unimplemented scanner control is fabricated by playback.
  probe.api.connection().runScanner();
  // @ts-expect-error Setup preserves the concrete host selection type.
  probe.start({ path: "arbitrary.bin" });
  // @ts-expect-error No sleep metric is advertised for RF recordings.
  probe.getSleep();
  const h = decodeTelemedChannelHeader(new Uint8Array());
  const n: number | undefined = h.native.Start_Depth;
  void n;
  await probe.disconnect();
  await file.close();
}
void hints;
