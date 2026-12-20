import test from "node:test";
import assert from "node:assert/strict";
import {
  createMoticonEndpointDecoder as decoder,
  openMoticonEndpoint,
  moticonEndpointDevice,
  MoticonEndpointError as E,
} from "../dist/local/moticon-endpoint.js";
import { createHealthApi } from "../dist/api/index.js";
import { openNeuroelectricsTcp } from "../dist/local/neuroelectrics-tcp.js";
import {
  frame,
  join,
  port,
  profile,
  source,
} from "./fixtures/moticon-endpoint.mjs";
const code = (c) => (e) => e instanceof E && e.code === c;
const open = (p, o = {}) =>
  openMoticonEndpoint({ profile, source, openPort: () => p, ...o });
test("u16BE framing preserves empty,metadata/control and arbitrary protobuf payloads in order", () => {
  const payloads = [[], [8, 1], [255, 0, 128, 127]],
    bytes = join(...payloads.map((p) => frame(p))),
    d = decoder({ profile }),
    out = [];
  assert.equal(
    d.feed(bytes, (p) => out.push(p)),
    bytes.length,
  );
  assert.equal(out.length, 3);
  out.forEach((p, i) => {
    assert.deepEqual([...p.payload], payloads[i]);
    assert.equal(p.payload.buffer, p.raw.buffer);
    assert.equal(p.payload.byteOffset, p.raw.byteOffset + 2);
    assert.deepEqual(p.raw, frame(payloads[i]));
  });
  assert.equal(d.stats().messages, 3);
  assert.equal(d.stats().pendingBytes, 0);
  d.finish();
  assert.equal(d.stats().workspaceBytes, 0);
});
test("all prefix/body fragmentation boundaries and coalesced messages have identical output", () => {
  const bytes = join(frame([1, 2, 3, 4]), frame([]), frame([9, 8]));
  for (let split = 0; split <= bytes.length; split++) {
    const d = decoder({ profile }),
      out = [];
    d.feed(bytes.subarray(0, split), (p) => out.push([...p.raw]));
    d.feed(bytes.subarray(split), (p) => out.push([...p.raw]));
    d.finish();
    assert.deepEqual(out, [
      [...frame([1, 2, 3, 4])],
      [...frame([])],
      [...frame([9, 8])],
    ]);
  }
  const d = decoder({ profile }),
    out = [];
  for (const b of bytes) d.feed(Uint8Array.of(b), (p) => out.push(p));
  assert.equal(out.length, 3);
  assert.equal(d.stats().consumedBytes, bytes.length);
  d.close();
});
test("false emit returns exact consumed prefix and retains no unconsumed suffix/history", () => {
  const bytes = join(frame([1, 2]), frame([3, 4])),
    d = decoder({ profile }),
    out = [];
  const n = d.feed(bytes, (p) => {
    out.push(p);
    return false;
  });
  assert.equal(n, 4);
  assert.equal(d.stats().pendingBytes, 0);
  assert.equal(d.stats().messages, 1);
  assert.equal(
    d.feed(bytes.subarray(n), (p) => out.push(p)),
    4,
  );
  assert.deepEqual([...out[1].payload], [3, 4]);
  d.close();
});
test("maximum and zero-only message budgets are bounded before body allocation", () => {
  const bytes = frame(new Uint8Array(65535)),
    d = decoder({ profile });
  let size;
  d.feed(bytes, (p) => (size = p.length));
  assert.equal(size, 65535);
  assert.equal(d.stats().workspaceBytes, 65537);
  d.close();
  const tiny = decoder({ profile, maxMessageBytes: 0 });
  tiny.feed(frame([]), () => {});
  assert.throws(
    () => tiny.feed(Uint8Array.of(0, 1), () => {}),
    code("capacity"),
  );
  assert.equal(tiny.stats().closed, true);
  assert.equal(tiny.stats().workspaceBytes, 0);
});
test("invalid options/accessors/shared or oversized backing fail without hidden work", () => {
  let touched = false;
  for (const o of [
    null,
    {},
    { profile: "auto" },
    { profile, maxMessageBytes: -1 },
    { profile, maxMessageBytes: 65536 },
    { profile, maxMessageBytes: 1.5 },
    { profile, write: true },
    Object.defineProperty({ profile }, "maxMessageBytes", {
      enumerable: true,
      get() {
        touched = true;
        return 1;
      },
    }),
  ])
    assert.throws(() => decoder(o), code("input"));
  assert.equal(touched, false);
  const d = decoder({ profile });
  for (const b of [
    new Uint8Array(new SharedArrayBuffer(2)),
    new Uint8Array(new ArrayBuffer(1048577), 0, 2),
  ])
    assert.throws(() => d.feed(b, () => {}), code("input"));
  assert.equal(d.stats().messages, 0);
  d.close();
});
test("finite capture finish rejects every incomplete prefix/body without resynchronization", () => {
  const b = frame([1, 2, 3, 4]);
  for (const n of [1, 2, 3, 4, 5]) {
    const d = decoder({ profile });
    d.feed(b.subarray(0, n), () => {});
    assert.throws(() => d.finish(), code("format"));
    assert.equal(d.stats().workspaceBytes, 0);
  }
  const d = decoder({ profile });
  d.finish();
  assert.throws(() => d.feed(b, () => {}), code("closed"));
});
test("frames own exact bytes and reentrant/callback failures cannot corrupt live workspace", () => {
  const d = decoder({ profile }),
    bytes = frame([7, 8]);
  let result;
  d.feed(bytes, (p) => {
    result = p;
    assert.throws(() => d.feed(bytes, () => {}), code("busy"));
  });
  bytes.fill(0);
  assert.deepEqual([...result.payload], [7, 8]);
  assert.throws(
    () =>
      d.feed(frame([1]), () => {
        throw Error("application callback");
      }),
    /application callback/,
  );
  assert.equal(d.stats().closed, true);
});
test("owned session retains coalesced frames on demand and uses completion-chunk receipt time", async () => {
  const p = port([Uint8Array.of(0), join(Uint8Array.of(2, 8, 1), frame([]))]),
    c = await open(p);
  try {
    assert.equal(c.metadata().payload, "opaque-protobuf");
    assert.equal(p.reads, 0);
    const a = await c.read(),
      b = await c.read();
    assert.deepEqual([...a.frame.payload], [8, 1]);
    assert.equal(a.receivedTimeMs, 101);
    assert.equal(b.receivedTimeMs, 101);
    assert.equal(b.receivedPacketIndex, 1);
    assert.equal(b.frame.length, 0);
    assert.equal(p.reads, 2);
  } finally {
    const r = await c.close();
    assert.equal(r.portClosed, true);
    assert.equal(r.nativeAcquisitionStopped, false);
    assert.equal(r.forced, false);
  }
  assert.equal(c.stats().workspaceBytes, 0);
});
test("canonical port lease rejects duplicate acquisition without closing its first owner", async () => {
  const p = port([frame([1])]),
    c = await open(p);
  await assert.rejects(open(p), code("ownership"));
  assert.equal(p.closed, false);
  assert.equal((await c.read()).frame.length, 1);
  await c.close();
});
test("endpoint and NIC adapters share one cross-integration byte-port lease", async () => {
  const p = port([frame([7])]),
    c = await open(p);
  await assert.rejects(
    openNeuroelectricsTcp(
      { eeg: [{ label: "Cz" }], markers: false, sampleRateHz: 500 },
      { source, openPort: () => p },
    ),
    (e) => e.code === "ownership",
  );
  assert.equal(p.closed, false);
  assert.deepEqual([...(await c.read()).frame.payload], [7]);
  await c.close();
});
test("overlapping reads reject busy while admitted frame remains intact", async () => {
  const p = port(),
    c = await open(p);
  const first = c.read();
  await assert.rejects(c.read(), code("busy"));
  p.push(frame([3, 4]));
  assert.deepEqual([...(await first).frame.payload], [3, 4]);
  assert.equal(c.closed, false);
  await c.close();
});
test("abort pending/idle sessions closes the owned source and frees decoder workspace", async () => {
  for (const idle of [false, true]) {
    const p = port(),
      a = new AbortController(),
      c = await open(p, { signal: a.signal });
    let rejected;
    if (!idle) rejected = assert.rejects(c.read(), code("aborted"));
    a.abort();
    await rejected;
    await new Promise((r) => setTimeout(r, 0));
    const report = await c.close();
    assert.equal(report.forced, false);
    assert.equal(report.portClosed, true);
    assert.equal(c.stats().workspaceBytes, 0);
    assert.equal(p.closes, 1);
  }
});
test("read/setup deadlines fence late completions and close late acquired ports", async () => {
  const p = port(),
    c = await open(p, { timeoutMs: 10, closeTimeoutMs: 10 });
  await assert.rejects(c.read(), code("deadline"));
  assert.equal((await c.close()).portClosed, true);
  let release;
  const late = port(),
    opening = openMoticonEndpoint({
      profile,
      source,
      timeoutMs: 10,
      closeTimeoutMs: 5,
      openPort: () => new Promise((r) => (release = r)),
    });
  await assert.rejects(opening, code("deadline"));
  release(late);
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(late.closed, true);
});
test("common activity/profile preserves opaque native reading and concrete native extensions", async () => {
  const p = port([join(frame([]), frame([1]))]);
  let reads = 0;
  const d = createHealthApi({
    e: moticonEndpointDevice(
      { activity: true, profile: true },
      {
        connect: async (_input, signal) => {
          const c = await open(p, { signal });
          return {
            ...c,
            get closed() {
              return c.closed;
            },
            read: () => {
              reads++;
              return c.read();
            },
            nativeExtra: () => 7,
          };
        },
      },
    ),
  }).device("e");
  await d.start({});
  try {
    assert.equal((await d.getProfile()).data.profile.schema, "not-provided");
    assert.equal(reads, 0);
    assert.equal(d.api.connection().nativeExtra(), 7);
    const r = await d.getActivity();
    assert.equal(r.data.activity, r.raw);
    assert.equal(r.raw.frame.length, 0);
    for await (const r of d.stream("activity")) {
      assert.equal(r.raw.frame.length, 1);
      break;
    }
    assert.equal(p.closed, false);
  } finally {
    await d.disconnect();
  }
  assert.equal(d.api.lastCloseResult.nativeAcquisitionStopped, false);
});
test("common source/index/frame/payload drift rejects before exposing a native message", async () => {
  for (const mutate of [
    (r) => (r.source = { ...r.source, targetUserId: "other" }),
    (r) => r.receivedPacketIndex++,
    (r) => (r.receivedTimeMs = Infinity),
    (r) => r.frame.length++,
    (r) => (r.frame.raw[0] = 1),
    (r) => (r.frame.payload = r.frame.payload.slice()),
  ]) {
    const p = port([frame([1])]),
      d = createHealthApi({
        e: moticonEndpointDevice(
          { activity: true },
          {
            connect: async () => {
              const c = await open(p);
              return {
                ...c,
                get closed() {
                  return c.closed;
                },
                read: async () => {
                  const r = await c.read(),
                    x = { ...r, frame: { ...r.frame } };
                  mutate(x);
                  return x;
                },
              };
            },
          },
        ),
      }).device("e");
    await d.start({});
    assert.equal((await d.getActivity()).status, "source-error");
    await d.disconnect();
    assert.equal(p.closed, true);
  }
});
test("data-only source/options and unselected sensor routes reject before opening", async () => {
  let reads = 0;
  for (const o of [
    {
      profile,
      source: { ...source, deviceId: "\n" },
      openPort: () => {
        reads++;
      },
    },
    { profile, source, openPort: () => {}, signal: {} },
    { profile, source, openPort: () => {}, write: true },
  ])
    await assert.rejects(openMoticonEndpoint(o), code("input"));
  assert.equal(reads, 0);
  assert.throws(
    () => moticonEndpointDevice({ pressure: true }, { connect: () => {} }),
    code("input"),
  );
});
