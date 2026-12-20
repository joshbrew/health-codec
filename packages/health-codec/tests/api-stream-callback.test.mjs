import test from "node:test";
import assert from "node:assert/strict";
import {
  consumeHealthStream,
  createHealthApi,
  healthReading,
  healthReady,
} from "../dist/api/index.js";

test("awaited callbacks preserve batch identity and do not pull ahead", async () => {
  let pulls = 0,
    closed = 0,
    release;
  const raw = { samples: new Float64Array([1, 2]) };
  async function* source() {
    try {
      pulls++;
      yield raw;
      pulls++;
      yield raw;
    } finally {
      closed++;
    }
  }
  const pending = consumeHealthStream(source(), async (reading) => {
    assert.strictEqual(reading, raw);
    if (pulls === 1)
      await new Promise((resolve) => {
        release = resolve;
      });
  });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(pulls, 1);
  release();
  assert.deepEqual(await pending, { readings: 2, reason: "done" });
  assert.equal(closed, 1);
});
test("false and callback errors return the source iterator without draining it", async () => {
  for (const throwing of [false, true]) {
    let pulls = 0,
      closed = 0;
    async function* source() {
      try {
        while (true) {
          pulls++;
          yield pulls;
        }
      } finally {
        closed++;
      }
    }
    const error = new Error("host callback failed");
    const pending = consumeHealthStream(source(), () => {
      if (throwing) throw error;
      return false;
    });
    if (throwing) await assert.rejects(pending, (e) => e === error);
    else assert.deepEqual(await pending, { readings: 1, reason: "stopped" });
    assert.equal(pulls, 1);
    assert.equal(closed, 1);
  }
});
test("failures stay visible to callbacks and a source error is not swallowed", async () => {
  const failure = { status: "source-error", code: "disconnected" };
  const sourceError = new Error("read failed");
  let calls = 0;
  async function* source() {
    yield failure;
    throw sourceError;
  }
  await assert.rejects(
    consumeHealthStream(source(), (r) => {
      assert.strictEqual(r, failure);
      calls++;
    }),
    (e) => e === sourceError,
  );
  assert.equal(calls, 1);
});
test("invalid callbacks reject before opening the source; empty sources finish", async () => {
  let opens = 0;
  const source = {
    [Symbol.asyncIterator]() {
      opens++;
      return { next: async () => ({ done: true }) };
    },
  };
  await assert.rejects(consumeHealthStream(source, null), TypeError);
  assert.equal(opens, 0);
  assert.deepEqual(await consumeHealthStream(source, () => {}), {
    readings: 0,
    reason: "done",
  });
  assert.equal(opens, 1);
});
test("local handle callback stop releases reader and explicit disconnect retains ownership", async () => {
  const raw = { timestamps: new Float64Array([1]), channels: [] };
  let pulls = 0,
    returned = 0,
    closes = 0;
  const handle = createHealthApi({
    board: {
      id: "example",
      transport: "native",
      setup: () => healthReady({}),
      streams: {
        async *eeg() {
          try {
            while (true) {
              pulls++;
              yield healthReading(raw);
            }
          } finally {
            returned++;
          }
        },
      },
      disconnect() {
        closes++;
      },
      api: { nativeTool: () => 42 },
    },
  }).device("board");
  await handle.start();
  const result = await consumeHealthStream(handle.stream("eeg"), (reading) => {
    assert.equal(reading.status, "ok");
    assert.strictEqual(reading.raw, raw);
    return false;
  });
  assert.equal(result.readings, 1);
  assert.equal(pulls, 1);
  assert.equal(returned, 1);
  assert.equal(closes, 0);
  assert.equal(handle.state(), "ready");
  assert.equal(handle.api.nativeTool(), 42);
  await handle.disconnect();
  assert.equal(closes, 1);
});
