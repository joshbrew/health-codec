import test from "node:test";
import assert from "node:assert/strict";
import {
  connectOpenLifu,
  encodeOpenLifuQuery,
  decodeOpenLifuPacket,
  OpenLifuQueryError,
  openLifuReadQueries,
  openLifuDevice,
  openLifuSerialConfig,
} from "../dist/local/openlifu.js";
import { createHealthApi } from "../dist/api/index.js";
import { openSerialBytePort } from "../dist/local/serial-port.js";
import { openMoticonEndpoint } from "../dist/local/moticon-endpoint.js";
import {
  packet,
  portFixture,
  source,
  float,
} from "./openlifu-session-fixture.mjs";
const options = (port, extra = {}) => ({
  component: "console",
  source,
  openPort: () => port,
  ...extra,
});
test("all read query pairs encode only empty-payload pinned requests with strict selector fields", () => {
  let count = 0;
  for (const component of ["console", "transmitter"])
    for (const [name, d] of Object.entries(openLifuReadQueries[component])) {
      for (const id of [1, 32768, 65534]) {
        const args =
          d.args === "index"
            ? [{ index: 255 }]
            : d.args === "module"
              ? [{ module: 253 }]
              : d.args === "fan"
                ? [{ fan: 1 }]
                : [];
        const b = encodeOpenLifuQuery(component, name, id, ...args),
          p = decodeOpenLifuPacket(b);
        assert.equal(b.length, 12);
        assert.equal(p.dataLength, 0);
        assert.equal(p.id, id);
        assert.equal(p.command, d.command);
        assert.equal(p.packetType, d.packetType);
        assert.equal(
          p.address,
          d.args === "module" ? 253 : d.args === "fan" ? 1 : 0,
        );
        assert.equal(p.reserved, d.args === "index" ? 255 : 0);
        count++;
      }
    }
  assert.equal(count, 69);
  for (const [c, n, id, ...args] of [
    ["console", "trigger", 1],
    ["console", "preset", 1],
    ["console", "fanSpeed", 1, { fan: 2 }],
    ["console", "version", 0],
    ["console", "version", 65535],
    ["console", "voltage", 1, {}],
    ["console", "version", 1, { module: null }],
    ["console", "version", 1, { module: 256 }],
    ["console", "version", 1, { reset: true }],
    [
      "console",
      "version",
      1,
      {
        get module() {
          throw Error("getter executed");
        },
      },
    ],
  ])
    assert.throws(() => encodeOpenLifuQuery(c, n, id, ...args), {
      code: "input",
    });
});
test("setup does not read/write;fragmented response and original concrete native port remain available", async () => {
  const p = portFixture((b, push) => {
    const r = packet(b[1] * 256 + b[2], b[4], float(1.0000001192092896));
    push(r.subarray(0, 7), 10);
    push(r.subarray(7), 20);
  });
  const c = await connectOpenLifu(options(p));
  assert.equal(p.reads, 0);
  assert.equal(p.writes.length, 0);
  assert.equal(c.api.port().nativeTool(), 17);
  const r = await c.query("voltage");
  assert.equal(r.observation.value, 1.0000001192092896);
  assert.equal(r.receivedTimeMs, 20);
  assert.equal(r.request.packetType, 0xeb);
  assert.equal(r.request.command, 0x32);
  assert.equal(r.receivedPacketIndex, 0);
  const close = await c.close();
  assert.equal(close.forced, false);
  assert.equal(close.nativeAcquisitionStopped, false);
  assert.equal(c.stats().capacityBytes, 0);
  assert.deepEqual(c.api.lastCloseResult, close);
  assert.equal(p.closes, 1);
});
test("ID wrap follows SDK1..65534;no automatic retry,fallback or all-module sweep", async () => {
  const p = portFixture((b, push) =>
      push(packet(b[1] * 256 + b[2], b[4], Uint8Array.of(1, 2, 3))),
    ),
    c = await connectOpenLifu(options(p, { initialPacketId: 65534 }));
  await c.query("version", { module: 8 });
  await c.query("version");
  assert.deepEqual(
    p.writes.map((b) => [b[1] * 256 + b[2], b[5]]),
    [
      [65534, 8],
      [1, 0],
    ],
  );
  assert.equal(c.stats().queries, 2);
  await c.close();
});
test("ACK and unrelated/unsolicited packets are awaited callbacks,never silently used as query data", async () => {
  const seen = [],
    p = portFixture((b, push) => {
      const id = b[1] * 256 + b[2];
      push(
        new Uint8Array([
          ...packet(0, 9, Uint8Array.of(7), 0xe4),
          ...packet(id, b[4], new Uint8Array(), 0xe0),
          ...packet(id, b[4], float(3.5)),
        ]),
      );
    });
  const c = await connectOpenLifu(
    options(p, {
      onPacket: async (r, ctx) => {
        await Promise.resolve();
        seen.push([r.receivedPacketIndex, ctx.disposition, r.observation.kind]);
      },
    }),
  );
  assert.equal((await c.query("voltage")).observation.value, 3.5);
  assert.deepEqual(seen, [
    [0, "unmatched", "opaque"],
    [1, "unmatched", "acknowledgment"],
    [2, "response", "voltage"],
  ]);
  assert.equal(c.stats().unmatchedPackets, 2);
  assert.equal(p.reads, 1);
  await c.close();
});
test("consumer pauses cause no prefetch;passive read preserves unconsumed successor and receipt", async () => {
  const p = portFixture();
  p.push(
    new Uint8Array([
      ...packet(0, 0x32, float(2)),
      ...packet(0, 0x32, float(4)),
    ]),
    99,
  );
  const c = await connectOpenLifu(options(p));
  const a = await c.read();
  assert.equal(a.observation.value, 2);
  assert.equal(p.reads, 1);
  assert.equal(c.stats().packets, 1);
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(c.stats().packets, 1);
  assert.equal(p.writes.length, 0);
  const b = await c.read();
  assert.equal(b.observation.value, 4);
  assert.equal(b.receivedTimeMs, 99);
  assert.equal(p.reads, 1);
  await c.close();
});
test("concurrent/reentrant read/query rejects busy without duplicate writes or closing the owner", async () => {
  let release;
  const blocked = new Promise((r) => (release = r)),
    p = portFixture((b, push) =>
      push(packet(b[1] * 256 + b[2], b[4], float(5))),
    );
  let c;
  c = await connectOpenLifu(
    options(p, {
      onPacket: async () => {
        await assert.rejects(c.read(), { code: "busy" });
        await blocked;
      },
    }),
  );
  const first = c.query("voltage");
  await new Promise((r) => setTimeout(r, 0));
  await assert.rejects(c.query("version"), { code: "busy" });
  assert.equal(p.writes.length, 1);
  release();
  await first;
  assert.equal(c.closed, false);
  await c.close();
});
test("query rejects wrong-command ID matches with exact request/response and closes cleanly", async () => {
  const p = portFixture((b, push) =>
      push(packet(b[1] * 256 + b[2], 0x37, float(8))),
    ),
    c = await connectOpenLifu(options(p));
  await assert.rejects(
    c.query("voltage"),
    (e) =>
      e instanceof OpenLifuQueryError &&
      e.code === "correlation" &&
      e.request.command === 0x32 &&
      e.response.observation.packet.command === 0x37,
  );
  assert.equal(c.closed, true);
  assert.equal((await c.close()).forced, false);
  assert.equal(c.stats().capacityBytes, 0);
});
test("native ERROR and NAK remain inspectable and do not automatically retry or poison a valid native session", async () => {
  let n = 0;
  const p = portFixture((b, push) => {
      n++;
      push(
        packet(
          b[1] * 256 + b[2],
          b[4],
          n < 3 ? new Uint8Array() : float(9),
          n === 1 ? 0xef : n === 2 ? 0xe1 : 0xe3,
          0,
          0xf8,
        ),
      );
    }),
    c = await connectOpenLifu(options(p));
  for (let i = 0; i < 2; i++)
    await assert.rejects(
      c.query("voltage"),
      (e) =>
        e instanceof OpenLifuQueryError &&
        e.code === "device" &&
        e.response.observation.packet.reserved === 0xf8,
    );
  assert.equal(c.closed, false);
  assert.equal((await c.query("voltage")).observation.value, 9);
  assert.equal(p.writes.length, 3);
  await c.close();
});
test("known malformed query payload fails closed with original bytes", async () => {
  const p = portFixture((b, push) =>
      push(packet(b[1] * 256 + b[2], b[4], Uint8Array.of(4))),
    ),
    c = await connectOpenLifu(options(p));
  await assert.rejects(
    c.query("voltage"),
    (e) =>
      e.code === "response" &&
      e.response.observation.kind === "malformed" &&
      e.raw[9] === 4,
  );
  assert.equal(c.closed, true);
  assert.equal((await c.close()).forced, false);
});
test("CRC,chunk capacity and unmatched packet flood faults close without blind resync/retry", async () => {
  for (const fault of ["crc", "capacity", "unmatched"]) {
    const p = portFixture((b, push) => {
      const r = packet(fault === "unmatched" ? 0 : 1, b[4], float(1));
      if (fault === "crc") r[9] ^= 1;
      push(r);
    });
    const c = await connectOpenLifu(
      options(p, {
        maxChunkBytes: fault === "capacity" ? 1 : 65536,
        maxUnmatchedPackets: 0,
      }),
    );
    await assert.rejects(c.query("voltage"), {
      code: fault === "crc" ? "crc" : "capacity",
    });
    assert.equal((await c.close()).forced, false);
    assert.equal(c.stats().capacityBytes, 0);
    assert.equal(p.writes.length, 1);
  }
});
test("whole-query deadline includes a stalled observer and cleanly releases native I/O", async () => {
  const p = portFixture((b, push) => push(packet(1, b[4], float(1)))),
    c = await connectOpenLifu(
      options(p, {
        timeoutMs: 20,
        closeTimeoutMs: 100,
        onPacket: () => new Promise(() => {}),
      }),
    );
  await assert.rejects(c.query("voltage"), { code: "deadline" });
  assert.equal((await c.close()).forced, false);
  assert.equal(c.stats().capacityBytes, 0);
  assert.equal(p.closes, 1);
});
test("abort interrupts a pending read;invalid options and pre-abort never acquire a port", async () => {
  let opens = 0;
  const p = portFixture(),
    abort = new AbortController(),
    c = await connectOpenLifu(options(p, { signal: abort.signal }));
  const read = c.read();
  abort.abort();
  await assert.rejects(read, { code: "aborted" });
  assert.equal((await c.close()).forced, false);
  for (const extra of [
    { signal: abort.signal },
    { timeoutMs: 0 },
    { maxPayloadBytes: null },
    { initialPacketId: 0 },
    { maxUnmatchedPackets: -1 },
    { onPacket: 1 },
    { startTransmit: true },
    { source: { ...source, unexpected: true } },
    {
      get timeoutMs() {
        throw Error("accessor executed");
      },
    },
  ]) {
    // Preserve descriptors so this verifies that accessors are rejected rather than evaluated.
    const input = Object.defineProperties(
      options(p, {
        openPort: () => {
          opens++;
          return p;
        },
      }),
      Object.getOwnPropertyDescriptors(extra),
    );
    await assert.rejects(connectOpenLifu(input));
  }
  assert.equal(opens, 0);
});
test("ownership rejects a second session;late/unsettled native cleanup remains forced and quarantined", async () => {
  const p = portFixture(),
    a = await connectOpenLifu(options(p));
  await assert.rejects(connectOpenLifu(options(p)), { code: "ownership" });
  assert.equal(p.closes, 0);
  await assert.rejects(
    openMoticonEndpoint({
      profile: "opengo-guide-3.4-u16be",
      source,
      openPort: () => p,
    }),
    { code: "ownership" },
  );
  assert.equal(p.closes, 0);
  await a.close();
  const q = portFixture();
  q.close = () => new Promise(() => {});
  const c = await connectOpenLifu(options(q, { closeTimeoutMs: 5 }));
  assert.equal((await c.close()).forced, true);
  await assert.rejects(connectOpenLifu(options(q)), { code: "ownership" });
});
test("whole-query timeout includes pending writes and reports unconfirmed I/O honestly", async () => {
  const p = portFixture();
  p.write = () => new Promise(() => {});
  const c = await connectOpenLifu(
    options(p, { timeoutMs: 10, closeTimeoutMs: 5 }),
  );
  await assert.rejects(c.query("voltage"), { code: "deadline" });
  assert.equal((await c.close()).forced, true);
  assert.equal(c.stats().capacityBytes, 0);
});
test("close accounts for unread coalesced bytes and partial framing before releasing scratch", async () => {
  const p = portFixture();
  p.push(new Uint8Array([...packet(0, 0x32, float(1)), 0xaa, 0, 1]));
  const c = await connectOpenLifu(options(p));
  await c.read();
  const report = await c.close();
  assert.equal(report.partialBytes, 3);
  assert.equal(c.stats().capacityBytes, 0);
});
test("common getters keep concrete native observations and expose only selected routes;remote setup cannot retarget", async () => {
  const p = portFixture((b, push) =>
    push(
      packet(
        b[1] * 256 + b[2],
        b[4],
        b[4] === 2 ? Uint8Array.of(1, 2, 3) : float(31.125),
      ),
    ),
  );
  const definition = openLifuDevice(options(p), {
      temperature: "primary",
      profile: "version",
    }),
    api = createHealthApi({ probe: definition }),
    d = api.device("probe");
  const started = await d.start({});
  assert.equal(started, d);
  assert.equal(p.writes.length, 0);
  const r = await d.getTemperature();
  assert.equal(r.status, "ok");
  assert.equal(r.data.temperature.value, 31.125);
  assert.equal(r.raw.observation.packet.command, 0x37);
  assert.equal(d.api.connection().api.port().nativeTool(), 17);
  const profile = await d.getProfile();
  assert.equal(profile.status, "ok");
  assert.deepEqual(profile.data.profile.triplet, [1, 2, 3]);
  assert.equal(definition.getPpg, undefined);
  await d.disconnect();
  assert.equal(p.closes, 1);
  const q = portFixture();
  const bad = createHealthApi({
    probe: openLifuDevice(options(q), { temperature: "primary" }),
  }).device("probe");
  await assert.rejects(bad.start({ openPort: () => q }));
  assert.equal(q.reads, 0);
  assert.equal(q.closes, 0);
  assert.throws(() => openLifuDevice(options(q), { temperature: "core" }), {
    code: "input",
  });
  assert.throws(() => openLifuDevice(options(q), {}), { code: "input" });
});
test("standard Web Serial byte adapter configures921600/8N1 and closes native streams through the same session", async () => {
  let settings,
    closed = false;
  const native = {
    readable: null,
    writable: null,
    async open(o) {
      settings = o;
      let controller;
      this.readable = new ReadableStream({
        start(c) {
          controller = c;
        },
      });
      this.writable = new WritableStream({
        write(b) {
          controller.enqueue(packet(b[1] * 256 + b[2], b[4], float(22)));
        },
      });
    },
    async close() {
      closed = true;
      this.readable = this.writable = null;
    },
  };
  const c = await connectOpenLifu(
    options(null, {
      openPort: (signal) =>
        openSerialBytePort(native, {
          baudRate: openLifuSerialConfig.baudRate,
          signal,
        }),
    }),
  );
  assert.equal((await c.query("voltage")).observation.value, 22);
  assert.deepEqual(settings, {
    baudRate: 921600,
    dataBits: 8,
    stopBits: 1,
    parity: "none",
    flowControl: "none",
  });
  assert.equal((await c.close()).forced, false);
  assert.equal(closed, true);
});
test("all23 component/query combinations return their declared response kind through native request correlation", async () => {
  for (const component of ["transmitter", "console"]) {
    const p = portFixture((b, push) => {
      const d = Object.values(openLifuReadQueries[component]).find(
        (q) => q.command === b[4],
      );
      const payload =
        d.kind === "temperature" || d.kind === "voltage"
          ? float(1)
          : d.kind === "version"
            ? Uint8Array.of(1, 2, 3)
            : d.kind === "hardware-id"
              ? new Uint8Array(12)
              : d.kind === "trigger"
                ? new TextEncoder().encode("{}")
                : d.kind === "transmitter-preset"
                  ? new Uint8Array(17)
                  : d.kind === "preset-capacity"
                    ? new Uint8Array(6)
                    : d.kind === "voltage-monitor"
                      ? new Uint8Array(80)
                      : ["console-preset", "rail-state", "led-state"].includes(
                            d.kind,
                          )
                        ? new Uint8Array()
                        : Uint8Array.of(1);
      push(packet(b[1] * 256 + b[2], b[4], payload, 0xe3, b[5], b[6]));
    });
    const c = await connectOpenLifu(options(p, { component }));
    for (const [name, d] of Object.entries(openLifuReadQueries[component])) {
      const r = await c.query(
        name,
        ...(d.args === "index" ? [{ index: 2 }] : []),
      );
      assert.equal(r.observation.kind, d.kind);
    }
    assert.equal(
      p.writes.length,
      Object.keys(openLifuReadQueries[component]).length,
    );
    await c.close();
  }
});
test("observer failure closes the owned port;late callback completion after deadline cannot resume I/O", async () => {
  const p = portFixture((b, push) => push(packet(1, b[4], float(1)))),
    failure = Error("observer"),
    c = await connectOpenLifu(
      options(p, {
        onPacket: () => {
          throw failure;
        },
      }),
    );
  await assert.rejects(
    c.query("voltage"),
    (e) => e.code === "observer" && e.cause === failure,
  );
  assert.equal((await c.close()).forced, false);
  let release;
  const q = portFixture((b, push) =>
      push(packet(0, 9, new Uint8Array(), 0xe4)),
    ),
    d = await connectOpenLifu(
      options(q, {
        timeoutMs: 10,
        onPacket: () => new Promise((r) => (release = r)),
      }),
    );
  await assert.rejects(d.query("voltage"), { code: "deadline" });
  release();
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(q.reads, 1);
  assert.equal(q.closes, 1);
  assert.equal((await d.close()).forced, false);
});
test("setup timeout closes a late-acquired port and releases decoder scratch without sending a request", async () => {
  let deliver;
  const p = portFixture();
  const connection = connectOpenLifu(
    options(p, {
      timeoutMs: 10,
      closeTimeoutMs: 5,
      openPort: () => new Promise((r) => (deliver = r)),
    }),
  );
  await assert.rejects(connection, { code: "deadline" });
  deliver(p);
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(p.closes, 1);
  assert.equal(p.writes.length, 0);
});
