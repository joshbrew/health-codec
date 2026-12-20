import {
  openClariusRaw,
  clariusRawDevice,
  decodeClariusRawHeader,
  type ClariusRawFrame,
} from "../src/files/clarius.js";
import { createHealthApi } from "../src/api/index.js";
declare const source: {
  readonly size: number;
  read(
    offset: number,
    length: number,
    signal?: AbortSignal,
  ): Promise<Uint8Array>;
  nativeTool(): string;
};
async function use() {
  const r = await openClariusRaw(source, { kind: "iq" }),
    frame = (await r.read()).frame;
  const tool: string = r.api.source().nativeTool();
  if (frame) {
    const samples: Int16Array = frame.samples;
    const time: bigint = frame.timestampNs;
    const exactKind: "iq" = frame.kind;
    void [samples, time, exactKind];
  }
  const e = await openClariusRaw(new Blob(), { kind: "envelope" });
  const f = (await e.read()).frame;
  if (f) {
    const samples: Uint8Array = f.samples;
    void samples;
  }
  const def = clariusRawDevice({
    kind: "rf",
    open: (input: { readonly selected: string }) => {
      void input;
      return { input: source, close: async () => ({ forced: false }) };
    },
  });
  const d = createHealthApi({ scan: def }).device("scan");
  await d.start({ selected: "host-approved" });
  const image = await d.getImaging();
  if (image.status === "ok" && image.data.imaging) {
    const data: Int16Array = image.data.imaging.samples;
    const original: Uint8Array = image.raw.frame!.raw;
    void [data, original];
  }
  const native: string = d.api.connection().api.source().nativeTool();
  await d.api.connection().seek(1);
  const position: ClariusRawFrame<"rf"> = await d.api.connection().readFrame(0);
  // @ts-expect-error Native timestamps cannot be represented by a JS number without potential loss.
  const lossy: number = position.timestampNs;
  // @ts-expect-error Header metadata does not imply PPG support.
  def.getPpg();
  // @ts-expect-error Setup retains the host opener's exact expected input type.
  d.start({ file: "anything" });
  // @ts-expect-error Archive extraction is not performed by this native .raw reader.
  openClariusRaw(source, { decompress: true });
  void [tool, native, lossy];
  await d.disconnect();
}
decodeClariusRawHeader(new Uint8Array(20));
void use;
