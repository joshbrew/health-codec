import test from "node:test";
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { createHealthApi } from "../dist/api/index.js";
import {
  connectGlasses3,
  glasses3Device,
  glasses3Protocol,
  glasses3Objects,
  Glasses3Error,
} from "../dist/local/tobii-glasses3.js";
import {
  connectionOptions,
  source,
  serial,
  gaze,
  imu,
  FakeGlasses3Socket,
} from "./fixtures/tobii-glasses3.mjs";
test("firmware help retains exact64-bit integer limits without relaxing normal sensor JSON validation", async () => {
  const text =
      '{"properties":{"samples":{"range":[-1,9223372036854776000]}},"actions":{},"signals":{},"children":[]}',
    f = connectionOptions({
      client: { fetch: async () => new Response(text) },
    }),
    client = await connectGlasses3(f.options);
  try {
    const r = await client.describe("/recordings");
    assert.equal(r.data.properties.samples.range[1], 9223372036854776000n);
    assert.equal(r.text, text);
    assert(Object.isFrozen(r.data.properties.samples.range));
  } finally {
    await client.close();
  }
});
function definition(options = {}) {
  const f = connectionOptions(options);
  const d = glasses3Device({ ...f.options, source, serial, ...options.device });
  return { f, d, board: createHealthApi({ board: d }).device("board") };
}
test("complete pinned native signature inventory includes173 properties,51 writable,54 actions and56 signals without observed IDs", () => {
  assert.equal(glasses3Objects.length, 30);
  for (const [kind, count] of [
    ["property", 173],
    ["action", 54],
    ["signal", 56],
  ])
    assert.equal(glasses3Protocol.filter((e) => e.kind === kind).length, count);
  assert.equal(glasses3Protocol.filter((e) => e.writable).length, 51);
  assert.equal(new Set(glasses3Protocol.map((e) => e.path)).size, 283);
});
test("public native protocol metadata is deeply immutable", () => {
  assert(Object.isFrozen(glasses3Protocol));
  assert(Object.isFrozen(glasses3Protocol[0]));
  assert.throws(() => {
    glasses3Protocol[0].type = "int";
  }, TypeError);
  const action = glasses3Protocol.find((r) => r.kind === "action");
  assert(Object.isFrozen(action.args));
});
test("active stream renews only its required keepalive and removes the timer when returned", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { board, f } = definition();
  let iterator;
  try {
    await board.start({});
    iterator = board.stream("gaze");
    await iterator.next();
    t.mock.timers.tick(5000);
    await Promise.resolve();
    await Promise.resolve();
    assert.equal(
      f.socket.peer.requests.filter((r) => r.path === "/rudimentary!keepalive")
        .length,
      2,
    );
    await iterator.return();
    t.mock.timers.tick(20000);
    await Promise.resolve();
    assert.equal(
      f.socket.peer.requests.filter((r) => r.path === "/rudimentary!keepalive")
        .length,
      2,
    );
  } finally {
    await iterator?.return();
    await board.disconnect();
    t.mock.timers.reset();
  }
});
test("native metadata bytes/null and explicitly typed array outputs match their known response formats", async () => {
  const f = connectionOptions({
      handle: (r, { reply }) => {
        if (r.path.endsWith("!meta-lookup")) {
          reply(r.id, null);
          return true;
        }
        if (r.path.endsWith("!meta-keys")) {
          reply(r.id, ["one", "two"]);
          return true;
        }
        if (r.path === "/system!available-gaze-frequencies") {
          reply(r.id, [50, 100]);
          return true;
        }
      },
    }),
    c = await connectGlasses3(f.options),
    uuid = "01234567-89ab-cdef-0123-456789abcdef";
  assert.equal(
    (await c.call(`/recordings/${uuid}!meta-lookup`, ["missing"])).data,
    null,
  );
  assert.deepEqual((await c.call(`/recordings/${uuid}!meta-keys`, [])).data, [
    "one",
    "two",
  ]);
  assert.deepEqual(
    (await c.call("/system!available-gaze-frequencies", [])).data,
    [50, 100],
  );
  await c.close();
});
test("canonical GET,scalar property POST,action argument arrays,raw replies and unknown remote enum text survive", async () => {
  const f = connectionOptions({
      handle: (r, { reply }) => {
        if (r.path === "/system/battery.state") {
          reply(r.id, "future-state");
          return true;
        }
      },
    }),
    c = await connectGlasses3(f.options);
  const r = await c.get("/system/battery.level");
  assert.equal(r.data, 0.75);
  assert.equal(r.raw.body, 0.75);
  assert.equal(JSON.parse(r.text).id, r.raw.id);
  await c.set("/rudimentary.scene-quality", 60);
  await c.call("/rudimentary!send-event", ["tag", { x: 1 }]);
  assert.equal((await c.get("/system/battery.state")).data, "future-state");
  assert.equal(f.socket.peer.requests[1].body, 60);
  assert.deepEqual(f.socket.peer.requests[2].body, ["tag", { x: 1 }]);
  assert(Object.isFrozen(r.raw));
  await c.close();
});
test("dynamic UUID/serial paths accept exactly one safe segment and reject separator/regex/path injection", async () => {
  const f = connectionOptions(),
    c = await connectGlasses3(f.options),
    uuid = "01234567-89ab-cdef-0123-456789abcdef";
  await c.call(`/recordings/${uuid}!meta-insert`, ["key", null]);
  assert.equal(
    f.socket.peer.requests[0].path,
    `/recordings/${uuid}!meta-insert`,
  );
  for (const path of [
    `/recordings/${uuid}Xduration`,
    `/recordings/${uuid}/../x.duration`,
    "/recordings/not-a-uuid.duration",
    "/system/version",
    "/system.version/extra",
  ])
    assert.throws(() => c.get(path), Glasses3Error);
  assert.throws(() => c.set("/system.version", "bad"), Glasses3Error);
  assert.throws(
    () => c.call("/rudimentary!send-event", [1, {}]),
    Glasses3Error,
  );
  await c.close();
});
test("native subscription acknowledges before synchronous early samples,has exclusive ownership and canonical numeric unsubscribe", async () => {
  const f = connectionOptions({ earlySignals: true }),
    c = await connectGlasses3(f.options),
    values = [];
  const sub = await c.subscribe("/rudimentary:gaze", (r) => {
    values.push(r);
  });
  assert.equal(values.length, 1);
  assert.equal(values[0].body[1].eyeleft.pupildiameter, 3.5);
  await assert.rejects(
    c.subscribe("/rudimentary:gaze", () => {}),
    (e) => e.code === "busy",
  );
  await sub.stop();
  await sub.stop();
  assert.equal(f.socket.peer.requests.at(-1).body, sub.signalId);
  assert.equal(f.socket.peer.requests.length, 2);
  f.socket.receive(JSON.stringify({ signal: sub.signalId, body: [12, gaze] }));
  assert.equal(values.length, 1);
  assert.equal(c.stats().ignoredMessages, 1);
  await c.close();
});
test("common registration is inert and setup pins serial/firmware before enabling streams", async () => {
  const { f, board } = definition();
  assert.equal(f.socket, undefined);
  await board.start({ serial: "untrusted" });
  assert.equal(f.socket.peer.requests.length, 3);
  assert(f.socket.peer.requests.every((r) => r.method === "GET"));
  assert.equal(board.api.connection().metadata.configuredGazeFrequencyHz, 50);
  await board.disconnect();
  for (const extra of [
    { serial: "wrong" },
    { device: { expectedFirmware: "wrong" } },
  ]) {
    const d = definition(extra);
    await assert.rejects(d.board.start({}));
    assert(
      !d.f.socket.peer.requests.some(
        (r) => r.path === "/rudimentary!keepalive",
      ),
    );
    assert.equal(d.f.socket.readyState, 3);
  }
});
test("gaze/pupil getters retain original missing/null values,extensions,raw text and native device clock", async () => {
  const { f, board } = definition();
  await board.start({});
  const r = await board.getGaze();
  assert.equal(r.status, "ok");
  assert.deepEqual(r.data.gaze.gaze2d, [0.25, 0.75]);
  assert.equal(r.data.gaze.eyeright, null);
  assert.equal(r.data.gaze.metadata.clock, "native-rudimentary-seconds-no-utc");
  assert(r.raw.native.text.includes("extension"));
  assert.equal(r.data.gaze.timestamp, 12.5);
  const pupil = await board.getPupil();
  assert.equal(pupil.status, "ok");
  assert.equal(pupil.data.pupil.left, 3.5);
  assert.equal(pupil.data.pupil.right, null);
  assert.equal(pupil.data.pupil.unit, "unknown");
  assert.equal(f.socket.peer.subs.size, 0);
  assert.equal(board.api.connection().client.stats().pendingRequests, 0);
  await board.disconnect();
});
test("three motion getters preserve axes and source time without converting units or frames", async () => {
  const { board } = definition();
  await board.start({});
  for (const [getter, key] of [
    ["getAccelerometer", "accelerometer"],
    ["getGyroscope", "gyroscope"],
    ["getMagnetometer", "magnetometer"],
  ]) {
    const r = await board[getter]();
    assert.equal(r.status, "ok");
    assert.deepEqual(r.data[key].values, imu[key]);
    assert.equal(r.data[key].unit, "unknown");
    assert.equal(r.data[key].coordinateFrame, "native-unmodified");
    assert.equal(r.raw.timestamp, 12.499);
  }
  await board.disconnect();
});
test("native event and sync signals project to one canonical event batch and retain full original payloads", async () => {
  const { board } = definition();
  await board.start({});
  const r = await board.getEvents();
  assert.equal(r.status, "ok");
  assert.equal(r.data.events.done, false);
  assert.equal(r.data.events.data.events[0].code.value, "trial-🙂");
  assert.equal(r.data.events.data.events[0].clock.kind, "device");
  assert.equal(r.data.events.raw[0].native.body[1].object.value, 7);
  await board.disconnect();
});
test("selected capabilities and shared consumer lease reject unrelated getters/concurrent readers", async () => {
  const { board, f } = definition({
    autoSignals: false,
    device: { metrics: ["gaze"] },
  });
  await board.start({});
  assert.deepEqual(board.capabilities().read, ["gaze"]);
  const abort = new AbortController(),
    pending = board.getGaze({ signal: abort.signal });
  try {
    await delay(1);
    assert.equal((await board.getGaze()).code, "busy");
  } finally {
    abort.abort();
  }
  assert.equal((await pending).status, "aborted");
  assert.equal(f.socket.readyState, 3);
});
test("held stream frames preserve bounded credit;source overflow visibly closes instead of silently discarding", async () => {
  const { board, f } = definition({ device: { maxBufferedReadings: 1 } });
  await board.start({});
  const stream = board.stream("gaze");
  try {
    const first = await stream.next();
    assert.equal(first.value.status, "ok");
    f.socket.peer.emit("/rudimentary:gaze", [13, gaze]);
    await delay(1);
    assert.equal(f.socket.readyState, 3);
    assert.equal((await stream.next()).value.code, "capacity");
  } finally {
    await stream.return();
    await board.disconnect();
  }
});
test("no keepalive before reads or after completion;close report and every native tool remain reachable", async () => {
  const { board, f } = definition();
  await board.start({});
  assert(
    !f.socket.peer.requests.some((r) => r.path === "/rudimentary!keepalive"),
  );
  await board.getGaze();
  assert.equal(
    f.socket.peer.requests.filter((r) => r.path === "/rudimentary!keepalive")
      .length,
    1,
  );
  await delay(15);
  assert.equal(
    f.socket.peer.requests.filter((r) => r.path === "/rudimentary!keepalive")
      .length,
    1,
  );
  const native = board.api.connection();
  await board.disconnect();
  assert.equal(native.lastCloseResult.forced, false);
});
test("remote errors preserve native code/message without an implicit retry or global disconnect", async () => {
  const f = connectionOptions(),
    c = await connectGlasses3(f.options);
  await assert.rejects(
    c.get("/system.time"),
    (e) =>
      e.code === "remote" &&
      e.remote.code === 404 &&
      e.remote.message === "unsupported",
  );
  assert.equal(c.closed, false);
  assert.equal(f.socket.peer.requests.length, 1);
  await c.close();
});
test("malformed,duplicate-key,unsafe-integer,nontext,oversized and deep JSON fail before delivery", async () => {
  for (const text of [
    '{"signal":1,"signal":2,"body":[]}',
    '{"signal":9007199254740993,"body":[]}',
    new Uint8Array(5),
    "x".repeat(1100),
    '{"body":' + "[".repeat(40) + "0" + "]".repeat(40) + "}",
  ]) {
    const f = connectionOptions({ client: { maxMessageBytes: 1024 } }),
      c = await connectGlasses3(f.options),
      errors = [];
    c.onFailure((e) => errors.push(e));
    f.socket.receive(text);
    assert(c.closed);
    assert.equal(errors.length, 1);
    await c.close();
  }
});
test("known native signal shape errors cannot become fabricated gaze/motion readings", async () => {
  for (const body of [
    [12, { gaze2d: [1] }],
    [null, gaze],
    [12, { eyeleft: { pupildiameter: "bad" } }],
  ]) {
    const f = connectionOptions(),
      c = await connectGlasses3(f.options);
    let got = 0;
    const sub = await c.subscribe("/rudimentary:gaze", () => {
      got++;
    });
    f.socket.receive(JSON.stringify({ signal: sub.signalId, body }));
    assert(c.closed);
    assert.equal(got, 0);
    await c.close();
  }
});
test("pending-request limits,send backlog and deadlines are bounded and never retried", async () => {
  const f = connectionOptions({
      handle: (r) => r.method === "GET",
      client: { maxPendingRequests: 1, timeoutMs: 20 },
    }),
    c = await connectGlasses3(f.options),
    pending = c.get("/system.time");
  pending.catch(() => {});
  await assert.rejects(c.get("/system.version"), (e) => e.code === "capacity");
  await assert.rejects(pending, (e) => e.code === "deadline");
  assert(c.closed);
  assert.equal(f.socket.peer.requests.length, 1);
  const b = connectionOptions(),
    d = await connectGlasses3(b.options);
  b.socket.bufferedAmount = 65536;
  await assert.rejects(d.get("/system.time"), (e) => e.code === "capacity");
  assert.equal(b.socket.peer.requests.length, 0);
  await d.close();
});
test("callback promise count/aggregate retention bounds close a stalled native consumer", async () => {
  for (const client of [
    { maxInFlightSignals: 1 },
    { maxInFlightSignalBytes: 1024 },
  ]) {
    const f = connectionOptions({ client }),
      c = await connectGlasses3(f.options),
      wait = new Promise(() => {});
    const sub = await c.subscribe("/rudimentary:gaze", () => wait);
    f.socket.receive(
      JSON.stringify({ signal: sub.signalId, body: [12, gaze] }),
    );
    if (!c.closed)
      f.socket.receive(
        JSON.stringify({ signal: sub.signalId, body: [12, gaze] }),
      );
    assert(c.closed);
    await c.close();
  }
});
test("HTTP current-object descriptions and encrypted logs stay explicit,bounded and unedited", async () => {
  const calls = [],
    f = connectionOptions({
      client: {
        fetch: async (url, options) => {
          calls.push([String(url), options.redirect]);
          return String(url).includes("/logs")
            ? new Response(Uint8Array.of(1, 2, 3), {
                headers: { "content-type": "application/octet-stream" },
              })
            : new Response(
                JSON.stringify({
                  properties: {},
                  actions: {},
                  signals: {},
                  children: ["selected"],
                }),
              );
        },
      },
    }),
    c = await connectGlasses3(f.options);
  assert.deepEqual((await c.describe("/recordings")).data.children, [
    "selected",
  ]);
  assert.deepEqual([...(await c.downloadLogs()).data], [1, 2, 3]);
  assert.equal(calls[0][0], "http://selected.test/rest/recordings?help=true");
  assert.equal(calls[0][1], "error");
  await c.close();
  const b = connectionOptions({
      client: {
        maxMessageBytes: 256,
        fetch: async () => new Response("x".repeat(257)),
      },
    }),
    d = await connectGlasses3(b.options);
  await assert.rejects(d.downloadLogs(), (e) => e.code === "capacity");
  await d.close();
  let cancelled = false;
  const failed = connectionOptions({
      client: {
        fetch: async () =>
          new Response(
            new ReadableStream({
              cancel() {
                cancelled = true;
              },
            }),
            { status: 503, statusText: "Unavailable" },
          ),
      },
    }),
    http = await connectGlasses3(failed.options);
  await assert.rejects(
    http.downloadLogs(),
    (e) => e.code === "remote" && e.remote.code === 503,
  );
  assert(cancelled);
  assert.equal(http.closed, false);
  await http.close();
});
test("preabort,no-open,wrong subprotocol and borrowed sockets cannot open an unintended shared connection", async () => {
  const a = new AbortController();
  a.abort();
  let opens = 0;
  await assert.rejects(
    connectGlasses3({
      url: "ws://selected.test/websocket",
      signal: a.signal,
      socketFactory: () => {
        opens++;
        throw Error();
      },
    }),
  );
  assert.equal(opens, 0);
  const f = connectionOptions({ noOpen: true, client: { timeoutMs: 10 } });
  await assert.rejects(
    connectGlasses3(f.options),
    (e) => e.code === "deadline",
  );
  const owner = new FakeGlasses3Socket(
    "ws://selected.test/websocket",
    "g3api",
    { noOpen: true },
  );
  const c = connectGlasses3({ url: owner.url, socketFactory: () => owner });
  await assert.rejects(
    connectGlasses3({ url: owner.url, socketFactory: () => owner }),
    (e) => e.code === "ownership",
  );
  assert.equal(owner.closes, 0);
  owner.open();
  await (await c).close();
  const bad = connectionOptions({ noOpen: true });
  const p = connectGlasses3(bad.options);
  bad.socket.open("wrong");
  await assert.rejects(p, (e) => e.code === "transport");
});
test("unacknowledged close is bounded;late opening socket is closed again without new requests", async () => {
  const f = connectionOptions({ noClose: true, client: { closeTimeoutMs: 5 } }),
    c = await connectGlasses3(f.options);
  assert.equal((await c.close()).forced, true);
  f.socket.open();
  assert.equal(f.socket.closes, 2);
  f.socket.readyState = 3;
  f.socket.dispatchEvent(new Event("close"));
});
