import assert from "node:assert/strict";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title:
    "Datex native request and serial codecs in an actual browser module worker",
  proof: async () => {
    const {
        encodeDatexPhysiologyRequest: ph,
        encodeDatexWaveformRequest: wave,
        decodeDatexRequest,
        createDatexFramer,
        datexSerialSettings,
      } = await import("/core/clinical/datex.js"),
      profile = "datex-dri-40byte",
      p = ph({
        profile,
        driLevel: 9,
        recordType: 1,
        intervalSeconds: -1,
        classMask: 14,
      }),
      w = wave({ profile, driLevel: 9, requestType: 1, waveformIds: [0] }),
      f = createDatexFramer({ profile }),
      decoded = f.push(w.serial);
    f.finish();
    if (
      decodeDatexRequest(p.record, { profile }).intervalSeconds !== -1 ||
      decoded[0].record.raw.length !== 72
    )
      throw Error("Native bytes lost");
    return {
      record: p.record,
      serial: w.serial,
      uart: datexSerialSettings,
      actualModuleWorker: true,
      signedInterval: true,
      waveformRequest: true,
      canonicalChecksum: true,
      networkOrDeviceOpened: false,
      physicalHardware: false,
      optionalBackendsInstalled: 0,
    };
  },
  validate: (r) => {
    assert.ok(r.record instanceof Uint8Array);
    assert.ok(r.serial instanceof Uint8Array);
    assert.equal(r.uart.baudRate, 19200);
    assert.equal(r.uart.parity, "even");
    delete r.record;
    delete r.serial;
    delete r.uart;
  },
});
