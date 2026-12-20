import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title:
    "Datex common numeric/waveform handles over shared byte ownership in a browser module worker",
  resources: {
    "/datex-feed.mjs": fileURLToPath(
      new URL("../tests/fixtures/datex-feed.mjs", import.meta.url),
    ),
    "/datex.mjs": fileURLToPath(
      new URL("../tests/fixtures/datex.mjs", import.meta.url),
    ),
  },
  proof: async () => {
    const { createHealthApi } = await import("/core/api/index.js"),
      { datexDevice, openDatexFeed } = await import("/core/clinical/datex.js"),
      { bytePort, feedOptions, physiologicalRecord, record, serial, join } =
        await import("/datex-feed.mjs");
    const f = bytePort([join(serial(physiologicalRecord()), serial(record()))]),
      api = createHealthApi({
        monitor: datexDevice(
          {
            profile: true,
            heartRate: {
              kind: "numeric",
              class: "basic",
              group: "ecg",
              fields: ["hr"],
            },
            ppg: { kind: "waveform", names: ["PLETH"] },
          },
          {
            connect: (_input, signal) =>
              openDatexFeed({ ...feedOptions, signal, openPort: () => f.port }),
          },
        ),
      });
    try {
      const d = await api.start("monitor", {}),
        profile = await d.getProfile();
      if (f.stats().reads !== 0) throw Error("Profile pulled");
      const hr = await d.getHeartRate(),
        ppg = await d.getPpg();
      if (hr.status !== "ok" || ppg.status !== "ok")
        throw Error("Missing native reading");
      const value = hr.data.heartRate.records[0];
      if (value.value.group !== hr.raw.frame.record.subrecords[0].data.ecg)
        throw Error("Native reference lost");
      await d.disconnect();
      return {
        numeric: value.value.values.hr,
        samples: ppg.data.ppg.records[0].value.samples,
        raw: hr.raw.frame.record.raw,
        oneRead: f.stats().reads === 1,
        confirmedCleanup: d.api.lastCloseResult.forced === false,
        profileNoPull:
          profile.data.profile.mode === "passive-authorized-serial",
      };
    } finally {
      await api.close();
    }
  },
  validate: (r) => {
    assert.equal(r.numeric, 72);
    assert.ok(r.samples instanceof Int16Array);
    assert.ok(r.raw instanceof Uint8Array);
    assert.deepEqual([...r.samples], [1, -2, 125, 126]);
    assert.equal(r.oneRead, true);
    assert.equal(r.confirmedCleanup, true);
    assert.equal(r.profileNoPull, true);
    for (const k of ["numeric", "samples", "raw"]) delete r[k];
    Object.assign(r, {
      actualModuleWorker: true,
      typedNativeNumeric: true,
      typedWaveforms: true,
      nativeReferenceGraph: true,
      physicalHardware: false,
      optionalBackendsInstalled: 0,
    });
  },
});
