import { createHealthApi } from "health-codec/api";
import {
  intersonRfDevice,
  openIntersonRfSource,
  type IntersonRfPacket,
} from "health-codec/local/interson";
declare const source: {
  format: "simpli-array-sdk2-rf";
  read(
    signal: AbortSignal,
  ): Promise<IntersonRfPacket<{ ticks: bigint; status: Uint16Array }> | null>;
  close(): Promise<{ forced: boolean }>;
  sdkStatus(): { version: string };
};
async function hints() {
  const def = intersonRfDevice({
      format: "simpli-array-sdk2-rf",
      open: (_input: { owner: string }) => source,
    }),
    d = createHealthApi({ scan: def }).device("scan");
  await d.start({ owner: "selected" });
  const r = await d.getImaging();
  if (r.status === "ok" && r.data.imaging) {
    const lines: 127 = r.data.imaging.lines;
    const ticks: bigint | undefined = r.raw.native?.ticks;
    void [lines, ticks];
  }
  const version: string = d.api.connection().api.source().sdkStatus().version;
  void version;
  const e = await d.getEvents();
  if (e.status === "ok") {
    const kind: "rf" | "event" | "end" | "profile" = e.data.events.kind;
    void kind;
  }
  // @ts-expect-error Source setup keeps its concrete expected owner input.
  d.start({ path: "invented" });
  // @ts-expect-error Source wrapper exposes no guessed sleep API.
  d.getSleep();
  const raw = await openIntersonRfSource(
    { owner: "selected" },
    { format: "simpli-array-sdk2-rf", open: (_: { owner: string }) => source },
  );
  const info: string = raw.api.source().sdkStatus().version;
  void info;
  await raw.close();
  await d.disconnect();
}
void hints;
