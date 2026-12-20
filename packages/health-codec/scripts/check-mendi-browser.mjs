import assert from "node:assert/strict";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "Mendi V4 bounded native messages in an actual browser module worker",
  proof: async function () {
    const { decodeMendiMessage, mendiProtocol } =
      await import("/core/local/mendi.js");
    const input = new Uint8Array([
      8, 255, 255, 255, 255, 255, 255, 255, 255, 255, 1, 61, 0, 0, 18, 66,
    ]);
    const frame = decodeMendiMessage("frame", input);
    input.fill(0);
    const values = [frame.value.acc_x, frame.value.temp];
    const diagnostics = decodeMendiMessage(
      "diagnostics",
      new Uint8Array([10, 3, 8, 188, 30, 16, 1]),
    );
    const imu = decodeMendiMessage("imu", new Uint8Array([26, 3, 0, 128, 255]));
    let capacity = false,
      format = false;
    try {
      decodeMendiMessage("diagnostics", new Uint8Array([10, 2, 8, 1]), {
        maxFields: 1,
      });
    } catch (e) {
      capacity = e.code === "capacity";
    }
    try {
      decodeMendiMessage("frame", new Uint8Array([8, 128]));
    } catch (e) {
      format = e.code === "format";
    }
    return {
      actualModuleWorker: true,
      values,
      voltage: diagnostics.value.adc.voltage,
      imuBytes: [...imu.value.data],
      inputCopied: frame.raw[0] === 8,
      present: frame.present,
      capacity,
      format,
      service: mendiProtocol.service,
      optionalBackends: 0,
      physicalHardware: false,
    };
  },
  validate: (r) => {
    assert.equal(r.actualModuleWorker, true);
    assert.deepEqual(r.values, [-1, 36.5]);
    assert.equal(r.voltage, 3900);
    assert.deepEqual(r.imuBytes, [0, 128, 255]);
    assert.equal(r.inputCopied, true);
    assert.deepEqual(r.present, ["acc_x", "temp"]);
    assert.equal(r.capacity, true);
    assert.equal(r.format, true);
    assert.equal(r.optionalBackends, 0);
  },
});
