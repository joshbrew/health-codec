import test from "node:test";
import assert from "node:assert/strict";
import { neuroelectricsLslDevice } from "health-codec-node/neuroelectrics/lsl";
import { fixture, source } from "./neuroelectrics-lsl-source.mjs";
import { proveNeuroelectricsLslHttp } from "./neuroelectrics-lsl-http-proof.mjs";
test(
  "all four checked NIC profiles pass authenticated acquisition worker HTTP without a backend",
  { timeout: 15000 },
  proveNeuroelectricsLslHttp,
);
test("native NIC profile registration is inert and forbids inferred selectors,XML removal and receiver DSP", () => {
  for (const kind of ["eeg", "accelerometer", "events", "quality"]) {
    const { config } = fixture(kind),
      options = { libraryPath: "C:/explicit-missing-liblsl.dll", source },
      definition = neuroelectricsLslDevice(config, options);
    assert.equal(typeof definition.api.connection, "function");
    for (const extra of [
      { selector: { property: "name", value: "NIC" } },
      { includeXml: false },
      { processing: {} },
    ])
      assert.throws(() =>
        neuroelectricsLslDevice(config, { ...options, ...extra }),
      );
  }
});
