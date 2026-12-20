import test from "node:test";
import assert from "node:assert/strict";
import { createHealthApi, consumeHealthStream } from "../dist/api/index.js";
import {
  connectEsphomeEvents,
  esphomeEventDevice,
  createEsphomeSseDecoder,
  EsphomeWebError as E,
} from "../dist/local/esphome/events.js";
import { EsphomeWebError as WebError } from "../dist/local/esphome/web.js";
import {
  eventEntities as entities,
  eventFixture,
  espPayload,
  configuration,
  frame,
} from "./esphome-events-fixture.mjs";
import { espVectors } from "./esphome-web-fixture.mjs";
const code = (c) => (e) => e instanceof E && e.code === c,
  turn = () => new Promise((r) => setTimeout(r, 0)),
  encode = (s) => new TextEncoder().encode(s);
async function until(fn) {
  for (let i = 0; i < 100; i++) {
    if (fn()) return;
    await turn();
  }
  assert.fail("event did not arrive");
}
async function open(t, f = eventFixture(), map = entities, hooks = f.hooks) {
  const c = await connectEsphomeEvents(map, f.options, hooks);
  t.after(() => c.close());
  return c;
}
test("public HTTP and SSE entries share one canonical error identity", () =>
  assert.equal(E, WebError));
for (const [domain, expected] of Object.entries(espVectors))
  test(
    "stream native " + domain + " schema and exact raw values",
    async (t) => {
      const spec = { domain, name: "Value" },
        f = eventFixture(),
        c = await open(t, f, { value: spec });
      f.send("state", espPayload(spec));
      const r = await c.current("value");
      for (const [k, v] of Object.entries(expected))
        assert.deepEqual(r.data[k], v);
      assert.equal(r.raw.receivedTimeMs, 0);
      assert.equal(r.raw.source.targetUserId, "participant");
      assert.equal(r.raw.message, r.data);
      assert.equal(r.raw.text, frame("state", r.data));
      assert.deepEqual(r.raw.bytes, encode(r.raw.text));
    },
  );
test("SSE parsing is invariant at every byte split including UTF8,BOM,CRLF,comments and multiline data", () => {
  const text =
      "\uFEFF: hello\r\nid: native\r\nretry: 30000\r\nevent: log\r\ndata: α\r\ndata:  β\r\nx-extra: kept\r\n\r\n",
    bytes = encode(text);
  for (let split = 0; split <= bytes.length; split++) {
    const d = createEsphomeSseDecoder(),
      out = [
        ...d.push(bytes.slice(0, split)),
        ...d.push(bytes.slice(split)),
        ...d.finish(),
      ];
    assert.equal(out.length, 1);
    assert.equal(out[0].text, text);
    assert.deepEqual(out[0].bytes, bytes);
    assert.equal(out[0].data, "α\n β");
    assert.equal(out[0].id, "native");
    assert.equal(out[0].retryMs, 30000);
  }
});
test("SSE native id inheritance/reset,NUL rejection,empty data and bare CR termination", () => {
  const d = createEsphomeSseDecoder(),
    out = [
      ...d.push(
        encode(
          "id: first\n\ndata:\n\nid: bad\0id\ndata: b\n\nid:\ndata: c\r\r",
        ),
      ),
      ...d.finish(),
    ];
  assert.equal(out.length, 3);
  assert.equal(out[0].id, undefined);
  assert.equal(out[0].lastEventId, "first");
  assert.equal(out[0].data, "");
  assert.equal(out[1].lastEventId, "first");
  assert.equal(out[2].id, "");
  assert.equal(out[2].lastEventId, "");
});
test("SSE discards unterminated EOF and rejects invalid UTF8,oversize blocks and overlapping iterators", () => {
  const d = createEsphomeSseDecoder();
  assert.deepEqual([...d.push(encode("data: unfinished")), ...d.finish()], []);
  assert.throws(() => [...d.push(encode("\n\n"))], code("input"));
  assert.throws(
    () => [
      ...createEsphomeSseDecoder().push(
        Uint8Array.of(100, 97, 116, 97, 58, 255, 10, 10),
      ),
    ],
    code("protocol"),
  );
  assert.throws(
    () => [...createEsphomeSseDecoder(8).push(encode(": too large\n\n"))],
    code("capacity"),
  );
  const q = createEsphomeSseDecoder(),
    it = q.push(encode("data: a\n\ndata: b\n\n"));
  it.next();
  assert.throws(() => [...q.push(encode("data: c\n\n"))], code("input"));
  it.return();
  q.finish();
});
test("native retry is a hint only;unsafe retry numbers do not become rounded milliseconds", () => {
  const out = [
    ...createEsphomeSseDecoder().push(
      encode("retry: 9007199254740993\ndata: a\n\n"),
    ),
  ];
  assert.equal(out[0].retryText, "9007199254740993");
  assert.equal(out[0].retryMs, undefined);
});
test("ready is configuration only;selected unobserved entities remain explicit and no HTTP polling occurs", async (t) => {
  const f = eventFixture(),
    c = await open(t, f);
  assert.deepEqual(c.snapshot().unobservedKeys, [
    "heartRate",
    "activity",
    "sleep",
  ]);
  assert.equal(c.entity("sleep"), undefined);
  assert.equal(c.configuration().data.uptime, 0);
  assert.equal(c.configuration().raw.id, "0");
  assert.equal(c.configuration().raw.retryMs, 30000);
  assert.equal(f.calls.length, 1);
  assert.equal(f.calls[0].url, "https://node.example/node/events");
  assert.equal(f.calls[0].init.method, "GET");
  assert.equal(f.calls[0].init.credentials, "omit");
  assert.equal(f.calls[0].init.redirect, "error");
  assert.equal(f.calls[0].init.body, undefined);
  await assert.rejects(() => c.current("other"), code("input"));
});
test("detail metadata stays separate from state-only updates;null/zero/native clock remain unchanged", async (t) => {
  const f = eventFixture(),
    c = await open(t, f);
  f.send("state", espPayload(entities.heartRate));
  await c.current("heartRate");
  const data = { id: "sensor/Bed #1/Pulse & 温度", state: "NA", value: null };
  f.send("state", data, "id: 0\n");
  await until(() => c.entity("heartRate")?.data.value === null);
  assert.equal(c.entity("heartRate").data.uom, undefined);
  assert.equal(c.snapshot().metadata.heartRate.data.uom, "bpm");
  assert.equal(c.entity("heartRate").raw.receivedTimeMs, 0);
  assert.equal(c.entity("heartRate").raw.id, "0");
});
test("duplicate selected bindings share owned wire bytes and both callbacks;foreign states are not cached", async (t) => {
  const f = eventFixture(),
    seen = [],
    c = await open(
      t,
      f,
      { a: entities.heartRate, b: entities.heartRate },
      { push: (e) => seen.push(e) },
    );
  f.send("state", espPayload(entities.sleep));
  f.send("state", espPayload(entities.heartRate));
  await until(() => seen.length === 2);
  assert.deepEqual(
    seen.map((e) => e.key),
    ["a", "b"],
  );
  assert.equal(c.entity("a").raw, c.entity("b").raw);
  assert.equal(c.stats().ignoredStates, 1);
});
test("heartbeat,sorting metadata,opt-in multiline ANSI logs and unknown events retain native data", async (t) => {
  const f = eventFixture({ includeLogs: true, includeUnknownEvents: true }),
    seen = [],
    c = await open(t, f, entities, { push: (e) => seen.push(e) });
  f.send("ping", { uptime: 0 });
  f.send("sorting_group", { name: "Wellness", sorting_weight: 0 });
  f.bytes(encode("event: log\ndata: \u001b[32mline one\ndata: line two\n\n"));
  f.send("future", "uninterpreted");
  await until(() => seen.length === 4);
  assert.deepEqual(
    seen.map((e) => e.kind),
    ["ping", "sorting-group", "log", "unknown"],
  );
  assert.equal(seen[2].data, "\u001b[32mline one\nline two");
  assert.equal(seen[2].raw.message, seen[2].data);
  assert.equal(seen[2].level, undefined);
  assert.equal(c.snapshot().sortingGroups[0].data.sorting_weight, 0);
  assert.equal(
    c.snapshot().events.some((e) => e.kind === "log"),
    false,
  );
});
test("logs and unknown frames are ignored by default and do not enter snapshots", async (t) => {
  const f = eventFixture(),
    c = await open(t, f);
  f.send("log", "private log");
  f.send("future", "future");
  await until(() => c.stats().unknownEvents === 1);
  assert.equal(c.stats().ignoredLogs, 1);
  assert.equal(c.snapshot().events.length, 1);
});
test("malformed selected state,ping and sorting payloads close with sanitized protocol errors", async (t) => {
  for (const [event, data] of [
    ["state", { ...espPayload(entities.heartRate), value: "private" }],
    ["ping", { uptime: -1 }],
    ["sorting_group", { name: "group", sorting_weight: "bad" }],
  ]) {
    const f = eventFixture(),
      c = await open(t, f);
    f.send(event, data);
    await until(() => c.closed);
    assert.equal(f.errors[0].code, "protocol");
    assert.equal(f.errors[0].message.includes("private"), false);
    assert.throws(() => c.snapshot(), code("closed"));
  }
});
test("pre-credit filters keep irrelevant events from filling asynchronous callback capacity", async (t) => {
  const f = eventFixture({ includeLogs: true, maxPendingEvents: 1 }),
    seen = [],
    c = await open(t, f, entities, {
      filter: (e) => e.kind === "state",
      push: (e) => {
        seen.push(e);
        return new Promise(() => {});
      },
    });
  for (let i = 0; i < 20; i++) f.send("log", "ignored");
  f.send("state", espPayload(entities.heartRate));
  await until(() => seen.length === 1);
  assert.equal(c.closed, false);
  assert.equal(c.stats().pendingPushes, 1);
});
test("slow callbacks overflow explicitly after updating selected cache and stop acquisition", async (t) => {
  const f = eventFixture({ maxPendingEvents: 1 }),
    c = await open(t, f, entities, {
      ...f.hooks,
      push: () => new Promise(() => {}),
    });
  f.send("state", espPayload(entities.heartRate));
  f.send("state", espPayload(entities.activity));
  await until(() => c.closed);
  assert.equal(f.errors[0].code, "capacity");
  assert.equal((await c.close()).forced, false);
});
test("expanded cache and frame/chunk bounds fail closed without silent dropping", async (t) => {
  for (const overrides of [
    { maxCacheBytes: 1024 },
    { maxFrameBytes: 128 },
    { maxChunkBytes: 128 },
  ]) {
    const f = eventFixture(overrides);
    await assert.rejects(
      () => connectEsphomeEvents(entities, f.options),
      code("capacity"),
    );
    assert.equal(f.cancelled, 1);
  }
});
test("startup config deadline and late credential resolution never issue a request", async () => {
  let release,
    requests = 0;
  const p = connectEsphomeEvents(entities, {
    url: "https://node.example",
    targetUserId: "p",
    connectionId: "s",
    operationTimeoutMs: 5,
    closeTimeoutMs: 5,
    authorization: () => new Promise((r) => (release = r)),
    fetch: async () => {
      requests++;
      throw Error("private");
    },
  });
  await assert.rejects(() => p, code("deadline"));
  release("Basic late");
  await turn();
  assert.equal(requests, 0);
});
test("one host authorization challenge is pinned to GET/events with no cookie forwarding", async (t) => {
  const f = eventFixture(),
    fetch = f.options.fetch,
    seen = [],
    auth = [];
  f.options.authorization = (q) => {
    auth.push(q);
    return q.challenge ? "Basic host" : undefined;
  };
  f.options.fetch = async (url, init) => {
    seen.push(init);
    return seen.length === 1
      ? new Response("", {
          status: 401,
          headers: { "www-authenticate": 'Basic realm="test"' },
        })
      : fetch(url, init);
  };
  const c = await open(t, f);
  assert.equal(auth.length, 2);
  assert.equal(auth[1].challenge, 'Basic realm="test"');
  assert.equal(auth[1].url, "https://node.example/node/events");
  assert.equal(seen[1].headers.get("authorization"), "Basic host");
  assert.equal(seen[1].credentials, "omit");
  assert.equal(c.closed, false);
});
test("HTTP statuses,bad MIME,redirects and malformed configuration reject before ready", async () => {
  for (const [response, expected] of [
    [new Response("", { status: 403 }), "forbidden"],
    [new Response("", { status: 429 }), "rate-limit"],
    [new Response("not-sse"), "protocol"],
    [
      new Response(frame("ping", { ...configuration, ota: "yes" }), {
        headers: { "content-type": "text/event-stream" },
      }),
      "protocol",
    ],
  ]) {
    const f = eventFixture({ fetch: async () => response });
    await assert.rejects(
      () => connectEsphomeEvents(entities, f.options),
      code(expected),
    );
  }
});
test("idle deadline and first-state abort own acquisition and return bounded cleanup", async (t) => {
  const f = eventFixture({ idleTimeoutMs: 5 }),
    c = await open(t, f);
  await until(() => c.closed);
  assert.equal(f.errors[0].code, "deadline");
  assert.deepEqual(await c.close(), { forced: false, pendingRequests: 0 });
  const g = eventFixture(),
    d = await open(t, g),
    signal = new AbortController(),
    p = d.current("sleep", { signal: signal.signal });
  signal.abort();
  await assert.rejects(() => p, code("closed"));
  assert.equal(d.closed, true);
});
test("source EOF closes instead of reconnecting;unterminated data is not accepted", async (t) => {
  const f = eventFixture(),
    seen = [],
    c = await open(t, f, entities, { push: (e) => seen.push(e) });
  f.bytes(
    encode(
      "event: state\ndata: " + JSON.stringify(espPayload(entities.heartRate)),
    ),
  );
  f.end();
  await until(() => c.closed);
  assert.equal(seen.length, 0);
  assert.equal(f.calls.length, 1);
});
test("close is reentrant,idempotent and clears selected caches before abort listeners", async (t) => {
  const f = eventFixture(),
    fetch = f.options.fetch;
  let c, nested;
  f.options.fetch = (u, i) => {
    i.signal.addEventListener("abort", () => {
      nested = c.close();
      assert.throws(() => c.snapshot(), code("closed"));
    });
    return fetch(u, i);
  };
  c = await open(t, f);
  const p = c.close();
  assert.equal(p, nested);
  assert.deepEqual(await p, { forced: false, pendingRequests: 0 });
  assert.equal(await c.close(), await p);
  assert.equal(f.cancelled, 1);
});
test("common setup,cache getters,profile,native tools and callbacks use one selected connection", async (t) => {
  const f = eventFixture(),
    h = createHealthApi({
      node: esphomeEventDevice(entities, f.options),
    }).device("node");
  t.after(() => h.disconnect());
  assert.equal(
    (await h.setup({ webServerReady: false })).action.kind,
    "native-permission",
  );
  assert.equal(f.calls.length, 0);
  await h.start({});
  f.send("state", espPayload(entities.heartRate));
  const r = await h.getHeartRate();
  assert.equal(r.status, "ok");
  assert.equal(r.data.heartRate.value, 0);
  assert.equal(r.raw.key, "heartRate");
  assert.equal(h.api.connection().fetch.hostTool(), 42);
  assert.deepEqual((await h.getProfile()).data.profile.unobservedKeys, [
    "activity",
    "sleep",
  ]);
  assert.equal(f.calls.length, 1);
  assert.equal(h.capabilities().read.includes("eeg"), false);
  await h.disconnect();
  assert.equal(h.api.lastCloseResult.forced, false);
});
test("common setup cannot combine credential sources or advertise unmapped methods", async () => {
  const f = eventFixture({ authorization: "Basic fixed" }),
    h = createHealthApi({
      node: esphomeEventDevice({ heartRate: entities.heartRate }, f.options),
    }).device("node");
  await assert.rejects(() => h.start({ authorization: "Basic other" }));
  assert.equal(f.calls.length, 0);
  assert.equal(h.capabilities().read.includes("eeg"), false);
  await h.disconnect();
});
test("common stream replays selected cache then awaits customized consumer callback;foreign metrics do not consume credit", async (t) => {
  const f = eventFixture(),
    h = createHealthApi({
      node: esphomeEventDevice({ heartRate: entities.heartRate }, f.options),
    }).device("node");
  t.after(() => h.disconnect());
  await h.start({});
  f.send("state", espPayload(entities.heartRate));
  await h.getHeartRate();
  let seen = 0;
  await consumeHealthStream(h.stream("heartRate", {}), async (r) => {
    assert.equal(r.status, "ok");
    seen++;
    if (seen === 1) {
      assert.equal(r.raw.kind, "cache-replay");
      queueMicrotask(() => {
        f.send("state", espPayload(entities.activity));
        f.send("state", { ...espPayload(entities.heartRate), value: 60 });
      });
      return;
    }
    assert.equal(r.data.heartRate.value, 60);
    await turn();
    return false;
  });
  assert.equal(seen, 2);
});
test("common stream buffer overflow closes acquisition instead of silently dropping", async (t) => {
  const f = eventFixture(),
    h = createHealthApi({
      node: esphomeEventDevice(
        { heartRate: entities.heartRate },
        { ...f.options, maxBufferedReadings: 1 },
      ),
    }).device("node");
  t.after(() => h.disconnect());
  await h.start({});
  f.send("state", espPayload(entities.heartRate));
  await h.getHeartRate();
  const c = h.api.connection(),
    it = h.stream("heartRate", {})[Symbol.asyncIterator]();
  await it.next();
  f.send("state", { ...espPayload(entities.heartRate), value: 60 });
  await until(() => c.closed);
  await it.return();
});
test("selected first-state deadline closes acquisition rather than inventing missing data", async (t) => {
  const f = eventFixture({ operationTimeoutMs: 10 }),
    c = await open(t, f);
  await assert.rejects(() => c.current("sleep"), code("deadline"));
  assert.equal(c.closed, true);
});
test("invalid startup selectors/options reject before transport and accessors are never invoked", async () => {
  const f = eventFixture();
  for (const extra of [
    { includeLogs: "yes" },
    { maxFrameBytes: 0 },
    { idleTimeoutMs: -1 },
    { url: "http://public.example", allowInsecureLocal: true },
    { signal: { aborted: false } },
    { unknown: true },
  ])
    await assert.rejects(
      () => connectEsphomeEvents(entities, { ...f.options, ...extra }),
      code("input"),
    );
  let used = false;
  const map = {
    get heartRate() {
      used = true;
      return entities.heartRate;
    },
  };
  await assert.rejects(
    () => connectEsphomeEvents(map, f.options),
    code("input"),
  );
  assert.equal(used, false);
  assert.equal(f.calls.length, 0);
});
test("one-byte reused host chunks preserve owned raw frames and UTF8", async (t) => {
  const text =
      frame("ping", configuration) +
      frame("state", espPayload(entities.heartRate)),
    bytes = encode(text),
    shared = new Uint8Array(1);
  let i = 0;
  const body = new ReadableStream(
      {
        pull(c) {
          if (i < bytes.length) {
            shared[0] = bytes[i++];
            c.enqueue(shared);
          }
        },
      },
      { highWaterMark: 0 },
    ),
    f = eventFixture({
      fetch: async () =>
        new Response(body, {
          headers: { "content-type": "text/event-stream" },
        }),
    }),
    c = await open(t, f);
  const r = await c.current("heartRate");
  shared[0] = 255;
  assert.equal(r.raw.text, frame("state", r.data));
  assert.deepEqual(r.raw.bytes, encode(r.raw.text));
});
test("a noncooperative source cancellation returns a forced bounded close receipt", async (t) => {
  const body = new ReadableStream({
      start(c) {
        c.enqueue(encode(frame("ping", configuration)));
      },
      cancel() {
        return new Promise(() => {});
      },
    }),
    f = eventFixture({
      fetch: async () =>
        new Response(body, {
          headers: { "content-type": "text/event-stream" },
        }),
      closeTimeoutMs: 5,
    }),
    c = await open(t, f);
  assert.deepEqual(await c.close(), { forced: true, pendingRequests: 1 });
});
