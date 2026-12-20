import test from "node:test";
import assert from "node:assert/strict";
import { smartingLslMarkerDevice } from "health-codec-node/smarting";
import { markerFixture, source } from "./smarting-source.mjs";
import { proveSmartingMarkersHttp } from "./smarting-markers-http-proof.mjs";
test(
  "string/int32 marker codes,Unicode,NUL and held source timestamps traverse authenticated worker HTTP",
  { timeout: 15000 },
  proveSmartingMarkersHttp,
);
test("marker registration is inert and rejects hidden selectors,XML removal and DSP", () => {
  const { config } = markerFixture(),
    options = { libraryPath: "C:/explicit-missing-liblsl.dll", source };
  assert.equal(
    typeof smartingLslMarkerDevice(config, options).api.connection,
    "function",
  );
  for (const extra of [
    { selector: { property: "name", value: "Markers" } },
    { includeXml: false },
    { processing: {} },
  ])
    assert.throws(() =>
      smartingLslMarkerDevice(config, { ...options, ...extra }),
    );
});
