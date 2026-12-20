import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { readFileSync } from "node:fs";
import {
  openTmsiSaga,
  inspectTmsiSagaRuntime,
} from "health-codec-node/tmsi/saga";
import {
  openTmsiApex,
  inspectTmsiApexRuntime,
} from "health-codec-node/tmsi/apex";
import {
  nativeDeclarations,
  assertNativeRuntimeTables,
  unpackNativeRecordings,
} from "../src/integrations/tmsi/native-layout.mjs";
import { pythonPath } from "./plux-test-runtime.mjs";
const models = [
  { id: "saga", open: openTmsiSaga, inspect: inspectTmsiSagaRuntime },
  { id: "apex", open: openTmsiApex, inspect: inspectTmsiApexRuntime },
];
const options = (m, scenario = "normal", extra = {}) => ({
  pythonExecutable: pythonPath,
  libraryPath: join(tmpdir(), scenario + ".dll"),
  librarySha256: "a".repeat(64),
  bridgePath: fileURLToPath(
    new URL(`./tmsi_${m.id}_fixture.py`, import.meta.url),
  ),
  deviceId: 17,
  expectedSerial: 7,
  ...(m.id === "saga" ? { expectedDockSerial: 9 } : {}),
  timeoutMs: 3000,
  closeTimeoutMs: 1000,
  ...extra,
});
const runtime = (o) =>
    Object.fromEntries(
      Object.entries(o).filter(([k]) =>
        [
          "pythonExecutable",
          "libraryPath",
          "librarySha256",
          "bridgePath",
          "timeoutMs",
          "closeTimeoutMs",
        ].includes(k),
      ),
    ),
  schema = (id) =>
    new URL(`../src/integrations/tmsi/${id}/abi.json`, import.meta.url);
class E extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}
const untilExit = async (c) => {
  const deadline = Date.now() + 3000;
  while (!c.stats().processExited && Date.now() < deadline)
    await new Promise((r) => setTimeout(r, 5));
  assert.equal(c.stats().processExited, true);
};
test("all native layout sizes match independently recorded ctypes facts and every export group", () => {
  for (const m of models) {
    const url = schema(m.id),
      facts = JSON.parse(
        readFileSync(
          new URL(
            `../../health-codec/tmsi-${m.id}-native-audit.json`,
            import.meta.url,
          ),
          "utf8",
        ),
      ),
      { schema: decl, layouts } = nativeDeclarations(url);
    for (const [name, item] of layouts) {
      assert.equal(item.size, facts.layouts64Bit[name].size, name);
      for (const field of item.fields)
        assert.equal(
          field.offset,
          facts.layouts64Bit[name].offsets[field.name],
          name + "." + field.name,
        );
    }
    const sizes = Object.fromEntries([...layouts].map(([n, v]) => [n, v.size]));
    for (const symbols of [
      Object.keys(decl.functions),
      [...Object.keys(decl.functions), ...Object.keys(decl.controlFunctions)],
      ...(m.id === "apex"
        ? [[...Object.keys(decl.functions), "TMSiPairDevice"]]
        : []),
    ])
      assertNativeRuntimeTables(
        { symbols, structSizes: sizes },
        url,
        symbols.length,
        E,
      );
  }
});
test("same-count wrong symbol and layout replies reject in both real child handshakes", async () => {
  for (const m of models)
    for (const scenario of [
      "runtime-symbol-mismatch",
      "runtime-layout-mismatch",
    ])
      await assert.rejects(
        m.inspect(runtime(options(m, scenario))),
        (e) => e.code === "backend-version",
      );
});
test("table checks reject duplicate names unknown layout keys and wrong sizes without guessing", () => {
  const url = schema("apex"),
    { schema: d, layouts } = nativeDeclarations(url),
    symbols = Object.keys(d.functions),
    sizes = Object.fromEntries([...layouts].map(([n, v]) => [n, v.size]));
  for (const v of [
    { symbols: [symbols[0], ...symbols.slice(0, -1)], structSizes: sizes },
    { symbols, structSizes: { ...sizes, TMSiTime: 15 } },
    { symbols, structSizes: { ...sizes, unknown: 1 } },
  ])
    assert.throws(
      () => assertNativeRuntimeTables(v, url, symbols.length, E),
      (e) => e.code === "backend-version",
    );
});
test("packed directory decoder preserves original clocks and bytes and enforces count/backing bounds", () => {
  const raw = new Uint8Array(66),
    view = new DataView(raw.buffer);
  view.setUint16(0, 65535, true);
  raw.set([255, 0, 1], 2);
  view.setInt16(42, -1, true);
  view.setInt16(44, 126, true);
  for (const id of ["saga", "apex"]) {
    const kind = id === "saga" ? "TMSiDevRecList" : "TMSiDevCardFileInfo",
      v = {
        packedRecordings: raw,
        recordingCount: 1,
        capacity: 1,
        atCapacity: true,
      },
      r = unpackNativeRecordings(v, schema(id), kind, 1, E);
    assert.equal(r.recordings[0].RecFileID, 65535);
    assert.equal(r.recordings[0].StartTime.Month, -1);
    assert.equal(r.recordings[0].StartTime.Year, 126);
    assert.deepEqual([...r.recordings[0].RecFileName.slice(0, 3)], [255, 0, 1]);
    assert.throws(() =>
      unpackNativeRecordings(
        { ...v, recordingCount: 2 },
        schema(id),
        kind,
        1,
        E,
      ),
    );
    assert.throws(() =>
      unpackNativeRecordings(
        { ...v, packedRecordings: new Uint8Array(65) },
        schema(id),
        kind,
        1,
        E,
      ),
    );
    assert.throws(() =>
      unpackNativeRecordings(
        { ...v, packedRecordings: new Uint8Array(new SharedArrayBuffer(66)) },
        schema(id),
        kind,
        1,
        E,
      ),
    );
  }
  raw.fill(0);
});
for (const m of models) {
  test(`${m.id} transports2000 native records without changing the public array contract`, async () => {
    const c = m.open(options(m, "large-directory"));
    try {
      await c.ready;
      const r = await c.getRecordings(2000);
      assert.equal(r.recordings.length, 2000);
      assert.equal(r.atCapacity, true);
      assert.equal(r.recordings[1999].RecFileID, 1999);
      assert.equal(r.recordings[1999].StartTime.Year, 126);
      assert.equal(r.recordings[1999].StopTime.Year, -32768);
      r.recordings[0].RecFileName.fill(255);
      assert.equal(
        (await c.getRecordings(2000)).recordings[0].RecFileName[0],
        114,
      );
      assert.throws(() => c.getRecordings(2001));
      assert.equal(c.stats().pendingOperations, 0);
    } finally {
      const r = await c.close();
      assert.equal(r.forced, false);
      assert.equal(c.stats().receiveBufferBytes, 0);
    }
  });
  for (const reason of ["deadline", "aborted"])
    test(`${m.id} ${reason} cleanup is bounded and lease releases only after actual exit`, async () => {
      const controller = new AbortController(),
        c = m.open(
          options(m, "normal", {
            bridgePath: fileURLToPath(
              new URL("./fixtures/tmsi-stalled-owner.py", import.meta.url),
            ),
            timeoutMs: reason === "deadline" ? 250 : 3000,
            closeTimeoutMs: 100,
            signal: controller.signal,
          }),
        );
      const rejected = assert.rejects(c.ready, (e) => e.code === reason);
      if (reason === "aborted") controller.abort();
      await rejected;
      const closed = await c.close();
      assert.equal(closed.forced, true);
      assert.equal(c.stats().receiveBufferBytes, 0);
      await untilExit(c);
      const next = m.open(options(m));
      try {
        await next.ready;
      } finally {
        assert.equal((await next.close()).forced, false);
      }
    });
}
