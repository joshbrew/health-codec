import test from "node:test";
import assert from "node:assert/strict";
import { nirxGatewayDevice } from "../dist/local/nirx.js";
import { nirxSnirfDevice } from "../dist/files/nirx.js";
import { openSnirf, SnirfError } from "../dist/files/snirf.js";
import { createHealthApi } from "../dist/api/index.js";
import { fixture as recordingFixture } from "./fixtures/snirf.mjs";
import { config, descriptor, batch, source } from "./fixtures/nirx.mjs";
const file = (f, extra = {}) =>
  createHealthApi({
    file: nirxSnirfDevice({
      expected: { subjectId: "one" },
      open: () => openSnirf(f.backend),
      batchRows: 2,
      ...extra,
    }),
  }).device("file");
test("scoped standard recording preserves native matrix/time/probe data and finite replay", async () => {
  const f = recordingFixture(),
    d = file(f);
  await d.start({});
  const r = await d.getNirs({ count: 2 });
  assert.equal(r.status, "ok");
  assert.equal(r.raw, r.data.nirs);
  assert.equal(r.raw.subject.metaDataTags.SubjectID, "one");
  assert.equal(r.raw.time.unit, "ms");
  assert.deepEqual([...r.raw.samples.values], [1, 2, 3, 4]);
  assert.equal(r.raw.probe.wavelengths[0], 760);
  const sizes = [];
  for await (const r of d.stream("nirs")) sizes.push(r.raw.samples.shape[0]);
  assert.deepEqual(sizes, [2, 2, 1]);
  assert.equal((await d.getNirs({ start: 0, count: 1 })).raw.start, 0);
  await d.disconnect();
  assert.equal(f.closed, 1);
});
test("native dataset paths cannot escape the selected recording subject before I/O", async () => {
  const f = recordingFixture(),
    d = file(f);
  await d.start({});
  const c = d.api.connection(),
    before = f.calls.length;
  for (const path of [
    "/nirs1/data1/dataTimeSeries",
    "/nirs10/vendor/custom",
    "/nirs/../nirs2/data1",
  ])
    await assert.rejects(c.readDataset(path));
  assert.equal(f.calls.length, before);
  await d.disconnect();
});
test("wrong owner closes before exposing data and caller selection mutation cannot retarget", async () => {
  const f = recordingFixture(),
    d = file(f, { expected: { subjectId: "wrong" } });
  await assert.rejects(d.start({}));
  assert.equal(f.closed, 1);
  assert.equal(d.api.connection(), undefined);
  const g = recordingFixture(),
    expected = { subjectId: "one" },
    e = file(g, { expected });
  expected.subjectId = "changed";
  await e.start({});
  assert.equal((await e.getNirs()).raw.subject.metaDataTags.SubjectID, "one");
  await e.disconnect();
});
test("invalid selection fails with the canonical public SNIRF error before opening", () => {
  let opens = 0;
  assert.throws(
    () =>
      nirxSnirfDevice({
        expected: { subjectId: "" },
        open: () => {
          opens++;
          throw Error("not reached");
        },
      }),
    (e) => e instanceof SnirfError,
  );
  assert.equal(opens, 0);
});
test("gateway is inert and runtime setup cannot replace host-fixed access", async () => {
  const previous = globalThis.Worker;
  let workers = 0;
  globalThis.Worker = class {
    constructor() {
      workers++;
    }
  };
  try {
    const d = createHealthApi({
      head: nirxGatewayDevice(config(), {
        gateway: {
          url: "ws://127.0.0.1:12345",
          token: "synthetic",
          streamId: "approved",
        },
      }),
    }).device("head");
    assert.equal(workers, 0);
    await assert.rejects(d.start({ streamId: "other" }));
    assert.equal(workers, 0);
  } finally {
    globalThis.Worker = previous;
  }
});
test("gateway preserves NIRx publisher pins,full raw accessory/status data and copied settings", async () => {
  const previous = globalThis.Worker;
  let init,
    terminated = 0;
  globalThis.Worker = class {
    postMessage(m) {
      init ??= m;
      queueMicrotask(() =>
        this.onmessage({
          data: {
            id: m.id,
            result:
              m.op === "init"
                ? { descriptors: [descriptor()], source }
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
        streamId: "approved",
      },
      d = createHealthApi({
        head: nirxGatewayDevice(config(), { gateway }),
      }).device("head");
    gateway.token = "changed";
    await d.start({});
    assert.equal(init.options.token, "synthetic");
    const r = await d.getNirs();
    assert.equal(r.status, "ok");
    assert.equal(r.raw.channels.length, 4);
    assert.equal(r.data.nirs.nirs.config.publisher.software, "Aurora");
    assert.equal(r.raw.channels[1].values[1], Infinity);
    await d.disconnect();
    assert.equal(terminated, 1);
  } finally {
    globalThis.Worker = previous;
  }
});
