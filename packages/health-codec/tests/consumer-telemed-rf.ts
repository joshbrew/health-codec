import { createHealthApi } from "health-codec/api";
import {
  openTelemedRf,
  telemedRfDevice,
  decodeTelemedRfHeader,
} from "health-codec/files/telemed";
declare const source: {
  size: number;
  read(o: number, n: number, signal?: AbortSignal): Promise<Uint8Array>;
  nativeTool(): number;
};
async function hints() {
  const file = await openTelemedRf(source, {
      format: "auto",
      rowTimestampUnit: "unresolved",
    }),
    r = await file.read();
  if (r.frame) {
    const x: Int32Array = r.frame.header.beamGeometryWords;
    const ts: Uint32Array | undefined = r.frame.header.rowTimestamps;
    void [x, ts];
    if (r.frame.kind === "iq") {
      const i: Int16Array = r.frame.i,
        q: Int16Array = r.frame.q;
      void [i, q];
    }
    // @ts-expect-error There is no inferred per-frame epoch timestamp.
    r.frame.timestamp;
  }
  const tool: number = file.api.source().nativeTool();
  void tool;
  const device = createHealthApi({
    rf: telemedRfDevice({
      open: (input: { file: string }) => {
        void input;
        return { input: source };
      },
    }),
  }).device("rf");
  await device.start({ file: "selected" });
  const image = await device.getImaging();
  if (image.status === "ok" && image.data.imaging?.kind === "iq") {
    const data: Int16Array = image.data.imaging.q;
    void data;
  }
  const custom: number = device.api.connection().api.source().nativeTool();
  void custom;
  // @ts-expect-error One-plane frames do not advertise a Q array without narrowing.
  r.frame!.q;
  // @ts-expect-error No native scanner control is invented by file playback.
  device.api.connection().freeze();
  // @ts-expect-error Source setup preserves concrete host input.
  device.start({ path: "other.bin" });
  // @ts-expect-error Clock labels do not invent known nanoseconds or a conversion.
  openTelemedRf(source, { rowTimestampUnit: "nanoseconds" });
  const h = decodeTelemedRfHeader(new Uint8Array(), "RF0004");
  const count: number | undefined = h.native.number_of_frames;
  void count;
  await file.close();
  await device.disconnect();
}
void hints;
