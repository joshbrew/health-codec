import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title:
    "Sensel CDC requests and native decoding in a real browser module worker",
  resources: {
    "/fixture.mjs": fileURLToPath(
      new URL("../tests/fixtures/sensel.mjs", import.meta.url),
    ),
  },
  proof: async function proof() {
    const { senselDevice } = await import("/core/local/sensel.js"),
      { openSerialBytePort } = await import("/core/local/serial-port.js"),
      { createHealthApi } = await import("/core/api/index.js"),
      { fixture } = await import("/fixture.mjs");
    const f = fixture({ chunks: 1 }),
      d = createHealthApi({
        d: senselDevice(
          { force: true, accelerometer: true, profile: true },
          {
            ...f.options,
            openPort: (signal) =>
              openSerialBytePort(f.native, { baudRate: 115200, signal }),
          },
        ),
      }).device("d");
    await d.start({});
    try {
      const p = await d.getProfile();
      if (p.status !== "ok" || p.raw.kind !== "profile" || f.state.frames !== 0)
        throw Error("metadata cursor");
      const r = await d.getForce();
      if (
        r.status !== "ok" ||
        r.data.force.image.rawCounts.length !== 1269 ||
        r.data.force.image.values[1] !== 2 ||
        r.raw.frame.labels.values[0] !== 2
      )
        throw Error("image");
      const a = await d.getAccelerometer();
      if (
        a.status !== "ok" ||
        a.data.accelerometer.values[0] !== -32768 ||
        a.data.accelerometer.unit !== "native-count"
      )
        throw Error("native acceleration");
    } finally {
      await d.disconnect();
    }
    if (
      !d.api.lastCloseResult.settingsRestored ||
      !d.api.lastCloseResult.nativeAcquisitionStopped ||
      f.state.closed !== 1
    )
      throw Error("restore");
    return {
      actualModuleWorker: true,
      webSerialStreams: true,
      rawForceAndLabels: true,
      rawAcceleration: true,
      settingsRestored: true,
      optionalBackends: 0,
      physicalHardware: false,
    };
  },
  validate: (r) => {
    assert.equal(r.actualModuleWorker, true);
    assert.equal(r.rawForceAndLabels, true);
    assert.equal(r.settingsRestored, true);
  },
});
