import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:net";
import { readFile } from "node:fs/promises";
import { spawn } from "node:child_process";
import {
  connectArrus,
  adoptArrusSocket,
  arrusExporterPath,
} from "../src/arrus.mjs";
import {
  decodeUltrasoundFrame,
  encodeUltrasoundFrame,
  ultrasoundSamples,
  UltrasoundError,
} from "health-codec/clinical/arrus";
import {
  metadata,
  header,
  json,
  samples,
} from "../../health-codec/tests/fixtures/arrus.mjs";
import { startHealthDemoWorker } from "../src/server.mjs";
import { connectHealthServer } from "health-codec/api/remote";
const python = process.env.HEALTH_CODEC_TEST_PYTHON;
const tlsPaths = process.env.HEALTH_CODEC_TEST_ARRUS_TLS
  ? JSON.parse(process.env.HEALTH_CODEC_TEST_ARRUS_TLS)
  : undefined;
const error = (code) => (e) => e instanceof UltrasoundError && e.code === code;
async function producer(t, onConnect) {
  const sockets = new Set(),
    server = createServer({ pauseOnConnect: true }, (s) => {
      sockets.add(s);
      s.on("error", () => {});
      s.once("close", () => sockets.delete(s));
      onConnect(s);
    });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  t.after(async () => {
    for (const s of sockets) s.destroy();
    await new Promise((r) => server.close(r));
  });
  return server.address().port;
}
const packet = () =>
  encodeUltrasoundFrame(decodeUltrasoundFrame(json(header()), samples()));
test("fragmented/coalesced TCP reads, idle backpressure, EOF and native socket", async (t) => {
  const p = packet(),
    port = await producer(t, (s) => {
      s.write(p.subarray(0, 13));
      setTimeout(() => s.end(Buffer.concat([p.subarray(13), p])), 5);
    }),
    c = await connectArrus({
      endpoint: { security: "plain", host: "127.0.0.1", port },
    });
  t.after(() => c.close());
  assert.equal(c.api.source.socket.readableFlowing, false);
  assert.equal((await c.read()).header.dtype, "i16");
  assert.deepEqual(
    [...ultrasoundSamples(await c.read())],
    [-32768, -1, 0, 1, 7, 32767],
  );
  assert.equal(await c.read(), null);
});
test("accepted socket ownership is exclusive and closes pending read", async (t) => {
  let resolve;
  const got = new Promise((r) => (resolve = r)),
    port = await producer(t, (s) => resolve(s)),
    { createConnection } = await import("node:net"),
    peer = createConnection({ port, host: "127.0.0.1" });
  peer.on("error", () => {});
  t.after(() => peer.destroy());
  const socket = await got,
    c = adoptArrusSocket(socket, { security: "plain" });
  assert.throws(
    () => adoptArrusSocket(socket, { security: "plain" }),
    error("ownership"),
  );
  const r = c.read();
  await c.close();
  await assert.rejects(r, error("closed"));
});
test("active read timeout and abort terminate socket without reconnect", async (t) => {
  const port = await producer(t, () => {}),
    c = await connectArrus({
      endpoint: { security: "plain", host: "127.0.0.1", port },
      timeoutMs: 10,
    });
  await assert.rejects(c.read(), error("timeout"));
  assert.equal(c.closed, true);
  const a = new AbortController(),
    d = await connectArrus({
      endpoint: { security: "plain", host: "127.0.0.1", port },
    }),
    r = d.read(a.signal);
  a.abort();
  await assert.rejects(r, error("aborted"));
  assert.equal(d.api.source.socket.destroyed, true);
});
test("earlier complete frame precedes a later malformed envelope", async (t) => {
  const port = await producer(t, (s) =>
      s.end(Buffer.concat([packet(), Buffer.from("incorrectmagic!!")])),
    ),
    c = await connectArrus({
      endpoint: { security: "plain", host: "127.0.0.1", port },
    });
  assert.equal((await c.read()).header.kind, "rf");
  await assert.rejects(c.read(), error("unsupported"));
});
test("invalid endpoint/settings do not attempt network and diagnostics have fixed text", async () => {
  for (const options of [
    null,
    {},
    { endpoint: { security: "plain", host: "127.0.0.1", port: 0 } },
    { codec: { maxSampleBytes: 0 } },
    { timeoutMs: NaN },
  ])
    await assert.rejects(connectArrus(options), error("input"));
});
test(
  "real mutual TLS verifies the configured server and client",
  { skip: !tlsPaths, timeout: 10000 },
  async (t) => {
    const { createServer } = await import("node:tls"),
      [ca, cert, key] = await Promise.all(
        [tlsPaths.ca, tlsPaths.cert, tlsPaths.key].map((n) => readFile(n)),
      );
    const sockets = new Set(),
      server = createServer(
        { ca, cert, key, requestCert: true, rejectUnauthorized: true },
        (s) => {
          sockets.add(s);
          s.once("close", () => sockets.delete(s));
          assert.equal(s.authorized, true);
          s.end(packet());
        },
      );
    server.on("tlsClientError", () => {});
    await new Promise((r) => server.listen(0, "127.0.0.1", r));
    t.after(() => {
      for (const s of sockets) s.destroy();
      return new Promise((r) => server.close(r));
    });
    const c = await connectArrus({
      endpoint: {
        security: "tls",
        host: "127.0.0.1",
        port: server.address().port,
        servername: "localhost",
        ca,
        cert,
        key,
      },
    });
    t.after(() => c.close());
    assert.equal((await c.read()).header.dtype, "i16");
    await c.close();
  },
);
test(
  "TLS rejects an untrusted peer and a mismatched hostname",
  { skip: !tlsPaths, timeout: 10000 },
  async (t) => {
    const { createServer } = await import("node:tls"),
      [ca, cert, key] = await Promise.all(
        [tlsPaths.ca, tlsPaths.cert, tlsPaths.key].map((n) => readFile(n)),
      );
    const sockets = new Set(),
      server = createServer({ cert, key }, (s) => {
        sockets.add(s);
        s.on("error", () => {});
        s.once("close", () => sockets.delete(s));
      });
    server.on("tlsClientError", () => {});
    await new Promise((r) => server.listen(0, "127.0.0.1", r));
    t.after(() => {
      for (const s of sockets) s.destroy();
      return new Promise((r) => server.close(r));
    });
    const endpoint = {
      security: "tls",
      host: "127.0.0.1",
      port: server.address().port,
      servername: "localhost",
    };
    await assert.rejects(connectArrus({ endpoint }), error("io"));
    await assert.rejects(
      connectArrus({
        endpoint: { ...endpoint, ca, servername: "mismatched.invalid" },
      }),
      error("io"),
    );
  },
);
test(
  "independent Python NumPy sender → owned Node receive preserves copied frames",
  { skip: !python, timeout: 15000 },
  async (t) => {
    let resolve;
    const got = new Promise((r) => (resolve = r)),
      port = await producer(t, (s) =>
        resolve(adoptArrusSocket(s, { security: "plain" })),
      ),
      p = spawn(
        python,
        [
          "-B",
          new URL("./arrus-producer.py", import.meta.url).pathname.replace(
            /^\/([A-Za-z]:)/,
            "$1",
          ),
          arrusExporterPath,
          String(port),
        ],
        { windowsHide: true, stdio: ["pipe", "pipe", "pipe"] },
      );
    p.stdin.end(JSON.stringify(metadata()));
    let out = "",
      err = "";
    p.stdout.on("data", (b) => (out += b));
    p.stderr.on("data", (b) => (err += b));
    const done = new Promise((r, j) => {
      p.once("error", j);
      p.once("exit", (code) => (code === 0 ? r() : j(Error(err))));
    });
    t.after(() => p.kill());
    const c = await got;
    t.after(() => c.close());
    const a = await c.read(),
      b = await c.read();
    assert.equal(a.header.sequenceIndex, "0");
    assert.equal(b.header.sequenceIndex, "1");
    assert.equal(ultrasoundSamples(a)[0], -32768);
    assert.equal(ultrasoundSamples(b)[0], 42);
    await done;
    assert.equal(JSON.parse(out).error, null);
  },
);
test(
  "TCP → worker HTTP → browser-compatible getImaging keeps exact raw samples and native types",
  { timeout: 15000 },
  async (t) => {
    const port = await producer(t, (s) => s.end(packet())),
      url = new URL("./arrus-server-fixture.mjs", import.meta.url);
    url.searchParams.set("port", String(port));
    const host = await startHealthDemoWorker({
      moduleUrl: url,
      ownerId: "synthetic-owner",
      deviceIds: ["us"],
      allowedOrigins: [],
      sockets: false,
    });
    let client;
    t.after(async () => {
      try {
        await client?.close();
      } finally {
        await host.close();
      }
    });
    client = await connectHealthServer(host.url, { token: host.token });
    const us = await client.start("us"),
      r = await us.getImaging();
    assert.equal(r.status, "ok");
    assert.ok(r.data.imaging.raw.samples instanceof Uint8Array);
    assert.deepEqual(
      [...ultrasoundSamples(r.data.imaging)],
      [-32768, -1, 0, 1, 7, 32767],
    );
    assert.equal(
      r.data.imaging.header.native.context.raw_sequence.ops[0].tx.focus.$float,
      "inf",
    );
  },
);
