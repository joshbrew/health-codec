import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:net";
import { createServer as createTlsServer } from "node:tls";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { Worker } from "node:worker_threads";
import {
  connectHl7V2,
  adoptHl7V2Socket,
  Hl7LinkError,
} from "../src/hl7-v2.mjs";
import {
  parseHl7V2,
  encodeMllp,
  createMllpDecoder,
  buildHl7Ack,
  matchHl7Ack,
} from "health-codec/clinical/hl7-v2";
const encode = (s) => new TextEncoder().encode(s);
const body = encode(
    "MSH|^~\\&|SENDER|SF|RECEIVER|RF|20261023120000-0700||ORU^R01^ORU_R01|synthetic-001|T|2.5.1|||AL|NE||ASCII\rOBX|1|NM|TEST||071.00\r",
  ),
  frame = encodeMllp(body);
const deferred = () => {
  let resolve, reject;
  const promise = new Promise((a, b) => {
    resolve = a;
    reject = b;
  });
  return { promise, resolve, reject };
};
async function serve(t, handler, tls) {
  const sockets = new Set(),
    server = tls ? createTlsServer(tls, handler) : createServer(handler);
  server.on("connection", (socket) => {
    sockets.add(socket);
    socket.on("error", () => {});
    socket.once("close", () => sockets.delete(socket));
  });
  server.on("tlsClientError", () => {});
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  t.after(async () => {
    for (const s of sockets) s.destroy();
    await new Promise((resolve) => server.close(resolve));
  });
  return { port: server.address().port, server };
}
async function open(t, fixture, options = {}) {
  const link = await connectHl7V2({
    endpoint: { host: "127.0.0.1", port: fixture.port, security: "plain" },
    ...options,
  });
  t.after(() => link.close());
  return link;
}

test("real fragmented/coalesced TCP frames retain owned raw ER7,final read clock and ordered EOF", async (t) => {
  const fixture = await serve(t, async (s) => {
      s.write(frame.subarray(0, 7));
      await delay(5);
      s.end(Buffer.concat([frame.subarray(7), frame]));
    }),
    link = await open(t, fixture),
    received = [];
  for await (const value of link.messages) received.push(value);
  assert.equal(received.length, 2);
  for (const r of received) {
    assert.deepEqual(r.message.raw, body);
    assert.deepEqual(r.frame.raw, frame);
    assert.equal(r.message.header.controlId, "synthetic-001");
    assert.ok(Number.isFinite(r.readTimeMs));
  }
  received[0].frame.raw.fill(0);
  assert.deepEqual(received[0].message.raw, body);
  assert.deepEqual(received[1].frame.raw, frame);
  assert.equal(link.closed, true);
});
test("construction/import does not parse or ACK; consumer pauses exclude read/frame inactivity timers", async (t) => {
  let bytesBack = 0;
  const accepted = deferred(),
    fixture = await serve(t, (s) => {
      s.on("data", (b) => {
        bytesBack += b.length;
      });
      s.write(frame);
      accepted.resolve(s);
    }),
    link = await open(t, fixture, { readTimeoutMs: 25, frameTimeoutMs: 25 }),
    remote = await accepted.promise;
  await delay(60);
  assert.equal(bytesBack, 0);
  assert.equal(link.stats().pendingFrameBytes, 0);
  assert.equal(link.closed, false);
  assert.equal(
    (await link.messages.next()).value.message.header.controlId,
    "synthetic-001",
  );
  remote.write(frame);
  await delay(60);
  assert.equal(link.closed, false);
  assert.equal(
    (await link.messages.next()).value.message.header.controlId,
    "synthetic-001",
  );
  assert.equal(bytesBack, 0);
  await link.messages.return();
  assert.equal(link.closed, true);
});
test("one pending next is enforced before any data arrives and explicit close cancels it", async (t) => {
  const f = await serve(t, () => {}),
    link = await open(t, f),
    pending = link.messages.next();
  await assert.rejects(link.messages.next(), { code: "busy" });
  const rejection = assert.rejects(pending, { code: "closed" });
  assert.deepEqual(await link.close(), { forced: false });
  await rejection;
});
test("clean EOF without a frame is finite; incomplete MLLP EOF is explicit truncation", async (t) => {
  for (const payload of [new Uint8Array(), Uint8Array.of(0x0b, 65, 66)]) {
    const f = await serve(t, (s) => s.end(payload)),
      link = await open(t, f);
    if (payload.length)
      await assert.rejects(link.messages.next(), { code: "truncated" });
    else assert.equal((await link.messages.next()).done, true);
  }
});
test("complete earlier frames survive later framing damage,which closes before any attempted reply", async (t) => {
  const f = await serve(t, (s) =>
      s.write(Buffer.concat([frame, Buffer.from([0x99])])),
    ),
    link = await open(t, f);
  assert.deepEqual((await link.messages.next()).value.message.raw, body);
  await assert.rejects(link.messages.next(), { code: "frame" });
  await assert.rejects(link.send(body), {
    code: "closed",
    delivery: "not-sent",
  });
});
test("malformed ER7 and bounded frame capacity fail with fixed errors and no input in diagnostics", async (t) => {
  for (const [payload, options, code] of [
    [encodeMllp(encode("SECRET-NOT-MSH\r")), {}, "message"],
    [frame, { maxMessageBytes: 16 }, "capacity"],
  ]) {
    const f = await serve(t, (s) => s.write(payload)),
      link = await open(t, f, options);
    await assert.rejects(
      link.messages.next(),
      (e) =>
        e instanceof Hl7LinkError &&
        e.code === code &&
        !e.message.includes("SECRET"),
    );
  }
});
test("partial-frame cumulative network deadline defeats a slow trickle without charging consumer pauses", async (t) => {
  const f = await serve(t, (s) => {
      s.write(Uint8Array.of(0x0b));
      const timer = setInterval(() => s.write(Uint8Array.of(65)), 15);
      s.on("close", () => clearInterval(timer));
    }),
    link = await open(t, f, { readTimeoutMs: 200, frameTimeoutMs: 60 }),
    start = performance.now();
  await assert.rejects(link.messages.next(), { code: "deadline" });
  assert.ok(performance.now() - start < 500);
});
test("paused consumers apply bounded native buffering instead of parsing an unbounded producer queue", async (t) => {
  const f = await serve(t, (s) => s.write(Buffer.alloc(4 * 1024 ** 2, 65))),
    link = await open(t, f, { maxBufferedBytes: 131072 });
  await delay(30);
  assert.ok(link.stats().bufferedSocketBytes <= 131072);
  assert.equal(link.stats().pendingFrameBytes, 0);
  assert.equal(link.closed, false);
  assert.deepEqual(await link.close(), { forced: false });
});
test("a stalled TLS handshake has a bounded connect deadline and no reconnect attempt", async (t) => {
  let connections = 0;
  const f = await serve(t, () => {
    connections++;
  });
  await assert.rejects(
    connectHl7V2({
      endpoint: { security: "tls", host: "127.0.0.1", port: f.port },
      connectTimeoutMs: 30,
    }),
    { code: "deadline" },
  );
  assert.equal(connections, 1);
});
test("host chooses durable commit before explicitly constructing/sending CA;local writes are not ACK receipt", async (t) => {
  const ack = deferred();
  let received = 0;
  const f = await serve(t, (s) => {
      const d = createMllpDecoder();
      s.on("data", (b) => {
        received += b.length;
        for (const frame of d.push(b).frames)
          ack.resolve(parseHl7V2(frame.payload));
      });
      s.write(frame);
    }),
    link = await open(t, f),
    incoming = (await link.messages.next()).value.message;
  await delay(20);
  assert.equal(received, 0);
  const reply = buildHl7Ack(incoming, {
    decision: { code: "CA", responsibility: "durably-accepted" },
    controlId: "reply-001",
    timestamp: "20261023120001-0700",
  });
  const result = await link.send(reply.raw);
  assert.equal(result.status, "written");
  assert.equal(result.bytes, reply.raw.length + 3);
  assert.equal(matchHl7Ack(incoming, await ack.promise).code, "CA");
});
test("outbound invalid messages are not sent;one stalled native write expires with unknown delivery and no replay", async (t) => {
  const f = await serve(t, () => {}),
    link = await open(t, f, { writeTimeoutMs: 25 });
  await assert.rejects(link.send(encode("private invalid message")), {
    code: "message",
    delivery: "not-sent",
  });
  let writes = 0;
  link.api.socket.write = () => {
    writes++;
    return false;
  };
  const pending = link.send(body),
    rejected = assert.rejects(pending, {
      code: "deadline",
      delivery: "unknown",
    });
  await assert.rejects(link.send(body), { code: "busy", delivery: "not-sent" });
  await rejected;
  assert.equal(writes, 1);
  assert.equal(link.closed, true);
});
test("AbortSignal cancels a pending read and confirmed native cleanup is idempotent", async (t) => {
  const c = new AbortController(),
    f = await serve(t, () => {}),
    link = await open(t, f, { signal: c.signal }),
    pending = assert.rejects(link.messages.next(), { code: "aborted" });
  c.abort();
  await pending;
  assert.deepEqual(await link.close(), { forced: false });
  assert.deepEqual(await link.close(), { forced: false });
});
test("adoption keeps the exact native socket and rejects a second owner or mismatched TLS declaration", async (t) => {
  const accepted = deferred(),
    f = await serve(t, (s) => accepted.resolve(s)),
    link = await open(t, f),
    socket = await accepted.promise;
  assert.throws(() => adoptHl7V2Socket(socket, { security: "tls" }), {
    code: "tls",
  });
  const server = adoptHl7V2Socket(socket, { security: "plain" });
  assert.strictEqual(server.api.socket, socket);
  assert.throws(() => adoptHl7V2Socket(socket, { security: "plain" }), {
    code: "ownership",
  });
  await server.close();
  await link.close();
});
test("pre-aborted,invalid TLS bypass,invalid parser and transport settings fail before opening the peer", async (t) => {
  let connections = 0;
  const f = await serve(t, () => {
      connections++;
    }),
    endpoint = { host: "127.0.0.1", port: f.port, security: "plain" },
    c = new AbortController();
  c.abort();
  await assert.rejects(connectHl7V2({ endpoint, signal: c.signal }), {
    code: "aborted",
  });
  for (const input of [
    { endpoint: { ...endpoint, rejectUnauthorized: false } },
    { endpoint, parse: { encoding: "latin1" } },
    { endpoint, maxBufferedBytes: 1 },
    { endpoint: { ...endpoint, ca: "not-a-plain-option" } },
    { endpoint: { ...endpoint, port: 0 } },
  ])
    await assert.rejects(connectHl7V2(input), { code: "input" });
  await delay(20);
  assert.equal(connections, 0);
});

const certDir = await mkdtemp(join(tmpdir(), "health-codec-hl7-tls-"));
function certificate(name, san) {
  const key = join(certDir, name + "-key.pem"),
    cert = join(certDir, name + "-cert.pem");
  execFileSync(
    process.platform === "win32"
      ? join(
          process.env.ProgramFiles ?? "C:/Program Files",
          "Git/usr/bin/openssl.exe",
        )
      : "openssl",
    [
      "req",
      "-x509",
      "-newkey",
      "rsa:2048",
      "-sha256",
      "-nodes",
      "-keyout",
      key,
      "-out",
      cert,
      "-days",
      "2",
      "-subj",
      "/CN=health-codec-loopback",
      "-addext",
      "subjectAltName=" + san,
    ],
    { stdio: "ignore" },
  );
  return Promise.all([readFile(key), readFile(cert, "utf8")]).then(
    ([key, cert]) => ({ key, cert }),
  );
}
const trusted = await certificate("trusted", "IP:127.0.0.1,DNS:localhost"),
  wrong = await certificate("wrong", "DNS:wrong.invalid");
test("real verified TLS preserves HL7 bytes and exposes the encrypted authenticated native socket", async (t) => {
  const f = await serve(t, (s) => s.write(frame), trusted),
    link = await connectHl7V2({
      endpoint: {
        security: "tls",
        host: "127.0.0.1",
        port: f.port,
        ca: trusted.cert,
      },
    });
  t.after(() => link.close());
  assert.equal(link.api.socket.encrypted, true);
  assert.equal(link.api.socket.authorized, true);
  assert.deepEqual((await link.messages.next()).value.message.raw, body);
});
test("untrusted TLS and a trusted certificate for the wrong hostname fail before message writes", async (t) => {
  for (const [settings, ca] of [
    [trusted, undefined],
    [wrong, wrong.cert],
  ]) {
    let bytes = 0;
    const f = await serve(
      t,
      (s) =>
        s.on("data", (b) => {
          bytes += b.length;
        }),
      settings,
    );
    await assert.rejects(
      connectHl7V2({
        endpoint: { security: "tls", host: "127.0.0.1", port: f.port, ca },
      }),
      { code: "tls" },
    );
    assert.equal(bytes, 0);
  }
});
test("mutual TLS server sockets can be adopted only after native peer authentication", async (t) => {
  const received = deferred(),
    f = await serve(
      t,
      (s) => {
        try {
          const server = adoptHl7V2Socket(s, { security: "tls" });
          void server.messages.next().then((r) => {
            received.resolve(r.value.message);
            return server.close();
          }, received.reject);
        } catch (e) {
          received.reject(e);
        }
      },
      {
        ...trusted,
        ca: trusted.cert,
        requestCert: true,
        rejectUnauthorized: true,
      },
    );
  const link = await connectHl7V2({
    endpoint: {
      security: "tls",
      host: "127.0.0.1",
      port: f.port,
      ca: trusted.cert,
      cert: trusted.cert,
      key: trusted.key,
    },
  });
  t.after(() => link.close());
  await link.send(body);
  assert.deepEqual((await received.promise).raw, body);
});
test("actual Node worker owns the optional link,parsing and transferable native message bytes", async (t) => {
  const f = await serve(t, (s) => s.end(frame)),
    worker = new Worker(new URL("./hl7-worker-fixture.mjs", import.meta.url), {
      workerData: { port: f.port },
    });
  t.after(() => worker.terminate());
  const result = await new Promise((resolve, reject) => {
    worker.once("message", resolve);
    worker.once("error", reject);
  });
  assert.ok(result.threadId > 0);
  assert.deepEqual(result.raw, body);
  assert.equal(result.controlId, "synthetic-001");
});

test("explicit close fences already received frames after a consumer pauses between messages", async (t) => {
  const f = await serve(t, (s) => s.write(Buffer.concat([frame, frame]))),
    link = await open(t, f);
  assert.deepEqual((await link.messages.next()).value.message.raw, body);
  await link.close();
  await assert.rejects(link.messages.next(), { code: "closed" });
});
