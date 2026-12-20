import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { createBertec, bertecDevice } from "../src/bertec.mjs";
import { createHealthApi } from "health-codec/api";
import { pythonPath } from "./plux-test-runtime.mjs";
import { verifyBertec } from "./bertec-proof.mjs";
const source = {
  targetUserId: "controls-owner",
  connectionId: "controls",
  deviceId: "plates",
  transport: "native",
};
const options = (extra = {}) => ({
  profile: "bertec-2.57-le-pack8",
  source,
  serialNumbers: ["FIX-A", "FIX-B"],
  pythonExecutable: pythonPath,
  libraryPath: join(process.cwd(), "controls.dll"),
  bridgePath: fileURLToPath(new URL("./bertec_fixture.py", import.meta.url)),
  timeoutMs: 2000,
  discoveryTimeoutMs: 1000,
  closeTimeoutMs: 500,
  ...extra,
});
const code = (c) => (e) => e.code === c;
test("explicit native startup gating and filters have exact readback without tare or idle reads", async () => {
  const c = createBertec(
    options({
      streamControl: { syncPinMode: 32, auxPinMode: 33 },
      averaging: 5,
      lowpassFiltering: 8,
    }),
  );
  try {
    await c.ready;
    const m = c.metadata();
    assert.equal(m.control.syncPinMode, 32);
    assert.equal(m.control.auxPinMode, 33);
    assert.equal(m.settings.averaging, 5);
    assert.equal(m.settings.lowpassFiltering, 8);
    assert.equal(m.settings.autozeroEnabled, 0);
    assert.deepEqual(await c.command("currentControl", {}), m.control);
    assert.deepEqual(await c.command("settings", {}), m.settings);
    const r = await c.read();
    assert.equal(r.packet.rows, 3);
    assert.equal(r.packet.devices[0].timestamps[0], 0xffffffffffffffffn);
  } finally {
    const r = await c.close();
    assert.equal(r.forced, false);
    assert.equal(r.processExited, true);
  }
});
test("all nine supported native sync modes preflight and retain exact readback", async () => {
  for (const sync of [0, 1, 3, 5, 6, 32, 33, 34, 35]) {
    const c = createBertec(
      options({
        streamControl: { syncPinMode: sync, auxPinMode: sync === 5 ? 32 : 0 },
        averaging: 1,
        lowpassFiltering: 1,
      }),
    );
    try {
      await c.ready;
      assert.equal(c.metadata().control.syncPinMode, sync);
      assert.ok([0, 1].includes(c.metadata().settings.averaging));
    } finally {
      await c.close();
    }
  }
});
test("negative native noise and native frequency limits retain units/status without enabling outputs", async () => {
  const c = createBertec(options());
  try {
    await c.ready;
    assert.equal(
      await c.command("zeroLevelNoise", { deviceIndex: 0, channelIndex: 5 }),
      -2.5,
    );
    assert.deepEqual(
      await c.command("frequencyGenerationLimits", { deviceIndex: 1 }),
      { minimumHz: 12.5, maximumHz: 4000 },
    );
    for (const [method, args] of [
      ["zeroLevelNoise", { deviceIndex: 0, channelIndex: 6 }],
      ["frequencyGenerationLimits", { deviceIndex: 2 }],
      ["frequencyGenerationLimits", { deviceIndex: 0, pin: 1 }],
      ["settings", { extra: true }],
    ])
      await assert.rejects(c.command(method, args), code("input"));
    let touched = false;
    await assert.rejects(
      c.command("zeroLevelNoise", {
        get deviceIndex() {
          touched = true;
          return 0;
        },
        channelIndex: 0,
      }),
      code("input"),
    );
    assert.equal(touched, false);
    assert.equal(c.closed, false);
  } finally {
    await c.close();
  }
});
test("invalid combinations,conflicting filters,unknown fields and accessors reject before native startup", () => {
  for (const extra of [
    { streamControl: { syncPinMode: 2 } },
    { streamControl: { syncPinMode: 4 } },
    { streamControl: { syncPinMode: 1, auxPinMode: 32 } },
    { streamControl: { syncPinMode: 5 } },
    { streamControl: { syncPinMode: 6 }, averaging: 2 },
    { streamControl: { syncPinMode: 3 }, lowpassFiltering: 2 },
    { averaging: 4097 },
    { lowpassFiltering: 0 },
    { streamControl: { deviceFilterBitmask: 1 } },
    { unknown: true },
  ])
    assert.throws(() => createBertec(options(extra)), code("input"));
  let touched = false;
  assert.throws(
    () =>
      createBertec(
        options({
          streamControl: {
            get syncPinMode() {
              touched = true;
              return 0;
            },
          },
        }),
      ),
    code("input"),
  );
  assert.equal(touched, false);
  const serialNumbers = ["FIX-A", "FIX-B"];
  Object.defineProperty(serialNumbers, "0", {
    get() {
      touched = true;
      return "FIX-A";
    },
    enumerable: true,
  });
  assert.throws(() => createBertec(options({ serialNumbers })), code("input"));
  assert.equal(touched, false);
});
test("registration snapshots nested controls and metadata getters cannot replace host startup choices", async () => {
  assert.doesNotThrow(() => bertecDevice({profile:true},options({signal:undefined,streamControl:{syncPinMode:undefined},averaging:undefined})));
  const selected = { syncPinMode: 34, auxPinMode: 0 },
    serials = ["FIX-A", "FIX-B"];
  const d = createHealthApi({
    plate: bertecDevice(
      { profile: true },
      options({
        streamControl: selected,
        serialNumbers: serials,
        averaging: 3,
      }),
    ),
  }).device("plate");
  selected.syncPinMode = 1;
  serials[0] = "replacement";
  await d.start({ streamControl: { syncPinMode: 0 }, averaging: 100 });
  try {
    const p = await d.getProfile();
    assert.equal(p.data.profile.control.syncPinMode, 34);
    assert.equal(p.data.profile.settings.averaging, 3);
    p.data.profile.control.syncPinMode = 0;
    assert.equal(d.api.connection().metadata().control.syncPinMode, 34);
  } finally {
    await d.disconnect();
  }
});
test("preflight native errors and missing hardware capability reject readiness and release ownership", async () => {
  for (const mode of ["preflight-error", "no-pins"]) {
    const c = createBertec(
      options({
        streamControl: { syncPinMode: 6 },
        libraryPath: join(process.cwd(), mode + ".dll"),
      }),
    );
    await assert.rejects(c.ready, (e) =>
      mode === "preflight-error"
        ? e.code === "device" && e.nativeStatus === -500
        : e.code === "unsupported",
    );
    await c.close();
    assert.equal(c.stats().processExited, true);
  }
  const c = createBertec(options());
  await c.ready;
  await c.close();
});
test("control/filter readback mismatches reject setup rather than relabeling frames", async () => {
  for (const mode of ["control-mismatch", "filter-mismatch"]) {
    const c = createBertec(
      options({
        lowpassFiltering: 8,
        libraryPath: join(process.cwd(), mode + ".dll"),
      }),
    );
    await assert.rejects(
      c.ready,
      code(mode === "control-mismatch" ? "backend-version" : "device"),
    );
    await c.close();
    assert.equal(c.stats().processExited, true);
  }
});
test("settings drift during native reads closes before exposing a mislabeled batch", async () => {
  const c = createBertec(
    options({ libraryPath: join(process.cwd(), "settings-drift.dll") }),
  );
  await c.ready;
  await assert.rejects(c.read(), code("ownership"));
  await c.close();
  assert.equal(c.stats().processExited, true);
});
test("native diagnostic failures preserve signed statuses and close the owner", async () => {
  const c = createBertec(
    options({ libraryPath: join(process.cwd(), "limits-error.dll") }),
  );
  await c.ready;
  await assert.rejects(
    c.command("frequencyGenerationLimits", { deviceIndex: 0 }),
    (e) => e.code === "device" && e.nativeStatus === -600,
  );
  await c.close();
  assert.equal(c.stats().processExited, true);
});
test("blocked stream startup is killed by the existing parent deadline and can be reopened", async () => {
  const c = createBertec(
    options({
      streamControl: { syncPinMode: 6 },
      libraryPath: join(process.cwd(), "start-hang.dll"),
      timeoutMs: 500,
      discoveryTimeoutMs: 300,
      closeTimeoutMs: 60,
    }),
  );
  await assert.rejects(c.ready, code("deadline"));
  const r = await c.close();
  assert.equal(r.forced, true);
  assert.equal(r.processExited, true);
  const next = createBertec(options());
  await next.ready;
  await next.close();
});
test("host-fixed startup control/filter readbacks survive authenticated acquisition-worker HTTP", async () => {
  const p = await verifyBertec(pythonPath, { controls: true });
  assert.equal(p.startupControls, true);
  assert.equal(p.workerHttp, true);
});
