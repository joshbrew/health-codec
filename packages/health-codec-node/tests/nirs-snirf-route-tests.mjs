import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createHealthApi } from "health-codec/api";
import { artinisSnirfDevice } from "health-codec-node/artinis/snirf";
import { nirxSnirfDevice } from "health-codec-node/nirx/snirf";
import { proveNirsHttp } from "./nirs-snirf-http-proof.mjs";
export function registerNirsFileTests(family) {
  const fileDevice = family === "nirx" ? nirxSnirfDevice : artinisSnirfDevice;
  const path = fileURLToPath(
    new URL("./fixtures/snirf/independent.snirf", import.meta.url),
  );
  const options = (extra) => ({
    path,
    subject: "/nirs1",
    series: "/nirs1/data1",
    expected: {
      subjectId: "synthetic-nirs1",
      metaDataTags: { TimeUnit: "ms" },
    },
    batchRows: 3,
    ...extra,
  });
  const board = (extra) =>
    createHealthApi({ head: fileDevice(options(extra)) }).device("head");
  test("actual readonly worker exposes full scoped optical/aux/event/extension data", async () => {
    const hash = async () =>
        createHash("sha256")
          .update(await readFile(path))
          .digest("hex"),
      before = await hash(),
      d = board();
    try {
      await d.start({});
      const r = await d.getNirs({ start: 1, count: 3 });
      assert.equal(r.status, "ok");
      assert.deepEqual([...r.raw.samples.values], [2, 3, NaN, 5, 6, 7]);
      const c = d.api.connection();
      assert.deepEqual(
        c.manifest.subjects.map((s) => s.path),
        ["/nirs1"],
      );
      assert.equal(
        (await c.readDataset("/nirs1/vendor/exactCounter"))[0],
        2n ** 60n + 7n,
      );
      assert.equal(
        (await c.readAux("/nirs1", "/nirs1/aux1", { count: 2 })).timeOffset,
        12345,
      );
      assert.equal(
        (await c.readStim("/nirs1", "/nirs1/stim1")).dataLabels[3],
        "trial",
      );
      await assert.rejects(c.readDataset("/nirs2/vendor/exactCounter"));
    } finally {
      await d.disconnect();
    }
    assert.equal(await hash(), before);
  });
  test("wrong owner closes and empty setup cannot replace file identity or limits", async () => {
    const d = board({ expected: { subjectId: "wrong" } });
    await assert.rejects(d.start({}));
    assert.equal(d.api.connection(), undefined);
    const o = options(),
      definition = fileDevice(o);
    o.expected.subjectId = "changed";
    o.path = "changed";
    const good = createHealthApi({ head: definition }).device("head");
    try {
      for (const setup of [
        { path: "other" },
        { subject: "/nirs2" },
        { maxBytes: 1 },
      ])
        await assert.rejects(good.start(setup));
      await good.start({});
      assert.equal(
        (await good.getNirs()).raw.subject.metaDataTags.SubjectID,
        "synthetic-nirs1",
      );
    } finally {
      await good.disconnect();
    }
    assert.throws(() => fileDevice(options({ path: "relative.snirf" })));
    assert.throws(() => fileDevice(options({ maxBytes: 0 })));
  });
  test("finite stream ends at EOF and processed series retain units/labels", async () => {
    const d = board();
    try {
      await d.start({});
      const rows = [];
      for await (const r of d.stream("nirs")) rows.push(r.raw.samples.shape[0]);
      assert.deepEqual(rows, [3, 3, 1]);
    } finally {
      await d.disconnect();
    }
    const p = board({
      subject: "/nirs2",
      series: "/nirs2/data1",
      expected: { subjectId: "synthetic-nirs2" },
    });
    try {
      await p.start({});
      const r = await p.getNirs({ count: 1 });
      assert.equal(r.raw.measurements[0].dataType, 99999);
      assert.equal(r.raw.measurements[0].dataTypeLabel, "HbO");
      assert.equal(r.raw.measurements[0].wavelengthNm, undefined);
      assert.equal(r.raw.measurements[0].dataUnit, "M");
    } finally {
      await p.disconnect();
    }
  });
  test(
    "authenticated worker HTTP keeps host-fixed file/owner and exact native arrays",
    { timeout: 15000 },
    () => proveNirsHttp(path, family),
  );
}
