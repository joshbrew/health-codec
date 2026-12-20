import { parentPort, workerData } from "node:worker_threads";
import { loadLsl } from "../../src/lsl.mjs";
const { api, lib, check } = loadLsl(workerData.libraryPath),
  c = workerData.config,
  types = {
    eeg: ["EEG", 500, 1],
    accelerometer: ["Accelerometer", 100, 1],
    events: ["Markers", 0, 4],
    quality: ["Quality", 1, 1],
  },
  [type, rate, format] = types[c.kind];
const info = api.createInfo(
    "Original NIC profile source",
    type,
    c.channels.length,
    rate,
    format,
    c.sourceId,
  ),
  desc = api.getDesc(info),
  group = api.append(desc, "channels");
for (const row of c.channels) {
  const ch = api.append(group, "channel");
  api.appendValue(ch, "label", row.label);
  api.appendValue(ch, "unit", row.unit);
}
let outlet = api.createOutlet(info, 0, 128, 1);
api.destroyInfo(info);
const native = lib.func("void *lsl_get_info(void *outlet)")(outlet),
  uid = api.getUid(native);
api.destroyInfo(native);
const push = lib.func(
  `int lsl_push_chunk_${format === 4 ? "i" : "f"}tn(void *outlet,void *values,unsigned long count,void *times)`,
);
parentPort.postMessage({ ready: true, uid });
parentPort.on("message", (m) => {
  try {
    let result;
    if (m.op === "consumers") result = Boolean(api.consumers(outlet));
    else if (m.op === "push") {
      const now = api.clock() - 0.1,
        times = Float64Array.of(now, now + 0.002, now + 0.004),
        values =
          format === 4
            ? Int32Array.of(16777217, 0, -2147483648)
            : new Float32Array(c.channels.length * 3);
      if (format !== 4)
        for (let n = 0; n < 3; n++)
          for (let i = 0; i < c.channels.length; i++)
            values[n * c.channels.length + i] =
              n === 0 ? 1.25 + i : n === 1 ? -2.5 - i : NaN;
      check(push(outlet, values, values.length, times));
      result = { times: [...times] };
    } else if (m.op === "close") {
      api.destroyOutlet(outlet);
      outlet = undefined;
      parentPort.postMessage({ id: m.id, result: { closed: true } });
      parentPort.close();
      return;
    } else throw Error("Unknown operation");
    parentPort.postMessage({ id: m.id, result });
  } catch (e) {
    parentPort.postMessage({ id: m.id, error: String(e) });
  }
});
