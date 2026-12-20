import test from "node:test";
import assert from "node:assert/strict";
import {
  createHealthApi,
  healthReady,
  healthReading,
} from "../dist/api/index.js";
const tick = () => new Promise((r) => setImmediate(r));
const deferred = () => {
  let resolve;
  const promise = new Promise((r) => {
    resolve = r;
  });
  return { promise, resolve };
};
const base = () => ({
  id: "fixture",
  transport: "native",
  setup: async () => healthReady({}),
  reservedCommands: ["stop"],
  commands: {
    stop: async () => ({ stopped: true }),
    inspect: async () => true,
  },
});

test("reserved stop is admitted beside a saturated ordinary lane;ordinary commands stay bounded", async () => {
  const read = deferred(),
    api = createHealthApi(
      {
        d: { ...base(), getEeg: async () => healthReading(await read.promise) },
      },
      { maxConcurrent: 1 },
    ),
    d = await api.device("d").start();
  const pending = d.getEeg();
  await tick();
  assert.equal((await d.command("inspect")).status, "busy");
  assert.equal((await d.command("stop")).data.stopped, true);
  read.resolve({ raw: 1 });
  assert.equal((await pending).status, "ok");
  await api.close();
});

test("reserved lane cannot starve ordinary work and cancellation retains its slot until source settlement", async () => {
  const stop = deferred(),
    abort = new AbortController();
  let calls = 0;
  const api = createHealthApi(
      {
        d: {
          ...base(),
          commands: {
            stop: async () => {
              calls++;
              return stop.promise;
            },
            inspect: async () => true,
          },
        },
      },
      { maxConcurrent: 1 },
    ),
    d = await api.device("d").start();
  const first = d.command("stop", { signal: abort.signal });
  await tick();
  abort.abort();
  assert.equal((await first).status, "aborted");
  assert.equal((await d.command("stop")).status, "busy");
  assert.equal(calls, 1);
  assert.equal((await d.command("inspect")).status, "ok");
  stop.resolve(true);
  await tick();
  assert.equal((await d.command("stop")).status, "ok");
  assert.equal(calls, 2);
  await api.close();
});

test("reserved deadline does not release a noncooperative source slot", async () => {
  const stop = deferred(),
    api = createHealthApi(
      { d: { ...base(), commands: { stop: () => stop.promise } } },
      { maxConcurrent: 1, timeoutMs: 15 },
    ),
    d = await api.device("d").start();
  assert.equal((await d.command("stop")).status, "deadline");
  assert.equal((await d.command("stop")).status, "busy");
  stop.resolve(true);
  await tick();
  assert.equal((await d.command("stop")).status, "ok");
  await api.close();
});

test("reserved commands still authorize and reject pre-aborted requests before calling the source", async () => {
  let calls = 0,
    denied = false;
  const seen = [];
  const api = createHealthApi(
      {
        d: {
          ...base(),
          commands: {
            stop: async () => {
              calls++;
            },
          },
        },
      },
      {
        authorize: ({ operation }) => {
          seen.push(operation);
          if (denied) throw Object.assign(Error("private"), { code: "denied" });
        },
      },
    ),
    d = await api.device("d").start();
  const abort = new AbortController();
  abort.abort();
  assert.equal(
    (await d.command("stop", { signal: abort.signal })).status,
    "aborted",
  );
  denied = true;
  const result = await d.command("stop");
  assert.equal(result.status, "source-error");
  assert.equal(result.code, "denied");
  assert.equal(calls, 0);
  assert.ok(seen.includes("command:stop"));
  await api.close();
});

test("disconnect fences late reserved results and aborts their source context", async () => {
  const stop = deferred();
  let signal,
    closed = 0;
  const api = createHealthApi({
      d: {
        ...base(),
        disconnect: async () => {
          closed++;
        },
        commands: {
          stop: async (_r, c) => {
            signal = c.signal;
            return stop.promise;
          },
        },
      },
    }),
    d = await api.device("d").start();
  const pending = d.command("stop");
  await tick();
  await d.disconnect();
  assert.equal((await pending).status, "closed");
  assert.equal(signal.aborted, true);
  assert.equal(closed, 1);
  stop.resolve({ late: true });
  await tick();
  assert.equal(d.state(), "setup-required");
  await api.close();
});

test('a noncooperative reserved operation cannot prevent native disconnect', async () => {
  const held = deferred();
  let closed = false;
  const api = createHealthApi({
    d: {
      ...base(),
      reservedCommands: ['stop'],
      commands: { stop: () => held.promise },
      disconnect: () => { closed = true; },
    },
  }, { maxConcurrent: 1 });
  const device = await api.start('d');
  const stopping = device.command('stop');
  await tick();
  try {
    await device.disconnect();
    assert.equal(closed, true);
    assert.equal((await stopping).status, 'closed');
  } finally {
    held.resolve({ stopped: true });
  }
});

test("a source-paced stream can fill the ordinary lane without blocking a reserved stop", async () => {
  const frame = deferred(),
    api = createHealthApi(
      {
        d: {
          ...base(),
          streams: {
            eeg: async function* () {
              await frame.promise;
              yield healthReading({ sample: 1 });
            },
          },
        },
      },
      { maxConcurrent: 1 },
    ),
    d = await api.device("d").start();
  const iterator = d.stream("eeg")[Symbol.asyncIterator](),
    next = iterator.next();
  await tick();
  assert.equal((await d.command("inspect")).status, "busy");
  assert.equal((await d.command("stop")).status, "ok");
  frame.resolve();
  assert.equal((await next).value.status, "ok");
  await iterator.return();
  await api.close();
});

test("reserved declarations validate at construction without opening a device", () => {
  for (const reservedCommands of [
    "stop",
    ["missing"],
    ["stop", "stop"],
    [null],
    Array(129).fill("stop"),
  ])
    assert.throws(
      () => createHealthApi({ d: { ...base(), reservedCommands } }),
      /Invalid reserved/,
    );
  assert.throws(
    () =>
      createHealthApi({
        d: {
          id: "x",
          transport: "native",
          setup: async () => healthReady({}),
          reservedCommands: ["stop"],
        },
      }),
    /Invalid reserved/,
  );
});

test("separate devices have separate reserved capacity and rejected commands release their slot", async () => {
  const stop = deferred(),
    api = createHealthApi(
      {
        a: { ...base(), commands: { stop: () => stop.promise } },
        b: {
          ...base(),
          commands: {
            stop: async () => {
              throw Error("private");
            },
          },
        },
      },
      { maxConcurrent: 1 },
    ),
    a = await api.device("a").start(),
    b = await api.device("b").start();
  const pending = a.command("stop");
  await tick();
  assert.equal((await a.command("stop")).status, "busy");
  assert.equal((await b.command("stop")).status, "source-error");
  assert.equal((await b.command("stop")).status, "source-error");
  stop.resolve(true);
  assert.equal((await pending).status, "ok");
  await api.close();
});
