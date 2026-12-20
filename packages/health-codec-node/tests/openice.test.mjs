import test from "node:test";
import assert from "node:assert/strict";
import { resolve } from "node:path";
import {
  connectOpenIce,
  openIceDevice,
  openIceRequirements,
} from "../src/openice.mjs";
import { createHealthApi } from "health-codec/api";
const options = {
  domainId: 211,
  partitions: ["codec-synthetic"],
  uniqueDeviceIdentifier: "synthetic-udi",
  readers: { heartRate: { topic: "Numeric" } },
  pythonPath: resolve(".temp/absent-health-codec-python.exe"),
};
test("OpenICE import/factory/requirements never install/load DDS or start native discovery", () => {
  assert.equal(openIceRequirements.implicitDownloads, false);
  assert.equal(openIceRequirements.version, "1.2.4");
  assert.match(openIceRequirements.upstreamStatus, /Deprecated upstream/);
  const device = createHealthApi({
    monitor: openIceDevice({ readers: { heartRate: { topic: "Numeric" } } }),
  }).device("monitor");
  assert.equal(device.api.connection(), undefined);
});
test("missing explicitly selected Python reports an actionable fixed backend code", async () => {
  await assert.rejects(
    connectOpenIce(options),
    (e) =>
      e.code === "backend-missing" && e.message === "OpenICE backend-missing",
  );
});
test("no Python search,invalid limits/selectors/paths and pre-aborted startup reject before discovery", async () => {
  for (const patch of [
    { pythonPath: "python" },
    { pythonPath: undefined },
    { timeoutMs: 0 },
    { maxReadBytes: 16777217 },
    { domainId: -1 },
    { partitions: ["*"] },
    { readers: { pump: { topic: "InfusionProgram" } } },
    { signal: {} },
  ])
    await assert.rejects(
      connectOpenIce({ ...options, ...patch }),
      (e) => e.code === "input",
    );
  const c = new AbortController();
  c.abort();
  await assert.rejects(
    connectOpenIce({ ...options, signal: c.signal }),
    (e) => e.code === "aborted",
  );
});
