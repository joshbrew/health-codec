import test from "node:test";
import assert from "node:assert/strict";
import { artinisSnirfDevice } from "../dist/files/artinis.js";
import { openSnirf, SnirfError } from "../dist/files/snirf.js";
import { artinisGatewayDevice } from "../dist/local/artinis.js";
import { createHealthApi } from "../dist/api/index.js";
import { fixture } from "./fixtures/snirf.mjs";
import { config, descriptor, batch, source } from "./fixtures/artinis.mjs";
function multi() {
  const f = fixture(),
    rows = [...f.map];
  f.map.clear();
  for (const [path, d] of rows) {
    if (path === "/formatVersion") {
      f.add(path, d.value, d.shape, d.dtype);
      continue;
    }
    for (const n of [1, 2])
      f.add(
        path.replace("/nirs", "/nirs" + n),
        path.endsWith("/SubjectID") ? "owner-" + n : d.value,
        d.shape,
        d.dtype,
      );
  }
  return f;
}
const selected = {
  subject: "/nirs1",
  expected: { subjectId: "owner-1", metaDataTags: { TimeUnit: "ms" } },
};
const board = (f, extra = {}) =>
  createHealthApi({
    head: artinisSnirfDevice({
      ...selected,
      open: () => openSnirf(f.backend),
      batchRows: 2,
      ...extra,
    }),
  }).device("head");
test("standard recording preserves full native matrices/probe/clocks and finite replay", async () => {
  const f = multi(),
    d = board(f);
  await d.start({});
  const r = await d.getNirs({ count: 2 });
  assert.equal(r.status, "ok");
  assert.equal(r.raw, r.data.nirs);
  assert.equal(r.raw.time.unit, "ms");
  assert.ok(r.raw.samples.values instanceof Float32Array);
  assert.deepEqual([...r.raw.samples.values], [1, 2, 3, 4]);
  assert.equal(r.raw.probe.wavelengths[0], 760);
  const sizes = [];
  for await (const n of d.stream("nirs")) sizes.push(n.raw.samples.shape[0]);
  assert.deepEqual(sizes, [2, 2, 1]);
  assert.equal((await d.getNirs({ start: 0, count: 1 })).raw.start, 0);
  await d.disconnect();
  assert.equal(f.closed, 1);
});
test("subject-scoped native data cannot leak another participant before I/O", async () => {
  const f = multi(),
    d = board(f);
  await d.start({});
  const c = d.api.connection(),
    before = f.calls.length;
  assert.deepEqual(
    c.manifest.subjects.map((s) => s.path),
    ["/nirs1"],
  );
  assert.equal(
    Object.keys(c.manifest.datasets).some((p) => p.startsWith("/nirs2")),
    false,
  );
  for (const call of [
    () => c.readData("/nirs2", "/nirs2/data1"),
    () => c.readDataset("/nirs2/data1/dataTimeSeries"),
    () => c.readDataset("/nirs10/vendor/custom"),
    () => c.readAux("/nirs2", "/nirs2/aux1"),
  ])
    await assert.rejects(call());
  assert.equal(f.calls.length, before);
  await d.disconnect();
});
test("wrong native owner/tags close before exposing a recording", async () => {
  for (const expected of [
    { subjectId: "wrong" },
    { subjectId: "owner-1", metaDataTags: { TimeUnit: "s" } },
  ]) {
    const f = multi(),
      d = board(f, { expected });
    await assert.rejects(d.start({}));
    assert.equal(f.closed, 1);
    assert.equal(d.api.connection(), undefined);
  }
});
test("subject selection snapshot cannot be changed by the caller after construction", async () => {
  const f = multi(),
    expected = { subjectId: "owner-1" },
    d = board(f, { expected });
  expected.subjectId = "owner-2";
  await d.start({});
  assert.equal(
    (await d.getNirs()).raw.subject.metaDataTags.SubjectID,
    "owner-1",
  );
  await d.disconnect();
});
test("malformed recording selection and batch bounds fail before opening", () => {
  let opens = 0;
  for (const extra of [
    { expected: { subjectId: "" } },
    { subject: "/nirs1/../nirs2" },
    { batchRows: 0 },
    { timeEncoding: "guessed" },
  ])
    assert.throws(
      () =>
        artinisSnirfDevice({
          ...selected,
          open: () => {
            opens++;
            throw Error("not reached");
          },
          ...extra,
        }),
      (e) => e instanceof SnirfError,
    );
  assert.equal(opens, 0);
});
test("gateway constructor is inert and rejects runtime source/credential replacement", async () => {
  const previous = globalThis.Worker;
  let created = 0;
  globalThis.Worker = class {
    constructor() {
      created++;
    }
  };
  try {
    const d = createHealthApi({
      head: artinisGatewayDevice(config(), {
        gateway: {
          url: "ws://127.0.0.1:12345",
          token: "synthetic",
          streamId: "allowed",
        },
      }),
    }).device("head");
    assert.equal(created, 0);
    await assert.rejects(d.start({ streamId: "other" }));
    assert.equal(created, 0);
  } finally {
    globalThis.Worker = previous;
  }
});
test("gateway keeps publisher pins/raw precision and host-fixed transport settings", async () => {
  const previous = globalThis.Worker,
    seen = [];
  let terminated = 0;
  globalThis.Worker = class {
    postMessage(m) {
      seen.push(m);
      queueMicrotask(() =>
        this.onmessage({
          data: {
            id: m.id,
            result:
              m.op === "init"
                ? {
                    descriptors: [descriptor()],
                    source,
                    operations: ["read", "clockCorrection"],
                  }
                : m.op === "read"
                  ? batch()
                  : { offsetSeconds: 0.125 },
          },
        }),
      );
    }
    terminate() {
      terminated++;
    }
  };
  try {
    const gateway = {
        url: "ws://127.0.0.1:12345",
        token: "synthetic",
        streamId: "allowed",
      },
      d = createHealthApi({
        head: artinisGatewayDevice(config(), { gateway }),
      }).device("head");
    gateway.url = "ws://other.invalid";
    gateway.streamId = "other";
    await d.start({});
    assert.equal(seen.length, 1);
    assert.equal(seen[0].streamId, "allowed");
    assert.match(seen[0].options.url, /127\.0\.0\.1/);
    const r = await d.getNirs();
    assert.equal(r.status, "ok");
    assert.equal(r.raw.channels.length, 2);
    assert.equal(r.data.nirs.channels[0].values[1], -1.25);
    await d.disconnect();
    assert.equal(terminated, 1);
  } finally {
    globalThis.Worker = previous;
  }
});
test("gateway metadata mismatch closes its worker before any read", async () => {
  const previous = globalThis.Worker;
  let reads = 0,
    terminated = 0;
  globalThis.Worker = class {
    postMessage(m) {
      if (m.op === "read") reads++;
      const d = descriptor();
      d.name = "replaced";
      queueMicrotask(() =>
        this.onmessage({
          data: { id: m.id, result: { descriptors: [d], source } },
        }),
      );
    }
    terminate() {
      terminated++;
    }
  };
  try {
    const d = createHealthApi({
      head: artinisGatewayDevice(config(), {
        gateway: {
          url: "ws://127.0.0.1:12345",
          token: "synthetic",
          streamId: "allowed",
        },
      }),
    }).device("head");
    await assert.rejects(d.start({}));
    assert.equal(reads, 0);
    assert.equal(terminated, 1);
  } finally {
    globalThis.Worker = previous;
  }
});
