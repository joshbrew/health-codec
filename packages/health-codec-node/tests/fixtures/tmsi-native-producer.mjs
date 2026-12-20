/** Original source through real liblsl; chunk-end time matches the vendor publisher's push_chunk contract. */
import { parentPort, workerData } from "node:worker_threads";
import { loadLsl } from "../../src/lsl.mjs";
const { api, lib, check } = loadLsl(workerData.libraryPath),
  info = api.createInfo(
    "Original TMSi profile source",
    "EEG",
    6,
    2048,
    1,
    "tmsi-123456",
  ),
  desc = api.getDesc(info);
api.appendValue(desc, "manufacturer", "TMSi");
const group = api.append(desc, "channels"),
  labels = ["C3", "BIP1", "CREF", "STATUS", "COUNTER", "AUX"];
for (const [i, label] of labels.entries()) {
  const ch = api.append(group, "channel");
  api.appendValue(ch, "label", label);
  api.appendValue(ch, "index", String(i));
  api.appendValue(ch, "unit", i === 3 || i === 4 ? "-" : i === 5 ? "mV" : "uV");
  api.appendValue(
    ch,
    "type",
    i === 0 ? "EEG" : i === 3 ? "STATUS" : i === 4 ? "COUNTER" : "-",
  );
}
const sync = api.append(desc, "synchronization");
api.appendValue(sync, "offset_mean", "0.0335");
api.appendValue(sync, "offset_std", "0.0008");
let outlet = api.createOutlet(info, 0, 128, 1);
api.destroyInfo(info);
const nativeInfo = lib.func("void *lsl_get_info(void *outlet)")(outlet),
  uid = api.getUid(nativeInfo);
api.destroyInfo(nativeInfo);
const push = lib.func(
  "int lsl_push_chunk_ft(void *outlet, void *values, unsigned long count, double time)",
);
parentPort.postMessage({ ready: true, uid });
parentPort.on("message", (m) => {
  try {
    let result;
    if (m.op === "consumers") result = Boolean(api.consumers(outlet));
    else if (m.op === "push") {
      const end = api.clock() - 0.1,
        values = Float32Array.of(
          1.25,
          2,
          0,
          65535,
          16777216,
          0.1,
          -2.5,
          -4,
          0,
          65535,
          16777216,
          0.2,
          NaN,
          Infinity,
          0,
          0,
          16777218,
          0.3,
        );
      check(push(outlet, values, values.length, end));
      result = { end, samples: 3 };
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
