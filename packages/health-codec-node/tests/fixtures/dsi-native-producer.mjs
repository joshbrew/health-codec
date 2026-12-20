/** Original synthetic dsi2lsl-profile outlet through the actual liblsl C ABI, in a test worker. */
import { parentPort, workerData } from "node:worker_threads";
import { loadLsl } from "../../src/lsl.mjs";
const { api, lib, check } = loadLsl(workerData.libraryPath),
  info = api.createInfo(
    "Original DSI profile source",
    "EEG",
    4,
    300,
    1,
    workerData.sourceId,
  );
const desc = api.getDesc(info);
api.appendValue(desc, "manufacturer", "WearableSensing");
const group = api.append(desc, "channels");
for (const label of ["C3", "C4", "TRG", "AUX"]) {
  const ch = api.append(group, "channel");
  api.appendValue(ch, "label", label);
  api.appendValue(ch, "unit", "microvolts");
  api.appendValue(ch, "type", "EEG");
}
api.appendValue(api.append(desc, "reference"), "label", "A1/2+A2/2");
let outlet = api.createOutlet(info, 0, 128, 1);
api.destroyInfo(info);
const nativeInfo = lib.func("void *lsl_get_info(void *outlet)")(outlet),
  uid = api.getUid(nativeInfo);
api.destroyInfo(nativeInfo);
const push = lib.func(
  "int lsl_push_chunk_ftn(void *outlet, void *values, unsigned long count, void *times)",
);
parentPort.postMessage({ ready: true, uid });
parentPort.on("message", (m) => {
  try {
    let result;
    if (m.op === "consumers") result = Boolean(api.consumers(outlet));
    else if (m.op === "push") {
      const start = api.clock() - 0.1,
        times = Float64Array.of(start, start + 1 / 300, start + 2 / 300),
        values = Float32Array.of(
          1.25,
          2.25,
          0,
          99,
          -2.5,
          -3.5,
          7,
          98,
          NaN,
          NaN,
          7,
          97,
        );
      check(push(outlet, values, values.length, times));
      result = { times: [...times] };
    } else if (m.op === "close") {
      if (outlet) {
        api.destroyOutlet(outlet);
        outlet = undefined;
      }
      parentPort.postMessage({ id: m.id, result: { closed: true } });
      parentPort.close();
      return;
    } else throw Error("Unknown producer request");
    parentPort.postMessage({ id: m.id, result });
  } catch (e) {
    parentPort.postMessage({ id: m.id, error: String(e) });
  }
});
