/** Original publisher-shaped source through actual liblsl, with implicit push timestamps. */
import { parentPort, workerData } from "node:worker_threads";
import { loadLsl } from "../../src/lsl.mjs";
import { config, descriptor } from "./mentalab-source.mjs";
const { api, lib, check } = loadLsl(workerData.libraryPath),
  c = config(
    workerData.kind,
    workerData.channelCount ? { channelCount: workerData.channelCount } : {},
  ),
  d = descriptor(c),
  info = api.createInfo(
    d.name,
    d.metadata.type,
    d.channels.length,
    d.sampleRateHz,
    c.kind === "markers" ? 3 : 1,
    d.metadata.sourceId,
  ),
  desc = api.getDesc(info);
if (c.kind !== "markers") {
  api.appendValue(desc, "manufacturer", "Mentalab");
  const group = api.append(desc, "channels");
  for (const r of d.fixtureRows) {
    const ch = api.append(group, "channel");
    for (const key of ["name", "unit", "type"])
      api.appendValue(ch, key, r[key]);
  }
}
let outlet = api.createOutlet(info, 0, 128, 1);
api.destroyInfo(info);
const nativeInfo = lib.func("void *lsl_get_info(void *outlet)")(outlet),
  uid = api.getUid(nativeInfo);
api.destroyInfo(nativeInfo);
const push =
  c.kind === "markers"
    ? lib.func("int lsl_push_sample_str(void *outlet, const char **values)")
    : lib.func(
        "int lsl_push_chunk_f(void *outlet, void *values, unsigned long count)",
      );
parentPort.postMessage({ ready: true, uid });
parentPort.on("message", (m) => {
  try {
    let result;
    if (m.op === "consumers") result = Boolean(api.consumers(outlet));
    else if (m.op === "push") {
      const before = api.clock();
      if (c.kind === "markers")
        for (const value of ["sw_7", "sw_7", "日本語🙂"])
          check(push(outlet, [value]));
      else {
        const values = Float32Array.from(
          { length: d.channels.length * 3 },
          (_, i) =>
            Math.floor(i / d.channels.length) === 2
              ? NaN
              : (i % d.channels.length) + 1.25,
        );
        check(push(outlet, values, values.length));
      }
      result = { before, after: api.clock() };
    } else if (m.op === "close") {
      if (outlet) api.destroyOutlet(outlet);
      outlet = undefined;
      parentPort.postMessage({ id: m.id, result: { closed: true } });
      parentPort.close();
      return;
    } else throw Error("Unknown producer request");
    parentPort.postMessage({ id: m.id, result });
  } catch (error) {
    parentPort.postMessage({ id: m.id, error: String(error) });
  }
});
