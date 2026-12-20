import test from "node:test";
import assert from "node:assert/strict";
import { connectSdc, sdcRequirements, sdcDevice } from "../src/sdc.mjs";
const base = {
  pythonPath: "C:/missing-python.exe",
  providerUrl: "http://127.0.0.1:1/device",
  allowInsecureDemo: true,
};
for (const change of [
  { pythonPath: "python" },
  { providerUrl: "file:///device" },
  { providerUrl: "http://u:p@127.0.0.1" },
  { allowInsecureDemo: false },
  { providerUrl: "https://localhost/device" },
  { maxQueueBytes: 1024 },
  { reports: ["ObservedValueStream"] },
  { reports: ["WaveformStream", "WaveformStream"] },
  { signal: null },
  { maxQueueReports: 0 },
])
  test("SDC rejects invalid or ambiguous runtime configuration before spawning", () =>
    assert.rejects(
      connectSdc({ ...base, ...change }),
      (e) => e.code === "input",
    ));
test("SDC explicit missing runtime gate and aborted setup", async () => {
  assert.equal(sdcRequirements.implicitDownloads, false);
  await assert.rejects(connectSdc(base), (e) => e.code === "backend-missing");
  await assert.rejects(
    connectSdc({ ...base, signal: AbortSignal.abort() }),
    (e) => e.code === "aborted",
  );
});
test("SDC canonical factory is inert without a selected runtime", () => {
  const d = sdcDevice({
    metrics: { heartRate: { handles: ["hr"], type: "pm:NumericMetricState" } },
  });
  assert.equal(d.api.connection(), undefined);
  assert.equal("specific" in d, false);
});
