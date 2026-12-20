import test from "node:test";
import assert from "node:assert/strict";
import { smartingLslDevice } from "health-codec-node/smarting";
import { fixture, source } from "./smarting-source.mjs";
import { proveSmartingHttp } from "./smarting-http-proof.mjs";
test(
  "mixed SMARTING host-pinned Float32/Float64 EEG and motion traverse authenticated worker HTTP",
  { timeout: 15000 },
  proveSmartingHttp,
);
test("native registration stays inert and rejects selector/XML/DSP substitution", () => {
  const { config } = fixture();
  const options = { libraryPath: "C:/explicit-missing-liblsl.dll", source };
  const d = smartingLslDevice(config, options);
  assert.equal(typeof d.api.connection, "function");
  for (const extra of [
    { selector: { property: "name", value: "Smarting" } },
    { includeXml: false },
    { processing: {} },
  ])
    assert.throws(() => smartingLslDevice(config, { ...options, ...extra }));
});
