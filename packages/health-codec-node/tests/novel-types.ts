import { createHealthApi } from "health-codec/api";
import { novelAsciiDevice, type NovelInput } from "health-codec/local/novel";
declare const input: NovelInput;
const d = createHealthApi({
  d: novelAsciiDevice(
    "loadsol-ios-ascii",
    { force: true, profile: true },
    {
      source: {
        targetUserId: "u",
        connectionId: "c",
        deviceId: "d",
        transport: "file",
      },
      open: () => input,
      columns: [
        { label: "native time", kind: "time", unit: "s" },
        { label: "native force", kind: "force", unit: "N", clockColumn: 0 },
      ],
    },
  ),
}).device("d");
async function use() {
  await d.start({});
  const r = await d.getForce();
  if (r.status === "ok") {
    const f: Float64Array = r.data.force.channels[0].values;
    const t: Float64Array = r.data.force.channels[0].times;
    const provenance: "host-declared" = r.raw.batch.header.layoutProvenance;
    void [f, t, provenance];
  }
  const line: string = d.api.connection().metadata().native.commentLine;
  void line;
  // @ts-expect-error loadsol is a force export,not a pressure geometry mapping
  d.getPressure();
  await d.disconnect();
}
void use;
