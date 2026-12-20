import test from "node:test";
import assert from "node:assert/strict";
import {
  createNoraxonClient,
  openNoraxon,
  noraxonDevice,
  parseNoraxonJson,
  noraxonHeaders,
  noraxonSamples,
} from "../dist/local/noraxon.js";
import { createHealthApi } from "../dist/api/index.js";
import {
  header,
  headers,
  samples,
  source,
  mockFetch,
} from "./fixtures/noraxon.mjs";
const options = (fetch, extra = {}) => ({
  url: "http://127.0.0.1:9220",
  source,
  channelControl: "external",
  sampleIntervalMs: 0,
  fetch,
  ...extra,
});
const code = (expected) => (e) => {
  assert.equal(e.code, expected);
  assert.equal(e.message, `Noraxon: ${expected}`);
  return true;
};
test("HTTP tool construction is inert;read-only tools omit controls and exact text/unknown fields survive", async () => {
  const { fetcher, calls } = mockFetch({
      "/samples":
        '{"channels":[{"index":0,"sampleindex":0,"samples":[-0,1.2500]}],"extra":"kept"}',
    }),
    c = createNoraxonClient({ url: "http://127.0.0.1:9220", fetch: fetcher });
  assert.equal(calls.length, 0);
  assert(!("enableAll" in c));
  try {
    const r = await c.getSamples();
    assert(Object.is(r.data.channels[0].samples[0], -0));
    assert(r.raw.text.includes("1.2500"));
    assert.equal(r.raw.json.extra, "kept");
    assert.equal(calls[0].options.redirect, "error");
    assert.equal(calls[0].options.credentials, "omit");
  } finally {
    assert.deepEqual(await c.close(), { forced: false });
  }
});
test("native scalar/vector model preserves independent indices,units and QPC timing without UTC invention", async () => {
  const { fetcher, calls } = mockFetch({
      "/samples":
        '{"channels":[{"index":0,"sampleindex":0,"samples":[-0,1.25,-2.5]},{"index":1,"sampleindex":7,"samples":[1,2,3,4,5,6]}]}',
    }),
    c = await openNoraxon(options(fetcher));
  try {
    assert.equal(calls.length, 1);
    const r = await c.read();
    assert.equal(r.sequence, 0);
    assert.deepEqual(
      r.channels.map((c) => c.sampleCount),
      [3, 2],
    );
    assert.equal(r.channels[1].sampleindex, 7);
    assert.equal(r.channels[1].components, 3);
    assert.equal(r.channels[1].header.units, "g");
    assert(r.channels[0].values instanceof Float64Array);
    assert(Object.is(r.channels[0].values[0], -0));
    assert.equal(r.channels[0].timing.samplePeriodUs, 1000.025);
    assert.equal(r.channels[0].timing.timestamp0_pc_us, 123456789);
    assert(!("timeMs" in r.channels[0]));
    const copied = c.metadata();
    copied.data.headers[0].id = "tampered";
    assert.equal((await c.read()).channels[0].header.id, "sensor-0");
  } finally {
    await c.close();
  }
  assert(!calls.some((x) => x.path.includes("disable")));
});
test("global controls require explicit opt in;setup enable is explicit and close never disables", async () => {
  const { fetcher, calls } = mockFetch(),
    c = await openNoraxon(options(fetcher, { channelControl: "enable-all" }));
  assert.deepEqual(
    calls.map((c) => c.path),
    ["/headers", "/enable/all"],
  );
  await c.close();
  assert.equal(calls.length, 2);
  const native = createNoraxonClient({
    url: "http://localhost:9220",
    allowControl: true,
    fetch: fetcher,
  });
  await native.disableAll();
  assert.equal(calls.at(-1).path, "/disable/all");
  await native.close();
});
test("common generated getters share one cursor,retain all original channels and expose only mapped handles", async () => {
  const { fetcher, calls } = mockFetch(),
    mapping = {
      emg: [{ index: 0, id: "sensor-0", type: "real.emg" }],
      accelerometer: [{ index: 1, id: "sensor-1", type: "vector3.accel" }],
    },
    opts = options(fetcher),
    definition = noraxonDevice(mapping, opts);
  mapping.emg[0].id = "changed";
  opts.url = "http://untrusted.invalid";
  const b = createHealthApi({ b: definition }).device("b");
  await b.start({
    url: "http://untrusted.invalid",
    channelControl: "enable-all",
  });
  try {
    assert.equal(calls.length, 1);
    const r = await b.getEmg();
    assert.equal(r.status, "ok");
    assert.equal(r.data.emg.channels.length, 1);
    assert.equal(r.raw.channels.length, 2);
    assert.strictEqual(r.data.emg.channels[0], r.raw.channels[0]);
    assert.equal(definition.getEeg, undefined);
    assert.equal(b.api.connection().source.targetUserId, "fixture-owner");
    const a = await b.getAccelerometer();
    assert.equal(a.status, "ok");
    assert.equal(a.data.accelerometer.channels[0].components, 3);
  } finally {
    await b.disconnect();
  }
  assert(!calls.some((c) => c.path.includes("enable")));
});
test("per-channel high-water diagnostics keep gaps/backward data visible;duplicates never rewind expectation", async () => {
  const indices = [0, 5, 1, 7],
    { fetcher } = mockFetch({
      "/samples": () =>
        new Response(
          JSON.stringify({
            channels: [
              { index: 0, sampleindex: indices.shift(), samples: [1, 2] },
            ],
          }),
        ),
    }),
    c = await openNoraxon(options(fetcher));
  try {
    const got = [];
    for (let i = 0; i < 4; i++)
      got.push((await c.read()).channels[0].continuity);
    assert.deepEqual(got, [
      { kind: "first" },
      { kind: "gap", expectedIndex: 2, delta: 3 },
      { kind: "backward", expectedIndex: 7, delta: -6 },
      { kind: "contiguous", expectedIndex: 7, delta: 0 },
    ]);
  } finally {
    await c.close();
  }
});
test("unknown channel types remain opaque;untimed channels remain clockless;empty is idle", async () => {
  let i = 0;
  const { fetcher } = mockFetch({
      "/headers": headers({
        headers: [
          header(0, {
            type: "opaque.vendor",
            timestamp0_pc_us: null,
            ppm: null,
            samplerate: 0,
          }),
        ],
      }),
      "/samples": () =>
        new Response(
          JSON.stringify(
            i++
              ? { channels: [] }
              : {
                  channels: [
                    { index: 0, sampleindex: 4, samples: [1, 2, 3, 4] },
                  ],
                },
          ),
        ),
    }),
    c = await openNoraxon(options(fetcher));
  try {
    const r = await c.read();
    assert.equal(r.channels[0].components, null);
    assert.equal(r.channels[0].sampleCount, null);
    assert.equal(r.channels[0].timing, null);
    assert.equal(r.channels[0].continuity.kind, "unknown");
    assert.equal(await c.read(), null);
    assert(!c.closed);
  } finally {
    await c.close();
  }
});
test("timing refresh is demand driven and raw model jumps increment revision without continuity rewriting", async () => {
  let n = 0;
  const { fetcher, calls } = mockFetch({
      "/headers": () =>
        new Response(
          JSON.stringify(
            headers({
              headers: [header(0, { timestamp0_pc_us: 100 + n++ * 1000 })],
            }),
          ),
        ),
      "/samples": { channels: [{ index: 0, sampleindex: 0, samples: [1] }] },
    }),
    c = await openNoraxon(options(fetcher, { refreshHeadersMs: 20 }));
  try {
    await new Promise((r) => setTimeout(r, 35));
    assert.equal(calls.length, 1);
    const r = await c.read();
    assert.equal(r.channels[0].timing.revision, 1);
    assert.equal(r.channels[0].timing.timestamp0_pc_us, 1100);
  } finally {
    await c.close();
  }
});
test("descriptor replacement and malformed vector fail closed without silently truncating", async () => {
  for (const mode of ["schema", "vector", "unknown-index"]) {
    let n = 0;
    const { fetcher } = mockFetch({
        "/headers": () =>
          new Response(
            JSON.stringify(
              headers({
                headers: [
                  header(0, {
                    id: n++ && mode === "schema" ? "other" : "sensor-0",
                    type: mode === "vector" ? "vector3.accel" : "real.emg",
                  }),
                ],
              }),
            ),
          ),
        "/samples": {
          channels: [
            {
              index: mode === "unknown-index" ? 9 : 0,
              sampleindex: 0,
              samples: [1, 2],
            },
          ],
        },
      }),
      c = await openNoraxon(options(fetcher, { refreshHeadersMs: 1 }));
    await new Promise((r) => setTimeout(r, 3));
    await assert.rejects(
      c.read(),
      code(mode === "vector" ? "format" : "descriptor"),
    );
    assert(c.closed);
    await c.close();
  }
});
test("mapping schema pins validate before data;invalid metrics and duplicate mappings never dispatch", async () => {
  const { fetcher, calls } = mockFetch(),
    b = createHealthApi({
      b: noraxonDevice(
        { emg: [{ index: 0, id: "wrong", type: "real.emg" }] },
        options(fetcher),
      ),
    }).device("b");
  await assert.rejects(b.start({}));
  assert.equal(calls.length, 1);
  for (const mapping of [
    {},
    { motion: [{ index: 0, id: "a", type: "real.emg" }] },
    { emg: [{ index: 0, id: "a", type: "opaque" }] },
    {
      emg: [
        { index: 0, id: "a", type: "real.emg" },
        { index: 0, id: "a", type: "real.emg" },
      ],
    },
  ])
    assert.throws(
      () => noraxonDevice(mapping, options(fetcher)),
      code("input"),
    );
});
test("native busy has no request queue and pre-abort dispatches nothing", async () => {
  let release;
  const { fetcher, calls } = mockFetch({
      "/headers": () =>
        new Promise(
          (r) => (release = () => r(new Response(JSON.stringify(headers())))),
        ),
    }),
    c = createNoraxonClient({ url: "http://localhost:9220", fetch: fetcher });
  const p = c.getHeaders();
  await assert.rejects(c.getSamples(), code("busy"));
  assert.equal(calls.length, 1);
  release();
  await p;
  const a = new AbortController();
  a.abort();
  await assert.rejects(c.getSamples({ signal: a.signal }), code("aborted"));
  assert.equal(calls.length, 1);
  await c.close();
});
test("deadline/abort return promptly even for uncooperative fetch;close reports forced and late responses stay closed", async () => {
  for (const mode of ["deadline", "abort"]) {
    let release;
    const c = createNoraxonClient({
        url: "http://localhost:9220",
        fetch: () => new Promise((r) => (release = r)),
        timeoutMs: 20,
        closeTimeoutMs: 5,
      }),
      a = new AbortController(),
      p = c.getHeaders({ signal: a.signal });
    if (mode === "abort") a.abort();
    await assert.rejects(p, code(mode === "abort" ? "aborted" : "deadline"));
    assert(c.closed);
    assert.deepEqual(await c.close(), { forced: true });
    release(new Response(JSON.stringify(headers())));
    await new Promise((r) => setTimeout(r, 5));
    assert.equal(c.stats().responses, 0);
  }
});
test("strict response gates sanitize private bodies and reject bad UTF8/JSON/nonfinite/oversize/deep data", async () => {
  const cases = [
    ["http", () => new Response("private subject token", { status: 503 })],
    ["format", () => new Response(new Uint8Array([0xff]))],
    ["fault", () => new Response('{"error":"private subject token"}')],
    [
      "format",
      () =>
        new Response(
          '{"channels":[{"index":0,"sampleindex":0,"samples":[1e400]}]}',
        ),
    ],
    ["capacity", () => new Response(" ".repeat(129))],
    [
      "capacity",
      () => new Response(JSON.stringify({ channels: [], x: [[[[[[[1]]]]]]] })),
    ],
  ];
  for (const [expected, fetch] of cases) {
    const c = createNoraxonClient({
      url: "http://localhost:9220",
      fetch,
      maxBytes: 128,
      maxDepth: 4,
    });
    await assert.rejects(c.getSamples(), code(expected));
    assert(c.closed);
    await c.close();
  }
});
test("protocol versions,unsafe counters,coercion and missing metadata are rejected explicitly", () => {
  for (const ver of [0, 2, "1.5", true, null])
    assert.throws(
      () => noraxonHeaders({ ...headers(), ver }),
      code("unsupported"),
    );
  for (const change of [
    { index: 1.2 },
    { samplerate: "1000" },
    { timestamp0_pc_us: 9007199254740992 },
    { ppm: -1000000 },
    { units: null },
  ])
    assert.throws(
      () => noraxonHeaders(headers({ headers: [header(0, change)] })),
      code("format"),
    );
  for (const b of [
    { index: 0, samples: [1] },
    { index: 0, sampleindex: 9007199254740992, samples: [1] },
    { index: 0, sampleindex: 0, samples: ["1"] },
  ])
    assert.throws(() => noraxonSamples({ channels: [b] }), code("format"));
  assert.throws(() => parseNoraxonJson("[]"), code("format"));
  assert.throws(() => parseNoraxonJson('{"x":[1,2]}', 2), code("capacity"));
});
test("endpoint options reject retargeting paths,credentials,non-HTTP and invalid limits without fetching", () => {
  for (const url of [
    "ftp://localhost/",
    "http://localhost/headers",
    "http://a:b@localhost/",
    "http://localhost/?token=x",
    "http://localhost/#x",
  ])
    assert.throws(() => createNoraxonClient({ url }), code("input"));
  for (const extra of [
    { maxBytes: 0 },
    { timeoutMs: NaN },
    { allowControl: "yes" },
  ])
    assert.throws(
      () => createNoraxonClient({ url: "http://localhost:9220", ...extra }),
      code("input"),
    );
});
test("post-dispatch global control failure has unknown outcome and is never retried", async () => {
  let calls = 0;
  const c = createNoraxonClient({
    url: "http://localhost:9220",
    allowControl: true,
    fetch: async () => {
      calls++;
      throw Error("private transport text");
    },
  });
  await assert.rejects(c.enableAll(), (e) => {
    code("transport")(e);
    assert.equal(e.outcome, "unknown");
    return true;
  });
  assert.equal(calls, 1);
  assert(c.closed);
  await c.close();
});
test("streamed body budgets and cancellation cover reads after HTTP headers arrive", async () => {
  for (const mode of ["capacity", "deadline"]) {
    let cancelled = false;
    const c = createNoraxonClient({
      url: "http://localhost:9220",
      maxBytes: 128,
      timeoutMs: 20,
      fetch: async () =>
        new Response(
          new ReadableStream({
            start(controller) {
              controller.enqueue(
                new TextEncoder().encode(
                  mode === "capacity" ? " ".repeat(129) : "{",
                ),
              );
            },
            cancel() {
              cancelled = true;
            },
          }),
        ),
    });
    await assert.rejects(c.getSamples(), code(mode));
    await c.close();
    assert(cancelled);
  }
});
test("close interrupts caller pacing without another HTTP request;empty blocks do not require fabricated indices", async () => {
  const { fetcher, calls } = mockFetch({
      "/samples": { channels: [{ index: 0, samples: [] }] },
    }),
    c = await openNoraxon(options(fetcher, { sampleIntervalMs: 1000 }));
  assert.equal(await c.read(), null);
  const p = c.read();
  await c.close();
  await assert.rejects(p, code("closed"));
  assert.equal(calls.length, 2);
});
test("native tools and aggregate reads share a lease across pacing;native close tears down that same source", async () => {
  const { fetcher, calls } = mockFetch(),
    c = await openNoraxon(options(fetcher, { sampleIntervalMs: 1000 }));
  await c.read();
  const reading = c.read(),
    rejected = assert.rejects(reading, code("closed"));
  await assert.rejects(c.client.getHeaders(), code("busy"));
  assert.equal(calls.length, 2);
  assert(!c.closed);
  await c.client.close();
  await rejected;
  assert(c.closed);
  let release;
  const mock = mockFetch({
    "/samples": () =>
      new Promise((resolve) => {
        release = () => resolve(new Response(JSON.stringify(samples())));
      }),
  });
  const next = await openNoraxon(options(mock.fetcher));
  const native = next.client.getSamples();
  await assert.rejects(next.read(), code("busy"));
  assert(!next.closed);
  release();
  await native;
  await next.close();
});
