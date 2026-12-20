import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:net";
import { createServer as createTlsServer } from "node:tls";
import { readFile } from "node:fs/promises";
import {
  connectMindrayAseries,
  mindrayAseriesConnection,
  adoptMindrayAseriesSocket,
} from "../src/mindray-a-series.mjs";
import { connectHl7V2 } from "../src/hl7-v2.mjs";
import { encodeMllp } from "health-codec/clinical/hl7-v2";
import { startHealthDemoWorker } from "../src/server.mjs";
import { connectHealthServer } from "health-codec/api/remote";
import {
  fixture,
  alertFixture,
  profile,
} from "../../health-codec/tests/fixtures/a-series.mjs";
async function serve(t, handler) {
  const sockets = new Set(),
    server = createServer((s) => {
      sockets.add(s);
      s.on("error", () => {});
      s.once("close", () => sockets.delete(s));
      handler(s);
    });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  t.after(async () => {
    for (const s of sockets) s.destroy();
    await new Promise((r) => server.close(r));
  });
  return { security: "plain", host: "127.0.0.1", port: server.address().port };
}
const codec = { profile };
test("real mixed R01/R40 fragmented/coalesced source preserves native identity,EOF and zero automatic ACK writes", async (t) => {
  let incoming = 0;
  const endpoint = await serve(t, (s) => {
    s.on("data", (b) => (incoming += b.length));
    const wire = Buffer.concat([
      encodeMllp(fixture()),
      encodeMllp(alertFixture()),
    ]);
    s.write(wire.subarray(0, 13));
    s.end(wire.subarray(13));
  });
  const c = await connectMindrayAseries({ endpoint, codec });
  t.after(() => c.close());
  const a = await c.read(),
    b = await c.read(),
    end = await c.read();
  assert.equal(a.report.kind, "observations");
  assert.equal(b.report.kind, "alerts");
  assert.equal(a.report.message, a.native.message);
  assert.equal(a.report.message.raw, a.native.message.raw);
  assert.equal(end.done, true);
  assert.equal(c.eof, true);
  assert.equal(await c.read(), end);
  assert.equal(incoming, 0);
  const receipt = await c.close();
  assert.equal(c.api.lastCloseResult, receipt);
  assert.equal(receipt.forced, false);
});
test("owned native cursor is claimed once and one pending read is enforced", async (t) => {
  const endpoint = await serve(t, () => {}),
    native = await connectHl7V2({ endpoint, readTimeoutMs: 500 }),
    c = mindrayAseriesConnection(native, codec);
  t.after(() => c.close());
  assert.throws(
    () => mindrayAseriesConnection(native, codec),
    (e) => e.code === "input",
  );
  const signal = new AbortController(),
    reading = c.read(signal.signal);
  await assert.rejects(c.read(), (e) => e.code === "busy");
  signal.abort();
  await assert.rejects(reading, (e) => e.code === "aborted");
  assert.equal(c.closed, true);
});
test("native read deadline closes without reconnection or retry", async (t) => {
  const endpoint = await serve(t, () => {}),
    c = await connectMindrayAseries({ endpoint, codec, readTimeoutMs: 15 });
  t.after(() => c.close());
  await assert.rejects(c.read(), (e) => e.code === "deadline");
  assert.equal(c.closed, true);
});
test("valid earlier report precedes framing failure with no resynchronization", async (t) => {
  const endpoint = await serve(t, (s) =>
      s.end(
        Buffer.concat([encodeMllp(fixture()), Buffer.from([11, 65, 28, 88])]),
      ),
    ),
    c = await connectMindrayAseries({ endpoint, codec });
  t.after(() => c.close());
  assert.equal((await c.read()).report.kind, "observations");
  await assert.rejects(c.read(), (e) =>
    ["frame", "truncated"].includes(e.code),
  );
  assert.equal(c.closed, true);
});
test("invalid codec limits and conflicting parse settings fail before any network connection", async () => {
  await assert.rejects(
    connectMindrayAseries({
      endpoint: { security: "plain", host: "127.0.0.1", port: 1 },
      codec: { ...codec, maxSegments: 0 },
    }),
    (e) => e.code === "input",
  );
  await assert.rejects(
    connectMindrayAseries({ codec, parse: { encoding: "utf-8" } }),
    (e) => e.code === "input",
  );
});
test("host-adopted authorized socket retains the exact native socket type and identity", async (t) => {
  let resolve;
  const accepted = new Promise((r) => (resolve = r)),
    endpoint = await serve(t, (s) => resolve(s)),
    client = await connectHl7V2({ endpoint });
  t.after(() => client.close());
  const socket = await accepted,
    c = adoptMindrayAseriesSocket(socket, { security: "plain", codec });
  t.after(() => c.close());
  await client.send(alertFixture());
  assert.equal((await c.read()).report.kind, "alerts");
  assert.equal(c.api.transport.api.socket, socket);
});
test("real TCP → worker HTTP → remote common handle retains R01/R40,raw bytes and checked EOF", async (t) => {
  const endpoint = await serve(t, (s) =>
    s.end(Buffer.concat([encodeMllp(fixture()), encodeMllp(alertFixture())])),
  );
  const url = new URL("./mindray-a-series-server-fixture.mjs", import.meta.url);
  url.searchParams.set("port", String(endpoint.port));
  let host, client;
  t.after(async () => {
    await client?.close();
    await host?.close();
  });
  host = await startHealthDemoWorker({
    moduleUrl: url,
    ownerId: "synthetic-owner",
    deviceIds: ["feed"],
    allowedOrigins: [],
    sockets: false,
    resourceKeys: { feed: `tcp:${endpoint.host}:${endpoint.port}` },
  });
  client = await connectHealthServer(host.url, { token: host.token });
  const feed = await client.start("feed"),
    a = await feed.getEvents(),
    b = await feed.getEvents(),
    end = await feed.getEvents();
  assert.equal(a.status, "ok");
  assert.ok(a.data.events.report.message.raw instanceof Uint8Array);
  assert.equal(b.data.events.report.kind, "alerts");
  assert.equal(end.data.events.done, true);
  await feed.disconnect();
});
const tlsPaths = process.env.HEALTH_CODEC_TEST_PCD_TLS
  ? JSON.parse(process.env.HEALTH_CODEC_TEST_PCD_TLS)
  : undefined;
test(
  "A-Series native mutual TLS verifies the configured peer and preserves alert bytes",
  { skip: !tlsPaths, timeout: 10000 },
  async (t) => {
    const cert = await readFile(tlsPaths.certFile),
      key = await readFile(tlsPaths.keyFile),
      ca = await readFile(tlsPaths.caFile),
      sockets = new Set();
    const server = createTlsServer(
      { cert, key, ca, requestCert: true, rejectUnauthorized: true },
      (s) => s.end(encodeMllp(alertFixture())),
    );
    server.on("connection", (s) => {
      sockets.add(s);
      s.on("error", () => {});
      s.once("close", () => sockets.delete(s));
    });
    server.on("tlsClientError", () => {});
    await new Promise((r) => server.listen(0, "127.0.0.1", r));
    t.after(async () => {
      for (const s of sockets) s.destroy();
      await new Promise((r) => server.close(r));
    });
    const c = await connectMindrayAseries({
      codec,
      endpoint: {
        security: "tls",
        host: "127.0.0.1",
        port: server.address().port,
        servername: "localhost",
        cert,
        key,
        ca,
      },
    });
    t.after(() => c.close());
    const r = await c.read();
    assert.equal(r.report.kind, "alerts");
    assert.equal(c.api.transport.api.socket.authorized, true);
    assert.deepEqual(r.native.message.raw, alertFixture());
  },
);
test("idempotent wrapper close retains original forced receipt and returns the native cursor once", async () => {
  let closed = false,
    closes = 0,
    returns = 0;
  const receipt = { forced: true };
  const transport = {
    get closed() {
      return closed;
    },
    messages: {
      async next() {
        return { done: true };
      },
      async return() {
        returns++;
        return { done: true };
      },
    },
    async close() {
      closed = true;
      closes++;
      return receipt;
    },
  };
  const c = mindrayAseriesConnection(transport, codec);
  const close = await c.close();
  assert.equal(close.native, receipt);
  assert.equal(await c.close(), close);
  assert.equal((await c.close()).native, receipt);
  assert.equal(closes, 1);
  assert.equal(returns, 1);
  assert.equal(c.api.lastCloseResult.forced, true);
});
