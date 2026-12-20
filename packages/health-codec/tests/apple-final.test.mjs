import { test } from "node:test";
import assert from "node:assert/strict";
import { appleFinalRoutes, proveAppleFinal } from "./apple-final-proof.mjs";
const load = (name) => import("../dist/local/" + name + ".js"),
  fixture = (name) => import("./" + name + "-fixture.mjs"),
  rows = await appleFinalRoutes(load, fixture);
test("cross-route proof is portable to browser workers and installed packages", async () =>
  assert.equal((await proveAppleFinal(load, fixture)).routes.length, 5));
for (const row of rows) {
  const code = (c) => (e) => e instanceof row.Error && e.code === c;
  test(
    row.name + ":invalid lifecycle signal never opens native ownership",
    async () => {
      const f = row.make();
      for (const signal of [
        null,
        {},
        "signal",
        false,
        { aborted: false },
        { aborted: false, addEventListener() {} },
      ])
        await assert.rejects(
          row.connect({ bridge: f.bridge, ...row.options, signal }),
          code("input"),
        );
      assert.equal(f.calls.length, 0);
    },
  );
  test(
    row.name +
      ":invalid operation signal never sends work and leaves connection usable",
    async () => {
      const f = row.make(),
        c = await row.connect({ bridge: f.bridge, ...row.options });
      for (const signal of [null, {}, "signal", { aborted: false }])
        await assert.rejects(row.snapshot(c)(signal), code("input"));
      assert.equal(f.calls.length, 1);
      await row.snapshot(c)();
      await c.close();
    },
  );
  test(
    row.name + ":foreign explicit setup signal is validated before ownership",
    async () => {
      const f = row.make();
      await assert.rejects(
        row.connect({ bridge: f.bridge, ...row.options }, { aborted: false }),
        code("input"),
      );
      assert.equal(f.calls.length, 0);
    },
  );
}
for (const row of rows.filter((r) =>
  ["apple-haptics", "apple-gamecontroller"].includes(r.name),
)) {
  test(row.name + ":callback functions are snapshotted at setup", async () => {
    const f = row.make(),
      seen = [],
      options = {
        bridge: f.bridge,
        ...row.options,
        onEvent: (e) => seen.push(e.kind),
      },
      c = await row.connect(options);
    options.onEvent = () => assert.fail("mutable callback used");
    if (row.name === "apple-haptics") f.emit({ kind: "completed" });
    else f.emit(c.api.opened.session, { kind: "completed" });
    assert.deepEqual(seen, ["completed"]);
    await c.close();
  });
  test(
    row.name +
      ":malformed stop acknowledgment cannot release its JS/native lease",
    async () => {
      const f = row.make(),
        request = f.bridge.request;
      f.bridge.request = (m, r) =>
        m === "close"
          ? Promise.resolve({ session: r.session, stopped: true })
          : request(m, r);
      const c = await row.connect({ bridge: f.bridge, ...row.options });
      assert.equal((await c.close()).native, "failed");
      await assert.rejects(row.connect({ bridge: f.bridge, ...row.options }));
    },
  );
  test(
    row.name +
      ":prepare rejects invalid operation signal before allocating player",
    async () => {
      const f = row.make(),
        c = await row.connect({ bridge: f.bridge, ...row.options });
      await assert.rejects(
        c.prepare({ ahap: { Version: 1, Pattern: [] } }, { aborted: false }),
        (e) => e.code === "input",
      );
      assert.equal(f.calls.length, 1);
      await c.close();
    },
  );
}
