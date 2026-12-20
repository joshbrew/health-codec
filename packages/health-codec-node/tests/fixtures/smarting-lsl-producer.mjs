/** Standard liblsl C outlet with original synthetic mixed rows;no vendor SDK/device code. */
import { parentPort, workerData } from "node:worker_threads";
import { loadLsl } from "../../src/lsl.mjs";
import { loadNodeBackend } from "../../src/backends/load.mjs";
const koffi = loadNodeBackend("native-ffi");
const { api, lib, check } = loadLsl(workerData.libraryPath),
  c = workerData.config,
  format = { float32: 1, double64: 2, string: 3, int32: 4 }[c.format];
const info = api.createInfo(
    c.name,
    c.type,
    c.channels.length,
    c.sampleRateHz,
    format,
    c.sourceId,
  ),
  desc = api.getDesc(info),
  group = api.append(desc, "channels");
for (const row of c.channels) {
  const ch = api.append(group, "channel");
  api.appendValue(ch, workerData.channelNameField ?? "label", row.label);
  api.appendValue(ch, "unit", row.unit);
}
api.appendValue(
  desc,
  "synthetic_origin",
  "health-codec-fixture-not-vendor-capture",
);
let outlet = api.createOutlet(info, 0, 128, 1);
api.destroyInfo(info);
const native = lib.func("void *lsl_get_info(void *outlet)")(outlet),
  uid = api.getUid(native);
api.destroyInfo(native);
const push = lib.func(
  format === 3
    ? "int lsl_push_chunk_buftn(void *outlet,void *values,void *lengths,unsigned long count,void *times)"
    : `int lsl_push_chunk_${format === 2 ? "d" : format === 4 ? "i" : "f"}tn(void *outlet,void *values,unsigned long count,void *times)`,
);
parentPort.postMessage({ ready: true, uid });
parentPort.on("message", (m) => {
  try {
    let result;
    if (m.op === "consumers") result = Boolean(api.consumers(outlet));
    else if (m.op === "push") {
      const now = api.clock() - 0.1;
      if (format === 3 || format === 4) {
        const times = Float64Array.of(
          now,
          now - 0.001,
          now - 0.001,
          now - 0.003,
          now - 0.003,
          now - 0.003,
        );
        if (format === 4) {
          const values = Int32Array.of(
            0,
            16777217,
            -2147483648,
            2147483647,
            9,
            9,
          );
          check(push(outlet, values, values.length, times));
        } else {
          const codes = ["", "0", "0", " 01 ", "α\0🙂", '{"x":1}'];
          const buffers = codes.map((s) => Buffer.from(s + "\0", "utf8"));
          const lengths = Uint32Array.from(buffers, (b) => b.length - 1),
            pointers = Buffer.alloc(buffers.length * 8);
          buffers.forEach((b, i) =>
            pointers.writeBigUInt64LE(koffi.address(b), i * 8),
          );
          check(push(outlet, pointers, lengths, buffers.length, times));
        }
        result = { times: [...times] };
      } else {
        const times = Float64Array.of(now, now + 0.002, now + 0.004),
          ArrayType = format === 2 ? Float64Array : Float32Array,
          values = new ArrayType(c.channels.length * 3);
        for (let n = 0; n < 3; n++)
          for (let j = 0; j < c.channels.length; j++)
            values[n * c.channels.length + j] =
              n === 0 ? 16777217 + j : n === 1 ? -2.5 - j : NaN;
        check(push(outlet, values, values.length, times));
        result = { times: [...times] };
      }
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
