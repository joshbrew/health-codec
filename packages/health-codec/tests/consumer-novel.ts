import { createHealthApi } from "../dist/api/index.js";
import { novelAsciiDevice, type NovelInput } from "../dist/local/novel.js";
declare const input: NovelInput;
const source = {
  targetUserId: "u",
  connectionId: "c",
  deviceId: "d",
  transport: "file",
};
const d = createHealthApi({
  d: novelAsciiDevice(
    "pedar-asc-99",
    { pressure: true, profile: true },
    { source, open: () => input },
  ),
}).device("d");
async function use() {
  await d.start({});
  const r = await d.getPressure();
  if (r.status === "ok") {
    const a: Float64Array = r.data.pressure.channels[0].times;
    const p: "pedar-asc-99" = r.raw.batch.header.profile;
    void [a, p];
  }
  const geom: "not-present" = d.api.connection().metadata().geometry;
  void geom;
  // @ts-expect-error no force offering without sensor geometry/area conversion
  d.getForce();
  // @ts-expect-error native tools have one canonical property
  d.specific;
  await d.disconnect();
}
void use;
novelAsciiDevice(
  "loadsol-ios-ascii",
  { force: true },
  // @ts-expect-error loadsol layout is required
  { source, open: () => input },
);
novelAsciiDevice(
  "pedar-asc-99",
  // @ts-expect-error pressure profile does not offer force
  { force: true },
  { source, open: () => input },
);
