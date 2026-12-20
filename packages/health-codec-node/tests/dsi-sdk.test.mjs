import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { tmpdir } from "node:os";
import {
  inspectDsiSdkRuntime,
  DsiSdkNativeError,
} from "health-codec-node/dsi/sdk";
import { pythonPath } from "./plux-test-runtime.mjs";
const options = (scenario = "normal", extra = {}) => ({
  pythonExecutable: pythonPath,
  libraryPath: join(tmpdir(), scenario + ".dll"),
  librarySha256: "a".repeat(64),
  expectedApiVersion: "1.13.1",
  bridgePath: fileURLToPath(new URL("./dsi_sdk_fixture.py", import.meta.url)),
  timeoutMs: 3000,
  closeTimeoutMs: 1000,
  ...extra,
});
test("DSI version/export probe uses exact bytes and a complete115-name partition without opening a device", async () => {
  const r = await inspectDsiSdkRuntime(options());
  assert.equal(r.apiVersion, "1.13.1");
  assert.deepEqual([...r.apiVersionBytes], [49, 46, 49, 51, 46, 49]);
  assert.equal(r.declarationHeaderVersion, "1.13.1");
  assert.equal(r.pointerBits, 64);
  assert.deepEqual(r.probeExports, ["DSI_GetAPIVersion", "DSI_Error"]);
  assert.equal(r.availableExports.length, 3);
  assert.equal(r.missingExports.length, 112);
  assert.ok(r.availableExports.includes("DSI_Headset_GetSerialNumber"));
  assert.ok(r.missingExports.includes("DSI_Headset_WaitForBatch"));
  assert.equal(r.deviceOpened, false);
  assert.equal(r.installedBinaryAbiAccepted, false);
  assert.equal(r.vendorPythonImported, false);
  assert.deepEqual(r.close, {
    deviceOpened: false,
    forced: false,
    processExited: true,
  });
  r.apiVersionBytes.fill(0);
  const next = await inspectDsiSdkRuntime(options());
  assert.equal(next.apiVersionBytes[0], 49);
});
for (const [scenario, code] of [
  ["wrong-version", "backend-version"],
  ["null-version", "backend-version"],
  ["nonascii-version", "backend-version"],
  ["long-version", "capacity"],
  ["missing-version", "backend-version"],
  ["native-error", "device"],
])
  test(
    "DSI " + scenario + " fails visibly and settles owned process cleanup",
    async () => {
      await assert.rejects(
        inspectDsiSdkRuntime(options(scenario)),
        (e) =>
          e instanceof DsiSdkNativeError &&
          e.code === code &&
          e.close.processExited === true,
      );
    },
  );
test("untrusted same-count export partition,header or opened-device claims fail after a clean child close", async () => {
  for (const scenario of [
    "duplicate-export",
    "wrong-header",
    "invented-device",
  ])
    await assert.rejects(
      inspectDsiSdkRuntime(options(scenario)),
      (e) =>
        ["format", "backend-version"].includes(e.code) &&
        e.close.processExited === true &&
        e.close.forced === false,
    );
});
test("runtime path/hash/version/limits and hidden option validation happen before process creation", async () => {
  for (const extra of [
    { pythonExecutable: "relative" },
    { libraryPath: "relative" },
    { librarySha256: "A".repeat(64) },
    { expectedApiVersion: "" },
    { expectedApiVersion: "\0" },
    { expectedApiVersion: "a".repeat(257) },
    { timeoutMs: 120001 },
    { closeTimeoutMs: 30001 },
    { leaseMs: 10 },
    { signal: { aborted: false } },
  ])
    await assert.rejects(
      inspectDsiSdkRuntime(options("normal", extra)),
      (e) => e.code === "input" && e.close === undefined,
    );
  let invoked = false;
  const input = options();
  Object.defineProperty(input, "pythonExecutable", {
    enumerable: true,
    get() {
      invoked = true;
      return pythonPath;
    },
  });
  await assert.rejects(inspectDsiSdkRuntime(input));
  assert.equal(invoked, false);
  const hidden = options();
  Object.defineProperty(hidden, "secret", { value: true });
  await assert.rejects(inspectDsiSdkRuntime(hidden));
});
test("already aborted probe starts no process", async () => {
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(
    inspectDsiSdkRuntime(options("normal", { signal: controller.signal })),
    (e) => e.code === "aborted" && e.close === undefined,
  );
});
test("stalled C version call has a bounded deadline and forced process receipt", async () => {
  await assert.rejects(
    inspectDsiSdkRuntime(
      options("stall", { timeoutMs: 250, closeTimeoutMs: 100 }),
    ),
    (e) => e.code === "deadline" && e.close.forced === true,
  );
});
test("active abort closes only the owned probe and permits a later explicit probe", async () => {
  const controller = new AbortController(),
    timer = setTimeout(() => controller.abort(), 150);
  try {
    await assert.rejects(
      inspectDsiSdkRuntime(
        options("stall", { signal: controller.signal, closeTimeoutMs: 100 }),
      ),
      (e) => e.code === "aborted" && e.close.forced === true,
    );
  } finally {
    clearTimeout(timer);
  }
  assert.equal((await inspectDsiSdkRuntime(options())).apiVersion, "1.13.1");
});
test("actual production helper reports an absent explicit library without installing a runtime", async () => {
  const { bridgePath, ...o } = options("health-codec-no-dsi-library-20261031");
  await assert.rejects(
    inspectDsiSdkRuntime(o),
    (e) => e.code === "backend-missing" && e.close.processExited === true,
  );
});
