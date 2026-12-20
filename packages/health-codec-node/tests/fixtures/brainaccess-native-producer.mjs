/** Original synthetic outlet through actual liblsl;implicit chunk push time follows the published SDK contract. */
import { parentPort, workerData } from "node:worker_threads";
import { loadLsl } from "../../src/lsl.mjs";
const { api, lib, check } = loadLsl(workerData.libraryPath),
  info = api.createInfo(
    "BrainAccess Original Source",
    "EEG",
    10,
    250,
    1,
    "app-lifetime-random-id",
  ),
  desc = api.getDesc(info);
api.appendValue(desc, "manufacturer", "Neurotechnology");
api.appendValue(desc, "output_mode", "normal");
const group = api.append(desc, "channels");
for (const [label, unit, type] of [
  ["C3", "microvolt", "EEG"],
  ["C4", "microvolt", "EEG"],
  ...["x", "y", "z"].map((a) => ["Accel_" + a, "m/s^2", "Accel"]),
  ...["x", "y", "z"].map((a) => ["Gyro_" + a, "deg/s", "Gyroscope"]),
  ["contact_C3", "value", "contact"],
  ["contact_C4", "value", "contact"],
]) {
  const ch = api.append(group, "channel");
  api.appendValue(ch, "label", label);
  api.appendValue(ch, "unit", unit);
  api.appendValue(ch, "type", type);
}
let outlet = api.createOutlet(info, 0, 128, 1);
api.destroyInfo(info);
const nativeInfo = lib.func("void *lsl_get_info(void *outlet)")(outlet),
  uid = api.getUid(nativeInfo);
api.destroyInfo(nativeInfo);
const push = lib.func(
  "int lsl_push_chunk_f(void *outlet, void *values, unsigned long count)",
);
parentPort.postMessage({ ready: true, uid });
parentPort.on("message", (m) => {
  try {
    let result;
    if (m.op === "consumers") result = Boolean(api.consumers(outlet));
    else if (m.op === "push") {
      const values = Float32Array.of(
          1.25,
          2,
          9.81,
          0,
          0,
          1,
          2,
          3,
          1,
          0,
          -2.5,
          -4,
          9.81,
          0,
          0,
          1,
          2,
          3,
          1,
          0,
          NaN,
          NaN,
          9.81,
          0,
          0,
          1,
          2,
          3,
          1,
          0,
        ),
        before = api.clock();
      check(push(outlet, values, values.length));
      result = { before, after: api.clock() };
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
  } catch (error) {
    parentPort.postMessage({ id: m.id, error: String(error) });
  }
});
