import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:net";
import { once } from "node:events";
import fs from "node:fs";
import { createTrignoSession, trignoDevice } from "../src/trigno.mjs";
import { createHealthApi } from "health-codec/api";
import { encodeHealthWire, decodeHealthWire } from "health-codec/rpc/wire";
import {
  replyFor,
  source,
} from "../../health-codec/tests/fixtures/trigno-helper.mjs";
const vectors = JSON.parse(
    fs.readFileSync(
      new URL(
        "../../health-codec/tests/fixtures/trigno-vectors.json",
        import.meta.url,
      ),
    ),
  ),
  wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
test("actual two-port worker/common grouped reads share one START and preserve independent rates/frames without extra metadata copies", async () => {
  const s = await sdk({
      bytes: new Uint8Array(128),
      auxBytes: new Uint8Array(1152),
    }),
    head = createHealthApi({
      head: trignoDevice({ emg: "primary", accelerometer: "aux" }),
    }).device("head");
  try {
    assert.equal((await head.setup(s.options)).status, "ready");
    assert.equal(s.commands.includes("START"), false);
    const r = await head.getData({ emg: undefined, accelerometer: undefined });
    assert.equal(r.status, "complete");
    assert.equal(r.data.emg.port, "primary");
    assert.equal(r.data.accelerometer.port, "aux");
    assert.deepEqual(r.data.emg.samples.shape, [2, 16]);
    assert.deepEqual(r.data.accelerometer.samples.shape, [2, 144]);
    assert.equal(r.data.emg.sampleRateHz, 2000);
    assert.equal(r.data.accelerometer.sampleRateHz, 2 / 0.0135);
    assert.notEqual(r.data.emg.clockId, r.data.accelerometer.clockId);
    assert.strictEqual(r.data.emg.descriptor, r.data.accelerometer.descriptor);
    assert.equal(s.commands.filter((c) => c === "START").length, 1);
    await head.disconnect();
    assert.equal(head.api.lastCloseResult.stop, "acknowledged");
    assert.equal(head.api.lastCloseResult.portReports.length, 3);
    assert.equal(s.commands.filter((c) => c === "STOP").length, 1);
  } finally {
    await head.disconnect();
    await s.close();
  }
});
async function sdk(options = {}) {
  const commands = [],
    sockets = new Set(),
    dataSockets = new Set(),
    auxSockets = new Set();
  const data = createServer((socket) => {
    sockets.add(socket);
    dataSockets.add(socket);
    socket.on("error", () => {});
    socket.on("close", () => {
      sockets.delete(socket);
      dataSockets.delete(socket);
    });
  });
  data.listen(0, "127.0.0.1");
  await once(data, "listening");
  const aux = createServer((socket) => {
    sockets.add(socket);
    auxSockets.add(socket);
    socket.on("error", () => {});
    socket.on("close", () => {
      sockets.delete(socket);
      auxSockets.delete(socket);
    });
  });
  aux.listen(0, "127.0.0.1");
  await once(aux, "listening");
  const control = createServer((socket) => {
    sockets.add(socket);
    socket.setNoDelay(true);
    socket.on("error", () => {});
    socket.on("close", () => sockets.delete(socket));
    socket.write("Delsys synthetic real TCP protocol\r\n\r\n");
    let bytes = Buffer.alloc(0);
    socket.on("data", (packet) => {
      bytes = Buffer.concat([bytes, packet]);
      for (;;) {
        const index = bytes.indexOf("\r\n\r\n");
        if (index < 0) break;
        const command = bytes.subarray(0, index).toString("ascii");
        bytes = bytes.subarray(index + 4);
        commands.push(command);
        const override = options.replies?.[command],
          reply = Object.hasOwn(options.replies ?? {}, command)
            ? override
            : replyFor(command);
        if (reply !== null) socket.write(reply + "\r\n\r\n");
        if (command === "START") {
          if (options.disconnectOnStart) socket.destroy();
          else if (options.bytes) {
            for (const peer of dataSockets) {
              peer.write(options.bytes.subarray(0, 7));
              setImmediate(() => peer.write(options.bytes.subarray(7)));
            }
          }
          if (options.auxBytes)
            for (const peer of auxSockets) peer.write(options.auxBytes);
        }
      }
    });
  });
  control.listen(0, "127.0.0.1");
  await once(control, "listening");
  return {
    commands,
    dataSockets,
    options: {
      source,
      ownership: "exclusive",
      host: "127.0.0.1",
      commandPort: control.address().port,
      dataPorts: { primary: data.address().port, aux: aux.address().port },
      slots: [1],
      timeoutMs: 1000,
      startupTimeoutMs: 5000,
      closeTimeoutMs: 2000,
    },
    async close() {
      for (const s of sockets) s.destroy();
      await Promise.all([
        new Promise((r) => control.close(r)),
        new Promise((r) => data.close(r)),
        new Promise((r) => aux.close(r)),
      ]);
    },
  };
}
test("actual owned TCP worker performs native metadata handshake,no prefetch,typed queries and loss-preserving wire transfer", async () => {
  const v = vectors[0],
    s = await sdk({ bytes: Buffer.from(v.hex, "hex") }),
    c = createTrignoSession(s.options);
  try {
    const d = await c.ready;
    assert.equal(d.ports[0].sampleRateHz, 2000);
    assert.equal(s.commands.includes("START"), false);
    assert.equal(d.sensors[0].channels[0].unit, "Volts");
    assert.equal((await c.query("version")).text, "3.6.0 synthetic");
    const b = await c.read(v.port);
    assert.deepEqual(b.samples.shape, [2, 16]);
    assert.equal(Number.isNaN(b.samples.values[2]), true);
    assert.equal(b.acquisitionTimestamps, null);
    assert.strictEqual(b.descriptor, d);
    const copy = decodeHealthWire(encodeHealthWire(b));
    assert.ok(copy.samples.values instanceof Float32Array);
    assert.equal(copy.nativeLoss, null);
    assert.equal(Number.isNaN(copy.samples.values[2]), true);
    assert.deepEqual(copy.raw, b.raw);
  } finally {
    const report = await c.close();
    assert.equal(report.forced, false);
    assert.equal(report.stop, "acknowledged");
    await s.close();
  }
});
test("all four documented ports and both endiannesses use their complete multiplex width in actual TCP/worker sessions", async () => {
  for (const v of vectors) {
    const s = await sdk({
        bytes: Buffer.from(v.hex, "hex"),
        replies: { "ENDIANNESS?": v.endian === "little" ? "LITTLE" : "BIG" },
      }),
      c = createTrignoSession({
        ...s.options,
        ports: [v.port],
        dataPorts: { [v.port]: s.options.dataPorts.primary },
        ...(v.port.startsWith("legacy")
          ? { legacySampleRates: { [v.port]: 1925.925925925926 } }
          : {}),
      });
    try {
      const d = await c.ready,
        b = await c.read(v.port);
      assert.deepEqual(b.samples.shape, [2, v.columns]);
      assert.equal(b.samples.values[1], -1.25);
      assert.equal(b.samples.values[v.columns], 125);
      assert.equal(b.raw.length, v.columns * 2 * 4);
      if (v.port === "aux") assert.equal(d.ports[0].sampleRateHz, 2 / 0.0135);
      if (v.port.startsWith("legacy"))
        assert.equal(d.ports[0].sampleRateHz, 1925.925925925926);
    } finally {
      await c.close();
      await s.close();
    }
  }
});
test("unowned master rejection never sends takeover,START,STOP or QUIT and awaits native cleanup", async () => {
  const s = await sdk({ replies: { "MASTER?": "NO" } }),
    c = createTrignoSession(s.options);
  try {
    await assert.rejects(c.ready, { code: "ownership" });
    assert.deepEqual(s.commands, ["MASTER?"]);
    const report = await c.close();
    assert.equal(report.stop, "not-started");
    assert.equal(report.forced, false);
  } finally {
    await c.close();
    await s.close();
  }
});
test("read/control lanes stay independently available while overlapping consumers reject without a queue", async () => {
  const s = await sdk(),
    c = createTrignoSession(s.options);
  try {
    await c.ready;
    await c.start();
    const first = c.read("primary");
    await assert.rejects(c.read("primary"), { code: "busy" });
    assert.equal((await c.query("triggers")).text, "START OFF STOP OFF");
    for (const peer of s.dataSockets) peer.write(new Uint8Array(64));
    assert.equal((await first).samples.shape[0], 1);
  } finally {
    await c.close();
    await s.close();
  }
});
test("abort during a stalled data read stops and closes owned sockets before worker cleanup returns", async () => {
  const s = await sdk(),
    life = new AbortController(),
    c = createTrignoSession({ ...s.options, signal: life.signal });
  try {
    await c.ready;
    const pending = assert.rejects(c.read("primary"), (e) =>
      ["aborted", "closed"].includes(e.code),
    );
    for (let n = 0; n < 100 && !s.commands.includes("START"); n++)
      await wait(2);
    assert.equal(s.commands.includes("START"), true);
    life.abort();
    const report = await c.close();
    await pending;
    assert.equal(report.stop, "acknowledged");
    assert.equal(report.forced, false);
    assert.equal(c.closed, true);
  } finally {
    await c.close();
    await s.close();
  }
});
test("lost START command transport cannot claim successful hardware STOP or leak a native worker", async () => {
  const s = await sdk({ disconnectOnStart: true, replies: { START: null } }),
    c = createTrignoSession(s.options);
  try {
    await c.ready;
    await assert.rejects(c.read("primary"));
    const report = await c.close();
    assert.equal(report.stop, "failed");
    assert.equal(report.forced, false);
    assert.equal(c.closed, true);
  } finally {
    await c.close();
    await s.close();
  }
});
test("native STOP rejection is reported explicitly even when all local sockets close", async () => {
  const s = await sdk({
      bytes: new Uint8Array(64),
      replies: { STOP: "CANNOT COMPLETE" },
    }),
    c = createTrignoSession(s.options);
  try {
    await c.read("primary");
    const report = await c.close();
    assert.equal(report.stop, "failed");
    assert.equal(report.forced, false);
    assert.equal(s.commands.filter((x) => x === "STOP").length, 1);
  } finally {
    await c.close();
    await s.close();
  }
});
test("common EMG setup,reads,native channel hints and final close report share the same worker-owned base", async () => {
  const s = await sdk({ bytes: new Uint8Array(128) }),
    head = createHealthApi({ head: trignoDevice({ emg: "primary" }) }).device(
      "head",
    );
  try {
    assert.equal((await head.setup(s.options)).status, "ready");
    const r = await head.getEmg();
    assert.equal(r.status, "ok");
    assert.strictEqual(r.data.emg, r.raw);
    assert.equal(r.data.emg.source.targetUserId, source.targetUserId);
    assert.equal(
      (await head.api.connection().queryChannel(1, 1, "units")).text,
      "Volts",
    );
    await head.disconnect();
    assert.equal(head.api.lastCloseResult.stop, "acknowledged");
    assert.equal(head.api.lastCloseResult.forced, false);
  } finally {
    await head.disconnect();
    await s.close();
  }
});
test("bad native host or ownership fails before a worker can connect", () => {
  for (const options of [{ host: "localhost" }, { ownership: "shared" }])
    assert.throws(() =>
      createTrignoSession({ source, ownership: "exclusive", ...options }),
    );
});
