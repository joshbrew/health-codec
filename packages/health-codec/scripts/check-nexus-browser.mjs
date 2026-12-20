import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "NeXus EDF Blob in a real browser module worker",
  resources: {
    "/nexus.edf": fileURLToPath(
      new URL("../tests/fixtures/reference-plus.edf", import.meta.url),
    ),
  },
  proof: async function proof() {
    const { nexusEdfDevice } = await import("/core/local/nexus.js"),
      { createHealthApi } = await import("/core/api/index.js");
    const blob = await (await fetch("/nexus.edf")).blob();
    const b = createHealthApi({
      b: nexusEdfDevice(
        { eeg: [{ signalIndex: 0, label: "EEG C3" }] },
        {
          source: {
            targetUserId: "owner",
            connectionId: "browser",
            deviceId: "export",
            transport: "file",
          },
          open: () => ({ input: blob }),
          events: true,
        },
      ),
    }).device("b");
    await b.start({});
    const all = [];
    for await (const r of b.stream("eeg")) all.push(r);
    if (
      all.length !== 2 ||
      all.some((r) => r.status !== "ok") ||
      !all.at(-1).data.eeg.done ||
      all[1].raw.record.onsetSeconds !== 10.125 ||
      !(all[0].data.eeg.channels[0].digital instanceof Int16Array) ||
      !(all[0].data.eeg.channels[0].physical instanceof Float64Array)
    )
      throw Error("Finite EDF/raw loss");
    await b.disconnect();
    await b.start({});
    const e = await b.getEvents();
    if (
      e.status !== "ok" ||
      e.data.events.data.events[0].code.value !== "sleep é" ||
      e.data.events.raw[1].annotation.durationSeconds !== 1.5
    )
      throw Error("TAL loss");
    await b.disconnect();
    return {
      actualModuleWorker: true,
      blobRangeInput: true,
      finiteStream: true,
      discontinuousClock: true,
      canonicalEvents: true,
      typedDigitalPhysical: true,
      optionalBackends: 0,
      physicalHardware: false,
      realBioTraceExport: false,
    };
  },
  validate(r) {
    for (const k of [
      "actualModuleWorker",
      "blobRangeInput",
      "finiteStream",
      "discontinuousClock",
      "canonicalEvents",
      "typedDigitalPhysical",
    ])
      assert.equal(r[k], true);
    assert.equal(r.optionalBackends, 0);
  },
});
